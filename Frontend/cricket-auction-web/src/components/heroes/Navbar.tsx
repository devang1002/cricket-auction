import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  Trophy,
  Users,
  Shield,
  Zap,
  Flame,
  Award,
  BookOpen,
  Heart,
  Bell,
  User as UserIcon,
  LogOut,
  LayoutDashboard,
  Menu,
  X,
  Radio,
  Sliders,
  Plus,
  ChevronDown,
  Newspaper,
  Crown,
  ShieldCheck,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '@/contexts/CricketHeroesAuthContext';
import { useSettings, useTheme } from '@/contexts/CricketHeroesSettingsContext';
import { cricketApi } from '@/services/cricketHeroesApi';
import { GlobalSearchResult, Notification } from '@/types/cricketHeroes';
import { StartMatchModal } from './StartMatchModal';
import { CreateTournamentModal } from './CreateTournamentModal';
import { CreateTeamModal } from './CreateTeamModal';
import { CreatePlayerModal } from './CreatePlayerModal';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isSuperAdmin, isAdmin, isContentManager, logout } = useAuth();
  const { appName, tagline } = useSettings();
  const { theme, toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GlobalSearchResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showMoreDropdown, setShowMoreDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // CricHeroes Action Modals
  const [showStartMatch, setShowStartMatch] = useState(false);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [showCreateTournament, setShowCreateTournament] = useState(false);
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [showCreatePlayer, setShowCreatePlayer] = useState(false);

  // Debounced Global Search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await cricketApi.search(searchQuery);
        if (res.data.success) {
          setSearchResults(res.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch notifications
  useEffect(() => {
    if (isAuthenticated) {
      cricketApi.getNotifications().then((res) => {
        if (res.data.success) {
          setNotifications(res.data.data);
        }
      }).catch(console.error);
    }
  }, [isAuthenticated]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  interface NavLinkItem {
    name: string;
    path: string;
    badge?: string;
    icon?: React.ReactNode;
  }

  const primaryNavLinks: NavLinkItem[] = [
    { name: 'Home', path: '/' },
    { name: 'Heroes', path: '/heroes', badge: 'Score' },
    { name: 'Players', path: '/players' },
    { name: 'Matches', path: '/matches', icon: <Radio className="w-3.5 h-3.5 text-red-400 animate-pulse" /> },
    { name: 'Teams', path: '/teams' },
    { name: 'Tournaments', path: '/tournaments' },
  ];

  const moreNavLinks: NavLinkItem[] = [
    { name: 'Compare Players', path: '/compare', icon: <Zap className="w-4 h-4 text-amber-400" /> },
    { name: 'Cricket Records', path: '/records', icon: <BookOpen className="w-4 h-4 text-blue-400" /> },
    { name: 'News & Media', path: '/news', icon: <Newspaper className="w-4 h-4 text-purple-400" /> },
  ];

  const handleSelectResult = (path: string) => {
    setShowSearchModal(false);
    setSearchQuery('');
    navigate(path);
  };

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'SuperAdmin':
        return <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30">👑 SUPERADMIN</span>;
      case 'Admin':
        return <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold border border-blue-500/30">🛡️ ADMIN</span>;
      case 'ContentManager':
        return <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">📻 SCORER</span>;
      default:
        return <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 font-bold border border-teal-500/30">🏏 FAN</span>;
    }
  };

  const userInitials = user?.name
    ? user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
    : 'U';

  const cleanAppName = (appName || 'CRICKET HEROES').replace(/_/g, ' ');
  const nameParts = cleanAppName.trim().split(' ');
  const firstWord = nameParts[0] || 'CRICKET';
  const restWords = nameParts.slice(1).join(' ') || 'HEROES';

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-[#0a0f1d]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 shadow-xs transition-colors">
      <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-3 sm:gap-4">
          
          {/* 1. Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 p-0.5 shadow-[0_0_20px_rgba(16,185,129,0.3)] group-hover:scale-105 transition-transform flex items-center justify-center">
              <Trophy className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-black text-base sm:text-lg tracking-tight text-slate-900 dark:text-white">
                {firstWord}{' '}
                <span className="text-emerald-500">
                  {restWords}
                </span>
              </div>
              <p className="text-[8px] uppercase tracking-widest text-slate-500 dark:text-slate-400 hidden sm:block truncate max-w-[200px]">
                {tagline}
              </p>
            </div>
          </Link>

          {/* 2. Desktop Navigation Links */}
          <nav className="hidden xl:flex items-center gap-1">
            {primaryNavLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  {link.icon}
                  {link.name}
                  {link.badge && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-500 text-slate-950 font-black">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* "More" Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMoreDropdown(!showMoreDropdown)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  showMoreDropdown ? 'bg-slate-800 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <span>More</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showMoreDropdown ? 'rotate-180 text-emerald-400' : ''}`} />
              </button>

              {showMoreDropdown && (
                <div className="absolute top-full left-0 mt-2 w-48 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-1.5 z-50 divide-y divide-slate-800/60 animate-fadeIn">
                  {moreNavLinks.map((item) => (
                    <Link
                      key={item.name}
                      to={item.path}
                      onClick={() => setShowMoreDropdown(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/80 rounded-xl transition-all"
                    >
                      {item.icon}
                      {item.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* 3. Action Cluster on Right */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            
            {/* Direct Switcher to Cricket Auction Hub */}
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noreferrer"
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer"
              title="Open Live Auction Room & Bidding Portal"
            >
              <span>🏏 Cricket Auction Hub</span>
              <span className="text-[10px] bg-black/20 px-1 py-0.2 rounded font-mono text-black">5173</span>
            </a>

            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => setShowSearchModal(true)}
              className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-slate-600 text-slate-400 text-xs w-28 sm:w-44 transition-all text-left"
            >
              <Search className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate hidden sm:inline">Search hero, team...</span>
              <span className="truncate sm:hidden">Search...</span>
            </button>

            {/* Notifications */}
            {isAuthenticated && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                  className="relative p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-all cursor-pointer"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-[10px] font-bold text-white flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifDropdown && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-3 z-50">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <span className="text-xs font-bold text-white">Notifications</span>
                      <button
                        type="button"
                        onClick={() => cricketApi.markAllNotificationsAsRead()}
                        className="text-[10px] text-emerald-400 hover:underline"
                      >
                        Mark all as read
                      </button>
                    </div>
                    <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/60 mt-2">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-4">No notifications yet</p>
                      ) : (
                        notifications.slice(0, 5).map((n) => (
                          <div key={n.id} className="py-2 text-xs">
                            <p className="font-semibold text-slate-200">{n.title}</p>
                            <p className="text-slate-400 text-[11px] mt-0.5">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Start Match Button (Scorers & Admins only) */}
            {isContentManager && (
              <button
                type="button"
                onClick={() => setShowStartMatch(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 text-xs font-black shadow-lg shadow-emerald-500/25 hover:brightness-110 active:scale-95 transition cursor-pointer shrink-0"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span className="hidden md:inline">Start Match</span>
                <span className="md:hidden">Match</span>
              </button>
            )}

            {/* Theme Switcher Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-700 dark:text-amber-400 hover:scale-105 transition-all shadow-sm cursor-pointer shrink-0"
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            {/* User Profile / Auth State */}
            {isAuthenticated ? (
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                  className="flex items-center gap-2 p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-slate-800 to-slate-700 border border-slate-600 flex items-center justify-center font-bold text-teal-300 text-xs shrink-0">
                    {userInitials}
                  </div>
                  <div className="hidden lg:flex flex-col text-left max-w-[110px] leading-none">
                    <span className="text-xs font-bold text-slate-200 truncate">{user?.name}</span>
                    <span className="text-[9px] text-teal-400 font-bold uppercase mt-0.5">{user?.role}</span>
                  </div>
                  <ChevronDown className="w-3 h-3 text-slate-400 hidden lg:block" />
                </button>

                {showUserDropdown && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-2 z-50 divide-y divide-slate-800 animate-scaleUp">
                    <div className="px-3 py-2">
                      <p className="text-xs font-bold text-white truncate">{user?.name}</p>
                      <p className="text-[11px] text-slate-400 truncate font-mono">{user?.email}</p>
                      <div className="mt-1.5">{getRoleBadge(user?.role)}</div>
                    </div>

                    <div className="py-1 space-y-0.5">
                      {isContentManager && (
                        <Link
                          to="/admin/live-scorer"
                          onClick={() => setShowUserDropdown(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-emerald-400 hover:bg-slate-800 rounded-xl transition-colors"
                        >
                          <Radio className="w-3.5 h-3.5 text-red-400" />
                          Live Match Scorer
                        </Link>
                      )}
                      
                      {isContentManager && (
                        <Link
                          to="/admin/dashboard"
                          onClick={() => setShowUserDropdown(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-teal-300 hover:bg-slate-800 rounded-xl transition-colors"
                        >
                          <LayoutDashboard className="w-3.5 h-3.5" />
                          Admin Console
                        </Link>
                      )}

                      <Link
                        to="/favorites"
                        onClick={() => setShowUserDropdown(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 rounded-xl transition-colors"
                      >
                        <Heart className="w-3.5 h-3.5 text-red-400" />
                        Favorite Heroes
                      </Link>
                    </div>

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserDropdown(false);
                          logout();
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10 rounded-xl transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <Link
                  to="/login"
                  className="text-xs font-bold text-slate-300 hover:text-white px-2.5 sm:px-3 py-1.5 rounded-xl hover:bg-slate-800 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3 sm:px-3.5 py-1.5 rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all font-black"
                >
                  Join Free
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 xl:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-slate-800 bg-slate-950/95 backdrop-blur-xl px-4 py-4 space-y-2 animate-fadeIn">
          {[...primaryNavLinks, ...moreNavLinks].map((link) => (
            <Link
              key={link.name}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-semibold text-slate-300 hover:bg-slate-800/70 hover:text-emerald-400"
            >
              <div className="flex items-center gap-2">
                {link.icon}
                {link.name}
              </div>
              {link.badge && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-bold">
                  {link.badge}
                </span>
              )}
            </Link>
          ))}
          {isContentManager && (
            <Link
              to="/admin/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20"
            >
              <LayoutDashboard className="w-4 h-4" />
              Admin Management Console
            </Link>
          )}
        </div>
      )}

      {/* Global Search Modal Popup */}
      {showSearchModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-start justify-center pt-16 px-4">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Search Input Bar */}
            <div className="p-4 border-b border-slate-800 flex items-center gap-3">
              <Search className="w-5 h-5 text-emerald-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search players, teams, matches, tournaments, news..."
                className="w-full bg-transparent text-white placeholder:text-slate-500 text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowSearchModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results Container */}
            <div className="max-h-96 overflow-y-auto p-4 space-y-4">
              {isSearching && (
                <div className="text-center py-8 text-xs text-slate-400">Searching cricket database...</div>
              )}

              {searchResults && (
                <>
                  {/* Players */}
                  {searchResults.players.length > 0 && (
                    <div>
                      <h4 className="text-[11px] uppercase tracking-wider font-bold text-emerald-400 mb-2">Heroes & Players</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {searchResults.players.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => handleSelectResult(`/players/${p.id}`)}
                            className="flex items-center gap-3 p-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 cursor-pointer border border-slate-700/50"
                          >
                            <img src={p.profileImage} alt="" className="w-9 h-9 rounded-lg object-cover" />
                            <div className="truncate">
                              <p className="text-xs font-bold text-white truncate">{p.fullName}</p>
                              <p className="text-[10px] text-slate-400">{p.countryName} • {p.playingRole}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Teams */}
                  {searchResults.teams.length > 0 && (
                    <div>
                      <h4 className="text-[11px] uppercase tracking-wider font-bold text-blue-400 mb-2">Teams</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {searchResults.teams.map((t) => (
                          <div
                            key={t.id}
                            onClick={() => handleSelectResult(`/teams/${t.id}`)}
                            className="flex items-center gap-3 p-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 cursor-pointer border border-slate-700/50"
                          >
                            <img src={t.teamLogo} alt="" className="w-8 h-8 rounded-lg object-cover" />
                            <div className="truncate">
                              <p className="text-xs font-bold text-white truncate">{t.teamName}</p>
                              <p className="text-[10px] text-slate-400">{t.teamType}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* News */}
                  {searchResults.news.length > 0 && (
                    <div>
                      <h4 className="text-[11px] uppercase tracking-wider font-bold text-amber-400 mb-2">Cricket News</h4>
                      <div className="space-y-1.5">
                        {searchResults.news.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => handleSelectResult(`/news/${n.slug}`)}
                            className="p-2 rounded-xl bg-slate-800/40 hover:bg-slate-800 cursor-pointer border border-slate-700/40"
                          >
                            <p className="text-xs font-semibold text-slate-200 line-clamp-1">{n.title}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {!isSearching && searchQuery && (!searchResults || (searchResults.players.length === 0 && searchResults.teams.length === 0 && searchResults.news.length === 0)) && (
                <p className="text-center py-8 text-xs text-slate-500">No cricket records matching "{searchQuery}"</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Start Match Modal */}
      <StartMatchModal
        isOpen={showStartMatch}
        onClose={() => setShowStartMatch(false)}
        onMatchStarted={(id) => {
          setShowStartMatch(false);
          if (isContentManager) {
            navigate(`/admin/live-scorer?matchId=${id}`);
          } else {
            navigate(`/matches`);
          }
        }}
      />

      {/* Create Tournament Modal */}
      <CreateTournamentModal
        isOpen={showCreateTournament}
        onClose={() => setShowCreateTournament(false)}
        onCreated={(tourn) => {
          setShowCreateTournament(false);
          navigate(`/tournaments/${tourn.id}`);
        }}
      />

      {/* Create Team Modal */}
      <CreateTeamModal
        isOpen={showCreateTeam}
        onClose={() => setShowCreateTeam(false)}
        onCreated={(t) => {
          setShowCreateTeam(false);
          navigate(`/teams/${t.id}`);
        }}
      />

      {/* Register Player Modal */}
      <CreatePlayerModal
        isOpen={showCreatePlayer}
        onClose={() => setShowCreatePlayer(false)}
        onCreated={(p) => {
          setShowCreatePlayer(false);
          navigate(`/players/${p.id}`);
        }}
      />
    </header>
  );
};
