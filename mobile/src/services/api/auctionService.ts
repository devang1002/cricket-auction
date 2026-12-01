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
    const res = await apiClient.get<any>('/api/auctions', params, { skipCache: true, ttlMs: 0 });
    if (res.success && res.data) {
      const items = Array.isArray(res.data)
        ? res.data
        : (res.data as any)?.items || (res.data as any)?.data || [];
      return {
        ...res,
        data: items,
      };
    }
    return {
      ...res,
      data: [],
    };
  },

  async getAuctionById(id: number): Promise<ApiResponse<Auction>> {
    return apiClient.get<Auction>(`/api/auctions/${id}`, undefined, { skipCache: true, ttlMs: 0 });
  },

  async getLiveAuctionState(auctionId: number): Promise<ApiResponse<LiveAuctionState>> {
    const res = await apiClient.get<LiveAuctionState>(`/api/bids/live/${auctionId}`, undefined, { skipCache: true, ttlMs: 0 });
    return res;
  },

  async getAuctionRules(auctionId: number): Promise<ApiResponse<AuctionRule>> {
    return apiClient.get<AuctionRule>(`/api/auctions/${auctionId}/rules`, undefined, { skipCache: true, ttlMs: 0 });
  },

  async getBidHistory(auctionId: number, playerId?: number): Promise<ApiResponse<BidHistory[]>> {
    return apiClient.get<BidHistory[]>(`/api/bids/history/${auctionId}`, { playerId }, { skipCache: true, ttlMs: 0 });
  },

  async getUpcomingQueue(auctionId: number, setNumber?: number): Promise<ApiResponse<AuctionQueueItem[]>> {
    const res = await apiClient.get<any>(`/api/auctions/${auctionId}/queue`, { setNumber }, { skipCache: true, ttlMs: 0 });
    if (res.success && res.data) {
      const items = Array.isArray(res.data)
        ? res.data
        : (res.data as any)?.items || (res.data as any)?.data || [];
      return {
        ...res,
        data: items,
      };
    }
    return {
      ...res,
      data: [],
    };
  },

  async getSoldResults(auctionId: number): Promise<ApiResponse<AuctionResult[]>> {
    const res = await apiClient.get<any>(`/api/auctions/${auctionId}/results`, undefined, { skipCache: true, ttlMs: 0 });
    if (res.success && res.data) {
      const items = Array.isArray(res.data)
        ? res.data
        : (res.data as any)?.items || (res.data as any)?.data || [];
      return {
        ...res,
        data: items,
      };
    }
    return {
      ...res,
      data: [],
    };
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
    playerId: number;
    bidAmount: number;
    teamId?: number;
  }): Promise<ApiResponse<any>> {
    return apiClient.post('/api/bids/place', {
      auctionId: data.auctionId,
      playerId: data.playerId,
      bidAmount: data.bidAmount,
      teamId: data.teamId,
    });
  },

  async placeQuickBid(data: {
    auctionId: number;
    playerId: number;
    bidAmount: number;
    teamId?: number;
  }): Promise<ApiResponse<any>> {
    return apiClient.post('/api/bids/place', {
      auctionId: data.auctionId,
      playerId: data.playerId,
      bidAmount: data.bidAmount,
      teamId: data.teamId,
    });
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

  async skipPlayer(auctionId: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/skip-player`);
  },

  async handleTimeout(auctionId: number, playerId?: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/handle-timeout`, { playerId });
  },

  async reAuctionPlayer(auctionId: number, playerId: number, newBasePrice?: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/reauction`, { playerId, newBasePrice });
  },

  async resetTimer(auctionId: number, seconds: number = 30): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/timer?secondsRemaining=${seconds}&isPaused=false`);
  },

  async updateTimer(auctionId: number, secondsRemaining: number, isPaused: boolean = false, isDisabled?: boolean): Promise<ApiResponse<any>> {
    let url = `/api/auctions/${auctionId}/timer?secondsRemaining=${secondsRemaining}&isPaused=${isPaused}`;
    if (isDisabled !== undefined) {
      url += `&isDisabled=${isDisabled}`;
    }
    return apiClient.post(url);
  },

  async completeAuction(auctionId: number): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/auctions/${auctionId}/complete`);
  },
};
