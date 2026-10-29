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
  Plus, 
  Award, 
  Filter,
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
  TournamentReport, 
  ScorecardDetail,
  BallByBall
} from '../../types/cricketHeroes';
import { formatCurrency, formatPlayerType, formatDate } from '../../utils/formatters';
import { useAuth } from '../../contexts/AuthContext';
import { StartMatchModal } from '../../components/heroes/StartMatchModal';
import { TournamentReportModal } from '../../components/heroes/TournamentReportModal';
import { TournamentPointsTableModal } from '../../components/heroes/TournamentPointsTableModal';
import { TournamentMatchesModal } from '../../components/heroes/TournamentMatchesModal';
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
  const [analytics, setAnalytics] = useState<AuctionAnalytics | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardSummary | null>(null);
  const [liveState, setLiveState] = useState<LiveAuctionState | null>(null);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // CricketHeroes Match Engine State
  const [matches, setMatches] = useState<Match[]>([]);
  const [activeMatchIndex, setActiveMatchIndex] = useState<number>(0);
  const [featuredScorecard, setFeaturedScorecard] = useState<ScorecardDetail | null>(null);
  const [featuredLiveState, setFeaturedLiveState] = useState<LiveMatchState | null>(null);
  const [tournamentReport, setTournamentReport] = useState<TournamentReport | null>(null);

  // Modals
  const [showStartMatch, setShowStartMatch] = useState<boolean>(false);
  const [showTournamentReport, setShowTournamentReport] = useState<boolean>(false);
  const [showTournamentMatchesModal, setShowTournamentMatchesModal] = useState<boolean>(false);
  const [showPointsTableModal, setShowPointsTableModal] = useState<boolean>(false);
  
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
          analyticsData, 
          leaderboardData, 
          liveData, 
          playersData, 
          matchesRes, 
          reportRes
        ] = await Promise.all([
          teamApi.getTeams(seasonParam).catch(() => []),
          selectedAuctionId ? reportApi.getAuctionAnalytics(selectedAuctionId).catch(() => null) : Promise.resolve(null),
          selectedAuctionId ? reportApi.getLeaderboard(selectedAuctionId).catch(() => null) : Promise.resolve(null),
          selectedAuctionId ? biddingApi.getLiveState(selectedAuctionId).catch(() => null) : Promise.resolve(null),
          playerApi.getPlayers({ pageSize: 100 }).catch(() => null),
          selectedTournamentId ? cricketApi.getMatches({ tournamentId: selectedTournamentId, pageSize: 50 }).catch(() => null) : Promise.resolve(null),
          selectedTournamentId ? cricketApi.getTournamentReport(selectedTournamentId).catch(() => null) : Promise.resolve(null),
        ]);

        setTeams(Array.isArray(teamsData) ? teamsData : []);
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
      if (document.hidden || isFetchingMatchDataRef.current) return;
      isFetchingMatchDataRef.current = true;
      try {
        const [scRes, liveRes] = await Promise.all([
          cricketApi.getMatchScorecard(activeMatch.id).catch(() => null),
          activeMatch.status === 'Live'
            ? cricketApi.getLiveState(activeMatch.id).catch(() => null)
            : Promise.resolve(null)
        ]);

        if (scRes?.data?.success && scRes.data?.data) {
          setFeaturedScorecard(scRes.data.data);
        }

        if (liveRes?.data?.success && liveRes.data?.data) {
          setFeaturedLiveState(liveRes.data.data);
        } else if (activeMatch.status !== 'Live') {
          setFeaturedLiveState(null);
        }
      } finally {
        isFetchingMatchDataRef.current = false;
      }
    };

    fetchMatchData();

    // Auto-refresh ONLY if the active match is Live (every 5s, skipped when tab is hidden)
    if (activeMatch.status === 'Live') {
      const pollTimer = setInterval(fetchMatchData, 5000);
      return () => clearInterval(pollTimer);
    }
  }, [activeMatch?.id, activeMatch?.status]);

  // Auto-refresh tournament matches list every 25 seconds (only if tab visible)
  useEffect(() => {
    if (!selectedTournamentId) return;

    const refreshMatches = async () => {
      if (document.hidden || isRefreshingMatchesRef.current) return;
      isRefreshingMatchesRef.current = true;
      try {
        const res = await cricketApi.getMatches({ tournamentId: selectedTournamentId, pageSize: 50 }).catch(() => null);
        if (res?.data?.success && res.data.data?.items) {
          setMatches(res.data.data.items);
        }
      } finally {
        isRefreshingMatchesRef.current = false;
      }
    };

    const matchInterval = setInterval(refreshMatches, 25000);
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

  // Helper to extract score, overs, and run rate for each team
  const getTeamScore = (
    teamId: number | undefined,
    teamName: string | undefined,
    teamShortName: string | undefined,
    fallbackSummary: string | undefined
  ) => {
    // 1. Try to find the exact innings from featuredScorecard
    const inning = featuredScorecard?.innings?.find(inn => 
      (teamId && inn.battingTeamId === teamId) ||
      (inn.battingTeamName && (
        (teamName && inn.battingTeamName.trim().toLowerCase() === teamName.trim().toLowerCase()) ||
        (teamShortName && inn.battingTeamName.trim().toLowerCase() === teamShortName.trim().toLowerCase())
      ))
    );

    if (inning && (inning.totalRuns > 0 || inning.wickets > 0 || inning.overs > 0 || inning.isCompleted)) {
      const crr = inning.runRate || (inning.overs > 0 ? Number((inning.totalRuns / inning.overs).toFixed(2)) : 0);
      return {
        hasBatted: true,
        runs: inning.totalRuns,
        wickets: inning.wickets,
        overs: inning.overs !== undefined ? `${inning.overs} ov` : '',
        displayScore: `${inning.totalRuns}/${inning.wickets}`,
        runRate: crr > 0 ? `CRR ${crr.toFixed(2)}` : '',
        inningsNumber: inning.inningsNumber,
        isCompleted: inning.isCompleted
      };
    }

    // 2. Fallback to match score summary string (e.g. "199/4 (13.2 ov)")
    if (fallbackSummary && fallbackSummary !== 'Yet to bat' && fallbackSummary !== 'Upcoming') {
      const match = fallbackSummary.match(/^([0-9]+\/[0-9]+|[0-9]+)\s*(\((.*?)\))?/);
      if (match) {
        return {
          hasBatted: true,
          runs: parseInt(match[1].split('/')[0] || '0', 10),
          wickets: parseInt(match[1].split('/')[1] || '0', 10),
          overs: match[3] || '',
          displayScore: match[1],
          runRate: '',
          inningsNumber: undefined,
          isCompleted: true
        };
      }
      return {
        hasBatted: true,
        runs: 0,
        wickets: 0,
        overs: '',
        displayScore: fallbackSummary,
        runRate: '',
        inningsNumber: undefined,
        isCompleted: true
      };
    }

    return {
      hasBatted: false,
      runs: 0,
      wickets: 0,
      overs: '',
      displayScore: activeMatch?.status === 'Upcoming' ? 'Upcoming' : 'Yet to bat',
      runRate: '',
      inningsNumber: undefined,
      isCompleted: false
    };
  };

  const team1Score = activeMatch ? getTeamScore(activeMatch.team1Id, activeMatch.team1Name, activeMatch.team1ShortName, activeMatch.team1ScoreSummary) : null;
  const team2Score = activeMatch ? getTeamScore(activeMatch.team2Id, activeMatch.team2Name, activeMatch.team2ShortName, activeMatch.team2ScoreSummary) : null;

  // Winner detection
  const isTeam1Winner = Boolean(
    activeMatch && (
      activeMatch.winnerTeamId === activeMatch.team1Id ||
      (activeMatch.resultSummary && (
        activeMatch.resultSummary.toLowerCase().includes(activeMatch.team1Name?.toLowerCase() || '___') ||
        (activeMatch.team1ShortName && activeMatch.resultSummary.toLowerCase().includes(activeMatch.team1ShortName.toLowerCase()))
      ))
    )
  );

  const isTeam2Winner = Boolean(
    activeMatch && (
      activeMatch.winnerTeamId === activeMatch.team2Id ||
      (activeMatch.resultSummary && (
        activeMatch.resultSummary.toLowerCase().includes(activeMatch.team2Name?.toLowerCase() || '___') ||
        (activeMatch.team2ShortName && activeMatch.resultSummary.toLowerCase().includes(activeMatch.team2ShortName.toLowerCase()))
      ))
    )
  );

  // Inning sequence & chase target
  const firstInnings = featuredScorecard?.innings?.find(i => i.inningsNumber === 1);
  const secondInnings = featuredScorecard?.innings?.find(i => i.inningsNumber === 2);
  const targetRuns = firstInnings ? firstInnings.totalRuns + 1 : undefined;

  // Top Batters & Bowlers across all innings
  const allInningsBatters = (featuredScorecard?.innings || []).flatMap(inn =>
    (inn.battingPerformances || []).map(b => ({
      ...b,
      teamName: inn.battingTeamName,
      teamShort: inn.battingTeamName?.slice(0, 3)?.toUpperCase()
    }))
  );
  const topMatchBatters = [...allInningsBatters]
    .filter(b => (b.runs || 0) > 0)
    .sort((a, b) => (b.runs || 0) - (a.runs || 0))
    .slice(0, 2);

  const allInningsBowlers = (featuredScorecard?.innings || []).flatMap(inn =>
    (inn.bowlingPerformances || []).map(b => ({
      ...b,
      teamName: inn.bowlingTeamName,
      teamShort: inn.bowlingTeamName?.slice(0, 3)?.toUpperCase()
    }))
  );
  const topMatchBowlers = [...allInningsBowlers]
    .filter(b => (b.wickets || 0) > 0 || (b.overs || 0) > 0)
    .sort((a, b) => (b.wickets || 0) - (a.wickets || 0) || (a.runsConceded || 0) - (b.runsConceded || 0))
    .slice(0, 2);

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
          className="w-8 h-8 rounded-full bg-rose-600 text-white font-black border border-rose-400 flex items-center justify-center text-xs font-mono shadow-md shadow-sm animate-pulse select-none hover:scale-110 transition cursor-default"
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
          className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 to-orange-400 text-slate-950 font-black border border-amber-200 flex items-center justify-center text-xs font-mono shadow-md shadow-sm select-none animate-badge-six hover:scale-125 transition cursor-pointer active:scale-95"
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
          className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-400 to-blue-600 text-slate-950 font-black border border-blue-200 flex items-center justify-center text-xs font-mono shadow-md shadow-sm select-none animate-badge-four hover:scale-125 transition cursor-pointer active:scale-95"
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
            ? 'bg-slate-800 text-amber-400 border-slate-700 font-bold'
            : 'bg-slate-800 text-slate-300 border-slate-700 font-bold'
        }`}
      >
        {ball.ballDisplay || `${ball.runsScored}`}
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-16">
      
      {/* 1. TOP CHAMPIONSHIP COMMAND & TOURNAMENT ECOSYSTEM BAR */}
      <div className="glass-panel p-3.5 sm:p-4 rounded-[26px] border border-white/10 bg-slate-950/85 shadow-2xl flex flex-wrap items-center justify-between gap-3 ">
        
        {/* Left: Brand + Tournament Switcher + Live Badge */}
        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          {/* Brand Logo & Trophy */}
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 p-0.5 shadow-sm flex items-center justify-center text-slate-950 font-black shrink-0">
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
              className="appearance-none bg-slate-900/90 hover:bg-slate-850 text-white font-black text-xs pl-3.5 pr-8 py-2 rounded-xl border border-white/20 hover:border-slate-700/60 focus:outline-none focus:ring-2 focus:ring-amber-400/50 font-display cursor-pointer shadow-inner transition max-w-[240px] sm:max-w-xs truncate"
            >
              {tournaments.length > 0 ? (
                tournaments.map((t) => {
                  const hasLive = matches.some(m => m.tournamentId === t.id && m.status === 'Live');
                  const duplicates = tournaments.filter(item => item.tournamentName.trim() === t.tournamentName.trim());
                  const suffix = duplicates.length > 1 ? ` (#${t.id})` : '';
                  return (
                    <option key={t.id} value={t.id} className="bg-slate-950 text-white">
                      {t.tournamentName.replace(/\(.*?\)/g, '').trim()}{suffix} {hasLive ? '🔴 LIVE' : ''}
                    </option>
                  );
                })
              ) : (
                <option value="" className="bg-slate-950 text-white">No Tournaments Available</option>
              )}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
          </div>

          {/* Quick Tournament Standings & Matches Buttons */}
          <button
            type="button"
            onClick={() => setShowPointsTableModal(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs font-mono font-bold text-slate-300 hover:text-white transition cursor-pointer shadow-xs"
            title="View Points Table & Standings"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Standings</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTournamentMatchesModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 text-xs font-mono font-bold text-blue-300 hover:text-white transition cursor-pointer shadow-xs"
            title="Manage All Tournament Matches"
          >
            <Layers className="w-3.5 h-3.5 text-blue-400" />
            <span>{matches.length} Matches</span>
          </button>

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
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm hover:shadow-sm hover:scale-[1.02] active:scale-95 transition cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>Start Match</span>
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
              className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-slate-800 text-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-md transition"
            >
              <Gavel className="w-3.5 h-3.5 text-amber-400" />
              <span>Auction Floor</span>
            </Link>
          )}
        </div>
      </div>

      {/* 2. PREMIER LIVE MATCH CENTER & BROADCAST SCORECARD */}
      <div className="relative rounded-2xl p-5 sm:p-6 overflow-hidden border border-slate-800 bg-slate-900 shadow-sm space-y-5 transition-colors">
        
        
        
        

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
            <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-blue-400">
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
            <div className="pt-2 flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setShowStartMatch(true)}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-2 shadow-sm active:scale-95 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Start Match in This Tournament</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPointsTableModal(true)}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-xs font-bold flex items-center gap-2 transition cursor-pointer shadow-xs"
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>View Tournament Points Table</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Tournament Multi-Match Control & Switcher Bar */}
            <div className="space-y-3.5 pb-4 border-b border-slate-800/80 relative z-10">
              
              {/* Header Bar: Tournament Info, Status Badges & Management CTAs */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-xs" />
                    <span className="font-black text-white text-sm sm:text-base font-display tracking-tight">
                      {`${tournaments.find(t => t.id === selectedTournamentId)?.tournamentName.replace(/\(.*?\)/g, '').trim() || 'Tournament Series'}`}
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="text-slate-400 font-bold">
                      {matches.length} {matches.length === 1 ? 'Match' : 'Matches'} in Series
                    </span>
                  </div>

                  {matches.some(m => m.status === 'Live') && (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-mono font-black animate-pulse flex items-center gap-1.5 shadow-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      LIVE MATCH ONGOING
                    </span>
                  )}
                </div>

                {/* Management Action Buttons */}
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowTournamentMatchesModal(true)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-700/80 text-slate-300 hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                    title="Open Tournament Match Manager"
                  >
                    <Layers className="w-3.5 h-3.5 text-blue-400" />
                    <span>Manage Matches ({matches.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPointsTableModal(true)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-700/80 text-slate-300 hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                    title="View Tournament Points Table"
                  >
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    <span className="hidden sm:inline">Points Table</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowStartMatch(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                    title="Add or schedule match in this tournament"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Match</span>
                  </button>
                </div>
              </div>

              {/* Tournament-Wise Multi-Match Horizontal Carousel Switcher */}
              {matches.length > 0 && (
                <div className="flex items-center gap-3 overflow-x-auto pb-1.5 pt-0.5 no-scrollbar scroll-smooth">
                  {matches.map((m, idx) => {
                    const isSelected = activeMatchIndex === idx;

                    return (
                      <div
                        key={m.id}
                        onClick={() => setActiveMatchIndex(idx)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer min-w-[210px] sm:min-w-[235px] max-w-[260px] shrink-0 space-y-2 select-none ${
                          isSelected
                            ? 'bg-blue-950/60 border-blue-500 text-white shadow-md ring-1 ring-blue-500/50'
                            : 'bg-slate-950/70 hover:bg-slate-900/90 border-slate-800/90 text-slate-300 hover:border-slate-700'
                        }`}
                        title={`Click to view ${m.team1Name} vs ${m.team2Name} on the main scorecard`}
                      >
                        {/* Top: Match # and Status */}
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className={`font-bold uppercase tracking-wider truncate max-w-[120px] ${
                            isSelected ? 'text-blue-300' : 'text-slate-400'
                          }`}>
                            {m.matchNumber || m.matchType || `Match ${idx + 1}`}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                            m.status === 'Live'
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                              : m.status === 'Completed'
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}>
                            {m.status === 'Live' ? '🔴 LIVE' : m.status}
                          </span>
                        </div>

                        {/* Middle: Teams & Scores */}
                        <div className="space-y-1 font-mono text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white truncate pr-2">
                              {m.team1ShortName || m.team1Name?.slice(0, 3)?.toUpperCase()}
                            </span>
                            <span className="font-bold text-slate-200">
                              {m.team1Score || (m.status === 'Upcoming' ? 'Yet to bat' : '-')}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white truncate pr-2">
                              {m.team2ShortName || m.team2Name?.slice(0, 3)?.toUpperCase()}
                            </span>
                            <span className="font-bold text-slate-200">
                              {m.team2Score || (m.status === 'Upcoming' ? 'Yet to bat' : '-')}
                            </span>
                          </div>
                        </div>

                        {/* Bottom: Result / Context */}
                        <div className="pt-1.5 border-t border-slate-800/80 text-[10px] font-mono truncate flex items-center justify-between">
                          {m.resultSummary ? (
                            <span className="text-amber-400 font-bold truncate">{m.resultSummary}</span>
                          ) : m.status === 'Live' ? (
                            <span className="text-blue-400 font-semibold truncate">Live scoring active</span>
                          ) : (
                            <span className="text-slate-500 truncate">{m.venue || 'Upcoming fixture'}</span>
                          )}

                          {isSelected && (
                            <span className="text-[9px] font-bold text-blue-400 uppercase tracking-widest pl-1 shrink-0">
                              ★ VIEWING
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Add Match quick card */}
                  <button
                    type="button"
                    onClick={() => setShowStartMatch(true)}
                    className="p-3 rounded-2xl border border-dashed border-slate-800 hover:border-blue-500/60 bg-slate-950/40 hover:bg-slate-900/60 text-slate-400 hover:text-white transition min-w-[130px] shrink-0 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
                    title="Add another match to this tournament"
                  >
                    <div className="w-7 h-7 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
                      <Plus className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-mono font-bold">Add Match</span>
                    <span className="text-[9px] font-mono text-slate-500">to series</span>
                  </button>
                </div>
              )}

              {/* Sub-header for the currently active match */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
                  {activeMatch.status === 'Completed' ? (
                    <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-slate-800 text-amber-400 border border-slate-700 flex items-center gap-1.5 shadow-xs">
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      <span>COMPLETED MATCH</span>
                    </span>
                  ) : activeMatch.status === 'Live' ? (
                    <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-slate-800 text-rose-400 border border-slate-700 flex items-center gap-1.5 shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
                      <span>LIVE NOW • INN {featuredLiveState?.currentInningsNumber || 1}</span>
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-slate-900 text-slate-300 border border-slate-700 flex items-center gap-1.5 shadow-xs">
                      <Calendar className="w-3 h-3 text-blue-400" />
                      <span>UPCOMING FIXTURE</span>
                    </span>
                  )}

                  <div className="text-xs text-slate-300 font-medium flex items-center gap-2">
                    <span className="text-blue-400 font-mono font-bold">{activeMatch.matchNumber || activeMatch.matchType || 'Match'}</span>
                    {activeMatch.venue && (
                      <>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-400 font-mono flex items-center gap-1">
                          📍 {activeMatch.venue}{activeMatch.city ? `, ${activeMatch.city}` : ''}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="text-slate-400 font-mono text-xs flex items-center gap-2">
                  <span>Match <strong className="text-white">{activeMatchIndex + 1}</strong> of <strong className="text-white">{matches.length}</strong></span>
                  <button
                    type="button"
                    onClick={() => setShowTournamentMatchesModal(true)}
                    className="text-blue-400 hover:text-blue-300 font-bold underline underline-offset-2 cursor-pointer ml-1"
                  >
                    View All
                  </button>
                </div>
              </div>

            </div>

            {/* Merged Dual Team Face-Off Scorecard: One Single Card */}
            <div
              onClick={() => {
                setShotCelebration({
                  type: shotCelebration?.type === 'SIX' ? 'FOUR' : 'SIX',
                  batsmanName: featuredLiveState?.striker?.playerName || (activeMatch.team1ShortName || 'IND') + ' Striker',
                  bowlerName: featuredLiveState?.currentBowler?.playerName || (activeMatch.team2ShortName || 'NZ') + ' Bowler',
                  id: Date.now()
                });
              }}
              className="rounded-2xl p-5 sm:p-6 border border-slate-800 bg-slate-950/70 relative overflow-hidden transition-colors shadow-sm group cursor-pointer"
              title="Click to replay cricket celebration animation"
            >
              
              

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-0 items-stretch relative z-10">
                
                {/* Team 1 Section (Left - lg:col-span-4) */}
                <div className="lg:col-span-4 flex flex-col justify-between space-y-3.5 lg:pr-6">
                  {/* Team Crest & Name */}
                  <div className="flex items-center gap-3.5">
                    <div className={`w-14 h-14 rounded-2xl p-1 flex items-center justify-center shrink-0 shadow-md ${
                      isTeam1Winner ? 'bg-slate-900 border-2 border-amber-500/60' : activeMatch.status === 'Live' && featuredLiveState?.battingTeamId === activeMatch.team1Id ? 'bg-slate-900 border-2 border-blue-500' : 'bg-slate-900 border border-slate-800'
                    }`}>
                      {activeMatch.team1Logo ? (
                        <img src={activeMatch.team1Logo} alt={activeMatch.team1Name} className="w-full h-full object-contain rounded-xl" />
                      ) : (
                        <div className="w-full h-full rounded-xl bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 flex items-center justify-center text-white font-black text-base font-mono shadow-inner">
                          {activeMatch.team1ShortName || activeMatch.team1Name?.slice(0, 3)?.toUpperCase() || 'T1'}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-black text-white text-base sm:text-lg font-display tracking-tight truncate leading-tight">
                          {activeMatch.team1Name}
                        </h2>
                        <span className="text-xs text-slate-400 font-mono uppercase font-bold tracking-wider">
                          {activeMatch.team1ShortName || activeMatch.team1Name?.slice(0, 3)?.toUpperCase()}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        {isTeam1Winner && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-slate-800 text-[9px] font-black font-mono tracking-wider flex items-center gap-1 shadow-xs">
                            <Trophy className="w-2.5 h-2.5" /> WINNER
                          </span>
                        )}
                        {activeMatch.status === 'Live' && featuredLiveState?.battingTeamId === activeMatch.team1Id && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-600/15 text-blue-300 border border-blue-600/30 text-[9px] font-black font-mono tracking-wider animate-pulse flex items-center gap-1">
                            🏏 BATTING
                          </span>
                        )}
                        {activeMatch.status === 'Live' && featuredLiveState?.battingTeamId && featuredLiveState.battingTeamId !== activeMatch.team1Id && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[9px] font-bold font-mono tracking-wider">
                            BOWLING
                          </span>
                        )}
                        {team1Score?.inningsNumber && (
                          <span className="text-[10px] font-mono text-slate-400 font-medium">
                            {team1Score.inningsNumber === 1 ? '1st Innings' : '2nd Innings'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Score & Run Rate Display */}
                  <div className="pt-2 border-t border-slate-800/80 flex items-baseline justify-between gap-2">
                    <div>
                      <div className={`text-2xl sm:text-3xl lg:text-4xl font-black font-mono tracking-tight leading-none ${
                        'text-white'
                      }`}>
                        {team1Score?.displayScore || (activeMatch.status === 'Upcoming' ? 'Upcoming' : 'Yet to bat')}
                      </div>
                      {team1Score?.runRate && (
                        <div className="text-[11px] font-mono font-bold text-blue-400 mt-1">
                          {team1Score.runRate}
                        </div>
                      )}
                    </div>
                    {team1Score?.overs && (
                      <div className="text-right">
                        <span className="text-xs sm:text-sm font-mono font-bold text-slate-300 block">
                          {team1Score.overs}
                        </span>
                        <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">
                          Overs
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Center Hub: Result / Status (Middle - lg:col-span-4) */}
                <div className="lg:col-span-4 flex flex-col items-center justify-center text-center px-4 sm:px-6 py-4 lg:py-2 border-t lg:border-t-0 lg:border-x border-slate-800/80">
                  {activeMatch.status === 'Completed' ? (
                    <div className="flex flex-col items-center justify-center space-y-2.5 w-full my-auto">
                      {/* Trophy Crest */}
                      <div className="w-11 h-11 rounded-xl bg-amber-500 flex items-center justify-center text-slate-950 font-black shadow-sm mx-auto">
                        <Trophy className="w-5 h-5 fill-current" />
                      </div>

                      {/* Result Tag & Headline */}
                      <div className="space-y-1 text-center">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 block">
                          MATCH RESULT
                        </span>
                        <h3 className="text-base sm:text-lg font-bold text-white font-display tracking-tight uppercase leading-snug px-1">
                          {activeMatch.resultSummary || `${isTeam1Winner ? activeMatch.team1Name : activeMatch.team2Name} won the match!`}
                        </h3>
                      </div>

                      {/* Chase / Toss Context Pill */}
                      <div className="inline-flex items-center justify-center text-[11px] font-mono text-slate-300 bg-slate-900 border border-slate-700/80 px-3.5 py-1 rounded-full shadow-xs mx-auto">
                        {targetRuns && secondInnings ? (
                          <span>Target <strong>{targetRuns}</strong> chased in <strong>{secondInnings.overs} ov</strong></span>
                        ) : activeMatch.tossWinnerName ? (
                          <span>Toss: {activeMatch.tossWinnerName} opted to {activeMatch.tossDecision || 'bat'}</span>
                        ) : (
                          <span>Official Match Scorecard Sealed</span>
                        )}
                      </div>

                      {/* Replay Boundary Animation Hint */}
                      <div className="inline-flex items-center justify-center gap-1.5 text-[10px] font-mono text-amber-400/90 group-hover:text-amber-300 transition pt-0.5 mx-auto">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>Click to replay celebration</span>
                      </div>
                    </div>
                  ) : activeMatch.status === 'Live' ? (
                    <div className="flex flex-col items-center justify-center space-y-2.5 w-full my-auto">
                      <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-blue-600/15 text-blue-300 border border-blue-600/30 text-[10px] font-mono font-bold animate-pulse mx-auto">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                        <span>INNINGS {featuredLiveState?.currentInningsNumber || 1} LIVE</span>
                      </div>

                      <h3 className="text-base sm:text-lg font-black text-white font-display tracking-tight leading-snug px-1">
                        {featuredLiveState?.runsNeeded !== undefined && featuredLiveState?.ballsRemaining !== undefined
                          ? `Need ${featuredLiveState.runsNeeded} Runs in ${featuredLiveState.ballsRemaining} Balls`
                          : `${activeMatch.team1ShortName || 'T1'} vs ${activeMatch.team2ShortName || 'T2'}`}
                      </h3>

                      <div className="inline-flex items-center justify-center gap-3 text-xs font-mono text-slate-300 bg-slate-900 border border-slate-800 px-3.5 py-1 rounded-full mx-auto">
                        {featuredLiveState?.currentRunRate ? <span>CRR: <strong className="text-blue-400">{featuredLiveState.currentRunRate.toFixed(2)}</strong></span> : null}
                        {featuredLiveState?.requiredRunRate ? <span>RRR: <strong className="text-amber-400">{featuredLiveState.requiredRunRate.toFixed(2)}</strong></span> : null}
                      </div>

                      {currentOverBalls.length > 0 && (
                        <div className="flex items-center justify-center gap-1.5 pt-1 mx-auto">
                          <span className="text-[9px] font-mono text-slate-500 uppercase mr-1">Over:</span>
                          {currentOverBalls.map((b, i) => renderBallBadge(b, i))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center space-y-2 py-2 my-auto mx-auto">
                      <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-400 font-mono font-black text-xs mx-auto">
                        VS
                      </div>
                      <h3 className="text-sm font-bold text-white font-display">Match Scheduled</h3>
                      <p className="text-[11px] font-mono text-slate-400">Toss & live telemetry start shortly</p>
                    </div>
                  )}
                </div>

                {/* Team 2 Section (Right - lg:col-span-4) */}
                <div className="lg:col-span-4 flex flex-col justify-between space-y-3.5 lg:pl-6 border-t lg:border-t-0 border-slate-800/80 pt-4 lg:pt-0">
                  {/* Team Crest & Name */}
                  <div className="flex items-center justify-between gap-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-black text-white text-base sm:text-lg font-display tracking-tight truncate leading-tight">
                          {activeMatch.team2Name}
                        </h2>
                        <span className="text-xs text-slate-400 font-mono uppercase font-bold tracking-wider">
                          {activeMatch.team2ShortName || activeMatch.team2Name?.slice(0, 3)?.toUpperCase()}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        {isTeam2Winner && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-slate-800 text-[9px] font-black font-mono tracking-wider flex items-center gap-1 shadow-xs">
                            <Trophy className="w-2.5 h-2.5" /> WINNER
                          </span>
                        )}
                        {activeMatch.status === 'Live' && featuredLiveState?.battingTeamId === activeMatch.team2Id && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-600/15 text-blue-300 border border-blue-600/30 text-[9px] font-black font-mono tracking-wider animate-pulse flex items-center gap-1">
                            🏏 BATTING
                          </span>
                        )}
                        {activeMatch.status === 'Live' && featuredLiveState?.battingTeamId && featuredLiveState.battingTeamId !== activeMatch.team2Id && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[9px] font-bold font-mono tracking-wider">
                            BOWLING
                          </span>
                        )}
                        {team2Score?.inningsNumber && (
                          <span className="text-[10px] font-mono text-slate-400 font-medium">
                            {team2Score.inningsNumber === 1 ? '1st Innings' : '2nd Innings'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className={`w-14 h-14 rounded-2xl p-1 flex items-center justify-center shrink-0 shadow-md ${
                      isTeam2Winner ? 'bg-slate-900 border-2 border-amber-500/60' : activeMatch.status === 'Live' && featuredLiveState?.battingTeamId === activeMatch.team2Id ? 'bg-slate-900 border-2 border-blue-500' : 'bg-slate-900 border border-slate-800'
                    }`}>
                      {activeMatch.team2Logo ? (
                        <img src={activeMatch.team2Logo} alt={activeMatch.team2Name} className="w-full h-full object-contain rounded-xl" />
                      ) : (
                        <div className="w-full h-full rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 flex items-center justify-center text-white font-black text-base font-mono shadow-inner">
                          {activeMatch.team2ShortName || activeMatch.team2Name?.slice(0, 3)?.toUpperCase() || 'T2'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Score & Run Rate Display */}
                  <div className="pt-2 border-t border-slate-800/80 flex items-baseline justify-between gap-2">
                    <div>
                      <div className={`text-2xl sm:text-3xl lg:text-4xl font-black font-mono tracking-tight leading-none ${
                        'text-white'
                      }`}>
                        {team2Score?.displayScore || (activeMatch.status === 'Upcoming' ? 'Upcoming' : 'Yet to bat')}
                      </div>
                      {team2Score?.runRate && (
                        <div className="text-[11px] font-mono font-bold text-blue-400 mt-1">
                          {team2Score.runRate}
                        </div>
                      )}
                    </div>
                    {team2Score?.overs && (
                      <div className="text-right">
                        <span className="text-xs sm:text-sm font-mono font-bold text-slate-300 block">
                          {team2Score.overs}
                        </span>
                        <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">
                          Overs
                        </span>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>

            {/* Performance Strip / Live Telemetry Strip */}
            {activeMatch.status === 'Completed' ? (
              /* COMPLETED MATCH: Top Performers Strip (Cricbuzz / ESPNcricinfo format) */
              (topMatchBatters.length > 0 || topMatchBowlers.length > 0) ? (
                <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-3 relative z-10 font-mono text-xs">
                  {/* Top Batters */}
                  <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-600/15 border border-blue-600/30 flex items-center justify-center text-blue-400 shrink-0 text-sm">
                      🏏
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                        Top Batting Performers
                      </span>
                      <div className="flex items-center gap-3 flex-wrap mt-0.5">
                        {topMatchBatters.map((b, i) => (
                          <div key={i} className="text-white font-bold truncate">
                            <span>{b.playerName}</span>{' '}
                            <span className="text-blue-400 font-mono font-black">{b.runs}</span>
                            <span className="text-slate-400 text-[11px]"> ({b.balls}b)</span>
                            <span className="text-slate-500 text-[10px] ml-1">[{b.teamShort}]</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Top Bowlers */}
                  <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-slate-800 flex items-center justify-center text-amber-400 shrink-0 text-sm">
                      🎯
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                        Top Bowling Performers
                      </span>
                      <div className="flex items-center gap-3 flex-wrap mt-0.5">
                        {topMatchBowlers.map((b, i) => (
                          <div key={i} className="text-white font-bold truncate">
                            <span>{b.playerName}</span>{' '}
                            <span className="text-amber-400 font-mono font-black">{b.wickets}/{b.runsConceded}</span>{' '}
                            <span className="text-slate-400 text-[11px]">({b.overs} ov)</span>
                            <span className="text-slate-500 text-[10px] ml-1">[{b.teamShort}]</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : null
            ) : activeMatch.status === 'Live' && (featuredLiveState?.striker || featuredLiveState?.currentBowler) ? (
              /* LIVE MATCH: Strikers & Bowler Section */
              <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10 text-xs font-mono">
                {/* Strikers Column */}
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/90 space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Active Strikers
                  </span>
                  <div className="space-y-1">
                    {featuredLiveState.striker && (
                      <div className="flex items-center justify-between text-white font-bold">
                        <span className="flex items-center gap-1.5">
                          <span className="text-blue-400">★</span>
                          <span>{featuredLiveState.striker.playerName}</span>
                        </span>
                        <span className="text-blue-400 font-mono">
                          {featuredLiveState.striker.runs}* ({featuredLiveState.striker.balls}b)
                        </span>
                      </div>
                    )}
                    {featuredLiveState.nonStriker && (
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400 pl-4">
                          {featuredLiveState.nonStriker.playerName}
                        </span>
                        <span className="text-slate-300 font-mono">
                          {featuredLiveState.nonStriker.runs}* ({featuredLiveState.nonStriker.balls}b)
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bowler Column */}
                {featuredLiveState.currentBowler && (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/90 space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                      Active Bowler
                    </span>
                    <div className="flex items-center justify-between text-white font-bold">
                      <span>{featuredLiveState.currentBowler.playerName}</span>
                      <span className="text-blue-300 font-mono">
                        {featuredLiveState.currentBowler.overs}-{featuredLiveState.currentBowler.maidens || 0}-{featuredLiveState.currentBowler.runsConceded || 0}-{featuredLiveState.currentBowler.wickets}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {/* Bottom Action Strip: Clean Single Status & Quick Action CTAs */}
            <div className="pt-3.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 relative z-10">
              {/* Status info & Venue */}
              <div className="flex items-center gap-2.5 text-xs font-mono text-slate-400 flex-wrap">
                <span className={`w-2 h-2 rounded-full ${
                  activeMatch.status === 'Live' ? 'bg-rose-400 animate-pulse' : 'bg-amber-400'
                }`} />
                <span className="font-semibold text-slate-300">
                  {activeMatch.status === 'Live'
                    ? 'Live Telemetry Active • Auto-refreshes'
                    : `Match Status: ${activeMatch.resultSummary || `${activeMatch.status} Match`}`}
                </span>
                {activeMatch.venue && (
                  <>
                    <span className="text-slate-600 hidden sm:inline">•</span>
                    <span className="text-slate-500 hidden sm:inline">📍 {activeMatch.venue}{activeMatch.city ? `, ${activeMatch.city}` : ''}</span>
                  </>
                )}
              </div>

              {/* Action CTAs */}
              <div className="flex items-center gap-2 ml-auto">
                {activeMatch.status === 'Live' ? (
                  <>
                    <Link
                      to={`/heroes/admin/scorer?matchId=${activeMatch.id}`}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition"
                    >
                      <Radio className="w-3.5 h-3.5 animate-pulse" />
                      <span>Launch Live Scorer</span>
                    </Link>

                    <Link
                      to={`/heroes/matches/${activeMatch.id}`}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold font-mono transition"
                    >
                      Scorecard & Stats →
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to={`/heroes/matches/${activeMatch.id}`}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition"
                    >
                      <span>View Full Scorecard & Stats →</span>
                    </Link>

                    {isOrganizer && (
                      <Link
                        to={`/heroes/admin/scorer?matchId=${activeMatch.id}`}
                        className="px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-mono transition"
                        title="Edit or review match scoring"
                      >
                        Edit Scorer
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        )}

      </div>

      {/* 3. FOUR EXECUTIVE KPI RADAR CARDS (Matches Approved Image Exactly) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: Tournament Progress */}
        <div className="relative overflow-hidden rounded-2xl border border-blue-600/30 bg-slate-900 p-5 shadow-xl hover:border-blue-500/50 transition">
          <h3 className="text-sm font-bold text-white font-display">
            Tournament Progress
          </h3>
          <div className="text-xs text-slate-400 mt-1 flex items-center justify-between font-mono">
            <span>{tournaments.find(t => t.id === selectedTournamentId)?.tournamentName.replace(/\(.*?\)/g, '').trim() || currentAuction?.name || 'Tournament Series'}</span>
            <span className="text-slate-200 font-bold">{matchProgressPercent}%</span>
          </div>
          {/* Tournament Progress Bar */}
          <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800 mt-3">
            <div
              className="h-full rounded-full transition-all duration-700 bg-blue-600"
              style={{ width: `${Math.max(5, Math.min(100, matchProgressPercent))}%` }}
            />
          </div>
        </div>

        {/* KPI 2: Orange Cap */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 hover:border-slate-700 transition group">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white font-display">
                Orange Cap
              </h3>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                Leader:
              </span>
              <div className="text-sm font-bold text-white font-mono mt-1 truncate">
                {tournamentReport?.leadingRunScorer 
                  ? `${tournamentReport.leadingRunScorer.playerName} - ${tournamentReport.leadingRunScorer.runs} Runs`
                  : 'No runs recorded yet'}
              </div>
            </div>
            {/* Orange Cap Icon */}
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xl shrink-0">
              🧢
            </div>
          </div>
        </div>

        {/* KPI 3: Purple Cap */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 hover:border-slate-700 transition group">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white font-display">
                Purple Cap
              </h3>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                Leader:
              </span>
              <div className="text-sm font-bold text-white font-mono mt-1 truncate">
                {tournamentReport?.leadingWicketTaker 
                  ? `${tournamentReport.leadingWicketTaker.playerName} - ${tournamentReport.leadingWicketTaker.wickets} Wickets`
                  : 'No wickets recorded yet'}
              </div>
            </div>
            {/* Purple Cap Icon */}
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xl shrink-0">
              🧢
            </div>
          </div>
        </div>

        {/* KPI 4: Auction Purse */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 hover:border-slate-700 transition">
          <h3 className="text-sm font-bold text-white font-display">
            Auction Purse
          </h3>
          <div className="text-xs text-slate-400 mt-1 flex items-center justify-between font-mono">
            <span>Remaining: {formatCurrency(Math.max(0, totalPurseAllTeams - totalSpentAllTeams))}</span>
            <span className="text-slate-200 font-bold">{totalPurseAllTeams > 0 ? (100 - purseSpentPercent) : 0}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800 mt-3">
            <div
              className="h-full rounded-full transition-all duration-700 bg-blue-600"
              style={{ width: `${totalPurseAllTeams > 0 ? Math.max(0, Math.min(100, 100 - purseSpentPercent)) : 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4. TALENT POOL CATEGORY DISTRIBUTION */}
      <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 font-mono">
            <Activity className="w-4 h-4 text-blue-400" />
            <span>PLAYER TALENT POOL CATEGORY DISTRIBUTION</span>
          </div>
          <Link to="/gallery/players" className="text-xs text-blue-400 hover:underline font-mono">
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
              <span className="text-[10px] text-slate-500">{allPlayers.length > 0 ? Math.round((bowlersCount / allPlayers.length) * 100) : 0}%</span>
            </div>
            <div className="text-xl font-bold text-white mt-1">{bowlersCount}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition">
            <div className="flex items-center justify-between text-slate-400">
              <span>All-Rounders</span>
              <span className="text-[10px] text-slate-500">{allPlayers.length > 0 ? Math.round((allRoundersCount / allPlayers.length) * 100) : 0}%</span>
            </div>
            <div className="text-xl font-bold text-white mt-1">{allRoundersCount}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition">
            <div className="flex items-center justify-between text-slate-400">
              <span>Wicket-Keepers</span>
              <span className="text-[10px] text-slate-500">{allPlayers.length > 0 ? Math.round((wkCount / allPlayers.length) * 100) : 0}%</span>
            </div>
            <div className="text-xl font-bold text-white mt-1">{wkCount}</div>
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
        tournamentName={tournaments.find(t => t.id === selectedTournamentId)?.tournamentName || 'Tournament Series'}
      />

      {/* 3. Tournament Points Table / Standings Modal */}
      <TournamentPointsTableModal
        isOpen={showPointsTableModal}
        onClose={() => setShowPointsTableModal(false)}
        tournamentId={selectedTournamentId || tournaments[0]?.id || 0}
        tournamentName={tournaments.find(t => t.id === selectedTournamentId)?.tournamentName || 'Tournament Series'}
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

      {/* 4. Tournament Matches Manager Modal */}
      <TournamentMatchesModal
        isOpen={showTournamentMatchesModal}
        onClose={() => setShowTournamentMatchesModal(false)}
        tournament={tournaments.find(t => t.id === selectedTournamentId) || null}
        matches={matches}
        activeMatchId={activeMatch?.id}
        onSelectMatch={(index) => setActiveMatchIndex(index)}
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
