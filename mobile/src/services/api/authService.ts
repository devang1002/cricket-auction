import { apiClient } from './client';
import { storageService } from '../storage/storageService';
import { AuthResponse, ApiResponse, User, UserRoleType } from '../../types';

export interface LoginDto {
  usernameOrEmail: string;
  password?: string;
  roleType?: UserRoleType;
}

export interface SignupDto {
  username: string;
  email: string;
  password?: string;
  fullName: string;
  phoneNumber?: string;
}

export const authService = {
  async login(credentials: LoginDto): Promise<ApiResponse<AuthResponse>> {
    const res = await apiClient.post<AuthResponse>('/api/auth/login', credentials);
    if (res.success && res.data) {
      if (res.data.token) {
        await storageService.setToken(res.data.token);
      }
      if (res.data.user) {
        await storageService.setUser(res.data.user);
      }
    }
    return res;
  },

  async signup(data: SignupDto): Promise<ApiResponse<AuthResponse>> {
    const res = await apiClient.post<AuthResponse>('/api/auth/signup', data);
    if (res.success && res.data) {
      if (res.data.token) {
        await storageService.setToken(res.data.token);
      }
      if (res.data.user) {
        await storageService.setUser(res.data.user);
      }
    }
    return res;
  },

  async getCurrentUser(): Promise<ApiResponse<User>> {
    return apiClient.get<User>('/api/auth/me');
  },

  async logout(): Promise<void> {
    await storageService.clearSession();
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<ApiResponse<boolean>> {
    return apiClient.post<boolean>('/api/auth/change-password', {
      currentPassword: oldPassword,
      newPassword,
    });
  },

  async getRoles(): Promise<ApiResponse<any[]>> {
    return apiClient.get<any[]>('/api/auth/roles');
  },

  async getRolePermissions(roleId: number): Promise<ApiResponse<any[]>> {
    return apiClient.get<any[]>(`/api/auth/roles/${roleId}/permissions`);
  },

  async getPermissions(): Promise<ApiResponse<any[]>> {
    return apiClient.get<any[]>('/api/auth/permissions');
  },

  async createPermission(data: { name: string; code: string; module: string; description?: string; assignToRoleId?: number }): Promise<ApiResponse<any>> {
    return apiClient.post<any>('/api/auth/permissions', data);
  },

  async updateRolePermissions(data: { roleId: number; permissionIds: number[] }): Promise<ApiResponse<any>> {
    return apiClient.put<any>('/api/auth/roles/permissions', data);
  },

  async getUsers(pageNumber: number = 1, pageSize: number = 100, role?: number): Promise<ApiResponse<any>> {
    return apiClient.get<any>('/api/users', { pageNumber, pageSize, role });
  },

  async updateUser(id: number, data: any): Promise<ApiResponse<User>> {
    return apiClient.put<User>(`/api/users/${id}`, data);
  },

  async deleteUser(id: number): Promise<ApiResponse<any>> {
    return apiClient.delete(`/api/users/${id}`);
  },
};

