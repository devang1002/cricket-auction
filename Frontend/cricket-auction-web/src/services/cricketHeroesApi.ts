import axios from 'axios';
import {
  ApiResponse,
  PagedResponse,
  AuthResponse,
  Player,
  PlayerCareerStat,
  HeroScoreDetail,
  HeroScoreConfig,
  PlayerAchievement,
  PlayerRanking,
  Match,
  ScorecardDetail,
  LiveMatchState,
  Team,
  Tournament,
  PointsTableItem,
  CricketRecord,
  News,
  Notification,
  DashboardSummary,
  PlayerComparison,
  GlobalSearchResult,
  Country,
  User,
  MatchReport,
  TournamentReport,
} from '../types/cricketHeroes';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.VITE_BACKEND_URL ? `${import.meta.env.VITE_BACKEND_URL}/api` : 'http://localhost:5000/api');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for Bearer token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cricket_heroes_token') || localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for handling 401 and refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('cricket_heroes_refresh_token');
      const accessToken = localStorage.getItem('cricket_heroes_token');

      if (refreshToken && accessToken) {
        try {
          const res = await axios.post<ApiResponse<AuthResponse>>(`${API_BASE_URL}/heroes/auth/refresh-token`, {
            accessToken,
            refreshToken,
          });

          if (res.data.success && res.data.data) {
            localStorage.setItem('cricket_heroes_token', res.data.data.accessToken);
            localStorage.setItem('cricket_heroes_refresh_token', res.data.data.refreshToken);
            originalRequest.headers.Authorization = `Bearer ${res.data.data.accessToken}`;
            return api(originalRequest);
          }
        } catch {
          localStorage.removeItem('cricket_heroes_token');
          localStorage.removeItem('cricket_heroes_refresh_token');
          localStorage.removeItem('cricket_heroes_user');
        }
      }
    }
    return Promise.reject(error);
  }
);

// High-performance client-side request deduplication and in-memory caching
interface CacheItem {
  data: any;
  timestamp: number;
}
const memoryCache = new Map<string, CacheItem>();
const inFlightRequests = new Map<string, Promise<any>>();
const CACHE_TTL_MS = 15000; // 15 seconds

export const clearApiCache = () => {
  memoryCache.clear();
  inFlightRequests.clear();
};

const originalGet = api.get.bind(api);
api.get = function <T = any, R = any, D = any>(url: string, config?: any): Promise<R> {
  const cacheKey = `${url}?${config?.params ? JSON.stringify(config.params) : ''}`;

  // 1. Return fresh cached response if available
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return Promise.resolve({
      data: cached.data,
      status: 200,
      statusText: 'OK (MemoryCache)',
      headers: {},
      config: config || {},
    } as unknown as R);
  }

  // 2. In-flight request deduplication: reuse ongoing request
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey) as Promise<R>;
  }

  // 3. Execute request and cache result
  const reqPromise = originalGet<T, R, D>(url, config)
    .then((res: any) => {
      memoryCache.set(cacheKey, { data: res.data, timestamp: Date.now() });
      return res;
    })
    .finally(() => {
      inFlightRequests.delete(cacheKey);
    });

  inFlightRequests.set(cacheKey, reqPromise);
  return reqPromise as Promise<R>;
} as any;

// Automatically invalidate cache on data mutations
const clearCacheOnMutation = (fn: (...args: any[]) => any) => {
  return function (...args: any[]) {
    clearApiCache();
    return fn.apply(api, args);
  };
};
api.post = clearCacheOnMutation(api.post.bind(api)) as any;
api.put = clearCacheOnMutation(api.put.bind(api)) as any;
api.delete = clearCacheOnMutation(api.delete.bind(api)) as any;
api.patch = clearCacheOnMutation(api.patch.bind(api)) as any;

