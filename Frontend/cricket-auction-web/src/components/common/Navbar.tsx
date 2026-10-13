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
  Radio
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import { formatRoleType } from '../../utils/formatters';
import { CricketAuctionLogo } from './CricketAuctionLogo';

export const Navbar: React.FC = () => {
  const { user, logout, isSuperAdmin, isAdmin, isAuctioneer, isTeamManager, isViewer, canOrganizeMatches } = useAuth();
  const { canAccessScorerMenu } = useScorerAccess();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const hasAdmin = isSuperAdmin || isAdmin;
  const canAccessScorer = canAccessScorerMenu;

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl w-full">
      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand & Logo */}
        <div className="flex items-center space-x-4">
          <Link to="/" className="flex items-center space-x-3 group">
            <CricketAuctionLogo size="md" />
            <div>
              <span className="font-extrabold text-lg tracking-tight text-white font-display block">CRICHEROES ARENA</span>
              <p className="text-[11px] text-slate-400 font-mono">Live Auction & Match Scoring Platform</p>
            </div>
          </Link>
        </div>

        {/* Right Section: Role-Specific Action, Demo Role Switcher, User Profile */}
        <div className="flex items-center space-x-3">
          
          {/* Dynamic Role Action Button */}
          {canAccessScorer ? (
            <Link
              to="/heroes/admin/scorer"
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 text-white hover:from-emerald-500 hover:to-teal-500 shadow-md shadow-emerald-500/20 transition"
              title="Official Match Scorer Desk"
            >
              <Radio className="w-3.5 h-3.5 text-white animate-pulse" />
              <span>🔴 Live Match Scorer</span>
              <span className="text-[10px] bg-black/20 px-1 py-0.5 rounded font-mono">SCORER</span>
            </Link>
          ) : isTeamManager ? (
            <Link
              to="/team/dashboard"
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-gradient-to-r from-amber-600 to-yellow-500 text-slate-950 hover:from-amber-500 hover:to-yellow-400 shadow-md shadow-amber-500/20 transition"
              title="Franchise Bidding & Purse Console"
            >
              <Coins className="w-3.5 h-3.5 text-slate-950" />
              <span>💼 Franchise Console</span>
              <span className="text-[10px] bg-black/20 text-black px-1 py-0.5 rounded font-mono">FRANCHISE</span>
            </Link>
          ) : isViewer ? (
            <Link
              to="/player/my-hub"
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 text-slate-950 hover:from-emerald-500 hover:to-teal-400 shadow-md shadow-emerald-500/20 transition"
              title="Player Hub & Career Profile"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-950" />
              <span>🏏 Player Hub</span>
              <span className="text-[10px] bg-black/20 text-black px-1 py-0.5 rounded font-mono">PLAYER</span>
            </Link>
          ) : null}
          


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
                <div className="absolute right-0 mt-2 w-52 rounded-xl glass-panel bg-slate-900/95 border border-slate-700 shadow-2xl py-1 z-50">
                  <div className="px-3 py-2 border-b border-slate-800">
                    <p className="text-xs font-medium text-white truncate">{user.fullName}</p>
                    <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                    <span className="inline-block mt-1 px-1.5 py-0.2 text-[9px] font-mono rounded bg-amber-500/15 text-amber-400 font-bold uppercase">
                      {formatRoleType(user.roleType)}
                    </span>
                  </div>
                  
                  {/* Dynamic links in user menu based on role */}
                  {(isViewer || hasAdmin) && (
                    <Link
                      to="/player/my-hub"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-3 py-2 text-xs text-emerald-400 hover:bg-slate-800 hover:text-emerald-300 font-semibold"
                    >
                      🏏 My Player Hub
                    </Link>
                  )}

                  {(isTeamManager || hasAdmin) && (
                    <>
                      <Link
                        to="/team/dashboard"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-3 py-2 text-xs text-amber-400 hover:bg-slate-800 hover:text-amber-300"
                      >
                        💼 Franchise Purse & Bids
                      </Link>
                      <Link
                        to="/team/squad"
                        onClick={() => setShowUserMenu(false)}
                        className="block px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                      >
                        👥 Squad & Captaincy
                      </Link>
                    </>
                  )}

                  {hasAdmin && (
                    <Link
                      to="/admin/rules"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-3 py-2 text-xs text-purple-400 hover:bg-slate-800 hover:text-purple-300"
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
                    className="w-full text-left px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 flex items-center space-x-1.5 border-t border-slate-800 cursor-pointer"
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

export default Navbar;
