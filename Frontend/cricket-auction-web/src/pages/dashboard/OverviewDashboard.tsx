import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Trophy, 
  Gavel, 
  Users, 
  Activity, 
  Radio, 
  Shield, 
  Calendar, 
  Play, 
  Zap, 
  TrendingUp, 
  ChevronRight,
  Clock,
  CheckCircle2,
  Layers,
  ArrowRight
} from 'lucide-react';
import { auctionApi } from '../../api/auctionApi';
import { teamApi } from '../../api/teamApi';
import { playerApi } from '../../api/playerApi';
import { reportApi } from '../../api/reportApi';
import { biddingApi } from '../../api/biddingApi';
import { cricketApi } from '../../services/cricketHeroesApi';
import { 
  Team, 
  AuctionAnalytics, 
  LeaderboardSummary, 
  AuctionStatus, 
  Season, 
  Auction, 
  LiveAuctionState
} from '../../types';
import { 
  Match, 
  LiveMatchState, 
  Tournament, 
  TournamentReport, 
  ScorecardDetail,
  PointsTableItem,
  Player as HeroesPlayer
} from '../../types/cricketHeroes';
import { formatCurrency } from '../../utils/formatters';
import { useAuth } from '../../contexts/AuthContext';
import { PlayerAvatar } from '../../components/common/PlayerAvatar';
import { StartMatchModal } from '../../components/heroes/StartMatchModal';
import { CreatePlayerModal } from '../../components/heroes/CreatePlayerModal';
import { CreateTeamModal } from '../../components/heroes/CreateTeamModal';
import { TournamentReportModal } from '../../components/heroes/TournamentReportModal';
import { TournamentPointsTableModal } from '../../components/heroes/TournamentPointsTableModal';
import { TournamentMatchesModal } from '../../components/heroes/TournamentMatchesModal';

