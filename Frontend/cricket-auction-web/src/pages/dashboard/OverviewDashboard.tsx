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
import { CricbuzzMatchCard } from '../../components/heroes/CricbuzzMatchCard';
import { MatchCountdown } from '../../components/heroes/MatchCountdown';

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

  // CricketHeroes Match Engine State (Live Matches First)
  const [liveMatches, setLiveMatches] = useState<Match[]>([]);
  const [allMatches, setAllMatches] = useState<Match[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [activeMatch, setActiveMatch] = useState<Match | null>(null);
  const [featuredScorecard, setFeaturedScorecard] = useState<ScorecardDetail | null>(null);
  const [featuredLiveState, setFeaturedLiveState] = useState<LiveMatchState | null>(null);
  const [tournamentReport, setTournamentReport] = useState<TournamentReport | null>(null);
  const [pointsTableTournamentId, setPointsTableTournamentId] = useState<number | null>(null);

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

  // 2. Fetch Auction Metrics & CricketHeroes Live Matches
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
          liveMatchesRes,
          allMatchesRes, 
          reportRes
        ] = await Promise.all([
          teamApi.getTeams(seasonParam).catch(() => []),
          selectedAuctionId ? reportApi.getAuctionAnalytics(selectedAuctionId).catch(() => null) : Promise.resolve(null),
          selectedAuctionId ? reportApi.getLeaderboard(selectedAuctionId).catch(() => null) : Promise.resolve(null),
          selectedAuctionId ? biddingApi.getLiveState(selectedAuctionId).catch(() => null) : Promise.resolve(null),
          playerApi.getPlayers({ pageSize: 100 }).catch(() => null),
          cricketApi.getLiveMatches().catch(() => null),
          cricketApi.getMatches({ pageSize: 50 }).catch(() => null),
          selectedTournamentId ? cricketApi.getTournamentReport(selectedTournamentId).catch(() => null) : Promise.resolve(null),
        ]);

        setTeams(Array.isArray(teamsData) ? teamsData : []);
        setAnalytics(analyticsData);
        setLeaderboard(leaderboardData);
        setLiveState(liveData);
        setAllPlayers(playersData?.items || []);

        const loadedLiveList: Match[] = liveMatchesRes?.data?.success && Array.isArray(liveMatchesRes.data.data)
          ? liveMatchesRes.data.data
          : (allMatchesRes?.data?.success && allMatchesRes.data.data?.items)
            ? allMatchesRes.data.data.items.filter((m: Match) => m.status === 'Live')
            : [];

        const loadedAllList: Match[] = allMatchesRes?.data?.success && allMatchesRes.data.data?.items
          ? allMatchesRes.data.data.items
          : [];

        setLiveMatches(loadedLiveList);
        setAllMatches(loadedAllList);
        setMatches(loadedAllList);

        setActiveMatch((prev) => {
          if (prev) {
            const foundLive = loadedLiveList.find((m: Match) => m.id === prev.id);
            if (foundLive) return foundLive;
            const foundAll = loadedAllList.find((m: Match) => m.id === prev.id);
            if (foundAll) return foundAll;
          }
          if (loadedLiveList.length > 0) return loadedLiveList[0];
          // Prefer next scheduled/upcoming match as active
          const nextScheduled = loadedAllList
            .filter((m: Match) => m.status === 'Scheduled' || m.status === 'Upcoming')
            .sort((a: Match, b: Match) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime())[0];
          if (nextScheduled) return nextScheduled;
          if (loadedAllList.length > 0) return loadedAllList[0];
          return null;
        });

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

  // Auto-refresh live matches list every 12 seconds (only if tab visible)
  useEffect(() => {
    const refreshLiveMatches = async () => {
      if (document.hidden || isRefreshingMatchesRef.current) return;
      isRefreshingMatchesRef.current = true;
      try {
        const [liveRes, allRes] = await Promise.all([
          cricketApi.getLiveMatches().catch(() => null),
          cricketApi.getMatches({ pageSize: 50 }).catch(() => null),
        ]);

        const lList = (liveRes?.data?.success && Array.isArray(liveRes.data.data))
          ? liveRes.data.data
          : (allRes?.data?.success && allRes.data.data?.items)
            ? allRes.data.data.items.filter((m: Match) => m.status === 'Live')
            : [];

        setLiveMatches(lList);
        if (allRes?.data?.success && allRes.data.data?.items) {
          setAllMatches(allRes.data.data.items);
          setMatches(allRes.data.data.items);
        }
      } finally {
        isRefreshingMatchesRef.current = false;
      }
    };

    const matchInterval = setInterval(refreshLiveMatches, 12000);
    return () => clearInterval(matchInterval);
  }, []);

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
      displayScore: (activeMatch?.status === 'Upcoming' || activeMatch?.status === 'Scheduled') ? 'Scheduled' : 'Yet to bat',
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

          <Link
            to="/heroes/matches"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 text-xs font-mono font-bold text-blue-300 hover:text-white transition cursor-pointer shadow-xs"
            title="Open Match Center"
          >
            <Layers className="w-3.5 h-3.5 text-blue-400" />
            <span>All Matches</span>
          </Link>

          {/* Live Indicator Pill */}
          <Link
            to="/heroes/matches?tab=live"
            className="flex items-center gap-2 bg-slate-900/80 hover:bg-slate-850 px-2.5 py-1.5 rounded-xl border border-slate-800 transition cursor-pointer"
            title="View all live matches"
          >
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500 text-white font-black text-[10px] font-mono tracking-wider shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              LIVE
            </span>
            <span className="text-xs text-slate-300 font-mono hidden sm:inline">
              {liveMatches.length} ongoing
            </span>
          </Link>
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

        {/* 1. Live Matches Strip (Cricbuzz-Inspired Layout Adapted to Dark Neon Theme) */}
        <div className="space-y-3.5 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-3 w-3">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${liveMatches.length > 0 ? 'bg-rose-400' : 'bg-blue-400'} opacity-75`}></span>
                <span className={`relative inline-flex rounded-full h-3 w-3 ${liveMatches.length > 0 ? 'bg-rose-500' : 'bg-blue-500'}`}></span>
              </span>
              <h2 className="text-sm sm:text-base font-black text-white font-display uppercase tracking-tight">
                {liveMatches.length > 0 ? 'Live Matches' : 'Upcoming Matches'}
              </h2>
              {liveMatches.length > 0 ? (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-mono font-bold">
                  {liveMatches.length} {liveMatches.length === 1 ? 'Match' : 'Matches'} Ongoing
                </span>
              ) : (() => {
                const upcomingCount = allMatches.filter(m => m.status === 'Scheduled' || m.status === 'Upcoming').length;
                return upcomingCount > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-mono font-bold">
                    {upcomingCount} {upcomingCount === 1 ? 'Match' : 'Matches'} Scheduled
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[10px] font-mono">
                    0 Ongoing
                  </span>
                );
              })()}
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/heroes/matches?tab=live"
                className="text-xs font-mono font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition"
              >
                <span>See All Matches</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Matches Presentation:
              - If more than 2 matches are live: show only the first 2 live matches, plus a "See All Matches" card.
              - If 1 or 2 matches are live: show them directly.
              - If 0 matches are live: show upcoming/scheduled matches with countdown, or a clean banner.
          */}
          {liveMatches.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
              {/* First 2 Live Matches */}
              {liveMatches.slice(0, 2).map((m) => (
                <CricbuzzMatchCard
                  key={m.id}
                  match={m}
                  isSelected={activeMatch?.id === m.id}
                  onSelect={(sel) => setActiveMatch(sel)}
                  showPointsTableModal={(tId) => setPointsTableTournamentId(tId)}
                />
              ))}

              {/* If more than two matches are live, show the 'See All Matches' option card */}
              {liveMatches.length > 2 && (
                <div
                  onClick={() => navigate('/heroes/matches?tab=live')}
                  className="rounded-2xl border border-dashed border-slate-700 hover:border-blue-500 bg-slate-950/60 hover:bg-slate-900/90 p-4 sm:p-5 flex flex-col items-center justify-center text-center cursor-pointer transition group shadow-sm min-h-[140px] select-none"
                  title="Click to view all live matches in Match Center"
                >
                  <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 group-hover:bg-rose-500 group-hover:text-white text-rose-400 flex items-center justify-center transition mb-2 shadow-xs">
                    <Radio className="w-5 h-5 animate-pulse" />
                  </div>
                  <span className="text-sm font-bold text-white font-display group-hover:text-blue-400 transition">
                    +{liveMatches.length - 2} More Live {liveMatches.length - 2 === 1 ? 'Match' : 'Matches'}
                  </span>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                    View all {liveMatches.length} ongoing matches
                  </p>
                  <span className="mt-2.5 px-3 py-1 rounded-xl bg-blue-600/20 text-blue-300 group-hover:bg-blue-600 group-hover:text-white text-xs font-mono font-bold flex items-center gap-1 transition">
                    See All Matches →
                  </span>
                </div>
              )}
            </div>
          ) : (() => {
            // Show upcoming/scheduled matches when no live matches
            const upcomingMatches = allMatches
              .filter(m => m.status === 'Scheduled' || m.status === 'Upcoming')
              .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime());

            if (upcomingMatches.length > 0) {
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                  {upcomingMatches.slice(0, 2).map((m) => (
                    <CricbuzzMatchCard
                      key={m.id}
                      match={m}
                      isSelected={activeMatch?.id === m.id}
                      onSelect={(sel) => setActiveMatch(sel)}
                      showPointsTableModal={(tId) => setPointsTableTournamentId(tId)}
                    />
                  ))}
                  {upcomingMatches.length > 2 && (
                    <div
                      onClick={() => navigate('/heroes/matches?tab=upcoming')}
                      className="rounded-2xl border border-dashed border-blue-700/40 hover:border-blue-500 bg-slate-950/60 hover:bg-slate-900/90 p-4 sm:p-5 flex flex-col items-center justify-center text-center cursor-pointer transition group shadow-sm min-h-[140px] select-none"
                      title="Click to view all upcoming matches in Match Center"
                    >
                      <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 group-hover:bg-blue-500 group-hover:text-white text-blue-400 flex items-center justify-center transition mb-2">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-bold text-white font-display group-hover:text-blue-400 transition">
                        +{upcomingMatches.length - 2} More Upcoming
                      </span>
                      <span className="mt-2.5 px-3 py-1 rounded-xl bg-blue-600/20 text-blue-300 group-hover:bg-blue-600 group-hover:text-white text-xs font-mono font-bold flex items-center gap-1 transition">
                        See All Matches →
                      </span>
                    </div>
                  )}
                </div>
              );
            }

            // Truly no matches at all
            return (
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                    <Radio className="w-4 h-4 text-slate-500" />
                  </div>
                  <div>
                    <span className="text-slate-200 font-bold block text-sm">No Live Matches Ongoing Right Now</span>
                    <span className="text-slate-400 text-[11px]">
                      Explore upcoming fixtures or start scoring a new match.
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <Link
                    to="/heroes/matches"
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-blue-400 border border-slate-800 font-bold text-xs transition"
                  >
                    See All Matches →
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowStartMatch(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition"
                  >
                    + Start Match
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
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
        onSelectMatch={(index) => setActiveMatch(matches[index] || null)}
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

      {/* 5. Card Direct Points Table Modal */}
      <TournamentPointsTableModal
        isOpen={Boolean(pointsTableTournamentId)}
        onClose={() => setPointsTableTournamentId(null)}
        tournamentId={pointsTableTournamentId}
        tournamentName={
          pointsTableTournamentId
            ? tournaments.find(t => t.id === pointsTableTournamentId)?.tournamentName
            : undefined
        }
      />
    </div>
  );
};

export default OverviewDashboard;