export const cricketApi = {
  // Auth
  login: (data: any) => api.post<ApiResponse<AuthResponse>>('/heroes/auth/login', data),
  register: (data: any) => api.post<ApiResponse<AuthResponse>>('/heroes/auth/register', data),
  getMe: () => api.get<ApiResponse<User>>('/heroes/auth/me'),
  changePassword: (data: any) => api.post<ApiResponse<boolean>>('/heroes/auth/change-password', data),

  // Dashboard & Search
  getDashboardSummary: () => api.get<ApiResponse<DashboardSummary>>('/dashboard'),
  search: (query: string) => api.get<ApiResponse<GlobalSearchResult>>(`/search?query=${encodeURIComponent(query)}`),

  // Players
  getPlayers: (params?: { pageNumber?: number; pageSize?: number; search?: string; role?: string; countryId?: number; isRetired?: boolean; isActive?: boolean; teamId?: number; sortBy?: string; sortDirection?: string }) =>
    api.get<ApiResponse<PagedResponse<Player>>>('/heroes/players', { params }),
  getPlayerById: (id: number) => api.get<ApiResponse<Player & { careerStats: PlayerCareerStat[]; achievements: PlayerAchievement[]; teams: Team[]; heroScoreDetail?: HeroScoreDetail; rankings: PlayerRanking[]; recentBatting: any[]; recentBowling: any[] }>>(`/heroes/players/${id}`),
  createPlayer: (data: any) => api.post<ApiResponse<Player>>('/heroes/players', data),
  bulkCreatePlayers: (data: { players: any[]; targetTeamId?: number }) =>
    api.post<ApiResponse<{ totalSubmitted: number; successful: number; failed: number; errors: string[]; createdPlayers: Player[] }>>(
      '/heroes/players/bulk',
      data
    ),
  syncPlayerStats: () => {
    clearApiCache();
    return api.post<ApiResponse<number>>('/heroes/players/sync-stats');
  },
  updatePlayer: (id: number, data: any) => api.put<ApiResponse<Player>>(`/heroes/players/${id}`, data),
  togglePlayerStatus: (id: number) => api.patch<ApiResponse<boolean>>(`/heroes/players/${id}/toggle-status`),
  deletePlayer: (id: number) => api.delete<ApiResponse<boolean>>(`/heroes/players/${id}`),
  comparePlayers: (playerIds: number[]) => api.post<ApiResponse<PlayerComparison>>('/heroes/players/compare', playerIds),
  getCountries: () => api.get<ApiResponse<Country[]>>('/heroes/players/countries'),

  // Teams
  getTeams: (params?: { pageNumber?: number; pageSize?: number; search?: string; teamType?: string; countryId?: number; tournamentId?: number }) =>
    api.get<ApiResponse<PagedResponse<Team>>>('/heroes/teams', { params }),
  getTeamById: (id: number) => api.get<ApiResponse<Team & { squad: Player[] }>>(`/heroes/teams/${id}`),
  createTeam: (data: any) => api.post<ApiResponse<Team>>('/heroes/teams', data),
  updateTeam: (id: number, data: any) => api.put<ApiResponse<Team>>(`/heroes/teams/${id}`, data),
  deleteTeam: (id: number) => api.delete<ApiResponse<boolean>>(`/heroes/teams/${id}`),
  addPlayerToTeam: (teamId: number, playerId: number) => api.post<ApiResponse<boolean>>(`/heroes/teams/${teamId}/players/${playerId}`),
  removePlayerFromTeam: (teamId: number, playerId: number) => api.delete<ApiResponse<boolean>>(`/heroes/teams/${teamId}/players/${playerId}`),
  setPlaying11: (teamId: number, playerIds: number[]) => api.put<ApiResponse<number[]>>(`/heroes/teams/${teamId}/playing11`, playerIds),

  // Tournaments
  getTournaments: (params?: { pageNumber?: number; pageSize?: number; search?: string; type?: string }) =>
    api.get<ApiResponse<PagedResponse<Tournament>>>('/tournaments', { params }),
  getTournamentById: (id: number) => api.get<ApiResponse<Tournament>>(`/tournaments/${id}`),
  createTournament: (data: any) => api.post<ApiResponse<Tournament>>('/tournaments', data),
  updateTournament: (id: number, data: any) => api.put<ApiResponse<Tournament>>(`/tournaments/${id}`, data),
  deleteTournament: (id: number) => api.delete<ApiResponse<boolean>>(`/tournaments/${id}`),
  getPointsTable: (tournamentId: number) => api.get<ApiResponse<PointsTableItem[]>>(`/tournaments/${tournamentId}/points-table`),
  getTournamentReport: (tournamentId: number) => api.get<ApiResponse<TournamentReport>>(`/tournaments/${tournamentId}/report`),
  addTeamToTournament: (tournamentId: number, teamId: number, groupName?: string) =>
    api.post<ApiResponse<boolean>>(`/tournaments/${tournamentId}/teams/${teamId}${groupName ? `?groupName=${encodeURIComponent(groupName)}` : ''}`),
  removeTeamFromTournament: (tournamentId: number, teamId: number) =>
    api.delete<ApiResponse<boolean>>(`/tournaments/${tournamentId}/teams/${teamId}`),

  // Matches
  getMatches: (params?: { pageNumber?: number; pageSize?: number; search?: string; tournamentId?: number; teamId?: number; status?: string; matchType?: string }) =>
    api.get<ApiResponse<PagedResponse<Match>>>('/matches', { params }),
  getMatchScorecard: (id: number) => api.get<ApiResponse<ScorecardDetail>>(`/matches/${id}`),
  createMatch: (data: any) => api.post<ApiResponse<Match>>('/matches', data),
  updateMatch: (id: number, data: any) => api.put<ApiResponse<Match>>(`/matches/${id}`, data),
  deleteMatch: (id: number) => api.delete<ApiResponse<boolean>>(`/matches/${id}`),

  // Live Matches & CricHeroes Match Engine
  getLiveMatches: () => api.get<ApiResponse<Match[]>>('/live-matches'),
  getLiveState: (matchId: number) => api.get<ApiResponse<LiveMatchState>>(`/live-matches/${matchId}`),
  startMatch: (data: any) => api.post<ApiResponse<Match>>('/live-matches/start-match', data),
  updateLiveBall: (data: any) => api.post<ApiResponse<LiveMatchState>>('/live-matches/update-ball', data),
  changeBowler: (data: any) => api.post<ApiResponse<LiveMatchState>>('/live-matches/change-bowler', data),
  changeBatsman: (data: any) => api.post<ApiResponse<LiveMatchState>>('/live-matches/change-batsman', data),
  swapStrike: (matchId: number) => api.post<ApiResponse<LiveMatchState>>(`/live-matches/${matchId}/swap-strike`),
  resetOpeners: (matchId: number) => api.post<ApiResponse<LiveMatchState>>(`/live-matches/${matchId}/reset-openers`),
  undoLastBall: (matchId: number) => api.post<ApiResponse<LiveMatchState>>(`/live-matches/${matchId}/undo`),
  endInnings: (data: any) => api.post<ApiResponse<LiveMatchState>>('/live-matches/end-innings', data),
  completeMatch: (data: any) => api.post<ApiResponse<Match>>('/live-matches/complete-match', data),
  getMatchReport: (matchId: number) => api.get<ApiResponse<MatchReport>>(`/live-matches/${matchId}/report`),

  // Hero Score
  getHeroRankings: (params?: { pageNumber?: number; pageSize?: number; search?: string; role?: string; countryId?: number }) =>
    api.get<ApiResponse<PagedResponse<Player>>>('/hero/rankings', { params }),
  getPlayerHeroScore: (playerId: number) => api.get<ApiResponse<HeroScoreDetail>>(`/hero/player/${playerId}`),
  getHeroConfig: () => api.get<ApiResponse<HeroScoreConfig>>('/hero/config'),
  updateHeroConfig: (data: HeroScoreConfig) => api.put<ApiResponse<HeroScoreConfig>>('/hero/config', data),
  recalculateHeroScores: () => api.post<ApiResponse<boolean>>('/hero/recalculate'),

  // Rankings
  getRankings: (category = 'Batting', format = 'ODI') =>
    api.get<ApiResponse<PlayerRanking[]>>(`/rankings?category=${category}&format=${format}`),
  updateRankings: (data: any[]) => api.put<ApiResponse<boolean>>('/rankings', data),

  // Achievements & Records
  getPlayerAchievements: (playerId: number) => api.get<ApiResponse<PlayerAchievement[]>>(`/achievements/player/${playerId}`),
  createAchievement: (data: any) => api.post<ApiResponse<PlayerAchievement>>('/achievements', data),
  deleteAchievement: (id: number) => api.delete<ApiResponse<boolean>>(`/achievements/${id}`),

  getRecords: (category?: string, format?: string) =>
    api.get<ApiResponse<CricketRecord[]>>('/records', { params: { category, format } }),
  createRecord: (data: any) => api.post<ApiResponse<CricketRecord>>('/records', data),
  deleteRecord: (id: number) => api.delete<ApiResponse<boolean>>(`/records/${id}`),

  // News
  getNews: (params?: { pageNumber?: number; pageSize?: number; search?: string; category?: string }) =>
    api.get<ApiResponse<PagedResponse<News>>>('/news', { params }),
  getNewsBySlug: (slug: string) => api.get<ApiResponse<News>>(`/news/${slug}`),
  createNews: (data: any) => api.post<ApiResponse<News>>('/news', data),
  updateNews: (id: number, data: any) => api.put<ApiResponse<News>>(`/news/${id}`, data),
  deleteNews: (id: number) => api.delete<ApiResponse<boolean>>(`/news/${id}`),

  // Favorites & Social
  getFavorites: () => api.get<ApiResponse<Player[]>>('/favorites'),
  addFavorite: (playerId: number) => api.post<ApiResponse<boolean>>(`/favorites/player/${playerId}`),
  removeFavorite: (playerId: number) => api.delete<ApiResponse<boolean>>(`/favorites/player/${playerId}`),
  followPlayer: (playerId: number) => api.post<ApiResponse<boolean>>(`/favorites/follow/${playerId}`),
  unfollowPlayer: (playerId: number) => api.delete<ApiResponse<boolean>>(`/favorites/follow/${playerId}`),

  // Notifications
  getNotifications: () => api.get<ApiResponse<Notification[]>>('/heroes/notifications'),
  markNotificationAsRead: (id: number) => api.patch<ApiResponse<boolean>>(`/heroes/notifications/${id}/read`),
  markAllNotificationsAsRead: () => api.patch<ApiResponse<boolean>>('/heroes/notifications/read-all'),

  // Settings & Audit Logs
  getSettings: () => api.get<ApiResponse<any[]>>('/settings'),
  updateSetting: (key: string, value: string) => api.put<ApiResponse<boolean>>(`/settings/${encodeURIComponent(key)}`, { value, settingValue: value }),
  getAuditLogs: (params?: { pageNumber?: number; pageSize?: number; module?: string }) =>
    api.get<ApiResponse<PagedResponse<any>>>('/heroes/audit-logs', { params }),

  // Users (Admin)
  getUsers: (params?: { pageNumber?: number; pageSize?: number; search?: string }) =>
    api.get<ApiResponse<PagedResponse<User>>>('/heroes/users', { params }),
  createUser: (data: { name: string; email: string; password: string; phone?: string; role?: string }) =>
    api.post<ApiResponse<boolean>>('/heroes/users', data),
  updateUser: (id: number, data: any) => api.put<ApiResponse<boolean>>(`/heroes/users/${id}`, data),

  // File Upload
  uploadFile: (file: File, folder = 'general') => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<ApiResponse<string>>(`/upload?folder=${folder}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default api;
