import apiClient from './client';
import { ApiResponse, Team, TeamSquadMember, TeamPurseTransaction } from '../types';

export const teamApi = {
  getTeams: async (seasonId?: number): Promise<Team[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/teams', { params: { seasonId, pageSize: 100 } });
    if (res.data.data && Array.isArray(res.data.data.items)) {
      return res.data.data.items;
    }
    return Array.isArray(res.data.data) ? res.data.data : [];
  },

  getTeamById: async (id: number): Promise<Team> => {
    const res = await apiClient.get<ApiResponse<Team>>(`/teams/${id}`);
    return res.data.data!;
  },

  createTeam: async (data: Partial<Team>): Promise<Team> => {
    const res = await apiClient.post<ApiResponse<Team>>('/teams', data);
    return res.data.data!;
  },

  updateTeam: async (id: number, data: Partial<Team>): Promise<Team> => {
    const res = await apiClient.put<ApiResponse<Team>>(`/teams/${id}`, data);
    return res.data.data!;
  },

  deleteTeam: async (id: number): Promise<void> => {
    await apiClient.delete(`/teams/${id}`);
  },

  getTeamSquad: async (teamId: number): Promise<TeamSquadMember[]> => {
    const res = await apiClient.get<ApiResponse<TeamSquadMember[]>>(`/teams/${teamId}/squad`);
    return res.data.data || [];
  },

  assignCaptaincy: async (teamId: number, data: { captainPlayerId?: number; viceCaptainPlayerId?: number }): Promise<void> => {
    await apiClient.post(`/teams/${teamId}/squad/assign-roles`, { teamId, ...data });
  },

  getTeamPurseTransactions: async (teamId: number): Promise<TeamPurseTransaction[]> => {
    const res = await apiClient.get<ApiResponse<any>>(`/teams/${teamId}/purse/transactions`);
    if (res.data.data && Array.isArray(res.data.data.items)) {
      return res.data.data.items;
    }
    return Array.isArray(res.data.data) ? res.data.data : [];
  },

  adjustPurse: async (teamId: number, data: { amount: number; transactionType: number; description: string }): Promise<void> => {
    await apiClient.post(`/teams/${teamId}/purse/adjust`, { teamId, ...data });
  },

  publicRegisterFranchise: async (data: any): Promise<Team> => {
    const res = await apiClient.post<ApiResponse<Team>>('/public/franchise-register', data);
    return res.data.data!;
  },

  approveFranchise: async (teamId: number, data: { approvedPurse?: number; maxSquadSize?: number; minSquadSize?: number; maxForeignPlayers?: number; isApproved: boolean }): Promise<Team> => {
    const res = await apiClient.post<ApiResponse<Team>>(`/teams/${teamId}/approve-franchise`, data);
    return res.data.data!;
  },

  directAddSquadPlayer: async (teamId: number, data: { playerId: number; boughtPrice?: number; deductFromPurse?: boolean; reason?: string }): Promise<TeamSquadMember> => {
    const res = await apiClient.post<ApiResponse<TeamSquadMember>>(`/teams/${teamId}/squad/direct-add`, { teamId, ...data });
    return res.data.data!;
  },

  getAvailablePlayers: async (teamId: number, search?: string): Promise<any[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>(`/teams/${teamId}/available-players`, { params: { search } });
    return res.data.data || [];
  },

  removeSquadMember: async (squadId: number): Promise<void> => {
    await apiClient.delete(`/teams/squad/${squadId}`);
  }
};
