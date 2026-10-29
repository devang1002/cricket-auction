import axios, { AxiosError } from 'axios';
import { ApiResponse } from '../types';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.VITE_BACKEND_URL ? `${import.meta.env.VITE_BACKEND_URL}/api` : 'http://localhost:5000/api');
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor: Inject Bearer JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Extract ApiResponse<T> or format errors
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError<ApiResponse<unknown>>) => {
    if (error.response?.status === 401) {
      // Clear token and redirect if expired
      const isAuthPage = window.location.pathname.startsWith('/login');
      if (!isAuthPage) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // Do not force immediate refresh to allow toast feedback
      }
    }

    const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred.';
    return Promise.reject({
      message: errorMessage,
      errors: error.response?.data?.errors || [],
      status: error.response?.status
    });
  }
);

// High-performance client-side request deduplication and in-memory caching
interface CacheItem {
  data: any;
  timestamp: number;
}
const memoryCache = new Map<string, CacheItem>();
const inFlightRequests = new Map<string, Promise<any>>();
const CACHE_TTL_MS = 15000; // 15 seconds

export const clearAuctionApiCache = () => {
  memoryCache.clear();
  inFlightRequests.clear();
};

const originalGet = apiClient.get.bind(apiClient);
apiClient.get = function <T = any, R = any, D = any>(url: string, config?: any): Promise<R> {
  const cacheKey = `${url}?${config?.params ? JSON.stringify(config.params) : ''}`;

  // 1. Return fresh cached response if available
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return Promise.resolve({
      data: cached.data,
      status: 200,
      statusText: 'OK (MemoryCache)',
      headers: {},
      config: config || {},
    } as unknown as R);
  }

  // 2. In-flight request deduplication
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey) as Promise<R>;
  }

  // 3. Dispatch fresh request and cache response
  const reqPromise = originalGet<T, R, D>(url, config)
    .then((res: any) => {
      memoryCache.set(cacheKey, { data: res.data, timestamp: Date.now() });
      return res;
    })
    .finally(() => {
      inFlightRequests.delete(cacheKey);
    });

  inFlightRequests.set(cacheKey, reqPromise);
  return reqPromise as Promise<R>;
} as any;

// Invalidate cache on mutations
const clearCacheOnMutation = (fn: (...args: any[]) => any) => {
  return function (...args: any[]) {
    clearAuctionApiCache();
    return fn.apply(apiClient, args);
  };
};
apiClient.post = clearCacheOnMutation(apiClient.post.bind(apiClient)) as any;
apiClient.put = clearCacheOnMutation(apiClient.put.bind(apiClient)) as any;
apiClient.delete = clearCacheOnMutation(apiClient.delete.bind(apiClient)) as any;
apiClient.patch = clearCacheOnMutation(apiClient.patch.bind(apiClient)) as any;

export default apiClient;
