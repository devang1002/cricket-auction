import apiClient from './client';
import { ApiResponse, AuctionAnalytics, LeaderboardSummary, AuditLog, NotificationItem, User, PagedResponse } from '../types';

export const reportApi = {
  getAuctionAnalytics: async (auctionId: number): Promise<AuctionAnalytics> => {
    const res = await apiClient.get<ApiResponse<AuctionAnalytics>>(`/analytics/auction/${auctionId}`);
    return res.data.data!;
  },

  getLeaderboard: async (auctionId: number): Promise<LeaderboardSummary> => {
    const res = await apiClient.get<ApiResponse<LeaderboardSummary>>(`/analytics/leaderboard/${auctionId}`);
    return res.data.data!;
  },

  getTeamAnalytics: async (teamId: number): Promise<any> => {
    const res = await apiClient.get<ApiResponse<any>>(`/analytics/team/${teamId}`);
    return res.data.data!;
  },

  getNotifications: async (params?: { isRead?: boolean }): Promise<NotificationItem[]> => {
    const res = await apiClient.get<ApiResponse<NotificationItem[]>>('/notifications', { params });
    return res.data.data || [];
  },

  markNotificationAsRead: async (id: number): Promise<void> => {
    await apiClient.post(`/notifications/${id}/read`);
  },

  getAuditLogs: async (params?: { pageNumber?: number; pageSize?: number; action?: string; module?: string }): Promise<PagedResponse<AuditLog>> => {
    const res = await apiClient.get<ApiResponse<PagedResponse<AuditLog>>>('/audit-logs', { params });
    return res.data.data!;
  },

  downloadCsvReport: async (reportType: string, id: number): Promise<void> => {
    const response = await apiClient.get(`/reports/${reportType}/${id}/export`, {
      responseType: 'blob'
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${reportType}_report_${id}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
};

export const adminApi = {
  getUsers: async (): Promise<User[]> => {
    const res = await apiClient.get<ApiResponse<User[]>>('/users');
    return res.data.data || [];
  },

  createUser: async (data: Partial<User> & { password?: string }): Promise<User> => {
    const res = await apiClient.post<ApiResponse<User>>('/users', data);
    return res.data.data!;
  },

  updateUser: async (id: number, data: Partial<User>): Promise<User> => {
    const res = await apiClient.put<ApiResponse<User>>(`/users/${id}`, data);
    return res.data.data!;
  },

  toggleUserStatus: async (id: number): Promise<void> => {
    await apiClient.post(`/users/${id}/toggle-status`);
  },

  getSystemSettings: async (): Promise<any> => {
    const res = await apiClient.get<ApiResponse<any>>('/system-settings');
    return res.data.data || {};
  },

  saveSystemSettings: async (settings: any): Promise<void> => {
    await apiClient.post('/system-settings', settings);
  }
};
