import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Shield,
  Trophy,
  Calendar,
  Radio,
  Sliders,
  Award,
  BookOpen,
  Newspaper,
  UserCheck,
  Settings,
  FileText,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ExternalLink,
  ArrowLeft,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSettings, useTheme } from '../contexts/SettingsContext';

export const AdminLayout: React.FC = () => {
  const { user, logout, isSuperAdmin, isAdmin, isContentManager } = useAuth();
  const { appName } = useSettings();
  const { theme, toggleTheme, isDark } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!isContentManager) {
    return (
      <div className="min-h-screen bg-[#070b14] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-4 shadow-2xl">
          <Shield className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-xl font-bold text-white">Restricted Access</h2>
          <p className="text-sm text-slate-400">You need administrator privileges to access the Cricket Heroes Management Console.</p>
          <div className="pt-2">
            <Link
              to="/login"
              className="inline-block px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm"
            >
              Sign In with Admin Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const allMenuItems = [
    { title: 'Dashboard', path: '/admin/dashboard', icon: <LayoutDashboard className="w-4 h-4" />, minRole: 'ContentManager' },
    { title: 'Players Master', path: '/admin/players', icon: <Users className="w-4 h-4" />, minRole: 'Admin' },
    { title: 'Teams Master', path: '/admin/teams', icon: <Shield className="w-4 h-4" />, minRole: 'Admin' },
    { title: 'Tournaments', path: '/admin/tournaments', icon: <Trophy className="w-4 h-4" />, minRole: 'Admin' },
    { title: 'Match Fixtures', path: '/admin/matches', icon: <Calendar className="w-4 h-4" />, minRole: 'Admin' },
    { title: 'Live Ball-by-Ball Scorer', path: '/admin/live-scorer', icon: <Radio className="w-4 h-4 text-red-400" />, minRole: 'ContentManager' },
    { title: 'Cricket Records', path: '/admin/records', icon: <BookOpen className="w-4 h-4" />, minRole: 'ContentManager' },
    { title: 'News Editor', path: '/admin/news', icon: <Newspaper className="w-4 h-4" />, minRole: 'ContentManager' },
    { title: 'User Management', path: '/admin/users', icon: <UserCheck className="w-4 h-4" />, minRole: 'Admin' },
    { title: 'App Settings', path: '/admin/settings', icon: <Settings className="w-4 h-4" />, minRole: 'SuperAdmin' },
    { title: 'Audit Logs', path: '/admin/audit-logs', icon: <FileText className="w-4 h-4" />, minRole: 'SuperAdmin' },
  ];

  const menuItems = allMenuItems.filter((item) => {
    if (item.minRole === 'SuperAdmin') return isSuperAdmin;
    if (item.minRole === 'Admin') return isAdmin;
    return isContentManager;
  });

  const cleanAppName = (appName || 'CRICKET HEROES').replace(/_/g, ' ');
  const nameParts = cleanAppName.trim().split(' ');
  const firstWord = nameParts[0] || 'CRICKET';
  const restWords = nameParts.slice(1).join(' ') || 'HEROES';

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-100 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 flex transition-colors">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-40 lg:hidden animate-fadeIn"
        />
      )}

      {/* Admin Sidebar - Always fixed height & NEVER scrolls with the main content */}
      <aside
        className={`bg-slate-950 dark:bg-[#0a0f1d] text-slate-300 border-r border-slate-800/80 transition-all duration-300 flex flex-col justify-between z-50 fixed inset-y-0 left-0 lg:static lg:h-screen shrink-0 select-none shadow-2xl lg:shadow-none ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        } ${mobileOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Sidebar Header */}
        <div className="shrink-0 p-4 border-b border-slate-800/80 flex items-center justify-between">
          <Link
            to="/admin/dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-800 flex items-center justify-center text-white shrink-0 shadow-md">
              <Trophy className="w-4 h-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-black text-xs sm:text-sm text-white tracking-tight flex items-center gap-1 whitespace-nowrap">
                  <span>{firstWord}</span>
                  <span className="text-emerald-400">{restWords}</span>
                </div>
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">
                  Admin Portal
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white hidden lg:flex items-center justify-center transition-colors cursor-pointer"
            title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Nav List - Internal scroll if needed */}
        <div className="flex-1 p-3 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive =
              location.pathname === item.path ||
              (item.path === '/admin/dashboard' && location.pathname === '/admin');
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
                title={collapsed ? item.title : undefined}
              >
                <span className="shrink-0">{item.icon}</span>
                {!collapsed && <span className="truncate">{item.title}</span>}
              </Link>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        <div className="shrink-0 p-3 border-t border-slate-800/80 space-y-2 bg-slate-950/40">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0 text-emerald-400" />
            {!collapsed && <span>Back to Main Site</span>}
          </Link>

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Admin Content Area - Full height & independently scrollable */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        {/* Top Header */}
        <header className="sticky top-0 z-30 shrink-0 bg-white/95 dark:bg-[#0a0f1d]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 px-4 sm:px-6 py-3.5 flex items-center justify-between transition-colors shadow-xs">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 lg:hidden cursor-pointer"
              title="Toggle Menu"
            >
              <LayoutDashboard className="w-4 h-4" />
            </button>

            <div>
              <h1 className="text-base font-black text-slate-900 dark:text-white">Management Console</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">Manage players, matches, live scoring, tournaments and records dynamically</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-amber-400 hover:scale-105 transition-all shadow-xs cursor-pointer"
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            <span className="text-xs text-slate-500 dark:text-slate-400 hidden md:inline font-medium">Logged in as:</span>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[100px] sm:max-w-none">{user?.name}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold uppercase hidden sm:inline">{user?.role}</span>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="p-4 sm:p-6 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
