import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Gavel, 
  Trophy, 
  Bell, 
  LogOut, 
  User as UserIcon, 
  Shield, 
  Activity, 
  ChevronDown,
  Layers
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAuctionStatus } from '../../hooks/useAuctionStatus';
import { formatCurrency, formatRoleType } from '../../utils/formatters';

export const Navbar: React.FC = () => {
  const { user, logout, isSuperAdmin, isAdmin, isAuctioneer, isTeamManager } = useAuth();
  const { isLive, auctionName, activeAuctionId } = useAuctionStatus();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showRoleSwitcher, setShowRoleSwitcher] = useState(false);
  const { login } = useAuth();

  const handleQuickLogin = async (username: string) => {
    try {
      await login(username, 'Admin@123');
      setShowRoleSwitcher(false);
      navigate('/');
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl w-full">
      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand & Logo */}
        <div className="flex items-center space-x-4">
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 p-0.5 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Gavel className="w-5 h-5 text-amber-400 group-hover:rotate-12 transition-transform" />
              </div>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-lg tracking-tight text-white font-display">PCL AUCTION</span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-gradient-to-r from-amber-500 to-red-500 text-black tracking-wider sports-badge">
                  PRO
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium">{auctionName}</p>
            </div>
          </Link>

          {/* Quick Nav Links */}
          <nav className="hidden md:flex items-center space-x-1 pl-6 border-l border-slate-800">
            {isLive ? (
              <Link
                to={`/auction/${activeAuctionId}`}
                className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-500/15 text-red-400 border border-red-500/40 hover:bg-red-500/25 transition shadow-sm shadow-red-500/20 animate-pulse"
              >
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping inline-block" />
                <span>LIVE FLOOR</span>
              </Link>
            ) : (
              <Link
                to={`/auction/${activeAuctionId}`}
                className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition"
              >
                Auction Floor
              </Link>
            )}

            <Link
              to="/leaderboard"
              className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition"
            >
              Leaderboard
            </Link>

            <Link
              to="/gallery/teams"
              className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition"
            >
              Franchises
            </Link>

            <Link
              to="/gallery/players"
              className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition"
            >
              Player Pool
            </Link>
          </nav>
        </div>

        {/* Right Section: Team Info, Role Switcher Demo, User Profile */}
        <div className="flex items-center space-x-3">
          
          {/* Quick Demo Role Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowRoleSwitcher(!showRoleSwitcher)}
              className="flex items-center space-x-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-slate-900 border border-slate-700 text-amber-400 hover:bg-slate-800 transition"
              title="Switch demo persona easily"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Role: {user ? formatRoleType(user.roleType) : 'Guest'}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {showRoleSwitcher && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl glass-panel bg-slate-900/95 border border-slate-700 shadow-2xl py-2 z-50">
                <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                  Switch Demo Persona
                </div>
                <button
                  onClick={() => handleQuickLogin('superadmin')}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 hover:text-amber-400 flex items-center justify-between"
                >
                  <span>👑 Super Admin</span>
                  <span className="text-[10px] text-slate-500 font-mono">full access</span>
                </button>
                <button
                  onClick={() => handleQuickLogin('auctioneer')}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 hover:text-red-400 flex items-center justify-between"
                >
                  <span>🔨 Auctioneer</span>
                  <span className="text-[10px] text-slate-500 font-mono">live gavel</span>
                </button>
                <button
                  onClick={() => handleQuickLogin('manager_ishan')}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 hover:text-yellow-400 flex items-center justify-between"
                >
                  <span>🏏 Ishan Super King</span>
                  <span className="text-[10px] text-slate-500 font-mono">manager</span>
                </button>
                <button
                  onClick={() => handleQuickLogin('manager_devu')}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 hover:text-blue-400 flex items-center justify-between"
                >
                  <span>🏏 Devu Super King</span>
                  <span className="text-[10px] text-slate-500 font-mono">manager</span>
                </button>
                <button
                  onClick={() => handleQuickLogin('manager_prem')}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 hover:text-emerald-400 flex items-center justify-between"
                >
                  <span>⭐ Prem Star 11</span>
                  <span className="text-[10px] text-slate-500 font-mono">manager</span>
                </button>
                <button
                  onClick={() => handleQuickLogin('manager_vanjara')}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 hover:text-rose-400 flex items-center justify-between"
                >
                  <span>🏏 Vanjara 11</span>
                  <span className="text-[10px] text-slate-500 font-mono">manager</span>
                </button>
              </div>
            )}
          </div>

          {/* User Menu / Login */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2 p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 transition"
              >
                <div className="w-7 h-7 rounded-md bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center font-bold text-xs text-black">
                  {user.fullName ? user.fullName.charAt(0) : 'U'}
                </div>
                <div className="hidden md:block text-left pr-1">
                  <div className="text-xs font-semibold text-slate-200 leading-tight">{user.fullName}</div>
                  <div className="text-[10px] text-slate-400">{user.teamName || formatRoleType(user.roleType)}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl glass-panel bg-slate-900/95 border border-slate-700 shadow-2xl py-1 z-50">
                  <div className="px-3 py-2 border-b border-slate-800">
                    <p className="text-xs font-medium text-white truncate">{user.fullName}</p>
                    <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                  </div>
                  
                  {isTeamManager && (
                    <Link
                      to="/team/squad"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      My Franchise Squad
                    </Link>
                  )}

                  {(isSuperAdmin || isAdmin) && (
                    <Link
                      to="/admin/dashboard"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      Admin Dashboard
                    </Link>
                  )}

                  {isAuctioneer && (
                    <Link
                      to={`/auction/${activeAuctionId}`}
                      onClick={() => setShowUserMenu(false)}
                      className="block px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      Live Auction Floor
                    </Link>
                  )}

                  <button
                    onClick={() => {
                      logout();
                      setShowUserMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 flex items-center space-x-1.5 border-t border-slate-800"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black transition shadow-md shadow-amber-500/20"
            >
              Sign In
            </Link>
          )}

        </div>
      </div>
    </header>
  );
};
