import { apiClient } from './client';
import { ApiResponse, LeaderboardSummary, AuctionAnalytics } from '../../types';

export const reportService = {
  async getLeaderboard(auctionId?: number): Promise<ApiResponse<LeaderboardSummary>> {
    const id = auctionId || 2;
    return apiClient.get<LeaderboardSummary>(`/api/reports/leaderboard/${id}`);
  },

  async getAuctionAnalytics(auctionId: number): Promise<ApiResponse<AuctionAnalytics>> {
    return apiClient.get<AuctionAnalytics>(`/api/reports/auction-summary/${auctionId}`);
  },

  async getOverviewStats(seasonId?: number): Promise<ApiResponse<any>> {
    return apiClient.get('/api/reports/dashboard-analytics', { seasonId });
  },
};
