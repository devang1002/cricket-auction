import { apiClient } from './client';
import {
  ApiResponse,
  PagedResponse,
  Tournament,
  PointsTableItem,
  Player,
  PlayerRanking,
  CricketRecord,
  News,
  Match,
  HeroScoreDetail,
  BattingStyle,
  BowlingStyle,
  PlayerType,
} from '../../types';

// =========================================================
// MOCK DATA FALLBACKS (Ensure offline & standalone excellence)
// =========================================================
const MOCK_TOURNAMENTS: Tournament[] = [
  {
    id: 1,
    tournamentName: 'Premier Cricket League 2026',
    shortName: 'PCL 2026',
    tournamentType: 'T20 League',
    format: 'T20',
    oversPerInnings: 20,
    startDate: '2026-03-25',
    endDate: '2026-05-28',
    season: '2026',
    isActive: true,
    teamsCount: 10,
    matchesCount: 74,
    description: 'The ultimate T20 cricket showdown featuring world-class franchise squads.',
    pointsTable: [
      { teamId: 1, teamName: 'Mumbai Indians', shortName: 'MI', played: 14, won: 10, lost: 4, tied: 0, noResult: 0, points: 20, netRunRate: 0.85, position: 1 },
      { teamId: 2, teamName: 'Chennai Super Kings', shortName: 'CSK', played: 14, won: 9, lost: 5, tied: 0, noResult: 0, points: 18, netRunRate: 0.62, position: 2 },
      { teamId: 3, teamName: 'Royal Challengers Bengaluru', shortName: 'RCB', played: 14, won: 8, lost: 6, tied: 0, noResult: 0, points: 16, netRunRate: 0.31, position: 3 },
      { teamId: 4, teamName: 'Kolkata Knight Riders', shortName: 'KKR', played: 14, won: 8, lost: 6, tied: 0, noResult: 0, points: 16, netRunRate: 0.15, position: 4 },
      { teamId: 5, teamName: 'Gujarat Titans', shortName: 'GT', played: 14, won: 7, lost: 7, tied: 0, noResult: 0, points: 14, netRunRate: -0.05, position: 5 },
    ],
  },
  {
    id: 2,
    tournamentName: 'Champions Trophy Invitational',
    shortName: 'CT 2026',
    tournamentType: 'ODI Tournament',
    format: 'ODI',
    oversPerInnings: 50,
    startDate: '2026-06-10',
    endDate: '2026-06-30',
    season: '2026',
    isActive: true,
    teamsCount: 8,
    matchesCount: 15,
    description: 'International marquee championship between premier regional squads.',
  },
  {
    id: 3,
    tournamentName: 'Super Smash League',
    shortName: 'SSL 2026',
    tournamentType: 'T10 Blitz',
    format: 'T10',
    oversPerInnings: 10,
    startDate: '2026-08-01',
    endDate: '2026-08-15',
    season: '2026',
    isActive: false,
    teamsCount: 6,
    matchesCount: 18,
    description: 'High-octane T10 blast with maximum boundary excitement.',
  },
];

