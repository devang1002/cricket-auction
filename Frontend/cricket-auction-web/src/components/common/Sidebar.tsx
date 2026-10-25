import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Gavel, 
  Users, 
  UserCheck, 
  Calendar, 
  Sliders, 
  Trophy, 
  Sparkles,
  Layers,
  ChevronDown,
  ChevronRight,
  Radio,
  Swords,
  Settings,
  Flame,
  ShieldCheck,
  Shield,
  User as UserIcon,
  LogIn,
  X,
  Activity,
  ArrowUpRight,
  Target,
  Crown,
  Medal,
  Award,
  Zap
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAuctionStatus } from '../../hooks/useAuctionStatus';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import { formatRoleType } from '../../utils/formatters';

interface SidebarProps {
  onCloseMobile?: () => void;
}

type EcosystemFilter = 'all' | 'auction' | 'heroes';

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile }) => {
  const { user, isSuperAdmin, isAdmin, isAuctioneer, isTeamManager, isViewer, canOrganizeMatches } = useAuth();
  const { isLive, activeAuctionId } = useAuctionStatus();
  const { canAccessScorerMenu, createdMatches } = useScorerAccess();
  const hasAdmin = isSuperAdmin || isAdmin;

  // Ecosystem Filter Tabs: 'all' | 'auction' | 'heroes'
  const [ecosystemTab, setEcosystemTab] = useState<EcosystemFilter>('all');

  // Collapsible section states
  const [isAuctionOpen, setIsAuctionOpen] = useState(true);
  const [isHeroesOpen, setIsHeroesOpen] = useState(true);
  const [isAdminOpen, setIsAdminOpen] = useState(true);

  // Helper for NavLink items with modern neon-accent styling
  const renderNavItem = (
    to: string, 
    label: string, 
    Icon: React.ElementType, 
    options: {
      end?: boolean;
      badge?: React.ReactNode;
      accentColor?: 'amber' | 'emerald' | 'purple' | 'sky' | 'rose';
      subtext?: string;
    } = {}
  ) => {
    const { end = false, badge, accentColor = 'amber', subtext } = options;

    const accentClasses = {
      amber: {
        active: 'bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-transparent text-amber-200 border-amber-500/40 shadow-sm shadow-amber-500/5',
        activeBar: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]',
        activeIcon: 'text-amber-400',
        hoverIcon: 'group-hover:text-amber-400'
      },
      emerald: {
        active: 'bg-gradient-to-r from-emerald-500/15 via-emerald-500/10 to-transparent text-emerald-200 border-emerald-500/40 shadow-sm shadow-emerald-500/5',
        activeBar: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]',
        activeIcon: 'text-emerald-400',
        hoverIcon: 'group-hover:text-emerald-400'
      },
      purple: {
        active: 'bg-gradient-to-r from-purple-500/15 via-purple-500/10 to-transparent text-purple-200 border-purple-500/40 shadow-sm shadow-purple-500/5',
        activeBar: 'bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.8)]',
        activeIcon: 'text-purple-400',
        hoverIcon: 'group-hover:text-purple-400'
      },
      sky: {
        active: 'bg-gradient-to-r from-sky-500/15 via-sky-500/10 to-transparent text-sky-200 border-sky-500/40 shadow-sm shadow-sky-500/5',
        activeBar: 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]',
        activeIcon: 'text-sky-400',
        hoverIcon: 'group-hover:text-sky-400'
      },
      rose: {
        active: 'bg-gradient-to-r from-rose-500/15 via-rose-500/10 to-transparent text-rose-200 border-rose-500/40 shadow-sm shadow-rose-500/5',
        activeBar: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.8)]',
        activeIcon: 'text-rose-400',
        hoverIcon: 'group-hover:text-rose-400'
      }
    }[accentColor];

    return (
      <NavLink
        to={to}
        end={end}
        onClick={onCloseMobile}
        className={({ isActive }) =>
          `group relative flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 select-none border cursor-pointer ${
            isActive
              ? `${accentClasses.active} font-bold`
              : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-900/60 hover:border-slate-800/80'
          }`
        }
      >
        {({ isActive }) => (
          <>
            {/* Active Left Neon Glowing Indicator Bar */}
            {isActive && (
              <span className={`absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full ${accentClasses.activeBar}`} />
            )}

            <div className="flex items-center space-x-2.5 truncate pl-1">
              <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                isActive ? accentClasses.activeIcon : `text-slate-500 ${accentClasses.hoverIcon}`
              }`} />
              <div className="truncate flex flex-col items-start text-left">
                <span className="truncate leading-tight">{label}</span>
                {subtext && (
                  <span className="text-[10px] font-mono text-slate-500 group-hover:text-slate-400 truncate leading-tight">
                    {subtext}
                  </span>
                )}
              </div>
            </div>

            {badge && <div className="shrink-0 ml-1.5">{badge}</div>}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <aside 
      className="stadium-dark-sidebar w-full h-full flex flex-col justify-between shrink-0 overflow-y-auto select-none custom-scrollbar text-slate-200 relative bg-[#070a10]"
      style={{ borderRight: '1px solid rgba(30, 41, 59, 0.7)' }}
    >
      {/* Ambient Top Glow Effect */}
      <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-amber-500/[0.04] via-emerald-500/[0.02] to-transparent pointer-events-none" />

      <div className="p-3 space-y-3.5 relative z-10">

        {/* 1. Mobile Header with Close Button */}
        {onCloseMobile && (
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/80 lg:hidden">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span className="text-xs font-mono font-bold tracking-wider text-slate-300 uppercase">
                Stadium Navigation
              </span>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 border border-slate-800 transition cursor-pointer"
              aria-label="Close Sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 2. User Profile Card (Sleek Glassmorphic Hub) */}
        {user ? (
          <div className="relative group p-3 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-slate-800/80 shadow-lg shadow-black/40 backdrop-blur-xl transition hover:border-slate-700/80">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center space-x-2.5 truncate">
                <div className={`relative w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center font-black text-sm shadow-md ring-1 ring-white/10 shrink-0 ${
                  user.avatarUrl
                    ? 'bg-slate-900'
                    : hasAdmin 
                    ? 'bg-gradient-to-tr from-amber-400 to-yellow-500 text-slate-950' 
                    : isTeamManager
                    ? 'bg-gradient-to-tr from-amber-500 to-orange-500 text-slate-950'
                    : isAuctioneer
                    ? 'bg-gradient-to-tr from-rose-600 to-pink-500 text-white'
                    : 'bg-gradient-to-tr from-cyan-500 to-emerald-400 text-slate-950'
                }`}>
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{hasAdmin ? '👑' : isTeamManager ? '💼' : isAuctioneer ? '🔨' : '🏏'}</span>
                  )}
                </div>

                <div className="truncate flex flex-col">
                  <span className="text-xs font-bold text-white truncate group-hover:text-amber-300 transition-colors">
                    {user.fullName || user.username}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 truncate">
                    {user.teamName ? user.teamName : formatRoleType(user.roleType)}
                  </span>
                </div>
              </div>

              {/* Identity Pill Badge */}
              <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0 border ${
                isViewer 
                  ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                  : isTeamManager 
                  ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                  : isAuctioneer
                  ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                  : 'bg-purple-500/10 text-purple-300 border-purple-500/30'
              }`}>
                {isViewer ? 'PLAYER' : isTeamManager ? 'FRANCHISE' : isAuctioneer ? 'AUCTION' : 'ADMIN'}
              </span>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-slate-800/80 shadow-md backdrop-blur-xl flex items-center justify-between">
            <div className="flex items-center space-x-2.5 truncate">
              <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700/80 flex items-center justify-center text-slate-400">
                <UserIcon className="w-4 h-4" />
              </div>
              <div className="truncate">
                <div className="text-xs font-bold text-slate-200">Public Spectator</div>
                <div className="text-[10px] text-slate-500 font-mono">Live Arena Mode</div>
              </div>
            </div>
            <Link 
              to="/login"
              onClick={onCloseMobile}
              className="px-3 py-1.5 text-[10px] font-bold rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500 transition shadow-sm font-mono flex items-center space-x-1"
            >
              <LogIn className="w-3 h-3" />
              <span>Login</span>
            </Link>
          </div>
        )}

        {/* 3. Aesthetic Dual-Ecosystem Switcher Tabs */}
        <div className="p-1 bg-slate-950/80 border border-slate-800/80 rounded-2xl flex items-center shadow-inner">
          <button
            type="button"
            onClick={() => setEcosystemTab('all')}
            className={`flex-1 py-1.5 px-2 rounded-xl text-[10px] font-mono font-bold tracking-tight transition cursor-pointer flex items-center justify-center space-x-1 ${
              ecosystemTab === 'all'
                ? 'bg-slate-800 text-white shadow-xs border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-3 h-3 text-amber-400" />
            <span>ALL</span>
          </button>
          <button
            type="button"
            onClick={() => setEcosystemTab('auction')}
            className={`flex-1 py-1.5 px-2 rounded-xl text-[10px] font-mono font-bold tracking-tight transition cursor-pointer flex items-center justify-center space-x-1 ${
              ecosystemTab === 'auction'
                ? 'bg-amber-500/20 text-amber-300 shadow-xs border border-amber-500/40'
                : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            <Gavel className="w-3 h-3 text-amber-400" />
            <span>AUCTION</span>
          </button>
          <button
            type="button"
            onClick={() => setEcosystemTab('heroes')}
            className={`flex-1 py-1.5 px-2 rounded-xl text-[10px] font-mono font-bold tracking-tight transition cursor-pointer flex items-center justify-center space-x-1 ${
              ecosystemTab === 'heroes'
                ? 'bg-emerald-500/20 text-emerald-300 shadow-xs border border-emerald-500/40'
                : 'text-slate-400 hover:text-emerald-300'
            }`}
          >
            <Flame className="w-3 h-3 text-emerald-400" />
            <span>HEROES</span>
          </button>
        </div>

        {/* 4. Live Auction Radar Beacon Card (when live auction is ongoing) */}
        {isLive && (
          <Link
            to={`/auction/${activeAuctionId}`}
            onClick={onCloseMobile}
            className="group block p-3 rounded-2xl bg-gradient-to-r from-red-950/40 via-slate-900 to-amber-950/30 border border-red-500/50 shadow-lg shadow-red-500/10 hover:border-red-400 transition cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                </span>
                <span className="text-[11px] font-black text-white font-mono uppercase tracking-wider">
                  AUCTION IN PROGRESS
                </span>
              </div>
              <span className="text-[9px] font-mono bg-red-500 text-white font-black px-1.5 py-0.2 rounded">
                LIVE
              </span>
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-red-500/20 text-xs">
              <span className="text-[11px] font-bold text-red-300 group-hover:text-white transition">
                Enter Floor Arena
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-red-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </Link>
        )}

        {/* 5. Role-Specific VIP Launchpad (Franchise War-Room / Player Locker / Scorer) */}
        {isTeamManager && !hasAdmin && (
          <div className="p-2 rounded-2xl bg-gradient-to-b from-amber-500/10 to-slate-950/80 border border-amber-500/30 space-y-1">
            <div className="px-2 py-1 flex items-center justify-between">
              <span className="text-[10px] font-mono font-black uppercase text-amber-300 tracking-wider flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>FRANCHISE WAR-ROOM</span>
              </span>
              <span className="text-[9px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 rounded">
                FRANCHISE
              </span>
            </div>
            {renderNavItem('/register-franchise', 'Franchise Roster & Purse', Trophy, { accentColor: 'amber' })}
            {renderNavItem(`/auction/${activeAuctionId}`, 'Live Bidding Paddle', Gavel, { 
              accentColor: 'amber',
              badge: isLive ? (
                <span className="text-[9px] font-mono font-bold text-red-400 bg-red-500/20 px-1 rounded animate-pulse">
                  BID NOW
                </span>
              ) : undefined 
            })}
          </div>
        )}

        {isViewer && !hasAdmin && (
          <div className="p-2 rounded-2xl bg-gradient-to-b from-cyan-500/10 to-slate-950/80 border border-cyan-500/30 space-y-1">
            <div className="px-2 py-1 flex items-center justify-between">
              <span className="text-[10px] font-mono font-black uppercase text-cyan-300 tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>PLAYER LOCKER ROOM</span>
              </span>
              <span className="text-[9px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 px-1.5 rounded">
                PLAYER
              </span>
            </div>
            {renderNavItem('/player/my-hub', 'My Career & HeroScore', Sparkles, { accentColor: 'sky' })}
            {renderNavItem('/league-register', 'Auction Registration', Medal, { accentColor: 'sky' })}
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODULE 1: CRICKET AUCTION (Visible in 'all' and 'auction' tabs)            */}
        {/* ========================================================================= */}
        {(ecosystemTab === 'all' || ecosystemTab === 'auction') && (
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setIsAuctionOpen(!isAuctionOpen)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 text-slate-400 hover:text-white transition group cursor-pointer"
            >
              <div className="flex items-center space-x-2">
                <Gavel className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-300 group-hover:text-amber-300 transition-colors">
                  Auction Arena
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="text-[9px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30 px-1.5 rounded font-bold">
                  AUCTION
                </span>
                {isAuctionOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
              </div>
            </button>

            {isAuctionOpen && (
              <div className="space-y-0.5 pt-0.5">
                {renderNavItem('/', 'Command Dashboard', LayoutDashboard, { end: true, accentColor: 'amber' })}
                {renderNavItem(
                  `/auction/${activeAuctionId}`,
                  isLive ? 'Live Auction Floor' : 'Auction Floor',
                  Gavel,
                  {
                    accentColor: 'amber',
                    badge: isLive ? (
                      <span className="flex items-center space-x-1 px-1.5 py-0.2 rounded-full bg-red-500/20 border border-red-500/40">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                        <span className="text-[9px] font-mono font-black text-red-400">LIVE</span>
                      </span>
                    ) : undefined
                  }
                )}
                {renderNavItem('/admin/seasons', 'Seasons & Tournaments', Calendar, { accentColor: 'sky' })}
                {renderNavItem('/admin/auctions', 'Auctions & Lots Queue', Layers, { accentColor: 'purple' })}
                {renderNavItem('/gallery/players', 'Auction Player Pool', UserCheck, { accentColor: 'emerald' })}
                {renderNavItem('/gallery/teams', 'Franchise Roster Gallery', Users, { accentColor: 'amber' })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODULE 2: CRICHEROES (Visible in 'all' and 'heroes' tabs)                 */}
        {/* ========================================================================= */}
        {(ecosystemTab === 'all' || ecosystemTab === 'heroes') && (
          <div className="space-y-1 pt-1 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => setIsHeroesOpen(!isHeroesOpen)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 text-slate-400 hover:text-white transition group cursor-pointer"
            >
              <div className="flex items-center space-x-2">
                <Flame className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-300 group-hover:text-emerald-300 transition-colors">
                  CricHeroes Arena
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="text-[9px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-1.5 rounded font-bold">
                  HEROES
                </span>
                {isHeroesOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
              </div>
            </button>

            {isHeroesOpen && (
              <div className="space-y-0.5 pt-0.5">
                {/* Live Match Scorer Tool */}
                {canAccessScorerMenu && renderNavItem(
                  '/heroes/admin/scorer',
                  'Live Match Scorer Desk',
                  Radio,
                  {
                    accentColor: 'rose',
                    badge: (
                      <span className="px-1.5 py-0.2 text-[8px] bg-red-500/20 text-red-300 rounded font-mono border border-red-500/30">
                        {createdMatches.length > 0 ? `${createdMatches.length} SCORING` : 'DESK'}
                      </span>
                    )
                  }
                )}
                {renderNavItem('/heroes/admin/matches', 'Schedule & Create Match', Swords, { 
                  accentColor: 'emerald',
                  badge: <span className="text-[8px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1 rounded font-mono">CREATE</span>
                })}
                {renderNavItem('/heroes/matches', 'Live Matches & Scorecards', Swords, { accentColor: 'emerald' })}
                {renderNavItem('/heroes/tournaments', 'Tournament Brackets', Trophy, { accentColor: 'amber' })}
                {renderNavItem('/heroes/players', 'Player Leaderboard & MVP', Award, { accentColor: 'emerald' })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODULE 3: SYSTEM GOVERNANCE & ADMIN (Only for SuperAdmin / Admin)        */}
        {/* ========================================================================= */}
        {hasAdmin && (
          <div className="space-y-1 pt-1 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => setIsAdminOpen(!isAdminOpen)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 text-slate-400 hover:text-white transition group cursor-pointer"
            >
              <div className="flex items-center space-x-2">
                <Crown className="w-3.5 h-3.5 text-purple-400" />
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-300 group-hover:text-purple-300 transition-colors">
                  League Governance
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="text-[9px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30 px-1.5 rounded font-bold">
                  ADMIN
                </span>
                {isAdminOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
              </div>
            </button>

            {isAdminOpen && (
              <div className="space-y-0.5 pt-0.5">
                {renderNavItem('/admin/roles-permissions', 'Roles & Permissions', Shield, { 
                  accentColor: 'purple',
                  badge: <span className="text-[8px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1 rounded font-mono font-bold">RBAC</span>
                })}
                {renderNavItem('/admin/registrations', 'Player Pool Approvals', ShieldCheck, { accentColor: 'emerald' })}
                {renderNavItem('/admin/teams', 'Franchise Management', Users, { accentColor: 'amber' })}
                {renderNavItem('/admin/rules', 'Auction Rule Configuration', Sliders, { accentColor: 'sky' })}
                {renderNavItem('/heroes/admin/dashboard', 'Heroes Engine Analytics', Activity, { accentColor: 'purple' })}
              </div>
            )}
          </div>
        )}

      </div>

      {/* System Footer Status Bar */}
      <div 
        className="p-3 text-[11px] text-slate-400 bg-slate-950/90 border-t border-slate-800/80 backdrop-blur-xl relative z-10"
      >
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="font-mono text-[10px] text-slate-300 font-bold tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
              <span>CRICKET ECOSYSTEM</span>
            </span>
            <span className="text-[9px] text-slate-500 font-mono mt-0.5">
              {isViewer ? 'Player Hub Mode' : isTeamManager ? 'Franchise Portal' : isAuctioneer ? 'Auction Desk' : hasAdmin ? 'SuperAdmin Console' : 'Spectator Stream'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-mono text-slate-500 border border-slate-800 px-1.5 py-0.5 rounded bg-slate-900/60 font-semibold">
              v2.5
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
