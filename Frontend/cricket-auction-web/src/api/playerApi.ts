import apiClient from './client';
import { ApiResponse, PagedResponse, Player, PlayerCategory, PlayerRegistration } from '../types';

export const playerApi = {
  getPlayers: async (params?: {
    pageNumber?: number;
    pageSize?: number;
    search?: string;
    searchTerm?: string;
    playerType?: number;
    country?: string;
    isOverseas?: boolean;
    isActive?: boolean;
  }): Promise<PagedResponse<Player>> => {
    const queryParams = {
      ...params,
      searchTerm: params?.search || params?.searchTerm,
      search: params?.search || params?.searchTerm
    };
    const res = await apiClient.get<ApiResponse<PagedResponse<Player>>>('/players', { params: queryParams });
    return res.data.data!;
  },

  getPlayerById: async (id: number): Promise<Player> => {
    const res = await apiClient.get<ApiResponse<any>>(`/players/${id}`);
    const data = res.data.data;
    if (data && data.player) {
      return {
        ...data.player,
        registrations: data.auctionRegistrations,
        auctionHistory: data.auctionHistory
      };
    }
    return data;
  },

  createPlayer: async (data: Partial<Player>): Promise<Player> => {
    const res = await apiClient.post<ApiResponse<any>>('/players', data);
    const resData = res.data.data;
    if (resData && resData.player) {
      return resData.player;
    }
    return resData || (data as Player);
  },

  updatePlayer: async (id: number, data: Partial<Player>): Promise<Player> => {
    const res = await apiClient.put<ApiResponse<any>>(`/players/${id}`, data);
    const resData = res.data.data;
    if (resData && resData.player) {
      return resData.player;
    }
    return resData || (data as Player);
  },

  deletePlayer: async (id: number): Promise<void> => {
    await apiClient.delete(`/players/${id}`);
  },

  // Categories
  getCategories: async (): Promise<PlayerCategory[]> => {
    const res = await apiClient.get<ApiResponse<PlayerCategory[]>>('/players/categories');
    return res.data.data || [];
  },

  saveCategory: async (data: Partial<PlayerCategory>): Promise<PlayerCategory> => {
    if (data.id) {
      const res = await apiClient.put<ApiResponse<PlayerCategory>>(`/players/categories/${data.id}`, data);
      return res.data.data!;
    }
    const res = await apiClient.post<ApiResponse<PlayerCategory>>('/players/categories', data);
    return res.data.data!;
  },

  deleteCategory: async (id: number): Promise<void> => {
    await apiClient.delete(`/players/categories/${id}`);
  },

  // Player Registrations
  getRegistrations: async (auctionId?: number, params?: { status?: number; categoryId?: number; pageSize?: number; pageNumber?: number }): Promise<PlayerRegistration[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/players/registrations', { params: { auctionId, pageSize: 1000, ...params } });
    if (res.data.data && Array.isArray(res.data.data.items)) {
      return res.data.data.items;
    }
    return Array.isArray(res.data.data) ? res.data.data : [];
  },

  registerPlayer: async (data: { auctionId: number; playerId: number; categoryId: number; basePrice: number; customBasePrice?: number; jerseyNumber?: number; setNumber?: number }): Promise<PlayerRegistration> => {
    const res = await apiClient.post<ApiResponse<PlayerRegistration>>('/players/register', {
      ...data,
      customBasePrice: data.customBasePrice ?? data.basePrice,
      basePrice: data.basePrice
    });
    return res.data.data!;
  },

  bulkRegisterPlayers: async (auctionId: number, playerIds: number[], categoryId: number, basePrice: number, setNumber?: number): Promise<void> => {
    await apiClient.post('/players/register/bulk', { 
      auctionId, 
      playerIds, 
      categoryId, 
      basePrice,
      customBasePrice: basePrice,
      setNumber: setNumber || 1
    });
  },

  approveRegistration: async (data: { registrationId: number; isApproved: boolean; categoryId?: number; finalBasePrice?: number; basePrice?: number; setNumber?: number }): Promise<void> => {
    await apiClient.post('/players/registrations/approve', {
      ...data,
      finalBasePrice: data.finalBasePrice ?? data.basePrice,
      basePrice: data.basePrice ?? data.finalBasePrice
    });
  },

  bulkUpdateRegistrations: async (data: {
    registrationIds?: number[];
    auctionId?: number;
    categoryId?: number;
    basePrice?: number;
    customBasePrice?: number;
    setNumber?: number;
    isApproved?: boolean;
  }): Promise<void> => {
    await apiClient.post('/players/registrations/bulk-update', {
      ...data,
      customBasePrice: data.customBasePrice ?? data.basePrice,
      basePrice: data.basePrice ?? data.customBasePrice
    });
  },

  selfNominatePlayer: async (data: any): Promise<any> => {
    const res = await apiClient.post<ApiResponse<any>>('/public/player-nominate', data);
    return res.data.data;
  },

  getActiveLeagues: async (): Promise<any[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/public/active-leagues');
    return res.data.data || [];
  },

  // Retentions & Releases
  getRetentions: async (seasonId?: number, teamId?: number) => {
    const res = await apiClient.get<ApiResponse<any[]>>('/retentions', { params: { seasonId, teamId } });
    return res.data.data || [];
  },

  retainPlayer: async (data: { seasonId: number; teamId: number; playerId: number; retentionPrice: number }) => {
    const res = await apiClient.post<ApiResponse<any>>('/retentions', data);
    return res.data.data;
  },

  getReleases: async (seasonId?: number, teamId?: number) => {
    const res = await apiClient.get<ApiResponse<any[]>>('/releases', { params: { seasonId, teamId } });
    return res.data.data || [];
  },

  releasePlayer: async (data: { teamId: number; playerId: number; reason?: string }) => {
    const res = await apiClient.post<ApiResponse<any>>('/releases', data);
    return res.data.data;
  }
};
