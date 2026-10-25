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
  Coins, 
  Sparkles, 
  Radio, 
  Sun, 
  Moon,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/CricketHeroesSettingsContext';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import { formatRoleType } from '../../utils/formatters';
import { CricketAuctionLogo } from './CricketAuctionLogo';

interface NavbarProps {
  isMobileSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ isMobileSidebarOpen, onToggleSidebar }) => {
  const { user, logout, isSuperAdmin, isAdmin, isAuctioneer, isTeamManager, isViewer, canOrganizeMatches } = useAuth();
  const { canAccessScorerMenu } = useScorerAccess();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const hasAdmin = isSuperAdmin || isAdmin;
  const canAccessScorer = canAccessScorerMenu;

  return (
    <header className="fixed top-0 left-0 right-0 h-16 z-50 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-2xl w-full shadow-lg transition-all">
      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand & Logo matching Login Header */}
        <div className="flex items-center space-x-3">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-900 border border-slate-800 transition cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {isMobileSidebarOpen ? <X className="w-5 h-5 text-amber-400" /> : <Menu className="w-5 h-5" />}
            </button>
          )}

          <Link to="/" className="flex items-center space-x-3 group">
            <div className="p-1.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md group-hover:scale-105 transition-transform">
              <CricketAuctionLogo size="md" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-white font-display block">
                  CRICHEROES ARENA
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse hidden sm:inline-block shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
              </div>
              <p className="text-[11px] text-amber-400 font-mono tracking-wide font-semibold">Live Auction & Match Scoring Platform</p>
            </div>
          </Link>
        </div>

        {/* Right Section: Role-Specific Action & User Profile Capsule */}
        <div className="flex items-center space-x-3">
          
          {/* Dynamic Role Action Button */}
          {canAccessScorer ? (
            <Link
              to="/heroes/admin/scorer"
              className="hidden sm:flex items-center space-x-1.5 px-4 py-2 text-xs font-bold rounded-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 text-white hover:from-emerald-500 hover:to-teal-500 shadow-md shadow-emerald-500/20 border border-emerald-400/30 transition transform hover:-translate-y-0.5 active:translate-y-0"
              title="Official Match Scorer Desk"
            >
              <Radio className="w-3.5 h-3.5 text-white animate-pulse" />
              <span>🔴 Live Match Scorer</span>
              <span className="text-[10px] bg-black/20 px-2 py-0.5 rounded-full font-mono text-white">SCORER</span>
            </Link>
          ) : isTeamManager ? (
            <Link
              to="/register-franchise"
              className="hidden sm:flex items-center space-x-1.5 px-4 py-2 text-xs font-bold rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-yellow-300 shadow-md shadow-amber-500/20 border border-amber-300/40 transition transform hover:-translate-y-0.5 active:translate-y-0"
              title="Franchise Tournaments & Entry"
            >
              <Trophy className="w-3.5 h-3.5 text-slate-950" />
              <span>💼 Franchise Console</span>
              <span className="text-[10px] bg-black/20 text-slate-950 px-2 py-0.5 rounded-full font-mono font-black">FRANCHISE</span>
            </Link>
          ) : isViewer ? (
            <Link
              to="/player/my-hub"
              className="hidden sm:flex items-center space-x-1.5 px-4 py-2 text-xs font-bold rounded-full bg-gradient-to-r from-[#7b2229] via-[#9e2a2b] to-[#7b2229] text-white hover:from-[#8c2830] hover:to-[#b0303b] shadow-md shadow-[#7b2229]/20 border border-white/25 transition transform hover:-translate-y-0.5 active:translate-y-0"
              title="Player Hub & Career Profile"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>🏏 Player Hub</span>
              <span className="text-[10px] bg-black/20 text-white px-2 py-0.5 rounded-full font-mono">PLAYER</span>
            </Link>
          ) : null}

          {/* User Profile Pill Capsule (Dark Mode) */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-slate-800 shadow-md backdrop-blur-md transition cursor-pointer text-slate-100"
              >
                <div className="w-7 h-7 rounded-full overflow-hidden bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center font-black text-xs text-slate-950 shadow-inner shrink-0">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{user.fullName ? user.fullName.charAt(0) : 'U'}</span>
                  )}
                </div>
                <div className="hidden md:block text-left pr-1">
                  <div className="text-xs font-bold text-white leading-tight">{user.fullName}</div>
                  <div className="text-[10px] text-amber-400 font-mono font-semibold">{user.teamName || formatRoleType(user.roleType)}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2.5 w-60 rounded-3xl bg-slate-950 border border-slate-800 shadow-2xl py-2.5 z-50 backdrop-blur-2xl animate-in fade-in duration-200 text-slate-100">
                  <div className="px-4 py-3 border-b border-slate-800/80">
                    <p className="text-xs font-bold text-white truncate">{user.fullName}</p>
                    <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                    <span className="inline-block mt-1.5 px-2.5 py-0.5 text-[9px] font-mono rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold uppercase">
                      {formatRoleType(user.roleType)}
                    </span>
                  </div>
                  
                  {/* Dynamic links in user menu based on role */}
                  {(isViewer || hasAdmin) && (
                    <Link
                      to="/player/my-hub"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-4 py-2 text-xs text-emerald-400 hover:bg-slate-900 hover:text-emerald-300 font-semibold transition"
                    >
                      🏏 My Player Hub
                    </Link>
                  )}

                  {(isTeamManager || hasAdmin) && (
                    <>
                      <Link
                        to="/admin/teams"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-4 py-2 text-xs text-amber-400 hover:bg-slate-900 hover:text-amber-300 font-semibold transition"
                      >
                        🛡️ My Franchise & Logo
                      </Link>
                      <Link
                        to="/register-franchise"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-4 py-2 text-xs text-slate-300 hover:bg-slate-900 hover:text-white font-semibold transition"
                      >
                        🏆 Tournaments & Entry
                      </Link>
                      <Link
                        to="/admin/seasons"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-4 py-2 text-xs text-slate-300 hover:bg-slate-900 hover:text-white font-semibold transition"
                      >
                        📅 Seasons & Leagues
                      </Link>
                    </>
                  )}

                  {hasAdmin && (
                    <>
                      <Link
                        to="/admin/roles-permissions"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-4 py-2 text-xs text-rose-400 hover:bg-slate-900 hover:text-rose-300 font-semibold transition"
                      >
                        👑 Roles & Permissions
                      </Link>
                      <Link
                        to="/admin/rules"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-4 py-2 text-xs text-purple-400 hover:bg-slate-900 hover:text-purple-300 font-semibold transition"
                      >
                        ⚙️ Auction Rules Engine
                      </Link>
                    </>
                  )}

                  <button
                    onClick={() => {
                      logout();
                      setShowUserMenu(false);
                      navigate('/login');
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs text-rose-400 hover:bg-rose-950/30 flex items-center space-x-2 border-t border-slate-800/80 cursor-pointer transition font-medium"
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
              className="px-5 py-2 text-xs font-extrabold rounded-full bg-gradient-to-r from-[#7b2229] via-[#9e2a2b] to-[#7b2229] hover:from-[#8c2830] hover:to-[#b0303b] text-white transition shadow-md shadow-[#7b2229]/20 border border-white/20"
            >
              Sign In
            </Link>
          )}

        </div>
      </div>
    </header>
  );
};

export default Navbar;
