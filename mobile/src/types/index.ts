// ==========================================
// User & Authentication Types
// ==========================================
export enum UserRoleType {
  SuperAdmin = 1,
  Admin = 2,
  Auctioneer = 3,
  TeamManager = 4,
  Viewer = 5,
}

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  avatarUrl?: string;
  roleType: UserRoleType;
  teamId?: number;
  teamName?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  expiresAt: string;
  user: User;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: string[];
}

export interface PagedResponse<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

// ==========================================
// Season & Auction Types
// ==========================================
export enum SeasonStatus {
  Draft = 1,
  Upcoming = 2,
  Active = 3,
  Completed = 4,
  Archived = 5,
}

export interface Season {
  id: number;
  name: string;
  code: string;
  description?: string;
  startDate: string;
  endDate: string;
  registrationStartDate?: string;
  registrationEndDate?: string;
  franchiseRegistrationFee?: number;
  franchiseDefaultPurse?: number;
  status: SeasonStatus;
  createdAt: string;
}

export enum AuctionStatus {
  Draft = 1,
  Scheduled = 2,
  RegistrationOpen = 3,
  RegistrationClosed = 4,
  Ready = 5,
  Live = 6,
  Paused = 7,
  Completed = 8,
  Cancelled = 9,
}

export enum AuctionType {
  MegaAuction = 1,
  MiniAuction = 2,
  ReplacementAuction = 3,
  SpecialAuction = 4,
}

export interface Auction {
  id: number;
  seasonId: number;
  seasonName?: string;
  name: string;
  auctionType: AuctionType;
  startDate: string;
  startTime?: string;
  endTime?: string;
  status: AuctionStatus;
  description?: string;
  currentPlayerId?: number;
  currentWinningTeamId?: number;
  currentBid: number;
  bidTimerSeconds: number;
  remainingTimerSeconds: number;
  isTimerPaused: boolean;
  createdAt: string;
}

export interface BidIncrementRule {
  id?: number;
  minPrice: number;
  maxPrice: number;
  incrementAmount: number;
}

export interface AuctionRule {
  id: number;
  auctionId: number;
  defaultTeamPurse: number;
  maxTeamPurse: number;
  minSquadSize: number;
  maxSquadSize: number;
  maxForeignPlayers: number;
  minDomesticPlayers: number;
  defaultBidTimerSeconds: number;
  maxBidPerPlayer?: number;
  lowPurseWarningThreshold: number;
  allowAutoSellOnTimeout: boolean;
  bidIncrementRules: BidIncrementRule[];
}

// ==========================================
// Team & Squad Types
// ==========================================
export interface Team {
  id: number;
  seasonId: number;
  teamName: string;
  shortCode: string;
  logo?: string;
  primaryColor?: string;
  secondaryColor?: string;
  ownerName?: string;
  managerName?: string;
  homeCity?: string;
  initialPurse: number;
  currentPurse: number;
  maxSquadSize: number;
  minSquadSize: number;
  maxForeignPlayers: number;
  minDomesticPlayers: number;
  status: boolean;
  spentAmount: number;
  playersBoughtCount: number;
  foreignPlayersCount: number;
  domesticPlayersCount: number;
}

export interface TeamSquadMember {
  id: number;
  teamId: number;
  playerId: number;
  playerName: string;
  playerImage?: string;
  playerType: PlayerType;
  country: string;
  isOverseas: boolean;
  boughtPrice: number;
  isRetained: boolean;
  isCaptain: boolean;
  isViceCaptain: boolean;
  jerseyNumber?: number;
  joinedAt: string;
}

export enum TransactionType {
  InitialAllocation = 1,
  Retention = 2,
  PlayerPurchase = 3,
  PlayerRelease = 4,
  Refund = 5,
  Adjustment = 6,
  Penalty = 7,
  Bonus = 8,
}

export interface TeamPurseTransaction {
  id: number;
  teamId: number;
  teamName?: string;
  auctionId?: number;
  playerId?: number;
  playerName?: string;
  transactionType: TransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description?: string;
  createdAt: string;
}

// ==========================================
// Player & Category Types
// ==========================================
export enum PlayerType {
  Batsman = 1,
  Bowler = 2,
  AllRounder = 3,
  WicketKeeper = 4,
}

