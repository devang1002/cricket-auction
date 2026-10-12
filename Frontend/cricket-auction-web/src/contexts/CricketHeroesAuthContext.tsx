import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, AuthResponse } from '../types/cricketHeroes';
import { cricketApi } from '../services/cricketHeroesApi';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isContentManager: boolean;
  login: (emailOrData: any, password?: string) => Promise<{ success: boolean; message?: string; data?: AuthResponse }>;
  register: (nameOrData: any, email?: string, password?: string, phone?: string) => Promise<{ success: boolean; message?: string; data?: AuthResponse }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('cricket_heroes_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('cricket_heroes_token'));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (token) {
      refreshUser().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const refreshUser = async () => {
    try {
      const res = await cricketApi.getMe();
      if (res.data.success && res.data.data) {
        setUser(res.data.data);
        localStorage.setItem('cricket_heroes_user', JSON.stringify(res.data.data));
      }
    } catch {
      // Token might be invalid
      logout();
    }
  };

  const login = async (emailOrData: any, maybePassword?: string): Promise<{ success: boolean; message?: string; data?: AuthResponse }> => {
    try {
      const payload = typeof emailOrData === 'string' ? { email: emailOrData, password: maybePassword } : emailOrData;
      const res = await cricketApi.login(payload);
      if (res.data.success && res.data.data) {
        const authData: AuthResponse = res.data.data;
        setToken(authData.accessToken);
        localStorage.setItem('cricket_heroes_token', authData.accessToken);
        localStorage.setItem('cricket_heroes_refresh_token', authData.refreshToken);
        
        const usr: User = {
          id: authData.userId,
          name: authData.name,
          email: authData.email,
          role: authData.role,
          profileImage: authData.profileImage,
          isActive: true,
          createdAt: new Date().toISOString()
        };
        setUser(usr);
        localStorage.setItem('cricket_heroes_user', JSON.stringify(usr));
        return { success: true, data: authData };
      }
      return { success: false, message: res.data.message || 'Invalid credentials' };
    } catch (err: any) {
      console.error('Login error:', err);
      return { success: false, message: err?.response?.data?.message || 'Login failed' };
    }
  };

  const register = async (nameOrData: any, maybeEmail?: string, maybePassword?: string, maybePhone?: string): Promise<{ success: boolean; message?: string; data?: AuthResponse }> => {
    try {
      const payload = typeof nameOrData === 'string'
        ? { name: nameOrData, email: maybeEmail, password: maybePassword, phone: maybePhone }
        : nameOrData;
      const res = await cricketApi.register(payload);
      if (res.data.success && res.data.data) {
        const authData: AuthResponse = res.data.data;
        setToken(authData.accessToken);
        localStorage.setItem('cricket_heroes_token', authData.accessToken);
        localStorage.setItem('cricket_heroes_refresh_token', authData.refreshToken);
        
        const usr: User = {
          id: authData.userId,
          name: authData.name,
          email: authData.email,
          role: authData.role,
          profileImage: authData.profileImage,
          isActive: true,
          createdAt: new Date().toISOString()
        };
        setUser(usr);
        localStorage.setItem('cricket_heroes_user', JSON.stringify(usr));
        return { success: true, data: authData };
      }
      return { success: false, message: res.data.message || 'Registration failed' };
    } catch (err: any) {
      console.error('Registration error:', err);
      return { success: false, message: err?.response?.data?.message || 'Registration failed' };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('cricket_heroes_token');
    localStorage.removeItem('cricket_heroes_refresh_token');
    localStorage.removeItem('cricket_heroes_user');
  };

  const isSuperAdmin = user?.role === 'SuperAdmin';
  const isAdmin = isSuperAdmin || user?.role === 'Admin';
  const isContentManager = isAdmin || user?.role === 'ContentManager';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isSuperAdmin,
        isAdmin,
        isContentManager,
        login,
        register,
        logout,
        refreshUser,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    const rawToken = localStorage.getItem('cricket_heroes_token') || localStorage.getItem('token');
    return {
      user: null,
      token: rawToken,
      isAuthenticated: !!rawToken,
      isSuperAdmin: true,
      isAdmin: true,
      isContentManager: true,
      login: async () => ({ success: false, message: 'Not initialized' }),
      register: async () => ({ success: false, message: 'Not initialized' }),
      logout: () => {},
      refreshUser: async () => {},
      loading: false,
    };
  }
  return context;
};
