import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { cricketApi } from '../services/cricketHeroesApi';
import { Match } from '../types/cricketHeroes';

// Shared module cache to avoid redundant calls from multiple components (Navbar, Sidebar)
let cachedUserId: string | number | null = null;
let cachedMatches: Match[] = [];
let lastFetchTime = 0;
let inFlightPromise: Promise<Match[]> | null = null;
const CACHE_TTL_MS = 45000; // 45 seconds

export function useScorerAccess() {
  const { user, isAdmin, isSuperAdmin, isAuthenticated } = useAuth();
  const [createdMatches, setCreatedMatches] = useState<Match[]>(cachedMatches);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchUserMatches = useCallback(async (force = false): Promise<Match[]> => {
    if (!isAuthenticated || !user) {
      setCreatedMatches([]);
      return [];
    }

    // Admins have automatic scorer menu access, no need to query matches continuously
    if (isAdmin || isSuperAdmin) {
      return [];
    }

    const now = Date.now();
    if (!force && cachedUserId === user.id && now - lastFetchTime < CACHE_TTL_MS) {
      setCreatedMatches(cachedMatches);
      return cachedMatches;
    }

    if (inFlightPromise) {
      const result = await inFlightPromise;
      setCreatedMatches(result);
      return result;
    }

    try {
      setLoading(true);
      inFlightPromise = (async () => {
        const res = await cricketApi.getMatches({ pageSize: 50 });
        if (res.data.success && res.data.data) {
          const items = res.data.data.items || [];
          const userMatches = items.filter(
            (m: Match) => (m.createdByUserId == user.id || Number(m.createdByUserId) === Number(user.id)) && m.status !== 'Completed'
          );
          cachedUserId = user.id;
          cachedMatches = userMatches;
          lastFetchTime = Date.now();
          return userMatches;
        }
        return [];
      })();

      const result = await inFlightPromise;
      setCreatedMatches(result);
      return result;
    } catch (e) {
      console.error('Error checking user created matches:', e);
      return [];
    } finally {
      inFlightPromise = null;
      setLoading(false);
    }
  }, [user, isAuthenticated, isAdmin, isSuperAdmin]);

  useEffect(() => {
    // If Admin/SuperAdmin, skip polling completely since access is permanent
    if (isAdmin || isSuperAdmin) return;

    fetchUserMatches();
    // Poll gently for non-admins (every 60s)
    const interval = setInterval(() => fetchUserMatches(true), 60000);
    return () => clearInterval(interval);
  }, [fetchUserMatches, isAdmin, isSuperAdmin]);

  // A player/user has scoring menu enabled only if they created an active match (or are Admin)
  const canAccessScorerMenu = Boolean(
    isAdmin || isSuperAdmin || (user && createdMatches.length > 0)
  );

  return {
    canAccessScorerMenu,
    createdMatches,
    loading,
    refreshScorerAccess: () => fetchUserMatches(true),
  };
}
