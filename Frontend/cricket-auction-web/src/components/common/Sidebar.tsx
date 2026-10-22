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
  User as UserIcon,
  LogIn,
  X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAuctionStatus } from '../../hooks/useAuctionStatus';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import { formatRoleType } from '../../utils/formatters';

interface SidebarProps {
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile }) => {
  const { user, isSuperAdmin, isAdmin, isAuctioneer, isTeamManager, isViewer, canOrganizeMatches } = useAuth();
  const { isLive, activeAuctionId } = useAuctionStatus();
  const { canAccessScorerMenu, createdMatches } = useScorerAccess();
  const hasAdmin = isSuperAdmin || isAdmin;

  // Collapsible section states - both default to expanded
  const [isAuctionOpen, setIsAuctionOpen] = useState(true);
  const [isHeroesOpen, setIsHeroesOpen] = useState(true);

  // Helper for Cricket Auction module nav items
  const renderAuctionItem = (
    to: string, 
    label: string, 
    Icon: React.ElementType, 
    end: boolean = false,
    badge?: React.ReactNode,
    iconColorClass: string = 'text-amber-400'
  ) => (
    <NavLink
      to={to}
      end={end}
      onClick={onCloseMobile}
      className={({ isActive }) =>
        `group flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
          isActive
            ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold shadow-md shadow-amber-500/25 scale-[1.01]'
            : 'text-slate-300 hover:text-white hover:bg-slate-800/80 active:bg-slate-800'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <div className="flex items-center space-x-2.5 truncate">
            <Icon className={`w-3.5 h-3.5 shrink-0 transition-colors ${
              isActive ? 'text-slate-950' : `${iconColorClass} group-hover:brightness-110`
            }`} />
            <span className="truncate">{label}</span>
          </div>
          {badge}
        </>
      )}
    </NavLink>
  );

  // Helper for CricHeroes module nav items
  const renderHeroesItem = (
    to: string, 
    label: string, 
    Icon: React.ElementType, 
    end: boolean = false,
    badge?: React.ReactNode,
    iconColorClass: string = 'text-emerald-400'
  ) => (
    <NavLink
      to={to}
      end={end}
      onClick={onCloseMobile}
      className={({ isActive }) =>
        `group flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
          isActive
            ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 font-bold shadow-md shadow-emerald-500/25 scale-[1.01]'
            : 'text-slate-300 hover:text-white hover:bg-slate-800/80 active:bg-slate-800'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <div className="flex items-center space-x-2.5 truncate">
            <Icon className={`w-3.5 h-3.5 shrink-0 transition-colors ${
              isActive ? 'text-slate-950' : `${iconColorClass} group-hover:brightness-110`
            }`} />
            <span className="truncate">{label}</span>
          </div>
          {badge}
        </>
      )}
    </NavLink>
  );

  return (
    <aside 
      className="stadium-dark-sidebar w-full h-full p-3 flex flex-col justify-between shrink-0 overflow-y-auto select-none custom-scrollbar shadow-2xl text-slate-200"
      style={{ backgroundColor: '#080c14', borderRight: '1px solid rgba(51, 65, 85, 0.6)' }}
    >
      <div className="space-y-3">

        {/* Mobile Header with Close Button */}
        {onCloseMobile && (
          <div className="flex items-center justify-between pb-2 border-b border-slate-800 lg:hidden">
            <span className="text-[11px] font-mono font-bold tracking-wider text-slate-400 uppercase">
              Stadium Navigation
            </span>
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              aria-label="Close Sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Current Active Persona Context Card (Dark Stadium Noir) */}
        {user ? (
          <div 
            className="sidebar-card p-3 rounded-2xl flex items-center justify-between shadow-md backdrop-blur-xl"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(51, 65, 85, 0.6)' }}
          >
            <div className="flex items-center space-x-2.5 truncate">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shadow-inner ring-1 ring-white/10 ${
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
                <div className="text-xs font-bold text-white truncate">{user.fullName || user.username}</div>
                <div className="text-[10px] text-amber-400 font-mono font-semibold truncate">
                  {user.teamName ? user.teamName : formatRoleType(user.roleType)}
                </div>
              </div>
            </div>
            <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0 ${
              isViewer 
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : isTeamManager 
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : isAuctioneer
                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                : 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
            }`}>
              {isViewer ? 'PLAYER' : isTeamManager ? 'FRANCHISE' : isAuctioneer ? 'GAVEL' : 'ADMIN'}
            </span>
          </div>
        ) : (
          <div 
            className="sidebar-card p-3 rounded-2xl flex items-center justify-between shadow-md backdrop-blur-xl"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(51, 65, 85, 0.6)' }}
          >
            <div className="flex items-center space-x-2.5 truncate">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700/80 flex items-center justify-center text-slate-400 font-bold text-xs">
                <UserIcon className="w-4 h-4" />
              </div>
              <div className="truncate">
                <div className="text-xs font-bold text-slate-200 truncate">Guest Spectator</div>
                <div className="text-[10px] text-slate-400 font-mono truncate">Live Public Arena</div>
              </div>
            </div>
            <NavLink 
              to="/login"
              onClick={onCloseMobile}
              className="px-2.5 py-1 text-[10px] font-bold rounded-full bg-amber-500 text-slate-950 hover:bg-amber-400 transition shadow-xs font-mono flex items-center space-x-1"
            >
              <LogIn className="w-3 h-3" />
              <span>Sign In</span>
            </NavLink>
          </div>
        )}

        {/* ========================================================= */}
        {/* SECTION 1: CRICKET AUCTION MODULE                         */}
        {/* ========================================================= */}
        <div 
          className="sidebar-card rounded-2xl p-2.5 shadow-md backdrop-blur-xl transition-all"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(51, 65, 85, 0.6)' }}
        >
          {/* Section Header with Accordion Toggle */}
          <button
            type="button"
            onClick={() => setIsAuctionOpen(!isAuctionOpen)}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-slate-800/60 active:bg-slate-800/80 transition group text-left cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform shadow-xs">
                <Gavel className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-black text-amber-300 tracking-wide font-display">
                CRICKET AUCTION
              </span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="px-2 py-0.5 text-[9px] font-mono font-black uppercase rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                AUCTION
              </span>
              {isAuctionOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-amber-400 transition-transform" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-amber-400 transition-transform" />
              )}
            </div>
          </button>

          {/* Collapsible Submenus for Cricket Auction */}
          {isAuctionOpen && (
            <div className="mt-2 space-y-1 pl-1 border-l border-amber-500/25 ml-2">
              {/* Overview with end prop to prevent matching every subroute */}
              {renderAuctionItem('/', 'Overview', LayoutDashboard, true, undefined, 'text-amber-400')}

              {/* Auction Floor - Live Bidding for franchise/admin, Broadcast for Player */}
              {renderAuctionItem(
                `/auction/${activeAuctionId}`,
                isViewer 
                  ? (isLive ? 'Live Floor (Spectator)' : 'Auction Floor')
                  : (isLive ? 'Live Auction Floor' : 'Auction Floor'),
                Gavel,
                false,
                isLive ? (
                  <span className="flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                    <span className="text-[9px] font-mono font-black text-red-400">LIVE</span>
                  </span>
                ) : undefined,
                isLive ? 'text-red-400' : 'text-amber-400'
              )}

              {/* FRANCHISE CONSOLE: Exclusively for Franchise Managers (or Admins) */}
              {(isTeamManager || hasAdmin) && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-amber-400 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Franchise Console</span>
                    <span className="text-[9px] bg-amber-500/20 px-1.5 py-0.2 rounded text-amber-300 border border-amber-500/30 font-bold">TEAM</span>
                  </div>
                  {renderAuctionItem('/team/dashboard', 'Purse & Bids', Coins, false, undefined, 'text-amber-400')}
                  {renderAuctionItem('/team/squad', 'Squad & Captaincy', Users, false, undefined, 'text-emerald-400')}
                </div>
              )}

              {/* PLAYER PORTAL: Exclusively for Players/Viewers (and Admins for testing) */}
              {(isViewer || hasAdmin) && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Player Portal</span>
                    <span className="text-[9px] bg-emerald-500/20 px-1.5 py-0.2 rounded text-emerald-300 border border-emerald-500/30 font-bold">PLAYER</span>
                  </div>
                  {renderAuctionItem('/player/my-hub', 'My Profile & Hub', Sparkles, false, undefined, 'text-emerald-400')}
                  {renderAuctionItem('/league-register', 'League Registration', Trophy, false, undefined, 'text-amber-400')}
                </div>
              )}

              {/* General Shared Views */}
              <div className="pt-2">
                <div className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">
                  Market & Stats
                </div>
                {renderAuctionItem('/gallery/players', 'Player Pool', UserCheck, false, undefined, 'text-emerald-400')}
                {renderAuctionItem('/gallery/teams', 'Franchises', Users, false, undefined, 'text-sky-400')}
                {renderAuctionItem('/leaderboard', 'Leaderboard', Trophy, false, undefined, 'text-yellow-400')}
                {renderAuctionItem('/analytics', 'Analytics & Reports', BarChart3, false, undefined, 'text-cyan-400')}
              </div>

              {/* AUCTION ADMIN SUBMENU: ONLY SuperAdmin & Admin */}
              {hasAdmin && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Auction Admin</span>
                    <span className="text-[9px] bg-purple-500/20 px-1.5 py-0.2 rounded text-purple-300 border border-purple-500/30 font-bold">ADMIN</span>
                  </div>
                  {renderAuctionItem('/admin/seasons', 'Seasons & Leagues', Calendar, false, undefined, 'text-sky-400')}
                  {renderAuctionItem('/admin/auctions', 'Auctions & Queues', Layers, false, undefined, 'text-purple-400')}
                  {renderAuctionItem('/admin/players', 'Auction Players', UserCheck, false, undefined, 'text-cyan-400')}
                  {renderAuctionItem('/admin/registrations', 'Player Approvals', ShieldCheck, false, undefined, 'text-emerald-400')}
                  {renderAuctionItem('/admin/retentions', 'Retentions & Releases', UserMinus, false, undefined, 'text-rose-400')}
                  {renderAuctionItem('/admin/rules', 'Auction Rules Engine', Sliders, false, undefined, 'text-amber-400')}
                  {isSuperAdmin && renderAuctionItem('/admin/audit-logs', 'Audit Logs', ShieldAlert, false, undefined, 'text-red-400')}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* SECTION 2: CRICHEROES MODULE                              */}
        {/* ========================================================= */}
        <div 
          className="sidebar-card rounded-2xl p-2.5 shadow-md backdrop-blur-xl transition-all"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)', border: '1px solid rgba(51, 65, 85, 0.6)' }}
        >
          {/* Section Header with Accordion Toggle */}
          <button
            type="button"
            onClick={() => setIsHeroesOpen(!isHeroesOpen)}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-slate-800/60 active:bg-slate-800/80 transition group text-left cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform shadow-xs">
                <Flame className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-black text-emerald-300 tracking-wide font-display">
                CRICHEROES
              </span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="px-2 py-0.5 text-[9px] font-mono font-black uppercase rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                HEROES
              </span>
              {isHeroesOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-emerald-400 transition-transform" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-emerald-400 transition-transform" />
              )}
            </div>
          </button>

          {/* Collapsible Submenus for CricHeroes */}
          {isHeroesOpen && (
            <div className="mt-2 space-y-1 pl-1 border-l border-emerald-500/25 ml-2">
              
              {/* MATCH SCORING & CREATION: Available to ALL ROLES */}
              <div className="pt-1 pb-2 border-b border-emerald-500/15 mb-2">
                <div className="px-2 text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                  <span>Match Engine</span>
                  <span className="text-[9px] bg-emerald-500/20 px-1.5 py-0.2 rounded text-emerald-300 font-bold border border-emerald-500/30">ALL ROLES</span>
                </div>

                {canAccessScorerMenu && renderHeroesItem(
                  '/heroes/admin/scorer',
                  'Live Match Scorer',
                  Radio,
                  false,
                  <span className="px-1.5 py-0.2 text-[8px] bg-red-500/20 text-red-300 rounded font-mono border border-red-500/30">
                    {createdMatches.length > 0 ? `${createdMatches.length} ACTIVE` : 'SCORER'}
                  </span>,
                  'text-red-400 animate-pulse'
                )}

                {renderHeroesItem(
                  '/heroes/admin/matches',
                  'Create & Schedule',
                  Swords,
                  false,
                  <span className="px-1.5 py-0.2 text-[8px] bg-blue-500/20 text-blue-300 rounded font-mono border border-blue-500/30">
                    CREATE
                  </span>,
                  'text-blue-400'
                )}

                {canOrganizeMatches && (
                  <>
                    {renderHeroesItem('/heroes/admin/tournaments', 'Tournaments & Leagues', Trophy, false, undefined, 'text-amber-400')}
                    {renderHeroesItem('/heroes/admin/teams', 'Squads & Rosters', Users, false, undefined, 'text-cyan-400')}
                  </>
                )}
              </div>

              {/* Public CricHeroes features: Available to ALL (Players, Franchises, Public) */}
              {renderHeroesItem('/heroes/matches', 'Matches & Fixtures', Swords, false, undefined, 'text-emerald-400')}
              {renderHeroesItem('/heroes/players', 'Players Directory', UserCheck, false, undefined, 'text-emerald-400')}
              {renderHeroesItem('/heroes/compare', 'Compare Players', GitCompare, false, undefined, 'text-rose-400')}
              {renderHeroesItem('/heroes/tournaments', 'Browse Tournaments', Trophy, false, undefined, 'text-yellow-400')}

              {/* CRICHEROES ADMIN SUBMENU: ONLY SuperAdmin & Admin */}
              {hasAdmin && (
                <div className="pt-2">
                  <div className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                    <span>Heroes Admin</span>
                    <span className="text-[9px] bg-purple-500/20 px-1.5 py-0.2 rounded text-purple-300 font-bold border border-purple-500/30">ADMIN</span>
                  </div>
                  {renderHeroesItem('/heroes/admin/dashboard', 'Heroes Dashboard', LayoutDashboard, false, undefined, 'text-purple-400')}
                  {renderHeroesItem('/heroes/admin/settings', 'Heroes Settings', Settings, false, undefined, 'text-slate-400')}
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      {/* System Footer Badge with active role indicator */}
      <div 
        className="pt-3 text-[11px] text-slate-400 flex items-center justify-between mt-3"
        style={{ borderTop: '1px solid rgba(51, 65, 85, 0.6)' }}
      >
        <div className="flex flex-col">
          <span className="font-mono text-[10px] text-slate-200 font-semibold tracking-wider">CRICKET ARENA</span>
          <span className="text-[9px] text-slate-400 font-mono">
            {isViewer ? 'Mode: Player Hub' : isTeamManager ? 'Mode: Franchise' : isAuctioneer ? 'Mode: Auctioneer' : hasAdmin ? 'Mode: Full Admin' : 'Mode: Spectator'}
          </span>
        </div>
        <div className="flex items-center gap-1.5" title="SignalR Live Engine">
          <span className="relative flex h-2.5 w-2.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              isLive ? 'bg-red-400' : 'bg-emerald-400'
            }`} />
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
              isLive ? 'bg-red-500' : 'bg-emerald-500'
            }`} />
          </span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
