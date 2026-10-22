import { apiClient } from './client';
import { ApiResponse, Team, TeamSquadMember, TeamPurseTransaction } from '../../types';

export const teamService = {
  async getTeams(params?: { seasonId?: number; status?: boolean; pageNumber?: number; pageSize?: number }): Promise<ApiResponse<Team[]>> {
    return apiClient.get<Team[]>('/api/teams', { pageSize: 100, ...params });
  },

  async getTeamById(id: number): Promise<ApiResponse<Team>> {
    return apiClient.get<Team>(`/api/teams/${id}`);
  },

  async createTeam(data: Partial<Team>): Promise<ApiResponse<Team>> {
    return apiClient.post<Team>('/api/teams', data);
  },

  async updateTeam(id: number, data: Partial<Team>): Promise<ApiResponse<Team>> {
    return apiClient.put<Team>(`/api/teams/${id}`, data);
  },

  async deleteTeam(id: number): Promise<ApiResponse<any>> {
    return apiClient.delete(`/api/teams/${id}`);
  },

  async getTeamSquad(teamId: number): Promise<ApiResponse<TeamSquadMember[]>> {
    return apiClient.get<TeamSquadMember[]>(`/api/teams/${teamId}/squad`);
  },

  async getPurseHistory(teamId: number): Promise<ApiResponse<TeamPurseTransaction[]>> {
    return apiClient.get<TeamPurseTransaction[]>(`/api/teams/${teamId}/purse-history`);
  },

  async adjustPurse(teamId: number, data: {
    amount: number;
    transactionType: number;
    description: string;
  }): Promise<ApiResponse<any>> {
    return apiClient.post(`/api/teams/${teamId}/purse/adjust`, { teamId, ...data });
  },

  async approveFranchise(teamId: number, data: {
    approvedPurse?: number;
    maxSquadSize?: number;
    minSquadSize?: number;
    maxForeignPlayers?: number;
    isApproved: boolean;
  }): Promise<ApiResponse<Team>> {
    return apiClient.post<Team>(`/api/teams/${teamId}/approve-franchise`, data);
  },

  async rejectFranchise(teamId: number, deleteRecord: boolean = false): Promise<ApiResponse<any>> {
    if (deleteRecord) {
      return apiClient.delete(`/api/teams/${teamId}`);
    }
    return apiClient.post<Team>(`/api/teams/${teamId}/approve-franchise`, { isApproved: false });
  },

  async registerFranchise(data: {
    seasonId: number;
    teamName: string;
    shortCode: string;
    logo?: string;
    ownerName: string;
    ownerEmail: string;
    ownerPhone?: string;
    homeCity?: string;
    primaryColor?: string;
    secondaryColor?: string;
    password?: string;
    requestedPurse?: number;
  }): Promise<ApiResponse<any>> {
    try {
      return await apiClient.post('/api/public/franchise-register', {
        ...data,
        requestedPurse: data.requestedPurse || 1000000000,
        teamCode: data.shortCode,
      });
    } catch {
      return apiClient.post('/api/publicregistrations/franchise', data);
    }
  },
};
