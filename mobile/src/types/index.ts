// ==========================================
// User & Authentication Types
// ==========================================
export enum UserRoleType {
  SuperAdmin = 1,
  Admin = 2,
  Auctioneer = 3,
  TeamManager = 4,
  Viewer = 5,
  MatchOrganizer = 6,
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
  teamsCount?: number;
  auctionsCount?: number;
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
  registeredPlayersCount?: number;
  soldPlayersCount?: number;
  unsoldPlayersCount?: number;
  totalSpent?: number;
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
  seasonId?: number;
  teamName: string;
  shortCode: string;
  shortName?: string;
  logo?: string;
  teamLogo?: string;
  primaryColor?: string;
  secondaryColor?: string;
  ownerName?: string;
  ownerEmail?: string;
  managerName?: string;
  homeCity?: string;
  homeGround?: string;
  teamType?: string;
  captain?: string;
  coach?: string;
  initialPurse?: number;
  currentPurse?: number;
  maxSquadSize?: number;
  minSquadSize?: number;
  maxForeignPlayers?: number;
  minDomesticPlayers?: number;
  status?: boolean;
  isActive?: boolean;
  spentAmount?: number;
  playersBoughtCount?: number;
  foreignPlayersCount?: number;
  domesticPlayersCount?: number;
  playersCount?: number;
  matchesCount?: number;
  winsCount?: number;
  squad?: Player[];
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
  fullName?: string;
  displayName: string;
  name?: string;
  shortName?: string;
  dateOfBirth?: string;
  age?: number;
  nationality: string;
  country: string;
  countryId?: number;
  countryName?: string;
  countryCode?: string;
  countryFlagImage?: string;
  isOverseas: boolean;
  playerType: PlayerType;
  playingRole?: string;
  battingStyle: BattingStyle;
  bowlingStyle: BowlingStyle;
  bowlingType?: string;
  isWicketKeeper: boolean;
  profileImage?: string;
  image?: string;
  bannerImage?: string;
  jerseyNumber?: number;
  biography?: string;
  isActive: boolean;
  isRetired?: boolean;
  careerStats?: PlayerStatistics;
  heroScore?: number;
  performanceLevel?: string;
  recentForm?: string;
  totalRuns?: number;
  totalWickets?: number;
  totalMatches?: number;
  totalHundreds?: number;
  totalFifties?: number;
  currentTeamId?: number;
  currentTeamName?: string;
  isFavorited?: boolean;
  isFollowed?: boolean;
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
  createdByUserId?: number | null;
  createdByUserName?: string | null;
}

export interface CreateMatchDto {
  tournamentId?: number;
  auctionId?: number;
  team1Id: number;
  team2Id: number;
  matchType: string;
  totalOvers: number;
  venue: string;
  city?: string;
  matchDate: string;
  startTime?: string;
  status?: string;
  tossWinnerId?: number;
  tossDecision?: string;
}

// ==========================================
// CricHeroes Tournament, Scorecard & Records
// ==========================================
export interface Match {
  id: number;
  tournamentId?: number;
  tournamentName?: string;
  matchType: string;
  matchNumber?: string;
  season?: string;
  team1Id: number;
  team1Name: string;
  team1ShortName?: string;
  team1Logo?: string;
  team1Score?: number;
  team1Wickets?: number;
  team1Overs?: number;
  team2Id: number;
  team2Name: string;
  team2ShortName?: string;
  team2Logo?: string;
  team2Score?: number;
  team2Wickets?: number;
  team2Overs?: number;
  venue: string;
  city?: string;
  matchDate: string;
  startTime?: string;
  status: string;
  tossWinnerName?: string;
  tossDecision?: string;
  winnerTeamId?: number;
  winnerTeamName?: string;
  resultSummary?: string;
  playerOfMatchName?: string;
  team1ScoreSummary?: string;
  team2ScoreSummary?: string;
  liveMatchStatusText?: string;
  createdByUserId?: number | null;
  createdByUserName?: string | null;
}

export interface PointsTableItem {
  teamId: number;
  teamName: string;
  shortName: string;
  teamLogo?: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  netRunRate: number;
  position: number;
}

export interface Tournament {
  id: number;
  tournamentName: string;
  shortName: string;
  tournamentType: string;
  format: string;
  oversPerInnings?: number;
  countryId?: number;
  countryName?: string;
  startDate?: string;
  endDate?: string;
  logo?: string;
  description?: string;
  season?: string;
  isActive: boolean;
  teamsCount: number;
  matchesCount: number;
  teamIds?: number[];
  teamNames?: string[];
  teams?: Team[];
  matches?: Match[];
  pointsTable?: PointsTableItem[];
}

