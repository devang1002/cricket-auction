import { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  RegisterFranchise: { seasonId?: number } | undefined;
  TournamentsFranchiseRegistration: { seasonId?: number } | undefined;
  PlayerRegistration: { seasonId?: number; auctionId?: number } | undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  AuctionsTab: undefined;
  HeroesTab: undefined;
  TeamsTab: undefined;
  PlayersTab: undefined;
  ReportsTab: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: NavigatorScreenParams<AuthStackParamList>;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  LiveAuctionArena: { auctionId: number; title?: string };
  AuctioneerConsole: { auctionId: number; title?: string };
  AuctionSchedule: { seasonId?: number } | undefined;
  TeamDetail: { teamId?: number; id?: number; teamName?: string; team?: any };
  SquadManagement: { teamId: number; teamName: string };
  PurseTransactions: { teamId: number; teamName: string };
  PlayerDetail: { playerId?: number; id?: number; player?: any; playerName?: string };
  PlayerRegistration: { seasonId?: number; auctionId?: number } | undefined;
  PlayerApproval: undefined;
  RegisterFranchise: { seasonId?: number } | undefined;
  TournamentsFranchiseRegistration: { seasonId?: number } | undefined;
  NotificationCenter: undefined;
  Profile: undefined;
  HelpSupport: undefined;
  RulesGuide: undefined;
  // Administration Operations Suite
  SeasonManagement: undefined;
  SeasonHub: { seasonId: number; seasonName?: string; initialTab?: 'franchises' | 'players' };
  AuctionManagement: { seasonId?: number } | undefined;
  RetentionRelease: { seasonId?: number } | undefined;
  AuctionRulesConfig: { auctionId?: number } | undefined;
  AuditLogs: undefined;
  RolePermissionManagement: undefined;
  PlayerProfileHub: undefined;
  // CricketHeroes Suite
  HeroRankings: { role?: string } | undefined;
  Rankings: { category?: string; format?: string } | undefined;
  Records: { category?: string; format?: string } | undefined;
  TournamentsList: undefined;
  TournamentDetail: { id: number; tournamentId?: number; tournament?: any; tournamentName?: string };

  NewsList: { category?: string } | undefined;
  NewsDetail: { slug: string; newsId?: number; news?: any; title?: string };
  AuctionCommandCenter: { auctionId: number; auctionName?: string };
  MatchHub: { tournamentId?: number; auctionId?: number } | undefined;
  ScheduleMatch: { tournamentId?: number; auctionId?: number } | undefined;
  MatchDetail: { matchId: number; title?: string; initialTab?: 'Info' | 'Live' | 'Scorecard' | 'Squads' | 'Overs'; match?: any };
  LiveScorer: { matchId?: number; tournamentId?: number } | undefined;
  Leaderboard: { auctionId?: number } | undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}

