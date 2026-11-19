import { Platform } from 'react-native';
import { storageService } from '../storage/storageService';
import { ApiResponse } from '../../types';
import { CONFIG } from '../../constants/config';

class ApiClient {
  private customBaseUrl: string | null = null;
  private cachedToken: string | null = null;
  private cachedBaseUrl: string | null = null;
  private requestCache: Map<string, { data: any; expiry: number }> = new Map();
  private inFlightRequests: Map<string, Promise<any>> = new Map();

  public setBaseUrl(url: string) {
    this.customBaseUrl = url.replace(/\/+$/, '');
    this.cachedBaseUrl = this.customBaseUrl;
    this.requestCache.clear();
    this.inFlightRequests.clear();
  }

  public setCachedToken(token: string | null) {
    this.cachedToken = token;
  }

  public clearCache() {
    this.requestCache.clear();
    this.inFlightRequests.clear();
  }

  public async getBaseUrl(): Promise<string> {
    if (this.customBaseUrl) return this.customBaseUrl;
    if (this.cachedBaseUrl) return this.cachedBaseUrl;
    this.cachedBaseUrl = await storageService.getApiUrl();
    return this.cachedBaseUrl;
  }

  public formatUrl(baseUrl: string, endpoint: string): string {
    const sanitizedBase = (baseUrl || '').replace(/\/+$/, '');
    let cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    if (!sanitizedBase.endsWith('/api') && !cleanEndpoint.startsWith('/api/') && !cleanEndpoint.startsWith('/hubs/')) {
      cleanEndpoint = `/api${cleanEndpoint}`;
    }
    return `${sanitizedBase}${cleanEndpoint}`;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const baseUrl = await this.getBaseUrl();
      const url = this.formatUrl(baseUrl, endpoint);

      if (!this.cachedToken) {
        this.cachedToken = await storageService.getToken();
      }
      const token = this.cachedToken;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(options.headers as Record<string, string>),
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutMs = CONFIG.API_TIMEOUT_MS || 60000;
      const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller ? controller.signal : undefined,
      });

      if (timeoutId) clearTimeout(timeoutId);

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
            ? (Array.isArray(responseData.errors)
              ? responseData.errors
              : Object.values(responseData.errors).flat())
            : [responseData?.message || response.statusText],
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

      return {
        success: false,
        message: error?.message || 'Network connection failed',
      };
    }
  }

  public async get<T>(
    endpoint: string,
    params?: Record<string, any>,
    options?: { ttlMs?: number; skipCache?: boolean }
  ): Promise<ApiResponse<T>> {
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

    const ttl = options?.ttlMs ?? 60000; // 60s memory cache for instant screen transitions
    if (!options?.skipCache && ttl > 0) {
      const cached = this.requestCache.get(url);
      if (cached) {
        const isFresh = Date.now() < cached.expiry;
        if (isFresh) {
          return cached.data as ApiResponse<T>;
        }
        // Stale-while-revalidate: return cached instantly and revalidate in background
        if (!this.inFlightRequests.has(url)) {
          const bgPromise = this.request<T>(url, { method: 'GET' })
            .then((res) => {
              if (res.success && ttl > 0) {
                this.requestCache.set(url, { data: res, expiry: Date.now() + ttl });
              }
              return res;
            })
            .catch(() => null)
            .finally(() => {
              this.inFlightRequests.delete(url);
            });
          this.inFlightRequests.set(url, bgPromise);
        }
        return cached.data as ApiResponse<T>;
      }
    }

    // Deduplicate in-flight requests for identical URL
    if (this.inFlightRequests.has(url)) {
      return this.inFlightRequests.get(url);
    }

    const fetchPromise = this.request<T>(url, { method: 'GET' })
      .then((res) => {
        if (res.success && ttl > 0) {
          this.requestCache.set(url, { data: res, expiry: Date.now() + ttl });
          return res;
        }
        // Graceful fallback to existing cached data if server failed or timed out
        if (!res.success) {
          const cached = this.requestCache.get(url);
          if (cached) {
            return cached.data as ApiResponse<T>;
          }
        }
        return res;
      })
      .catch((err) => {
        const cached = this.requestCache.get(url);
        if (cached) {
          return cached.data as ApiResponse<T>;
        }
        throw err;
      })
      .finally(() => {
        this.inFlightRequests.delete(url);
      });

    this.inFlightRequests.set(url, fetchPromise);
    return fetchPromise;
  }

  private invalidateCacheForEndpoint(endpoint: string) {
    const clean = endpoint.toLowerCase();
    const keysToDelete: string[] = [];

    if (clean.includes('/seasons')) {
      for (const key of this.requestCache.keys()) {
        if (key.includes('/seasons')) keysToDelete.push(key);
      }
    } else if (clean.includes('/auctions') || clean.includes('/bids')) {
      for (const key of this.requestCache.keys()) {
        if (key.includes('/auctions') || key.includes('/bids')) keysToDelete.push(key);
      }
    } else if (clean.includes('/matches') || clean.includes('/live-matches')) {
      for (const key of this.requestCache.keys()) {
        if (key.includes('/matches') || key.includes('/live-matches') || key.includes('points-table')) keysToDelete.push(key);
      }
    } else if (clean.includes('/teams')) {
      for (const key of this.requestCache.keys()) {
        if (key.includes('/teams')) keysToDelete.push(key);
      }
    } else if (clean.includes('/players')) {
      for (const key of this.requestCache.keys()) {
        if (key.includes('/players')) keysToDelete.push(key);
      }
    } else {
      for (const key of this.requestCache.keys()) {
        if (key.includes(clean)) keysToDelete.push(key);
      }
    }

    for (const k of keysToDelete) {
      this.requestCache.delete(k);
    }
  }

  public async post<T>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
    this.invalidateCacheForEndpoint(endpoint);
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public async put<T>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
    this.invalidateCacheForEndpoint(endpoint);
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    this.invalidateCacheForEndpoint(endpoint);
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
