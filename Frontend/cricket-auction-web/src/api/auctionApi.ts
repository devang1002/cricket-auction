import apiClient from './client';
import { ApiResponse, Auction, AuctionRule, AuctionQueueItem, Season } from '../types';

export const auctionApi = {
  // Seasons
  getSeasons: async (): Promise<Season[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/seasons');
    if (res.data.data && Array.isArray(res.data.data.items)) {
      return res.data.data.items;
    }
    return Array.isArray(res.data.data) ? res.data.data : [];
  },

  getSeasonById: async (id: number): Promise<Season> => {
    const res = await apiClient.get<ApiResponse<Season>>(`/seasons/${id}`);
    return res.data.data!;
  },

  createSeason: async (data: Partial<Season>): Promise<Season> => {
    const res = await apiClient.post<ApiResponse<Season>>('/seasons', data);
    return res.data.data!;
  },

  updateSeason: async (id: number, data: Partial<Season>): Promise<Season> => {
    const res = await apiClient.put<ApiResponse<Season>>(`/seasons/${id}`, data);
    return res.data.data!;
  },

  deleteSeason: async (id: number): Promise<void> => {
    await apiClient.delete(`/seasons/${id}`);
  },

  // Auctions
  getAuctions: async (params?: { seasonId?: number; status?: number }): Promise<Auction[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/auctions', { params });
    if (res.data.data && Array.isArray(res.data.data.items)) {
      return res.data.data.items;
    }
    return Array.isArray(res.data.data) ? res.data.data : [];
  },

  getAuctionById: async (id: number): Promise<Auction> => {
    const res = await apiClient.get<ApiResponse<Auction>>(`/auctions/${id}`);
    return res.data.data!;
  },

  createAuction: async (data: Partial<Auction>): Promise<Auction> => {
    const res = await apiClient.post<ApiResponse<Auction>>('/auctions', data);
    return res.data.data!;
  },

  updateAuction: async (id: number, data: Partial<Auction>): Promise<Auction> => {
    const res = await apiClient.put<ApiResponse<Auction>>(`/auctions/${id}`, data);
    return res.data.data!;
  },

  deleteAuction: async (id: number): Promise<void> => {
    await apiClient.delete(`/auctions/${id}`);
  },

  // Auction Rules
  getAuctionRule: async (auctionId: number): Promise<AuctionRule> => {
    const res = await apiClient.get<ApiResponse<AuctionRule>>(`/auctions/${auctionId}/rules`);
    return res.data.data!;
  },

  saveAuctionRule: async (data: Partial<AuctionRule>): Promise<AuctionRule> => {
    const res = await apiClient.put<ApiResponse<AuctionRule>>(`/auctions/${data.auctionId}/rules`, data);
    return res.data.data!;
  },

  // Auction Queue
  getAuctionQueue: async (auctionId: number): Promise<AuctionQueueItem[]> => {
    const res = await apiClient.get<ApiResponse<any>>(`/auctions/${auctionId}/queue`);
    if (res.data.data && Array.isArray(res.data.data.items)) {
      return res.data.data.items;
    }
    return Array.isArray(res.data.data) ? res.data.data : [];
  },

  generateQueue: async (auctionId: number, strategy: string = 'ByCategory'): Promise<AuctionQueueItem[]> => {
    const res = await apiClient.post<ApiResponse<AuctionQueueItem[]>>(`/auctions/${auctionId}/queue/generate`, { auctionId, strategy });
    return res.data.data || [];
  },

  reorderQueue: async (auctionId: number, items: { queueId: number; setNumber: number; orderIndex: number }[]): Promise<void> => {
    await apiClient.post(`/auctions/${auctionId}/queue/reorder`, { auctionId, items });
  },

  addPlayerToQueue: async (auctionId: number, playerId: number, setNumber: number = 1): Promise<void> => {
    await apiClient.post(`/auctions/${auctionId}/queue/${playerId}?setNumber=${setNumber}`);
  },

  removePlayerFromQueue: async (auctionId: number, playerId: number): Promise<void> => {
    await apiClient.delete(`/auctions/${auctionId}/queue/${playerId}`);
  },

  syncToCricketHeroes: async (auctionId: number, options?: { tournamentName?: string; format?: string; cricketHeroesApiUrl?: string }): Promise<any> => {
    const res = await apiClient.post<ApiResponse<any>>(`/auctions/${auctionId}/sync-to-cricketheroes`, options || {});
    return res.data;
  }
};
