import React, { useEffect, useState, useRef } from 'react';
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
  Play,
  Bell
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
  AuctionResultType,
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
import { ScoreSideShotAnimation, ScoreSideShotEvent } from '../../components/heroes/ScoreSideShotAnimation';

export const OverviewDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, hasAdminPrivileges, isSuperAdmin, isAdmin, isAuctioneer } = useAuth();
  const isOrganizer = hasAdminPrivileges || isAuctioneer;
  
  // Auction State
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState<number>(0);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | 'all'>('all');
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(0);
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
  
  // Cricket Score-Side Shot Celebration Animation (In-Card)
  const [shotCelebration, setShotCelebration] = useState<ScoreSideShotEvent | null>(null);
  const lastKnownBallIdRef = useRef<number | null>(null);

  const isAuctionCompleted = (status: any) => {
    return status === AuctionStatus.Completed || status === 8 || status === 'Completed';
  };

  // 1. Load Seasons, Auctions, and Tournaments initially
  useEffect(() => {
    const initLeagues = async () => {
      try {
        const [seasonsData, auctionsData, tournamentsRes, matchesRes] = await Promise.all([
          auctionApi.getSeasons().catch(() => []),
          auctionApi.getAuctions().catch(() => []),
          cricketApi.getTournaments({ pageSize: 50 }).catch(() => null),
          cricketApi.getMatches({ pageSize: 20 }).catch(() => null),
        ]);

        const sList = Array.isArray(seasonsData) ? seasonsData : [];
        const aList = Array.isArray(auctionsData) ? auctionsData : [];
        const tList = tournamentsRes?.data?.data?.items || [];
        const mList = matchesRes?.data?.data?.items || [];

        setSeasons(sList);
        setAuctions(aList);
        setTournaments(tList);

        // Find live match to default the active tournament
        const liveMatch = mList.find((m: Match) => m.status === 'Live');
        let initialTournamentId = 0;
        if (liveMatch && liveMatch.tournamentId) {
          initialTournamentId = liveMatch.tournamentId;
        } else if (tList.length > 0) {
          initialTournamentId = tList[0].id;
        }
        setSelectedTournamentId(initialTournamentId);

        // Find matched auction for this tournament
        const initialTour = tList.find((t: Tournament) => t.id === initialTournamentId);
        if (initialTour) {
          const tName = (initialTour.tournamentName || '').toLowerCase();
          const matchedAuction = aList.find((a: Auction) => {
            const an = (a.name || '').toLowerCase();
            const sn = (a.seasonName || '').toLowerCase();
            return (tName && an && (tName.includes(an) || an.includes(tName))) || (sn && (tName.includes(sn) || sn.includes(tName)));
          });
          if (matchedAuction) {
            setSelectedAuctionId(matchedAuction.id);
            setSelectedSeasonId(matchedAuction.seasonId || 'all');
          } else if (aList.length > 0) {
            setSelectedAuctionId(aList[0].id);
            setSelectedSeasonId(aList[0].seasonId || 'all');
          } else {
            setSelectedAuctionId(0);
            setSelectedSeasonId('all');
          }
        } else if (aList.length > 0) {
          setSelectedAuctionId(aList[0].id);
          setSelectedSeasonId(aList[0].seasonId || 'all');
        } else {
          setSelectedAuctionId(0);
          setSelectedSeasonId('all');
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
        const seasonParam = selectedSeasonId === 'all' || !selectedSeasonId ? undefined : Number(selectedSeasonId);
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
          selectedAuctionId ? biddingApi.getAuctionResults(selectedAuctionId).catch(() => []) : Promise.resolve([]),
          selectedAuctionId ? reportApi.getAuctionAnalytics(selectedAuctionId).catch(() => null) : Promise.resolve(null),
          selectedAuctionId ? reportApi.getLeaderboard(selectedAuctionId).catch(() => null) : Promise.resolve(null),
          selectedAuctionId ? biddingApi.getLiveState(selectedAuctionId).catch(() => null) : Promise.resolve(null),
          playerApi.getPlayers({ pageSize: 100 }).catch(() => null),
          selectedTournamentId ? cricketApi.getMatches({ tournamentId: selectedTournamentId, pageSize: 10 }).catch(() => null) : Promise.resolve(null),
          selectedTournamentId ? cricketApi.getTournamentReport(selectedTournamentId).catch(() => null) : Promise.resolve(null),
          selectedTournamentId ? cricketApi.getPointsTable(selectedTournamentId).catch(() => null) : Promise.resolve(null),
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
        } else {
          setMatches([]);
          setActiveMatchIndex(0);
        }

        if (reportRes?.data?.success && reportRes.data.data) {
          setTournamentReport(reportRes.data.data);
        } else {
          setTournamentReport(null);
        }
        if (pointsRes?.data?.success && pointsRes.data.data) {
          setPointsTable(pointsRes.data.data);
        } else {
          setPointsTable([]);
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [selectedAuctionId, selectedSeasonId, selectedTournamentId]);

  const isFetchingMatchDataRef = useRef<boolean>(false);
  const isRefreshingMatchesRef = useRef<boolean>(false);

  // 3. Fetch detailed scorecard & live state for the featured match
  const activeMatch = matches[activeMatchIndex] || null;
  useEffect(() => {
    if (!activeMatch) {
      setFeaturedScorecard(null);
      setFeaturedLiveState(null);
      return;
    }

    const fetchMatchData = async () => {
      if (isFetchingMatchDataRef.current) return;
      isFetchingMatchDataRef.current = true;
      try {
        // Fetch full scorecard
        const scRes = await cricketApi.getMatchScorecard(activeMatch.id).catch(() => null);
        if (scRes?.data?.success && scRes.data?.data) {
          setFeaturedScorecard(scRes.data.data);
        }

        // Only fetch live match telemetry if the match is currently Live
        if (activeMatch.status === 'Live') {
          const liveRes = await cricketApi.getLiveState(activeMatch.id).catch(() => null);
          if (liveRes?.data?.success && liveRes.data?.data) {
            setFeaturedLiveState(liveRes.data.data);
          }
        } else {
          setFeaturedLiveState(null);
        }
      } finally {
        isFetchingMatchDataRef.current = false;
      }
    };

    fetchMatchData();

    // Auto-refresh ONLY if the active match is Live
    if (activeMatch.status === 'Live') {
      const pollTimer = setInterval(fetchMatchData, 5000);
      return () => clearInterval(pollTimer);
    }
  }, [activeMatch?.id, activeMatch?.status]);

  // Auto-refresh tournament matches list every 10 seconds (only if tab visible)
  useEffect(() => {
    if (!selectedTournamentId) return;

    const refreshMatches = async () => {
      if (document.hidden || isRefreshingMatchesRef.current) return;
      isRefreshingMatchesRef.current = true;
      try {
        const res = await cricketApi.getMatches({ tournamentId: selectedTournamentId, pageSize: 10 }).catch(() => null);
        if (res?.data?.success && res.data.data?.items) {
          setMatches(res.data.data.items);
        }
      } finally {
        isRefreshingMatchesRef.current = false;
      }
    };

    const matchInterval = setInterval(refreshMatches, 10000);
    return () => clearInterval(matchInterval);
  }, [selectedTournamentId]);

  // Watch for new deliveries and auto-trigger boundary celebration for 4 and 6
  useEffect(() => {
    if (!featuredLiveState?.recentOverBalls || featuredLiveState.recentOverBalls.length === 0) return;
    const sorted = [...featuredLiveState.recentOverBalls].sort((a, b) => a.id - b.id);
    const latest = sorted[sorted.length - 1];

    if (lastKnownBallIdRef.current !== null && latest.id !== lastKnownBallIdRef.current) {
      if (latest.isWicket) {
        setShotCelebration({
          type: 'WICKET',
          batsmanName: latest.batsmanName || featuredLiveState.striker?.playerName || 'Batsman',
          bowlerName: latest.bowlerName || featuredLiveState.currentBowler?.playerName,
          id: latest.id
        });
      } else if (latest.runsScored === 4) {
        setShotCelebration({
          type: 'FOUR',
          batsmanName: latest.batsmanName || featuredLiveState.striker?.playerName || 'Striker',
          bowlerName: latest.bowlerName || featuredLiveState.currentBowler?.playerName,
          id: latest.id
        });
      } else if (latest.runsScored === 6) {
        setShotCelebration({
          type: 'SIX',
          batsmanName: latest.batsmanName || featuredLiveState.striker?.playerName || 'Striker',
          bowlerName: latest.bowlerName || featuredLiveState.currentBowler?.playerName,
          id: latest.id,
          distanceMeters: Math.floor(Math.random() * 25) + 88
        });
      }
    }
    lastKnownBallIdRef.current = latest.id;
  }, [featuredLiveState?.recentOverBalls]);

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
  const totalPurseAllTeams = teams.reduce((acc, t) => acc + (t.initialPurse || 0), 0);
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

  const activeOverBalls = currentOverBalls;
  const activePointsTable = pointsTable;
  const activeDisplayResults = displayResults;

  // Tournament aggregate statistics
  const completedMatchesCount = tournamentReport?.completedMatches ?? matches.filter(m => m.status === 'Completed').length;
  const totalMatchesCount = tournamentReport?.totalMatches ?? matches.length;
  const matchProgressPercent = totalMatchesCount > 0 ? Math.round((completedMatchesCount / totalMatchesCount) * 100) : 0;
  const totalRunsScored = tournamentReport?.totalRunsScored ?? 0;

  // Ball badge renderer (matches the approved mockup exactly)
  const renderBallBadge = (ball: BallByBall, index: number) => {
    if (ball.runsScored === 0 && !ball.extras && !ball.isWicket) {
      return (
        <span
          key={ball.id || index}
          title={`${ball.batsmanName || 'Batter'} vs ${ball.bowlerName || 'Bowler'}: Dot ball`}
          className="px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-700/80 text-slate-400 text-xs font-mono font-medium flex items-center gap-1.5 shadow-sm select-none"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          <span>(Dot)</span>
        </span>
      );
    }

    if (ball.isWicket) {
      return (
        <span
          key={ball.id || index}
          title={`${ball.batsmanName || 'Batter'} Wicket!`}
          className="w-8 h-8 rounded-full bg-rose-600 text-white font-black border border-rose-400 flex items-center justify-center text-xs font-mono shadow-md shadow-rose-600/40 animate-pulse select-none hover:scale-110 transition cursor-default"
        >
          W
        </span>
      );
    }

    if (ball.runsScored === 6) {
      return (
        <button
          type="button"
          key={ball.id || index}
          onClick={() => setShotCelebration({
            type: 'SIX',
            batsmanName: ball.batsmanName || featuredLiveState?.striker?.playerName || 'Striker',
            bowlerName: ball.bowlerName || featuredLiveState?.currentBowler?.playerName,
            id: ball.id || Date.now() + index,
            distanceMeters: Math.floor(Math.random() * 25) + 88
          })}
          title={`${ball.batsmanName || 'Batter'} - MAXIMUM 6! 💥 (Click to play cricket animation)`}
          className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 to-orange-400 text-slate-950 font-black border border-amber-200 flex items-center justify-center text-xs font-mono shadow-md shadow-amber-400/40 select-none animate-badge-six hover:scale-125 transition cursor-pointer active:scale-95"
        >
          6
        </button>
      );
    }

    if (ball.runsScored === 4) {
      return (
        <button
          type="button"
          key={ball.id || index}
          onClick={() => setShotCelebration({
            type: 'FOUR',
            batsmanName: ball.batsmanName || featuredLiveState?.striker?.playerName || 'Striker',
            bowlerName: ball.bowlerName || featuredLiveState?.currentBowler?.playerName,
            id: ball.id || Date.now() + index
          })}
          title={`${ball.batsmanName || 'Batter'} - BOUNDARY 4! ⚡ (Click to play cricket animation)`}
          className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 font-black border border-emerald-200 flex items-center justify-center text-xs font-mono shadow-md shadow-emerald-500/40 select-none animate-badge-four hover:scale-125 transition cursor-pointer active:scale-95"
        >
          4
        </button>
      );
    }

    if (ball.runsScored === 1) {
      return (
        <span
          key={ball.id || index}
          title={`${ball.batsmanName || 'Batter'} - 1 run`}
          className="w-8 h-8 rounded-full bg-slate-100 text-slate-950 font-black border border-white flex items-center justify-center text-xs font-mono shadow-md select-none hover:scale-110 transition cursor-default"
        >
          1
        </span>
      );
    }

    return (
      <span
        key={ball.id || index}
        title={`${ball.batsmanName || 'Batter'} vs ${ball.bowlerName || 'Bowler'}: ${ball.ballDisplay || `${ball.runsScored} runs`}`}
        className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-mono select-none hover:scale-110 transition cursor-default ${
          ball.extras > 0
            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
            : 'bg-slate-800 text-teal-300 border-teal-500/30 font-bold'
        }`}
      >
        {ball.ballDisplay || `${ball.runsScored}`}
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-16">
      
      {/* 1. TOP CHAMPIONSHIP COMMAND & TOURNAMENT ECOSYSTEM BAR */}
      <div className="glass-panel p-3.5 sm:p-4 rounded-[26px] border border-white/10 bg-slate-950/85 shadow-2xl flex flex-wrap items-center justify-between gap-3 backdrop-blur-2xl">
        
        {/* Left: Brand + Tournament Switcher + Live Badge */}
        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          {/* Brand Logo & Trophy */}
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 p-0.5 shadow-lg shadow-amber-500/20 flex items-center justify-center text-slate-950 font-black shrink-0">
              <Trophy className="w-5 h-5 drop-shadow-sm" />
            </div>
            <div>
              <div className="font-display font-black text-sm sm:text-base text-white tracking-tight leading-none">
                CricHeroes
              </div>
              <div className="text-[11px] font-bold text-amber-400 tracking-wider font-mono leading-none mt-0.5">
                Arena
              </div>
            </div>
          </div>

          {/* Tournament Dropdown Pill */}
          <div className="relative inline-flex items-center">
            <select
              value={selectedTournamentId || ''}
              onChange={(e) => {
                const tourId = Number(e.target.value);
                setSelectedTournamentId(tourId);
                const selTour = tournaments.find(t => t.id === tourId);
                if (selTour) {
                  const tName = (selTour.tournamentName || '').toLowerCase();
                  const matchedAuction = auctions.find(a => {
                    const an = (a.name || '').toLowerCase();
                    const sn = (a.seasonName || '').toLowerCase();
                    return (tName && an && (tName.includes(an) || an.includes(tName))) || (sn && (tName.includes(sn) || sn.includes(tName)));
                  });
                  if (matchedAuction) {
                    setSelectedAuctionId(matchedAuction.id);
                    setSelectedSeasonId(matchedAuction.seasonId || 'all');
                  } else {
                    setSelectedAuctionId(0);
                    setSelectedSeasonId('all');
                  }
                } else {
                  setSelectedAuctionId(0);
                  setSelectedSeasonId('all');
                }
              }}
              className="appearance-none bg-slate-900/90 hover:bg-slate-850 text-white font-black text-xs pl-3.5 pr-8 py-2 rounded-xl border border-white/20 hover:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/50 font-display cursor-pointer shadow-inner transition max-w-[240px] sm:max-w-xs truncate"
            >
              {tournaments.length > 0 ? (
                tournaments.map((t) => {
                  const hasLive = matches.some(m => m.tournamentId === t.id && m.status === 'Live');
                  return (
                    <option key={t.id} value={t.id} className="bg-slate-950 text-white">
                      {t.tournamentName.replace(/\(.*?\)/g, '').trim()} {hasLive ? '🔴 LIVE' : ''}
                    </option>
                  );
                })
              ) : (
                <option value="" className="bg-slate-950 text-white">No Tournaments Available</option>
              )}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
          </div>

          {/* Live Indicator Pill */}
          <div className="flex items-center gap-2 bg-slate-900/80 px-2.5 py-1.5 rounded-xl border border-slate-800">
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500 text-white font-black text-[10px] font-mono tracking-wider shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              LIVE
            </span>
            <span className="text-xs text-slate-400 font-mono hidden sm:inline">
              {matches.filter(m => m.status === 'Live').length} match{matches.filter(m => m.status === 'Live').length === 1 ? '' : 'es'} ongoing
            </span>
          </div>
        </div>

        {/* Right: User Avatar Chip, Bell, and Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          {/* User Avatar Chip */}
          <div className="flex items-center gap-2 bg-slate-900/80 px-2.5 py-1.5 rounded-xl border border-white/10 text-xs">
            <img
              src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=60"
              alt="User"
              className="w-5 h-5 rounded-full object-cover border border-slate-700"
            />
            <span className="font-bold text-white hidden md:inline">{user?.fullName || user?.username || 'Admin'}</span>
          </div>

          {/* Notification Bell */}
          <div className="relative p-2 rounded-xl bg-slate-900/80 border border-white/10 text-slate-400 hover:text-white transition cursor-pointer">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-rose-500" />
          </div>

          {/* Action Pills */}
          <button
            type="button"
            onClick={() => setShowStartMatch(true)}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-[1.02] active:scale-95 transition cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>Start Match</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPointsTable(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-teal-500/30 hover:border-teal-400/60 text-teal-300 font-bold text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden sm:inline">Standings</span>
          </button>

          {isAuctionLive ? (
            <Link
              to={`/auction/${selectedAuctionId}`}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white font-black text-xs flex items-center gap-1.5 animate-pulse shadow-md transition"
            >
              <Radio className="w-3.5 h-3.5 text-white" />
              <span>Bid Now</span>
            </Link>
          ) : (
            <Link
              to={`/auction/${selectedAuctionId}`}
              className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-md transition"
            >
              <Gavel className="w-3.5 h-3.5 text-amber-400" />
              <span>Auction Floor</span>
            </Link>
          )}
        </div>
      </div>

      {/* 2. PREMIER LIVE MATCH CENTER & BROADCAST SCORECARD (Matches Approved Image) */}
      <div className={`relative rounded-[28px] p-6 sm:p-7 overflow-hidden glass-panel border bg-gradient-to-br from-[#0c1626]/95 via-[#08111e]/95 to-[#050b14]/95 shadow-2xl space-y-6 transition-all duration-500 ${
        shotCelebration?.type === 'WICKET'
          ? 'border-2 border-rose-500 ring-1 ring-rose-400 shadow-[0_0_35px_rgba(244,63,94,0.7),inset_0_0_20px_rgba(244,63,94,0.15)]'
          : shotCelebration?.type === 'SIX'
          ? 'border-2 border-cyan-400 ring-1 ring-cyan-300 shadow-[0_0_35px_rgba(6,182,212,0.7),inset_0_0_20px_rgba(6,182,212,0.15)]'
          : shotCelebration?.type === 'FOUR'
          ? 'border-2 border-emerald-400 ring-1 ring-emerald-300 shadow-[0_0_35px_rgba(16,185,129,0.7),inset_0_0_20px_rgba(16,185,129,0.15)]'
          : 'border-2 border-cyan-500/40 shadow-[0_0_25px_rgba(6,182,212,0.2)]'
      }`}>
        
        {/* Ambient Subtle Stadium Light */}
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-80 h-80 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

        {/* Score-Side In-Card Boundary Animation (Displays for 2 to 3 seconds) */}
        {shotCelebration && (
          <ScoreSideShotAnimation
            event={shotCelebration}
            autoCloseMs={2300}
            onClose={() => setShotCelebration(null)}
          />
        )}

        {!activeMatch ? (
          <div className="text-center py-12 px-4 space-y-4 relative z-10">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-teal-400">
              <Activity className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-white font-display">
                No Active Matches in {tournaments.find(t => t.id === selectedTournamentId)?.tournamentName.replace(/\(.*?\)/g, '').trim() || 'This Tournament'}
              </h3>
              <p className="text-xs text-slate-400 font-mono max-w-md mx-auto">
                No matches have been played or scheduled for this tournament in the database yet. Launch the match wizard to begin live scoring.
              </p>
            </div>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowStartMatch(true)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 hover:scale-105 active:scale-95 transition cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>Start Match in This League</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Dual Team Face-Off Header Row */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center relative z-10 pb-5 border-b border-slate-800/80">
              
              {/* Team 1 (Batting Side) */}
              <div className="md:col-span-4 flex items-center justify-start gap-4">
                {/* Team Crest Circular Badge */}
                <div className="w-14 h-14 rounded-full bg-slate-900 border-2 border-amber-400/70 p-1 flex items-center justify-center shadow-lg shadow-amber-500/15 shrink-0">
                  {activeMatch.team1Logo ? (
                    <img src={activeMatch.team1Logo} alt={activeMatch.team1Name} className="w-full h-full object-contain rounded-full" />
                  ) : (
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white font-black text-sm font-mono">
                      {activeMatch.team1ShortName || activeMatch.team1Name?.slice(0, 3)?.toUpperCase() || 'T1'}
                    </div>
                  )}
                </div>

                <div>
                  <h2 className="font-black text-white text-base sm:text-xl leading-tight font-display tracking-tight">
                    {activeMatch.team1Name}
                  </h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-amber-400 font-mono uppercase font-bold tracking-wider">
                      {activeMatch.team1ShortName || activeMatch.team1Name?.slice(0, 3)?.toUpperCase() || 'T1'}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold font-mono">
                      Batting
                    </span>
                  </div>
                </div>
              </div>

              {/* Center Scoreboard Ticker with In-Card Shot Animation Trigger */}
              <div
                onClick={() => {
                  setShotCelebration({
                    type: shotCelebration?.type === 'SIX' ? 'FOUR' : 'SIX',
                    batsmanName: featuredLiveState?.striker?.playerName || (activeMatch.team1ShortName || 'IND') + ' Striker',
                    bowlerName: featuredLiveState?.currentBowler?.playerName || (activeMatch.team2ShortName || 'NZ') + ' Bowler',
                    id: Date.now()
                  });
                }}
                className="md:col-span-4 relative flex flex-col items-center justify-center text-center py-2 md:py-0 font-mono cursor-pointer select-none group min-h-[95px] z-20"
                title="Click score to replay SIX / FOUR cricket animation"
              >

                <span className={`text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 ${activeMatch.status === 'Live' ? 'text-cyan-400' : 'text-slate-400'}`}>
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  {activeMatch.status === 'Live' ? 'LIVE' : activeMatch.status}
                </span>

                <div className="text-3xl sm:text-4xl font-black text-white tracking-tight drop-shadow-md mt-0.5">
                  {inn1 ? `${inn1.totalRuns}/${inn1.wickets}` : activeMatch.team1ScoreSummary || (activeMatch.status === 'Upcoming' ? 'Upcoming' : 'Yet to bat')}
                </div>

                <div className="text-xs text-slate-300 font-medium mt-0.5 flex items-center justify-center gap-2">
                  {inn1?.overs !== undefined && <span>{inn1.overs} overs</span>}
                  {featuredLiveState?.currentRunRate ? (
                    <span className="text-slate-400">CRR {featuredLiveState.currentRunRate.toFixed(2)}</span>
                  ) : inn1 && inn1.overs > 0 ? (
                    <span className="text-slate-400">CRR {(inn1.totalRuns / inn1.overs).toFixed(2)}</span>
                  ) : null}
                </div>
              </div>

              {/* Team 2 (Opponent Side) */}
              <div className="md:col-span-4 flex items-center justify-end gap-4">
                <div className="text-right">
                  <h2 className="font-black text-white text-base sm:text-xl leading-tight font-display tracking-tight">
                    {activeMatch.team2Name}
                  </h2>
                  <div className="flex items-center justify-end gap-2 mt-0.5">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold font-mono">
                      Bowling
                    </span>
                    <span className="text-xs text-cyan-400 font-mono uppercase font-bold tracking-wider">
                      {activeMatch.team2ShortName || activeMatch.team2Name?.slice(0, 3)?.toUpperCase() || 'T2'}
                    </span>
                  </div>
                </div>

                {/* Team Crest Circular Badge */}
                <div className="w-14 h-14 rounded-full bg-slate-900 border-2 border-cyan-400/70 p-1 flex items-center justify-center shadow-lg shadow-cyan-500/15 shrink-0">
                  {activeMatch.team2Logo ? (
                    <img src={activeMatch.team2Logo} alt={activeMatch.team2Name} className="w-full h-full object-contain rounded-full" />
                  ) : (
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white font-black text-sm font-mono">
                      {activeMatch.team2ShortName || activeMatch.team2Name?.slice(0, 3)?.toUpperCase() || 'T2'}
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Middle: Strikers & Bowler Section */}
            {featuredLiveState?.striker || featuredLiveState?.currentBowler ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10 text-xs font-mono">
                
                {/* Strikers Column */}
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Strikers
                  </span>
                  <div className="space-y-1.5">
                    {featuredLiveState.striker && (
                      <div className="flex items-center justify-between text-white font-bold">
                        <span className="flex items-center gap-1.5">
                          <span className="text-emerald-400">★</span>
                          <span>{featuredLiveState.striker.playerName}</span>
                        </span>
                        <span className="text-emerald-400">
                          {featuredLiveState.striker.runs}* ({featuredLiveState.striker.balls}b)
                        </span>
                      </div>
                    )}
                    {featuredLiveState.nonStriker && (
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400 pl-4">
                          {featuredLiveState.nonStriker.playerName}
                        </span>
                        <span className="text-slate-300">
                          {featuredLiveState.nonStriker.runs}* ({featuredLiveState.nonStriker.balls}b)
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bowler Column */}
                {featuredLiveState.currentBowler && (
                  <div className="space-y-2 md:text-right">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                      Bowler
                    </span>
                    <div className="flex items-center justify-between md:justify-end gap-6 text-white font-bold">
                      <span>{featuredLiveState.currentBowler.playerName}</span>
                      <span className="text-teal-300 font-mono">
                        {featuredLiveState.currentBowler.overs}-{featuredLiveState.currentBowler.maidens || 0}-{featuredLiveState.currentBowler.runsConceded || 0}-{featuredLiveState.currentBowler.wickets}
                      </span>
                    </div>
                  </div>
                )}

              </div>
            ) : (
              <div className="py-2 text-xs font-mono text-slate-400 relative z-10 flex flex-wrap items-center justify-between gap-2">
                <span>Match Status: <strong className="text-white">{activeMatch.resultSummary || activeMatch.liveMatchStatusText || activeMatch.status}</strong></span>
                {activeMatch.venue && <span className="text-slate-500">📍 {activeMatch.venue}{activeMatch.city ? `, ${activeMatch.city}` : ''}</span>}
              </div>
            )}

            {/* Bottom Action Strip: Match Status & Quick Action CTAs */}
            <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 relative z-10">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <span className={`w-2 h-2 rounded-full ${activeMatch.status === 'Live' ? 'bg-teal-400 animate-pulse' : 'bg-slate-500'}`} />
                <span>
                  {activeMatch.status === 'Live'
                    ? 'Live Telemetry Active • Auto-refresh 5s'
                    : activeMatch.resultSummary || activeMatch.status}
                </span>
              </div>

              {/* Action CTAs */}
              <div className="flex items-center gap-2 ml-auto">
                <Link
                  to={`/heroes/admin/scorer?matchId=${activeMatch.id}`}
                  className="px-3.5 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md shadow-teal-500/20 active:scale-95 transition"
                >
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  <span>Launch Live Scorer</span>
                </Link>

                <Link
                  to={`/heroes/matches/${activeMatch.id}`}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold font-mono transition"
                >
                  Scorecard & Stats →
                </Link>
              </div>
            </div>
          </>
        )}

      </div>

      {/* 3. FOUR EXECUTIVE KPI RADAR CARDS (Matches Approved Image Exactly) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: Tournament Progress */}
        <div className="relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/20 via-slate-900/90 to-slate-950 p-5 shadow-xl hover:border-cyan-400/50 transition">
          <h3 className="text-sm font-bold text-white font-display">
            Tournament Progress
          </h3>
          <div className="text-xs text-slate-400 mt-1 flex items-center justify-between font-mono">
            <span>{tournaments.find(t => t.id === selectedTournamentId)?.tournamentName.replace(/\(.*?\)/g, '').trim() || currentAuction?.name || 'Tournament Series'}</span>
            <span className="text-cyan-400 font-bold">{matchProgressPercent}%</span>
          </div>
          {/* Cyan Glowing Progress Bar */}
          <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800 mt-3">
            <div
              className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-teal-400 to-cyan-400 shadow-md shadow-cyan-500/50"
              style={{ width: `${Math.max(5, Math.min(100, matchProgressPercent))}%` }}
            />
          </div>
        </div>

        {/* KPI 2: Orange Cap */}
        <div className="relative overflow-hidden rounded-2xl border border-orange-500/40 bg-gradient-to-br from-orange-950/30 via-slate-900/90 to-slate-950 p-5 shadow-xl shadow-orange-500/10 hover:border-orange-400 transition group">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white font-display">
                Orange Cap
              </h3>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                Leader:
              </span>
              <div className="text-sm font-black text-orange-400 font-mono mt-1 truncate">
                {tournamentReport?.leadingRunScorer 
                  ? `${tournamentReport.leadingRunScorer.playerName} - ${tournamentReport.leadingRunScorer.runs} Runs`
                  : 'No runs recorded yet'}
              </div>
            </div>
            {/* Orange Cap Icon */}
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 text-xl shadow-md group-hover:scale-110 transition shrink-0">
              🧢
            </div>
          </div>
        </div>

        {/* KPI 3: Purple Cap */}
        <div className="relative overflow-hidden rounded-2xl border border-purple-500/40 bg-gradient-to-br from-purple-950/30 via-slate-900/90 to-slate-950 p-5 shadow-xl shadow-purple-500/10 hover:border-purple-400 transition group">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white font-display">
                Purple Cap
              </h3>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                Leader:
              </span>
              <div className="text-sm font-black text-purple-400 font-mono mt-1 truncate">
                {tournamentReport?.leadingWicketTaker 
                  ? `${tournamentReport.leadingWicketTaker.playerName} - ${tournamentReport.leadingWicketTaker.wickets} Wickets`
                  : 'No wickets recorded yet'}
              </div>
            </div>
            {/* Purple Cap Icon */}
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 text-xl shadow-md group-hover:scale-110 transition shrink-0">
              🧢
            </div>
          </div>
        </div>

        {/* KPI 4: Auction Purse */}
        <div className="relative overflow-hidden rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/30 via-slate-900/90 to-slate-950 p-5 shadow-xl shadow-emerald-500/10 hover:border-emerald-400 transition">
          <h3 className="text-sm font-bold text-white font-display">
            Auction Purse
          </h3>
          <div className="text-xs text-slate-400 mt-1 flex items-center justify-between font-mono">
            <span>Remaining: {formatCurrency(Math.max(0, totalPurseAllTeams - totalSpentAllTeams))}</span>
            <span className="text-emerald-400 font-bold">{totalPurseAllTeams > 0 ? (100 - purseSpentPercent) : 0}%</span>
          </div>
          {/* Emerald Glowing Progress Bar */}
          <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800 mt-3">
            <div
              className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-emerald-500 to-teal-400 shadow-md shadow-emerald-500/50"
              style={{ width: `${totalPurseAllTeams > 0 ? Math.max(0, Math.min(100, 100 - purseSpentPercent)) : 0}%` }}
            />
          </div>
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
                Points Table
              </h3>
              <p className="text-xs text-slate-400">Live rankings, playoff qualification zone, and franchise standings</p>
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

          {/* Points Table with Playoff Badges */}
          {activePointsTable.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-800/90 bg-slate-950/80 shadow-inner">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-900/95 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3">Teams</th>
                    <th className="p-3 text-center">Placed</th>
                    <th className="p-3 text-center">Played</th>
                    <th className="p-3 text-center">Won</th>
                    <th className="p-3 text-center font-black text-white">Points</th>
                    <th className="p-3 text-right">NRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                  {activePointsTable.slice(0, 5).map((pt, idx) => (
                    <tr 
                      key={pt.teamId} 
                      className="hover:bg-slate-800/40 transition"
                    >
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <span className="text-slate-400 font-bold w-4 text-center">{idx + 1}</span>
                          {pt.teamLogo ? (
                            <img src={pt.teamLogo} alt="" className="w-6 h-6 rounded-md object-cover bg-slate-900 border border-slate-700" />
                          ) : (
                            <div className="w-6 h-6 rounded-md bg-teal-500/10 text-teal-400 font-black text-[10px] flex items-center justify-center border border-teal-500/20">
                              {pt.shortName?.slice(0, 2) || 'T'}
                            </div>
                          )}
                          <span className="font-bold text-white">{pt.shortName || pt.teamName}</span>
                          {idx < 3 && (
                            <span className="px-2 py-0.5 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 font-mono text-[9px] font-bold">
                              Playoff
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-center text-slate-400 font-mono">{pt.position || idx + 1}</td>
                      <td className="p-3 text-center text-slate-300 font-mono">{pt.played}</td>
                      <td className="p-3 text-center text-slate-300 font-mono">{pt.won}</td>
                      <td className="p-3 text-center font-mono font-black text-white">{pt.points}</td>
                      <td className="p-3 text-right font-mono font-bold">
                        <span className={pt.netRunRate > 0 ? 'text-teal-400' : pt.netRunRate < 0 ? 'text-rose-400' : 'text-slate-400'}>
                          {pt.netRunRate > 0 ? `+${pt.netRunRate.toFixed(2)}` : pt.netRunRate.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 rounded-2xl border border-slate-800/80 bg-slate-950/60 text-center text-slate-500 font-mono text-xs">
              No standings recorded for this tournament yet.
            </div>
          )}

          {/* Franchise Budget Progress Bars */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center justify-between">
              <span>Budget Utilization & Squad Capacities</span>
              <span className="text-[10px] text-slate-500">Remaining Treasury</span>
            </h4>
            <div className="space-y-2.5">
              {teams.length > 0 ? (
                teams.slice(0, 4).map((team) => {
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
                })
              ) : (
                <div className="p-4 rounded-xl border border-slate-800/60 bg-slate-950/40 text-center text-slate-500 font-mono text-xs">
                  No teams registered for this league yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Live Auction Hammer Activity */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 sm:p-7 border border-slate-800/90 bg-slate-900/80 shadow-2xl flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base sm:text-lg font-black text-white font-display flex items-center gap-2">
                  <span className="text-amber-400 text-base">🔨</span>
                  Auction Hammer Deals
                </h3>
                <p className="text-xs text-slate-400">Recent Bids</p>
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
              {activeDisplayResults.length > 0 ? (
                activeDisplayResults.map((res) => {
                  const isSold = (res.resultType as any) === 2 || (res.resultType as any) === 'Sold' || res.winningTeamName;
                  return (
                    <div
                      key={res.id}
                      className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800/90 flex items-center justify-between hover:border-slate-700 transition"
                    >
                      <div className="flex items-center space-x-3 overflow-hidden">
                        <img
                          src={res.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'}
                          alt={res.playerName}
                          className="w-10 h-10 rounded-full object-cover border border-slate-700 shrink-0 shadow-sm"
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
                              <span className="text-slate-400 flex items-center gap-1">
                                to {res.winningTeamName.split(' ').map(w => w[0]).join('').slice(0, 3).toUpperCase() || res.winningTeamName.slice(0, 3)}
                                <span className="w-3.5 h-3.5 rounded-full bg-red-600/60 inline-flex items-center justify-center text-[7px] text-white">🦁</span>
                              </span>
                            ) : (
                              <span className="text-slate-500">Live bidding in queue</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 ml-3 font-mono">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isSold 
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30' 
                            : 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                        }`}>
                          {isSold ? 'SOLD' : 'BID'}
                        </span>

                        <div className="text-sm font-black text-amber-300">
                          {formatCurrency(res.finalPrice || res.basePrice || 0)}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 rounded-2xl border border-slate-800/80 bg-slate-950/60 text-center text-slate-500 font-mono text-xs">
                  No auction deals or sold players recorded for this league yet.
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
        preselectedTournamentId={selectedTournamentId || tournaments[0]?.id || 0}
        onMatchStarted={(newMatchId) => {
          setShowStartMatch(false);
          navigate(`/heroes/admin/scorer?matchId=${newMatchId}`);
        }}
      />

      {/* 2. Full Series Championship Report Modal */}
      <TournamentReportModal
        isOpen={showTournamentReport}
        onClose={() => setShowTournamentReport(false)}
        tournamentId={selectedTournamentId || tournaments[0]?.id || 0}
        tournamentName={tournaments.find(t => t.id === selectedTournamentId)?.tournamentName || currentAuction?.name || 'Tournament Series'}
      />

      {/* 3. In-Page Points Table Modal */}
      <TournamentPointsTableModal
        isOpen={showPointsTable}
        onClose={() => setShowPointsTable(false)}
        tournamentId={selectedTournamentId || tournaments[0]?.id || 0}
        tournamentName={tournaments.find(t => t.id === selectedTournamentId)?.tournamentName || currentAuction?.name || 'Tournament Series'}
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
