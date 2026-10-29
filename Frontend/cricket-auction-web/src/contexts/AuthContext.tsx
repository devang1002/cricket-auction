import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRoleType } from '../types';
import { authApi } from '../api/authApi';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (usernameOrEmail: string, password: string) => Promise<void>;
  logout: () => void;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isAuctioneer: boolean;
  isTeamManager: boolean;
  isViewer: boolean;
  isMatchOrganizer: boolean;
  canOrganizeMatches: boolean;
  hasAdminPrivileges: boolean;
  updateUser: (updatedFields: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const verifyUser = async () => {
      if (token) {
        try {
          const currentUser = await authApi.getCurrentUser();
          setUser(currentUser);
          localStorage.setItem('user', JSON.stringify(currentUser));
        } catch {
          // If token expired, clear
          logout();
        }
      }
      setIsLoading(false);
    };

    verifyUser();
  }, [token]);

  const login = async (usernameOrEmail: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await authApi.login({ usernameOrEmail, password });
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  const isSuperAdmin = Number(user?.roleType) === 1 || user?.roleType === UserRoleType.SuperAdmin || user?.roleName === 'SuperAdmin' || (user as any)?.role === 'SuperAdmin';
  const isAdmin = isSuperAdmin || Number(user?.roleType) === 2 || user?.roleType === UserRoleType.Admin || user?.roleName === 'Admin' || (user as any)?.role === 'Admin';
  const isAuctioneer = Number(user?.roleType) === 3 || user?.roleType === UserRoleType.Auctioneer || user?.roleName === 'Auctioneer' || (user as any)?.role === 'Auctioneer';
  const isTeamManager = Number(user?.roleType) === 4 || user?.roleType === UserRoleType.TeamManager || user?.roleName === 'TeamManager' || (user as any)?.role === 'TeamManager';
  const isViewer = Number(user?.roleType) === 5 || user?.roleType === UserRoleType.Viewer || user?.roleName === 'Viewer' || (user as any)?.role === 'Viewer';
  const isMatchOrganizer = user?.roleType === UserRoleType.MatchOrganizer || isAuctioneer || (user as any)?.role === 'MatchOrganizer';
  const hasAdminPrivileges = isSuperAdmin || isAdmin;
  const canOrganizeMatches = hasAdminPrivileges || isMatchOrganizer || isTeamManager;

  const updateUser = (updatedFields: Partial<User>) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...updatedFields };
      localStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        login,
        logout,
        isSuperAdmin,
        isAdmin,
        isAuctioneer,
        isTeamManager,
        isViewer,
        isMatchOrganizer,
        canOrganizeMatches,
        hasAdminPrivileges,
        updateUser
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
