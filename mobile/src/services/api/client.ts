import { Platform } from 'react-native';
import { storageService } from '../storage/storageService';
import { ApiResponse } from '../../types';
import { CONFIG } from '../../constants/config';

class ApiClient {
  private customBaseUrl: string | null = null;

  public setBaseUrl(url: string) {
    this.customBaseUrl = url.replace(/\/+$/, '');
  }

  public async getBaseUrl(): Promise<string> {
    if (this.customBaseUrl) return this.customBaseUrl;
    return await storageService.getApiUrl();
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const baseUrl = await this.getBaseUrl();
      const sanitizedBase = (baseUrl || '').replace(/\/+$/, '');
      let cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
      if (!sanitizedBase.endsWith('/api') && !cleanEndpoint.startsWith('/api/') && !cleanEndpoint.startsWith('/hubs/')) {
        cleanEndpoint = `/api${cleanEndpoint}`;
      }
      const url = `${sanitizedBase}${cleanEndpoint}`;

      const token = await storageService.getToken();

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(options.headers as Record<string, string>),
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), CONFIG.API_TIMEOUT_MS);

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const responseText = await response.text();
      let responseData: any;
      try {
        responseData = responseText ? JSON.parse(responseText) : {};
      } catch {
        responseData = { message: responseText };
      }

      if (!response.ok) {
        return {
          success: false,
          message:
            responseData?.message ||
            responseData?.title ||
            `HTTP ${response.status}: Request failed`,
          errors: responseData?.errors
            ? Array.isArray(responseData.errors)
              ? responseData.errors
              : Object.values(responseData.errors).flat()
            : [response.statusText],
        };
      }

      // Check if response is already wrapped in ApiResponse
      if (
        responseData &&
        typeof responseData === 'object' &&
        'success' in responseData &&
        'data' in responseData
      ) {
        return responseData as ApiResponse<T>;
      }

      return {
        success: true,
        message: 'Success',
        data: responseData as T,
      };
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        return {
          success: false,
          message: 'Request timed out. Please check your network connection.',
        };
      }

      // Android Smart Host Fallback:
      // If localhost failed on Android (e.g. adb reverse dropped or running on emulator)
      if (Platform.OS === 'android') {
        const currentBase = await this.getBaseUrl();
        const candidateHosts = ['http://10.0.2.2:5000', 'http://192.168.1.36:5000', 'http://localhost:5000'];
        for (const candidate of candidateHosts) {
          if (candidate === currentBase) continue;
          try {
            const cleanCandidate = candidate.replace(/\/+$/, '');
            const cleanEp = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
            const fallbackUrl = `${cleanCandidate}${cleanEp}`;
            const token = await storageService.getToken();
            const headers: Record<string, string> = {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              ...(options.headers as Record<string, string>),
            };
            if (token) headers['Authorization'] = `Bearer ${token}`;

            const fallbackCtrl = new AbortController();
            const fbTimeout = setTimeout(() => fallbackCtrl.abort(), 3500);
            const fbRes = await fetch(fallbackUrl, {
              ...options,
              headers,
              signal: fallbackCtrl.signal,
            });
            clearTimeout(fbTimeout);

            if (fbRes.ok || fbRes.status < 500) {
              this.setBaseUrl(candidate);
              await storageService.setApiUrl(candidate);
              const fbText = await fbRes.text();
              let fbData: any;
              try {
                fbData = fbText ? JSON.parse(fbText) : {};
              } catch {
                fbData = { message: fbText };
              }
              if (fbData && typeof fbData === 'object' && 'success' in fbData && 'data' in fbData) {
                return fbData as ApiResponse<T>;
              }
              return { success: true, message: 'Success', data: fbData as T };
            }
          } catch {
            // try next candidate
          }
        }
      }

      return {
        success: false,
        message: error?.message || 'Network connection failed',
      };
    }
  }

  public async get<T>(endpoint: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
    let url = endpoint;
    if (params) {
      const query = Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&');
      if (query) {
        url += (url.includes('?') ? '&' : '?') + query;
      }
    }
    return this.request<T>(url, { method: 'GET' });
  }

  public async post<T>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public async put<T>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
