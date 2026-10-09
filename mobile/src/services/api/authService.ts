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
};
