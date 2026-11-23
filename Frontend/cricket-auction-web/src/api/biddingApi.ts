import apiClient from './client';
import { ApiResponse, LiveAuctionState, BidHistory, AuctionResult } from '../types';

export const biddingApi = {
  getLiveState: async (auctionId: number): Promise<LiveAuctionState> => {
    const res = await apiClient.get<ApiResponse<LiveAuctionState>>(`/bids/live/${auctionId}`);
    return res.data.data!;
  },

  placeBid: async (data: { auctionId: number; playerId: number; bidAmount: number; teamId?: number }): Promise<void> => {
    const res = await apiClient.post<ApiResponse>('/bids/place', data);
    if (!res.data.success) {
      throw new Error(res.data.message || 'Bid rejected');
    }
  },

  getBidHistory: async (auctionId: number, playerId?: number): Promise<BidHistory[]> => {
    const res = await apiClient.get<ApiResponse<BidHistory[]>>(`/bids/history/${auctionId}`, { params: { playerId } });
    return res.data.data || [];
  },

  // Auctioneer Live Controls
  startAuction: async (auctionId: number): Promise<LiveAuctionState> => {
    const res = await apiClient.post<ApiResponse<LiveAuctionState>>(`/auctions/${auctionId}/start`);
    return res.data.data!;
  },

  pauseAuction: async (auctionId: number): Promise<LiveAuctionState> => {
    const res = await apiClient.post<ApiResponse<LiveAuctionState>>(`/auctions/${auctionId}/pause`);
    return res.data.data!;
  },

  resumeAuction: async (auctionId: number): Promise<LiveAuctionState> => {
    const res = await apiClient.post<ApiResponse<LiveAuctionState>>(`/auctions/${auctionId}/resume`);
    return res.data.data!;
  },

  completeAuction: async (auctionId: number): Promise<LiveAuctionState> => {
    const res = await apiClient.post<ApiResponse<LiveAuctionState>>(`/auctions/${auctionId}/complete`);
    return res.data.data!;
  },

  resetAuction: async (auctionId: number): Promise<LiveAuctionState> => {
    const res = await apiClient.post<ApiResponse<LiveAuctionState>>(`/auctions/${auctionId}/reset`);
    return res.data.data!;
  },

  nextPlayer: async (auctionId: number, playerId?: number): Promise<LiveAuctionState> => {
    const res = await apiClient.post<ApiResponse<LiveAuctionState>>(`/auctions/${auctionId}/next-player`, { playerId });
    return res.data.data!;
  },

  openBidding: async (auctionId: number): Promise<LiveAuctionState> => {
    const res = await apiClient.post<ApiResponse<LiveAuctionState>>(`/auctions/${auctionId}/open-bidding`);
    return res.data.data!;
  },

  markSold: async (auctionId: number): Promise<AuctionResult> => {
    const res = await apiClient.post<ApiResponse<AuctionResult>>(`/auctions/${auctionId}/sold`);
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to mark sold');
    }
    return res.data.data;
  },

  markUnsold: async (auctionId: number): Promise<AuctionResult> => {
    const res = await apiClient.post<ApiResponse<AuctionResult>>(`/auctions/${auctionId}/unsold`);
    return res.data.data!;
  },

  handleTimeout: async (auctionId: number, playerId?: number): Promise<LiveAuctionState> => {
    const res = await apiClient.post<ApiResponse<LiveAuctionState>>(`/auctions/${auctionId}/handle-timeout`, { playerId });
    return res.data.data!;
  },

  skipPlayer: async (auctionId: number): Promise<LiveAuctionState> => {
    const res = await apiClient.post<ApiResponse<LiveAuctionState>>(`/auctions/${auctionId}/skip-player`);
    return res.data.data!;
  },

  reAuctionPlayer: async (auctionId: number, playerId: number, newBasePrice?: number): Promise<LiveAuctionState> => {
    const res = await apiClient.post<ApiResponse<LiveAuctionState>>(`/auctions/${auctionId}/reauction`, { playerId, newBasePrice });
    return res.data.data!;
  },

  getAuctionResults: async (auctionId: number): Promise<AuctionResult[]> => {
    const res = await apiClient.get<ApiResponse<AuctionResult[]>>(`/auctions/${auctionId}/results`);
    return res.data.data || [];
  },

  updateTimer: async (auctionId: number, secondsRemaining: number, isPaused: boolean = false, isDisabled?: boolean): Promise<void> => {
    await apiClient.post(`/auctions/${auctionId}/timer`, null, { params: { secondsRemaining, isPaused, isDisabled } });
  }
};