export enum BattingStyle {
  RightHand = 1,
  LeftHand = 2,
}

export enum BowlingStyle {
  RightArmFast = 1,
  LeftArmFast = 2,
  RightArmMedium = 3,
  LeftArmMedium = 4,
  RightArmSpin = 5,
  LeftArmSpin = 6,
  None = 7,
}

export interface PlayerCategory {
  id: number;
  name: string;
  description?: string;
  defaultBasePrice: number;
  sequence: number;
  isActive: boolean;
}

export interface PlayerStatistics {
  matches: number;
  runs: number;
  battingAverage: number;
  strikeRate: number;
  hundreds: number;
  fifties: number;
  wickets: number;
  bowlingEconomy: number;
  bowlingAverage: number;
  catches: number;
  stumpings: number;
}

export interface Player {
  id: number;
  firstName: string;
  lastName: string;
  displayName: string;
  dateOfBirth?: string;
  nationality: string;
  country: string;
  isOverseas: boolean;
  playerType: PlayerType;
  battingStyle: BattingStyle;
  bowlingStyle: BowlingStyle;
  bowlingType?: string;
  isWicketKeeper: boolean;
  profileImage?: string;
  biography?: string;
  isActive: boolean;
  careerStats?: PlayerStatistics;
}

export enum RegistrationStatus {
  Pending = 1,
  Approved = 2,
  Rejected = 3,
  Withdrawn = 4,
}

export enum PlayerAuctionStatus {
  Pending = 1,
  Queued = 2,
  InAuction = 3,
  Sold = 4,
  Unsold = 5,
  Withdrawn = 6,
  Skipped = 7,
  ReAuction = 8,
}

export interface PlayerRegistration {
  id: number;
  auctionId: number;
  auctionName?: string;
  playerId: number;
  playerName: string;
  playerImage?: string;
  playerType: PlayerType;
  country: string;
  isOverseas: boolean;
  categoryId: number;
  categoryName: string;
  basePrice: number;
  jerseyNumber?: number;
  registrationStatus: RegistrationStatus;
  auctionStatus: PlayerAuctionStatus;
  approvedByName?: string;
  approvedAt?: string;
}

// ==========================================
// Live Auction & Bidding Types
// ==========================================
export interface LiveAuctionState {
  auctionId: number;
  auctionName: string;
  status: AuctionStatus;
  currentRound?: number;
  currentPlayer?: Player;
  currentRegistration?: PlayerRegistration;
  currentPlayerRegistration?: PlayerRegistration;
  currentBid: number;
  basePrice?: number;
  nextMinimumBid?: number;
  nextValidBid?: number;
  currentWinningTeamId?: number;
  currentWinningTeamName?: string;
  currentWinningTeamLogo?: string;
  currentWinningTeamColor?: string;
  timerSeconds?: number;
  remainingTimerSeconds: number;
  isTimerPaused: boolean;
  isTimerDisabled?: boolean;
  autoAdvanceOnExpire?: boolean;
  isBiddingOpen?: boolean;
  quickBidOptions?: number[];
  recentBids?: BidHistory[];
  upcomingQueue?: AuctionQueueItem[];
  upcomingPlayers?: AuctionQueueItem[];
  allTeams?: TeamSummary[];
  teamPurses?: TeamSummary[];
  recentlySoldPlayers?: AuctionResult[];
  totalSold?: number;
  totalUnsold?: number;
  totalRemainingInQueue?: number;
  totalSpent?: number;
}

export interface TeamSummary {
  teamId: number;
  id?: number;
  teamName: string;
  shortCode: string;
  logo?: string;
  primaryColor?: string;
  secondaryColor?: string;
  currentPurse: number;
  initialPurse?: number;
  spentAmount?: number;
  squadCount?: number;
  totalSquadCount?: number;
  playersBoughtCount?: number;
  maxSquadSize: number;
  minSquadSize?: number;
  foreignCount?: number;
  overseasCount?: number;
  foreignPlayersCount?: number;
  maxForeign?: number;
  maxForeignPlayers?: number;
  isPurseLow?: boolean;
}

