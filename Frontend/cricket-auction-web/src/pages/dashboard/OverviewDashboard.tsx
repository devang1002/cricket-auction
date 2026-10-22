import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Trophy, 
  Gavel, 
  Users, 
  DollarSign, 
  Layers, 
  Activity, 
  Radio, 
  ArrowUpRight, 
  CheckCircle2, 
  Coins, 
  Sparkles, 
  TrendingUp, 
  Shield, 
  Clock, 
  ArrowRight, 
  Zap, 
  Award, 
  Filter,
  BarChart3,
  Calendar,
  ChevronRight,
  Flame,
  Target,
  Crown,
  Star,
  ChevronDown,
  Check,
  RefreshCw,
  Play
} from 'lucide-react';
import { auctionApi } from '../../api/auctionApi';
import { teamApi } from '../../api/teamApi';
import { playerApi } from '../../api/playerApi';
import { reportApi } from '../../api/reportApi';
import { biddingApi } from '../../api/biddingApi';
import { cricketApi } from '../../services/cricketHeroesApi';
import { 
  Team, 
  AuctionResult, 
  AuctionAnalytics, 
  LeaderboardSummary, 
  AuctionStatus, 
  Season, 
  Auction, 
  Player,
  PlayerType,
  LiveAuctionState
} from '../../types';
import { 
  Match, 
  LiveMatchState, 
  Tournament, 
  PointsTableItem, 
  TournamentReport, 
  ScorecardDetail,
  BallByBall
} from '../../types/cricketHeroes';
import { formatCurrency, formatPlayerType, formatDate } from '../../utils/formatters';
import { useAuth } from '../../contexts/AuthContext';
import { StartMatchModal } from '../../components/heroes/StartMatchModal';
import { TournamentReportModal } from '../../components/heroes/TournamentReportModal';
import { TournamentPointsTableModal } from '../../components/heroes/TournamentPointsTableModal';