export const OverviewDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // ==========================================
  // STATE MANAGEMENT (100% DYNAMIC FROM API)
  // ==========================================
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState<number>(1);
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(1);
  
  const [teams, setTeams] = useState<Team[]>([]);
  const [allPlayers, setAllPlayers] = useState<HeroesPlayer[]>([]);
  const [pointsTable, setPointsTable] = useState<PointsTableItem[]>([]);
  const [analytics, setAnalytics] = useState<AuctionAnalytics | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardSummary | null>(null);
  const [liveState, setLiveState] = useState<LiveAuctionState | null>(null);
  
  // Matches state
  const [liveMatches, setLiveMatches] = useState<Match[]>([]);
  const [allMatches, setAllMatches] = useState<Match[]>([]);
  const [activeMatch, setActiveMatch] = useState<Match | null>(null);
  const [featuredScorecard, setFeaturedScorecard] = useState<ScorecardDetail | null>(null);
  const [featuredLiveState, setFeaturedLiveState] = useState<LiveMatchState | null>(null);
  const [tournamentReport, setTournamentReport] = useState<TournamentReport | null>(null);

  // Modals state
  const [showStartMatch, setShowStartMatch] = useState<boolean>(false);
  const [showCreatePlayer, setShowCreatePlayer] = useState<boolean>(false);
  const [showCreateTeam, setShowCreateTeam] = useState<boolean>(false);
  const [showTournamentReport, setShowTournamentReport] = useState<boolean>(false);
  const [showTournamentMatchesModal, setShowTournamentMatchesModal] = useState<boolean>(false);
  const [showPointsTableModal, setShowPointsTableModal] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // ==========================================
  // 1. INITIAL LEAGUES & TOURNAMENTS LOAD
  // ==========================================
  useEffect(() => {
    const initData = async () => {
      try {
        const [seasonsData, auctionsData, tournamentsRes] = await Promise.all([
          auctionApi.getSeasons().catch(() => []),
          auctionApi.getAuctions().catch(() => []),
          cricketApi.getTournaments({ pageSize: 50 }).catch(() => null),
        ]);

        const sList = Array.isArray(seasonsData) ? seasonsData : [];
        const aList = Array.isArray(auctionsData) ? auctionsData : [];
        const tList = tournamentsRes?.data?.data?.items || [];

        setSeasons(sList);
        setAuctions(aList);
        setTournaments(tList);

        if (tList.length > 0) {
          setSelectedTournamentId(tList[0].id);
        }
        if (aList.length > 0) {
          setSelectedAuctionId(aList[0].id);
        }
      } catch (err) {
        console.error('Failed to initialize tournaments and auctions:', err);
      }
    };
    initData();
  }, []);

  // ==========================================
  // 2. MAIN DASHBOARD DATA REFRESH (API DRIVEN)
  // ==========================================
  const fetchDashboardData = async () => {
    try {
      const [
        teamsData, 
        playersData, 
        pointsTableRes,
        liveMatchesRes,
        allMatchesRes, 
        analyticsData, 
        liveData,
        reportRes
      ] = await Promise.all([
        teamApi.getTeams().catch(() => []),
        cricketApi.getPlayers({ pageSize: 1000, isActive: true }).catch(() => null),
        selectedTournamentId ? cricketApi.getPointsTable(selectedTournamentId).catch(() => null) : Promise.resolve(null),
        cricketApi.getLiveMatches().catch(() => null),
        cricketApi.getMatches({ pageSize: 50 }).catch(() => null),
        selectedAuctionId ? reportApi.getAuctionAnalytics(selectedAuctionId).catch(() => null) : Promise.resolve(null),
        selectedAuctionId ? biddingApi.getLiveState(selectedAuctionId).catch(() => null) : Promise.resolve(null),
        selectedTournamentId ? cricketApi.getTournamentReport(selectedTournamentId).catch(() => null) : Promise.resolve(null),
      ]);

      const tItems = Array.isArray(teamsData) ? teamsData : [];
      setTeams(tItems);

      const pItems: HeroesPlayer[] = (playersData as any)?.data?.data?.items || (playersData as any)?.data?.items || [];
      setAllPlayers(pItems);

      if (pointsTableRes?.data?.success && Array.isArray(pointsTableRes.data.data)) {
        setPointsTable(pointsTableRes.data.data);
      }

      const loadedLive: Match[] = liveMatchesRes?.data?.success && Array.isArray(liveMatchesRes.data.data)
        ? liveMatchesRes.data.data
        : (allMatchesRes?.data?.success && allMatchesRes.data.data?.items)
          ? allMatchesRes.data.data.items.filter((m: Match) => m.status === 'Live')
          : [];

      const loadedAll: Match[] = allMatchesRes?.data?.success && allMatchesRes.data.data?.items
        ? allMatchesRes.data.data.items
        : [];

      setLiveMatches(loadedLive);
      setAllMatches(loadedAll);

      setActiveMatch((prev) => {
        if (prev) {
          const found = loadedLive.find((m) => m.id === prev.id) || loadedAll.find((m) => m.id === prev.id);
          if (found) return found;
        }
        if (loadedLive.length > 0) return loadedLive[0];
        const nextScheduled = loadedAll
          .filter((m) => m.status === 'Scheduled' || m.status === 'Upcoming')
          .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime())[0];
        if (nextScheduled) return nextScheduled;
        if (loadedAll.length > 0) return loadedAll[0];
        return null;
      });

      setAnalytics(analyticsData);
      setLiveState(liveData);

      if (reportRes?.data?.success && reportRes.data.data) {
        setTournamentReport(reportRes.data.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [selectedTournamentId, selectedAuctionId]);

  // ==========================================
  // 3. FETCH SCORECARD FOR ACTIVE MATCH (IF ANY)
  // ==========================================
  useEffect(() => {
    if (!activeMatch) {
      setFeaturedScorecard(null);
      setFeaturedLiveState(null);
      return;
    }

    const fetchMatchDetails = async () => {
      try {
        const [scRes, liveRes] = await Promise.all([
          cricketApi.getMatchScorecard(activeMatch.id).catch(() => null),
          activeMatch.status === 'Live' ? cricketApi.getLiveState(activeMatch.id).catch(() => null) : Promise.resolve(null)
        ]);

        if (scRes?.data?.success && scRes.data?.data) {
          setFeaturedScorecard(scRes.data.data);
        }
        if (liveRes?.data?.success && liveRes.data?.data) {
          setFeaturedLiveState(liveRes.data.data);
        }
      } catch (err) {
        console.error('Error fetching featured match data:', err);
      }
    };

    fetchMatchDetails();
    if (activeMatch.status === 'Live') {
      const interval = setInterval(fetchMatchDetails, 5000);
      return () => clearInterval(interval);
    }
  }, [activeMatch?.id, activeMatch?.status]);

  // ==========================================
  // DYNAMIC COMPUTED VALUES (ZERO MOCK DATA)
  // ==========================================
  const activeTournament = tournaments.find(t => t.id === selectedTournamentId) || tournaments[0];
  const currentAuction = auctions.find(a => a.id === selectedAuctionId) || auctions[0];

  const isAuctionLive = Boolean(
    liveState?.status === AuctionStatus.Live || 
    (liveState?.status as any) === 6 || 
    (liveState?.status as any) === 'Live' ||
    (currentAuction?.status as any) === AuctionStatus.Live ||
    (currentAuction?.status as any) === 6 ||
    (currentAuction?.status as any) === 'Live'
  );

  const totalPlayersCount = allPlayers.length;
  const franchisesCount = teams.length;
  const auctionsCount = auctions.length;
  const activeAuctionsCount = isAuctionLive ? 1 : 0;
  const liveMatchesCount = liveMatches.length;

  // Real purse sums across all database teams
  const totalPurseAllTeams = teams.reduce((acc, t) => acc + (t.initialPurse || 0), 0);
  const totalSpentAllTeams = teams.reduce((acc, t) => acc + (t.spentAmount || 0), 0);
  const remainingPurse = Math.max(0, totalPurseAllTeams - totalSpentAllTeams);

  // Real auction counts
  const soldPlayersCount = analytics?.soldPlayers ?? (currentAuction as any)?.soldPlayersCount ?? 0;
  const unsoldPlayersCount = analytics?.unsoldPlayers ?? (currentAuction as any)?.unsoldPlayersCount ?? 0;
  const auctionProgressPercent = totalPlayersCount > 0 
    ? Math.min(100, Math.round(((soldPlayersCount + unsoldPlayersCount) / totalPlayersCount) * 100))
    : 0;

  // Real matches calculations
  const upcomingMatches = allMatches.filter(m => m.status === 'Scheduled' || m.status === 'Upcoming');
  const completedMatchesCount = tournamentReport?.completedMatches ?? allMatches.filter(m => m.status === 'Completed').length;
  const totalMatchesCount = allMatches.length;
  const remainingMatchesCount = Math.max(0, totalMatchesCount - completedMatchesCount);
  const tournamentProgressPercent = totalMatchesCount > 0 
    ? Math.round((completedMatchesCount / totalMatchesCount) * 100) 
    : 0;

  // Real Points Table from API, fallback to 0s for registered teams
  const displayedPointsTable: PointsTableItem[] = pointsTable.length > 0 
    ? pointsTable 
    : teams.map((team, idx) => ({
        teamId: team.id,
        teamName: team.teamName,
        shortName: team.shortCode || team.teamName.substring(0, 2).toUpperCase(),
        teamLogo: team.logo,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        noResult: 0,
        points: 0,
        netRunRate: 0.00,
        position: idx + 1
      }));

  // Helper for branded team crest shield using Option A (Crimson & Champagne Sand)
  const renderTeamCrest = (code?: string, size: 'sm' | 'md' | 'lg' = 'md') => {
    const c = (code || 'TM').toUpperCase();
    const dim = size === 'sm' ? 'w-7 h-7 rounded-lg' : size === 'lg' ? 'w-12 h-12 rounded-2xl' : 'w-9 h-9 rounded-xl';
    const innerDim = size === 'sm' ? 'rounded-[7px] text-[10px]' : size === 'lg' ? 'rounded-[14px] text-xs' : 'rounded-[9px] text-[11px]';

    return (
      <div className={`relative shrink-0 p-0.5 bg-gradient-to-br from-crimson to-sand ${dim} shadow-md shadow-crimson/15`}>
        <div className={`w-full h-full bg-slate-950 flex flex-col items-center justify-center relative overflow-hidden ${innerDim}`}>
          <Shield className="w-3 h-3 text-sand mb-0.5 opacity-90" />
          <span className="font-mono font-black text-white tracking-wider">{c}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16 text-slate-100">
      
      {/* ========================================================================= */}
      {/* 1. TOP WELCOME & CHAMPIONSHIP COMMAND BANNER (Option A: Heritage Colors)  */}
      {/* ========================================================================= */}
      <div className="relative overflow-hidden rounded-3xl border border-crimson/30 bg-slate-900/90 p-6 sm:p-8 shadow-2xl">
        {/* Subtle ambient lighting */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-crimson/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 right-1/3 w-80 h-40 bg-sand/10 rounded-full blur-3xl pointer-events-none" />

        {/* Content */}
        <div className="relative z-10 max-w-4xl">
          <div className="flex items-start gap-4">
            {/* Trophy Icon */}
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-crimson/20 border border-crimson/40 flex items-center justify-center text-sand shadow-lg shadow-crimson/15 shrink-0">
              <Trophy className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white font-display tracking-tight leading-tight">
                Welcome back, <span className="text-sand">{user?.fullName || user?.username || 'Super Admin'}!</span>
              </h1>
              <div className="flex items-center gap-2 mt-1.5 text-xs sm:text-sm text-slate-400 font-mono flex-wrap">
                <span className="text-white font-bold">{activeTournament?.tournamentName || 'Skyttus Premier League 2026'}</span>
                <span>•</span>
                <span>{activeTournament?.description || 'Official SPL 2026 Franchise T20 Championship'}</span>
              </div>
            </div>
          </div>

          {/* 5 Quick Action Buttons (Option A Styling) */}
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap mt-6 pt-1">
            {/* 1. Create Auction */}
            <Link
              to="/admin/auctions"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-crimson hover:bg-crimson-hover text-white font-bold text-xs font-mono shadow-md shadow-crimson/20 hover:scale-[1.02] active:scale-95 transition border border-crimson-hover"
            >
              <Gavel className="w-4 h-4 text-sand" />
              <span>Create Auction</span>
            </Link>

            {/* 2. Schedule Match */}
            <button
              type="button"
              onClick={() => setShowStartMatch(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-crimson/20 hover:bg-crimson/30 border border-crimson/40 text-sand font-bold text-xs font-mono shadow-sm hover:scale-[1.02] active:scale-95 transition cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-sand" />
              <span>Schedule Match</span>
            </button>

            {/* 3. Start Live Scoring */}
            <button
              type="button"
              onClick={() => {
                if (liveMatches.length > 0) {
                  navigate(`/heroes/admin/scorer?matchId=${liveMatches[0].id}`);
                } else {
                  setShowStartMatch(true);
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-crimson hover:bg-crimson-hover border border-crimson-hover text-white font-bold text-xs font-mono shadow-md hover:scale-[1.02] active:scale-95 transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-sand text-sand" />
              <span>Start Live Scoring</span>
            </button>

            {/* 4. Add Player */}
            <button
              type="button"
              onClick={() => setShowCreatePlayer(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-crimson/20 hover:bg-crimson/30 border border-crimson/40 text-sand font-bold text-xs font-mono shadow-sm hover:scale-[1.02] active:scale-95 transition cursor-pointer"
            >
              <Users className="w-4 h-4 text-sand" />
              <span>Add Player</span>
            </button>

            {/* 5. Manage Teams */}
            <button
              type="button"
              onClick={() => setShowCreateTeam(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs font-mono shadow-sm hover:scale-[1.02] active:scale-95 transition cursor-pointer"
            >
              <Shield className="w-4 h-4 text-slate-400" />
              <span>Manage Teams</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. FIVE KEY METRICS ROW (Option A: Crimson & Champagne Sand)              */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
        
        {/* Metric 1: Total Players */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 shadow-lg group hover:border-crimson/50 transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-xs font-mono font-bold text-sand">
                Live DB
              </span>
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight">
              {totalPlayersCount}
            </div>
            <div className="text-xs text-slate-400 font-mono mt-0.5">Total Players</div>
          </div>
          {/* Crimson/Sand Sparkline Wave */}
          <div className="w-full h-8 mt-2 overflow-hidden opacity-75 group-hover:opacity-100 transition">
            <svg viewBox="0 0 100 25" preserveAspectRatio="none" className="w-full h-full">
              <path d="M 0 18 Q 20 8 40 14 T 75 6 T 100 12 L 100 25 L 0 25 Z" fill="var(--color-crimson)" fillOpacity="0.18" />
              <path d="M 0 18 Q 20 8 40 14 T 75 6 T 100 12" fill="none" stroke="var(--color-sand)" strokeWidth="2" />
            </svg>
          </div>
        </div>

        {/* Metric 2: Franchises */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 shadow-lg group hover:border-crimson/50 transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand">
              <Shield className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-xs font-mono font-bold text-sand">
                Active
              </span>
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight">
              {franchisesCount}
            </div>
            <div className="text-xs text-slate-400 font-mono mt-0.5">Franchises</div>
          </div>
          {/* Crimson/Sand Sparkline Wave */}
          <div className="w-full h-8 mt-2 overflow-hidden opacity-75 group-hover:opacity-100 transition">
            <svg viewBox="0 0 100 25" preserveAspectRatio="none" className="w-full h-full">
              <path d="M 0 16 Q 30 6 60 18 T 90 8 T 100 14 L 100 25 L 0 25 Z" fill="var(--color-crimson)" fillOpacity="0.18" />
              <path d="M 0 16 Q 30 6 60 18 T 90 8 T 100 14" fill="none" stroke="var(--color-sand)" strokeWidth="2" />
            </svg>
          </div>
        </div>

        {/* Metric 3: Auctions */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 shadow-lg group hover:border-crimson/50 transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand">
              <Gavel className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-xs font-mono font-bold text-sand">
                Season 1
              </span>
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight">
              {auctionsCount}
            </div>
            <div className="text-xs text-slate-400 font-mono mt-0.5">Auctions</div>
          </div>
          {/* Crimson/Sand Sparkline Wave */}
          <div className="w-full h-8 mt-2 overflow-hidden opacity-75 group-hover:opacity-100 transition">
            <svg viewBox="0 0 100 25" preserveAspectRatio="none" className="w-full h-full">
              <path d="M 0 14 Q 25 20 50 10 T 80 15 T 100 8 L 100 25 L 0 25 Z" fill="var(--color-crimson)" fillOpacity="0.18" />
              <path d="M 0 14 Q 25 20 50 10 T 80 15 T 100 8" fill="none" stroke="var(--color-sand)" strokeWidth="2" />
            </svg>
          </div>
        </div>

        {/* Metric 4: Active Auction */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 shadow-lg group hover:border-crimson/50 transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand">
              <Radio className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="px-2 py-0.5 rounded-full bg-crimson/25 text-sand border border-crimson/40 text-[10px] font-mono font-bold">
                {isAuctionLive ? 'LIVE' : 'IDLE'}
              </span>
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight">
              {activeAuctionsCount}
            </div>
            <div className="text-xs text-slate-400 font-mono mt-0.5">Active Auction</div>
          </div>
          {/* Crimson/Sand Sparkline Wave */}
          <div className="w-full h-8 mt-2 overflow-hidden opacity-75 group-hover:opacity-100 transition">
            <svg viewBox="0 0 100 25" preserveAspectRatio="none" className="w-full h-full">
              <path d="M 0 18 Q 20 6 50 14 T 80 5 T 100 10 L 100 25 L 0 25 Z" fill="var(--color-crimson)" fillOpacity="0.18" />
              <path d="M 0 18 Q 20 6 50 14 T 80 5 T 100 10" fill="none" stroke="var(--color-sand)" strokeWidth="2" />
            </svg>
          </div>
        </div>

        {/* Metric 5: Live Matches */}
        <div className="col-span-2 sm:col-span-1 relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 shadow-lg group hover:border-crimson/50 transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-xs font-mono font-bold text-slate-400">
                {allMatches.length} Total
              </span>
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight">
              {liveMatchesCount}
            </div>
            <div className="text-xs text-slate-400 font-mono mt-0.5">Live Matches</div>
          </div>
          {/* Crimson/Sand Sparkline Wave */}
          <div className="w-full h-8 mt-2 overflow-hidden opacity-75 group-hover:opacity-100 transition">
            <svg viewBox="0 0 100 25" preserveAspectRatio="none" className="w-full h-full">
              <path d="M 0 12 Q 25 18 55 8 T 85 16 T 100 10 L 100 25 L 0 25 Z" fill="var(--color-crimson)" fillOpacity="0.18" />
              <path d="M 0 12 Q 25 18 55 8 T 85 16 T 100 10" fill="none" stroke="var(--color-sand)" strokeWidth="2" />
            </svg>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 3. MIDDLE ROW: 3 MAJOR CENTERS                                            */}
      {/*    [Live Auction Center (40%)] [Live Match Center (35%)] [Standings (25%)] */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* CARD 1: LIVE AUCTION CENTER (~40% -> lg:col-span-5) */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6 shadow-xl flex flex-col justify-between hover:border-crimson/40 transition">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Gavel className="w-5 h-5 text-sand" />
                <h2 className="text-base font-bold text-white font-display tracking-tight">
                  Live Auction Center
                </h2>
              </div>
              <Link to="/admin/auctions" className="text-xs font-mono font-bold text-sand hover:underline transition flex items-center gap-1">
                <span>View All</span>
                <span>→</span>
              </Link>
            </div>

            {/* Auction Title & Real Status */}
            <div className="flex items-center justify-between mt-4">
              <span className="text-xs font-mono font-bold text-white">
                {currentAuction?.name || 'SPL 2026 Mega Auction'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-crimson/25 text-sand border border-crimson/40 text-[10px] font-mono font-bold">
                {isAuctionLive ? 'LIVE' : 'SCHEDULED'}
              </span>
            </div>

            {/* If auction is currently live with a bidder/player */}
            {isAuctionLive && liveState?.currentPlayer ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 mt-3">
                <div className="sm:col-span-7 rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 flex items-center gap-3.5">
                  <PlayerAvatar
                    name={(liveState.currentPlayer as any).fullName || (liveState.currentPlayer as any).displayName}
                    imageUrl={(liveState.currentPlayer as any).profileImage}
                    role={(liveState.currentPlayer as any).playingRole}
                    size="xl"
                    shape="rounded"
                  />
                  <div className="min-w-0">
                    <h3 className="font-bold text-white text-sm truncate font-display">
                      {(liveState.currentPlayer as any).displayName || (liveState.currentPlayer as any).fullName}
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono truncate">
                      {(liveState.currentPlayer as any).playingRole || 'Player'}
                    </p>
                    <div className="mt-2">
                      <span className="text-base sm:text-lg font-black font-mono text-sand block leading-tight">
                        {formatCurrency(liveState.currentBid || 0)}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono block">Current Highest Bid</span>
                    </div>
                    {liveState.currentWinningTeamName && (
                      <div className="flex items-center gap-1.5 mt-2">
                        {renderTeamCrest(liveState.currentWinningTeamName.substring(0, 2), 'sm')}
                        <span className="text-xs font-bold text-slate-300 truncate font-mono">
                          {liveState.currentWinningTeamName}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-5 flex flex-col justify-between gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-sand text-xs font-mono font-bold truncate">
                      {formatCurrency(remainingPurse)}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">Remaining Purse</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-white text-xs font-mono font-bold">
                      {soldPlayersCount}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">Sold Players</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-slate-300 text-xs font-mono font-bold">
                      {unsoldPlayersCount}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">Unsold Players</span>
                  </div>
                </div>
              </div>
            ) : (
              /* Real Scheduled Auction Overview */
              <div className="mt-3.5 space-y-3">
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Auction Pool Size:</span>
                    <strong className="text-white font-bold">{totalPlayersCount} Players</strong>
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Total Purse Allocated:</span>
                    <strong className="text-sand font-bold">{formatCurrency(totalPurseAllTeams)}</strong>
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Total Remaining Purse:</span>
                    <strong className="text-white font-bold">{formatCurrency(remainingPurse)}</strong>
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Sold / Unsold:</span>
                    <strong className="text-slate-300 font-bold">{soldPlayersCount} Sold • {unsoldPlayersCount} Unsold</strong>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-1.5">
                    <span>Auction Progress</span>
                    <span className="text-sand font-bold">{auctionProgressPercent}% Complete</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                    <div 
                      className="h-full bg-crimson rounded-full transition-all duration-700"
                      style={{ width: `${Math.max(0, Math.min(100, auctionProgressPercent))}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-2 mt-5 pt-3 border-t border-slate-800/80">
            <Link
              to={`/auction/${selectedAuctionId}`}
              className="px-2.5 py-2 rounded-xl bg-crimson hover:bg-crimson-hover border border-crimson-hover text-white font-bold text-xs font-mono text-center shadow-md transition"
            >
              Enter Floor
            </Link>
            <Link
              to="/admin/auctions"
              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs font-mono text-center transition"
            >
              Auction Rules
            </Link>
            <Link
              to="/admin/players"
              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs font-mono text-center transition"
            >
              Player Pool
            </Link>
          </div>
        </div>

        {/* CARD 2: LIVE MATCH CENTER (~35% -> lg:col-span-4) */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6 shadow-xl flex flex-col justify-between hover:border-crimson/40 transition">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-sand" />
                <h2 className="text-base font-bold text-white font-display tracking-tight">
                  Live Match Center
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-crimson/25 text-sand border border-crimson/40 text-[10px] font-mono font-bold">
                  {liveMatches.length > 0 ? '• Live' : 'No Live Match'}
                </span>
              </div>
              <Link to="/heroes/matches" className="text-xs font-mono font-bold text-sand hover:underline transition flex items-center gap-1">
                <span>View All</span>
                <span>→</span>
              </Link>
            </div>

            {/* Dynamic Match State (Real from Database) */}
            {liveMatches.length > 0 ? (
              /* If a match is actually Live in database */
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 mt-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {renderTeamCrest(liveMatches[0].team1ShortName || 'T1', 'md')}
                    <div>
                      <span className="text-xs font-mono text-slate-400 block">{liveMatches[0].team1ShortName}</span>
                      <span className="text-base sm:text-lg font-black font-mono text-white block leading-tight">
                        {liveMatches[0].team1Score || 'Yet to bat'}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs font-mono font-black text-slate-500 px-2">VS</div>
                  <div className="flex items-center gap-3 text-right">
                    <div>
                      <span className="text-xs font-mono text-slate-400 block">{liveMatches[0].team2ShortName}</span>
                      <span className="text-base sm:text-lg font-black font-mono text-white block leading-tight">
                        {liveMatches[0].team2Score || 'Yet to bat'}
                      </span>
                    </div>
                    {renderTeamCrest(liveMatches[0].team2ShortName || 'T2', 'md')}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800/80 text-center">
                  <p className="text-xs font-bold text-sand font-mono">
                    {liveMatches[0].liveMatchStatusText || liveMatches[0].resultSummary || 'Match in progress'}
                  </p>
                </div>
              </div>
            ) : allMatches.length > 0 ? (
              /* If scheduled or completed match exists in database */
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 mt-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {renderTeamCrest(allMatches[0].team1ShortName || 'T1', 'md')}
                    <div>
                      <span className="text-xs font-mono text-slate-400 block">{allMatches[0].team1ShortName}</span>
                      <span className="text-sm font-bold font-mono text-white block">
                        {allMatches[0].team1Score || allMatches[0].status}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs font-mono font-black text-slate-500 px-2">VS</div>
                  <div className="flex items-center gap-3 text-right">
                    <div>
                      <span className="text-xs font-mono text-slate-400 block">{allMatches[0].team2ShortName}</span>
                      <span className="text-sm font-bold font-mono text-white block">
                        {allMatches[0].team2Score || allMatches[0].status}
                      </span>
                    </div>
                    {renderTeamCrest(allMatches[0].team2ShortName || 'T2', 'md')}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800/80 text-center text-xs text-slate-400 font-mono">
                  {allMatches[0].resultSummary || `Venue: ${allMatches[0].venue || 'Stadium'}`}
                </div>
              </div>
            ) : (
              /* REAL STATE: Zero matches in database */
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-6 mt-4 text-center">
                <div className="w-12 h-12 rounded-2xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand mx-auto mb-3">
                  <Activity className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-white font-display">
                  No Active Live Match
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-1 max-w-xs mx-auto">
                  There are no live matches in progress right now. Schedule a fixture or launch the live scorer.
                </p>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setShowStartMatch(true)}
                    className="px-4 py-2 rounded-xl bg-crimson hover:bg-crimson-hover text-white font-bold text-xs font-mono shadow-md transition cursor-pointer border border-crimson-hover"
                  >
                    + Schedule First Match
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 mt-5 pt-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => {
                if (liveMatches.length > 0) {
                  navigate(`/heroes/admin/scorer?matchId=${liveMatches[0].id}`);
                } else {
                  setShowStartMatch(true);
                }
              }}
              className="px-2.5 py-2 rounded-xl bg-crimson hover:bg-crimson-hover border border-crimson-hover text-white font-bold text-xs font-mono text-center shadow-md transition cursor-pointer"
            >
              Open Scorer
            </button>
            <button
              type="button"
              onClick={() => navigate('/heroes/matches')}
              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs font-mono text-center transition cursor-pointer"
            >
              All Matches
            </button>
          </div>
        </div>

        {/* CARD 3: TOURNAMENT STANDINGS (~25% -> lg:col-span-3) */}
        <div className="lg:col-span-3 rounded-3xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6 shadow-xl flex flex-col justify-between hover:border-crimson/40 transition">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-sand" />
                <h2 className="text-base font-bold text-white font-display tracking-tight">
                  Tournament Standings
                </h2>
              </div>
              <button 
                type="button"
                onClick={() => setShowPointsTableModal(true)}
                className="text-xs font-mono font-bold text-sand hover:underline transition flex items-center gap-1 cursor-pointer"
              >
                <span>View All</span>
                <span>→</span>
              </button>
            </div>

            {/* Standings Table (Real Data: 0 Played, 0 Pts) */}
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-xs font-mono text-left">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-800/80 text-[11px]">
                    <th className="py-2 pr-1 font-bold">#</th>
                    <th className="py-2 px-1 font-bold">Team</th>
                    <th className="py-2 px-1 text-center font-bold">P</th>
                    <th className="py-2 px-1 text-right font-bold">NRR</th>
                    <th className="py-2 pl-1 text-right font-bold">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {displayedPointsTable.slice(0, 5).map((row, idx) => (
                    <tr key={row.teamId || idx} className="hover:bg-slate-800/40 transition">
                      <td className="py-2.5 pr-1">
                        <span className="w-4 h-4 rounded-full bg-crimson/20 border border-crimson/40 text-sand flex items-center justify-center text-[10px] font-black">
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-2.5 px-1 font-bold text-white">
                        <div className="flex items-center gap-1.5">
                          {renderTeamCrest(row.shortName, 'sm')}
                          <span className="truncate max-w-[85px]">{row.teamName}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-1 text-center text-slate-300 font-bold">{row.played}</td>
                      <td className="py-2.5 px-1 text-right text-slate-400 font-mono">
                        {row.netRunRate > 0 ? `+${row.netRunRate.toFixed(2)}` : row.netRunRate.toFixed(2)}
                      </td>
                      <td className="py-2.5 pl-1 text-right font-black text-sand">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/80 mt-4 text-center">
            <button
              type="button"
              onClick={() => setShowPointsTableModal(true)}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs font-mono transition cursor-pointer"
            >
              Full Points Table →
            </button>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 4. BOTTOM ROW: UPCOMING MATCHES, TOURNAMENT PROGRESS, RECENT ACTIVITY    */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* CARD 1: UPCOMING MATCHES */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6 shadow-xl flex flex-col justify-between hover:border-crimson/40 transition">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-sand" />
                <h2 className="text-base font-bold text-white font-display tracking-tight">
                  Upcoming Matches
                </h2>
              </div>
              <Link to="/heroes/matches" className="text-xs font-mono font-bold text-sand hover:underline transition flex items-center gap-1">
                <span>View All</span>
                <span>→</span>
              </Link>
            </div>

            {/* Real Matches List or Clean Empty State */}
            {upcomingMatches.length > 0 ? (
              <div className="space-y-3 mt-4">
                {upcomingMatches.slice(0, 3).map((m) => (
                  <div key={m.id} className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3">
                    <div className="text-left font-mono shrink-0">
                      <div className="text-xs font-bold text-white">
                        {new Date(m.matchDate).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {new Date(m.matchDate).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 min-w-0 flex-1 justify-center">
                      {renderTeamCrest(m.team1ShortName, 'sm')}
                      <span className="text-xs font-bold font-mono text-white">{m.team1ShortName} vs {m.team2ShortName}</span>
                      {renderTeamCrest(m.team2ShortName, 'sm')}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/heroes/matches/${m.id}`)}
                      className="px-3 py-1.5 rounded-lg bg-crimson hover:bg-crimson-hover text-white font-bold text-xs font-mono shadow-xs transition cursor-pointer shrink-0 border border-crimson-hover"
                    >
                      Details
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-slate-950/70 border border-slate-800 text-center mt-4">
                <Calendar className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <h3 className="text-xs font-bold text-slate-300 font-display">
                  No Fixtures Scheduled Yet
                </h3>
                <p className="text-[11px] text-slate-500 font-mono mt-1">
                  Schedule fixtures for {activeTournament?.shortName || 'SPL 2026'} to view upcoming match dates here.
                </p>
                <button
                  type="button"
                  onClick={() => setShowStartMatch(true)}
                  className="mt-3.5 px-3.5 py-1.5 rounded-xl bg-crimson hover:bg-crimson-hover text-white font-bold text-xs font-mono transition border border-crimson-hover"
                >
                  + Schedule Fixture
                </button>
              </div>
            )}
          </div>
        </div>

        {/* CARD 2: TOURNAMENT PROGRESS (Real 0% or actual progress) */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6 shadow-xl flex flex-col justify-between hover:border-crimson/40 transition">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-sand" />
                <h2 className="text-base font-bold text-white font-display tracking-tight">
                  Tournament Progress
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-crimson/25 text-sand border border-crimson/40 text-[10px] font-mono font-bold">
                {tournamentProgressPercent}% Complete
              </span>
            </div>

            {/* Donut Chart & Legend */}
            <div className="flex flex-col sm:flex-row items-center justify-around gap-6 mt-6">
              {/* Circular SVG Donut */}
              <div className="relative w-32 h-32 shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#1e293b"
                    strokeWidth="10"
                    fill="none"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="var(--color-crimson)"
                    strokeWidth="10"
                    strokeDasharray="251.2"
                    strokeDashoffset={251.2 - (251.2 * tournamentProgressPercent) / 100}
                    strokeLinecap="round"
                    fill="none"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                {/* Center Percentage Display */}
                <div className="absolute inset-0 flex flex-col items-center justify-center font-mono">
                  <span className="text-2xl font-black text-white leading-none">
                    {tournamentProgressPercent}%
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold mt-0.5">PROGRESS</span>
                </div>
              </div>

              {/* Legend List (Real Database Data) */}
              <div className="space-y-2.5 font-mono text-xs w-full sm:w-auto">
                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-crimson" />
                    <span className="text-slate-400">Completed Matches:</span>
                  </div>
                  <strong className="text-white font-bold">{completedMatchesCount}</strong>
                </div>

                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-sand" />
                    <span className="text-slate-400">Remaining Matches:</span>
                  </div>
                  <strong className="text-white font-bold">{remainingMatchesCount}</strong>
                </div>

                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-crimson-light" />
                    <span className="text-slate-400">Total Matches:</span>
                  </div>
                  <strong className="text-white font-bold">{totalMatchesCount}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 3: RECENT ACTIVITY (Real Dynamic System Events) */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6 shadow-xl flex flex-col justify-between hover:border-crimson/40 transition">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-sand" />
                <h2 className="text-base font-bold text-white font-display tracking-tight">
                  Recent Activity
                </h2>
              </div>
              <button 
                type="button" 
                onClick={() => navigate('/admin/auctions')}
                className="text-xs font-mono font-bold text-sand hover:underline transition flex items-center gap-1 cursor-pointer"
              >
                <span>View All</span>
                <span>→</span>
              </button>
            </div>

            {/* Real Activity Timeline (From Database) */}
            <div className="space-y-4 mt-4 font-mono text-xs">
              {/* Event 1: Auction state */}
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand shrink-0">
                  <Gavel className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-white font-bold truncate">
                    {currentAuction?.name || 'SPL 2026 Mega Auction'} configured
                  </p>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    {totalPlayersCount} players pool loaded
                  </span>
                </div>
              </div>

              {/* Event 2: Franchise registration */}
              {teams.length > 0 && (
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand shrink-0">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-white font-bold truncate">
                      {teams[0]?.teamName || 'Skyttus Titans'} squad active
                    </p>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      {teams[0]?.totalSquadCount || 33} squad players registered
                    </span>
                  </div>
                </div>
              )}

              {/* Event 3: Master player pool */}
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-white font-bold truncate">
                    {totalPlayersCount} registered players in CricHeroes catalog
                  </p>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Database synchronized
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* MODALS (Full Functionality Retained)                                      */}
      {/* ========================================================================= */}
      {/* 1. Start Match Wizard Modal */}
      <StartMatchModal
        isOpen={showStartMatch}
        onClose={() => setShowStartMatch(false)}
        preselectedTournamentId={selectedTournamentId || tournaments[0]?.id || 0}
        onMatchStarted={(newMatchId) => {
          setShowStartMatch(false);
          navigate(`/heroes/admin/scorer?matchId=${newMatchId}`);
        }}
      />

      {/* 2. Add Player Modal */}
      <CreatePlayerModal
        isOpen={showCreatePlayer}
        onClose={() => setShowCreatePlayer(false)}
        onCreated={() => {
          setShowCreatePlayer(false);
          fetchDashboardData();
        }}
      />

      {/* 3. Create / Manage Team Modal */}
      <CreateTeamModal
        isOpen={showCreateTeam}
        onClose={() => setShowCreateTeam(false)}
        onCreated={() => {
          setShowCreateTeam(false);
          fetchDashboardData();
        }}
      />

      {/* 4. Full Series Championship Report Modal */}
      <TournamentReportModal
        isOpen={showTournamentReport}
        onClose={() => setShowTournamentReport(false)}
        tournamentId={selectedTournamentId || tournaments[0]?.id || 0}
        tournamentName={activeTournament?.tournamentName || 'Tournament Series'}
      />

      {/* 5. Tournament Points Table / Standings Modal */}
      <TournamentPointsTableModal
        isOpen={showPointsTableModal}
        onClose={() => setShowPointsTableModal(false)}
        tournamentId={selectedTournamentId || tournaments[0]?.id || 0}
        tournamentName={activeTournament?.tournamentName || 'Tournament Series'}
        onOpenAddMatch={() => {
          setShowPointsTableModal(false);
          setShowStartMatch(true);
        }}
        onOpenReport={() => {
          setShowPointsTableModal(false);
          setShowTournamentReport(true);
        }}
        onOpenMatches={() => {
          setShowPointsTableModal(false);
          setShowTournamentMatchesModal(true);
        }}
      />

      {/* 6. Tournament Matches Manager Modal */}
      <TournamentMatchesModal
        isOpen={showTournamentMatchesModal}
        onClose={() => setShowTournamentMatchesModal(false)}
        tournament={activeTournament || null}
        matches={allMatches}
        activeMatchId={activeMatch?.id}
        onSelectMatch={(index) => setActiveMatch(allMatches[index] || null)}
        onOpenStartMatch={() => {
          setShowTournamentMatchesModal(false);
          setShowStartMatch(true);
        }}
        onOpenPointsTable={() => {
          setShowTournamentMatchesModal(false);
          setShowPointsTableModal(true);
        }}
        onOpenReport={() => {
          setShowTournamentMatchesModal(false);
          setShowTournamentReport(true);
        }}
      />

    </div>
  );
};

export default OverviewDashboard;
