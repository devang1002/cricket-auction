import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  Radio, Calendar, Trophy, ArrowLeft, RefreshCw, Activity, Shield, 
  Zap, Sparkles, Award, Lock, ChevronRight, Users, Clock, MapPin, 
  Flame, CheckCircle2, AlertCircle, Share2, Filter, Layers, Info, UserCheck, X,
  Crown, Search, Swords, Target, ChevronDown, ChevronUp, SlidersHorizontal
} from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { ScorecardDetail, LiveMatchState, MatchReport, BallByBall, BattingPerformance, BowlingPerformance, Player } from '@/types/cricketHeroes';
import { MatchReportModal } from '@/components/heroes/MatchReportModal';
import { ScoreSideShotAnimation, ScoreSideShotEvent } from '@/components/heroes/ScoreSideShotAnimation';
import { MatchCountdown, formatMatchSchedule } from '@/components/heroes/MatchCountdown';
import { useAuth } from '@/contexts/AuthContext';

export interface SquadPlayer {
  id: number;
  name: string;
  image?: string;
  role: string;
  battingStyle?: string;
  bowlingStyle?: string;
  isPlaying11: boolean;
  jerseyNumber?: number;
  isCaptain?: boolean;
  isWicketKeeper?: boolean;
  heroScore?: number;
  totalMatches?: number;
  totalRuns?: number;
  totalWickets?: number;
}

export const getRoleCategory = (role?: string, isWk?: boolean): 'wk' | 'ar' | 'bowl' | 'bat' => {
  const r = (role || '').toLowerCase();
  if (isWk || r.includes('keeper') || r.includes('wk')) return 'wk';
  if (r.includes('all-rounder') || r.includes('all rounder') || r.includes('allrounder')) return 'ar';
  if (r.includes('bowl') || r.includes('spin') || r.includes('pace') || r.includes('fast')) return 'bowl';
  return 'bat';
};

export const getRoleBadge = (role: string, isWk?: boolean) => {
  const cat = getRoleCategory(role, isWk);
  switch (cat) {
    case 'wk':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider bg-amber-500/15 text-amber-300 border border-slate-800 font-mono shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-sm" />
          WK-BATTER
        </span>
      );
    case 'ar':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider bg-blue-600/15 text-blue-300 border border-blue-600/30 font-mono shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-sm" />
          ALL-ROUNDER
        </span>
      );
    case 'bowl':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider bg-purple-500/15 text-purple-300 border border-slate-800 font-mono shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 shadow-sm" />
          BOWLER
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider bg-blue-600/15 text-blue-300 border border-blue-600/30 font-mono shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-sm" />
          BATTER
        </span>
      );
  }
};

export const getFormattedSquad = (
  squadList: Player[],
  _teamShortName?: string,
  _teamFullName?: string
): SquadPlayer[] => {
  // Map players directly from database
  if (squadList && squadList.length > 0) {
    // Check if at least one player has an explicit isPlaying11 === true
    const hasExplicitPlaying11 = squadList.some(p => p.isPlaying11 === true);

    return squadList.map((p, idx) => {
      let cleanName = p.displayName || p.fullName || `Player ${idx + 1}`;
      if (p.fullName && p.displayName && p.fullName !== p.displayName && !p.displayName.includes(p.fullName)) {
        cleanName = `${p.fullName} ${p.displayName}`;
      }
      const role = p.playingRole || 'Player';
      const isWk = Boolean((p as any).isWicketKeeper) || role.toLowerCase().includes('keeper') || role.toLowerCase().includes('wk');
      const isCap = Boolean((p as any).isCaptain);

      // If database marked explicit playing 11 flags, respect them.
      // Otherwise (or if isPlaying11 is false for everyone), default first 11 to Playing XI.
      const isPlaying = hasExplicitPlaying11 ? (p.isPlaying11 === true) : (idx < 11);

      return {
        id: p.id,
        name: cleanName,
        image: p.profileImage,
        role: role,
        battingStyle: p.battingStyle || '',
        bowlingStyle: p.bowlingStyle || '',
        isPlaying11: isPlaying,
        jerseyNumber: p.jerseyNumber,
        isCaptain: isCap,
        isWicketKeeper: isWk,
        heroScore: p.heroScore,
        totalMatches: p.totalMatches,
        totalRuns: p.totalRuns,
        totalWickets: p.totalWickets
      };
    });
  }

  return [];
};