const MOCK_HERO_PLAYERS: Player[] = [
  {
    id: 1,
    firstName: 'Virat',
    lastName: 'Kohli',
    fullName: 'Virat Kohli',
    displayName: 'Virat Kohli',
    country: 'India',
    countryName: 'India',
    nationality: 'India',
    isOverseas: false,
    playerType: PlayerType.Batsman,
    playingRole: 'Batsman',
    battingStyle: BattingStyle.RightHand,
    bowlingStyle: BowlingStyle.RightArmMedium,
    isWicketKeeper: false,
    heroScore: 96.8,
    jerseyNumber: 18,
    totalRuns: 13840,
    totalMatches: 292,
    totalHundreds: 50,
    totalFifties: 72,
    totalWickets: 5,
    isActive: true,
  },
  {
    id: 2,
    firstName: 'Jasprit',
    lastName: 'Bumrah',
    fullName: 'Jasprit Bumrah',
    displayName: 'Jasprit Bumrah',
    country: 'India',
    countryName: 'India',
    nationality: 'India',
    isOverseas: false,
    playerType: PlayerType.Bowler,
    playingRole: 'Bowler',
    battingStyle: BattingStyle.RightHand,
    bowlingStyle: BowlingStyle.RightArmFast,
    isWicketKeeper: false,
    heroScore: 95.4,
    jerseyNumber: 93,
    totalRuns: 280,
    totalMatches: 89,
    totalHundreds: 0,
    totalFifties: 0,
    totalWickets: 149,
    isActive: true,
  },
  {
    id: 3,
    firstName: 'Heinrich',
    lastName: 'Klaasen',
    fullName: 'Heinrich Klaasen',
    displayName: 'H. Klaasen',
    country: 'South Africa',
    countryName: 'South Africa',
    nationality: 'South Africa',
    isOverseas: true,
    playerType: PlayerType.WicketKeeper,
    playingRole: 'WicketKeeper',
    battingStyle: BattingStyle.RightHand,
    bowlingStyle: BowlingStyle.None,
    isWicketKeeper: true,
    heroScore: 92.1,
    jerseyNumber: 45,
    totalRuns: 3420,
    totalMatches: 98,
    totalHundreds: 5,
    totalFifties: 22,
    totalWickets: 0,
    isActive: true,
  },
  {
    id: 4,
    firstName: 'Hardik',
    lastName: 'Pandya',
    fullName: 'Hardik Pandya',
    displayName: 'Hardik Pandya',
    country: 'India',
    countryName: 'India',
    nationality: 'India',
    isOverseas: false,
    playerType: PlayerType.AllRounder,
    playingRole: 'AllRounder',
    battingStyle: BattingStyle.RightHand,
    bowlingStyle: BowlingStyle.RightArmFast,
    isWicketKeeper: false,
    heroScore: 89.6,
    jerseyNumber: 33,
    totalRuns: 3890,
    totalMatches: 142,
    totalHundreds: 1,
    totalFifties: 19,
    totalWickets: 84,
    isActive: true,
  },
  {
    id: 5,
    firstName: 'Rashid',
    lastName: 'Khan',
    fullName: 'Rashid Khan',
    displayName: 'Rashid Khan',
    country: 'Afghanistan',
    countryName: 'Afghanistan',
    nationality: 'Afghanistan',
    isOverseas: true,
    playerType: PlayerType.Bowler,
    playingRole: 'Bowler',
    battingStyle: BattingStyle.RightHand,
    bowlingStyle: BowlingStyle.RightArmSpin,
    isWicketKeeper: false,
    heroScore: 88.9,
    jerseyNumber: 19,
    totalRuns: 1420,
    totalMatches: 110,
    totalHundreds: 0,
    totalFifties: 3,
    totalWickets: 182,
    isActive: true,
  },
  {
    id: 6,
    firstName: 'Rohit',
    lastName: 'Sharma',
    fullName: 'Rohit Sharma',
    displayName: 'Rohit Sharma',
    country: 'India',
    countryName: 'India',
    nationality: 'India',
    isOverseas: false,
    playerType: PlayerType.Batsman,
    playingRole: 'Batsman',
    battingStyle: BattingStyle.RightHand,
    bowlingStyle: BowlingStyle.RightArmSpin,
    isWicketKeeper: false,
    heroScore: 88.2,
    jerseyNumber: 45,
    totalRuns: 10709,
    totalMatches: 262,
    totalHundreds: 31,
    totalFifties: 55,
    totalWickets: 9,
    isActive: true,
  },
];

const MOCK_RANKINGS: PlayerRanking[] = [
  {
    id: 1,
    playerId: 1,
    playerName: 'Virat Kohli',
    countryName: 'India',
    category: 'Batting',
    format: 'ODI',
    rank: 1,
    rating: 892,
    matches: 292,
    runs: 13840,
    wickets: 5,
    average: 58.6,
    strikeRate: 93.5,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    playerId: 6,
    playerName: 'Rohit Sharma',
    countryName: 'India',
    category: 'Batting',
    format: 'ODI',
    rank: 2,
    rating: 848,
    matches: 262,
    runs: 10709,
    wickets: 9,
    average: 49.1,
    strikeRate: 91.2,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 3,
    playerId: 2,
    playerName: 'Jasprit Bumrah',
    countryName: 'India',
    category: 'Bowling',
    format: 'ODI',
    rank: 1,
    rating: 815,
    matches: 89,
    runs: 280,
    wickets: 149,
    average: 23.3,
    strikeRate: 28.5,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 4,
    playerId: 4,
    playerName: 'Hardik Pandya',
    countryName: 'India',
    category: 'AllRounder',
    format: 'ODI',
    rank: 1,
    rating: 412,
    matches: 142,
    runs: 3890,
    wickets: 84,
    average: 34.2,
    strikeRate: 110.4,
    updatedAt: new Date().toISOString(),
  },
];

