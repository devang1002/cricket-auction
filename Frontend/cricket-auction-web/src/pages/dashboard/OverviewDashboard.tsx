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

  const purseSpentPercent = totalPurseAllTeams > 0
    ? Math.min(100, Math.round((totalSpentAllTeams / totalPurseAllTeams) * 100))
    : 0;

  return (
    <div className="space-y-5 animate-in fade-in duration-300 pb-16 text-slate-100">

      {/* ========================================================================= */}
      {/* 1. COMPACT EXECUTIVE COMMAND HEADER                                       */}
      {/* ========================================================================= */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-black text-white font-display tracking-tight">
                Command Center
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-crimson/20 border border-crimson/50 text-sand text-[10px] font-mono font-black uppercase tracking-wider">
                <span className={`w-1.5 h-1.5 rounded-full ${isAuctionLive || liveMatchesCount > 0 ? 'bg-sand animate-pulse' : 'bg-slate-400'}`} />
                {isAuctionLive || liveMatchesCount > 0 ? 'LIVE' : 'ACTIVE'}
              </span>
            </div>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">
              {activeTournament?.tournamentName || 'SPL 2026 Championship'} • {user?.fullName || user?.username || 'Administrator'}
            </p>
          </div>

          {tournaments.length > 1 && (
            <select
              value={selectedTournamentId}
              onChange={(e) => setSelectedTournamentId(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-crimson/50 text-xs font-mono font-bold text-slate-200 focus:outline-none focus:border-crimson transition cursor-pointer"
            >
              {tournaments.map((t) => (
                <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                  {t.tournamentName}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Sleek Action Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to="/admin/auctions"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-crimson hover:bg-crimson-hover border border-crimson-hover text-sand font-bold text-xs font-mono shadow-sm transition active:scale-95"
          >
            <Gavel className="w-3.5 h-3.5" />
            <span>Create Auction</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowStartMatch(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-crimson/50 text-slate-200 font-bold text-xs font-mono transition cursor-pointer active:scale-95"
          >
            <Calendar className="w-3.5 h-3.5 text-sand" />
            <span>Schedule Match</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (liveMatches.length > 0) {
                navigate(`/heroes/admin/scorer?matchId=${liveMatches[0].id}`);
              } else {
                setShowStartMatch(true);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-crimson/50 text-slate-200 font-bold text-xs font-mono transition cursor-pointer active:scale-95"
          >
            <Play className="w-3.5 h-3.5 text-sand fill-sand" />
            <span>Live Scorer</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreatePlayer(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-crimson/50 text-slate-200 font-bold text-xs font-mono transition cursor-pointer active:scale-95"
          >
            <Users className="w-3.5 h-3.5 text-sand" />
            <span>Add Player</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateTeam(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white font-bold text-xs font-mono transition cursor-pointer active:scale-95"
            title="Manage Teams"
          >
            <Shield className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. TOP ROW: 4 DATA-DENSE PRO KPI CARDS                                    */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* KPI 1: TOTAL PLAYERS */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg hover:border-crimson/50 transition flex items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
              Total Players
            </span>
            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-3xl font-black font-mono text-white tracking-tight">
                {totalPlayersCount}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-crimson/20 border border-crimson/40 text-sand text-[10px] font-mono font-bold">
                Live DB
              </span>
            </div>
          </div>
          <div className="w-24 h-11 shrink-0 opacity-90">
            <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="w-full h-full">
              <path d="M 0 26 Q 20 14 40 20 T 72 8 T 100 14 L 100 32 L 0 32 Z" fill="var(--color-crimson)" fillOpacity="0.22" />
              <path d="M 0 26 Q 20 14 40 20 T 72 8 T 100 14" fill="none" stroke="var(--color-sand)" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* KPI 2: ACTIVE FRANCHISES */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg hover:border-crimson/50 transition flex items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
              Active Franchises
            </span>
            <div className="text-3xl font-black font-mono text-white tracking-tight mt-1">
              {franchisesCount}
            </div>
            <span className="text-[11px] font-mono text-slate-400 truncate block mt-0.5">
              Purse Cap: <strong className="text-sand">{formatCurrency(totalPurseAllTeams)}</strong>
            </span>
          </div>
          <div className="flex items-end gap-1 h-10 shrink-0">
            {[45, 70, 55, 90, 65, 80].map((h, i) => (
              <div
                key={i}
                className={`w-1.5 rounded-t-sm ${i % 2 === 0 ? 'bg-sand' : 'bg-crimson'}`}
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>

        {/* KPI 3: AUCTION POOL SPENT */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg hover:border-crimson/50 transition flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
              Auction Pool Spent
            </span>
            <span className="text-[11px] font-mono font-bold text-slate-400">
              {purseSpentPercent}%
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono text-sand tracking-tight mt-1 truncate">
            {formatCurrency(totalSpentAllTeams)}
          </div>
          <div className="w-full h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden mt-2.5">
            <div
              className="h-full bg-crimson rounded-full transition-all duration-700"
              style={{ width: `${Math.max(4, purseSpentPercent)}%` }}
            />
          </div>
        </div>

        {/* KPI 4: LIVE MATCHES */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg hover:border-crimson/50 transition flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
              Live Matches
            </span>
            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              liveMatchesCount > 0
                ? 'bg-crimson text-sand border-crimson-hover'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${liveMatchesCount > 0 ? 'bg-sand animate-pulse' : 'bg-slate-400'}`} />
              {liveMatchesCount > 0 ? 'LIVE' : 'STANDBY'}
            </span>
          </div>
          <div className="text-3xl font-black font-mono text-white tracking-tight mt-1">
            {liveMatchesCount}
          </div>
          <span className="text-[11px] font-mono text-slate-400 mt-1 block">
            {completedMatchesCount} / {totalMatchesCount} Matches Completed
          </span>
        </div>

      </div>


      {/* ========================================================================= */}
      {/* 3. HERO FULL-WIDTH SECTION: LIVE MATCH CENTER                             */}
      {/* ========================================================================= */}
      <div className="rounded-2xl border border-crimson/40 bg-slate-900/90 p-5 sm:p-6 shadow-2xl hover:border-crimson/60 transition">
        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-sand" />
              <h2 className="text-sm sm:text-base font-mono font-black uppercase tracking-wider text-white">
                Live Match Center
              </h2>
            </div>

            {(() => {
              const featured = activeMatch || liveMatches[0] || allMatches[0];
              const isLiveNow = featured?.status === 'Live';
              return (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black border ${
                  isLiveNow
                    ? 'bg-crimson text-sand border-crimson-hover'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isLiveNow ? 'bg-sand animate-pulse' : 'bg-slate-400'}`} />
                  {isLiveNow ? 'LIVE BROADCAST' : featured ? featured.status.toUpperCase() : 'NO ACTIVE MATCH'}
                </span>
              );
            })()}

            {/* Match Quick-Switcher Pills */}
            {allMatches.length > 1 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {allMatches.slice(0, 4).map((m) => {
                  const isSelected = (activeMatch?.id ?? (liveMatches[0] || allMatches[0])?.id) === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActiveMatch(m)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition cursor-pointer border ${
                        isSelected
                          ? 'bg-crimson/25 text-sand border-crimson/60'
                          : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      {m.team1ShortName} vs {m.team2ShortName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                const target = activeMatch || liveMatches[0];
                if (target) {
                  navigate(`/heroes/admin/scorer?matchId=${target.id}`);
                } else {
                  setShowStartMatch(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-crimson hover:bg-crimson-hover border border-crimson-hover text-sand font-bold text-xs font-mono shadow-sm transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-sand" />
              <span>Open Live Scorer</span>
            </button>
            {(activeMatch || liveMatches[0] || allMatches[0]) && (
              <button
                type="button"
                onClick={() => {
                  const target = activeMatch || liveMatches[0] || allMatches[0];
                  navigate(`/heroes/matches/${target.id}`);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs font-mono transition cursor-pointer"
              >
                Full Scorecard
              </button>
            )}
            <Link
              to="/heroes/matches"
              className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-sand font-bold text-xs font-mono transition"
            >
              All Matches →
            </Link>
          </div>
        </div>

        {/* Full-Width Broadcast Content */}
        {(() => {
          const m = activeMatch || liveMatches[0] || allMatches[0];
          if (!m) {
            return (
              <div className="py-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand mx-auto">
                  <Activity className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white font-display">No Active Live Match</h3>
                <p className="text-xs text-slate-400 font-mono max-w-md mx-auto">
                  There are no live or scheduled matches in this tournament yet. Schedule a fixture or launch the ball-by-ball scorer.
                </p>
                <button
                  type="button"
                  onClick={() => setShowStartMatch(true)}
                  className="px-4 py-2 rounded-xl bg-crimson hover:bg-crimson-hover border border-crimson-hover text-sand font-bold text-xs font-mono transition cursor-pointer"
                >
                  + Schedule First Match
                </button>
              </div>
            );
          }

          const isLiveNow = m.status === 'Live';
          const inn = featuredScorecard?.innings?.[featuredScorecard.innings.length - 1];
          const striker = featuredLiveState?.striker || inn?.battingPerformances?.find((b) => b.isNotOut);
          const nonStriker = featuredLiveState?.nonStriker || inn?.battingPerformances?.filter((b) => b.isNotOut && b.playerId !== striker?.playerId)[0];
          const bowler = featuredLiveState?.currentBowler || inn?.bowlingPerformances?.[inn.bowlingPerformances.length - 1];
          const recentBalls = featuredLiveState?.recentOverBalls || inn?.recentBalls || [];
          const crr = featuredLiveState?.currentRunRate ?? inn?.runRate ?? 0;
          const rrr = featuredLiveState?.requiredRunRate;

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-5">

              {/* COL 1: TEAM SCOREBOARD & MOMENTUM (lg:col-span-5) */}
              <div className="lg:col-span-5 p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between space-y-4">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span className="truncate">{m.tournamentName || activeTournament?.tournamentName || 'Tournament Match'} • {m.venue || 'Main Stadium'}</span>
                  <span className="text-sand font-bold shrink-0">{m.matchType || 'T20'}</span>
                </div>

                <div className="flex items-center justify-between gap-3 py-1">
                  <div className="flex items-center gap-3 min-w-0">
                    {renderTeamCrest(m.team1ShortName || 'T1', 'lg')}
                    <div className="min-w-0">
                      <span className="text-xs font-mono font-bold text-slate-300 block truncate">
                        {m.team1Name || m.team1ShortName}
                      </span>
                      <span className="text-xl sm:text-2xl font-black font-mono text-white block leading-tight">
                        {m.team1Score || (isLiveNow ? '0/0' : m.status)}
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-black text-slate-500 px-2 shrink-0">VS</span>

                  <div className="flex items-center gap-3 text-right min-w-0">
                    <div className="min-w-0">
                      <span className="text-xs font-mono font-bold text-sand block truncate">
                        {m.team2Name || m.team2ShortName}
                      </span>
                      <span className="text-xl sm:text-2xl font-black font-mono text-white block leading-tight">
                        {m.team2Score || (isLiveNow ? 'Yet to bat' : m.status)}
                      </span>
                    </div>
                    {renderTeamCrest(m.team2ShortName || 'T2', 'lg')}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">
                      CRR: <strong className="text-white">{Number(crr).toFixed(2)}</strong>
                      {rrr !== undefined && rrr > 0 && (
                        <> • RRR: <strong className="text-sand">{Number(rrr).toFixed(2)}</strong></>
                      )}
                    </span>
                    {featuredLiveState?.targetRuns && (
                      <span className="text-sand font-bold">Target: {featuredLiveState.targetRuns}</span>
                    )}
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden flex">
                    <div className="h-full bg-crimson w-1/2" />
                    <div className="h-full bg-sand w-1/2" />
                  </div>
                  <p className="text-xs font-mono font-bold text-sand text-center truncate">
                    {featuredLiveState?.statusSummary || m.liveMatchStatusText || m.resultSummary || (m.tossWinnerName ? `${m.tossWinnerName} won the toss (${m.tossDecision})` : `${m.team1ShortName} vs ${m.team2ShortName}`)}
                  </p>
                </div>
              </div>

              {/* COL 2: LIVE CREASE & BOWLER (lg:col-span-4) */}
              <div className="lg:col-span-4 p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    On Crease &amp; Bowling
                  </span>
                  <span className="text-[10px] text-sand font-bold">
                    {featuredLiveState?.battingTeamName || inn?.battingTeamName || m.team1ShortName}
                  </span>
                </div>

                {striker || nonStriker || bowler ? (
                  <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                    {striker && (
                      <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/80 border border-crimson/30">
                        <div className="min-w-0">
                          <span className="font-bold text-white truncate block">
                            {striker.playerName} <span className="text-sand">*</span>
                          </span>
                          <span className="text-[10px] text-slate-400">
                            4s: {striker.fours} • 6s: {striker.sixes} • SR: {Number(striker.strikeRate || 0).toFixed(1)}
                          </span>
                        </div>
                        <span className="text-sm font-black text-sand shrink-0">
                          {striker.runs} <span className="text-[11px] text-slate-400 font-normal">({striker.balls})</span>
                        </span>
                      </div>
                    )}

                    {nonStriker && (
                      <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/50 border border-slate-800/80">
                        <div className="min-w-0">
                          <span className="font-bold text-slate-200 truncate block">{nonStriker.playerName}</span>
                          <span className="text-[10px] text-slate-500">
                            4s: {nonStriker.fours} • 6s: {nonStriker.sixes}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-white shrink-0">
                          {nonStriker.runs} <span className="text-[11px] text-slate-400 font-normal">({nonStriker.balls})</span>
                        </span>
                      </div>
                    )}

                    {bowler && (
                      <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/50 border border-slate-800/80">
                        <div className="min-w-0">
                          <span className="font-bold text-slate-200 truncate block">
                            {bowler.playerName} <span className="text-[10px] text-slate-500">(Bowler)</span>
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Econ: {Number(bowler.economyRate || 0).toFixed(2)}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-white shrink-0">
                          {bowler.wickets}/{bowler.runsConceded} <span className="text-[11px] text-slate-400 font-normal">({bowler.overs} ov)</span>
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-4 text-slate-400 space-y-1.5">
                    <span className="text-xs font-bold text-slate-300">
                      {isLiveNow ? 'Waiting for opening ball...' : `Scheduled: ${new Date(m.matchDate).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}`}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {m.tossWinnerName ? `Toss: ${m.tossWinnerName} chose to ${m.tossDecision}` : 'Batter & bowler stats appear once play begins'}
                    </span>
                  </div>
                )}
              </div>

              {/* COL 3: RECENT OVER / BALL-BY-BALL (lg:col-span-3) */}
              <div className="lg:col-span-3 p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between space-y-3 font-mono">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Recent Balls
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {recentBalls.length > 0 ? `${recentBalls.length} balls` : 'Live Feed'}
                  </span>
                </div>

                {recentBalls.length > 0 ? (
                  <div className="flex flex-wrap gap-2 py-2">
                    {recentBalls.slice(-8).map((ball, bIdx) => {
                      const label = ball.isWicket
                        ? 'W'
                        : ball.ballDisplay || String(ball.runsScored);

                      const isBoundary = !ball.extraType && (ball.runsScored === 4 || ball.runsScored === 6);
                      const ballStyle = ball.isWicket
                        ? 'bg-crimson text-sand border-crimson-hover'
                        : isBoundary
                        ? 'bg-sand text-slate-950 border-sand'
                        : 'bg-slate-800 text-slate-200 border-slate-700';

                      return (
                        <span
                          key={ball.id || bIdx}
                          className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-black ${ballStyle}`}
                          title={ball.commentary || `Over ${ball.overNumber}.${ball.ballNumber}`}
                        >
                          {label}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-center py-4">
                    <span className="text-[11px] text-slate-500">
                      Ball-by-ball timeline updates automatically during live play.
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Status: <strong className="text-white">{m.status}</strong></span>
                  <button
                    type="button"
                    onClick={() => navigate(`/heroes/matches/${m.id}`)}
                    className="text-sand font-bold hover:underline cursor-pointer"
                  >
                    Match Center →
                  </button>
                </div>
              </div>

            </div>
          );
        })()}
      </div>

      {/* ========================================================================= */}
      {/* 4. LOWER BENTO ROW: AUCTION FLOOR (4) | STANDINGS (5) | ACTIVITY (3)     */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* CARD 1: LIVE AUCTION FLOOR (lg:col-span-4) */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl flex flex-col justify-between hover:border-crimson/40 transition">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <span className="text-xs font-mono font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Gavel className="w-4 h-4 text-sand" />
                Live Auction Floor
              </span>
              <span className="px-2 py-0.5 rounded-full bg-crimson/20 text-sand border border-crimson/40 text-[10px] font-mono font-bold">
                {isAuctionLive ? 'LIVE' : 'READY'}
              </span>
            </div>

            {isAuctionLive && liveState?.currentPlayer ? (
              <div className="mt-4 space-y-4">
                <div className="flex items-center gap-4">
                  <PlayerAvatar
                    name={(liveState.currentPlayer as any).fullName || (liveState.currentPlayer as any).displayName}
                    imageUrl={(liveState.currentPlayer as any).profileImage}
                    role={(liveState.currentPlayer as any).playingRole}
                    size="xl"
                    shape="rounded"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-black text-white text-base truncate font-display">
                        {(liveState.currentPlayer as any).displayName || (liveState.currentPlayer as any).fullName}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300 shrink-0">
                        {(liveState.currentPlayer as any).playingRole || 'Player'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-2.5">
                      <div>
                        <span className="text-[10px] text-slate-500 font-mono block">Base Price</span>
                        <span className="text-xs font-bold font-mono text-slate-300">
                          {formatCurrency(liveState.basePrice || (liveState.currentRegistration as any)?.basePrice || 0)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 font-mono block">Current Bid</span>
                        <span className="text-sm font-black font-mono text-sand">
                          {formatCurrency(liveState.currentBid || 0)}
                        </span>
                      </div>
                    </div>

                    {liveState.currentWinningTeamName && (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-crimson/20 border border-crimson/40 text-[11px] font-mono font-bold text-sand">
                        <span>Leading: {liveState.currentWinningTeamName}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-800/80 text-center font-mono">
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80">
                    <span className="text-[10px] text-slate-500 block">SOLD</span>
                    <strong className="text-xs font-bold text-white">{soldPlayersCount}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80">
                    <span className="text-[10px] text-slate-500 block">UNSOLD</span>
                    <strong className="text-xs font-bold text-slate-300">{unsoldPlayersCount}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80">
                    <span className="text-[10px] text-slate-500 block">POOL</span>
                    <strong className="text-xs font-bold text-white">{totalPlayersCount}</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80">
                    <span className="text-[10px] text-slate-500 block">DONE</span>
                    <strong className="text-xs font-bold text-sand">{auctionProgressPercent}%</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="text-xs font-mono font-bold text-white truncate">
                  {currentAuction?.name || 'SPL 2026 Mega Auction'}
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Player Pool:</span>
                    <strong className="text-white">{totalPlayersCount} Players</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Purse:</span>
                    <strong className="text-sand">{formatCurrency(totalPurseAllTeams)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Remaining:</span>
                    <strong className="text-white">{formatCurrency(remainingPurse)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Sold / Unsold:</span>
                    <strong className="text-slate-300">{soldPlayersCount} / {unsoldPlayersCount}</strong>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                    <span>Auction Progress</span>
                    <span className="text-sand font-bold">{auctionProgressPercent}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                    <div className="h-full bg-crimson rounded-full" style={{ width: `${auctionProgressPercent}%` }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-800/80">
            <Link
              to={`/auction/${selectedAuctionId}`}
              className="flex-1 py-2 px-3 rounded-xl bg-crimson hover:bg-crimson-hover border border-crimson-hover text-sand font-bold text-xs font-mono text-center shadow-sm transition flex items-center justify-center gap-1.5"
            >
              <span>Open Auction Floor</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/admin/players"
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs font-mono transition"
            >
              Pool
            </Link>
          </div>
        </div>

        {/* CARD 2: TOURNAMENT STANDINGS TABLE (lg:col-span-5) */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl flex flex-col justify-between hover:border-crimson/40 transition">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <span className="text-xs font-mono font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-sand" />
                Tournament Standings
              </span>
              <button
                type="button"
                onClick={() => setShowPointsTableModal(true)}
                className="text-[11px] font-mono font-bold text-sand hover:underline cursor-pointer"
              >
                Full Points Table →
              </button>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-xs font-mono text-left">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-800/80 text-[11px] uppercase">
                    <th className="py-2.5 pr-2 font-bold">Rank</th>
                    <th className="py-2.5 px-2 font-bold">Team</th>
                    <th className="py-2.5 px-2 text-center font-bold">P</th>
                    <th className="py-2.5 px-2 text-center font-bold">W</th>
                    <th className="py-2.5 px-2 text-center font-bold">L</th>
                    <th className="py-2.5 px-2 text-right font-bold">NRR</th>
                    <th className="py-2.5 pl-2 text-right font-bold">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {displayedPointsTable.slice(0, 6).map((row, idx) => (
                    <tr key={row.teamId || idx} className="hover:bg-slate-800/40 transition">
                      <td className="py-2.5 pr-2">
                        <span className="w-5 h-5 rounded-full bg-crimson/20 border border-crimson/40 text-sand flex items-center justify-center text-[10px] font-black">
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 font-bold text-white">
                        <div className="flex items-center gap-2">
                          {renderTeamCrest(row.shortName, 'sm')}
                          <span className="truncate max-w-[160px]">{row.teamName}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center text-slate-300 font-bold">{row.played}</td>
                      <td className="py-2.5 px-2 text-center text-slate-300">{row.won}</td>
                      <td className="py-2.5 px-2 text-center text-slate-400">{row.lost}</td>
                      <td className="py-2.5 px-2 text-right text-slate-400">
                        {row.netRunRate > 0 ? `+${row.netRunRate.toFixed(2)}` : row.netRunRate.toFixed(2)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-black text-sand">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* CARD 3: RECENT ACTIVITY & UPCOMING FIXTURES (lg:col-span-3) */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl flex flex-col justify-between hover:border-crimson/40 transition">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <span className="text-xs font-mono font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-sand" />
                Recent Activity &amp; Upcoming Fixtures
              </span>
              <span className="px-2 py-0.5 rounded-full bg-crimson/20 text-sand border border-crimson/40 text-[10px] font-mono font-bold">
                {tournamentProgressPercent}% Season
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              {/* Left Column: Timeline Activity */}
              <div className="space-y-3 font-mono text-xs border-l border-slate-800 pl-3.5">
                <div className="relative">
                  <span className="absolute -left-[19px] top-1 w-2.5 h-2.5 rounded-full bg-crimson border border-sand/60" />
                  <p className="text-white font-bold truncate">
                    {currentAuction?.name || 'SPL 2026 Auction'}
                  </p>
                  <span className="text-[10px] text-slate-400 block">
                    {totalPlayersCount} players in pool
                  </span>
                </div>

                {teams.length > 0 && (
                  <div className="relative">
                    <span className="absolute -left-[19px] top-1 w-2.5 h-2.5 rounded-full bg-sand" />
                    <p className="text-white font-bold truncate">
                      {teams[0]?.teamName} active
                    </p>
                    <span className="text-[10px] text-slate-400 block">
                      {teams[0]?.totalSquadCount || 0} squad players
                    </span>
                  </div>
                )}

                <div className="relative">
                  <span className="absolute -left-[19px] top-1 w-2.5 h-2.5 rounded-full bg-slate-600" />
                  <p className="text-slate-200 font-bold truncate">
                    {completedMatchesCount} matches completed
                  </p>
                  <span className="text-[10px] text-slate-400 block">
                    {remainingMatchesCount} fixtures remaining
                  </span>
                </div>
              </div>

              {/* Right Column: Upcoming Fixtures */}
              <div className="space-y-2.5">
                {upcomingMatches.length > 0 ? (
                  upcomingMatches.slice(0, 2).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => navigate(`/heroes/matches/${m.id}`)}
                      className="w-full p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-crimson/50 text-left transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-mono font-bold text-white">
                        <span>{m.team1ShortName} vs {m.team2ShortName}</span>
                        <ArrowRight className="w-3 h-3 text-sand" />
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                        {new Date(m.matchDate).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })} • {new Date(m.matchDate).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-center">
                    <Calendar className="w-5 h-5 text-slate-500 mx-auto mb-1" />
                    <span className="text-[11px] font-mono text-slate-400 block">No upcoming fixtures</span>
                    <button
                      type="button"
                      onClick={() => setShowStartMatch(true)}
                      className="mt-2 px-2.5 py-1 rounded-lg bg-crimson hover:bg-crimson-hover text-sand text-[10px] font-mono font-bold transition cursor-pointer"
                    >
                      + Schedule Match
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-3 mt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>Series Progress</span>
            <button
              type="button"
              onClick={() => setShowTournamentReport(true)}
              className="text-sand font-bold hover:underline cursor-pointer"
            >
              Series Report →
            </button>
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