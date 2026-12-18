import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { UnauthorizedPage } from '../pages/common/UnauthorizedPage';
import { UserRoleType } from '../types';

// ==========================================
// CRICKET AUCTION PAGES (LAZY-LOADED)
// ==========================================
const OverviewDashboard = lazy(() => import('../pages/dashboard/OverviewDashboard').then(m => ({ default: m.OverviewDashboard })));
const LiveAuctionRoom = lazy(() => import('../pages/auction/LiveAuctionRoom').then(m => ({ default: m.LiveAuctionRoom })));
const SeasonManagement = lazy(() => import('../pages/admin/SeasonManagement').then(m => ({ default: m.SeasonManagement })));
const AuctionManagement = lazy(() => import('../pages/admin/AuctionManagement').then(m => ({ default: m.AuctionManagement })));
const PlayerManagement = lazy(() => import('../pages/admin/PlayerManagement').then(m => ({ default: m.PlayerManagement })));
const PlayerRegistrationApproval = lazy(() => import('../pages/admin/PlayerRegistrationApproval').then(m => ({ default: m.PlayerRegistrationApproval })));
const AuctionRulesConfig = lazy(() => import('../pages/admin/AuctionRulesConfig').then(m => ({ default: m.AuctionRulesConfig })));
const RolePermissionManagement = lazy(() => import('../pages/admin/RolePermissionManagement').then(m => ({ default: m.RolePermissionManagement })));
const TeamsGallery = lazy(() => import('../pages/viewer/TeamsGallery').then(m => ({ default: m.TeamsGallery })));
const PlayersGallery = lazy(() => import('../pages/viewer/PlayersGallery').then(m => ({ default: m.PlayersGallery })));
const RegisterFranchisePage = lazy(() => import('../pages/public/RegisterFranchisePage').then(m => ({ default: m.RegisterFranchisePage })));
const LeaguePlayerRegistrationPage = lazy(() => import('../pages/public/LeaguePlayerRegistrationPage').then(m => ({ default: m.LeaguePlayerRegistrationPage })));
const PlayerProfileHub = lazy(() => import('../pages/viewer/PlayerProfileHub').then(m => ({ default: m.PlayerProfileHub })));
const Login = lazy(() => import('../pages/auth/Login').then(m => ({ default: m.Login })));
const PrivacyPolicyPage = lazy(() => import('../pages/public/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })));

// ==========================================
// CRICHEROES PAGES (LAZY-LOADED)
// ==========================================
const MatchesPage = lazy(() => import('../pages/heroes/MatchesPage'));
const MatchDetailPage = lazy(() => import('../pages/heroes/MatchDetailPage'));
const TournamentsPage = lazy(() => import('../pages/heroes/TournamentsPage'));
const TournamentDetailPage = lazy(() => import('../pages/heroes/TournamentDetailPage'));
const TeamsPage = lazy(() => import('../pages/heroes/TeamsPage'));
const TeamDetailPage = lazy(() => import('../pages/heroes/TeamDetailPage'));
const PlayersPage = lazy(() => import('../pages/heroes/PlayersPage'));
const PlayerDetailPage = lazy(() => import('../pages/heroes/PlayerDetailPage'));
const HeroesPage = lazy(() => import('../pages/heroes/HeroesPage'));
const RankingsPage = lazy(() => import('../pages/heroes/RankingsPage'));
const RecordsPage = lazy(() => import('../pages/heroes/RecordsPage'));
const NewsPage = lazy(() => import('../pages/heroes/NewsPage'));
const NewsDetailPage = lazy(() => import('../pages/heroes/NewsDetailPage'));
const FavoritesPage = lazy(() => import('../pages/heroes/FavoritesPage'));

// ==========================================
// CRICHEROES ADMIN PAGES (LAZY-LOADED)
// ==========================================
const AdminLiveScorer = lazy(() => import('../pages/heroes/admin/AdminLiveScorer'));
const AdminDashboard = lazy(() => import('../pages/heroes/admin/AdminDashboard'));
const AdminMatches = lazy(() => import('../pages/heroes/admin/AdminMatches'));
const AdminTournaments = lazy(() => import('../pages/heroes/admin/AdminTournaments'));
const AdminTeams = lazy(() => import('../pages/heroes/admin/AdminTeams'));
const AdminPlayers = lazy(() => import('../pages/heroes/admin/AdminPlayers'));
const AdminRankings = lazy(() => import('../pages/heroes/admin/AdminRankings'));
const AdminRecords = lazy(() => import('../pages/heroes/admin/AdminRecords'));
const AdminNews = lazy(() => import('../pages/heroes/admin/AdminNews'));
const AdminHeroConfig = lazy(() => import('../pages/heroes/admin/AdminHeroConfig'));
const AdminAchievements = lazy(() => import('../pages/heroes/admin/AdminAchievements'));
const AdminUsers = lazy(() => import('../pages/heroes/admin/AdminUsers'));
const AdminSettings = lazy(() => import('../pages/heroes/admin/AdminSettings'));
const AdminAuditLogs = lazy(() => import('../pages/heroes/admin/AdminAuditLogs'));

import { useAuth } from '../contexts/AuthContext';

const RouteFallback: React.FC = () => (
  <div className="min-h-[50vh] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-crimson border-t-sand animate-spin" />
  </div>
);

export const AppRoutes: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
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
        <Route path="/gallery/teams" element={<TeamsGallery />} />
        <Route path="/teams" element={<TeamsGallery />} />
        <Route path="/gallery/players" element={<PlayersGallery />} />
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
        {/* AUCTION ADMIN CONSOLE: SuperAdmin, Admin & MatchOrganizer */}
        {/* ======================================================== */}
        <Route 
          path="/admin/seasons" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.MatchOrganizer, UserRoleType.TeamManager, UserRoleType.Viewer]}>
              <SeasonManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/auctions" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.MatchOrganizer, UserRoleType.TeamManager, UserRoleType.Viewer]}>
              <AuctionManagement />
            </ProtectedRoute>
          } 
        />
                <Route 
          path="/admin/players" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.MatchOrganizer]}>
              <PlayerManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/registrations" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.MatchOrganizer]}>
              <PlayerRegistrationApproval />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/rules" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.MatchOrganizer]}>
              <AuctionRulesConfig />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/roles-permissions" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <RolePermissionManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/roles" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin]}>
              <RolePermissionManagement />
            </ProtectedRoute>
          } 
        />


        {/* ======================================================== */}
        {/* CRICHEROES MODULE - PUBLIC & SPECTATOR ROUTES           */}
        {/* ======================================================== */}
        <Route path="/heroes/matches" element={<MatchesPage />} />
        <Route path="/matches" element={<MatchesPage />} />
        <Route path="/heroes/matches/:id" element={<MatchDetailPage />} />
        <Route path="/matches/:id" element={<MatchDetailPage />} />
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
        <Route path="/heroes/compare" element={<Navigate to="/heroes/players" replace />} />
        <Route path="/compare" element={<Navigate to="/heroes/players" replace />} />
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
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.Auctioneer, UserRoleType.MatchOrganizer, UserRoleType.TeamManager, UserRoleType.Viewer]}>
              <AdminTournaments />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/heroes/admin/teams" 
          element={
            <ProtectedRoute allowedRoles={[UserRoleType.SuperAdmin, UserRoleType.Admin, UserRoleType.Auctioneer, UserRoleType.MatchOrganizer, UserRoleType.TeamManager, UserRoleType.Viewer]}>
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
    </Suspense>
  );
};

export default AppRoutes;
