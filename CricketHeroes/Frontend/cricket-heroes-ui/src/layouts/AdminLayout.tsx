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
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const AdminLayout: React.FC = () => {
  const { user, logout, isSuperAdmin, isAdmin, isContentManager } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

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
    { title: 'Hero Score Weights', path: '/admin/hero-config', icon: <Sliders className="w-4 h-4 text-emerald-400" />, minRole: 'Admin' },
    { title: 'ICC Rankings', path: '/admin/rankings', icon: <Award className="w-4 h-4" />, minRole: 'ContentManager' },
    { title: 'Player Achievements', path: '/admin/achievements', icon: <Award className="w-4 h-4" />, minRole: 'ContentManager' },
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

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex">
      {/* Admin Sidebar */}
      <aside
        className={`bg-[#0a0f1d] border-r border-slate-800/80 transition-all duration-300 flex flex-col justify-between z-40 fixed lg:relative h-screen ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Sidebar Header */}
        <div>
          <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
            <Link to="/admin/dashboard" className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-800 flex items-center justify-center text-white shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
              {!collapsed && (
                <div className="truncate">
                  <span className="font-black text-sm text-white tracking-tight block truncate">
                    CRICKET <span className="text-emerald-400">HEROES</span>
                  </span>
                  <span className="text-[10px] text-emerald-400/80 font-bold uppercase tracking-wider block">
                    Admin Portal
                  </span>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white hidden lg:block"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Nav List */}
          <div className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-140px)]">
            {menuItems.map((item) => {
              const isActive =
                location.pathname === item.path ||
                (item.path === '/admin/dashboard' && location.pathname === '/admin');
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                  title={collapsed ? item.title : undefined}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!collapsed && <span className="truncate">{item.title}</span>}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-800/80 space-y-2">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/50"
          >
            <ArrowLeft className="w-4 h-4 shrink-0 text-emerald-400" />
            {!collapsed && <span>Back to Main Site</span>}
          </Link>

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Admin Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-[#0a0f1d]/90 backdrop-blur-md border-b border-slate-800/80 px-6 py-3.5 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-white">Management Console</h1>
            <p className="text-xs text-slate-400">Manage players, matches, hero scoring, rankings and records dynamically</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 hidden sm:inline">Logged in as:</span>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-200">{user?.name}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-bold uppercase">{user?.role}</span>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
