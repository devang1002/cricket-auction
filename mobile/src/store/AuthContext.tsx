import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRoleType, AuthResponse, ApiResponse } from '../types';
import { authService, LoginDto, SignupDto } from '../services/api/authService';
import { storageService } from '../services/storage/storageService';

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  userRole: UserRoleType;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isAuctioneer: boolean;
  isTeamManager: boolean;
  isViewer: boolean;
  login: (credentials: LoginDto) => Promise<ApiResponse<AuthResponse>>;
  signup: (data: SignupDto) => Promise<ApiResponse<AuthResponse>>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    loadStoredSession();
  }, []);

  const loadStoredSession = async () => {
    try {
      setIsLoading(true);
      const storedToken = await storageService.getToken();
      const storedUser = await storageService.getUser();

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(storedUser);
      }
    } catch (error) {
      console.warn('Failed to load auth session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (credentials: LoginDto): Promise<ApiResponse<AuthResponse>> => {
    try {
      const res = await authService.login(credentials);
      if (res.success && res.data) {
        setToken(res.data.token);
        setUser(res.data.user);
      }
      return res;
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Login failed',
      };
    }
  };

  const signup = async (data: SignupDto): Promise<ApiResponse<AuthResponse>> => {
    try {
      const res = await authService.signup(data);
      if (res.success && res.data) {
        setToken(res.data.token);
        setUser(res.data.user);
      }
      return res;
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Signup failed',
      };
    }
  };

  const logout = async () => {
    await authService.logout();
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const res = await authService.getCurrentUser();
      if (res.success && res.data) {
        setUser(res.data);
        await storageService.setUser(res.data);
      }
    } catch (err) {
      console.warn('Failed to refresh user:', err);
    }
  };

  const userRole = user?.roleType ?? UserRoleType.Viewer;
  const isSuperAdmin = userRole === UserRoleType.SuperAdmin;
  const isAdmin = isSuperAdmin || userRole === UserRoleType.Admin;
  const isAuctioneer = userRole === UserRoleType.Auctioneer;
  const isTeamManager = userRole === UserRoleType.TeamManager;
  const isViewer = userRole === UserRoleType.Viewer;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        userRole,
        isAdmin,
        isSuperAdmin,
        isAuctioneer,
        isTeamManager,
        isViewer,
        login,
        signup,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
