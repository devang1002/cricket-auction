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
  Medal,
  Award,
  BookOpen,
  Newspaper,
  GitCompare,
  TrendingUp,
  Settings,
  Flame,
  Activity,
  ShieldCheck,
  User as UserIcon
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAuctionStatus } from '../../hooks/useAuctionStatus';
import { formatRoleType } from '../../utils/formatters';

export const Sidebar: React.FC = () => {
  const { user, isSuperAdmin, isAdmin, isAuctioneer, isTeamManager, isViewer, isMatchOrganizer, canOrganizeMatches } = useAuth();
  const { isLive, activeAuctionId } = useAuctionStatus();
  const hasAdmin = isSuperAdmin || isAdmin;

  // Collapsible section states - both default to expanded
  const [isAuctionOpen, setIsAuctionOpen] = useState(true);
  const [isHeroesOpen, setIsHeroesOpen] = useState(true);

  const auctionItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
      isActive
        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-lg shadow-amber-500/5'
        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
    }`;

  const heroesItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
      isActive
        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-lg shadow-emerald-500/5'
        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
    }`;

  return (
    <aside className="w-64 h-full border-r border-slate-800/80 bg-slate-950/95 p-3 flex flex-col justify-between shrink-0 overflow-y-auto select-none custom-scrollbar">
      <div className="space-y-3">

        {/* Current Active Persona Context Card */}
        {user && (
          <div className="p-2.5 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center space-x-2 truncate">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                hasAdmin 
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' 
                  : isTeamManager
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : isAuctioneer
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              }`}>
                {hasAdmin ? '👑' : isTeamManager ? '🏏' : isAuctioneer ? '🔨' : '👤'}
              </div>
              <div className="truncate">
                <div className="text-xs font-bold text-slate-200 truncate">{user.fullName || user.username}</div>
                <div className="text-[10px] text-slate-400 font-mono truncate">
                  {user.teamName ? user.teamName : formatRoleType(user.roleType)}
                </div>
              </div>
            </div>
            <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold uppercase ${
              isViewer 
                ? 'bg-emerald-500/20 text-emerald-300'
                : isTeamManager 
                ? 'bg-yellow-500/20 text-yellow-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}>
              {isViewer ? 'PLAYER' : isTeamManager ? 'FRANCHISE' : isAuctioneer ? 'GAVEL' : 'ADMIN'}
            </span>
          </div>
        )}

        {/* ========================================================= */}
        {/* SECTION 1: CRICKET AUCTION MODULE                         */}
        {/* ========================================================= */}
        <div className="rounded-2xl border border-amber-500/20 bg-amber-950/10 p-2.5 transition-all">
          {/* Section Header with Accordion Toggle */}
          <button
            type="button"
            onClick={() => setIsAuctionOpen(!isAuctionOpen)}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-amber-500/10 transition group text-left cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
                <Gavel className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-extrabold text-amber-400 tracking-wide font-display">
                CRICKET AUCTION
              </span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase rounded bg-amber-500/20 text-amber-300">
                AUCTION
              </span>
              {isAuctionOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-amber-400/70" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-amber-400/70" />
              )}
            </div>
          </button>

          {/* Collapsible Submenus for Cricket Auction */}
          {isAuctionOpen && (
            <div className="mt-2 space-y-1 pl-1 border-l border-amber-500/20 ml-2">
              <NavLink to="/" className={auctionItemClass}>
                <LayoutDashboard className="w-3.5 h-3.5 text-amber-400" />
                <span>Overview</span>
              </NavLink>

              {/* Auction Floor - Live Bidding for franchise/admin, Broadcast for Player */}
              <NavLink to={`/auction/${activeAuctionId}`} className={auctionItemClass}>
                <Gavel className={`w-3.5 h-3.5 ${isLive ? 'text-red-400' : 'text-amber-400'}`} />
                <div className="flex items-center justify-between flex-1">
                  <span>
                    {isViewer 
                      ? (isLive ? 'Live Floor (Spectator)' : 'Auction Floor')
                      : (isLive ? 'Live Auction Floor' : 'Auction Floor')}
                  </span>
                  {isLive && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
                </div>
              </NavLink>

              {/* FRANCHISE CONSOLE: Exclusively for Franchise Managers (or Admins) */}
              {(isTeamManager || hasAdmin) && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-amber-400 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Franchise Console</span>
                    <span className="text-[9px] bg-amber-500/20 px-1 py-0.2 rounded text-amber-300">TEAM</span>
                  </div>
                  <NavLink to="/team/dashboard" className={auctionItemClass}>
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    <span>Purse & Bids</span>
                  </NavLink>
                  <NavLink to="/team/squad" className={auctionItemClass}>
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Squad & Captaincy</span>
                  </NavLink>
                </div>
              )}

              {/* PLAYER PORTAL: Exclusively for Players/Viewers (and Admins for testing) */}
              {(isViewer || hasAdmin) && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Player Portal</span>
                    <span className="text-[9px] bg-emerald-500/20 px-1 py-0.2 rounded text-emerald-300">PLAYER</span>
                  </div>
                  <NavLink to="/player/my-hub" className={auctionItemClass}>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    <span>My Profile & Hub</span>
                  </NavLink>
                  <NavLink to="/league-register" className={auctionItemClass}>
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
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
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Player Pool</span>
                </NavLink>

                <NavLink to="/gallery/teams" className={auctionItemClass}>
                  <Users className="w-3.5 h-3.5 text-blue-400" />
                  <span>Franchises</span>
                </NavLink>

                <NavLink to="/leaderboard" className={auctionItemClass}>
                  <Trophy className="w-3.5 h-3.5 text-yellow-400" />
                  <span>Leaderboard</span>
                </NavLink>

                <NavLink to="/analytics" className={auctionItemClass}>
                  <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Analytics & Reports</span>
                </NavLink>
              </div>

              {/* AUCTION ADMIN SUBMENU: ONLY SuperAdmin & Admin */}
              {hasAdmin && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Auction Admin</span>
                    <span className="text-[9px] bg-purple-500/20 px-1 py-0.2 rounded text-purple-300">ADMIN</span>
                  </div>
                  <NavLink to="/admin/seasons" className={auctionItemClass}>
                    <Calendar className="w-3.5 h-3.5 text-blue-400" />
                    <span>Seasons & Leagues</span>
                  </NavLink>
                  <NavLink to="/admin/auctions" className={auctionItemClass}>
                    <Layers className="w-3.5 h-3.5 text-purple-400" />
                    <span>Auctions & Queues</span>
                  </NavLink>
                  <NavLink to="/admin/players" className={auctionItemClass}>
                    <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Auction Players</span>
                  </NavLink>
                  <NavLink to="/admin/registrations" className={auctionItemClass}>
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Player Approvals</span>
                  </NavLink>
                  <NavLink to="/admin/retentions" className={auctionItemClass}>
                    <UserMinus className="w-3.5 h-3.5 text-rose-400" />
                    <span>Retentions & Releases</span>
                  </NavLink>
                  <NavLink to="/admin/rules" className={auctionItemClass}>
                    <Sliders className="w-3.5 h-3.5 text-orange-400" />
                    <span>Auction Rules Engine</span>
                  </NavLink>
                  {isSuperAdmin && (
                    <NavLink to="/admin/audit-logs" className={auctionItemClass}>
                      <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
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
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-950/10 p-2.5 transition-all">
          {/* Section Header with Accordion Toggle */}
          <button
            type="button"
            onClick={() => setIsHeroesOpen(!isHeroesOpen)}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-emerald-500/10 transition group text-left cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                <Flame className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-extrabold text-emerald-400 tracking-wide font-display">
                CRICHEROES
              </span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase rounded bg-emerald-500/20 text-emerald-300">
                HEROES
              </span>
              {isHeroesOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-emerald-400/70" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-emerald-400/70" />
              )}
            </div>
          </button>

          {/* Collapsible Submenus for CricHeroes */}
          {isHeroesOpen && (
            <div className="mt-2 space-y-1 pl-1 border-l border-emerald-500/20 ml-2">
              
              {/* MATCH SCORING & CREATION: Available to ALL ROLES (Organizer, Franchise, Player, Spectator) */}
              <div className="pt-1 pb-2 border-b border-emerald-500/15 mb-2">
                <div className="px-2 text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                  <span>Match Engine</span>
                  <span className="text-[9px] bg-emerald-500/20 px-1 py-0.2 rounded text-emerald-300 font-bold">ALL ROLES</span>
                </div>

                <NavLink to="/heroes/admin/scorer" className={heroesItemClass}>
                  <Radio className="w-3.5 h-3.5 text-red-400 animate-pulse" />
                  <div className="flex items-center justify-between flex-1">
                    <span className="font-bold text-emerald-300">Live Match Scorer</span>
                    <span className="px-1.5 py-0.2 text-[8px] bg-red-500/20 text-red-400 rounded font-mono">SCORER</span>
                  </div>
                </NavLink>

                <NavLink to="/heroes/admin/matches" className={heroesItemClass}>
                  <Swords className="w-3.5 h-3.5 text-blue-400" />
                  <div className="flex items-center justify-between flex-1">
                    <span className="font-bold text-blue-300">Create & Schedule Matches</span>
                    <span className="px-1.5 py-0.2 text-[8px] bg-blue-500/20 text-blue-400 rounded font-mono">CREATE</span>
                  </div>
                </NavLink>

                {canOrganizeMatches && (
                  <>
                    <NavLink to="/heroes/admin/tournaments" className={heroesItemClass}>
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Tournaments & Leagues</span>
                    </NavLink>

                    <NavLink to="/heroes/admin/teams" className={heroesItemClass}>
                      <Users className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Squads & Rosters</span>
                    </NavLink>
                  </>
                )}
              </div>

              {/* Public CricHeroes features: Available to ALL (Players, Franchises, Public) */}
              <NavLink to="/heroes/matches" className={heroesItemClass}>
                <Swords className="w-3.5 h-3.5 text-emerald-400" />
                <span>Matches & Fixtures</span>
              </NavLink>

              <NavLink to="/heroes/tournaments" className={heroesItemClass}>
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>Tournaments & Standings</span>
              </NavLink>

              <NavLink to="/heroes/teams" className={heroesItemClass}>
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                <span>Teams & Squads</span>
              </NavLink>

              <NavLink to="/heroes/players" className={heroesItemClass}>
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Players Directory</span>
              </NavLink>

              <NavLink to="/heroes/heroes" className={heroesItemClass}>
                <Activity className="w-3.5 h-3.5 text-teal-400" />
                <span>Hero Score & Stars</span>
              </NavLink>

              <NavLink to="/heroes/rankings" className={heroesItemClass}>
                <Medal className="w-3.5 h-3.5 text-yellow-400" />
                <span>ICC & Hero Rankings</span>
              </NavLink>

              <NavLink to="/heroes/records" className={heroesItemClass}>
                <Award className="w-3.5 h-3.5 text-purple-400" />
                <span>Cricket Records</span>
              </NavLink>

              <NavLink to="/heroes/news" className={heroesItemClass}>
                <Newspaper className="w-3.5 h-3.5 text-blue-400" />
                <span>Cricket News</span>
              </NavLink>

              <NavLink to="/heroes/compare" className={heroesItemClass}>
                <GitCompare className="w-3.5 h-3.5 text-rose-400" />
                <span>Compare Players</span>
              </NavLink>

              {/* CRICHEROES ADMIN SUBMENU: ONLY SuperAdmin & Admin */}
              {hasAdmin && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Heroes Admin</span>
                    <span className="text-[9px] bg-purple-500/20 px-1 py-0.2 rounded text-purple-300">ADMIN</span>
                  </div>
                  <NavLink to="/heroes/admin/dashboard" className={heroesItemClass}>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Heroes Console</span>
                  </NavLink>
                  <NavLink to="/heroes/admin/hero-config" className={heroesItemClass}>
                    <Settings className="w-3.5 h-3.5 text-purple-400" />
                    <span>Hero Score Engine</span>
                  </NavLink>
                  <NavLink to="/heroes/admin/settings" className={heroesItemClass}>
                    <Settings className="w-3.5 h-3.5 text-slate-400" />
                    <span>Heroes Settings</span>
                  </NavLink>
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      {/* System Footer Badge with active role indicator */}
      <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="font-mono text-[10px] text-slate-400 font-semibold">CRICKIO ECOSYSTEM</span>
          <span className="text-[9px] text-slate-600">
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
