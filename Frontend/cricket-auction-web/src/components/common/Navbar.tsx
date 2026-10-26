import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Gavel, 
  Trophy, 
  LogOut, 
  User as UserIcon, 
  Shield, 
  Activity, 
  ChevronDown, 
  Sparkles, 
  Radio, 
  Menu, 
  X,
  Flame,
  Crown,
  Zap,
  Sliders,
  Calendar,
  Layers,
  ArrowUpRight,
  CheckCircle2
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
  const { user, logout, isSuperAdmin, isAdmin, isAuctioneer, isTeamManager, isViewer } = useAuth();
  const { canAccessScorerMenu } = useScorerAccess();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const hasAdmin = isSuperAdmin || isAdmin;
  const canAccessScorer = canAccessScorerMenu;

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Avatar Border Ring based on role
  const getRoleRingColor = () => {
    if (hasAdmin) return 'ring-amber-400/80 shadow-[0_0_10px_rgba(251,191,36,0.4)]';
    if (isTeamManager) return 'ring-amber-500/80 shadow-[0_0_10px_rgba(245,158,11,0.4)]';
    if (isAuctioneer) return 'ring-rose-500/80 shadow-[0_0_10px_rgba(244,63,94,0.4)]';
    return 'ring-emerald-400/80 shadow-[0_0_10px_rgba(52,211,153,0.4)]';
  };

  return (
    <header className="fixed top-0 left-0 right-0 h-16 z-50 bg-[#070a10]/85 border-b border-slate-800/80 backdrop-blur-2xl w-full shadow-2xl transition-all">
      {/* Top Luminous Ambient Accent Hairline */}
      <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-500/50 via-emerald-500/40 to-transparent pointer-events-none" />

      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* ========================================================================= */}
        {/* LEFT SECTION: BRAND IDENTITY & MOBILE TOGGLE                              */}
        {/* ========================================================================= */}
        <div className="flex items-center space-x-3 sm:space-x-4 shrink-0">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-900/90 border border-slate-800/80 transition cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {isMobileSidebarOpen ? <X className="w-5 h-5 text-amber-400" /> : <Menu className="w-5 h-5" />}
            </button>
          )}

          <Link to="/" className="flex items-center space-x-3 group">
            {/* Glowing Logo Beacon */}
            <div className="relative p-1.5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800/80 shadow-md group-hover:border-amber-500/40 group-hover:shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all">
              <CricketAuctionLogo size="md" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500" />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base sm:text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent font-display">
                  CRICHEROES ARENA
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE ECOSYSTEM
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-amber-400/90 font-mono tracking-wide font-semibold flex items-center gap-1.5">
                <span>Unified Auction & Match War-Room</span>
              </p>
            </div>
          </Link>
        </div>

        {/* ========================================================================= */}
        {/* CENTER / BROADCAST STATUS PILL (Hidden on smaller screens)                */}
        {/* ========================================================================= */}
        <div className="hidden xl:flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-900/60 border border-slate-800/80 shadow-inner text-xs font-mono">
          <div className="flex items-center space-x-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-slate-300 font-bold text-[11px]">SIGNALR ENGINE</span>
          </div>
          <span className="text-slate-600">|</span>
          <span className="text-amber-400 font-semibold text-[11px]">IPL 2026 OFFICIAL FLOOR</span>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT SECTION: DYNAMIC ACTION PILL & USER CAPSULE                         */}
        {/* ========================================================================= */}
        <div className="flex items-center space-x-2.5 sm:space-x-3.5">
          
          {/* Dynamic Role Action Button */}
          {canAccessScorer ? (
            <Link
              to="/heroes/admin/scorer"
              className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 text-white hover:from-emerald-500 hover:to-teal-400 shadow-md shadow-emerald-500/25 border border-emerald-400/40 transition transform hover:-translate-y-0.5 active:translate-y-0"
              title="Official Match Scorer Desk"
            >
              <Radio className="w-3.5 h-3.5 text-white animate-pulse" />
              <span>Match Scorer Desk</span>
              <span className="text-[9px] bg-black/30 px-1.5 py-0.2 rounded font-mono font-black text-emerald-200">
                SCORER
              </span>
            </Link>
          ) : isTeamManager ? (
            <Link
              to="/register-franchise"
              className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-yellow-300 shadow-md shadow-amber-500/25 border border-amber-300/40 transition transform hover:-translate-y-0.5 active:translate-y-0"
              title="Franchise Tournaments & Entry"
            >
              <Trophy className="w-3.5 h-3.5 text-slate-950" />
              <span>Franchise Console</span>
              <span className="text-[9px] bg-black/25 text-slate-950 px-1.5 py-0.2 rounded font-mono font-black">
                TEAM
              </span>
            </Link>
          ) : isViewer ? (
            <Link
              to="/player/my-hub"
              className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-gradient-to-r from-cyan-600 via-teal-600 to-cyan-500 text-white hover:from-cyan-500 hover:to-teal-400 shadow-md shadow-cyan-500/25 border border-cyan-400/40 transition transform hover:-translate-y-0.5 active:translate-y-0"
              title="Player Hub & Career Profile"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-200" />
              <span>Player Locker Hub</span>
              <span className="text-[9px] bg-black/30 text-cyan-200 px-1.5 py-0.2 rounded font-mono font-black">
                PLAYER
              </span>
            </Link>
          ) : null}

          {/* User Profile Capsule (Glassmorphic Pill) */}
          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 shadow-md backdrop-blur-xl transition cursor-pointer text-slate-100 group hover:border-slate-700"
              >
                {/* Glowing Avatar */}
                <div className={`w-8 h-8 rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center font-black text-xs text-white ring-2 ${getRoleRingColor()} transition shrink-0`}>
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-amber-400 font-mono">{user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>

                <div className="hidden md:flex flex-col text-left pr-1 max-w-[130px]">
                  <span className="text-xs font-bold text-white leading-tight truncate group-hover:text-amber-300 transition-colors">
                    {user.fullName || user.username}
                  </span>
                  <span className="text-[10px] text-amber-400/90 font-mono font-semibold truncate leading-tight mt-0.5">
                    {user.teamName ? user.teamName : formatRoleType(user.roleType)}
                  </span>
                </div>

                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${showUserMenu ? 'rotate-180 text-white' : ''}`} />
              </button>

              {/* Aesthetic Frosted Glass Dropdown Menu */}
              {showUserMenu && (
                <div className="absolute right-0 mt-3 w-64 rounded-3xl bg-slate-950/95 border border-slate-800/90 shadow-2xl shadow-black/80 py-2.5 z-50 backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150 text-slate-100">
                  {/* User Profile Info Header */}
                  <div className="px-4 py-3 border-b border-slate-800/80 bg-gradient-to-b from-slate-900/60 to-transparent">
                    <p className="text-xs font-black text-white truncate">{user.fullName || user.username}</p>
                    <p className="text-[10px] text-slate-400 font-mono truncate mt-0.5">{user.email}</p>
                    <div className="flex items-center gap-1.5 mt-2">
                      <span className="px-2 py-0.5 text-[9px] font-mono rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold uppercase">
                        {formatRoleType(user.roleType)}
                      </span>
                      {user.teamName && (
                        <span className="px-2 py-0.5 text-[9px] font-mono rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-bold truncate">
                          {user.teamName}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {/* Dynamic Nav Links in Menu */}
                  <div className="py-1.5 space-y-0.5 text-xs">
                    {(isViewer || hasAdmin) && (
                      <Link
                        to="/player/my-hub"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center space-x-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-900/80 font-semibold transition"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                        <span>My Player Locker & Hub</span>
                      </Link>
                    )}

                    {(isTeamManager || hasAdmin) && (
                      <>
                        <Link
                          to="/admin/teams"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center space-x-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-900/80 font-semibold transition"
                        >
                          <Trophy className="w-3.5 h-3.5 text-amber-400" />
                          <span>My Franchise Team & Logo</span>
                        </Link>
                        <Link
                          to="/register-franchise"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center space-x-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-900/80 font-semibold transition"
                        >
                          <Trophy className="w-3.5 h-3.5 text-yellow-400" />
                          <span>Tournaments & Entry</span>
                        </Link>
                      </>
                    )}

                    {hasAdmin && (
                      <>
                        <Link
                          to="/admin/roles-permissions"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center space-x-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-900/80 font-semibold transition"
                        >
                          <Crown className="w-3.5 h-3.5 text-purple-400" />
                          <span>Roles & Permissions Console</span>
                        </Link>
                        <Link
                          to="/admin/rules"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center space-x-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-900/80 font-semibold transition"
                        >
                          <Sliders className="w-3.5 h-3.5 text-sky-400" />
                          <span>Auction Rules Engine</span>
                        </Link>
                      </>
                    )}
                  </div>

                  {/* Sign Out Action */}
                  <div className="pt-1.5 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setShowUserMenu(false);
                        navigate('/login');
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 flex items-center space-x-2 cursor-pointer transition font-bold"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="px-4 sm:px-5 py-2 text-xs font-black rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 transition shadow-lg shadow-amber-500/20 border border-amber-300/40"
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
