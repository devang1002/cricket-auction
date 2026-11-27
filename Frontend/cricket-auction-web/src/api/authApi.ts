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

  updateProfile: async (data: { fullName: string; phoneNumber?: string; avatarUrl?: string }): Promise<User> => {
    const res = await apiClient.put<ApiResponse<User>>('/auth/profile', data);
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to update profile');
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
  },

  getRoles: async () => {
    const res = await apiClient.get<ApiResponse<any[]>>('/auth/roles');
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to fetch roles');
    }
    return res.data.data;
  },

  getRolePermissions: async (roleId: number): Promise<any[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>(`/auth/roles/${roleId}/permissions`);
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to fetch role permissions');
    }
    return res.data.data;
  },

  getPermissions: async () => {
    const res = await apiClient.get<ApiResponse<any[]>>('/auth/permissions');
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to fetch permissions');
    }
    return res.data.data;
  },

  createPermission: async (data: { name: string; code: string; module: string; description?: string; assignToRoleId?: number }): Promise<any> => {
    const res = await apiClient.post<ApiResponse<any>>('/auth/permissions', data);
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to create permission');
    }
    return res.data.data;
  },

  updateRolePermissions: async (data: { roleId: number; permissionIds: number[] }): Promise<void> => {
    const res = await apiClient.put<ApiResponse>('/auth/roles/permissions', data);
    if (!res.data.success) {
      throw new Error(res.data.message || 'Failed to update role permissions');
    }
  },

  getUsers: async (pageNumber: number = 1, pageSize: number = 50, role?: number) => {
    const params: any = { pageNumber, pageSize };
    if (role !== undefined) params.role = role;
    const res = await apiClient.get<ApiResponse<any>>('/users', { params });
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to fetch users');
    }
    return res.data.data;
  },

  updateUser: async (id: number, data: any) => {
    const res = await apiClient.put<ApiResponse<User>>(`/users/${id}`, data);
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Failed to update user');
    }
    return res.data.data;
  },

  deleteUser: async (id: number): Promise<void> => {
    const res = await apiClient.delete<ApiResponse>(`/users/${id}`);
    if (!res.data.success) {
      throw new Error(res.data.message || 'Failed to delete user');
    }
  }
};
