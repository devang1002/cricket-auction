import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../store/AuthContext';
import { heroesService } from '../services/api/heroesService';
import { matchService } from '../services/api/matchService';
import { MatchFixture } from '../types';

let cachedUserId: string | number | null = null;
let cachedMatches: MatchFixture[] = [];
let lastFetchTime = 0;
let inFlightPromise: Promise<MatchFixture[]> | null = null;
const CACHE_TTL_MS = 45000; // 45 seconds

export function useScorerAccess() {
  const { user, isAdmin, isSuperAdmin, isAuthenticated } = useAuth();
  const [createdMatches, setCreatedMatches] = useState<MatchFixture[]>(cachedMatches);
  const [loading, setLoading] = useState<boolean>(false);

  const currentUserId = user?.id;

  const fetchUserMatches = useCallback(async (force = false): Promise<MatchFixture[]> => {
    if (!isAuthenticated || !currentUserId) {
      setCreatedMatches([]);
      return [];
    }

    // Admins have automatic scorer access, no need to query user matches
    if (isAdmin || isSuperAdmin) {
      return [];
    }

    const now = Date.now();
    if (!force && cachedUserId === currentUserId && now - lastFetchTime < CACHE_TTL_MS) {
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
        // Fetch matches from heroesService / matchService
        const res = await matchService.getMatches({ pageSize: 50 });
        if (res.success && res.data) {
          const items: MatchFixture[] = Array.isArray(res.data) ? res.data : (res.data as any).items || [];
          const userMatches = items.filter(
            (m: MatchFixture) =>
              (m.createdByUserId == currentUserId || Number(m.createdByUserId) === Number(currentUserId)) &&
              m.status !== 'Completed'
          );
          cachedUserId = currentUserId;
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
      console.warn('Error checking user created matches:', e);
      return [];
    } finally {
      inFlightPromise = null;
      setLoading(false);
    }
  }, [currentUserId, isAuthenticated, isAdmin, isSuperAdmin]);

  useEffect(() => {
    if (isAdmin || isSuperAdmin) return;
    fetchUserMatches();
    const interval = setInterval(() => fetchUserMatches(true), 60000);
    return () => clearInterval(interval);
  }, [fetchUserMatches, isAdmin, isSuperAdmin]);

  // A user/player can access the Scorer Console only if they are an admin OR they created active matches
  const canAccessScorerMenu = Boolean(
    isAdmin || isSuperAdmin || (user && createdMatches.length > 0)
  );

  // Check if user can score a specific match
  const canScoreMatch = useCallback(
    (match?: { createdByUserId?: number | null } | null): boolean => {
      if (isAdmin || isSuperAdmin) return true;
      if (!match || !currentUserId) return false;
      const creatorId = match.createdByUserId;
      return Boolean(creatorId && (creatorId == currentUserId || Number(creatorId) === Number(currentUserId)));
    },
    [isAdmin, isSuperAdmin, currentUserId]
  );

  return {
    canAccessScorerMenu,
    canScoreMatch,
    createdMatches,
    loading,
    refreshScorerAccess: () => fetchUserMatches(true),
  };
}
