import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from './client';
import { ApiResponse, MatchFixture, CreateMatchDto, LiveMatchState, Match } from '../../types';

const LOCAL_LIVE_STATE_PREFIX = '@cricket_auction_live_state_';

export const matchService = {
  // Sync Auction Squads & Franchises to CricketHeroes Engine
  async syncAuctionToCricketHeroes(
    auctionId: number,
    options?: { tournamentName?: string; format?: string }
  ): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/sync-to-cricketheroes`, options || {});
  },

  // Fetch Match Fixtures
  async getMatches(params?: {
    tournamentId?: number;
    teamId?: number;
    status?: string;
    matchType?: string;
    pageSize?: number;
    pageNumber?: number;
  }): Promise<ApiResponse<MatchFixture[]>> {
    try {
      const res = await apiClient.get<any>('/api/matches', params);
      if (res.success && res.data) {
        const items = Array.isArray(res.data) ? res.data : res.data.items || [];
        return {
          success: true,
          message: 'Matches loaded',
          data: items,
        };
      }
      return {
        success: true,
        message: 'Loaded matches',
        data: [],
      };
    } catch {
      return {
        success: true,
        message: 'Loaded matches',
        data: [],
      };
    }
  },

  // Fetch Match Details / Scorecard
  async getMatchById(id: number): Promise<ApiResponse<MatchFixture>> {
    return apiClient.get<MatchFixture>(`/api/matches/${id}`);
  },

  // Schedule a New Match
  async createMatch(data: CreateMatchDto): Promise<ApiResponse<MatchFixture>> {
    return apiClient.post<MatchFixture>('/api/matches', data);
  },

  // Update Match Details
  async updateMatch(id: number, data: Partial<CreateMatchDto>): Promise<ApiResponse<MatchFixture>> {
    return apiClient.put<MatchFixture>(`/api/matches/${id}`, data);
  },

  // Delete Match
  async deleteMatch(id: number): Promise<ApiResponse<any>> {
    return apiClient.delete(`/api/matches/${id}`);
  },

  // Get Live Matches
  async getLiveMatches(): Promise<ApiResponse<Match[]>> {
    return apiClient.get<Match[]>('/api/live-matches');
  },

  // Get Live Match State (with local fallback/caching)
  async getLiveState(matchId: number): Promise<ApiResponse<LiveMatchState>> {
    try {
      const res = await apiClient.get<LiveMatchState>(`/api/live-matches/${matchId}`);
      if (res.success && res.data) {
        // Cache successful state locally
        await AsyncStorage.setItem(`${LOCAL_LIVE_STATE_PREFIX}${matchId}`, JSON.stringify(res.data)).catch(() => {});
        return res;
      }
    } catch {
      // Backend returned error or was unreachable
    }

    // Check local cached state
    try {
      const cached = await AsyncStorage.getItem(`${LOCAL_LIVE_STATE_PREFIX}${matchId}`);
      if (cached) {
        return {
          success: true,
          message: 'Loaded from offline storage',
          data: JSON.parse(cached),
        };
      }
    } catch {}

    // Generate fallback initial state from match fixture
    try {
      const matchRes = await this.getMatchById(matchId);
      const m = matchRes.data;
      if (m) {
        const fallbackState: LiveMatchState = {
          matchId: m.id,
          currentInningsNumber: 1,
          battingTeamId: m.team1Id,
          battingTeamName: m.team1Name || 'Team 1',
          bowlingTeamId: m.team2Id,
          bowlingTeamName: m.team2Name || 'Team 2',
          totalRuns: 0,
          wickets: 0,
          overs: 0,
          totalOvers: 20,
          currentRunRate: 0,
          statusSummary: 'Match Ready to Start',
          recentOverBalls: [],
          inningsBatsmen: [],
          inningsBowlers: [],
        };
        return {
          success: true,
          message: 'Initialized match state',
          data: fallbackState,
        };
      }
    } catch {}

    return {
      success: false,
      message: 'Match state unavailable',
    };
  },

  // Start Match
  async startMatch(data: any): Promise<ApiResponse<any>> {
    const res = await apiClient.post<any>('/api/live-matches/start-match', data);
    if (res.success && res.data && data.matchId) {
      await AsyncStorage.setItem(`${LOCAL_LIVE_STATE_PREFIX}${data.matchId}`, JSON.stringify(res.data)).catch(() => {});
    }
    return res;
  },

  // Update Live Ball
  async updateLiveBall(data: any): Promise<ApiResponse<LiveMatchState>> {
    const res = await apiClient.post<LiveMatchState>('/api/live-matches/update-ball', data);
    if (res.success && res.data && data.matchId) {
      await AsyncStorage.setItem(`${LOCAL_LIVE_STATE_PREFIX}${data.matchId}`, JSON.stringify(res.data)).catch(() => {});
    }
    return res;
  },

  // Change Bowler
  async changeBowler(data: { matchId: number; inningsNumber: number; bowlerId: number }): Promise<ApiResponse<LiveMatchState>> {
    const res = await apiClient.post<LiveMatchState>('/api/live-matches/change-bowler', data);
    if (res.success && res.data && data.matchId) {
      await AsyncStorage.setItem(`${LOCAL_LIVE_STATE_PREFIX}${data.matchId}`, JSON.stringify(res.data)).catch(() => {});
    }
    return res;
  },

  // Change Batsman
  async changeBatsman(data: { matchId: number; inningsNumber: number; incomingPlayerId: number; replacingPosition: 'Striker' | 'NonStriker' }): Promise<ApiResponse<LiveMatchState>> {
    const res = await apiClient.post<LiveMatchState>('/api/live-matches/change-batsman', data);
    if (res.success && res.data && data.matchId) {
      await AsyncStorage.setItem(`${LOCAL_LIVE_STATE_PREFIX}${data.matchId}`, JSON.stringify(res.data)).catch(() => {});
    }
    return res;
  },

  // Swap Strike
  async swapStrike(matchId: number): Promise<ApiResponse<LiveMatchState>> {
    const res = await apiClient.post<LiveMatchState>(`/api/live-matches/${matchId}/swap-strike`);
    if (res.success && res.data) {
      await AsyncStorage.setItem(`${LOCAL_LIVE_STATE_PREFIX}${matchId}`, JSON.stringify(res.data)).catch(() => {});
    }
    return res;
  },

  // Reset Openers
  async resetOpeners(matchId: number): Promise<ApiResponse<LiveMatchState>> {
    const res = await apiClient.post<LiveMatchState>(`/api/live-matches/${matchId}/reset-openers`);
    if (res.success && res.data) {
      await AsyncStorage.setItem(`${LOCAL_LIVE_STATE_PREFIX}${matchId}`, JSON.stringify(res.data)).catch(() => {});
    }
    return res;
  },

  // Undo Last Ball
  async undoLastBall(matchId: number): Promise<ApiResponse<LiveMatchState>> {
    const res = await apiClient.post<LiveMatchState>(`/api/live-matches/${matchId}/undo`);
    if (res.success && res.data) {
      await AsyncStorage.setItem(`${LOCAL_LIVE_STATE_PREFIX}${matchId}`, JSON.stringify(res.data)).catch(() => {});
    }
    return res;
  },

  // End Innings
  async endInnings(data: any): Promise<ApiResponse<LiveMatchState>> {
    const res = await apiClient.post<LiveMatchState>('/api/live-matches/end-innings', data);
    if (res.success && res.data && data.matchId) {
      await AsyncStorage.setItem(`${LOCAL_LIVE_STATE_PREFIX}${data.matchId}`, JSON.stringify(res.data)).catch(() => {});
    }
    return res;
  },

  // Complete Match
  async completeMatch(data: any): Promise<ApiResponse<any>> {
    return apiClient.post('/api/live-matches/complete-match', data);
  },

  // Get Match Report
  async getMatchReport(matchId: number): Promise<ApiResponse<any>> {
    return apiClient.get(`/api/live-matches/${matchId}/report`);
  },

  // Launch Match Live Scorer
  launchScorer(navigation: any, matchId?: number, tournamentId?: number) {
    if (navigation?.navigate) {
      navigation.navigate('LiveScorer', { matchId, tournamentId });
    }
  },
};
