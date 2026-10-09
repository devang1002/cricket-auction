import { Linking, Platform, Alert } from 'react-native';
import { apiClient } from './client';
import { ApiResponse, MatchFixture, CreateMatchDto } from '../../types';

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
  }): Promise<ApiResponse<MatchFixture[]>> {
    try {
      const res = await apiClient.get<MatchFixture[]>('/api/matches', params);
      if (res.success && res.data) return res;
      // Fallback with empty array if null
      return {
        success: true,
        message: 'Matches loaded',
        data: res.data || [],
      };
    } catch {
      // Graceful fallback response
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

  // Schedule a New Match in CricketHeroes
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

  // Launch CricketHeroes in Mobile App or Browser
  async launchCricketHeroes(path: string = '/matches'): Promise<boolean> {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    
    // Priority URLs:
    // 1. CricketHeroes Mobile App Deep Link Scheme (cricketheroes://)
    // 2. Local CricketHeroes Dev Web Scorer (http://localhost:5175)
    // 3. Official CricketHeroes Web Platform (https://cricketheroes.com)
    const deepLinkUrl = `cricketheroes://app${cleanPath}`;
    const localWebUrl = `http://localhost:5175${cleanPath}`;
    const prodWebUrl = `https://cricketheroes.com${cleanPath}`;

    try {
      // Check if native CricketHeroes app is installed
      const canOpenApp = await Linking.canOpenURL(deepLinkUrl).catch(() => false);
      if (canOpenApp) {
        await Linking.openURL(deepLinkUrl);
        return true;
      }

      // Try local dev server
      const canOpenLocal = await Linking.canOpenURL(localWebUrl).catch(() => false);
      if (canOpenLocal) {
        await Linking.openURL(localWebUrl);
        return true;
      }

      // Fallback to official web url
      await Linking.openURL(prodWebUrl);
      return true;
    } catch (err) {
      console.warn('Cannot launch CricketHeroes URL:', err);
      // Final attempt with standard browser url
      try {
        await Linking.openURL(prodWebUrl);
        return true;
      } catch {
        Alert.alert(
          'CricketHeroes Launch',
          'Please ensure the CricketHeroes app is installed on your phone or visit https://cricketheroes.com to start live scoring.'
        );
        return false;
      }
    }
  },

  // Launch Match Live Scorer directly
  async launchScorer(matchId?: number): Promise<boolean> {
    const path = matchId ? `/admin/matches/${matchId}/scorer` : '/admin/matches';
    return this.launchCricketHeroes(path);
  },
};