const MOCK_RECORDS: CricketRecord[] = [
  {
    id: 1,
    category: 'Batting',
    title: 'Most Hundreds in ODI Cricket',
    format: 'ODI',
    recordHolder: 'Virat Kohli',
    recordValue: '50 Centuries',
    playerName: 'Virat Kohli',
    description: 'Surpassed Sachin Tendulkar at the Wankhede Stadium World Cup semi-final.',
    achievedDate: '2023-11-15',
  },
  {
    id: 2,
    category: 'Batting',
    title: 'Highest Individual Score in T20',
    format: 'T20',
    recordHolder: 'Chris Gayle',
    recordValue: '175* (66b)',
    description: 'Unbelievable blitz with 17 sixes and 13 boundaries.',
    achievedDate: '2013-04-23',
  },
  {
    id: 3,
    category: 'Bowling',
    title: 'Best Bowling Figures in T20I',
    format: 'T20',
    recordHolder: 'Deepak Chahar',
    recordValue: '6/7 in 3.2 ov',
    description: 'Sensational spell including a hat-trick against Bangladesh.',
    achievedDate: '2019-11-10',
  },
  {
    id: 4,
    category: 'Team',
    title: 'Highest Team Total in Franchise T20',
    format: 'T20',
    recordHolder: 'Sunrisers Hyderabad',
    recordValue: '287/3 in 20 ov',
    description: 'Smashed against Royal Challengers Bengaluru at M. Chinnaswamy Stadium.',
    achievedDate: '2024-04-15',
  },
];

const MOCK_NEWS: News[] = [
  {
    id: 1,
    title: 'Mega Auction 2026: Franchise Purse Rules & Complete Retention Details',
    slug: 'mega-auction-2026-rules',
    summary: 'Everything you need to know about purse limits, RTM cards, and team strategies ahead of the gavel.',
    content: 'The governing council has announced key guidelines for the upcoming Mega Auction. Franchises will have a purse of ₹120 Crore with up to 5 retention options including Right-To-Match provisions.\n\nKey changes this season include updated dynamic bidding timers and real-time CricHeroes match synchronizations directly through the live platform console.',
    category: 'Tournament',
    author: 'CricAuction Editorial',
    publishedDate: '2026-10-10',
    status: 'Published',
    viewsCount: 14820,
  },
  {
    id: 2,
    title: 'Match Engine Live: Schedule Fixtures and Score Seamlessly on Mobile',
    slug: 'match-engine-live-mobile',
    summary: 'The unified CricketHeroes scoring system is now directly integrated into the auction console.',
    content: 'Scorers, franchise managers, and tournament directors can now schedule and run ball-by-ball matches directly from their smartphones.\n\nAll player stats feed directly into dynamic Hero Scores, influencing auction values and fantasy ratings.',
    category: 'Analysis',
    author: 'CricketHeroes Desk',
    publishedDate: '2026-10-12',
    status: 'Published',
    viewsCount: 8940,
  },
];

// Helper to wrap response into an Axios-like { data: ApiResponse<T> & T, ...ApiResponse<T> } object
function wrapResponse<T>(success: boolean, data: T, message: string = 'Success') {
  const mergedData = (typeof data === 'object' && data !== null)
    ? Object.assign({}, data, { success, message, data })
    : Object.assign({ success, message, data });

  return {
    success,
    message,
    data: mergedData as unknown as (ApiResponse<T> & T),
  };
}

