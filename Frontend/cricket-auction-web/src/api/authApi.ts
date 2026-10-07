import apiClient from './client';
import { ApiResponse, AuthResponse, User } from '../types';

export const authApi = {
  login: async (credentials: { usernameOrEmail: string; password: string }): Promise<AuthResponse> => {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', credentials);
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Login failed');
    }
    return res.data.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const res = await apiClient.get<ApiResponse<User>>('/auth/me');
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to fetch current user');
    }
    return res.data.data;
  },

  changePassword: async (data: { currentPassword: string; newPassword: string }): Promise<void> => {
    const res = await apiClient.post<ApiResponse>('/auth/change-password', data);
    if (!res.data.success) {
      throw new Error(res.data.message || 'Failed to change password');
    }
  },

  registerUser: async (data: { fullName: string; email: string; password: string; phoneNumber?: string; username?: string }): Promise<User> => {
    const res = await apiClient.post<ApiResponse<User>>('/auth/signup', data);
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Registration failed');
    }
    return res.data.data;
  }
};
