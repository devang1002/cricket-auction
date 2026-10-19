import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Gavel, 
  Users, 
  UserCheck, 
  Calendar, 
  Sliders, 
  ShieldAlert, 
  BarChart3, 
  Trophy, 
  Coins, 
  UserMinus, 
  Sparkles,
  Layers,
  ChevronDown,
  ChevronRight,
  Radio,
  Swords,
  GitCompare,
  Settings,
  Flame,
  ShieldCheck,
  User as UserIcon
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAuctionStatus } from '../../hooks/useAuctionStatus';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import { formatRoleType } from '../../utils/formatters';

export const Sidebar: React.FC = () => {
  const { user, isSuperAdmin, isAdmin, isAuctioneer, isTeamManager, isViewer, isMatchOrganizer, canOrganizeMatches } = useAuth();
  const { isLive, activeAuctionId } = useAuctionStatus();
  const { canAccessScorerMenu, createdMatches } = useScorerAccess();
  const hasAdmin = isSuperAdmin || isAdmin;

  // Collapsible section states - both default to expanded
  const [isAuctionOpen, setIsAuctionOpen] = useState(true);
  const [isHeroesOpen, setIsHeroesOpen] = useState(true);

  // Pill Capsule styling matching Login tab switches in pure Light Mode and high-tech Stadium in Dark Mode
  const auctionItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center space-x-3 px-3.5 py-2.5 rounded-full text-xs font-bold transition-all duration-200 ${
      isActive
        ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/25 scale-[1.02]'
        : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-slate-900/90'
    }`;

  const heroesItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center space-x-3 px-3.5 py-2.5 rounded-full text-xs font-bold transition-all duration-200 ${
      isActive
        ? 'bg-emerald-600 text-white font-black shadow-md shadow-emerald-600/25 scale-[1.02]'
        : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-slate-900/90'
    }`;

  return (
    <aside className="w-64 h-full border-r border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-2xl p-3 flex flex-col justify-between shrink-0 overflow-y-auto select-none custom-scrollbar shadow-xs text-slate-800 dark:text-slate-200">
      <div className="space-y-3">

        {/* Current Active Persona Context Card */}
        {user && (
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/90 dark:border-slate-800 flex items-center justify-between shadow-xs">
            <div className="flex items-center space-x-2.5 truncate">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shadow-inner ${
                hasAdmin 
                  ? 'bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950' 
                  : isTeamManager
                  ? 'bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950'
                  : isAuctioneer
                  ? 'bg-gradient-to-tr from-red-600 to-rose-400 text-white'
                  : 'bg-gradient-to-tr from-emerald-500 to-teal-300 text-slate-950'
              }`}>
                {hasAdmin ? '👑' : isTeamManager ? '🏏' : isAuctioneer ? '🔨' : '👤'}
              </div>
              <div className="truncate">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.fullName || user.username}</div>
                <div className="text-[10px] text-amber-700 dark:text-amber-400 font-mono font-semibold truncate">
                  {user.teamName ? user.teamName : formatRoleType(user.roleType)}
                </div>
              </div>
            </div>
            <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-black uppercase tracking-wider ${
              isViewer 
                ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                : isTeamManager 
                ? 'bg-yellow-100 dark:bg-yellow-950/40 text-yellow-800 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-800'
                : 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
            }`}>
              {isViewer ? 'PLAYER' : isTeamManager ? 'FRANCHISE' : isAuctioneer ? 'GAVEL' : 'ADMIN'}
            </span>
          </div>
        )}

        {/* ========================================================= */}
        {/* SECTION 1: CRICKET AUCTION MODULE                         */}
        {/* ========================================================= */}
        <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 p-2.5 shadow-xs transition-all">
          {/* Section Header with Accordion Toggle */}
          <button
            type="button"
            onClick={() => setIsAuctionOpen(!isAuctionOpen)}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-2xl hover:bg-slate-100/80 dark:hover:bg-slate-800/50 transition group text-left cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform">
                <Gavel className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-black text-amber-800 dark:text-amber-300 tracking-wide font-display">
                CRICKET AUCTION
              </span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="px-2 py-0.5 text-[9px] font-mono font-black uppercase rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                AUCTION
              </span>
              {isAuctionOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              )}
            </div>
          </button>

          {/* Collapsible Submenus for Cricket Auction */}
          {isAuctionOpen && (
            <div className="mt-2 space-y-1 pl-1 border-l border-amber-400/30 ml-2">
              <NavLink to="/" className={auctionItemClass}>
                <LayoutDashboard className="w-3.5 h-3.5 text-amber-600" />
                <span>Overview</span>
              </NavLink>

              {/* Auction Floor - Live Bidding for franchise/admin, Broadcast for Player */}
              <NavLink to={`/auction/${activeAuctionId}`} className={auctionItemClass}>
                <Gavel className={`w-3.5 h-3.5 ${isLive ? 'text-red-500' : 'text-amber-600'}`} />
                <div className="flex items-center justify-between flex-1">
                  <span>
                    {isViewer 
                      ? (isLive ? 'Live Floor (Spectator)' : 'Auction Floor')
                      : (isLive ? 'Live Auction Floor' : 'Auction Floor')}
                  </span>
                  {isLive && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]" />}
                </div>
              </NavLink>

              {/* FRANCHISE CONSOLE: Exclusively for Franchise Managers (or Admins) */}
              {(isTeamManager || hasAdmin) && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-amber-700 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Franchise Console</span>
                    <span className="text-[9px] bg-amber-100 px-1 py-0.2 rounded text-amber-800 border border-amber-300 font-bold">TEAM</span>
                  </div>
                  <NavLink to="/team/dashboard" className={auctionItemClass}>
                    <Coins className="w-3.5 h-3.5 text-amber-600" />
                    <span>Purse & Bids</span>
                  </NavLink>
                  <NavLink to="/team/squad" className={auctionItemClass}>
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Squad & Captaincy</span>
                  </NavLink>
                </div>
              )}

              {/* PLAYER PORTAL: Exclusively for Players/Viewers (and Admins for testing) */}
              {(isViewer || hasAdmin) && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Player Portal</span>
                    <span className="text-[9px] bg-emerald-100 px-1 py-0.2 rounded text-emerald-800 border border-emerald-300 font-bold">PLAYER</span>
                  </div>
                  <NavLink to="/player/my-hub" className={auctionItemClass}>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>My Profile & Hub</span>
                  </NavLink>
                  <NavLink to="/league-register" className={auctionItemClass}>
                    <Trophy className="w-3.5 h-3.5 text-amber-600" />
                    <span>League Registration</span>
                  </NavLink>
                </div>
              )}

              {/* General Shared Views */}
              <div className="pt-2">
                <div className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
                  Market & Stats
                </div>
                <NavLink to="/gallery/players" className={auctionItemClass}>
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Player Pool</span>
                </NavLink>

                <NavLink to="/gallery/teams" className={auctionItemClass}>
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>Franchises</span>
                </NavLink>

                <NavLink to="/leaderboard" className={auctionItemClass}>
                  <Trophy className="w-3.5 h-3.5 text-yellow-600" />
                  <span>Leaderboard</span>
                </NavLink>

                <NavLink to="/analytics" className={auctionItemClass}>
                  <BarChart3 className="w-3.5 h-3.5 text-cyan-600" />
                  <span>Analytics & Reports</span>
                </NavLink>
              </div>

              {/* AUCTION ADMIN SUBMENU: ONLY SuperAdmin & Admin */}
              {hasAdmin && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Auction Admin</span>
                    <span className="text-[9px] bg-purple-100 px-1 py-0.2 rounded text-purple-800 border border-purple-300 font-bold">ADMIN</span>
                  </div>
                  <NavLink to="/admin/seasons" className={auctionItemClass}>
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>Seasons & Leagues</span>
                  </NavLink>
                  <NavLink to="/admin/auctions" className={auctionItemClass}>
                    <Layers className="w-3.5 h-3.5 text-purple-600" />
                    <span>Auctions & Queues</span>
                  </NavLink>
                  <NavLink to="/admin/players" className={auctionItemClass}>
                    <UserCheck className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Auction Players</span>
                  </NavLink>
                  <NavLink to="/admin/registrations" className={auctionItemClass}>
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Player Approvals</span>
                  </NavLink>
                  <NavLink to="/admin/retentions" className={auctionItemClass}>
                    <UserMinus className="w-3.5 h-3.5 text-rose-600" />
                    <span>Retentions & Releases</span>
                  </NavLink>
                  <NavLink to="/admin/rules" className={auctionItemClass}>
                    <Sliders className="w-3.5 h-3.5 text-amber-600" />
                    <span>Auction Rules Engine</span>
                  </NavLink>
                  {isSuperAdmin && (
                    <NavLink to="/admin/audit-logs" className={auctionItemClass}>
                      <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                      <span>Audit Logs</span>
                    </NavLink>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* SECTION 2: CRICHEROES MODULE                              */}
        {/* ========================================================= */}
        <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 p-2.5 shadow-xs transition-all">
          {/* Section Header with Accordion Toggle */}
          <button
            type="button"
            onClick={() => setIsHeroesOpen(!isHeroesOpen)}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-2xl hover:bg-slate-100/80 dark:hover:bg-slate-800/50 transition group text-left cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform">
                <Flame className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-black text-emerald-800 dark:text-emerald-300 tracking-wide font-display">
                CRICHEROES
              </span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="px-2 py-0.5 text-[9px] font-mono font-black uppercase rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                HEROES
              </span>
              {isHeroesOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              )}
            </div>
          </button>

          {/* Collapsible Submenus for CricHeroes */}
          {isHeroesOpen && (
            <div className="mt-2 space-y-1 pl-1 border-l border-emerald-400/30 ml-2">
              
              {/* MATCH SCORING & CREATION: Available to ALL ROLES */}
              <div className="pt-1 pb-2 border-b border-emerald-500/15 mb-2">
                <div className="px-2 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                  <span>Match Engine</span>
                  <span className="text-[9px] bg-emerald-100 dark:bg-emerald-950/50 px-1 py-0.2 rounded text-emerald-900 dark:text-emerald-300 font-bold border border-emerald-300 dark:border-emerald-800">ALL ROLES</span>
                </div>

                {canAccessScorerMenu && (
                  <NavLink to="/heroes/admin/scorer" className={heroesItemClass}>
                    <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                    <div className="flex items-center justify-between flex-1">
                      <span className="font-bold">Live Match Scorer</span>
                      <span className="px-1.5 py-0.2 text-[8px] bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300 rounded font-mono border border-red-300 dark:border-red-800">
                        {createdMatches.length > 0 ? `${createdMatches.length} ACTIVE` : 'SCORER'}
                      </span>
                    </div>
                  </NavLink>
                )}

                <NavLink to="/heroes/admin/matches" className={heroesItemClass}>
                  <Swords className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <div className="flex items-center justify-between flex-1">
                    <span className="font-bold">Create & Schedule</span>
                    <span className="px-1.5 py-0.2 text-[8px] bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 rounded font-mono border border-blue-300 dark:border-blue-800">CREATE</span>
                  </div>
                </NavLink>

                {canOrganizeMatches && (
                  <>
                    <NavLink to="/heroes/admin/tournaments" className={heroesItemClass}>
                      <Trophy className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Tournaments & Leagues</span>
                    </NavLink>

                    <NavLink to="/heroes/admin/teams" className={heroesItemClass}>
                      <Users className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>Squads & Rosters</span>
                    </NavLink>
                  </>
                )}
              </div>

              {/* Public CricHeroes features: Available to ALL (Players, Franchises, Public) */}
              <NavLink to="/heroes/matches" className={heroesItemClass}>
                <Swords className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Matches & Fixtures</span>
              </NavLink>

              <NavLink to="/heroes/players" className={heroesItemClass}>
                <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Players Directory</span>
              </NavLink>

              <NavLink to="/heroes/compare" className={heroesItemClass}>
                <GitCompare className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400" />
                <span>Compare Players</span>
              </NavLink>

              {/* CRICHEROES ADMIN SUBMENU: ONLY SuperAdmin & Admin */}
              {hasAdmin && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Heroes Admin</span>
                    <span className="text-[9px] bg-purple-100 dark:bg-purple-950/50 px-1 py-0.2 rounded text-purple-900 dark:text-purple-300 font-bold border border-purple-300 dark:border-purple-800">ADMIN</span>
                  </div>
                  <NavLink to="/heroes/admin/settings" className={heroesItemClass}>
                    <Settings className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Heroes Settings</span>
                  </NavLink>
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      {/* System Footer Badge with active role indicator */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="font-mono text-[10px] text-slate-700 dark:text-slate-300 font-semibold tracking-wider">CRICKET AUCTION</span>
          <span className="text-[9px] text-slate-500 dark:text-slate-400 font-mono">
            {isViewer ? 'Mode: Player Hub' : isTeamManager ? 'Mode: Franchise' : isAuctioneer ? 'Mode: Auctioneer' : 'Mode: Full Admin'}
          </span>
        </div>
        <span className={`w-2.5 h-2.5 rounded-full ${
          isViewer ? 'bg-emerald-500 shadow-emerald-500/50' : isTeamManager ? 'bg-yellow-500 shadow-yellow-500/50' : 'bg-amber-500 shadow-amber-500/50'
        } shadow-sm`} title="Role Guard Active" />
      </div>
    </aside>
  );
};

export default Sidebar;
