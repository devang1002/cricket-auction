import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home, User as UserIcon, LogOut, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { formatRoleType } from '../../utils/formatters';
import { UserRoleType } from '../../types';

interface UnauthorizedPageProps {
  requiredRoles?: UserRoleType[];
  customMessage?: string;
}

export const UnauthorizedPage: React.FC<UnauthorizedPageProps> = ({ 
  requiredRoles,
  customMessage 
}) => {
  const { user, logout, isTeamManager, isViewer } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Try to read state passed from ProtectedRoute
  const stateRequiredRoles = (location.state as any)?.requiredRoles as UserRoleType[] | undefined;
  const effectiveRequiredRoles = requiredRoles || stateRequiredRoles;

  const roleText = (roleType: UserRoleType) => {
    switch (roleType) {
      case UserRoleType.SuperAdmin: return 'Super Admin';
      case UserRoleType.Admin: return 'League Admin';
      case UserRoleType.Auctioneer: return 'Official Auctioneer';
      case UserRoleType.TeamManager: return 'Franchise Manager';
      case UserRoleType.Viewer: return 'Player / Viewer';
      default: return 'Authorized User';
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full glass-panel border border-red-500/30 bg-slate-950/90 rounded-3xl p-8 text-center shadow-2xl shadow-red-500/10 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-20 bg-red-500/15 blur-2xl pointer-events-none rounded-full" />

        {/* Warning Icon with Pulsing Halo */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-tr from-red-600 via-rose-500 to-amber-500 p-0.5 shadow-xl shadow-red-500/30 mb-6 flex items-center justify-center">
          <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
            <ShieldAlert className="w-8 h-8 text-red-400 animate-pulse" />
          </div>
        </div>

        {/* Badges */}
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-bold tracking-wider uppercase font-mono mb-4">
          <span>Role Access Denied</span>
        </div>

        {/* Heading */}
        <h1 className="text-2xl font-black text-white font-display tracking-tight mb-2">
          Restricted Permission Area
        </h1>

        <p className="text-xs text-slate-400 leading-relaxed mb-6">
          {customMessage || "Your current account role does not possess the required credentials or authorization level to view or perform operations on this page."}
        </p>

        {/* Role Inspection Card */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-left text-xs space-y-2.5 mb-6">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
            <span className="text-slate-400">Signed In As:</span>
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-amber-400" />
              {user ? user.fullName || user.username : 'Guest'}
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
            <span className="text-slate-400">Your Current Role:</span>
            <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
              {user ? formatRoleType(user.roleType) : 'Unauthenticated'}
            </span>
          </div>

          {effectiveRequiredRoles && effectiveRequiredRoles.length > 0 && (
            <div className="pt-0.5">
              <span className="text-slate-400 block mb-1">Required Authorized Role(s):</span>
              <div className="flex flex-wrap gap-1.5">
                {effectiveRequiredRoles.map((r) => (
                  <span
                    key={r}
                    className="px-2 py-0.5 rounded-md font-mono text-[10px] font-semibold bg-red-500/15 text-red-300 border border-red-500/30"
                  >
                    {roleText(r)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          {isViewer && (
            <Link
              to="/player/my-hub"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              <span>🏏 Go to My Player Hub</span>
            </Link>
          )}

          {isTeamManager && (
            <Link
              to="/register-franchise"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition cursor-pointer"
            >
              <span>💼 Go to Franchise Console</span>
            </Link>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => navigate(-1)}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Go Back</span>
            </button>

            <Link
              to="/"
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <Home className="w-3.5 h-3.5 text-amber-400" />
              <span>Overview</span>
            </Link>
          </div>

          <div className="pt-3 border-t border-slate-800/80">
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="text-xs text-slate-400 hover:text-rose-400 transition flex items-center justify-center gap-1.5 mx-auto"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out & Switch Account</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