export const OverviewDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, hasAdminPrivileges, isSuperAdmin, isAdmin, isAuctioneer } = useAuth();
  const isOrganizer = hasAdminPrivileges || isAuctioneer;
  
  // Auction State
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | 'all'>('all');
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(2);
  const [hideCompleted, setHideCompleted] = useState<boolean>(true);
  
  const [teams, setTeams] = useState<Team[]>([]);
  const [results, setResults] = useState<AuctionResult[]>([]);
  const [analytics, setAnalytics] = useState<AuctionAnalytics | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardSummary | null>(null);
  const [liveState, setLiveState] = useState<LiveAuctionState | null>(null);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [resultsTab, setResultsTab] = useState<'sold' | 'all' | 'top'>('sold');

  // CricketHeroes Match Engine State
  const [matches, setMatches] = useState<Match[]>([]);
  const [activeMatchIndex, setActiveMatchIndex] = useState<number>(0);
  const [featuredScorecard, setFeaturedScorecard] = useState<ScorecardDetail | null>(null);
  const [featuredLiveState, setFeaturedLiveState] = useState<LiveMatchState | null>(null);
  const [pointsTable, setPointsTable] = useState<PointsTableItem[]>([]);
  const [tournamentReport, setTournamentReport] = useState<TournamentReport | null>(null);

  // Modals
  const [showStartMatch, setShowStartMatch] = useState<boolean>(false);
  const [showTournamentReport, setShowTournamentReport] = useState<boolean>(false);
  const [showPointsTable, setShowPointsTable] = useState<boolean>(false);

  const isAuctionCompleted = (status: any) => {
    return status === AuctionStatus.Completed || status === 8 || status === 'Completed';
  };

  // 1. Load Seasons, Auctions, and Tournaments initially
  useEffect(() => {
    const initLeagues = async () => {
      try {
        const [seasonsData, auctionsData] = await Promise.all([
          auctionApi.getSeasons().catch(() => []),
          auctionApi.getAuctions().catch(() => [])
        ]);

        const sList = Array.isArray(seasonsData) ? seasonsData : [];
        const aList = Array.isArray(auctionsData) ? auctionsData : [];
        setSeasons(sList);
        setAuctions(aList);

        if (aList.length > 0) {
          const activeOnly = aList.filter(a => !isAuctionCompleted(a.status));
          const defaultList = activeOnly.length > 0 ? activeOnly : aList;
          const liveOrActive = defaultList.find(a => (a.status as any) === AuctionStatus.Live || (a.status as any) === 6 || (a.status as any) === 'Live') || defaultList[0];
          if (liveOrActive) {
            setSelectedAuctionId(liveOrActive.id);
            setSelectedSeasonId(liveOrActive.seasonId || 'all');
          }
        }
      } catch (err) {
        console.error('Failed to init seasons/auctions:', err);
      }
    };
    initLeagues();
  }, []);

  // 2. Fetch Auction Metrics & CricketHeroes Matches
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const seasonParam = selectedSeasonId === 'all' ? undefined : Number(selectedSeasonId);
        const [
          teamsData, 
          resultsData, 
          analyticsData, 
          leaderboardData, 
          liveData, 
          playersData, 
          matchesRes, 
          reportRes,
          pointsRes
        ] = await Promise.all([
          teamApi.getTeams(seasonParam).catch(() => []),
          biddingApi.getAuctionResults(selectedAuctionId).catch(() => []),
          reportApi.getAuctionAnalytics(selectedAuctionId).catch(() => null),
          reportApi.getLeaderboard(selectedAuctionId).catch(() => null),
          biddingApi.getLiveState(selectedAuctionId).catch(() => null),
          playerApi.getPlayers({ pageSize: 100 }).catch(() => null),
          cricketApi.getMatches({ pageSize: 10 }).catch(() => null),
          cricketApi.getTournamentReport(1).catch(() => null),
          cricketApi.getPointsTable(1).catch(() => null),
        ]);

        setTeams(Array.isArray(teamsData) ? teamsData : []);
        setResults(Array.isArray(resultsData) ? resultsData : []);
        setAnalytics(analyticsData);
        setLeaderboard(leaderboardData);
        setLiveState(liveData);
        setAllPlayers(playersData?.items || []);

        if (matchesRes?.data?.success && matchesRes.data.data?.items) {
          const loadedMatches = matchesRes.data.data.items;
          setMatches(loadedMatches);
          // Default to live match if available, otherwise latest completed/scheduled match
          const liveIndex = loadedMatches.findIndex((m: Match) => m.status === 'Live');
          setActiveMatchIndex(liveIndex !== -1 ? liveIndex : 0);
        }

        if (reportRes?.data?.success && reportRes.data.data) {
          setTournamentReport(reportRes.data.data);
        }
        if (pointsRes?.data?.success && pointsRes.data.data) {
          setPointsTable(pointsRes.data.data);
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    if (selectedAuctionId) {
      fetchDashboardData();
    }
  }, [selectedAuctionId, selectedSeasonId]);

  // 3. Fetch detailed scorecard & live state for the featured match
  const activeMatch = matches[activeMatchIndex] || null;
  useEffect(() => {
    if (!activeMatch) {
      setFeaturedScorecard(null);
      setFeaturedLiveState(null);
      return;
    }

    // Fetch full scorecard
    cricketApi.getMatchScorecard(activeMatch.id)
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          setFeaturedScorecard(res.data.data);
        }
      })
      .catch(() => setFeaturedScorecard(null));

    // If match is Live, fetch live match state
    if (activeMatch.status === 'Live') {
      cricketApi.getLiveState(activeMatch.id)
        .then((res) => {
          if (res.data?.success && res.data?.data) {
            setFeaturedLiveState(res.data.data);
          }
        })
        .catch(() => setFeaturedLiveState(null));
    } else {
      setFeaturedLiveState(null);
    }
  }, [activeMatch?.id, activeMatch?.status]);

  // Completed auction helpers
  const completedAuctionsCount = auctions.filter(a => isAuctionCompleted(a.status)).length;
  const visibleAuctions = hideCompleted 
    ? auctions.filter(a => !isAuctionCompleted(a.status)) 
    : auctions;

  const currentAuction = auctions.find(a => a.id === selectedAuctionId) || visibleAuctions[0] || auctions[0];
  const isCurrentAuctionCompleted = currentAuction ? isAuctionCompleted(currentAuction.status) : false;

  const isAuctionLive = Boolean(
    liveState?.status === AuctionStatus.Live || 
    (liveState?.status as any) === 6 || 
    (liveState?.status as any) === 'Live' ||
    (currentAuction?.status as any) === AuctionStatus.Live ||
    (currentAuction?.status as any) === 6 ||
    (currentAuction?.status as any) === 'Live'
  );

  // Filtered recent results
  const soldResults = results.filter(r => (r.resultType as any) === 2 || (r.resultType as any) === 'Sold' || (r.winningTeamName));
  const topDeals = [...soldResults].sort((a, b) => (b.finalPrice || b.basePrice || 0) - (a.finalPrice || a.basePrice || 0));
  const displayResults = resultsTab === 'top' ? topDeals.slice(0, 5) : resultsTab === 'sold' ? soldResults.slice(0, 5) : results.slice(0, 5);

  // Player pool role distribution
  const batsmenCount = allPlayers.filter(p => p.playerType === PlayerType.Batsman).length;
  const bowlersCount = allPlayers.filter(p => p.playerType === PlayerType.Bowler).length;
  const allRoundersCount = allPlayers.filter(p => p.playerType === PlayerType.AllRounder).length;
  const wkCount = allPlayers.filter(p => p.playerType === PlayerType.WicketKeeper || p.isWicketKeeper).length;
  const overseasCount = allPlayers.filter(p => p.isOverseas).length;
  const domesticCount = allPlayers.filter(p => !p.isOverseas).length;

  // Calculate total spent & total purse
  const totalPurseAllTeams = teams.reduce((acc, t) => acc + (t.initialPurse || 1000000000), 0);
  const totalSpentAllTeams = teams.reduce((acc, t) => acc + (t.spentAmount || 0), 0);
  const purseSpentPercent = totalPurseAllTeams > 0 ? Math.round((totalSpentAllTeams / totalPurseAllTeams) * 100) : 0;

  // Extract innings score details if available from featured scorecard
  const inn1 = featuredScorecard?.innings?.find(i => i.inningsNumber === 1);
  const inn2 = featuredScorecard?.innings?.find(i => i.inningsNumber === 2);

  // Sorted recent balls for the live delivery strip
  const recentBallsList = featuredLiveState?.recentOverBalls
    ? [...featuredLiveState.recentOverBalls].sort((a, b) => a.id - b.id)
    : [];
  // Grab the last 6 balls bowled in the current innings
  const currentOverBalls = recentBallsList.slice(-6);
  const currentOverRuns = currentOverBalls.reduce((acc, b) => acc + (b.runsScored || 0) + (b.extras || 0), 0);
  const currentOverWickets = currentOverBalls.filter(b => b.isWicket).length;

  // Tournament aggregate statistics
  const completedMatchesCount = tournamentReport?.completedMatches ?? matches.filter(m => m.status === 'Completed').length;
  const totalMatchesCount = tournamentReport?.totalMatches ?? matches.length;
  const matchProgressPercent = totalMatchesCount > 0 ? Math.round((completedMatchesCount / totalMatchesCount) * 100) : 0;
  const totalRunsScored = tournamentReport?.totalRunsScored ?? 0;

  // Ball badge color-coded renderer (IPLT20 / Cricbuzz style)
  const renderBallBadge = (ball: BallByBall, index: number) => {
    let badgeClass = 'bg-slate-800 text-slate-300 border-slate-700';
    let text = ball.ballDisplay || `${ball.runsScored}`;

    if (ball.isWicket) {
      badgeClass = 'bg-gradient-to-br from-rose-500 to-red-600 text-white border-rose-400 shadow-md shadow-rose-500/40 font-black animate-pulse';
      text = 'W';
    } else if (ball.runsScored === 6) {
      badgeClass = 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white border-purple-400 shadow-md shadow-purple-500/40 font-black';
      text = '6';
    } else if (ball.runsScored === 4) {
      badgeClass = 'bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 border-emerald-300 shadow-md shadow-emerald-500/40 font-black';
      text = '4';
    } else if (ball.runsScored === 0 && !ball.extras) {
      badgeClass = 'bg-slate-900/90 text-slate-500 border-slate-800 font-bold';
      text = '•';
    } else if (ball.extras > 0) {
      badgeClass = 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold';
      text = ball.ballDisplay || `${ball.runsScored + ball.extras}`;
    } else if (ball.runsScored > 0) {
      badgeClass = 'bg-teal-500/15 text-teal-300 border-teal-500/30 font-bold';
      text = `${ball.runsScored}`;
    }

    return (
      <span
        key={ball.id || index}
        title={`${ball.batsmanName || 'Batter'} vs ${ball.bowlerName || 'Bowler'}: ${ball.commentary || ball.ballDisplay || `${ball.runsScored} runs`}`}
        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center text-xs font-mono transition-transform hover:scale-110 cursor-default select-none ${badgeClass}`}
      >
        {text}
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-16">
      
      {/* 1. TOP CHAMPIONSHIP COMMAND & TOURNAMENT ECOSYSTEM BAR */}
      <div className="glass-panel p-4 sm:p-5 rounded-[28px] border border-white/10 bg-gradient-to-r from-slate-950 via-slate-900/95 to-slate-950 shadow-2xl flex flex-wrap items-center justify-between gap-4 backdrop-blur-2xl">
        
        {/* Left: Tournament Identity & Styled League Switcher */}
        <div className="flex items-center space-x-3.5 flex-wrap gap-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 p-0.5 shadow-xl shadow-amber-500/20 flex items-center justify-center text-slate-950 font-black shrink-0">
            <Trophy className="w-6 h-6 drop-shadow-sm" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                TOURNAMENT ECOSYSTEM
              </span>
              {completedAuctionsCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const nextHide = !hideCompleted;
                    setHideCompleted(nextHide);
                    if (nextHide && isAuctionCompleted(currentAuction?.status)) {
                      const firstActive = auctions.find(a => !isAuctionCompleted(a.status));
                      if (firstActive) {
                        setSelectedAuctionId(firstActive.id);
                        setSelectedSeasonId(firstActive.seasonId || 'all');
                      }
                    }
                  }}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono transition flex items-center gap-1 border cursor-pointer ${
                    hideCompleted
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                      : 'bg-white/10 border-white/15 text-slate-300 hover:text-white'
                  }`}
                >
                  <Filter className="w-2.5 h-2.5" />
                  <span>{hideCompleted ? 'Active Only' : `All (${completedAuctionsCount} Done)`}</span>
                </button>
              )}
            </div>

            {/* Custom Styled Select Pill */}
            <div className="relative inline-flex items-center mt-1">
              <select
                value={selectedAuctionId}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setSelectedAuctionId(id);
                  const matchedAuction = auctions.find(a => a.id === id);
                  if (matchedAuction) {
                    setSelectedSeasonId(matchedAuction.seasonId || 'all');
                  }
                }}
                className="appearance-none bg-slate-900/90 hover:bg-slate-850 text-white font-black text-xs sm:text-sm pl-3.5 pr-8 py-1.5 rounded-xl border border-white/20 hover:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/50 font-display cursor-pointer shadow-inner transition max-w-[260px] sm:max-w-md truncate"
              >
                {visibleAuctions.length > 0 ? (
                  visibleAuctions.map((a) => (
                    <option key={a.id} value={a.id} className="bg-slate-950 text-white">
                      {isAuctionCompleted(a.status) ? '🏁 [Concluded] ' : '🏏 '}
                      {a.name} ({a.seasonName || 'Premier League'})
                    </option>
                  ))
                ) : (
                  <option value={selectedAuctionId} className="bg-slate-950 text-white">🏁 All Auctions Completed ({auctions[0]?.name || 'Tournament'})</option>
                )}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Right: Modern Quick Command Actions */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowStartMatch(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>Start Match</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTournamentReport(true)}
            className="px-4 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-amber-500/30 hover:border-amber-400/60 text-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-black/40 active:scale-95 transition cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Series Report</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPointsTable(true)}
            className="px-4 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-teal-500/30 hover:border-teal-400/60 text-teal-300 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-black/40 active:scale-95 transition cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 text-teal-400" />
            <span>Standings Table</span>
          </button>

          {isAuctionLive ? (
            <Link
              to={`/auction/${selectedAuctionId}`}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white font-black text-xs flex items-center gap-1.5 animate-pulse shadow-lg shadow-rose-900/40 transition hover:brightness-110"
            >
              <Radio className="w-3.5 h-3.5 text-white" />
              <span>Auction Warroom</span>
            </Link>
          ) : (
            <Link
              to={`/auction/${selectedAuctionId}`}
              className="px-4 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/20 hover:border-amber-400/50 text-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-md transition"
            >
              <Gavel className="w-3.5 h-3.5 text-amber-400" />
              <span>Auction Floor</span>
            </Link>
          )}
        </div>
      </div>

      {/* 2. PREMIER LIVE MATCH CENTER & BROADCAST SCORECARD ARENA */}
      <div className="relative rounded-[32px] p-6 sm:p-7 overflow-hidden glass-panel border border-teal-500/30 bg-gradient-to-br from-[#070e1b] via-[#091527] to-[#041a22] shadow-2xl space-y-5">
        
        {/* Ambient Stadium Lighting Mesh */}
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-96 h-96 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-16 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-40 bg-indigo-500/5 blur-3xl pointer-events-none" />

        {/* Top Header Row of Match Center */}
        <div className="flex flex-wrap items-center justify-between gap-3 relative z-10 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shadow-md shadow-rose-500/20 shrink-0">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-white font-display tracking-wide">
                  Live Match Center & Broadcast Scorecard
                </h2>
                {activeMatch?.status === 'Live' ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-black uppercase tracking-wider animate-pulse font-mono flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                    LIVE BROADCAST
                  </span>
                ) : activeMatch?.status === 'Completed' ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3" />
                    COMPLETED RESULT
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800/90 text-slate-300 border border-slate-700 text-[10px] font-bold uppercase font-mono">
                    UPCOMING ENCOUNTER
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 font-mono">
                <span>📍 {activeMatch ? `${activeMatch.venue || 'Local Stadium'} • ${activeMatch.matchType} • ${activeMatch.tournamentName || 'Tournament Series'}` : 'Live CricketHeroes ball-by-ball scoreboard'}</span>
              </p>
            </div>
          </div>

          {/* Horizontal Match Switcher Ribbon */}
          {matches.length > 1 && (
            <div className="flex items-center gap-1.5 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800/80 text-xs font-mono overflow-x-auto max-w-full shadow-inner">
              {matches.slice(0, 5).map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMatchIndex(idx)}
                  className={`px-3 py-1.5 rounded-xl transition flex items-center gap-2 cursor-pointer whitespace-nowrap text-xs ${
                    activeMatchIndex === idx
                      ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 font-black shadow-md shadow-teal-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${m.status === 'Live' ? 'bg-rose-500 animate-pulse' : m.status === 'Completed' ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                  <span>{m.team1ShortName || m.team1Name?.slice(0, 3)} vs {m.team2ShortName || m.team2Name?.slice(0, 3)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Featured Match Scoreboard Body */}
        {activeMatch ? (
          <div className="space-y-4 relative z-10">
            {/* Teams Duel Arena Face-Off */}
            <div className="relative overflow-hidden rounded-3xl bg-slate-950/85 border border-slate-800/90 p-5 sm:p-7 shadow-2xl">
              
              {/* Subtle Stadium Light Bars in Background */}
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(20,184,166,0.15),rgba(255,255,255,0))] pointer-events-none" />

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center relative z-10">
                
                {/* Team 1 (Batting / Host) */}
                <div className="md:col-span-5 flex items-center justify-between md:justify-start gap-4">
                  <div className="flex items-center gap-3.5">
                    {activeMatch.team1Logo ? (
                      <div className="relative">
                        <img
                          src={activeMatch.team1Logo}
                          alt={activeMatch.team1Name}
                          className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl object-cover bg-slate-900 border-2 border-teal-500/40 shadow-xl shadow-teal-500/10 p-0.5"
                        />
                        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-teal-500 text-slate-950 font-black text-[9px] flex items-center justify-center font-mono shadow">
                          T1
                        </span>
                      </div>
                    ) : (
                      <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-teal-500/10 border-2 border-teal-500/30 flex items-center justify-center font-black text-teal-300 text-lg font-mono shadow-lg">
                        {activeMatch.team1ShortName || activeMatch.team1Name.slice(0, 3)}
                      </div>
                    )}
                    <div>
                      <h3 className="font-black text-white text-base sm:text-xl leading-tight font-display tracking-tight">
                        {activeMatch.team1Name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="px-2 py-0.5 rounded-md bg-teal-500/15 border border-teal-500/30 text-teal-300 font-mono text-[11px] font-bold">
                          {activeMatch.team1ShortName}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono uppercase">1st Innings</span>
                      </div>
                    </div>
                  </div>

                  {/* Team 1 Big Digital Score */}
                  <div className="text-right md:ml-auto font-mono">
                    <div className="text-2xl sm:text-4xl font-black text-white tracking-tight drop-shadow-md">
                      {inn1 ? `${inn1.totalRuns}/${inn1.wickets}` : activeMatch.team1ScoreSummary || '—'}
                    </div>
                    <div className="text-xs text-teal-400/90 font-bold mt-0.5 flex items-center justify-end gap-1.5">
                      <span>{inn1 ? `(${inn1.overs} ov)` : 'Innings 1'}</span>
                      {inn1 && inn1.overs > 0 && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-teal-950/60 border border-teal-500/30 text-teal-300">
                          CRR {(inn1.totalRuns / inn1.overs).toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Center Pillar: VS & Dynamic Status Beacon */}
                <div className="md:col-span-2 text-center py-2 md:py-0 border-y md:border-y-0 md:border-x border-slate-800/80 px-3">
                  <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-900 border border-slate-700 text-amber-400 text-xs font-black font-mono shadow-inner">
                    VS
                  </div>
                  <div className="mt-2">
                    {activeMatch.resultSummary ? (
                      <span className="inline-block px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-black uppercase font-mono shadow-sm">
                        {activeMatch.resultSummary}
                      </span>
                    ) : activeMatch.status === 'Live' ? (
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-black font-mono animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                          LIVE BALLS
                        </span>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {featuredLiveState ? `CRR ${featuredLiveState.currentRunRate}` : 'Match In Progress'}
                        </div>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-mono block">Scheduled</span>
                    )}
                  </div>
                </div>

                {/* Team 2 (Bowling / Challenger) */}
                <div className="md:col-span-5 flex items-center justify-between md:justify-end gap-4">
                  {/* Team 2 Score */}
                  <div className="text-left md:mr-auto font-mono order-2 md:order-1">
                    <div className="text-2xl sm:text-4xl font-black text-white/90 tracking-tight drop-shadow-md">
                      {inn2 ? `${inn2.totalRuns}/${inn2.wickets}` : activeMatch.team2ScoreSummary || '—'}
                    </div>
                    <div className="text-xs text-slate-400 font-bold mt-0.5">
                      {inn2 ? `(${inn2.overs} ov)` : 'Innings 2'}
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5 order-1 md:order-2">
                    <div className="text-right">
                      <h3 className="font-black text-white text-base sm:text-xl leading-tight font-display tracking-tight">
                        {activeMatch.team2Name}
                      </h3>
                      <div className="flex items-center justify-end gap-1.5 mt-1">
                        <span className="text-[10px] text-slate-400 font-mono uppercase">Challenger</span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[11px] font-bold">
                          {activeMatch.team2ShortName}
                        </span>
                      </div>
                    </div>
                    {activeMatch.team2Logo ? (
                      <div className="relative">
                        <img
                          src={activeMatch.team2Logo}
                          alt={activeMatch.team2Name}
                          className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl object-cover bg-slate-900 border-2 border-amber-500/40 shadow-xl shadow-amber-500/10 p-0.5"
                        />
                        <span className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-black text-[9px] flex items-center justify-center font-mono shadow">
                          T2
                        </span>
                      </div>
                    ) : (
                      <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-amber-500/10 border-2 border-amber-500/30 flex items-center justify-center font-black text-amber-300 text-lg font-mono shadow-lg">
                        {activeMatch.team2ShortName || activeMatch.team2Name.slice(0, 3)}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>

            {/* This Over Deliveries Strip (Broadcast Ticker) */}
            {featuredLiveState && (
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800/80 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-inner">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                    <Activity className="w-4 h-4 text-teal-400" />
                    <span>THIS OVER:</span>
                  </div>
                  
                  {/* Balls Strip */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {currentOverBalls.length > 0 ? (
                      currentOverBalls.map((ball, idx) => renderBallBadge(ball, idx))
                    ) : (
                      <span className="text-xs text-slate-500 font-mono">No balls recorded in current over yet</span>
                    )}
                  </div>

                  {currentOverBalls.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-300 font-mono text-xs font-bold">
                      = {currentOverRuns} runs {currentOverWickets > 0 ? `• ${currentOverWickets} wkt` : ''}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 font-mono text-xs ml-auto">
                  <span className="text-slate-400">Current Run Rate:</span>
                  <span className="font-black text-teal-400 bg-teal-950/40 px-2 py-0.5 rounded-lg border border-teal-500/30">
                    CRR {featuredLiveState.currentRunRate}
                  </span>
                  {featuredLiveState.targetRuns && (
                    <span className="font-black text-amber-400 bg-amber-950/40 px-2 py-0.5 rounded-lg border border-amber-500/30">
                      Req: {featuredLiveState.requiredRunRate || '—'}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Live Crease / Match Performance Sub-panel */}
            {(featuredLiveState || featuredScorecard) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                {/* Batting Crease Spotlight */}
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800/90 space-y-2.5 shadow-md">
                  <div className="flex items-center justify-between text-slate-400 pb-2 border-b border-slate-800/80">
                    <span className="font-bold flex items-center gap-1.5 text-white">
                      🏏 Active Batting Crease
                    </span>
                    <span className="text-[10px] text-teal-400 font-bold bg-teal-950/30 px-2 py-0.5 rounded-full border border-teal-500/20">
                      {featuredLiveState ? `CRR: ${featuredLiveState.currentRunRate}` : 'Innings Highlights'}
                    </span>
                  </div>
                  {featuredLiveState?.striker ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-white font-bold bg-slate-900/60 p-2 rounded-xl border border-teal-500/20">
                        <span className="flex items-center gap-1.5 text-teal-300">
                          <Star className="w-3.5 h-3.5 fill-teal-400 text-teal-400" />
                          <span>{featuredLiveState.striker.playerName || 'Striker'}*</span>
                        </span>
                        <span className="text-emerald-400 font-black">
                          {featuredLiveState.striker.runs} <span className="text-slate-400 font-normal">({featuredLiveState.striker.balls}b)</span> • SR {featuredLiveState.striker.strikeRate}
                        </span>
                      </div>
                      {featuredLiveState.nonStriker && (
                        <div className="flex items-center justify-between text-slate-300 px-2 py-1">
                          <span className="text-slate-400">{featuredLiveState.nonStriker.playerName || 'Non-Striker'}</span>
                          <span className="text-slate-300">
                            {featuredLiveState.nonStriker.runs} <span className="text-slate-500 font-normal">({featuredLiveState.nonStriker.balls}b)</span> • SR {featuredLiveState.nonStriker.strikeRate}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : inn1?.battingPerformances && inn1.battingPerformances.length > 0 ? (
                    <div className="space-y-1.5">
                      {inn1.battingPerformances.slice(0, 2).map((b) => (
                        <div key={b.id} className="flex items-center justify-between text-slate-200 p-1.5 rounded-lg hover:bg-slate-900/40">
                          <span className="font-semibold text-white">{b.playerName || 'Batsman'}</span>
                          <span className="text-teal-300 font-bold">{b.runs} runs ({b.balls}b, {b.fours}x4, {b.sixes}x6)</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-500 py-1 font-mono">Batting records syncing with engine...</div>
                  )}
                </div>

                {/* Bowling Crease Spotlight */}
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800/90 space-y-2.5 shadow-md">
                  <div className="flex items-center justify-between text-slate-400 pb-2 border-b border-slate-800/80">
                    <span className="font-bold flex items-center gap-1.5 text-white">
                      🎯 Bowling Attack
                    </span>
                    <span className="text-[10px] text-purple-400 font-bold bg-purple-950/30 px-2 py-0.5 rounded-full border border-purple-500/20">
                      Wickets & Economy
                    </span>
                  </div>
                  {featuredLiveState?.currentBowler ? (
                    <div className="bg-slate-900/60 p-2 rounded-xl border border-purple-500/20">
                      <div className="flex items-center justify-between text-white font-bold">
                        <span className="flex items-center gap-1.5 text-purple-300">
                          <Zap className="w-3.5 h-3.5 text-purple-400 fill-purple-400" />
                          <span>{featuredLiveState.currentBowler.playerName || 'Bowler'}</span>
                        </span>
                        <span className="text-purple-300 font-black">
                          {featuredLiveState.currentBowler.wickets} wkts <span className="text-slate-400 font-normal">({featuredLiveState.currentBowler.overs} ov)</span>
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
                        <span>Runs Conceded: {featuredLiveState.currentBowler.runsConceded || 0}</span>
                        <span className="text-purple-400 font-mono">Econ: {featuredLiveState.currentBowler.economyRate}</span>
                      </div>
                    </div>
                  ) : inn1?.bowlingPerformances && inn1.bowlingPerformances.length > 0 ? (
                    <div className="space-y-1.5">
                      {inn1.bowlingPerformances.slice(0, 2).map((bw) => (
                        <div key={bw.id} className="flex items-center justify-between text-slate-200 p-1.5 rounded-lg hover:bg-slate-900/40">
                          <span className="font-semibold text-white">{bw.playerName || 'Bowler'}</span>
                          <span className="text-purple-300 font-bold">{bw.wickets} wkts • {bw.overs} ov • Econ: {bw.economyRate}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-500 py-1 font-mono">Bowling spell syncing with engine...</div>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Actions Row for Active Match */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <Link
                  to={`/heroes/admin/scorer?matchId=${activeMatch.id}`}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-teal-500/25 transition active:scale-95 cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5 animate-pulse text-slate-950" />
                  <span>Launch Live Scorer Keypad</span>
                </Link>

                <Link
                  to={`/heroes/matches/${activeMatch.id}`}
                  className="px-4 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-sm"
                >
                  <span>Full Scorecard & Stats</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </Link>
              </div>

              <Link
                to="/heroes/matches"
                className="text-xs text-teal-400 hover:text-teal-300 font-bold font-mono flex items-center gap-1 transition"
              >
                <span>View All Match Fixtures ({matches.length})</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 rounded-3xl bg-slate-950/60 border border-dashed border-slate-800 space-y-3">
            <Calendar className="w-12 h-12 text-slate-600 mx-auto" />
            <h4 className="text-sm font-bold text-white">No Matches Scheduled Yet</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Schedule or start a tournament match to activate real-time ball-by-ball scoreboards and standings calculations!
            </p>
            <button
              type="button"
              onClick={() => setShowStartMatch(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 active:scale-95 transition cursor-pointer"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>Start First Match</span>
            </button>
          </div>
        )}

      </div>

      {/* 3. EXECUTIVE SERIES & AUCTION KPI RADAR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: Tournament Match Encounters */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-teal-500/10 via-slate-900/90 to-slate-950 p-5 shadow-xl hover:border-teal-500/40 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-teal-400 font-mono uppercase tracking-wider">
              TOURNAMENT PROGRESS
            </span>
            <div className="w-10 h-10 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-300 group-hover:scale-110 transition shadow-inner">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-white font-display mt-2">
            {completedMatchesCount}
            <span className="text-xs font-normal text-slate-400 ml-1.5">/ {totalMatchesCount} Matches</span>
          </div>
          {/* Progress bar */}
          <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800 mt-2.5">
            <div
              className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-teal-500 to-emerald-400"
              style={{ width: `${Math.max(5, Math.min(100, matchProgressPercent))}%` }}
            />
          </div>
          <p className="text-xs text-teal-300/80 mt-2 font-mono flex items-center justify-between">
            <span>{totalRunsScored} Total Runs</span>
            <span>{matchProgressPercent}% Done</span>
          </p>
        </div>

        {/* KPI 2: Orange Cap (Leading Run Scorer) */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-orange-500/15 via-slate-900/90 to-slate-950 p-5 shadow-xl hover:border-orange-500/40 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-orange-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
              <span>🟠</span> ORANGE CAP
            </span>
            <div className="w-10 h-10 rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 group-hover:scale-110 transition shadow-inner">
              <Flame className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-orange-400 font-display mt-2 truncate">
            {tournamentReport?.leadingRunScorer?.playerName || 'Leaderboard TBD'}
          </div>
          <div className="mt-2.5">
            <span className="px-2 py-0.5 rounded-md bg-orange-500/10 border border-orange-500/20 text-orange-300 text-[10px] font-bold font-mono uppercase">
              Leading Run Scorer
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-2 font-mono truncate">
            {tournamentReport?.leadingRunScorer ? `${tournamentReport.leadingRunScorer.runs} Runs (SR ${tournamentReport.leadingRunScorer.strikeRate})` : 'Awaiting tournament matches'}
          </p>
        </div>

        {/* KPI 3: Purple Cap (Leading Wicket Taker) */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-purple-500/15 via-slate-900/90 to-slate-950 p-5 shadow-xl hover:border-purple-500/40 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-purple-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
              <span>🟣</span> PURPLE CAP
            </span>
            <div className="w-10 h-10 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-110 transition shadow-inner">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-400 font-display mt-2 truncate">
            {tournamentReport?.leadingWicketTaker?.playerName || 'Leaderboard TBD'}
          </div>
          <div className="mt-2.5">
            <span className="px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/20 text-purple-300 text-[10px] font-bold font-mono uppercase">
              Leading Wicket Taker
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-2 font-mono truncate">
            {tournamentReport?.leadingWicketTaker ? `${tournamentReport.leadingWicketTaker.wickets} Wkts (Econ ${tournamentReport.leadingWicketTaker.economy})` : 'Awaiting tournament matches'}
          </p>
        </div>

        {/* KPI 4: Purse Deployment */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-emerald-500/15 via-slate-900/90 to-slate-950 p-5 shadow-xl hover:border-emerald-500/40 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-emerald-400 font-mono uppercase tracking-wider">
              PURSE DEPLOYED
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition shadow-inner">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-400 font-display mt-2">
            {formatCurrency(totalSpentAllTeams)}
          </div>
          {/* Progress bar */}
          <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800 mt-2.5">
            <div
              className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-emerald-500 to-teal-400"
              style={{ width: `${Math.max(5, Math.min(100, purseSpentPercent))}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 mt-2 font-mono flex items-center justify-between">
            <span>{purseSpentPercent}% Spent</span>
            <span>Pool {formatCurrency(totalPurseAllTeams)}</span>
          </p>
        </div>

      </div>

      {/* 4. MAIN ANALYTICS & STANDINGS SECTION (TWO-COLUMN DASHBOARD) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (7 cols): Standings Table & Franchise Purse Health */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-7 border border-slate-800/90 bg-slate-900/80 shadow-2xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base sm:text-lg font-black text-white font-display flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-400" />
                Tournament Standings & Team Purse Health
              </h3>
              <p className="text-xs text-slate-400">Live rankings, playoff qualification zone, and franchise budget utilization</p>
            </div>
            <button
              type="button"
              onClick={() => setShowPointsTable(true)}
              className="text-xs text-teal-400 hover:text-teal-300 font-bold flex items-center gap-1 font-mono cursor-pointer transition hover:translate-x-0.5"
            >
              <span>Full Standings</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mini Points Table */}
          {pointsTable.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-800/90 bg-slate-950/80 shadow-inner">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/95 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3 text-center w-12">Pos</th>
                    <th className="p-3">Franchise</th>
                    <th className="p-3 text-center">P</th>
                    <th className="p-3 text-center text-teal-400 font-bold">W</th>
                    <th className="p-3 text-center text-rose-400">L</th>
                    <th className="p-3 text-center font-black text-teal-300 bg-teal-950/30">PTS</th>
                    <th className="p-3 text-right">NRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                  {pointsTable.slice(0, 5).map((pt, idx) => (
                    <tr 
                      key={pt.teamId} 
                      className={`hover:bg-slate-800/40 transition ${idx < 2 ? 'border-l-2 border-l-teal-400/80 bg-teal-950/5' : ''}`}
                    >
                      <td className="p-3 text-center font-bold text-slate-400 font-mono">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : `#${pt.position || idx + 1}`}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          {pt.teamLogo ? (
                            <img src={pt.teamLogo} alt="" className="w-7 h-7 rounded-lg object-cover bg-slate-900 border border-slate-700 shadow-sm" />
                          ) : (
                            <div className="w-7 h-7 rounded-lg bg-teal-500/10 text-teal-400 font-black text-[10px] flex items-center justify-center border border-teal-500/20">
                              {pt.shortName?.slice(0, 2) || 'TM'}
                            </div>
                          )}
                          <div>
                            <span className="font-bold text-white block">{pt.teamName}</span>
                            {idx < 2 && (
                              <span className="text-[9px] text-teal-400 font-mono uppercase font-bold">Playoff Qualifier</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-center font-mono">{pt.played}</td>
                      <td className="p-3 text-center font-mono font-bold text-teal-400">{pt.won}</td>
                      <td className="p-3 text-center font-mono text-rose-400">{pt.lost}</td>
                      <td className="p-3 text-center font-mono font-black text-teal-300 bg-teal-950/20">{pt.points}</td>
                      <td className="p-3 text-right font-mono font-bold">
                        <span className={pt.netRunRate > 0 ? 'text-teal-400' : pt.netRunRate < 0 ? 'text-rose-400' : 'text-slate-400'}>
                          {pt.netRunRate > 0 ? `+${pt.netRunRate.toFixed(3)}` : pt.netRunRate.toFixed(3)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-center text-xs text-slate-500 rounded-2xl bg-slate-950 border border-dashed border-slate-800 font-mono">
              Standings will populate after the first match is finalized.
            </div>
          )}

          {/* Franchise Budget Progress Bars */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center justify-between">
              <span>Budget Utilization & Squad Capacities</span>
              <span className="text-[10px] text-slate-500">Remaining Treasury</span>
            </h4>
            <div className="space-y-2.5">
              {teams.slice(0, 4).map((team) => {
                const initial = team.initialPurse || 1000000000;
                const remaining = team.currentPurse ?? initial;
                const percentLeft = initial > 0 ? Math.round((remaining / initial) * 100) : 100;

                return (
                  <div key={team.id} className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800/80 space-y-1.5 hover:border-slate-700 transition">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        {team.logo ? (
                          <img src={team.logo} alt="" className="w-5 h-5 rounded-md object-cover" />
                        ) : (
                          <div className="w-5 h-5 rounded-md bg-amber-500/10 text-amber-400 text-[9px] font-bold flex items-center justify-center">
                            {team.shortCode?.slice(0, 2) || 'T'}
                          </div>
                        )}
                        <span className="font-bold text-white">{team.teamName}</span>
                      </div>
                      <span className="font-mono text-emerald-400 font-bold">
                        {formatCurrency(remaining)} <span className="text-slate-400 font-normal">({percentLeft}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-amber-500 to-emerald-400"
                        style={{ width: `${Math.max(5, Math.min(100, percentLeft))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Live Auction Hammer Activity */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 sm:p-7 border border-slate-800/90 bg-slate-900/80 shadow-2xl flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base sm:text-lg font-black text-white font-display flex items-center gap-2">
                  <Gavel className="w-4 h-4 text-amber-400" />
                  Auction Hammer Activity
                </h3>
                <p className="text-xs text-slate-400">Latest signings & marquee deals</p>
              </div>

              {/* Tabs */}
              <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setResultsTab('sold')}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                    resultsTab === 'sold' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sold
                </button>
                <button
                  type="button"
                  onClick={() => setResultsTab('top')}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                    resultsTab === 'top' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Top Deals
                </button>
              </div>
            </div>

            {/* Results Stream */}
            <div className="space-y-2.5 mt-3">
              {displayResults.length > 0 ? (
                displayResults.map((res) => (
                  <div
                    key={res.id}
                    className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800/90 flex items-center justify-between hover:border-slate-700 transition"
                  >
                    <div className="flex items-center space-x-3 overflow-hidden">
                      <img
                        src={res.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'}
                        alt={res.playerName}
                        className="w-11 h-11 rounded-xl object-cover border border-slate-700 shrink-0 shadow-sm"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100';
                        }}
                      />
                      <div className="overflow-hidden">
                        <div className="font-bold text-white text-xs truncate">
                          {res.playerName}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {res.winningTeamName ? (
                            <span className="text-emerald-400 font-semibold flex items-center gap-1">
                              <Check className="w-3 h-3 inline" /> Bought by {res.winningTeamName}
                            </span>
                          ) : (
                            <span className="text-rose-400 font-semibold">✕ Unsold</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-mono shrink-0 ml-3">
                      <div className="text-sm font-black text-amber-400">
                        {formatCurrency(res.finalPrice || res.basePrice || 0)}
                      </div>
                      <div className="text-[9px] text-slate-500">
                        {formatDate(res.soldAt)}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-slate-500 text-xs font-mono">
                  No hammer results recorded for this auction.
                </div>
              )}
            </div>
          </div>

          <Link
            to="/gallery/teams"
            className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-850 border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-bold font-mono transition flex items-center justify-center space-x-2 shadow-inner"
          >
            <span>View All Franchises & Rosters</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>

      {/* 5. TALENT POOL CATEGORY DISTRIBUTION */}
      <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 font-mono">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>PLAYER TALENT POOL CATEGORY DISTRIBUTION</span>
          </div>
          <Link to="/gallery/players" className="text-xs text-cyan-400 hover:underline font-mono">
            Browse All ({allPlayers.length}) →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition">
            <div className="flex items-center justify-between text-slate-400">
              <span>Batsmen</span>
              <span className="text-[10px] text-slate-500">{allPlayers.length > 0 ? Math.round((batsmenCount / allPlayers.length) * 100) : 0}%</span>
            </div>
            <div className="text-xl font-black text-white mt-1">{batsmenCount}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition">
            <div className="flex items-center justify-between text-slate-400">
              <span>Bowlers</span>
              <span className="text-[10px] text-cyan-500">{allPlayers.length > 0 ? Math.round((bowlersCount / allPlayers.length) * 100) : 0}%</span>
            </div>
            <div className="text-xl font-black text-cyan-400 mt-1">{bowlersCount}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition">
            <div className="flex items-center justify-between text-slate-400">
              <span>All-Rounders</span>
              <span className="text-[10px] text-amber-500">{allPlayers.length > 0 ? Math.round((allRoundersCount / allPlayers.length) * 100) : 0}%</span>
            </div>
            <div className="text-xl font-black text-amber-400 mt-1">{allRoundersCount}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition">
            <div className="flex items-center justify-between text-slate-400">
              <span>Wicket-Keepers</span>
              <span className="text-[10px] text-emerald-500">{allPlayers.length > 0 ? Math.round((wkCount / allPlayers.length) * 100) : 0}%</span>
            </div>
            <div className="text-xl font-black text-emerald-400 mt-1">{wkCount}</div>
          </div>
        </div>
      </div>

      {/* MODALS */}
      {/* 1. Start Match Wizard */}
      <StartMatchModal
        isOpen={showStartMatch}
        onClose={() => setShowStartMatch(false)}
        preselectedTournamentId={1}
        onMatchStarted={(newMatchId) => {
          setShowStartMatch(false);
          navigate(`/heroes/admin/scorer?matchId=${newMatchId}`);
        }}
      />

      {/* 2. Full Series Championship Report Modal */}
      <TournamentReportModal
        isOpen={showTournamentReport}
        onClose={() => setShowTournamentReport(false)}
        tournamentId={1}
        tournamentName={currentAuction?.name || 'Tournament Series'}
      />

      {/* 3. In-Page Points Table Modal */}
      <TournamentPointsTableModal
        isOpen={showPointsTable}
        onClose={() => setShowPointsTable(false)}
        tournamentId={1}
        tournamentName={currentAuction?.name || 'Tournament Series'}
        onOpenReport={() => {
          setShowPointsTable(false);
          setShowTournamentReport(true);
        }}
        onOpenAddMatch={() => {
          setShowPointsTable(false);
          setShowStartMatch(true);
        }}
        onOpenMatches={() => {
          setShowPointsTable(false);
          navigate('/heroes/matches');
        }}
      />

    </div>
  );
};

export default OverviewDashboard;
