import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Gavel, 
  Users, 
  UserCheck, 
  Calendar, 
  Sliders, 
  Shield,
  ShieldAlert, 
  BarChart3, 
  FileText, 
  Settings, 
  Trophy, 
  Coins, 
  UserMinus, 
  CheckCircle2,
  Sparkles,
  Layers
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAuctionStatus } from '../../hooks/useAuctionStatus';

export const Sidebar: React.FC = () => {
  const { isSuperAdmin, isAdmin, isAuctioneer, isTeamManager } = useAuth();
  const { isLive, activeAuctionId } = useAuctionStatus();
  const hasAdmin = isSuperAdmin || isAdmin;

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
      isActive
        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-lg shadow-amber-500/5'
        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
    }`;

  return (
    <aside className="w-64 min-h-[calc(100vh-4rem)] border-r border-slate-800/80 bg-slate-950/95 p-4 flex flex-col justify-between shrink-0">
      <div className="space-y-6">
        
        {/* Main Section */}
        <div>
          <div className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
            Main Hub
          </div>
          <div className="space-y-1">
            <NavLink to="/" className={navItemClass}>
              <LayoutDashboard className="w-4 h-4 text-amber-400" />
              <span>Overview</span>
            </NavLink>
            <NavLink to={`/auction/${activeAuctionId}`} className={navItemClass}>
              <Gavel className={`w-4 h-4 ${isLive ? 'text-red-400' : 'text-amber-400'}`} />
              <div className="flex items-center justify-between flex-1">
                <span>{isLive ? 'Live Auction Floor' : 'Auction Floor'}</span>
                {isLive && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
              </div>
            </NavLink>

            <NavLink to="/gallery/players" className={navItemClass}>
              <UserCheck className="w-4 h-4 text-emerald-400" />
              <span>Player Talent Pool</span>
            </NavLink>
            <NavLink to="/leaderboard" className={navItemClass}>
              <Trophy className="w-4 h-4 text-yellow-400" />
              <span>Leaderboard</span>
            </NavLink>
            <NavLink to="/analytics" className={navItemClass}>
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              <span>Analytics & Reports</span>
            </NavLink>
          </div>
        </div>

        {/* Franchise Console for Team Managers */}
        {isTeamManager && (
          <div>
            <div className="px-3 text-[10px] font-bold text-amber-500/80 uppercase tracking-wider mb-2 font-mono flex items-center justify-between">
              <span>Franchise Console</span>
              <span className="px-1.5 py-0.2 text-[9px] bg-amber-500/20 text-amber-300 rounded">TEAM</span>
            </div>
            <div className="space-y-1">
              <NavLink to="/team/dashboard" className={navItemClass}>
                <Coins className="w-4 h-4 text-amber-400" />
                <span>Purse & Dashboard</span>
              </NavLink>
              <NavLink to="/team/squad" className={navItemClass}>
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Squad & Captaincy</span>
              </NavLink>
              <NavLink to="/team/transactions" className={navItemClass}>
                <FileText className="w-4 h-4 text-blue-400" />
                <span>Purse Ledger</span>
              </NavLink>
              <NavLink to="/register-franchise" className={navItemClass}>
                <Shield className="w-4 h-4 text-blue-400" />
                <span>Franchise Registration</span>
              </NavLink>
            </div>
          </div>
        )}

        {/* Public Portals - Visible for Audience / Players / Viewers */}
        {!hasAdmin && !isTeamManager && (
          <div>
            <div className="px-3 text-[10px] font-bold text-emerald-500/80 uppercase tracking-wider mb-2 font-mono flex items-center justify-between">
              <span>Public Portals</span>
              <span className="px-1.5 py-0.2 text-[9px] bg-emerald-500/20 text-emerald-300 rounded">JOIN</span>
            </div>
            <div className="space-y-1">
              <NavLink to="/player/my-hub" className={navItemClass}>
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>My Team & Profile</span>
              </NavLink>
              <NavLink to="/league-register" className={navItemClass}>
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Player Registration</span>
              </NavLink>
              <NavLink to="/register-franchise" className={navItemClass}>
                <Shield className="w-4 h-4 text-blue-400" />
                <span>Franchise Registration</span>
              </NavLink>
            </div>
          </div>
        )}


        {/* Admin Management Section */}
        {hasAdmin && (
          <div>
            <div className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
              Administration
            </div>
            <div className="space-y-1">
              <NavLink to="/admin/seasons" className={navItemClass}>
                <Calendar className="w-4 h-4 text-blue-400" />
                <span>Seasons & Tournaments</span>
              </NavLink>
              <NavLink to="/admin/auctions" className={navItemClass}>
                <Layers className="w-4 h-4 text-purple-400" />
                <span>Auctions & Queues</span>
              </NavLink>
              <NavLink to="/admin/players" className={navItemClass}>
                <UserCheck className="w-4 h-4 text-cyan-400" />
                <span>Players Pool</span>
              </NavLink>
              <NavLink to="/admin/retentions" className={navItemClass}>
                <UserMinus className="w-4 h-4 text-rose-400" />
                <span>Retentions & Releases</span>
              </NavLink>
              <NavLink to="/admin/rules" className={navItemClass}>
                <Sliders className="w-4 h-4 text-orange-400" />
                <span>Auction Rules Engine</span>
              </NavLink>
              {isSuperAdmin && (
                <NavLink to="/admin/audit-logs" className={navItemClass}>
                  <ShieldAlert className="w-4 h-4 text-red-400" />
                  <span>Audit Logs</span>
                </NavLink>
              )}
            </div>
          </div>
        )}
      </div>

      {/* System Badge */}
      <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
        <span className="font-mono">Crickio Engine v10.0</span>
        <span className="w-2 h-2 rounded-full bg-emerald-500" title="System Online" />
      </div>
    </aside>
  );
};
