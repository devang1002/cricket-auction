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
  Moon
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/CricketHeroesSettingsContext';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import { formatRoleType } from '../../utils/formatters';
import { CricketAuctionLogo } from './CricketAuctionLogo';

export const Navbar: React.FC = () => {
  const { user, logout, isSuperAdmin, isAdmin, isAuctioneer, isTeamManager, isViewer, canOrganizeMatches } = useAuth();
  const { canAccessScorerMenu } = useScorerAccess();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const hasAdmin = isSuperAdmin || isAdmin;
  const canAccessScorer = canAccessScorerMenu;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/90 bg-white/90 backdrop-blur-2xl w-full shadow-xs transition-all">
      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand & Logo matching Login Header */}
        <div className="flex items-center space-x-4">
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="p-1.5 rounded-2xl bg-slate-50 border border-slate-200 shadow-xs group-hover:scale-105 transition-transform">
              <CricketAuctionLogo size="md" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-slate-900 font-display block">
                  CRICHEROES ARENA
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse hidden sm:inline-block shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
              </div>
              <p className="text-[11px] text-amber-700 font-mono tracking-wide font-semibold">Live Auction & Match Scoring Platform</p>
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
              to="/team/dashboard"
              className="hidden sm:flex items-center space-x-1.5 px-4 py-2 text-xs font-bold rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-yellow-300 shadow-md shadow-amber-500/20 border border-amber-300/40 transition transform hover:-translate-y-0.5 active:translate-y-0"
              title="Franchise Bidding & Purse Console"
            >
              <Coins className="w-3.5 h-3.5 text-slate-950" />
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

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`p-2 rounded-full border transition-all shadow-xs cursor-pointer shrink-0 ${
              isDark 
                ? 'bg-slate-900 border-slate-700 text-indigo-400 hover:bg-slate-800' 
                : 'bg-slate-100/90 border-slate-200/90 text-amber-500 hover:bg-slate-200/90'
            }`}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDark ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
          </button>

          {/* User Profile Pill Capsule (Light Mode) */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-full bg-slate-100/90 hover:bg-slate-200/90 border border-slate-200/90 shadow-xs backdrop-blur-md transition cursor-pointer text-slate-900"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center font-black text-xs text-slate-950 shadow-inner">
                  {user.fullName ? user.fullName.charAt(0) : 'U'}
                </div>
                <div className="hidden md:block text-left pr-1">
                  <div className="text-xs font-bold text-slate-900 leading-tight">{user.fullName}</div>
                  <div className="text-[10px] text-amber-700 font-mono font-semibold">{user.teamName || formatRoleType(user.roleType)}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2.5 w-60 rounded-3xl bg-white border border-slate-200 shadow-2xl py-2.5 z-50 backdrop-blur-2xl animate-in fade-in duration-200 text-slate-900">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900 truncate">{user.fullName}</p>
                    <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
                    <span className="inline-block mt-1.5 px-2.5 py-0.5 text-[9px] font-mono rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-bold uppercase">
                      {formatRoleType(user.roleType)}
                    </span>
                  </div>
                  
                  {/* Dynamic links in user menu based on role */}
                  {(isViewer || hasAdmin) && (
                    <Link
                      to="/player/my-hub"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-4 py-2 text-xs text-emerald-700 hover:bg-slate-50 hover:text-emerald-800 font-semibold transition"
                    >
                      🏏 My Player Hub
                    </Link>
                  )}

                  {(isTeamManager || hasAdmin) && (
                    <>
                      <Link
                        to="/team/dashboard"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-4 py-2 text-xs text-amber-700 hover:bg-slate-50 hover:text-amber-800 font-semibold transition"
                      >
                        💼 Franchise Purse & Bids
                      </Link>
                      <Link
                        to="/team/squad"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-semibold transition"
                      >
                        👥 Squad & Captaincy
                      </Link>
                    </>
                  )}

                  {hasAdmin && (
                    <Link
                      to="/admin/rules"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-4 py-2 text-xs text-purple-700 hover:bg-slate-50 hover:text-purple-800 font-semibold transition"
                    >
                      ⚙️ Auction Rules Engine
                    </Link>
                  )}

                  <button
                    onClick={() => {
                      logout();
                      setShowUserMenu(false);
                      navigate('/login');
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs text-rose-600 hover:bg-rose-50 flex items-center space-x-2 border-t border-slate-100 cursor-pointer transition font-medium"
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
