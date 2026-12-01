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
  CheckCircle2,
  Pencil
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/CricketHeroesSettingsContext';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import { useToast } from './ToastProvider';
import { authApi } from '../../api/authApi';
import { formatRoleType } from '../../utils/formatters';
import { CricketAuctionLogo } from './CricketAuctionLogo';
import { UserAvatar } from './UserAvatar';
import { Modal } from './Modal';

interface NavbarProps {
  isMobileSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ isMobileSidebarOpen, onToggleSidebar }) => {
  const { user, logout, updateUser, isSuperAdmin, isAdmin, isAuctioneer, isTeamManager, isViewer } = useAuth();
  const { canAccessScorerMenu } = useScorerAccess();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const handleOpenEditProfile = () => {
    setEditFullName(user?.fullName || user?.username || '');
    setShowUserMenu(false);
    setIsEditProfileOpen(true);
  };

  const handleSaveProfileName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editFullName.trim();
    if (!trimmed) {
      toast.error('Please enter a valid profile name.');
      return;
    }
    setIsSavingProfile(true);
    try {
      const updated = await authApi.updateProfile({ fullName: trimmed });
      updateUser({ fullName: updated.fullName });
      toast.success('Profile name updated successfully!');
      setIsEditProfileOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update profile name.');
    } finally {
      setIsSavingProfile(false);
    }
  };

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
    if (hasAdmin) return 'ring-crimson/60 ';
    if (isTeamManager) return 'ring-sand/60 ';
    if (isAuctioneer) return 'ring-crimson/60 ';
    return 'ring-crimson/60 ';
  };

  return (
    <header className="fixed top-0 left-0 right-0 h-16 z-50 bg-[#0a0f1d]/90 border-b border-rose-950/40 w-full shadow-2xl transition-all backdrop-blur-md">
      {/* Top Luminous Ambient Accent Hairline (Option A: Crimson & Champagne Sand) */}
      <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-crimson/60 via-sand/50 to-transparent pointer-events-none" />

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
              {isMobileSidebarOpen ? <X className="w-5 h-5 text-sand" /> : <Menu className="w-5 h-5" />}
            </button>
          )}

          <Link to="/" className="flex items-center space-x-3 group">
            {/* Logo Container */}
            <div className="relative p-1 rounded-2xl bg-slate-900/90 border border-crimson/30 shadow-md group-hover:border-sand/50 transition-all">
              <CricketAuctionLogo size="md" />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base sm:text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-sand bg-clip-text text-transparent font-display">
                  CRICHEROES ARENA
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full bg-crimson/20 text-sand border border-crimson/50">
                  <span className="w-1.5 h-1.5 rounded-full bg-sand animate-pulse" />
                  LIVE ECOSYSTEM
                </span>
              </div>
            </div>
          </Link>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT SECTION: DYNAMIC ACTION PILL & USER CAPSULE                         */}
        {/* ========================================================================= */}
        <div className="flex items-center space-x-2.5 sm:space-x-3.5">
          
          {/* Dynamic Role Action Button */}
          {canAccessScorer ? (
            <Link
              to="/heroes/admin/scorer"
              className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-crimson hover:bg-crimson-hover text-white shadow-md shadow-crimson/20 border border-crimson-hover transition transform hover:-translate-y-0.5 active:translate-y-0"
              title="Official Match Scorer Desk"
            >
              <Radio className="w-3.5 h-3.5 text-sand animate-pulse" />
              <span>Match Scorer Desk</span>
              <span className="text-[9px] bg-black/40 px-1.5 py-0.2 rounded font-mono font-black text-sand">
                SCORER
              </span>
            </Link>
          ) : isTeamManager ? (
            <Link
              to="/register-franchise"
              className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-sand hover:bg-sand-hover text-slate-950 shadow-md border border-[#cbb080] transition transform hover:-translate-y-0.5 active:translate-y-0"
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
              className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-crimson hover:bg-crimson-hover text-white shadow-md border border-crimson-hover transition transform hover:-translate-y-0.5 active:translate-y-0"
              title="Player Hub & Career Profile"
            >
              <Sparkles className="w-3.5 h-3.5 text-sand" />
              <span>Player Locker Hub</span>
              <span className="text-[9px] bg-black/40 text-sand px-1.5 py-0.2 rounded font-mono font-black">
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
                className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 shadow-md backdrop-blur-xl transition cursor-pointer text-slate-100 group hover:border-crimson/50"
              >
                {/* Glowing Avatar */}
                <UserAvatar 
                  user={user} 
                  size="sm" 
                  shape="rounded" 
                  className={`ring-2 ${getRoleRingColor()} transition`} 
                />

                <div className="hidden md:flex flex-col text-left pr-1 max-w-[130px]">
                  <span className="text-xs font-bold text-white leading-tight truncate group-hover:text-sand transition-colors">
                    {user.fullName || user.username}
                  </span>
                  <span className="text-[10px] text-sand font-mono font-semibold truncate leading-tight mt-0.5">
                    {user.teamName ? user.teamName : formatRoleType(user.roleType)}
                  </span>
                </div>

                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${showUserMenu ? 'rotate-180 text-white' : ''}`} />
              </button>

              {/* Aesthetic Frosted Glass Dropdown Menu */}
              {showUserMenu && (
                <div className="absolute right-0 mt-3 w-64 rounded-3xl bg-slate-950/95 border border-slate-800/90 shadow-2xl shadow-black/80 py-2.5 z-50 animate-in fade-in zoom-in-95 duration-150 text-slate-100">
                  {/* User Profile Info Header */}
                  <div className="px-4 py-3 border-b border-slate-800/80 bg-gradient-to-b from-slate-900/60 to-transparent">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-black text-white truncate">{user.fullName || user.username}</p>
                      {hasAdmin && <Crown className="w-3.5 h-3.5 text-sand shrink-0" />}
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono truncate mt-0.5">{user.email}</p>
                    <div className="flex items-center gap-1.5 mt-2">
                      <span className={`px-2 py-0.5 text-[9px] font-mono rounded-full border font-bold uppercase tracking-wider ${
                        hasAdmin
                          ? 'bg-crimson/20 text-sand border-crimson/50'
                          : isTeamManager
                          ? 'bg-sand/15 text-sand border-sand/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}>
                        {formatRoleType(user.roleType)}
                      </span>
                      {user.teamName && (
                        <span className="px-2 py-0.5 text-[9px] font-mono rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-bold truncate">
                          {user.teamName}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {/* Edit Profile Name Action */}
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={handleOpenEditProfile}
                      className="w-full text-left px-4 py-2 text-xs text-slate-200 hover:text-sand hover:bg-slate-900/80 flex items-center space-x-2.5 cursor-pointer transition font-bold"
                    >
                      <Pencil className="w-3.5 h-3.5 text-sand" />
                      <span>Edit Profile Name</span>
                    </button>
                    <Link
                      to="/privacy-policy"
                      onClick={() => setShowUserMenu(false)}
                      className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:text-sand hover:bg-slate-900/80 flex items-center space-x-2.5 cursor-pointer transition font-semibold"
                    >
                      <Shield className="w-3.5 h-3.5 text-slate-400" />
                      <span>Privacy Policy</span>
                    </Link>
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
                      className="w-full text-left px-4 py-2 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 flex items-center space-x-2.5 cursor-pointer transition font-bold"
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
              className="px-4 sm:px-5 py-2 text-xs font-black rounded-xl bg-crimson hover:bg-crimson-hover text-white transition shadow-sm border border-crimson-hover"
            >
              Sign In
            </Link>
          )}

        </div>
      </div>

      {/* Edit Profile Name Modal */}
      <Modal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        title="Edit Profile Name"
      >
        <form onSubmit={handleSaveProfileName} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
              Display / Full Name
            </label>
            <input
              type="text"
              required
              autoFocus
              maxLength={80}
              value={editFullName}
              onChange={(e) => setEditFullName(e.target.value)}
              placeholder="Enter your display name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-crimson focus:ring-1 focus:ring-crimson/40 transition"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditProfileOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingProfile}
              className="px-4 py-2 rounded-xl bg-crimson hover:bg-crimson-hover border border-crimson-hover text-sand text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              {isSavingProfile ? 'Saving...' : 'Save Name'}
            </button>
          </div>
        </form>
      </Modal>
    </header>
  );
};

export default Navbar;
