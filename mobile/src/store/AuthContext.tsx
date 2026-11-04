import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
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
  isMatchOrganizer: boolean;
  hasAdminPrivileges: boolean;
  canOrganizeMatches: boolean;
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

        // Verify and refresh latest user role from server (matches web AuthContext verifyUser pattern)
        authService.getCurrentUser().then(async (res) => {
          if (res.success && res.data) {
            setUser(res.data);
            await storageService.setUser(res.data);
          }
        }).catch(() => {});
      }
    } catch (error) {
      console.warn('Failed to load auth session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = useCallback(async (credentials: LoginDto): Promise<ApiResponse<AuthResponse>> => {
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
  }, []);

  const signup = useCallback(async (data: SignupDto): Promise<ApiResponse<AuthResponse>> => {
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
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch (err) {
      console.warn('Failed to call authService.logout:', err);
    } finally {
      setToken(null);
      setUser(null);
      try {
        await storageService.clearSession();
      } catch (e) {
        console.warn('Failed to clear storage session:', e);
      }
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authService.getCurrentUser();
      if (res.success && res.data) {
        setUser(res.data);
        await storageService.setUser(res.data);
      }
    } catch (err) {
      console.warn('Failed to refresh user:', err);
    }
  }, []);

  const userRole = user?.roleType ?? UserRoleType.Viewer;
  const isSuperAdmin = userRole === UserRoleType.SuperAdmin || (userRole as any) === 'SuperAdmin' || (user as any)?.roles?.includes('SuperAdmin');
  const isAdmin = userRole === UserRoleType.Admin || (userRole as any) === 'Admin' || (user as any)?.roles?.includes('Admin');
  const isAuctioneer = userRole === UserRoleType.Auctioneer || (userRole as any) === 'Auctioneer' || (user as any)?.roles?.includes('Auctioneer');
  const isTeamManager = userRole === UserRoleType.TeamManager || (userRole as any) === 'TeamManager' || (user as any)?.roles?.includes('TeamManager') || Boolean(user?.teamId);
  const isViewer = userRole === UserRoleType.Viewer || (userRole as any) === 'Viewer';
  const isMatchOrganizer = userRole === UserRoleType.MatchOrganizer || (userRole as any) === 'MatchOrganizer' || isAuctioneer;
  const hasAdminPrivileges = isSuperAdmin || isAdmin;
  const canOrganizeMatches = hasAdminPrivileges || isMatchOrganizer || isTeamManager;

  const contextValue = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: !!token && !!user,
      isLoading,
      userRole,
      isAdmin: hasAdminPrivileges,
      isSuperAdmin,
      isAuctioneer,
      isTeamManager,
      isViewer,
      isMatchOrganizer,
      hasAdminPrivileges,
      canOrganizeMatches,
      login,
      signup,
      logout,
      refreshUser,
    }),
    [
      user,
      token,
      isLoading,
      userRole,
      hasAdminPrivileges,
      isSuperAdmin,
      isAuctioneer,
      isTeamManager,
      isViewer,
      isMatchOrganizer,
      canOrganizeMatches,
      login,
      signup,
      logout,
      refreshUser,
    ]
  );

  return (
    <AuthContext.Provider value={contextValue}>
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
