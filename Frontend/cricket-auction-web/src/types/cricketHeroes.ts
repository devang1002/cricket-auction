export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[] | null;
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

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: string;
  profileImage?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  userId: number;
  name: string;
  email: string;
  role: string;
  profileImage?: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export interface Country {
  id: number;
  name: string;
  code: string;
  flagImage?: string;
}

export interface PlayerCareerStat {
  id: number;
  playerId: number;
  format: string; // TEST, ODI, T20, IPL
  matches: number;
  innings: number;
  notOuts: number;
  runs: number;
  highestScore: number;
  isHighestScoreNotOut: boolean;
  battingAverage: number;
  ballsFaced: number;
  battingStrikeRate: number;
  hundreds: number;
  fifties: number;
  fours: number;
  sixes: number;
  bowlingInnings: number;
  oversBowled: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  bestBowlingMatch?: string;
  bowlingAverage: number;
  economyRate: number;
  bowlingStrikeRate: number;
  fiveWickets: number;
  tenWickets: number;
  catches: number;
  stumpings: number;
}

export interface Player {
  id: number;
  fullName: string;
  shortName?: string;
  displayName: string;
  dateOfBirth?: string;
  age?: number;
  nationality: string;
  countryId?: number;
  countryName?: string;
  countryCode?: string;
  countryFlagImage?: string;
  currentTeamId?: number;
  currentTeamName?: string;
  profileImage?: string;
  bannerImage?: string;
  playingRole: string; // Batsman, Bowler, All-Rounder, Wicket Keeper
  battingStyle: string;
  bowlingStyle: string;
  jerseyNumber?: number;
  debutDate?: string;
  retirementDate?: string;
  isRetired: boolean;
  isActive: boolean;
  biography?: string;
  totalRuns: number;
  totalWickets: number;
  totalMatches: number;
  totalHundreds: number;
  totalFifties: number;
  battingStrikeRate?: number;
  bowlingEconomy?: number;
  heroScore: number;
  performanceLevel: string;
  recentForm: string;
  followersCount: number;
  isFavorited?: boolean;
  isFollowed?: boolean;
  teamNames?: string[];
  teamIds?: number[];
  isPlaying11?: boolean;
}

