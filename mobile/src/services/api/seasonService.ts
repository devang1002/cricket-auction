import { apiClient } from './client';
import { ApiResponse, Season } from '../../types';

export const seasonService = {
  async getSeasons(params?: { status?: number; pageNumber?: number; pageSize?: number }): Promise<ApiResponse<Season[]>> {
    return apiClient.get<Season[]>('/api/seasons', { pageSize: 20, ...params });
  },

  async getActiveSeason(): Promise<ApiResponse<Season>> {
    return apiClient.get<Season>('/api/seasons/active');
  },

  async getSeasonById(id: number): Promise<ApiResponse<Season>> {
    return apiClient.get<Season>(`/api/seasons/${id}`);
  },

  async createSeason(data: {
    name: string;
    code: string;
    description?: string;
    startDate: string;
    endDate: string;
    registrationStartDate?: string;
    registrationEndDate?: string;
    franchiseRegistrationFee?: number;
    franchiseDefaultPurse?: number;
    status?: number;
  }): Promise<ApiResponse<Season>> {
    return apiClient.post<Season>('/api/seasons', data);
  },

  async updateSeason(id: number, data: Partial<Season>): Promise<ApiResponse<Season>> {
    return apiClient.put<Season>(`/api/seasons/${id}`, data);
  },

  async deleteSeason(id: number): Promise<ApiResponse<any>> {
    return apiClient.delete(`/api/seasons/${id}`);
  },
};
