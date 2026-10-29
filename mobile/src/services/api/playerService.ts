import { apiClient } from './client';
import { ApiResponse, Player, PlayerCategory, PlayerRegistration, PagedResponse } from '../../types';

export const playerService = {
  async getPlayers(params?: {
    search?: string;
    playerType?: number;
    country?: string;
    categoryId?: number;
    status?: number;
    pageNumber?: number;
    pageSize?: number;
  }): Promise<ApiResponse<PagedResponse<Player> | Player[]>> {
    return apiClient.get<PagedResponse<Player> | Player[]>('/api/players', params);
  },

  async getPlayerById(id: number): Promise<ApiResponse<Player>> {
    return apiClient.get<Player>(`/api/players/${id}`);
  },

  async createPlayer(data: Partial<Player>): Promise<ApiResponse<Player>> {
    return apiClient.post<Player>('/api/players', data);
  },

  async updatePlayer(id: number, data: Partial<Player>): Promise<ApiResponse<Player>> {
    return apiClient.put<Player>(`/api/players/${id}`, data);
  },

  async deletePlayer(id: number): Promise<ApiResponse<any>> {
    return apiClient.delete(`/api/players/${id}`);
  },

  async getCategories(): Promise<ApiResponse<PlayerCategory[]>> {
    return apiClient.get<PlayerCategory[]>('/api/players/categories');
  },

  async getPendingRegistrations(auctionId?: number): Promise<ApiResponse<PlayerRegistration[]>> {
    return apiClient.get<PlayerRegistration[]>('/api/players/registrations/pending', { auctionId });
  },

  async getRegistrations(auctionId?: number, params?: { status?: number; categoryId?: number; pageSize?: number }): Promise<ApiResponse<PlayerRegistration[]>> {
    return apiClient.get<PlayerRegistration[]>('/api/players/registrations', { auctionId, pageSize: 300, ...params });
  },

  async approveRegistration(
    registrationId: number,
    categoryId?: number,
    basePrice?: number,
    setNumber?: number
  ): Promise<ApiResponse<any>> {
    return apiClient.post('/api/players/registrations/approve', {
      registrationId,
      isApproved: true,
      categoryId,
      basePrice,
      finalBasePrice: basePrice,
      setNumber,
    });
  },

  async rejectRegistration(registrationId: number, reason?: string): Promise<ApiResponse<any>> {
    return apiClient.post('/api/players/registrations/approve', {
      registrationId,
      isApproved: false,
      reason,
    });
  },

  async bulkUpdateRegistrations(data: {
    registrationIds: number[];
    isApproved?: boolean;
    categoryId?: number;
    basePrice?: number;
  }): Promise<ApiResponse<any>> {
    return apiClient.post('/api/players/registrations/bulk-update', data);
  },

  async bulkRegisterPlayers(auctionId: number, playerIds: number[], categoryId: number, basePrice: number, setNumber: number = 1): Promise<ApiResponse<any>> {
    return apiClient.post('/api/players/register/bulk', {
      auctionId,
      playerIds,
      categoryId,
      basePrice,
      customBasePrice: basePrice,
      setNumber,
    });
  },

  // Retentions & Releases
  async getRetentions(seasonId: number): Promise<ApiResponse<any[]>> {
    return apiClient.get<any[]>(`/api/retentions/${seasonId}`);
  },

  async retainPlayer(data: {
    seasonId: number;
    teamId: number;
    playerId: number;
    retentionCost: number;
    slotNumber?: number;
  }): Promise<ApiResponse<any>> {
    return apiClient.post('/api/retentions', data);
  },

  async releasePlayer(data: {
    seasonId: number;
    teamId: number;
    playerId: number;
    reason?: string;
  }): Promise<ApiResponse<any>> {
    return apiClient.post('/api/retentions/release', data);
  },

  async registerPlayer(data: {
    seasonId: number;
    auctionId?: number;
    firstName: string;
    lastName: string;
    displayName: string;
    email: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    nationality: string;
    playerType: number;
    battingStyle: number;
    bowlingStyle: number;
    isWicketKeeper: boolean;
    basePrice?: number;
    categoryId?: number;
  }): Promise<ApiResponse<any>> {
    return apiClient.post('/api/publicregistrations/player', data);
  },

  async getActiveLeagues(): Promise<ApiResponse<any[]>> {
    try {
      return await apiClient.get<any[]>('/api/public/active-leagues');
    } catch {
      return apiClient.get<any[]>('/api/seasons');
    }
  },

  async selfNominatePlayer(data: any): Promise<ApiResponse<any>> {
    try {
      return await apiClient.post<any>('/api/public/player-nominate', data);
    } catch {
      return apiClient.post<any>('/api/publicregistrations/player', data);
    }
  },
};