export interface HeroScoreDetail {
  id: number;
  playerId: number;
  playerName: string;
  playerImage?: string;
  countryName?: string;
  playingRole: string;
  totalScore: number;
  performanceScore: number;
  consistencyScore: number;
  recentFormScore: number;
  matchImpactScore: number;
  awardsScore: number;
  bigMatchImpactScore: number;
  performanceLevel: string;
  recentForm: string;
  careerImpact: string;
  lastCalculatedAt: string;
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

export interface PlayerAchievement {
  id: number;
  playerId: number;
  playerName?: string;
  title: string;
  description?: string;
  achievementDate?: string;
  tournament?: string;
  image?: string;
  category?: string;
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

export interface Match {
  id: number;
  tournamentId?: number;
  tournamentName?: string;
  matchType: string;
  matchNumber?: string;
  season?: string;
  team1Id: number;
  team1Name: string;
  team1ShortName: string;
  team1Logo?: string;
  team2Id: number;
  team2Name: string;
  team2ShortName: string;
  team2Logo?: string;
  venue: string;
  city?: string;
  matchDate: string;
  startTime?: string;
  status: string; // Upcoming, Live, Completed
  tossWinnerId?: number | null;
  tossWinnerName?: string;
  tossDecision?: string;
  winnerTeamId?: number;
  winnerTeamName?: string;
  resultSummary?: string;
  playerOfMatchName?: string;
  playerOfMatchId?: number | null;
  currentInningsNumber?: number;
  team1ScoreSummary?: string;
  team2ScoreSummary?: string;
  team1Score?: string;
  team2Score?: string;
  currentBattingTeamId?: number;
  liveMatchStatusText?: string;
  createdByUserId?: number | null;
  createdByUserName?: string | null;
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
  isAllOut?: boolean;
  maxWickets?: number;
  totalBattersCount?: number;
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

export interface Team {
  id: number;
  teamName: string;
  shortName: string;
  countryId?: number;
  countryName?: string;
  countryFlagImage?: string;
  teamLogo?: string;
  bannerImage?: string;
  teamType: string;
  foundedYear?: number;
  captain?: string;
  coach?: string;
  homeGround?: string;
  description?: string;
  isActive: boolean;
  playersCount: number;
  matchesCount: number;
  winsCount: number;
  squad?: Player[];
  playing11Ids?: number[];
  recentMatches?: Match[];
  upcomingMatches?: Match[];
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

export interface TournamentAwardPlayer {
  playerId: number;
  playerName: string;
  playerImage?: string;
  teamId?: number;
  teamName?: string;
  teamShortName?: string;
  awardTitle: string;
  primaryStat: string;
  secondaryStat: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  wickets: number;
  overs: number;
  runsConceded: number;
  economy: number;
  mvpPoints: number;
}

export interface TournamentReport {
  tournamentId: number;
  tournamentName: string;
  shortName?: string;
  format?: string;
  season?: string;
  tournamentType?: string;
  totalMatches: number;
  completedMatches: number;
  liveMatches: number;
  scheduledMatches: number;
  isCompleted: boolean;
  championTeam?: Team;
  runnerUpTeam?: Team;
  leadingRunScorer?: TournamentAwardPlayer;
  leadingWicketTaker?: TournamentAwardPlayer;
  playerOfTheTournament?: TournamentAwardPlayer;
  totalRunsScored: number;
  totalWicketsTaken: number;
  totalSixes: number;
  totalFours: number;
  tournamentRunRate: number;
  pointsTable: PointsTableItem[];
  matches: Match[];
  topBatsmen: TournamentAwardPlayer[];
  topBowlers: TournamentAwardPlayer[];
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
  status: string;
  viewsCount: number;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  targetUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ChartDataPoint {
  label: string;
  value1: number;
  value2?: number;
  category?: string;
}

export interface DashboardSummary {
  totalPlayers: number;
  totalTeams: number;
  totalMatches: number;
  totalTournaments: number;
  activeUsers: number;
  topRunScorers: Player[];
  topWicketTakers: Player[];
  popularHeroes: Player[];
  trendingPlayers: Player[];
  liveMatches: Match[];
  recentMatches: Match[];
  upcomingMatches: Match[];
  latestNews: News[];
  runsComparisonChart: ChartDataPoint[];
  wicketsComparisonChart: ChartDataPoint[];
}

export interface PlayerComparisonItem {
  player: Player;
  statsByFormat: Record<string, PlayerCareerStat>;
  heroScore?: HeroScoreDetail;
  radarMetrics: Record<string, number>;
}

export interface PlayerComparison {
  players: PlayerComparisonItem[];
  formatsAvailable: string[];
  summary: string;
}

export interface GlobalSearchResult {
  players: Player[];
  teams: Team[];
  tournaments: Tournament[];
  news: News[];
}

export interface MatchAwardWinner {
  playerId: number;
  playerName: string;
  playerImage?: string;
  teamId: number;
  teamName: string;
  teamShortName: string;
  awardName: string;
  awardDescription: string;
  primaryStat: string;
  secondaryStat: string;
  points: number;
  metricBreakdown?: Record<string, string>;
}

export interface PlayerImpactRanking {
  rank: number;
  playerId: number;
  playerName: string;
  playerImage?: string;
  teamId: number;
  teamName: string;
  teamShortName: string;
  battingSummary: string;
  bowlingSummary: string;
  fieldingSummary: string;
  battingPoints: number;
  bowlingPoints: number;
  fieldingPoints: number;
  totalPoints: number;
}

export interface PartnershipReport {
  inningsNumber: number;
  battingTeamName: string;
  wicketNumber: number;
  player1Name: string;
  player1Runs: number;
  player2Name: string;
  player2Runs: number;
  partnershipRuns: number;
  balls: number;
  runRate: number;
}

export interface InningsSummaryReport {
  inningsNumber: number;
  battingTeamId: number;
  battingTeamName: string;
  battingTeamShortName: string;
  battingTeamLogo?: string;
  bowlingTeamId: number;
  bowlingTeamName: string;
  bowlingTeamShortName: string;
  bowlingTeamLogo?: string;
  totalRuns: number;
  wickets: number;
  overs: number;
  formattedOvers?: string;
  runRate: number;
  fours: number;
  sixes: number;
  extras: number;
  byes?: number;
  legByes?: number;
  wides?: number;
  noBalls?: number;
  penaltyRuns?: number;
  topBatsmanName: string;
  topBatsmanScore: string;
  topBowlerName: string;
  topBowlerFigures: string;
  battingPerformances?: BattingPerformance[];
  bowlingPerformances?: BowlingPerformance[];
}

export interface MatchReport {
  matchId: number;
  matchTitle: string;
  matchType: string;
  matchNumber?: string;
  tournamentName?: string;
  venue: string;
  city?: string;
  matchDate: string;
  status: string;
  isLocked: boolean;

  // Head to Head Teams & Scores
  team1Id?: number;
  team1Name?: string;
  team1ShortName?: string;
  team1Logo?: string;
  team1ScoreSummary?: string;
  team1Runs?: number;
  team1Wickets?: number;
  team1Overs?: string;

  team2Id?: number;
  team2Name?: string;
  team2ShortName?: string;
  team2Logo?: string;
  team2ScoreSummary?: string;
  team2Runs?: number;
  team2Wickets?: number;
  team2Overs?: string;

  // Toss & Winner
  tossWinnerId?: number;
  tossWinnerName?: string;
  tossDecision?: string;
  tossSummary?: string;
  winnerTeamId?: number;
  winnerTeamName?: string;
  winnerTeamShortName?: string;
  resultSummary?: string;

  // Awards & Superlatives
  playerOfTheMatch?: MatchAwardWinner;
  bestBatsman?: MatchAwardWinner;
  bestBowler?: MatchAwardWinner;
  bestFielder?: MatchAwardWinner;
  superStriker?: MatchAwardWinner;
  maximumSixes?: MatchAwardWinner;

  inningsSummaries: InningsSummaryReport[];
  topPartnerships: PartnershipReport[];
  playerImpactRankings: PlayerImpactRanking[];
}