export const heroesService = {
  // Tournaments
  async getTournaments(params?: { search?: string; pageNumber?: number; pageSize?: number }) {
    try {
      const res = await apiClient.get<PagedResponse<Tournament>>('/heroes/tournaments', params);
      if (res.success && res.data && res.data.items?.length) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    let filtered = MOCK_TOURNAMENTS;
    if (params?.search) {
      const q = params.search.toLowerCase();
      filtered = filtered.filter(
        (t) => t.tournamentName.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q)
      );
    }
    const paged: PagedResponse<Tournament> = {
      items: filtered,
      pageNumber: 1,
      pageSize: filtered.length,
      totalRecords: filtered.length,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    };
    return wrapResponse(true, paged);
  },

  async getTournamentById(id: number) {
    try {
      const res = await apiClient.get<Tournament>(`/heroes/tournaments/${id}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    const found = MOCK_TOURNAMENTS.find((t) => t.id === Number(id)) || MOCK_TOURNAMENTS[0];
    return wrapResponse(true, found);
  },

  async getPointsTable(tournamentId: number) {
    try {
      const res = await apiClient.get<PointsTableItem[]>(`/heroes/tournaments/${tournamentId}/points-table`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    const found = MOCK_TOURNAMENTS.find((t) => t.id === Number(tournamentId));
    return wrapResponse(true, found?.pointsTable || MOCK_TOURNAMENTS[0].pointsTable || []);
  },

  // Hero Rankings & Legends
  async getHeroRankings(params?: { role?: string; pageNumber?: number; pageSize?: number }) {
    try {
      const res = await apiClient.get<PagedResponse<Player>>('/heroes/players', params);
      if (res.success && res.data && res.data.items?.length) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    let items = MOCK_HERO_PLAYERS;
    if (params?.role && params.role !== 'All') {
      const r = params.role.toLowerCase();
      items = items.filter((p) => (p.playingRole || '').toLowerCase().includes(r));
    }
    const paged: PagedResponse<Player> = {
      items,
      pageNumber: 1,
      pageSize: items.length,
      totalRecords: items.length,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    };
    return wrapResponse(true, paged);
  },

  async getPlayers(params?: any) {
    return this.getHeroRankings(params);
  },

  async getPlayerById(id: number) {
    try {
      const res = await apiClient.get<Player>(`/heroes/players/${id}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    const found = MOCK_HERO_PLAYERS.find((p) => p.id === Number(id)) || MOCK_HERO_PLAYERS[0];
    return wrapResponse(true, found);
  },

  // ICC / Global Rankings
  async getRankings(category: string = 'Batting', format: string = 'ODI') {
    try {
      const res = await apiClient.get<PlayerRanking[]>('/heroes/rankings', { category, format });
      if (res.success && res.data && res.data.length) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    const filtered = MOCK_RANKINGS.filter(
      (r) =>
        (!category || category === 'All' || r.category.toLowerCase() === category.toLowerCase()) &&
        (!format || format === 'All' || r.format.toLowerCase() === format.toLowerCase())
    );
    return wrapResponse(true, filtered.length ? filtered : MOCK_RANKINGS);
  },

  // Historical Records
  async getRecords(category?: string, format?: string) {
    try {
      const res = await apiClient.get<CricketRecord[]>('/heroes/records', { category, format });
      if (res.success && res.data && res.data.length) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    let filtered = MOCK_RECORDS;
    if (category && category !== 'All') {
      filtered = filtered.filter((r) => r.category.toLowerCase() === category.toLowerCase());
    }
    if (format && format !== 'All') {
      filtered = filtered.filter((r) => r.format.toLowerCase() === format.toLowerCase());
    }
    return wrapResponse(true, filtered);
  },

  // News & Updates
  async getNews(params?: { search?: string; category?: string; pageNumber?: number; pageSize?: number }) {
    try {
      const res = await apiClient.get<PagedResponse<News>>('/heroes/news', params);
      if (res.success && res.data && res.data.items?.length) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    let items = MOCK_NEWS;
    if (params?.category && params.category !== 'All') {
      items = items.filter((n) => n.category.toLowerCase() === params.category?.toLowerCase());
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      items = items.filter((n) => n.title.toLowerCase().includes(q) || (n.summary || '').toLowerCase().includes(q));
    }
    const paged: PagedResponse<News> = {
      items,
      pageNumber: 1,
      pageSize: items.length,
      totalRecords: items.length,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    };
    return wrapResponse(true, paged);
  },

  async getNewsById(id: number) {
    try {
      const res = await apiClient.get<News>(`/heroes/news/${id}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    const found = MOCK_NEWS.find((n) => n.id === Number(id)) || MOCK_NEWS[0];
    return wrapResponse(true, found);
  },

  async getNewsBySlug(slug: string) {
    try {
      const res = await apiClient.get<News>(`/heroes/news/slug/${slug}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    const found = MOCK_NEWS.find((n) => n.slug === slug) || MOCK_NEWS[0];
    return wrapResponse(true, found);
  },

  // Matches
  async getMatches(params?: any) {
    try {
      const res = await apiClient.get<Match[]>('/heroes/matches', params);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    return wrapResponse(true, []);
  },

  async getMatchById(id: number) {
    try {
      const res = await apiClient.get<Match>(`/heroes/matches/${id}`);
      if (res.success && res.data) {
        return wrapResponse(true, res.data);
      }
    } catch {
      // Fallback
    }
    return wrapResponse(false, null as any, 'Match not found');
  },
};
