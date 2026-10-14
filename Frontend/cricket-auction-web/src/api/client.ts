import axios, { AxiosError } from 'axios';
import { ApiResponse } from '../types';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.VITE_BACKEND_URL ? `${import.meta.env.VITE_BACKEND_URL}/api` : 'https://skysixapi.skyttus.in/api');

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

export default apiClient;
