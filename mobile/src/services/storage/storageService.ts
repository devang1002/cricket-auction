import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONFIG } from '../../constants/config';
import { User } from '../../types';

export const storageService = {
  // Auth Token
  async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
    } catch {
      return null;
    }
  },

  async setToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN, token);
    } catch (e) {
      console.error('Failed to store auth token', e);
    }
  },

  async removeToken(): Promise<void> {
    try {
      await AsyncStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
    } catch (e) {
      console.error('Failed to remove auth token', e);
    }
  },

  // Auth User
  async getUser(): Promise<User | null> {
    try {
      const data = await AsyncStorage.getItem(CONFIG.STORAGE_KEYS.AUTH_USER);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async setUser(user: User): Promise<void> {
    try {
      await AsyncStorage.setItem(CONFIG.STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
    } catch (e) {
      console.error('Failed to store auth user', e);
    }
  },

  async removeUser(): Promise<void> {
    try {
      await AsyncStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_USER);
    } catch (e) {
      console.error('Failed to remove auth user', e);
    }
  },

  // Custom API Endpoint
  async getApiUrl(): Promise<string> {
    try {
      const url = await AsyncStorage.getItem(CONFIG.STORAGE_KEYS.API_URL);
      if (url && url.trim().length > 0 && !url.includes('localhost') && !url.includes('10.0.2.2')) {
        return url;
      }
      // If empty or previously saved as localhost, upgrade to current DEFAULT_API_URL
      await AsyncStorage.setItem(CONFIG.STORAGE_KEYS.API_URL, CONFIG.DEFAULT_API_URL);
      return CONFIG.DEFAULT_API_URL;
    } catch {
      return CONFIG.DEFAULT_API_URL;
    }
  },

  async setApiUrl(url: string): Promise<void> {
    try {
      await AsyncStorage.setItem(CONFIG.STORAGE_KEYS.API_URL, url.trim());
    } catch (e) {
      console.error('Failed to store custom API URL', e);
    }
  },

  // Clear Session
  async clearSession(): Promise<void> {
    try {
      await AsyncStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
      await AsyncStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_USER);
    } catch (e) {
      console.error('Failed to clear session', e);
    }
  },
};
