import { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  RegisterFranchise: { seasonId?: number } | undefined;
  PlayerRegistration: { seasonId?: number; auctionId?: number } | undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  AuctionsTab: undefined;
  TeamsTab: undefined;
  PlayersTab: undefined;
  ReportsTab: undefined;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  LiveAuctionArena: { auctionId: number; title?: string };
  AuctioneerConsole: { auctionId: number; title?: string };
  AuctionSchedule: { seasonId?: number } | undefined;
  TeamDetail: { teamId: number; teamName: string };
  SquadManagement: { teamId: number; teamName: string };
  PurseTransactions: { teamId: number; teamName: string };
  PlayerDetail: { playerId: number; playerName: string };
  PlayerRegistration: { seasonId?: number; auctionId?: number } | undefined;
  PlayerApproval: undefined;
  RegisterFranchise: { seasonId?: number } | undefined;
  NotificationCenter: undefined;
  Profile: undefined;
  Settings: undefined;
  HelpSupport: undefined;
  RulesGuide: undefined;
  // Administration Operations Suite
  SeasonManagement: undefined;
  SeasonHub: { seasonId: number; seasonName?: string; initialTab?: 'franchises' | 'players' };
  AuctionManagement: { seasonId?: number } | undefined;
  RetentionRelease: { seasonId?: number } | undefined;
  AuctionRulesConfig: { auctionId?: number } | undefined;
  AuditLogs: undefined;
  // CricketHeroes Match Operations & Command Center
  AuctionCommandCenter: { auctionId: number; auctionName?: string };
  MatchHub: { tournamentId?: number; auctionId?: number } | undefined;
  ScheduleMatch: { tournamentId?: number; auctionId?: number } | undefined;
  MatchDetail: { matchId: number; title?: string };
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}

