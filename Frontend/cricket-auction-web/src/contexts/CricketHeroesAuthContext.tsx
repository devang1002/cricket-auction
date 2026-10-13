import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, AuthResponse } from '../types/cricketHeroes';
import { cricketApi } from '../services/cricketHeroesApi';
import { useAuth as useAuctionAuth } from './AuthContext';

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
  const auctionAuth = useAuctionAuth();

  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('cricket_heroes_user');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    const auctionSaved = localStorage.getItem('user');
    if (auctionSaved) {
      try {
        const u = JSON.parse(auctionSaved);
        return {
          id: u.id,
          name: u.fullName || u.username || 'Member',
          email: u.email || '',
          phone: u.phoneNumber,
          role: u.roleType === 1 ? 'SuperAdmin' : u.roleType === 2 ? 'Admin' : 'User',
          profileImage: u.avatarUrl,
          isActive: u.isActive ?? true,
          createdAt: u.createdAt || new Date().toISOString()
        };
      } catch {}
    }
    return null;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('cricket_heroes_token') || localStorage.getItem('token');
  });
  const [loading, setLoading] = useState<boolean>(true);

  // Derive effective user from either CricHeroes login or Auction login
  const auctionUser = auctionAuth?.user;
  const effectiveUser: User | null = user || (auctionUser ? {
    id: auctionUser.id,
    name: auctionUser.fullName || auctionUser.username || 'Member',
    email: auctionUser.email || '',
    phone: auctionUser.phoneNumber,
    role: auctionAuth.isSuperAdmin ? 'SuperAdmin' : auctionAuth.isAdmin ? 'Admin' : 'User',
    profileImage: auctionUser.avatarUrl,
    isActive: auctionUser.isActive ?? true,
    createdAt: auctionUser.createdAt || new Date().toISOString()
  } : null);

  const effectiveToken: string | null = token || auctionAuth?.token || localStorage.getItem('token');

  useEffect(() => {
    const heroesToken = localStorage.getItem('cricket_heroes_token');
    if (heroesToken) {
      refreshUser().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const refreshUser = async () => {
    const heroesToken = localStorage.getItem('cricket_heroes_token');
    if (!heroesToken) return;
    try {
      const res = await cricketApi.getMe();
      if (res.data.success && res.data.data) {
        setUser(res.data.data);
        localStorage.setItem('cricket_heroes_user', JSON.stringify(res.data.data));
      }
    } catch {
      // Heroes token might be invalid
      localStorage.removeItem('cricket_heroes_token');
      localStorage.removeItem('cricket_heroes_user');
      setUser(null);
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

  const isSuperAdmin = effectiveUser?.role === 'SuperAdmin' || Boolean(auctionAuth?.isSuperAdmin);
  const isAdmin = isSuperAdmin || effectiveUser?.role === 'Admin' || Boolean(auctionAuth?.isAdmin);
  const isContentManager = isAdmin || effectiveUser?.role === 'ContentManager';

  return (
    <AuthContext.Provider
      value={{
        user: effectiveUser,
        token: effectiveToken,
        isAuthenticated: !!effectiveToken,
        isSuperAdmin,
        isAdmin,
        isContentManager,
        login,
        register,
        logout,
        refreshUser,
        loading: loading && (auctionAuth ? auctionAuth.isLoading : false),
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
    const auctionUser = localStorage.getItem('user');
    let fallbackUser: User | null = null;
    if (auctionUser) {
      try {
        const u = JSON.parse(auctionUser);
        fallbackUser = {
          id: u.id,
          name: u.fullName || u.username || 'Member',
          email: u.email || '',
          phone: u.phoneNumber,
          role: u.roleType === 1 ? 'SuperAdmin' : u.roleType === 2 ? 'Admin' : 'User',
          profileImage: u.avatarUrl,
          isActive: u.isActive ?? true,
          createdAt: u.createdAt || new Date().toISOString()
        };
      } catch {}
    }
    return {
      user: fallbackUser,
      token: rawToken,
      isAuthenticated: !!rawToken,
      isSuperAdmin: fallbackUser?.role === 'SuperAdmin',
      isAdmin: fallbackUser?.role === 'Admin' || fallbackUser?.role === 'SuperAdmin',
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

export const useCricketHeroesAuth = useAuth;
