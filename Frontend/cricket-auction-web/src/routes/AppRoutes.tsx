import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { UnauthorizedPage } from '../pages/common/UnauthorizedPage';
import { UserRoleType } from '../types';

// ==========================================
// CRICKET AUCTION PAGES
// ==========================================
import { OverviewDashboard } from '../pages/dashboard/OverviewDashboard';
import { LiveAuctionRoom } from '../pages/auction/LiveAuctionRoom';
import { SeasonManagement } from '../pages/admin/SeasonManagement';
import { AuctionManagement } from '../pages/admin/AuctionManagement';
import { TeamManagement } from '../pages/admin/TeamManagement';
import { PlayerManagement } from '../pages/admin/PlayerManagement';
import { PlayerRegistrationApproval } from '../pages/admin/PlayerRegistrationApproval';
import { AuctionRulesConfig } from '../pages/admin/AuctionRulesConfig';
import { RetentionReleaseManager } from '../pages/admin/RetentionReleaseManager';
import { AuditLogsViewer } from '../pages/admin/AuditLogsViewer';
import { TeamDashboard } from '../pages/team/TeamDashboard';
import { SquadManagement } from '../pages/team/SquadManagement';
import { LeaderboardPage } from '../pages/viewer/LeaderboardPage';
import { TeamsGallery } from '../pages/viewer/TeamsGallery';
import { PlayersGallery } from '../pages/viewer/PlayersGallery';
import { ReportsAndAnalyticsPage } from '../pages/reports/ReportsAndAnalyticsPage';
import { RegisterFranchisePage } from '../pages/public/RegisterFranchisePage';
import { LeaguePlayerRegistrationPage } from '../pages/public/LeaguePlayerRegistrationPage';
import { PlayerProfileHub } from '../pages/viewer/PlayerProfileHub';
import { Login } from '../pages/auth/Login';

// ==========================================
// CRICHEROES PAGES
// ==========================================
import MatchesPage from '../pages/heroes/MatchesPage';
import MatchDetailPage from '../pages/heroes/MatchDetailPage';
import TournamentsPage from '../pages/heroes/TournamentsPage';
import TournamentDetailPage from '../pages/heroes/TournamentDetailPage';
import TeamsPage from '../pages/heroes/TeamsPage';
import TeamDetailPage from '../pages/heroes/TeamDetailPage';
import PlayersPage from '../pages/heroes/PlayersPage';
import PlayerDetailPage from '../pages/heroes/PlayerDetailPage';
import HeroesPage from '../pages/heroes/HeroesPage';
import RankingsPage from '../pages/heroes/RankingsPage';
import RecordsPage from '../pages/heroes/RecordsPage';
import NewsPage from '../pages/heroes/NewsPage';
import NewsDetailPage from '../pages/heroes/NewsDetailPage';
import ComparePage from '../pages/heroes/ComparePage';
import FavoritesPage from '../pages/heroes/FavoritesPage';

// ==========================================
// CRICHEROES ADMIN PAGES
// ==========================================
import AdminLiveScorer from '../pages/heroes/admin/AdminLiveScorer';
import AdminDashboard from '../pages/heroes/admin/AdminDashboard';
import AdminMatches from '../pages/heroes/admin/AdminMatches';
import AdminTournaments from '../pages/heroes/admin/AdminTournaments';
import AdminTeams from '../pages/heroes/admin/AdminTeams';
import AdminPlayers from '../pages/heroes/admin/AdminPlayers';
import AdminRankings from '../pages/heroes/admin/AdminRankings';
import AdminRecords from '../pages/heroes/admin/AdminRecords';
import AdminNews from '../pages/heroes/admin/AdminNews';
import AdminHeroConfig from '../pages/heroes/admin/AdminHeroConfig';
import AdminAchievements from '../pages/heroes/admin/AdminAchievements';
import AdminUsers from '../pages/heroes/admin/AdminUsers';
import AdminSettings from '../pages/heroes/admin/AdminSettings';
import AdminAuditLogs from '../pages/heroes/admin/AdminAuditLogs';

import { useAuth } from '../contexts/AuthContext';

