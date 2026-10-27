import { apiClient } from './client';
import {
  ApiResponse,
  PagedResponse,
  Tournament,
  PointsTableItem,
  Player,
  PlayerRanking,
  CricketRecord,
  News,
  Match,
  HeroScoreDetail,
} from '../../types';

// Helper to wrap response into an Axios-like { data: ApiResponse<T> & T, ...ApiResponse<T> } object
// to maintain seamless compatibility across all mobile screens.
function wrapResponse<T>(success: boolean, data: T, message: string = 'Success') {
  const mergedData =
    typeof data === 'object' && data !== null
      ? Object.assign({}, data, { success, message, data })
      : Object.assign({ success, message, data });

  return {
    success,
    message,
    data: mergedData as unknown as (ApiResponse<T> & T),
  };
}

const emptyPaged = <T>(): PagedResponse<T> => ({
  items: [],
  pageNumber: 1,
  pageSize: 20,
  totalRecords: 0,
  totalPages: 0,
  hasPreviousPage: false,
  hasNextPage: false,
});

export const heroesService = {
  // Tournaments
  async getTournaments(params?: { search?: string; pageNumber?: number; pageSize?: number }) {
    try {
      const res = await apiClient.get<PagedResponse<Tournament>>('/tournaments', params);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, emptyPaged<Tournament>(), res.message || 'No tournaments found');
    } catch (err: any) {
      return wrapResponse(false, emptyPaged<Tournament>(), err?.message || 'Error fetching tournaments');
    }
  },

  async getTournamentById(id: number) {
    try {
      const res = await apiClient.get<Tournament>(`/tournaments/${id}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, null as any, res.message || 'Tournament not found');
    } catch (err: any) {
      return wrapResponse(false, null as any, err?.message || 'Error fetching tournament');
    }
  },

  async createTournament(data: {
    tournamentName: string;
    shortName: string;
    tournamentType?: string;
    format?: string;
    season?: string;
    description?: string;
    startDate: string;
    endDate: string;
    teamIds?: number[];
  }) {
    try {
      const res = await apiClient.post<Tournament>('/tournaments', data);
      if (res.success && res.data) {
        return wrapResponse(true, res.data, 'Tournament created successfully');
      }
      return wrapResponse(false, null as any, res.message || 'Failed to create tournament');
    } catch (err: any) {
      return wrapResponse(false, null as any, err?.message || 'Error creating tournament');
    }
  },

  async deleteTournament(id: number) {
    try {
      const res = await apiClient.delete<any>(`/tournaments/${id}`);
      return res;
    } catch (err: any) {
      return { success: false, message: err?.message || 'Error deleting tournament' };
    }
  },

  async getPointsTable(tournamentId: number) {
    try {
      const res = await apiClient.get<PointsTableItem[]>(`/tournaments/${tournamentId}/points-table`);
      if (res.success && res.data) {
        return wrapResponse(true, Array.isArray(res.data) ? res.data : []);
      }
      return wrapResponse(true, []);
    } catch {
      return wrapResponse(true, []);
    }
  },

  async getTournamentReport(tournamentId: number = 1) {
    try {
      const res = await apiClient.get<any>(`/tournaments/${tournamentId}/report`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, null, res.message || 'Report unavailable');
    } catch (err: any) {
      return wrapResponse(false, null, err?.message || 'Error fetching tournament report');
    }
  },

  // Hero Rankings & Legends
  async getHeroRankings(params?: { role?: string; pageNumber?: number; pageSize?: number }) {
    try {
      const res = await apiClient.get<PagedResponse<Player>>('/hero/rankings', params);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, emptyPaged<Player>(), res.message || 'No rankings found');
    } catch (err: any) {
      return wrapResponse(false, emptyPaged<Player>(), err?.message || 'Error fetching hero rankings');
    }
  },

  async getPlayers(params?: any) {
    try {
      const res = await apiClient.get<PagedResponse<Player> | Player[]>('/heroes/players', params);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, emptyPaged<Player>() as any, res.message || 'No players found');
    } catch (err: any) {
      return wrapResponse(false, emptyPaged<Player>() as any, err?.message || 'Error fetching players');
    }
  },

  async getPlayerById(id: number) {
    try {
      const res = await apiClient.get<Player>(`/heroes/players/${id}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, null as any, res.message || 'Player not found');
    } catch (err: any) {
      return wrapResponse(false, null as any, err?.message || 'Error fetching player');
    }
  },

  async getTeams(params?: any) {
    try {
      const res = await apiClient.get<any>('/heroes/teams', params);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, emptyPaged<any>(), res.message || 'No teams found');
    } catch (err: any) {
      return wrapResponse(false, emptyPaged<any>(), err?.message || 'Error fetching teams');
    }
  },

  async getTeamById(id: number) {
    try {
      const res = await apiClient.get<any>(`/heroes/teams/${id}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, null as any, res.message || 'Team not found');
    } catch (err: any) {
      return wrapResponse(false, null as any, err?.message || 'Error fetching team');
    }
  },

  // ICC / Global Rankings
  async getRankings(category: string = 'Batting', format: string = 'ODI') {
    try {
      const res = await apiClient.get<PlayerRanking[]>('/rankings', { category, format });
      if (res.success && res.data) {
        return wrapResponse(true, Array.isArray(res.data) ? res.data : []);
      }
      return wrapResponse(true, []);
    } catch {
      return wrapResponse(true, []);
    }
  },

  // Historical Records
  async getRecords(category?: string, format?: string) {
    try {
      const res = await apiClient.get<CricketRecord[]>('/records', { category, format });
      if (res.success && res.data) {
        return wrapResponse(true, Array.isArray(res.data) ? res.data : []);
      }
      return wrapResponse(true, []);
    } catch {
      return wrapResponse(true, []);
    }
  },

  // News & Updates
  async getNews(params?: { search?: string; category?: string; pageNumber?: number; pageSize?: number }) {
    try {
      const res = await apiClient.get<PagedResponse<News>>('/news', params);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, emptyPaged<News>(), res.message || 'No news found');
    } catch (err: any) {
      return wrapResponse(false, emptyPaged<News>(), err?.message || 'Error fetching news');
    }
  },

  async getNewsById(id: number) {
    try {
      const res = await apiClient.get<News>(`/news/${id}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, null as any, res.message || 'News article not found');
    } catch (err: any) {
      return wrapResponse(false, null as any, err?.message || 'Error fetching news article');
    }
  },

  async getNewsBySlug(slug: string) {
    try {
      const res = await apiClient.get<News>(`/news/slug/${slug}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, null as any, res.message || 'News article not found');
    } catch (err: any) {
      return wrapResponse(false, null as any, err?.message || 'Error fetching news article');
    }
  },

  // Matches
  async getMatches(params?: any) {
    try {
      const res = await apiClient.get<any>('/matches', params);
      if (res.success && res.data) {
        const items = Array.isArray(res.data) ? res.data : (res.data as any).items || [];
        return wrapResponse(true, items);
      }
      return wrapResponse(true, []);
    } catch {
      return wrapResponse(true, []);
    }
  },

  async getMatchById(id: number) {
    try {
      const res = await apiClient.get<Match>(`/matches/${id}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
      return wrapResponse(false, null as any, res.message || 'Match not found');
    } catch (err: any) {
      return wrapResponse(false, null as any, err?.message || 'Error fetching match');
    }
  },
};
