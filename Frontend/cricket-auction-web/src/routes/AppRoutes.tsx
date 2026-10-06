import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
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
import { PurseTransactions } from '../pages/team/PurseTransactions';
import { LeaderboardPage } from '../pages/viewer/LeaderboardPage';
import { TeamsGallery } from '../pages/viewer/TeamsGallery';
import { PlayersGallery } from '../pages/viewer/PlayersGallery';
import { ReportsAndAnalyticsPage } from '../pages/reports/ReportsAndAnalyticsPage';
import { RegisterFranchisePage } from '../pages/public/RegisterFranchisePage';
import { LeaguePlayerRegistrationPage } from '../pages/public/LeaguePlayerRegistrationPage';
import { PlayerProfileHub } from '../pages/viewer/PlayerProfileHub';
import { Login } from '../pages/auth/Login';
import { useAuth } from '../contexts/AuthContext';

export const AppRoutes: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Main Layout Routes */}
      <Route element={<MainLayout />}>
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
        <Route path="/league-register" element={<LeaguePlayerRegistrationPage />} />
        <Route path="/player-nominate" element={<LeaguePlayerRegistrationPage />} />
        <Route path="/register-player" element={<LeaguePlayerRegistrationPage />} />
        <Route path="/tournaments/register" element={<LeaguePlayerRegistrationPage />} />
        <Route path="/player/my-hub" element={<PlayerProfileHub />} />
        <Route path="/player/profile" element={<PlayerProfileHub />} />

        {/* Team Manager Routes */}
        <Route path="/team/dashboard" element={<TeamDashboard />} />
        <Route path="/team/squad" element={<SquadManagement />} />
        <Route path="/team/transactions" element={<Navigate to="/team/dashboard" replace />} />

        {/* Auctioneer Routes */}
        <Route path="/auctioneer/history" element={<ReportsAndAnalyticsPage />} />

        {/* Admin Routes */}
        <Route path="/admin/seasons" element={<SeasonManagement />} />
        <Route path="/admin/auctions" element={<AuctionManagement />} />
        <Route path="/admin/teams" element={<TeamManagement />} />
        <Route path="/admin/players" element={<PlayerManagement />} />
        <Route path="/admin/registrations" element={<PlayerRegistrationApproval />} />
        <Route path="/admin/rules" element={<AuctionRulesConfig />} />
        <Route path="/admin/retentions" element={<RetentionReleaseManager />} />
        <Route path="/admin/audit-logs" element={<AuditLogsViewer />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
