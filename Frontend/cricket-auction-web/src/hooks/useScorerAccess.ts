import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { cricketApi } from '../services/cricketHeroesApi';
import { Match } from '../types/cricketHeroes';

export function useScorerAccess() {
  const { user, isAdmin, isSuperAdmin, isAuthenticated } = useAuth();
  const [createdMatches, setCreatedMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchUserMatches = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setCreatedMatches([]);
      return;
    }
    try {
      setLoading(true);
      const res = await cricketApi.getMatches({ pageSize: 100 });
      if (res.data.success && res.data.data) {
        const items = res.data.data.items || [];
        const userMatches = items.filter(
          (m: Match) => (m.createdByUserId == user.id || Number(m.createdByUserId) === Number(user.id)) && m.status !== 'Completed'
        );
        setCreatedMatches(userMatches);
      }
    } catch (e) {
      console.error('Error checking user created matches:', e);
    } finally {
      setLoading(false);
    }
  }, [user, isAuthenticated]);

  useEffect(() => {
    fetchUserMatches();
    // Poll occasionally to keep menu reactive
    const interval = setInterval(fetchUserMatches, 12000);
    return () => clearInterval(interval);
  }, [fetchUserMatches]);

  // A player/user has scoring menu enabled only if they created an active match (or are Admin)
  const canAccessScorerMenu = Boolean(
    isAdmin || isSuperAdmin || (user && createdMatches.length > 0)
  );

  return {
    canAccessScorerMenu,
    createdMatches,
    loading,
    refreshScorerAccess: fetchUserMatches,
  };
}