export const MatchDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const [scorecard, setScorecard] = useState<ScorecardDetail | null>(null);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);
  const [team1Squad, setTeam1Squad] = useState<Player[]>([]);
  const [team2Squad, setTeam2Squad] = useState<Player[]>([]);
  const [squadTabTeam, setSquadTabTeam] = useState<'all' | 'team1' | 'team2'>('all');
  const [squadRoleFilter, setSquadRoleFilter] = useState<'all' | 'bat' | 'wk' | 'ar' | 'bowl'>('all');
  const [squadSearchQuery, setSquadSearchQuery] = useState<string>('');
  const [showBenchTeam1, setShowBenchTeam1] = useState<boolean>(true);
  const [showBenchTeam2, setShowBenchTeam2] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'live' | 'scorecard' | 'squads' | 'overs' | 'info'>('info');
  const hasUserChangedTabRef = useRef<boolean>(false);
  const [activeInningsTab, setActiveInningsTab] = useState<number>(1);
  const [highlightFilter, setHighlightFilter] = useState<'all' | 'boundaries' | 'wickets'>('all');
  const [matchReport, setMatchReport] = useState<MatchReport | null>(null);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [loadingReport, setLoadingReport] = useState<boolean>(false);
  const [shotCelebration, setShotCelebration] = useState<ScoreSideShotEvent | null>(null);
  const lastKnownBallIdRef = useRef<number | null>(null);
  const [showChangeBowlerModal, setShowChangeBowlerModal] = useState<boolean>(false);
  const [selectedNewBowlerId, setSelectedNewBowlerId] = useState<number | null>(null);
  const [changingBowler, setChangingBowler] = useState<boolean>(false);
  const [bowlerChangeSuccess, setBowlerChangeSuccess] = useState<string | null>(null);

  // Auto-watch deliveries for live broadcast celebration (FOUR, SIX, WICKET)
  useEffect(() => {
    if (!liveState?.recentOverBalls || liveState.recentOverBalls.length === 0) return;
    const sorted = [...liveState.recentOverBalls].sort((a, b) => a.id - b.id);
    const latest = sorted[sorted.length - 1];

    if (lastKnownBallIdRef.current !== null && latest.id !== lastKnownBallIdRef.current) {
      if (latest.isWicket) {
        setShotCelebration({
          type: 'WICKET',
          batsmanName: latest.batsmanName || liveState.striker?.playerName || 'Batsman',
          bowlerName: latest.bowlerName || liveState.currentBowler?.playerName,
          id: latest.id
        });
      } else if (latest.runsScored === 4) {
        setShotCelebration({
          type: 'FOUR',
          batsmanName: latest.batsmanName || liveState.striker?.playerName || 'Striker',
          bowlerName: latest.bowlerName || liveState.currentBowler?.playerName,
          id: latest.id
        });
      } else if (latest.runsScored === 6) {
        setShotCelebration({
          type: 'SIX',
          batsmanName: latest.batsmanName || liveState.striker?.playerName || 'Striker',
          bowlerName: latest.bowlerName || liveState.currentBowler?.playerName,
          id: latest.id,
          distanceMeters: Math.floor(Math.random() * 25) + 88
        });
      }
    }
    lastKnownBallIdRef.current = latest.id;
  }, [liveState?.recentOverBalls]);

  const fetchMatchReport = async () => {
    if (!id) return;
    try {
      setLoadingReport(true);
      const res = await cricketApi.getMatchReport(Number(id));
      if (res.data.success && res.data.data) {
        setMatchReport(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch match report', err);
    } finally {
      setLoadingReport(false);
    }
  };

  const isPollingRef = useRef<boolean>(false);

  const fetchScorecard = async (isManual = false) => {
    if (!id || (isPollingRef.current && !isManual)) return;
    try {
      isPollingRef.current = true;
      if (isManual) setRefreshing(true);
      const [res, liveRes] = await Promise.all([
        cricketApi.getMatchScorecard(Number(id)),
        cricketApi.getLiveState(Number(id)).catch(() => null)
      ]);

      if (res.data.success && res.data.data) {
        setScorecard(res.data.data);
        const mStatus = res.data.data.match?.status;
        if (!hasUserChangedTabRef.current) {
          if (mStatus === 'Scheduled' || mStatus === 'Upcoming') {
            setActiveTab('info');
          } else if (mStatus === 'Completed') {
            setActiveTab('scorecard');
          } else {
            setActiveTab('live');
          }
        }
        if (res.data.data.innings && res.data.data.innings.length > 0) {
          // If current active innings tab is not in list, set to latest
          const latestInnings = res.data.data.innings[res.data.data.innings.length - 1];
          setActiveInningsTab(prev => {
            const exists = res.data.data.innings.some(i => i.inningsNumber === prev);
            return exists ? prev : latestInnings.inningsNumber;
          });
        }
      }

      if (liveRes?.data?.success && liveRes.data.data) {
        setLiveState(liveRes.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch scorecard or live telemetry', err);
    } finally {
      setLoading(false);
      isPollingRef.current = false;
      if (isManual) setRefreshing(false);
    }
  };

  // Fetch team squads once when match teams are loaded (NOT inside the 4s scorecard poll)
  useEffect(() => {
    const m = scorecard?.match;
    if (!m) return;
    if (m.team1Id) {
      cricketApi.getTeamById(m.team1Id).then(tRes => {
        if (tRes.data.success && tRes.data.data?.squad && tRes.data.data.squad.length > 0) {
          setTeam1Squad(tRes.data.data.squad);
        }
      }).catch(err => console.error('Failed to load team 1 squad', err));
    }
    if (m.team2Id) {
      cricketApi.getTeamById(m.team2Id).then(tRes => {
        if (tRes.data.success && tRes.data.data?.squad && tRes.data.data.squad.length > 0) {
          setTeam2Squad(tRes.data.data.squad);
        }
      }).catch(err => console.error('Failed to load team 2 squad', err));
    }
  }, [scorecard?.match?.team1Id, scorecard?.match?.team2Id]);

  useEffect(() => {
    fetchScorecard();

    // Auto-polling interval for live matches (every 4 seconds) - pause when tab is hidden
    const interval = setInterval(() => {
      if (document.hidden) return;
      if (scorecard?.match.status === 'Live') {
        fetchScorecard();
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [id, scorecard?.match.status]);

  // Active selected innings for scorecard tab (safe navigation when scorecard might still be null)
  const selectedInnings = scorecard?.innings?.find((i) => i.inningsNumber === activeInningsTab) || scorecard?.innings?.[0];

  // Compile all ball-by-ball commentary in reverse chronological order (hoisted above early returns)
  const allCommentaryBalls: BallByBall[] = useMemo(() => {
    const list: BallByBall[] = [];
    if (liveState?.recentOverBalls && liveState.recentOverBalls.length > 0) {
      list.push(...liveState.recentOverBalls);
    }
    if (selectedInnings?.recentBalls && selectedInnings.recentBalls.length > 0) {
      selectedInnings.recentBalls.forEach(b => {
        if (!list.some(existing => existing.id === b.id)) {
          list.push(b);
        }
      });
    }
    return list.sort((a, b) => (b.id || 0) - (a.id || 0));
  }, [liveState?.recentOverBalls, selectedInnings?.recentBalls]);

  // Filtered highlights (all, boundaries, wickets) (hoisted above early returns)
  const filteredHighlightBalls = useMemo(() => {
    if (highlightFilter === 'boundaries') {
      return allCommentaryBalls.filter(b => b.ballDisplay === '4' || b.ballDisplay === '6' || b.runsScored === 4 || b.runsScored === 6);
    }
    if (highlightFilter === 'wickets') {
      return allCommentaryBalls.filter(b => b.isWicket || b.ballDisplay === 'W');
    }
    return allCommentaryBalls;
  }, [allCommentaryBalls, highlightFilter]);

  // Computed Full Squads for both teams (Cricbuzz Squad Rosters)
  const formattedTeam1Squad = useMemo(() => {
    return getFormattedSquad(team1Squad, scorecard?.match?.team1ShortName || '', scorecard?.match?.team1Name || '');
  }, [team1Squad, scorecard?.match?.team1ShortName, scorecard?.match?.team1Name]);

  const formattedTeam2Squad = useMemo(() => {
    return getFormattedSquad(team2Squad, scorecard?.match?.team2ShortName || '', scorecard?.match?.team2Name || '');
  }, [team2Squad, scorecard?.match?.team2ShortName, scorecard?.match?.team2Name]);

  // Squad helpers for Team 1 & Team 2
  const team1Playing11 = useMemo(() => formattedTeam1Squad.filter(p => p.isPlaying11), [formattedTeam1Squad]);
  const team1Bench = useMemo(() => formattedTeam1Squad.filter(p => !p.isPlaying11), [formattedTeam1Squad]);
  const team2Playing11 = useMemo(() => formattedTeam2Squad.filter(p => p.isPlaying11), [formattedTeam2Squad]);
  const team2Bench = useMemo(() => formattedTeam2Squad.filter(p => !p.isPlaying11), [formattedTeam2Squad]);

  // Composition metrics calculation
  const getSquadMetrics = (list: SquadPlayer[]) => {
    const batters = list.filter(p => getRoleCategory(p.role, p.isWicketKeeper) === 'bat').length;
    const wks = list.filter(p => getRoleCategory(p.role, p.isWicketKeeper) === 'wk').length;
    const ars = list.filter(p => getRoleCategory(p.role, p.isWicketKeeper) === 'ar').length;
    const bowlers = list.filter(p => getRoleCategory(p.role, p.isWicketKeeper) === 'bowl').length;
    const paceBowlers = list.filter(p => {
      const b = (p.bowlingStyle || '').toLowerCase();
      return b.includes('fast') || b.includes('pace') || b.includes('medium') || b.includes('seam');
    }).length;
    const spinBowlers = list.filter(p => {
      const b = (p.bowlingStyle || '').toLowerCase();
      return b.includes('spin') || b.includes('orthodox') || b.includes('break') || b.includes('chinaman') || b.includes('googly');
    }).length;
    const leftHanders = list.filter(p => (p.battingStyle || '').toLowerCase().includes('left')).length;
    const rightHanders = list.filter(p => (p.battingStyle || '').toLowerCase().includes('right')).length;
    return { batters, wks, ars, bowlers, paceBowlers, spinBowlers, leftHanders, rightHanders, total: list.length };
  };

  const team1Metrics = useMemo(() => getSquadMetrics(team1Playing11), [team1Playing11]);
  const team2Metrics = useMemo(() => getSquadMetrics(team2Playing11), [team2Playing11]);

  // Squad filter helper
  const filterSquadList = (list: SquadPlayer[]) => {
    return list.filter(p => {
      if (squadRoleFilter !== 'all') {
        const cat = getRoleCategory(p.role, p.isWicketKeeper);
        if (cat !== squadRoleFilter) return false;
      }
      if (squadSearchQuery.trim()) {
        const q = squadSearchQuery.toLowerCase().trim();
        const matchName = p.name.toLowerCase().includes(q);
        const matchRole = p.role.toLowerCase().includes(q);
        const matchBat = (p.battingStyle || '').toLowerCase().includes(q);
        const matchBowl = (p.bowlingStyle || '').toLowerCase().includes(q);
        if (!matchName && !matchRole && !matchBat && !matchBowl) return false;
      }
      return true;
    });
  };

  const getPlayerInitials = (name: string) => {
    if (!name) return 'PL';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  // Active Batting Team Squad and Yet-To-Bat calculation
  const didNotBatPlayers = useMemo(() => {
    if (!selectedInnings || !scorecard?.match) return [];
    const match = scorecard.match;
    const battingName = (selectedInnings.battingTeamName || '').toLowerCase();
    const team1Name = (match.team1Name || '').toLowerCase();
    const isTeam1Batting = (match.team1Id && selectedInnings.battingTeamId === match.team1Id) ||
      (battingName && team1Name && battingName.includes(team1Name));

    const targetSquad = isTeam1Batting ? (formattedTeam1Squad || []) : (formattedTeam2Squad || []);
    const battedPerformances = selectedInnings.battingPerformances || [];
    const battedPlayerNames = new Set(
      battedPerformances
        .map(b => (b?.playerName ? String(b.playerName).toLowerCase().trim() : ''))
        .filter(Boolean)
    );
    const battedPlayerIds = new Set(
      battedPerformances
        .map(b => b?.playerId)
        .filter((pid): pid is number => typeof pid === 'number' && pid > 0)
    );

    return targetSquad.filter(p => {
      if (!p || !p.isPlaying11) return false;
      if (p.id && battedPlayerIds.has(p.id)) return false;
      const lower = (p.name || '').toLowerCase().trim();
      if (!lower) return false;
      for (const bName of battedPlayerNames) {
        if (lower.includes(bName) || bName.includes(lower)) return false;
      }
      return true;
    });
  }, [selectedInnings, scorecard?.match, formattedTeam1Squad, formattedTeam2Squad]);

  // Current bowling team ID and squad (hoisted above early returns to prevent Rules of Hooks violations)
  const currentBowlingTeamId = liveState?.bowlingTeamId || selectedInnings?.bowlingTeamId;

  const bowlingSquad = useMemo(() => {
    const t1Id = scorecard?.match?.team1Id;
    const t2Id = scorecard?.match?.team2Id;
    let squad: Player[] = [];
    if (currentBowlingTeamId && t1Id && currentBowlingTeamId === t1Id && team1Squad.length > 0) {
      squad = team1Squad;
    } else if (currentBowlingTeamId && t2Id && currentBowlingTeamId === t2Id && team2Squad.length > 0) {
      squad = team2Squad;
    } else if (team1Squad.length > 0 || team2Squad.length > 0) {
      squad = [...team1Squad, ...team2Squad];
    }
    return squad;
  }, [currentBowlingTeamId, scorecard?.match?.team1Id, scorecard?.match?.team2Id, team1Squad, team2Squad]);

  if (loading) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center space-y-4">
        <div className="relative">
          <div className="w-14 h-14 border-4 border-slate-800 border-t-blue-600 rounded-full animate-spin" />
          <Radio className="w-5 h-5 text-blue-400 absolute inset-0 m-auto animate-pulse" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-sm font-bold text-white font-display">Cricbuzz Match Arena</p>
          <p className="text-xs text-slate-400 font-mono">Syncing real-time telemetry, scorecard & commentary...</p>
        </div>
      </div>
    );
  }

  if (!scorecard) {
    return (
      <div className="max-w-md mx-auto py-24 text-center space-y-4">
        <Calendar className="w-12 h-12 text-slate-600 mx-auto" />
        <h2 className="text-xl font-bold text-white">Scorecard Not Found</h2>
        <Link to="/heroes/matches" className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-slate-950 font-bold text-xs shadow-sm">
          Back to Matches
        </Link>
      </div>
    );
  }

  const { match, innings } = scorecard;
  const isLive = match.status === 'Live';
  const isCompleted = match.status === 'Completed';
  const isScheduled = match.status === 'Scheduled' || match.status === 'Upcoming';
  const canManage = Boolean(
    (user && (match.createdByUserId == user.id || Number(match.createdByUserId) === Number(user.id))) ||
    isAdmin ||
    isSuperAdmin
  );
  const canScore = Boolean(canManage && match.status !== 'Completed');

  // Dynamic live score calculation for both teams (Fixes "Yet to bat" bug in screenshot)
  const team1Innings = innings.find(i => 
    (match.team1Id && i.battingTeamId === match.team1Id) || 
    (i.battingTeamName && match.team1Name && i.battingTeamName.toLowerCase().includes(match.team1Name.toLowerCase())) ||
    (i.battingTeamName && match.team1ShortName && i.battingTeamName.toLowerCase().includes(match.team1ShortName.toLowerCase()))
  );

  const team2Innings = innings.find(i => 
    (match.team2Id && i.battingTeamId === match.team2Id) || 
    (i.battingTeamName && match.team2Name && i.battingTeamName.toLowerCase().includes(match.team2Name.toLowerCase())) ||
    (i.battingTeamName && match.team2ShortName && i.battingTeamName.toLowerCase().includes(match.team2ShortName.toLowerCase()))
  );

  const isTeam1BattingLive = liveState && (
    (match.team1Id && liveState.battingTeamId === match.team1Id) ||
    (liveState.battingTeamName && match.team1Name && liveState.battingTeamName.toLowerCase().includes(match.team1Name.toLowerCase()))
  );

  const isTeam2BattingLive = liveState && (
    (match.team2Id && liveState.battingTeamId === match.team2Id) ||
    (liveState.battingTeamName && match.team2Name && liveState.battingTeamName.toLowerCase().includes(match.team2Name.toLowerCase()))
  );

  // Formatted scores for Team 1
  const team1Score = isScheduled
    ? 'Yet to bat'
    : isTeam1BattingLive
    ? `${liveState.totalRuns}/${liveState.wickets}`
    : team1Innings && (team1Innings.totalRuns > 0 || team1Innings.wickets > 0 || team1Innings.overs > 0 || isLive || isCompleted)
    ? `${team1Innings.totalRuns}/${team1Innings.wickets}`
    : match.team1ScoreSummary && match.team1ScoreSummary !== 'Yet to bat'
    ? match.team1ScoreSummary
    : 'Yet to bat';

  const team1Overs = isScheduled
    ? ''
    : isTeam1BattingLive
    ? `${liveState.overs} Ov`
    : team1Innings && (team1Innings.totalRuns > 0 || team1Innings.wickets > 0 || team1Innings.overs > 0 || isLive || isCompleted)
    ? `${team1Innings.overs} Ov`
    : '';

  // Formatted scores for Team 2
  const team2Score = isScheduled
    ? 'Yet to bat'
    : isTeam2BattingLive
    ? `${liveState.totalRuns}/${liveState.wickets}`
    : team2Innings && (team2Innings.totalRuns > 0 || team2Innings.wickets > 0 || team2Innings.overs > 0 || isCompleted)
    ? `${team2Innings.totalRuns}/${team2Innings.wickets}`
    : match.team2ScoreSummary && match.team2ScoreSummary !== 'Yet to bat'
    ? match.team2ScoreSummary
    : 'Yet to bat';

  const team2Overs = isScheduled
    ? ''
    : isTeam2BattingLive
    ? `${liveState.overs} Ov`
    : team2Innings && (team2Innings.totalRuns > 0 || team2Innings.wickets > 0 || team2Innings.overs > 0 || isCompleted)
    ? `${team2Innings.overs} Ov`
    : '';

  // Cricbuzz Ball Badge Color Theme
  const getBallBadgeStyle = (ball: string) => {
    if (ball === 'W') return 'bg-rose-500 text-white font-black  animate-pulse';
    if (ball === '6') return 'bg-purple-600 text-white font-black  ring-1 ring-purple-400';
    if (ball === '4') return 'bg-blue-600 text-white font-black  ring-1 ring-blue-400';
    if (ball.includes('Wd') || ball.includes('Nb') || ball.includes('wd') || ball.includes('nb')) return 'bg-amber-400 text-slate-950 font-black';
    if (ball === '0' || ball === '•') return 'bg-slate-800 text-slate-400 font-bold border border-slate-700/80';
    return 'bg-blue-600 text-slate-950 font-extrabold shadow-sm';
  };

  // Cricbuzz Signature Dismissal Formatter: shows who took the wicket (bowler) and who took the catch (fielder)
  const renderDismissal = (b: BattingPerformance) => {
    if (b.isNotOut) {
      return <span className="text-blue-400 font-bold font-mono">not out</span>;
    }

    const dismissalType = (b.dismissal || 'Out').trim();
    const lower = dismissalType.toLowerCase();
    const bowler = b.bowlerName?.trim();
    const fielder = b.fielderName?.trim();

    // Already formatted string like "c Rohit b Varma"
    if (lower.startsWith('c ') || lower.startsWith('b ') || lower.startsWith('lbw ') || lower.includes(' b ')) {
      return <span className="text-slate-300 font-medium text-xs font-sans">{dismissalType}</span>;
    }

    if (lower.includes('caught') || lower === 'c') {
      if (fielder && bowler) {
        if (fielder.toLowerCase() === bowler.toLowerCase()) {
          return (
            <span className="text-slate-300 font-medium text-xs font-sans">
              c &amp; b <span className="font-bold text-white">{bowler}</span>
            </span>
          );
        }
        return (
          <span className="text-slate-300 font-medium text-xs font-sans">
            c <span className="font-bold text-white">{fielder}</span> b <span className="font-bold text-white">{bowler}</span>
          </span>
        );
      }
      if (fielder) {
        return (
          <span className="text-slate-300 font-medium text-xs font-sans">
            c <span className="font-bold text-white">{fielder}</span>
          </span>
        );
      }
      if (bowler) {
        return (
          <span className="text-slate-300 font-medium text-xs font-sans">
            c &amp; b <span className="font-bold text-white">{bowler}</span>
          </span>
        );
      }
      return <span className="text-slate-300 font-medium text-xs font-sans">c Sub</span>;
    }

    if (lower.includes('bowled')) {
      return (
        <span className="text-slate-300 font-medium text-xs font-sans">
          b <span className="font-bold text-white">{bowler || 'Bowler'}</span>
        </span>
      );
    }

    if (lower.includes('lbw')) {
      return (
        <span className="text-slate-300 font-medium text-xs font-sans">
          lbw b <span className="font-bold text-white">{bowler || 'Bowler'}</span>
        </span>
      );
    }

    if (lower.includes('run out')) {
      return (
        <span className="text-slate-300 font-medium text-xs font-sans">
          run out {fielder ? <>({<span className="font-bold text-white">{fielder}</span>})</> : ''}
        </span>
      );
    }

    if (lower.includes('stumped')) {
      return (
        <span className="text-slate-300 font-medium text-xs font-sans">
          st {fielder ? <>†<span className="font-bold text-white">{fielder}</span> </> : ''}b <span className="font-bold text-white">{bowler || 'Bowler'}</span>
        </span>
      );
    }

    if (lower.includes('hit wicket')) {
      return (
        <span className="text-slate-300 font-medium text-xs font-sans">
          hit wicket b <span className="font-bold text-white">{bowler || 'Bowler'}</span>
        </span>
      );
    }

    if (bowler) {
      return (
        <span className="text-slate-300 font-medium text-xs font-sans">
          {dismissalType} b <span className="font-bold text-white">{bowler}</span>
        </span>
      );
    }

    return <span className="text-slate-400 font-sans">{dismissalType}</span>;
  };

  const striker = liveState?.striker || selectedInnings?.battingPerformances?.filter(b => b.isNotOut)?.[0];
  const nonStriker = liveState?.nonStriker || selectedInnings?.battingPerformances?.filter(b => b.isNotOut)?.[1];
  const currentBowler = liveState?.currentBowler || selectedInnings?.bowlingPerformances?.[0];

  // Bowling team identification & name
  const currentBowlingTeamName = liveState?.bowlingTeamName || (currentBowlingTeamId === match.team1Id ? match.team1Name : match.team2Name) || 'Bowling Team';

  const handleChangeBowler = async () => {
    if (!id || !selectedNewBowlerId) return;
    try {
      setChangingBowler(true);
      const targetInnings = liveState?.currentInningsNumber || selectedInnings?.inningsNumber || ((match.currentInningsNumber ?? 0) > 0 ? (match.currentInningsNumber as number) : 1);
      const res = await cricketApi.changeBowler({
        matchId: Number(id),
        inningsNumber: targetInnings,
        bowlerId: selectedNewBowlerId
      });
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setShowChangeBowlerModal(false);
        const name = res.data.data.currentBowler?.playerName || 'selected bowler';
        setBowlerChangeSuccess(`Active bowler updated to ${name}.`);
        setTimeout(() => setBowlerChangeSuccess(null), 4000);
        await fetchScorecard(true);
      }
    } catch (err: any) {
      console.error('Failed to change bowler', err);
    } finally {
      setChangingBowler(false);
    }
  };

  // Calculate live partnership
  const livePartnershipRuns = (striker?.runs || 0) + (nonStriker?.runs || 0);
  const livePartnershipBalls = (striker?.balls || 0) + (nonStriker?.balls || 0);
  const livePartnershipRR = livePartnershipBalls > 0 ? ((livePartnershipRuns / livePartnershipBalls) * 6).toFixed(2) : '0.00';

  // Projected Scores
  const crr = liveState?.currentRunRate || selectedInnings?.runRate || 0;
  const currentTotalOvers = 20; // Standard T20 format default
  const remainingOvers = Math.max(0, currentTotalOvers - (liveState?.overs || selectedInnings?.overs || 0));
  const currentRuns = liveState?.totalRuns || selectedInnings?.totalRuns || 0;
  const projAtCrr = Math.round(currentRuns + (remainingOvers * crr));
  const projAt8 = Math.round(currentRuns + (remainingOvers * 8));
  const projAt10 = Math.round(currentRuns + (remainingOvers * 10));

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 space-y-6 pb-24 text-slate-100">
      {/* Ball celebration animation layer */}
      {shotCelebration && (
        <ScoreSideShotAnimation
          event={shotCelebration}
          onClose={() => setShotCelebration(null)}
        />
      )}

      {/* Breadcrumb & Live Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <Link 
          to="/heroes/matches" 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-blue-400 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Match Center</span>
        </Link>

        <div className="flex items-center gap-2">
          {isLive && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 font-mono text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span>LIVE TELEMETRY</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => fetchScorecard(true)}
            disabled={refreshing}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition cursor-pointer"
            title="Refresh Live Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-400' : ''}`} />
          </button>
        </div>
      </div>

      {bowlerChangeSuccess && (
        <div className="p-3 rounded-2xl bg-blue-600/15 border border-blue-600/30 text-blue-300 font-mono text-xs flex items-center justify-between shadow-lg animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
            <span>{bowlerChangeSuccess}</span>
          </div>
          <button type="button" onClick={() => setBowlerChangeSuccess(null)} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. CRICBUZZ GRAND MATCH HERO SCORECARD CARD                                */}
      {/* ========================================================================= */}
      <section className={`glass-panel p-5 sm:p-7 rounded-3xl border bg-gradient-to-br from-[#0b1329] via-[#090e1d] to-[#060913] shadow-2xl relative overflow-hidden transition-all duration-500 ${
        shotCelebration?.type === 'WICKET'
          ? 'border-2 border-rose-500 ring-2 ring-rose-500/80 '
          : shotCelebration?.type === 'SIX'
          ? 'border-2 border-blue-500  '
          : shotCelebration?.type === 'FOUR'
          ? 'border-2 border-blue-500  '
          : 'border-slate-800/90'
      }`}>
        {shotCelebration && (
          <ScoreSideShotAnimation
            event={shotCelebration}
            autoCloseMs={2300}
            onClose={() => setShotCelebration(null)}
          />
        )}
        {/* Subtle cricket pitch green spotlight glow */}
        

        {/* Top Series & Match Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80 text-xs">
          <div className="flex items-center gap-2 truncate">
            <span className="font-extrabold text-white tracking-wide uppercase font-display">
              {match.tournamentName || 'Bilateral International Series'}
            </span>
            <span className="text-slate-600 font-black">•</span>
            <span className="font-mono text-blue-400 font-bold">
              {match.matchNumber || match.matchType || 'T20 Match'}
            </span>
            <span className="text-slate-600 font-black">•</span>
            <span className="text-slate-400 truncate flex items-center gap-1">
              <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
              <span>{match.venue}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase font-mono ${
              isLive
                ? 'bg-rose-500 text-white shadow-md shadow-sm animate-pulse'
                : isCompleted
                ? 'bg-blue-600/15 text-blue-300 border border-blue-600/30'
                : 'bg-slate-800 text-slate-300'
            }`}>
              {isLive ? '● LIVE' : match.status}
            </span>
          </div>
        </div>

        {/* Cricbuzz Signature Head-to-Head Scoreboard / Countdown Rows */}
        {isScheduled ? (
          <div className="my-5 p-5 sm:p-6 rounded-3xl bg-slate-950/70 border border-slate-800/80 shadow-2xl">
            {/* Cricbuzz Head to Head Teams Strip */}
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              {/* Team 1 */}
              <div className="flex items-center gap-3.5">
                <div className="w-12 sm:w-14 h-12 sm:h-14 rounded-2xl overflow-hidden bg-slate-950 border border-slate-700/80 shrink-0 flex items-center justify-center shadow-lg">
                  {match.team1Logo ? (
                    <img src={match.team1Logo} alt={match.team1Name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-lg sm:text-xl font-black text-amber-400 font-mono">
                      {match.team1ShortName || match.team1Name.substring(0, 3).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-white font-display leading-tight">{match.team1Name}</h3>
                  <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">{match.team1ShortName}</span>
                </div>
              </div>

              {/* VS Crest */}
              <div className="flex flex-col items-center shrink-0">
                <span className="px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-400 font-mono font-black text-xs uppercase shadow-inner">
                  VS
                </span>
              </div>

              {/* Team 2 */}
              <div className="flex items-center gap-3.5 flex-row-reverse text-right">
                <div className="w-12 sm:w-14 h-12 sm:h-14 rounded-2xl overflow-hidden bg-slate-950 border border-slate-700/80 shrink-0 flex items-center justify-center shadow-lg">
                  {match.team2Logo ? (
                    <img src={match.team2Logo} alt={match.team2Name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-lg sm:text-xl font-black text-blue-400 font-mono">
                      {match.team2ShortName || match.team2Name.substring(0, 3).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-white font-display leading-tight">{match.team2Name}</h3>
                  <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">{match.team2ShortName}</span>
                </div>
              </div>
            </div>

            {/* Countdown Clock Banner */}
            <MatchCountdown
              matchDate={match.matchDate}
              startTime={match.startTime}
              status={match.status}
              variant="banner"
              tossWinnerName={match.tossWinnerName}
              tossDecision={match.tossDecision}
              venue={match.venue}
              city={match.city}
              onCountdownComplete={() => fetchScorecard(true)}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-5">
            {/* Team 1 Score Box */}
            <div className={`p-4 rounded-2xl border transition-all flex items-center justify-between ${
              isTeam1BattingLive
                ? 'bg-slate-900/90 border-blue-600/60 shadow-sm '
                : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
            }`}>
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl overflow-hidden bg-slate-950 border border-slate-700/80 shrink-0 flex items-center justify-center shadow-md">
                  {match.team1Logo ? (
                    <img src={match.team1Logo} alt={match.team1Name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-lg font-black text-amber-400 font-mono">
                      {match.team1ShortName || match.team1Name.substring(0, 3).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-white font-display leading-tight">{match.team1Name}</h3>
                    {isTeam1BattingLive && (
                      <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" title="Currently Batting" />
                    )}
                  </div>
                  <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                    {match.team1ShortName}
                  </span>
                </div>
              </div>

              <div className="text-right font-mono">
                <div className={`text-2xl sm:text-3xl font-black tracking-tight ${
                  team1Score !== 'Yet to bat'
                    ? (isTeam1BattingLive || (isCompleted && match.winnerTeamId === match.team1Id) ? 'text-blue-400' : 'text-white')
                    : 'text-slate-500 text-base font-bold'
                }`}>
                  {team1Score}
                </div>
                {team1Overs && (
                  <div className="text-[11px] font-bold text-slate-400">{team1Overs}</div>
                )}
              </div>
            </div>

            {/* Team 2 Score Box */}
            <div className={`p-4 rounded-2xl border transition-all flex items-center justify-between ${
              isTeam2BattingLive
                ? 'bg-slate-900/90 border-blue-600/60 shadow-sm '
                : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
            }`}>
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl overflow-hidden bg-slate-950 border border-slate-700/80 shrink-0 flex items-center justify-center shadow-md">
                  {match.team2Logo ? (
                    <img src={match.team2Logo} alt={match.team2Name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-lg font-black text-blue-400 font-mono">
                      {match.team2ShortName || match.team2Name.substring(0, 3).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-white font-display leading-tight">{match.team2Name}</h3>
                    {isTeam2BattingLive && (
                      <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" title="Currently Batting" />
                    )}
                  </div>
                  <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                    {match.team2ShortName}
                  </span>
                </div>
              </div>

              <div className="text-right font-mono">
                <div className={`text-2xl sm:text-3xl font-black tracking-tight ${
                  team2Score !== 'Yet to bat'
                    ? (isTeam2BattingLive || (isCompleted && match.winnerTeamId === match.team2Id) ? 'text-blue-400' : 'text-white')
                    : 'text-slate-500 text-base font-bold'
                }`}>
                  {team2Score}
                </div>
                {team2Overs && (
                  <div className="text-[11px] font-bold text-slate-400">{team2Overs}</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Cricbuzz Match Equation / Toss Status Line */}
        <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-300 font-bold">
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {match.resultSummary || (
                isScheduled
                  ? match.tossWinnerName
                    ? `${match.tossWinnerName} won the toss & chose to ${match.tossDecision || 'bat'}`
                    : `Match starts at ${formatMatchSchedule(match.matchDate, match.startTime)}`
                  : (liveState?.statusSummary 
                      ? liveState.statusSummary 
                      : match.tossWinnerName 
                      ? `${match.tossWinnerName} opted to ${match.tossDecision || 'bat'} • Match in progress`
                      : 'Match in progress')
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {canScore && (
              <Link
                to={`/heroes/admin/scorer?matchId=${match.id}`}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md shadow-sm active:scale-95 transition"
              >
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                <span>Live Scorer</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                fetchMatchReport();
                setShowReportModal(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs flex items-center gap-1.5 border border-slate-700 transition cursor-pointer"
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>Awards & Report</span>
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. CRICBUZZ APP NAVIGATION TABS                                            */}
      {/* ========================================================================= */}
      <div className="flex items-center gap-1 sm:gap-2 border-b border-slate-800 overflow-x-auto pb-1 custom-scrollbar">
        {[
          { id: 'live', label: '🔴 Live / Telemetry' },
          { id: 'scorecard', label: '📊 Scorecard' },
          { id: 'squads', label: '👥 Squads / Playing XI' },
          { id: 'overs', label: '🎯 Overs & Highlights' },
          { id: 'info', label: 'ℹ️ Match Info' }
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              hasUserChangedTabRef.current = true;
              setActiveTab(tab.id as any);
            }}
            className={`px-4 py-2.5 text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-slate-900/90 text-blue-400 rounded-t-xl border-t border-x border-slate-800 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ========================================================================= */}
      {/* 3. TAB CONTENT: 🔴 LIVE / TELEMETRY (Cricbuzz Live Experience)             */}
      {/* ========================================================================= */}
      {activeTab === 'live' && (
        isScheduled ? (
          <div className="glass-panel p-6 sm:p-10 rounded-3xl border border-slate-800 bg-slate-900/80 shadow-2xl text-center space-y-6 animate-in fade-in">
            <div className="max-w-md mx-auto space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-blue-600/10 border border-slate-800 text-blue-400 mx-auto flex items-center justify-center shadow-lg">
                <Clock className="w-8 h-8 animate-pulse" />
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white font-display">
                Match Yet To Begin
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 font-sans leading-relaxed">
                Live pitch telemetry, ball-by-ball commentary, and live scores will start streaming here automatically as soon as the first delivery is bowled.
              </p>
            </div>

            <div className="max-w-xl mx-auto">
              <MatchCountdown
                matchDate={match.matchDate}
                startTime={match.startTime}
                status={match.status}
                variant="banner"
                tossWinnerName={match.tossWinnerName}
                tossDecision={match.tossDecision}
                venue={match.venue}
                city={match.city}
                onCountdownComplete={() => fetchScorecard(true)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  hasUserChangedTabRef.current = true;
                  setActiveTab('squads');
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs border border-slate-700 transition cursor-pointer"
              >
                👥 View Playing XI & Squads
              </button>
              <button
                type="button"
                onClick={() => {
                  hasUserChangedTabRef.current = true;
                  setActiveTab('info');
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs border border-slate-700 transition cursor-pointer"
              >
                ℹ️ View Match Details
              </button>
              {canScore && (
                <Link
                  to={`/heroes/admin/scorer?matchId=${match.id}`}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-sm transition"
                >
                  <Radio className="w-4 h-4 animate-pulse" />
                  <span>Open Scorer Console</span>
                </Link>
              )}
            </div>
          </div>
        ) : (
        <div className="space-y-6 animate-in fade-in">
          {/* Batters & Bowler Mini Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Live Batters Table (2 cols on large screen) */}
            <div className="lg:col-span-2 glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/80 space-y-4 shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider font-mono">
                  <Activity className="w-4 h-4 text-blue-400" />
                  <span>Current Batters</span>
                </div>
                <div className="text-[11px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                  Partnership: {livePartnershipRuns}* ({livePartnershipBalls}b) • RR {livePartnershipRR}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800 font-mono">
                    <tr>
                      <th className="p-2.5">Batter</th>
                      <th className="p-2.5 text-right">R</th>
                      <th className="p-2.5 text-right">B</th>
                      <th className="p-2.5 text-right">4s</th>
                      <th className="p-2.5 text-right">6s</th>
                      <th className="p-2.5 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono font-semibold">
                    {/* Striker Row */}
                    <tr className="bg-blue-600/10 hover:bg-blue-600/15">
                      <td className="p-2.5">
                        <span className="font-bold text-white flex items-center gap-1.5">
                          <span className="text-blue-400 font-black text-sm">*</span>
                          <span className="hover:underline">{striker?.playerName || 'Striker'}</span>
                        </span>
                      </td>
                      <td className="p-2.5 text-right font-black text-blue-400 text-sm">{striker?.runs ?? 0}</td>
                      <td className="p-2.5 text-right text-slate-400">{striker?.balls ?? 0}</td>
                      <td className="p-2.5 text-right text-blue-400 font-bold">{striker?.fours ?? 0}</td>
                      <td className="p-2.5 text-right text-purple-400 font-bold">{striker?.sixes ?? 0}</td>
                      <td className="p-2.5 text-right font-bold text-white">
                        {striker && striker.balls > 0 ? ((striker.runs / striker.balls) * 100).toFixed(1) : (striker?.strikeRate?.toFixed(1) || '0.0')}
                      </td>
                    </tr>

                    {/* Non-Striker Row */}
                    <tr className="hover:bg-slate-800/40">
                      <td className="p-2.5">
                        <span className="font-bold text-slate-200 flex items-center gap-1.5 pl-3">
                          <span className="hover:underline">{nonStriker?.playerName || 'Non-Striker'}</span>
                        </span>
                      </td>
                      <td className="p-2.5 text-right font-black text-white text-sm">{nonStriker?.runs ?? 0}</td>
                      <td className="p-2.5 text-right text-slate-400">{nonStriker?.balls ?? 0}</td>
                      <td className="p-2.5 text-right text-slate-300 font-bold">{nonStriker?.fours ?? 0}</td>
                      <td className="p-2.5 text-right text-slate-300 font-bold">{nonStriker?.sixes ?? 0}</td>
                      <td className="p-2.5 text-right font-bold text-slate-300">
                        {nonStriker && nonStriker.balls > 0 ? ((nonStriker.runs / nonStriker.balls) * 100).toFixed(1) : (nonStriker?.strikeRate?.toFixed(1) || '0.0')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Cricbuzz Recent Deliveries Strip */}
              <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                  Recent Deliveries:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {allCommentaryBalls.slice(0, 8).map((b) => (
                    <button
                      key={b.id || Math.random()}
                      type="button"
                      onClick={() => {
                        if (b.ballDisplay === 'W' || b.isWicket) {
                          setShotCelebration({
                            type: 'WICKET',
                            batsmanName: b.batsmanName || striker?.playerName,
                            bowlerName: currentBowler?.playerName,
                            id: b.id || Date.now()
                          });
                        } else if (b.ballDisplay === '4' || b.ballDisplay.includes('4')) {
                          setShotCelebration({
                            type: 'FOUR',
                            batsmanName: b.batsmanName || striker?.playerName,
                            id: b.id || Date.now()
                          });
                        } else if (b.ballDisplay === '6' || b.ballDisplay.includes('6')) {
                          setShotCelebration({
                            type: 'SIX',
                            batsmanName: b.batsmanName || striker?.playerName,
                            id: b.id || Date.now(),
                            distanceMeters: Math.floor(Math.random() * 25) + 88
                          });
                        }
                      }}
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] font-black cursor-pointer transition-transform hover:scale-110 active:scale-90 ${getBallBadgeStyle(b.ballDisplay)} ${
                        b.ballDisplay === 'W' || b.isWicket
                          ? 'ring-2 ring-rose-400 animate-pulse'
                          : b.ballDisplay === '4'
                          ? 'ring-2 ring-blue-300 animate-badge-four'
                          : b.ballDisplay === '6'
                          ? 'ring-2 ring-amber-300 animate-badge-six'
                          : ''
                      }`}
                      title={b.commentary || `${b.ballDisplay} runs${b.ballDisplay === '4' || b.ballDisplay === '6' || b.ballDisplay === 'W' || b.isWicket ? ' (Click to replay cricket animation)' : ''}`}
                    >
                      {b.ballDisplay}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Bowler Box (1 col on large screen) */}
            <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/80 space-y-4 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider font-mono">
                    <Zap className="w-4 h-4 text-blue-400" />
                    <span>Current Bowler</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold ${
                      isCompleted
                        ? 'text-slate-400 bg-slate-800/60 border-slate-700'
                        : 'text-blue-400 bg-blue-500/10 border-blue-500/20'
                    }`}>
                      {isCompleted ? 'FINAL BOWLER' : 'ACTIVE'}
                    </span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedNewBowlerId(currentBowler?.playerId || null);
                          setShowChangeBowlerModal(true);
                        }}
                        className="px-2.5 py-0.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/40 text-[10px] font-bold font-mono transition cursor-pointer flex items-center gap-1 shadow-sm"
                        title="Change Live Bowler"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Change</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="pt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-base font-black text-white font-display">
                      {currentBowler?.playerName || 'Current Bowler'}
                    </h4>
                    <span className="text-xs font-mono font-bold text-blue-400">
                      {currentBowler?.wickets ?? 0} - {currentBowler?.runsConceded ?? 0}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-2 text-center font-mono">
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Overs</div>
                      <div className="text-sm font-bold text-white">{currentBowler?.overs ?? 0}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Maidens</div>
                      <div className="text-sm font-bold text-white">{currentBowler?.maidens ?? 0}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Runs</div>
                      <div className="text-sm font-bold text-white">{currentBowler?.runsConceded ?? 0}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Econ</div>
                      <div className="text-sm font-bold text-blue-400">{currentBowler?.economyRate?.toFixed(2) ?? '0.00'}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Match Equation Cards */}
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5 font-mono text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Current Run Rate:</span>
                  <span className="font-bold text-blue-400">{crr.toFixed(2)}</span>
                </div>
                {liveState?.requiredRunRate ? (
                  <div className="flex justify-between text-amber-300 font-bold">
                    <span>Required Run Rate:</span>
                    <span>{liveState.requiredRunRate.toFixed(2)}</span>
                  </div>
                ) : (
                  <div className="flex justify-between text-slate-400 text-[11px]">
                    <span>Projected Score (at {crr.toFixed(1)} RR):</span>
                    <span className="font-bold text-white">{projAtCrr}</span>
                  </div>
                )}
              </div>
            </div>
          </div>


          {/* Ball-by-Ball Live Cricbuzz Commentary Stream */}
          <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-800 bg-slate-900/70 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-extrabold text-white font-mono uppercase tracking-wider flex items-center gap-2">
                <Radio className="w-4 h-4 text-rose-500 animate-pulse" />
                <span>Live Commentary & Ball-by-Ball</span>
              </h3>
              <span className="text-[11px] font-mono text-slate-400">
                Latest updates directly from the scorer pitch
              </span>
            </div>

            {allCommentaryBalls.length > 0 ? (
              <div className="divide-y divide-slate-800/80 space-y-2">
                {allCommentaryBalls.slice(0, 15).map((ball, idx) => (
                  <div key={ball.id || idx} className="pt-3 pb-2 flex items-start gap-3.5 hover:bg-slate-900/40 p-2 rounded-2xl transition">
                    <div className="flex flex-col items-center shrink-0 w-12 text-center font-mono">
                      <span className="text-xs font-black text-white">{ball.overNumber}.{ball.ballNumber}</span>
                      <span className={`mt-1 w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black ${getBallBadgeStyle(ball.ballDisplay)}`}>
                        {ball.ballDisplay}
                      </span>
                    </div>

                    <div className="flex-1 space-y-0.5">
                      <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
                        <span className="text-white">{ball.bowlerName || 'Bowler'}</span>
                        <span className="text-slate-500">to</span>
                        <span className="text-blue-400 font-extrabold">{ball.batsmanName || 'Batsman'}</span>
                        {ball.runsScored === 4 && <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300 font-black">FOUR</span>}
                        {ball.runsScored === 6 && <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 font-black">SIX</span>}
                        {ball.isWicket && <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 font-black">WICKET</span>}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed font-sans">
                        {ball.commentary || `${ball.bowlerName} delivers to ${ball.batsmanName}, score outcome is ${ball.ballDisplay}.`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-slate-500 text-xs font-mono">
                Ball-by-ball commentary will start streaming once play begins.
              </div>
            )}
          </div>
        </div>
        )
      )}

      {/* ========================================================================= */}
      {/* 4. TAB CONTENT: 📊 FULL SCORECARD (Cricbuzz Complete Scorecard)            */}
      {/* ========================================================================= */}
      {activeTab === 'scorecard' && (
        isScheduled || innings.length === 0 ? (
          <div className="glass-panel p-8 sm:p-12 rounded-3xl border border-slate-800 bg-slate-900/80 shadow-2xl text-center space-y-5 animate-in fade-in">
            <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 text-slate-400 mx-auto flex items-center justify-center shadow-md">
              <Calendar className="w-7 h-7 text-blue-400" />
            </div>
            <div className="max-w-md mx-auto space-y-2">
              <h3 className="text-lg sm:text-xl font-bold text-white font-display">
                Scorecard Not Yet Available
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 font-sans leading-relaxed">
                {isScheduled
                  ? `Match is scheduled to start at ${formatMatchSchedule(match.matchDate, match.startTime)}. Full batting and bowling scorecards will be published once play begins.`
                  : 'Scorecard data is not yet recorded for this match.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  hasUserChangedTabRef.current = true;
                  setActiveTab('squads');
                }}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-400 text-slate-950 font-bold text-xs shadow-md shadow-sm transition cursor-pointer"
              >
                👥 View Squads & Rosters
              </button>
              <button
                type="button"
                onClick={() => {
                  hasUserChangedTabRef.current = true;
                  setActiveTab('info');
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition cursor-pointer"
              >
                ℹ️ Match Info
              </button>
            </div>
          </div>
        ) : (
        <div className="space-y-6 animate-in fade-in">
          {/* Innings Switcher Tabs */}
          <div className="flex flex-wrap gap-2.5">
            {innings.map((inn) => (
              <button
                key={inn.inningsNumber}
                type="button"
                onClick={() => setActiveInningsTab(inn.inningsNumber)}
                className={`px-5 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer font-mono ${
                  activeInningsTab === inn.inningsNumber
                    ? 'bg-gradient-to-r from-blue-600 to-blue-600 text-slate-950 shadow-md shadow-sm scale-[1.02]'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {inn.battingTeamName} {inn.inningsNumber === 1 ? '1st' : '2nd'} Innings ({inn.totalRuns}/{inn.wickets} in {inn.overs} Ov)
              </button>
            ))}
          </div>

          {selectedInnings && (
            <div className="space-y-6">
              {/* Batting Scorecard Table */}
              <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-800 bg-slate-900/80 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <h3 className="text-sm font-black text-white font-mono uppercase tracking-wider">
                    {selectedInnings.battingTeamName} Batting Scorecard
                  </h3>
                  <span className="text-xs font-mono font-bold text-blue-400">
                    {selectedInnings.totalRuns}/{selectedInnings.wickets} ({selectedInnings.overs} Ov, RR {selectedInnings.runRate})
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800 font-mono">
                      <tr>
                        <th className="p-3">Batter</th>
                        <th className="p-3">Dismissal</th>
                        <th className="p-3 text-right">R</th>
                        <th className="p-3 text-right">B</th>
                        <th className="p-3 text-right">4s</th>
                        <th className="p-3 text-right">6s</th>
                        <th className="p-3 text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                      {selectedInnings.battingPerformances.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-800/40">
                          <td className="p-3">
                            <Link to={`/players/${b.playerId}`} className="font-bold text-white hover:text-blue-400 transition">
                              {b.playerName}
                            </Link>
                          </td>
                          <td className="p-3 text-slate-400 font-sans">
                            {renderDismissal(b)}
                          </td>
                          <td className="p-3 text-right font-black text-white text-sm font-mono">{b.runs}</td>
                          <td className="p-3 text-right text-slate-400 font-mono">{b.balls}</td>
                          <td className="p-3 text-right font-mono">
                            {b.fours > 0 ? (
                              <button
                                type="button"
                                onClick={() => setShotCelebration({
                                  type: 'FOUR',
                                  batsmanName: b.playerName,
                                  id: Date.now()
                                })}
                                className="px-2 py-0.5 rounded-md bg-blue-500/20 hover:bg-blue-500/40 text-blue-300 font-black hover:scale-110 active:scale-95 transition cursor-pointer border border-blue-500/30"
                                title={`Replay ${b.playerName}'s FOUR`}
                              >
                                {b.fours}
                              </button>
                            ) : (
                              b.fours
                            )}
                          </td>
                          <td className="p-3 text-right font-mono">
                            {b.sixes > 0 ? (
                              <button
                                type="button"
                                onClick={() => setShotCelebration({
                                  type: 'SIX',
                                  batsmanName: b.playerName,
                                  id: Date.now(),
                                  distanceMeters: Math.floor(Math.random() * 25) + 88
                                })}
                                className="px-2 py-0.5 rounded-md bg-purple-500/20 hover:bg-purple-500/40 text-purple-300 font-black hover:scale-110 active:scale-95 transition cursor-pointer border border-slate-800"
                                title={`Replay ${b.playerName}'s SIX`}
                              >
                                {b.sixes}
                              </button>
                            ) : (
                              <span className="text-slate-400">{b.sixes}</span>
                            )}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-blue-400">{b.strikeRate.toFixed(1)}</td>
                        </tr>
                      ))}

                      {/* Extras Row */}
                      <tr className="bg-slate-950/60 font-mono font-bold">
                        <td colSpan={2} className="p-3 text-slate-400">
                          Extras (w {selectedInnings.wides}, nb {selectedInnings.noBalls}, b {selectedInnings.byes}, lb {selectedInnings.legByes})
                        </td>
                        <td colSpan={5} className="p-3 text-right text-amber-400 font-black text-sm">{selectedInnings.extras}</td>
                      </tr>

                      {/* Total Score Row */}
                      <tr className="bg-slate-950 font-black text-sm font-mono border-t border-slate-700">
                        <td colSpan={2} className="p-3 text-white">
                          TOTAL ({selectedInnings.overs} Overs, RR {selectedInnings.runRate})
                        </td>
                        <td colSpan={5} className="p-3 text-right text-blue-400 text-xl">
                          {selectedInnings.totalRuns}/{selectedInnings.wickets}
                        </td>
                      </tr>

                      {/* Cricbuzz Yet to Bat / Did Not Bat Row */}
                      {didNotBatPlayers.length > 0 && (
                        <tr className="bg-slate-950/70 border-t border-slate-800/80">
                          <td colSpan={7} className="p-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                              <span className="font-bold text-slate-400 uppercase tracking-wider text-[11px]">Yet to Bat:</span>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                {didNotBatPlayers.map((player, idx) => (
                                  <React.Fragment key={player.id || idx}>
                                    <Link
                                      to={player.id ? `/players/${player.id}` : '#'}
                                      className="text-white hover:text-blue-400 font-semibold transition"
                                    >
                                      {player.name}
                                      {player.isWicketKeeper ? ' (wk)' : ''}
                                      {player.isCaptain ? ' (c)' : ''}
                                    </Link>
                                    {idx < didNotBatPlayers.length - 1 && <span className="text-slate-600 font-bold">•</span>}
                                  </React.Fragment>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}

                      {/* Cricbuzz Fall of Wickets Row */}
                      {selectedInnings?.battingPerformances && selectedInnings.battingPerformances.some(b => b && !b.isNotOut) && (
                        <tr className="bg-slate-950/40 border-t border-slate-800/80">
                          <td colSpan={7} className="p-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                              <span className="font-bold text-slate-400 uppercase tracking-wider text-[11px]">Fall of Wickets:</span>
                              <div className="flex flex-wrap items-center gap-2">
                                {selectedInnings.battingPerformances
                                  .filter(b => b && !b.isNotOut)
                                  .map((b, idx) => (
                                    <span key={b.id || idx} className="bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800 text-slate-300">
                                      <span className="text-rose-400 font-bold">{idx + 1}-{b.runs}</span> ({b.playerName || 'Batter'}, {selectedInnings.overs} ov)
                                    </span>
                                  ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bowling Scorecard Table */}
              <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-800 bg-slate-900/80 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <h3 className="text-sm font-black text-white font-mono uppercase tracking-wider">
                    {selectedInnings.bowlingTeamName} Bowling Figures
                  </h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-950/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                      <tr>
                        <th className="p-3">Bowler</th>
                        <th className="p-3 text-right">O</th>
                        <th className="p-3 text-right">M</th>
                        <th className="p-3 text-right">R</th>
                        <th className="p-3 text-right font-bold text-blue-400">W</th>
                        <th className="p-3 text-right font-bold text-blue-400">ECON</th>
                        <th className="p-3 text-right">WD</th>
                        <th className="p-3 text-right">NB</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                      {selectedInnings.bowlingPerformances.map((bowl) => (
                        <tr key={bowl.id} className="hover:bg-slate-800/40">
                          <td className="p-3 font-sans">
                            <Link to={`/players/${bowl.playerId}`} className="font-bold text-white hover:text-blue-400 transition">
                              {bowl.playerName}
                            </Link>
                          </td>
                          <td className="p-3 text-right text-slate-300">{bowl.overs}</td>
                          <td className="p-3 text-right text-slate-300">{bowl.maidens}</td>
                          <td className="p-3 text-right text-slate-300">{bowl.runsConceded}</td>
                          <td className="p-3 text-right">
                            {bowl.wickets > 0 ? (
                              <button
                                type="button"
                                onClick={() => setShotCelebration({
                                  type: 'WICKET',
                                  bowlerName: bowl.playerName,
                                  id: Date.now()
                                })}
                                className="px-2 py-0.5 rounded-md bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 font-black hover:scale-110 active:scale-95 transition cursor-pointer border border-rose-500/30"
                                title={`Replay ${bowl.playerName}'s WICKET celebration`}
                              >
                                {bowl.wickets}
                              </button>
                            ) : (
                              <span className="font-black text-blue-400 text-sm">{bowl.wickets}</span>
                            )}
                          </td>
                          <td className="p-3 text-right font-bold text-blue-400">{bowl.economyRate.toFixed(2)}</td>
                          <td className="p-3 text-right text-slate-400">{bowl.wides}</td>
                          <td className="p-3 text-right text-slate-400">{bowl.noBalls}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
        )
      )}

      {/* ========================================================================= */}
      {/* 5. TAB CONTENT: 👥 SQUADS / PLAYING XI (Cricbuzz Broadcast Rosters)        */}
      {/* ========================================================================= */}
      {activeTab === 'squads' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* SQUADS COMMAND & FILTER CENTER */}
          <div className="glass-panel p-4 sm:p-5 rounded-3xl border border-slate-800 bg-slate-900/90 shadow-2xl space-y-4">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Team Selector Segmented Pills */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950/80 rounded-2xl border border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setSquadTabTeam('all')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    squadTabTeam === 'all'
                      ? 'bg-gradient-to-r from-blue-600 to-blue-600 text-slate-950 shadow-md shadow-sm font-black'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>Both Teams</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSquadTabTeam('team1')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    squadTabTeam === 'team1'
                      ? 'bg-gradient-to-r from-blue-600 to-blue-600 text-slate-950 shadow-md shadow-sm font-black'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  {match.team1Logo ? (
                    <img src={match.team1Logo} alt={match.team1Name} className="w-4 h-4 rounded-full object-cover" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                  )}
                  <span>{match.team1ShortName || match.team1Name}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-900/60 font-mono">
                    {team1Playing11.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSquadTabTeam('team2')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    squadTabTeam === 'team2'
                      ? 'bg-gradient-to-r from-blue-600 to-blue-600 text-slate-950 shadow-md shadow-sm font-black'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  {match.team2Logo ? (
                    <img src={match.team2Logo} alt={match.team2Name} className="w-4 h-4 rounded-full object-cover" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-blue-400" />
                  )}
                  <span>{match.team2ShortName || match.team2Name}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-900/60 font-mono">
                    {team2Playing11.length}
                  </span>
                </button>
              </div>

              {/* Real-time Player Search */}
              <div className="relative min-w-[240px] max-w-sm flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={squadSearchQuery}
                  onChange={(e) => setSquadSearchQuery(e.target.value)}
                  placeholder="Search player, role, style..."
                  className="w-full pl-9.5 pr-8 py-2 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-600/60 transition"
                />
                {squadSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setSquadSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Role Filter Pills Strip */}
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/60">
              <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 pr-1">
                <Filter className="w-3 h-3 text-blue-400" />
                <span>Filter Role:</span>
              </span>
              {[
                { id: 'all', label: 'All Roles' },
                { id: 'bat', label: '🏏 Batters' },
                { id: 'wk', label: '🧤 Wicket-Keepers' },
                { id: 'ar', label: '⚡ All-Rounders' },
                { id: 'bowl', label: '🎯 Bowlers' }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSquadRoleFilter(f.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    squadRoleFilter === f.id
                      ? 'bg-slate-100 text-slate-950 shadow-md font-black'
                      : 'bg-slate-950/60 border border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* SQUADS DUAL COLUMN GRID */}
          <div className={`grid gap-6 ${squadTabTeam === 'all' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
            {/* ================================================================= */}
            {/* TEAM 1 SQUAD CONTAINER (e.g. IND)                                */}
            {/* ================================================================= */}
            {(squadTabTeam === 'all' || squadTabTeam === 'team1') && (
              <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-800 bg-slate-900/80 space-y-5 shadow-2xl relative overflow-hidden">
                {/* Team Ambient Glow */}
                

                {/* Team Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800 relative z-10">
                  <div className="flex items-center gap-3.5">
                    <div className="w-13 h-13 rounded-2xl bg-slate-950 border border-slate-700/80 overflow-hidden flex items-center justify-center font-bold text-amber-400 shadow-xl p-0.5 shrink-0">
                      {match.team1Logo ? (
                        <img src={match.team1Logo} alt={match.team1Name} className="w-full h-full object-cover rounded-xl" />
                      ) : (
                        <span className="text-lg font-black font-mono">{match.team1ShortName || 'T1'}</span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-lg font-black text-white font-display tracking-tight leading-snug">
                        {match.team1Name}
                      </h4>
                      <div className="flex items-center gap-2 pt-0.5">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-600/15 text-blue-300 border border-blue-600/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                          Playing XI ({team1Playing11.length})
                        </span>
                        {team1Bench.length > 0 && (
                          <span className="text-[11px] font-mono text-slate-400 font-bold">
                            • Bench ({team1Bench.length})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-xl text-xs font-black uppercase font-mono bg-amber-500/15 text-amber-300 border border-slate-800 shadow-sm">
                    {match.team1ShortName}
                  </span>
                </div>

                {/* Team 1 Tactical Composition Pill Tray */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 relative z-10">
                  <div className="px-3 py-2 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">🏏 Batters</span>
                    <span className="font-mono font-bold text-blue-400">{team1Metrics.batters}</span>
                  </div>
                  <div className="px-3 py-2 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">🧤 Keepers</span>
                    <span className="font-mono font-bold text-amber-400">{team1Metrics.wks}</span>
                  </div>
                  <div className="px-3 py-2 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">⚡ All-Round</span>
                    <span className="font-mono font-bold text-blue-400">{team1Metrics.ars}</span>
                  </div>
                  <div className="px-3 py-2 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">🎯 Bowlers</span>
                    <span className="font-mono font-bold text-purple-400">{team1Metrics.bowlers}</span>
                  </div>
                </div>

                {/* Team 1 Playing XI Section */}
                <div className="space-y-2.5 relative z-10">
                  <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-300 pb-1">
                    <span className="uppercase tracking-wider text-[11px] text-blue-400 flex items-center gap-1.5 font-bold">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>CONFIRMED PLAYING XI</span>
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {filterSquadList(team1Playing11).length} OF {team1Playing11.length} PLAYERS
                    </span>
                  </div>

                  {filterSquadList(team1Playing11).length === 0 ? (
                    <div className="py-8 text-center text-slate-500 text-xs font-mono bg-slate-950/40 rounded-2xl border border-slate-800/60">
                      No players match the current filter or search.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filterSquadList(team1Playing11).map((p, idx) => {
                        const originalIdx = team1Playing11.findIndex(x => x.id === p.id);
                        const playerIndex = originalIdx >= 0 ? originalIdx : idx;
                        const cat = getRoleCategory(p.role, p.isWicketKeeper);
                        const initials = getPlayerInitials(p.name);

                        return (
                          <div
                            key={p.id || idx}
                            className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-slate-950/90 via-slate-900/60 to-slate-950/80 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/80 flex items-center justify-between transition-all group shadow-sm hover:shadow-md"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {/* Batting Order / Lineup Position */}
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-mono font-black transition shrink-0 ${
                                  playerIndex < 2
                                    ? 'bg-blue-600/15 text-blue-300 border border-blue-600/30'
                                    : playerIndex < 6
                                    ? 'bg-blue-600/15 text-blue-300 border border-blue-600/30'
                                    : 'bg-purple-500/15 text-purple-300 border border-slate-800'
                                }`}
                                title={`Batting Position #${playerIndex + 1}`}
                              >
                                {playerIndex + 1}
                              </div>

                              {/* Player Avatar */}
                              <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shrink-0 flex items-center justify-center shadow-inner">
                                {p.image ? (
                                  <img
                                    src={p.image}
                                    alt={p.name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                ) : null}
                                <div
                                  className={`w-full h-full flex items-center justify-center text-xs font-black font-mono uppercase ${
                                    cat === 'wk'
                                      ? 'bg-amber-500/15 text-amber-300'
                                      : cat === 'ar'
                                      ? 'bg-blue-600/15 text-blue-300'
                                      : cat === 'bowl'
                                      ? 'bg-purple-500/15 text-purple-300'
                                      : 'bg-blue-600/15 text-blue-300'
                                  }`}
                                >
                                  {initials}
                                </div>
                                <span
                                  className={`absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full border border-slate-950 ${
                                    cat === 'wk'
                                      ? 'bg-amber-400'
                                      : cat === 'ar'
                                      ? 'bg-blue-400'
                                      : cat === 'bowl'
                                      ? 'bg-purple-400'
                                      : 'bg-blue-400'
                                  }`}
                                />
                              </div>

                              {/* Player Identity & Specs */}
                              <div className="min-w-0 flex-1 truncate">
                                <div className="flex items-center gap-1.5 flex-wrap truncate">
                                  <Link
                                    to={p.id ? `/players/${p.id}` : '#'}
                                    className="font-bold text-white text-xs sm:text-sm hover:text-blue-400 transition truncate"
                                  >
                                    {p.name}
                                  </Link>
                                  {p.isCaptain && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-black bg-gradient-to-r from-amber-500/25 to-yellow-500/20 text-amber-300 border border-slate-800 font-mono shrink-0 shadow-sm">
                                      <Crown className="w-2.5 h-2.5 text-amber-400" />
                                      (C)
                                    </span>
                                  )}
                                  {p.isWicketKeeper && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-black bg-gradient-to-r from-blue-500/25 to-indigo-500/20 text-blue-300 border border-blue-500/40 font-mono shrink-0 shadow-sm">
                                      <Shield className="w-2.5 h-2.5 text-blue-400" />
                                      (WK)
                                    </span>
                                  )}
                                  {p.jerseyNumber && (
                                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-900 text-slate-400 border border-slate-800 font-mono shrink-0">
                                      #{p.jerseyNumber}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate pt-0.5 font-sans">
                                  <span className="text-slate-300 font-medium truncate">{p.role}</span>
                                  {p.battingStyle && (
                                    <>
                                      <span className="text-slate-600">•</span>
                                      <span className="text-slate-400 truncate">{p.battingStyle}</span>
                                    </>
                                  )}
                                  {p.bowlingStyle && (
                                    <>
                                      <span className="text-slate-600">•</span>
                                      <span className="text-slate-400 truncate">{p.bowlingStyle}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Role Badge & Link Arrow */}
                            <div className="shrink-0 pl-2 flex items-center gap-2">
                              {getRoleBadge(p.role, p.isWicketKeeper)}
                              <Link
                                to={p.id ? `/players/${p.id}` : '#'}
                                className="text-slate-600 hover:text-blue-400 transition hidden sm:inline-flex p-1"
                                title="View Player Profile"
                              >
                                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Team 1 Bench / Reserves Section */}
                {team1Bench.length > 0 ? (
                  <div className="pt-4 border-t border-slate-800/80 space-y-3 relative z-10">
                    <button
                      type="button"
                      onClick={() => setShowBenchTeam1(prev => !prev)}
                      className="w-full flex items-center justify-between text-xs font-mono font-bold text-slate-400 hover:text-slate-200 transition p-1 cursor-pointer"
                    >
                      <span className="uppercase tracking-wider text-[11px] flex items-center gap-2 font-bold">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        <span>BENCH & RESERVES ({team1Bench.length} PLAYERS)</span>
                      </span>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <span>{showBenchTeam1 ? 'Collapse' : 'Expand'}</span>
                        {showBenchTeam1 ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </div>
                    </button>

                    {showBenchTeam1 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 animate-in fade-in duration-200">
                        {filterSquadList(team1Bench).map((p, idx) => (
                          <div
                            key={p.id || idx}
                            className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 flex items-center justify-between text-xs transition"
                          >
                            <div className="min-w-0 flex-1 truncate pr-2">
                              <Link
                                to={p.id ? `/players/${p.id}` : '#'}
                                className="font-bold text-slate-300 hover:text-white transition truncate block"
                              >
                                {p.name}
                              </Link>
                              <span className="text-[10px] text-slate-500 truncate block">
                                {p.role} {p.battingStyle ? `• ${p.battingStyle}` : ''}
                              </span>
                            </div>
                            <div className="shrink-0">
                              {getRoleBadge(p.role, p.isWicketKeeper)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] font-mono text-slate-500 relative z-10">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                      <span>Full squad registered in Playing XI</span>
                    </span>
                    <span>11/11 Active</span>
                  </div>
                )}
              </div>
            )}

            {/* ================================================================= */}
            {/* TEAM 2 SQUAD CONTAINER (e.g. NZ)                                 */}
            {/* ================================================================= */}
            {(squadTabTeam === 'all' || squadTabTeam === 'team2') && (
              <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-800 bg-slate-900/80 space-y-5 shadow-2xl relative overflow-hidden">
                {/* Team Ambient Glow */}
                

                {/* Team Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800 relative z-10">
                  <div className="flex items-center gap-3.5">
                    <div className="w-13 h-13 rounded-2xl bg-slate-950 border border-slate-700/80 overflow-hidden flex items-center justify-center font-bold text-blue-400 shadow-xl p-0.5 shrink-0">
                      {match.team2Logo ? (
                        <img src={match.team2Logo} alt={match.team2Name} className="w-full h-full object-cover rounded-xl" />
                      ) : (
                        <span className="text-lg font-black font-mono">{match.team2ShortName || 'T2'}</span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-lg font-black text-white font-display tracking-tight leading-snug">
                        {match.team2Name}
                      </h4>
                      <div className="flex items-center gap-2 pt-0.5">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-600/15 text-blue-300 border border-blue-600/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                          Playing XI ({team2Playing11.length})
                        </span>
                        {team2Bench.length > 0 && (
                          <span className="text-[11px] font-mono text-slate-400 font-bold">
                            • Bench ({team2Bench.length})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-xl text-xs font-black uppercase font-mono bg-blue-500/15 text-blue-300 border border-blue-500/30 shadow-sm">
                    {match.team2ShortName}
                  </span>
                </div>

                {/* Team 2 Tactical Composition Pill Tray */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 relative z-10">
                  <div className="px-3 py-2 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">🏏 Batters</span>
                    <span className="font-mono font-bold text-blue-400">{team2Metrics.batters}</span>
                  </div>
                  <div className="px-3 py-2 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">🧤 Keepers</span>
                    <span className="font-mono font-bold text-amber-400">{team2Metrics.wks}</span>
                  </div>
                  <div className="px-3 py-2 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">⚡ All-Round</span>
                    <span className="font-mono font-bold text-blue-400">{team2Metrics.ars}</span>
                  </div>
                  <div className="px-3 py-2 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">🎯 Bowlers</span>
                    <span className="font-mono font-bold text-purple-400">{team2Metrics.bowlers}</span>
                  </div>
                </div>

                {/* Team 2 Playing XI Section */}
                <div className="space-y-2.5 relative z-10">
                  <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-300 pb-1">
                    <span className="uppercase tracking-wider text-[11px] text-blue-400 flex items-center gap-1.5 font-bold">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>CONFIRMED PLAYING XI</span>
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {filterSquadList(team2Playing11).length} OF {team2Playing11.length} PLAYERS
                    </span>
                  </div>

                  {filterSquadList(team2Playing11).length === 0 ? (
                    <div className="py-8 text-center text-slate-500 text-xs font-mono bg-slate-950/40 rounded-2xl border border-slate-800/60">
                      No players match the current filter or search.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filterSquadList(team2Playing11).map((p, idx) => {
                        const originalIdx = team2Playing11.findIndex(x => x.id === p.id);
                        const playerIndex = originalIdx >= 0 ? originalIdx : idx;
                        const cat = getRoleCategory(p.role, p.isWicketKeeper);
                        const initials = getPlayerInitials(p.name);

                        return (
                          <div
                            key={p.id || idx}
                            className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-slate-950/90 via-slate-900/60 to-slate-950/80 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/80 flex items-center justify-between transition-all group shadow-sm hover:shadow-md"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {/* Batting Order / Lineup Position */}
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-mono font-black transition shrink-0 ${
                                  playerIndex < 2
                                    ? 'bg-blue-600/15 text-blue-300 border border-blue-600/30'
                                    : playerIndex < 6
                                    ? 'bg-blue-600/15 text-blue-300 border border-blue-600/30'
                                    : 'bg-purple-500/15 text-purple-300 border border-slate-800'
                                }`}
                                title={`Batting Position #${playerIndex + 1}`}
                              >
                                {playerIndex + 1}
                              </div>

                              {/* Player Avatar */}
                              <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shrink-0 flex items-center justify-center shadow-inner">
                                {p.image ? (
                                  <img
                                    src={p.image}
                                    alt={p.name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                ) : null}
                                <div
                                  className={`w-full h-full flex items-center justify-center text-xs font-black font-mono uppercase ${
                                    cat === 'wk'
                                      ? 'bg-amber-500/15 text-amber-300'
                                      : cat === 'ar'
                                      ? 'bg-blue-600/15 text-blue-300'
                                      : cat === 'bowl'
                                      ? 'bg-purple-500/15 text-purple-300'
                                      : 'bg-blue-600/15 text-blue-300'
                                  }`}
                                >
                                  {initials}
                                </div>
                                <span
                                  className={`absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full border border-slate-950 ${
                                    cat === 'wk'
                                      ? 'bg-amber-400'
                                      : cat === 'ar'
                                      ? 'bg-blue-400'
                                      : cat === 'bowl'
                                      ? 'bg-purple-400'
                                      : 'bg-blue-400'
                                  }`}
                                />
                              </div>

                              {/* Player Identity & Specs */}
                              <div className="min-w-0 flex-1 truncate">
                                <div className="flex items-center gap-1.5 flex-wrap truncate">
                                  <Link
                                    to={p.id ? `/players/${p.id}` : '#'}
                                    className="font-bold text-white text-xs sm:text-sm hover:text-blue-400 transition truncate"
                                  >
                                    {p.name}
                                  </Link>
                                  {p.isCaptain && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-black bg-gradient-to-r from-amber-500/25 to-yellow-500/20 text-amber-300 border border-slate-800 font-mono shrink-0 shadow-sm">
                                      <Crown className="w-2.5 h-2.5 text-amber-400" />
                                      (C)
                                    </span>
                                  )}
                                  {p.isWicketKeeper && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-black bg-gradient-to-r from-blue-500/25 to-indigo-500/20 text-blue-300 border border-blue-500/40 font-mono shrink-0 shadow-sm">
                                      <Shield className="w-2.5 h-2.5 text-blue-400" />
                                      (WK)
                                    </span>
                                  )}
                                  {p.jerseyNumber && (
                                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-900 text-slate-400 border border-slate-800 font-mono shrink-0">
                                      #{p.jerseyNumber}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate pt-0.5 font-sans">
                                  <span className="text-slate-300 font-medium truncate">{p.role}</span>
                                  {p.battingStyle && (
                                    <>
                                      <span className="text-slate-600">•</span>
                                      <span className="text-slate-400 truncate">{p.battingStyle}</span>
                                    </>
                                  )}
                                  {p.bowlingStyle && (
                                    <>
                                      <span className="text-slate-600">•</span>
                                      <span className="text-slate-400 truncate">{p.bowlingStyle}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Role Badge & Link Arrow */}
                            <div className="shrink-0 pl-2 flex items-center gap-2">
                              {getRoleBadge(p.role, p.isWicketKeeper)}
                              <Link
                                to={p.id ? `/players/${p.id}` : '#'}
                                className="text-slate-600 hover:text-blue-400 transition hidden sm:inline-flex p-1"
                                title="View Player Profile"
                              >
                                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Team 2 Bench / Reserves Section */}
                {team2Bench.length > 0 ? (
                  <div className="pt-4 border-t border-slate-800/80 space-y-3 relative z-10">
                    <button
                      type="button"
                      onClick={() => setShowBenchTeam2(prev => !prev)}
                      className="w-full flex items-center justify-between text-xs font-mono font-bold text-slate-400 hover:text-slate-200 transition p-1 cursor-pointer"
                    >
                      <span className="uppercase tracking-wider text-[11px] flex items-center gap-2 font-bold">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        <span>BENCH & RESERVES ({team2Bench.length} PLAYERS)</span>
                      </span>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <span>{showBenchTeam2 ? 'Collapse' : 'Expand'}</span>
                        {showBenchTeam2 ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </div>
                    </button>

                    {showBenchTeam2 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 animate-in fade-in duration-200">
                        {filterSquadList(team2Bench).map((p, idx) => (
                          <div
                            key={p.id || idx}
                            className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 flex items-center justify-between text-xs transition"
                          >
                            <div className="min-w-0 flex-1 truncate pr-2">
                              <Link
                                to={p.id ? `/players/${p.id}` : '#'}
                                className="font-bold text-slate-300 hover:text-white transition truncate block"
                              >
                                {p.name}
                              </Link>
                              <span className="text-[10px] text-slate-500 truncate block">
                                {p.role} {p.battingStyle ? `• ${p.battingStyle}` : ''}
                              </span>
                            </div>
                            <div className="shrink-0">
                              {getRoleBadge(p.role, p.isWicketKeeper)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] font-mono text-slate-500 relative z-10">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                      <span>Full squad registered in Playing XI</span>
                    </span>
                    <span>11/11 Active</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ================================================================= */}
          {/* BROADCAST TACTICAL COMPARISON MATRIX (When Both Teams is Active)   */}
          {/* ================================================================= */}
          {squadTabTeam === 'all' && (
            <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/60 border border-slate-800/80 space-y-4 shadow-xl">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-800/60">
                <div className="flex items-center gap-2">
                  <Swords className="w-4 h-4 text-amber-400" />
                  <h5 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white font-mono">
                    Head-to-Head Squad Balance & Tactical Matrix
                  </h5>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono font-bold">
                  <span className="text-amber-400">{match.team1ShortName || match.team1Name}</span>
                  <span className="text-slate-600">VS</span>
                  <span className="text-blue-400">{match.team2ShortName || match.team2Name}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex flex-col justify-between">
                  <span className="text-[11px] text-slate-400 font-bold">🏏 Pure Batters</span>
                  <div className="flex items-baseline justify-between pt-2">
                    <span className="text-lg font-black font-mono text-amber-400">{team1Metrics.batters}</span>
                    <span className="text-[10px] text-slate-600 font-mono">VS</span>
                    <span className="text-lg font-black font-mono text-blue-400">{team2Metrics.batters}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex flex-col justify-between">
                  <span className="text-[11px] text-slate-400 font-bold">⚡ All-Round Options</span>
                  <div className="flex items-baseline justify-between pt-2">
                    <span className="text-lg font-black font-mono text-blue-400">{team1Metrics.ars}</span>
                    <span className="text-[10px] text-slate-600 font-mono">VS</span>
                    <span className="text-lg font-black font-mono text-blue-400">{team2Metrics.ars}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex flex-col justify-between">
                  <span className="text-[11px] text-slate-400 font-bold">🎯 Specialist Bowlers</span>
                  <div className="flex items-baseline justify-between pt-2">
                    <span className="text-lg font-black font-mono text-purple-400">{team1Metrics.bowlers}</span>
                    <span className="text-[10px] text-slate-600 font-mono">VS</span>
                    <span className="text-lg font-black font-mono text-purple-400">{team2Metrics.bowlers}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex flex-col justify-between">
                  <span className="text-[11px] text-slate-400 font-bold">🧤 Glovemen (WKs)</span>
                  <div className="flex items-baseline justify-between pt-2">
                    <span className="text-lg font-black font-mono text-amber-400">{team1Metrics.wks}</span>
                    <span className="text-[10px] text-slate-600 font-mono">VS</span>
                    <span className="text-lg font-black font-mono text-blue-400">{team2Metrics.wks}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. TAB CONTENT: 🎯 OVERS & HIGHLIGHTS                                      */}
      {/* ========================================================================= */}
      {activeTab === 'overs' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Highlights Filter Tabs */}
          <div className="flex items-center gap-2">
            {[
              { id: 'all', label: 'All Balls' },
              { id: 'boundaries', label: 'Boundaries Only (4s & 6s)' },
              { id: 'wickets', label: 'Wickets Only' }
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setHighlightFilter(f.id as any)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold font-mono transition cursor-pointer ${
                  highlightFilter === f.id
                    ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Filtered Deliveries Grid */}
          {filteredHighlightBalls.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredHighlightBalls.map((b, idx) => (
                <div 
                  key={b.id || idx}
                  onClick={() => {
                    if (b.ballDisplay === '4' || b.ballDisplay.includes('4')) {
                      setShotCelebration({
                        type: 'FOUR',
                        batsmanName: b.batsmanName,
                        id: b.id || Date.now()
                      });
                    } else if (b.ballDisplay === '6' || b.ballDisplay.includes('6')) {
                      setShotCelebration({
                        type: 'SIX',
                        batsmanName: b.batsmanName,
                        id: b.id || Date.now(),
                        distanceMeters: Math.floor(Math.random() * 25) + 88
                      });
                    }
                  }}
                  className="glass-panel p-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-slate-700 transition flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${getBallBadgeStyle(b.ballDisplay)}`}>
                      {b.ballDisplay}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white font-mono">Over {b.overNumber}.{b.ballNumber}</div>
                      <div className="text-[11px] text-slate-400 truncate">{b.bowlerName} to {b.batsmanName}</div>
                    </div>
                  </div>
                  <div className="text-right font-mono text-[11px] text-amber-400 font-bold">
                    {b.runsScored} runs
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="glass-panel p-8 rounded-3xl border border-slate-800 bg-slate-900/60 text-center text-slate-500 font-mono text-xs">
              {isScheduled
                ? 'No deliveries or highlights yet. Match has not commenced.'
                : 'No delivery highlights found matching filter.'}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. TAB CONTENT: ℹ️ MATCH INFO (Cricbuzz Match Information)                  */}
      {/* ========================================================================= */}
      {activeTab === 'info' && (
        <div className="glass-panel p-6 rounded-3xl border border-slate-800 bg-slate-900/80 shadow-xl space-y-5 animate-in fade-in max-w-3xl">
          <h3 className="text-sm font-black text-white font-mono uppercase tracking-wider pb-3 border-b border-slate-800">
            Match Information & Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Tournament / Series</span>
              <div className="font-bold text-white font-sans text-sm">{match.tournamentName || 'Bilateral International Series'}</div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Match & Format</span>
              <div className="font-bold text-white font-sans text-sm">{match.matchNumber || match.matchType || 'T20 Match (20.0 Overs)'}</div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Venue</span>
              <div className="font-bold text-white font-sans text-sm">{match.venue} {match.city ? `• ${match.city}` : ''}</div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Toss Details</span>
              <div className="font-bold text-amber-400 font-sans text-sm">
                {match.tossWinnerName 
                  ? `${match.tossWinnerName} won the toss and elected to ${match.tossDecision || 'bat'}`
                  : 'Toss details pending match start'}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Date & Time</span>
              <div className="font-bold text-slate-200">{match.matchDate} {match.startTime ? `at ${match.startTime}` : ''}</div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Match Status</span>
              <div className="font-bold text-blue-400">{match.status} ({match.resultSummary || 'Ongoing'})</div>
            </div>
          </div>
        </div>
      )}

      {/* Match Report Modal */}
      <MatchReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        report={matchReport}
        loading={loadingReport}
      />

      {/* Change Bowler Modal */}
      {showChangeBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-blue-400 uppercase tracking-wider font-display">
                  Change Active Bowler
                </h3>
                <p className="text-[11px] text-slate-400 font-mono">
                  Bowling Team: <strong className="text-white">{currentBowlingTeamName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowChangeBowlerModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-300 leading-relaxed font-mono">
              ⚡ <strong>Live Bowler:</strong> Select the active bowler for this over. Figures and live telemetry will update immediately.
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 font-mono">
                Choose Bowler ({currentBowlingTeamName})
              </label>
              <select
                value={selectedNewBowlerId || ''}
                onChange={(e) => setSelectedNewBowlerId(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs outline-none font-mono focus:border-blue-500"
              >
                <option value="">Select Bowler from Squad</option>
                {bowlingSquad.map((p) => {
                  const stats = liveState?.inningsBowlers?.find(b => b.playerId === p.id) || selectedInnings?.bowlingPerformances?.find(b => b.playerId === p.id);
                  const isCurrent = currentBowler?.playerId === p.id;
                  const statText = stats ? `(${stats.wickets}-${stats.runsConceded} in ${stats.overs} ov)` : '';
                  const tag = isCurrent ? ' [Current Bowler]' : stats ? ' [Ready for next over]' : '';
                  return (
                    <option key={p.id} value={p.id}>
                      {p.displayName} ({p.bowlingStyle || p.playingRole}) {statText}{tag}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Quick Pick Bowler Cards */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                Quick Bowler Pick:
              </div>
              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {bowlingSquad.length === 0 ? (
                  <div className="p-4 text-center rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 font-mono">
                    No squad bowlers found for {currentBowlingTeamName}.
                  </div>
                ) : (
                  bowlingSquad.map((p) => {
                    const stats = liveState?.inningsBowlers?.find(b => b.playerId === p.id) || selectedInnings?.bowlingPerformances?.find(b => b.playerId === p.id);
                    const isSelected = selectedNewBowlerId === p.id;
                    const isCurrent = currentBowler?.playerId === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => setSelectedNewBowlerId(p.id)}
                        className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition cursor-pointer ${
                          isSelected
                            ? 'bg-blue-500/20 border-blue-500 text-white shadow-md'
                            : isCurrent
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                            : 'bg-slate-950 border-slate-800 hover:border-blue-500/50 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-white font-mono">
                            {p.displayName.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-white block">{p.displayName}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{p.bowlingStyle || p.playingRole}</span>
                          </div>
                        </div>

                        <div>
                          {isCurrent ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-slate-800 font-mono">
                              Active Bowler
                            </span>
                          ) : stats ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600/15 text-blue-400 border border-blue-600/30 font-mono">
                              {stats.wickets}w / {stats.runsConceded}r ({stats.overs} ov)
                            </span>
                          ) : (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                              isSelected ? 'bg-blue-500 text-slate-950 font-black' : 'bg-slate-800 text-slate-300'
                            }`}>
                              {isSelected ? '✓ Selected' : 'Ready'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={!selectedNewBowlerId || changingBowler}
              onClick={handleChangeBowler}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-500 hover:to-blue-600 text-white font-black text-xs uppercase tracking-wider shadow-sm transition disabled:opacity-50 cursor-pointer font-mono flex items-center justify-center gap-2"
            >
              {changingBowler ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
              <span>{changingBowler ? 'Updating...' : 'Set Active Bowler'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MatchDetailPage;