export interface HeroScoreDetail {
  id?: number;
  playerId: number;
  playerName?: string;
  playerImage?: string;
  countryName?: string;
  playingRole?: string;
  totalScore: number;
  performanceScore: number;
  consistencyScore: number;
  recentFormScore: number;
  matchImpactScore: number;
  awardsScore: number;
  bigMatchImpactScore: number;
  performanceLevel?: string;
  recentForm?: string;
  careerImpact?: string;
  lastCalculatedAt?: string;
}

export interface HeroScoreConfig {
  id: number;
  configName: string;
  performanceWeight: number;
  consistencyWeight: number;
  recentFormWeight: number;
  matchImpactWeight: number;
  awardsWeight: number;
  bigMatchWeight: number;
  isActive: boolean;
}

export interface PlayerRanking {
  id: number;
  playerId: number;
  playerName: string;
  playerImage?: string;
  countryName?: string;
  countryFlagImage?: string;
  category: string;
  format: string;
  rank: number;
  rating: number;
  previousRank?: number;
  matches: number;
  runs: number;
  wickets: number;
  average: number;
  strikeRate: number;
  updatedAt: string;
}

export interface CricketRecord {
  id: number;
  category: string;
  title: string;
  format: string;
  recordHolder: string;
  recordValue: string;
  playerId?: number;
  playerName?: string;
  teamId?: number;
  teamName?: string;
  description?: string;
  achievedDate?: string;
}

export interface News {
  id: number;
  title: string;
  slug: string;
  summary?: string;
  content: string;
  featuredImage?: string;
  category: string;
  author: string;
  publishedDate: string;
  publishedAt?: string;
  status: string;
  viewsCount: number;
}

export interface BattingPerformance {
  id: number;
  inningsId: number;
  playerId: number;
  playerName: string;
  playerImage?: string;
  battingPosition: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  dismissal: string;
  bowlerName?: string;
  fielderName?: string;
  isNotOut: boolean;
}

export interface BowlingPerformance {
  id: number;
  inningsId: number;
  playerId: number;
  playerName: string;
  playerImage?: string;
  overs: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  wides: number;
  noBalls: number;
  economyRate: number;
}

export interface BallByBall {
  id: number;
  inningsId: number;
  overNumber: number;
  ballNumber: number;
  batsmanName: string;
  bowlerName: string;
  runsScored: number;
  extras: number;
  extraType?: string;
  isWicket: boolean;
  ballDisplay: string;
  commentary?: string;
  timestamp: string;
}

export interface Partnership {
  inningsId: number;
  wicketNumber: number;
  player1Name: string;
  player1Runs: number;
  player2Name: string;
  player2Runs: number;
  partnershipRuns: number;
  balls: number;
}

export interface MatchInnings {
  id: number;
  matchId: number;
  inningsNumber: number;
  battingTeamId: number;
  battingTeamName: string;
  battingTeamLogo?: string;
  bowlingTeamId: number;
  bowlingTeamName: string;
  bowlingTeamLogo?: string;
  totalRuns: number;
  wickets: number;
  overs: number;
  extras: number;
  byes: number;
  legByes: number;
  wides: number;
  noBalls: number;
  runRate: number;
  isCompleted: boolean;
  battingPerformances: BattingPerformance[];
  bowlingPerformances: BowlingPerformance[];
  recentBalls: BallByBall[];
  partnerships: Partnership[];
}

export interface ScorecardDetail {
  match: Match;
  innings: MatchInnings[];
}

export interface LiveMatchState {
  matchId: number;
  currentInningsNumber: number;
  battingTeamId?: number;
  battingTeamName: string;
  bowlingTeamId?: number;
  bowlingTeamName: string;
  totalRuns: number;
  wickets: number;
  overs: number;
  totalOvers?: number;
  currentRunRate: number;
  requiredRunRate?: number;
  target?: number;
  targetRuns?: number;
  runsNeeded?: number;
  ballsRemaining?: number;
  isCompleted?: boolean;
  striker?: BattingPerformance;
  nonStriker?: BattingPerformance;
  currentBowler?: BowlingPerformance;
  recentOverBalls: BallByBall[];
  inningsBatsmen?: BattingPerformance[];
  inningsBowlers?: BowlingPerformance[];
  statusSummary: string;
  createdByUserId?: number | null;
  createdByUserName?: string | null;
}

export interface Country {
  id: number;
  name: string;
  code: string;
  flagImage?: string;
}

