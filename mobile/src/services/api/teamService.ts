import { apiClient } from './client';
import { ApiResponse, Team, TeamSquadMember, TeamPurseTransaction } from '../../types';

export const teamService = {
  async getTeams(params?: { seasonId?: number; status?: boolean; pageNumber?: number; pageSize?: number }): Promise<ApiResponse<Team[]>> {
    return apiClient.get<Team[]>('/api/teams', { pageSize: 20, ...params });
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
    managerName?: string;
    homeCity?: string;
    primaryColor?: string;
    secondaryColor?: string;
    password?: string;
    requestedPurse?: number;
    applicationNotes?: string;
  }): Promise<ApiResponse<any>> {
    const purse = data.requestedPurse || 1000000000;
    const payload = {
      seasonId: data.seasonId,
      teamName: (data.teamName || '').trim(),
      shortCode: (data.shortCode || '').trim().toUpperCase(),
      teamCode: (data.shortCode || '').trim().toUpperCase(),
      logo: data.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150',
      ownerName: (data.ownerName || '').trim(),
      ownerEmail: (data.ownerEmail || '').trim(),
      ownerPhone: (data.ownerPhone || '').trim(),
      managerName: (data.managerName || data.ownerName || '').trim(),
      homeCity: (data.homeCity || 'India').trim(),
      primaryColor: data.primaryColor || '#1E40AF',
      secondaryColor: data.secondaryColor || '#F59E0B',
      requestedPurse: purse,
      totalBudget: purse,
      purseBudget: purse,
      password: data.password || undefined,
      applicationNotes: data.applicationNotes || 'Submitted via Mobile App',
    };

    const res = await apiClient.post<any>('/api/public/franchise-register', payload);
    if (!res.success) {
      // Fallback try secondary endpoint without failing silently
      const fallbackRes = await apiClient.post<any>('/api/publicregistrations/franchise', payload);
      if (fallbackRes.success) {
        return fallbackRes;
      }
    }
    return res;
  },

  async directAddSquadPlayer(teamId: number, data: { playerId: number; boughtPrice?: number; deductFromPurse?: boolean; reason?: string }): Promise<ApiResponse<TeamSquadMember>> {
    return apiClient.post<TeamSquadMember>(`/api/teams/${teamId}/squad/direct-add`, { teamId, ...data });
  },

  async getAvailablePlayers(teamId: number, search?: string): Promise<ApiResponse<any[]>> {
    return apiClient.get<any[]>(`/api/teams/${teamId}/available-players`, { search });
  },

  async removeSquadMember(squadId: number): Promise<ApiResponse<void>> {
    return apiClient.delete<void>(`/api/teams/squad/${squadId}`);
  },

  async assignCaptaincy(teamId: number, data: { captainPlayerId?: number; viceCaptainPlayerId?: number }): Promise<ApiResponse<void>> {
    return apiClient.post<void>(`/api/teams/${teamId}/squad/assign-roles`, { teamId, ...data });
  },
};