export interface BidHistory {
  id: number;
  auctionId: number;
  playerId: number;
  playerName: string;
  teamId: number;
  teamName: string;
  teamLogo?: string;
  teamColor?: string;
  bidAmount: number;
  bidTime: string;
  bidSequence: number;
  isValid: boolean;
  rejectedReason?: string;
}

export interface AuctionQueueItem {
  id: number;
  auctionId: number;
  playerId: number;
  playerName: string;
  playerImage?: string;
  profileImage?: string;
  playerType: PlayerType;
  country: string;
  isOverseas: boolean;
  categoryName: string;
  basePrice: number;
  setNumber: number;
  orderIndex: number;
  roundNumber: number;
  status: PlayerAuctionStatus;
  soldPrice?: number;
  winningTeamName?: string;
  winningTeamLogo?: string;
}

export enum AuctionResultType {
  Sold = 1,
  Unsold = 2,
  Withdrawn = 3,
  Skipped = 4,
}

export interface AuctionResult {
  id: number;
  auctionId: number;
  playerId: number;
  playerName: string;
  playerImage?: string;
  playerType: PlayerType;
  country: string;
  isOverseas: boolean;
  winningTeamId?: number;
  winningTeamName?: string;
  winningTeamLogo?: string;
  finalPrice: number;
  basePrice: number;
  resultType: AuctionResultType;
  soldAt: string;
}

// ==========================================
// Reports, Leaderboards & Analytics
// ==========================================
export interface LeaderboardEntry {
  rank: number;
  title: string;
  subtitle: string;
  value: string;
  badge?: string;
  image?: string;
}

export interface LeaderboardSummary {
  topPurchases: LeaderboardEntry[];
  topSpendingTeams: LeaderboardEntry[];
  mostPlayersBought: LeaderboardEntry[];
  remainingPurseStandings: LeaderboardEntry[];
}

export interface AuctionAnalytics {
  auctionId?: number;
  auctionName?: string;
  seasonName?: string;
  totalRegisteredPlayers?: number;
  soldPlayers?: number;
  unsoldPlayers?: number;
  totalSpending?: number;
  averageSalePrice?: number;
  highestSalePrice?: number;
  mostExpensivePlayerName?: string;
  mostActiveTeamName?: string;
  totalBidsCount?: number;
}

// ==========================================
// Notifications & System
// ==========================================
export enum NotificationType {
  BidPlaced = 1,
  OutBid = 2,
  PlayerSold = 3,
  PlayerUnsold = 4,
  AuctionStarted = 5,
  AuctionPaused = 6,
  AuctionCompleted = 7,
  PurseWarning = 8,
  SquadLimitWarning = 9,
}

export interface NotificationItem {
  id: number;
  userId?: number;
  teamId?: number;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  referenceId?: string;
  createdAt: string;
}

// ==========================================
// CricketHeroes Match & Fixture Types
// ==========================================
export enum MatchStatus {
  Scheduled = 'Scheduled',
  Live = 'Live',
  InningsBreak = 'InningsBreak',
  Completed = 'Completed',
  Abandoned = 'Abandoned',
}

export interface MatchFixture {
  id: number;
  tournamentId?: number;
  tournamentName?: string;
  auctionId?: number;
  title?: string;
  team1Id: number;
  team1Name: string;
  team1ShortCode?: string;
  team1Logo?: string;
  team1Score?: number;
  team1Wickets?: number;
  team1Overs?: number;
  team2Id: number;
  team2Name: string;
  team2ShortCode?: string;
  team2Logo?: string;
  team2Score?: number;
  team2Wickets?: number;
  team2Overs?: number;
  matchType: string;
  totalOvers: number;
  venue: string;
  matchDate: string;
  status: MatchStatus | string;
  currentInnings?: number;
  tossWinnerId?: number;
  tossDecision?: string;
  winnerTeamId?: number;
  winnerTeamName?: string;
  resultSummary?: string;
  isLive?: boolean;
}

export interface CreateMatchDto {
  tournamentId?: number;
  auctionId?: number;
  team1Id: number;
  team2Id: number;
  matchType: string;
  totalOvers: number;
  venue: string;
  matchDate: string;
}
