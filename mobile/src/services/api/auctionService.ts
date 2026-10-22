import { apiClient } from './client';
import {
  ApiResponse,
  Auction,
  LiveAuctionState,
  AuctionRule,
  BidHistory,
  AuctionQueueItem,
  AuctionResult,
} from '../../types';

export const auctionService = {
  async getAuctions(params?: { seasonId?: number; status?: number }): Promise<ApiResponse<Auction[]>> {
    return apiClient.get<Auction[]>('/api/auctions', params);
  },

  async getAuctionById(id: number): Promise<ApiResponse<Auction>> {
    return apiClient.get<Auction>(`/api/auctions/${id}`);
  },

  async getLiveAuctionState(auctionId: number): Promise<ApiResponse<LiveAuctionState>> {
    return apiClient.get<LiveAuctionState>(`/api/bids/live/${auctionId}`);
  },

  async getAuctionRules(auctionId: number): Promise<ApiResponse<AuctionRule>> {
    return apiClient.get<AuctionRule>(`/api/auctions/${auctionId}/rules`);
  },

  async getBidHistory(auctionId: number, playerId?: number): Promise<ApiResponse<BidHistory[]>> {
    return apiClient.get<BidHistory[]>(`/api/bids/history/${auctionId}`, { playerId });
  },

  async getUpcomingQueue(auctionId: number): Promise<ApiResponse<AuctionQueueItem[]>> {
    return apiClient.get<AuctionQueueItem[]>(`/api/auctions/${auctionId}/queue`);
  },

  async getSoldResults(auctionId: number): Promise<ApiResponse<AuctionResult[]>> {
    return apiClient.get<AuctionResult[]>(`/api/auctions/${auctionId}/results`);
  },

  async createAuction(data: Partial<Auction>): Promise<ApiResponse<Auction>> {
    return apiClient.post<Auction>('/api/auctions', data);
  },

  async updateAuction(id: number, data: Partial<Auction>): Promise<ApiResponse<Auction>> {
    return apiClient.put<Auction>(`/api/auctions/${id}`, data);
  },

  async deleteAuction(id: number): Promise<ApiResponse<any>> {
    return apiClient.delete(`/api/auctions/${id}`);
  },

  async saveAuctionRules(auctionId: number, data: Partial<AuctionRule>): Promise<ApiResponse<AuctionRule>> {
    return apiClient.put<AuctionRule>(`/api/auctions/${auctionId}/rules`, data);
  },

  async generateQueue(auctionId: number, strategy: string = 'ByCategory'): Promise<ApiResponse<AuctionQueueItem[]>> {
    return apiClient.post<AuctionQueueItem[]>(`/api/auctions/${auctionId}/queue/generate`, { auctionId, strategy });
  },

  async reorderQueue(auctionId: number, items: { queueId: number; setNumber: number; orderIndex: number }[]): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/queue/reorder`, { auctionId, items });
  },

  async syncToCricketHeroes(auctionId: number, options?: { tournamentName?: string; format?: string }): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/sync-to-cricketheroes`, options || {});
  },

  // Bidding Actions
  async placeBid(data: {
    auctionId: number;
    teamId: number;
    bidAmount: number;
    playerId?: number;
  }): Promise<ApiResponse<any>> {
    return apiClient.post('/api/bids/place', data);
  },

  async placeQuickBid(data: {
    auctionId: number;
    teamId: number;
    bidAmount?: number;
    incrementAmount?: number;
    playerId?: number;
  }): Promise<ApiResponse<any>> {
    return apiClient.post('/api/bids/place', data);
  },

  // Auctioneer Controls
  async startAuction(auctionId: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/start`);
  },

  async pauseAuction(auctionId: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/pause`);
  },

  async resumeAuction(auctionId: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/resume`);
  },

  async openBidding(auctionId: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/open-bidding`);
  },

  async hammerSold(auctionId: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/sold`);
  },

  async hammerUnsold(auctionId: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/unsold`);
  },

  async nextPlayer(auctionId: number, playerId?: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/next-player`, { playerId });
  },

  async resetTimer(auctionId: number, seconds: number = 30): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/timer?secondsRemaining=${seconds}&isPaused=false`);
  },
};
