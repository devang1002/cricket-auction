import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';

// Public Pages
import HomePage from './pages/HomePage';
import PlayersPage from './pages/PlayersPage';
import PlayerDetailPage from './pages/PlayerDetailPage';
import ComparePage from './pages/ComparePage';
import TeamsPage from './pages/TeamsPage';
import TeamDetailPage from './pages/TeamDetailPage';
import TournamentsPage from './pages/TournamentsPage';
import TournamentDetailPage from './pages/TournamentDetailPage';
import MatchesPage from './pages/MatchesPage';
import MatchDetailPage from './pages/MatchDetailPage';
import HeroesPage from './pages/HeroesPage';
import RankingsPage from './pages/RankingsPage';
import RecordsPage from './pages/RecordsPage';
import NewsPage from './pages/NewsPage';
import NewsDetailPage from './pages/NewsDetailPage';
import FavoritesPage from './pages/FavoritesPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminPlayers from './pages/admin/AdminPlayers';
import AdminTeams from './pages/admin/AdminTeams';
import AdminTournaments from './pages/admin/AdminTournaments';
import AdminMatches from './pages/admin/AdminMatches';
import AdminLiveScorer from './pages/admin/AdminLiveScorer';
import AdminHeroConfig from './pages/admin/AdminHeroConfig';
import AdminRankings from './pages/admin/AdminRankings';
import AdminAchievements from './pages/admin/AdminAchievements';
import AdminRecords from './pages/admin/AdminRecords';
import AdminNews from './pages/admin/AdminNews';
import AdminUsers from './pages/admin/AdminUsers';
import AdminSettings from './pages/admin/AdminSettings';
import AdminAuditLogs from './pages/admin/AdminAuditLogs';

export default function App() {
  return (
    <Routes>
      {/* Public / Fan Portal Routes */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/players" element={<PlayersPage />} />
        <Route path="/players/:id" element={<PlayerDetailPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/teams" element={<TeamsPage />} />
        <Route path="/teams/:id" element={<TeamDetailPage />} />
        <Route path="/tournaments" element={<TournamentsPage />} />
        <Route path="/tournaments/:id" element={<TournamentDetailPage />} />
        <Route path="/matches" element={<MatchesPage />} />
        <Route path="/matches/:id" element={<MatchDetailPage />} />
        <Route path="/heroes" element={<HeroesPage />} />
        <Route path="/rankings" element={<Navigate to="/heroes" replace />} />
        <Route path="/records" element={<RecordsPage />} />
        <Route path="/news" element={<NewsPage />} />
        <Route path="/news/:slug" element={<NewsDetailPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Admin Operations Console Routes */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="players" element={<AdminPlayers />} />
        <Route path="teams" element={<AdminTeams />} />
        <Route path="tournaments" element={<AdminTournaments />} />
        <Route path="matches" element={<AdminMatches />} />
        <Route path="live-scorer" element={<AdminLiveScorer />} />
        <Route path="hero-config" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="rankings" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="achievements" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="records" element={<AdminRecords />} />
        <Route path="news" element={<AdminNews />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="audit-logs" element={<AdminAuditLogs />} />
      </Route>

      {/* Fallback route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