export const AppRoutes: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Main Unified Layout */}
      <Route element={<MainLayout />}>
        {/* ======================================================== */}
        {/* CRICKET AUCTION MODULE - GENERAL & SHARED ROUTES        */}
        {/* ======================================================== */}
        <Route 
          path="/" 
          element={
            isAuthenticated ? (
              <OverviewDashboard />
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />
        <Route path="/dashboard" element={<OverviewDashboard />} />
        <Route path="/auction/:id" element={<LiveAuctionRoom />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/gallery/teams" element={<TeamsGallery />} />
        <Route path="/teams" element={<TeamsGallery />} />
        <Route path="/gallery/players" element={<PlayersGallery />} />
        <Route path="/analytics" element={<ReportsAndAnalyticsPage />} />
        <Route path="/register-franchise" element={<RegisterFranchisePage />} />
        <Route path="/franchise-register" element={<RegisterFranchisePage />} />
        
        {/* Player Portal (Open to authenticated players & all users) */}
        <Route path="/league-register" element={<LeaguePlayerRegistrationPage />} />
        <Route path="/player-nominate" element={<LeaguePlayerRegistrationPage />} />
        <Route path="/register-player" element={<LeaguePlayerRegistrationPage />} />
        <Route path="/tournaments/register" element={<LeaguePlayerRegistrationPage />} />
        <Route path="/player/my-hub" element={<PlayerProfileHub />} />
        <Route path="/player/profile" element={<PlayerProfileHub />} />

        {/* ======================================================== */}
        {/* FRANCHISE CONSOLE: PROTECTED (TeamManager, Admin, SuperAdmin) */}
        {/* ======================================================== */}
        <Route 
          path="/team/dashboard" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.TeamManager]}>
              <TeamDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/team/squad" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.TeamManager]}>
              <SquadManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/team/transactions" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.TeamManager]}>
              <Navigate to="/team/dashboard" replace />
            </ProtectedRoute>
          } 
        />

        {/* Auctioneer History */}
        <Route 
          path="/auctioneer/history" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.Auctioneer]}>
              <ReportsAndAnalyticsPage />
            </ProtectedRoute>
          } 
        />

        {/* ======================================================== */}
        {/* AUCTION ADMIN CONSOLE: STRICTLY SuperAdmin & Admin       */}
        {/* ======================================================== */}
        <Route 
          path="/admin/seasons" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <SeasonManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/auctions" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AuctionManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/teams" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <TeamManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/players" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <PlayerManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/registrations" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <PlayerRegistrationApproval />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/rules" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AuctionRulesConfig />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/retentions" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <RetentionReleaseManager />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/audit-logs" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin]}>
              <AuditLogsViewer />
            </ProtectedRoute>
          } 
        />

        {/* ======================================================== */}
        {/* CRICHEROES MODULE - PUBLIC & SPECTATOR ROUTES           */}
        {/* ======================================================== */}
        <Route path="/heroes/matches" element={<MatchesPage />} />
        <Route path="/heroes/matches/:id" element={<MatchDetailPage />} />
        <Route path="/heroes/tournaments" element={<TournamentsPage />} />
        <Route path="/heroes/tournaments/:id" element={<TournamentDetailPage />} />
        <Route path="/heroes/teams" element={<TeamsPage />} />
        <Route path="/heroes/teams/:id" element={<TeamDetailPage />} />
        <Route path="/heroes/players" element={<PlayersPage />} />
        <Route path="/heroes/players/:id" element={<PlayerDetailPage />} />
        <Route path="/heroes/heroes" element={<HeroesPage />} />
        <Route path="/heroes/rankings" element={<RankingsPage />} />
        <Route path="/heroes/records" element={<RecordsPage />} />
        <Route path="/heroes/news" element={<NewsPage />} />
        <Route path="/heroes/news/:id" element={<NewsDetailPage />} />
        <Route path="/heroes/compare" element={<ComparePage />} />
        <Route path="/heroes/favorites" element={<FavoritesPage />} />

        {/* ======================================================== */}
        {/* CRICHEROES LIVE SCORER (Available to ALL ROLES)         */}
        {/* ======================================================== */}
        <Route 
          path="/heroes/admin/scorer" 
          element={
            <ProtectedRoute>
              <AdminLiveScorer />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/scorer" 
          element={
            <ProtectedRoute>
              <AdminLiveScorer />
            </ProtectedRoute>
          } 
        />

        {/* ======================================================== */}
        {/* CRICHEROES MATCH ORGANIZER / CREATE MATCH (ALL ROLES)    */}
        {/* ======================================================== */}
        <Route 
          path="/heroes/admin/matches" 
          element={
            <ProtectedRoute>
              <AdminMatches />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/tournaments" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.Auctioneer, UserRoleType.MatchOrganizer, UserRoleType.TeamManager]}>
              <AdminTournaments />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/teams" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.Auctioneer, UserRoleType.MatchOrganizer, UserRoleType.TeamManager]}>
              <AdminTeams />
            </ProtectedRoute>
          } 
        />

        {/* ======================================================== */}
        {/* CRICHEROES ADMIN CONSOLE: STRICTLY SuperAdmin & Admin    */}
        {/* ======================================================== */}
        <Route 
          path="/heroes/admin/dashboard" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AdminDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/players" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AdminPlayers />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/rankings" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AdminRankings />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/records" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AdminRecords />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/news" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AdminNews />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/hero-config" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AdminHeroConfig />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/achievements" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AdminAchievements />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/users" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AdminUsers />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/settings" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <AdminSettings />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/audit-logs" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin]}>
              <AdminAuditLogs />
            </ProtectedRoute>
          } 
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
