import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Match, LiveMatchState, Player, MatchReport } from '@/types/cricketHeroes';
import {
  Radio,
  Play,
  RotateCcw,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Shield,
  Activity,
  PlusCircle,
  Volume2,
  ArrowLeftRight,
  UserCheck,
  Undo2,
  Award,
  Trophy,
  Lock,
  Sparkles,
  BarChart2,
  Calendar,
  ShieldCheck,
  Swords,
  Coins,
  X
} from 'lucide-react';
import { StartMatchModal } from '@/components/heroes/StartMatchModal';
import { MatchReportModal } from '@/components/heroes/MatchReportModal';
import { BallDirectionWheel, BallDirection } from '@/components/heroes/BallDirectionWheel';
import { ScoreSideShotAnimation, ScoreSideShotEvent } from '@/components/heroes/ScoreSideShotAnimation';
import { useCricketHeroesAuth } from '@/contexts/CricketHeroesAuthContext';
import { useAuth } from '@/contexts/AuthContext';

export default function AdminLiveScorer() {
  const navigate = useNavigate();
  const auctionAuth = useAuth();
  const heroesAuth = useCricketHeroesAuth();

  const currentUserId = auctionAuth.user?.id ?? heroesAuth.user?.id;
  const currentUserName = auctionAuth.user?.fullName || auctionAuth.user?.username || heroesAuth.user?.name || 'Member';
  const isAuthenticated = auctionAuth.isAuthenticated || heroesAuth.isAuthenticated;
  const isSuperAdmin = auctionAuth.isSuperAdmin || heroesAuth.isSuperAdmin;
  const isAdmin = auctionAuth.isAdmin || heroesAuth.isAdmin || isSuperAdmin;
  const [searchParams] = useSearchParams();
  const initialMatchId = searchParams.get('matchId') ? Number(searchParams.get('matchId')) : null;

  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(initialMatchId);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Ball Direction & Wagon Wheel State
  const [selectedBallDirection, setSelectedBallDirection] = useState<BallDirection | null>(null);
  const [autoResetDirection, setAutoResetDirection] = useState<boolean>(true);

  // Modals & Popups
  const [showStartMatchModal, setShowStartMatchModal] = useState(false);
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [showExtrasModal, setShowExtrasModal] = useState(false);
  const [extrasModalType, setExtrasModalType] = useState<'WIDE' | 'NOBALL' | 'LEGBYE' | 'BYE'>('WIDE');
  const [showChangeBowlerModal, setShowChangeBowlerModal] = useState(false);
  const [showChangeBatsmanModal, setShowChangeBatsmanModal] = useState(false);
  const [batsmanReplacingPosition, setBatsmanReplacingPosition] = useState<'Striker' | 'NonStriker'>('Striker');
  const [selectedNewBatsmanId, setSelectedNewBatsmanId] = useState<number | null>(null);
  const [batsmanTeamFilter, setBatsmanTeamFilter] = useState<'Batting' | 'All'>('Batting');
  const [bowlerTeamFilter, setBowlerTeamFilter] = useState<'Bowling' | 'All'>('Bowling');
  const [wicketBatsmanTeamFilter, setWicketBatsmanTeamFilter] = useState<'Batting' | 'All'>('Batting');
  const [fielderTeamFilter, setFielderTeamFilter] = useState<'Bowling' | 'All'>('Bowling');
  const [showEndInningsModal, setShowEndInningsModal] = useState(false);
  const [showCompleteMatchModal, setShowCompleteMatchModal] = useState(false);

  // Match Report & Awards Modal State
  const [matchReport, setMatchReport] = useState<MatchReport | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);

  // Match Toss Modal State (For Scheduled matches)
  const [showTossModal, setShowTossModal] = useState(false);
  const [selectedTossWinnerId, setSelectedTossWinnerId] = useState<number | null>(null);
  const [selectedTossDecision, setSelectedTossDecision] = useState<'Bat' | 'Bowl'>('Bat');
  const [savingToss, setSavingToss] = useState(false);

  // Cricket 4 & 6 Celebration Animation State
  const [celebrationEvent, setCelebrationEvent] = useState<ScoreSideShotEvent | null>(null);

  // Wicket Form
  const [wicketType, setWicketType] = useState<string>('Caught');
  const [wicketFielderId, setWicketFielderId] = useState<number | null>(null);
  const [dismissedBatsmanPosition, setDismissedBatsmanPosition] = useState<'Striker' | 'NonStriker'>('Striker');
  const [newBatsmanId, setNewBatsmanId] = useState<number | null>(null);
  const [nextStrikePosition, setNextStrikePosition] = useState<'Incoming' | 'NonStriker'>('Incoming');

  // Bowler Form
  const [selectedNewBowlerId, setSelectedNewBowlerId] = useState<number | null>(null);

  // End Innings Form
  const [inn2StrikerId, setInn2StrikerId] = useState<number | null>(null);
  const [inn2NonStrikerId, setInn2NonStrikerId] = useState<number | null>(null);
  const [inn2BowlerId, setInn2BowlerId] = useState<number | null>(null);

  // Complete Match Form
  const [winnerTeamId, setWinnerTeamId] = useState<number | null>(null);
  const [resultSummary, setResultSummary] = useState<string>('');
  const [playerOfMatchId, setPlayerOfMatchId] = useState<number | null>(null);

  const [commentary, setCommentary] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const oversContainerRef = useRef<HTMLDivElement>(null);

  // Group deliveries by Over with metrics, bowler, and completeness
  const groupedOvers = useMemo(() => {
    if (!liveState?.recentOverBalls || liveState.recentOverBalls.length === 0) return [];

    // Chronological sorting: oldest to newest
    const sorted = [...liveState.recentOverBalls].sort((a, b) => a.id - b.id);

    // Group balls by effective overNumber
    const map = new Map<number, typeof sorted>();
    for (let i = 0; i < sorted.length; i++) {
      const b = sorted[i];
      let ov = b.overNumber ?? 0;
      // Resilient fallback for legacy ball 6
      if (b.ballNumber === 6 && i > 0 && sorted[i - 1].overNumber < ov) {
        ov = sorted[i - 1].overNumber;
      }
      if (!map.has(ov)) map.set(ov, []);
      map.get(ov)!.push(b);
    }

    return Array.from(map.entries())
      .sort(([ovA], [ovB]) => ovA - ovB)
      .map(([overNum, balls]) => {
        const totalRuns = balls.reduce((sum, b) => sum + (b.runsScored || 0) + (b.extras || 0), 0);
        const wickets = balls.filter((b) => b.isWicket).length;
        const bowlerName = balls[balls.length - 1]?.bowlerName || balls[0]?.bowlerName || '';

        // Count legal deliveries in this over
        const legalBallsCount = balls.filter(
          (b) => !b.extraType || (b.extraType !== 'WIDE' && b.extraType !== 'NOBALL')
        ).length;

        const isCompleted = legalBallsCount >= 6;

        return {
          overNum,
          displayOverNum: overNum + 1,
          balls,
          totalRuns,
          wickets,
          bowlerName,
          legalBallsCount,
          isCompleted,
        };
      });
  }, [liveState?.recentOverBalls]);

  // Auto-scroll overs container to newest over
  useEffect(() => {
    if (oversContainerRef.current) {
      oversContainerRef.current.scrollTo({
        left: oversContainerRef.current.scrollWidth,
        behavior: 'smooth'
      });
    }
  }, [groupedOvers.length, liveState?.overs]);

  const userCanScore = (m: any) => Boolean(
    (currentUserId && (m.createdByUserId == currentUserId || Number(m.createdByUserId) === Number(currentUserId))) ||
    isAdmin ||
    isSuperAdmin ||
    !m.createdByUserId
  );

  const fetchMatches = async () => {
    try {
      setLoading(true);

      // 1. Fetch matches immediately for fast active match dropdown loading!
      const matchesRes = await cricketApi.getMatches({ pageSize: 50 }).catch(() => null);

      if (matchesRes?.data?.success && matchesRes.data.data) {
        const items = matchesRes.data.data.items || [];
        setMatches(items);

        const qMatchId = searchParams.get('matchId') ? Number(searchParams.get('matchId')) : null;
        if (qMatchId) {
          const matchObj = items.find((m: any) => m.id === qMatchId);
          if (matchObj) {
            setSelectedMatchId(qMatchId);
          }
        } else {
          // Select only from matches that this user created (or can score)
          const myMatches = items.filter(userCanScore);
          const candidateList = myMatches.length > 0 ? myMatches : items;
          if (candidateList.length > 0) {
            const live = candidateList.find((m: any) => m.status === 'Live');
            const scheduled = candidateList.find((m: any) => m.status === 'Upcoming' || m.status === 'Scheduled');
            setSelectedMatchId(live ? live.id : scheduled ? scheduled.id : candidateList[0].id);
          } else {
            setSelectedMatchId(null);
          }
        }
      }

      // Unblock the main UI & dropdown immediately!
      setLoading(false);

      // 2. Fetch teams in the background without blocking UI
      cricketApi.getTeams({ pageSize: 50 }).then(teamsRes => {
        if (teamsRes?.data?.success && teamsRes.data.data) {
          setTeams(teamsRes.data.data.items || []);
        }
      }).catch(err => console.error('Error fetching teams:', err));

    } catch (err) {
      console.error('Error fetching data in AdminLiveScorer:', err);
      setLoading(false);
    }
  };

  const getBatsmanStatus = (
    playerId: number,
    options?: {
      context?: 'CHANGE_BATSMAN' | 'WICKET';
      dismissedPlayerId?: number | null;
    }
  ) => {
    if (!liveState) return { status: 'AVAILABLE', label: 'Yet to Bat', isOut: false, disabled: false };

    // 1. In Wicket context: check if this player is the one currently being dismissed
    if (options?.context === 'WICKET' && options.dismissedPlayerId && playerId === options.dismissedPlayerId) {
      return {
        status: 'OUT',
        label: '🔴 OUT (Just Dismissed)',
        isOut: true,
        disabled: true
      };
    }

    // 2. Check if player is already dismissed in this innings
    const dismissed = liveState.inningsBatsmen?.find(b => b.playerId === playerId && !b.isNotOut);
    if (dismissed) {
      return {
        status: 'OUT',
        label: `🔴 OUT - ${dismissed.dismissal || 'Wicket'} (${dismissed.runs}r, ${dismissed.balls}b)`,
        isOut: true,
        disabled: true
      };
    }

    // 3. In Wicket context: the partner who survives on pitch cannot be selected as next incoming batsman!
    if (options?.context === 'WICKET') {
      const activeDismissedId = options.dismissedPlayerId ?? liveState.striker?.playerId;
      const partnerId = liveState.striker?.playerId === activeDismissedId
        ? liveState.nonStriker?.playerId
        : liveState.striker?.playerId;
      if (partnerId && playerId === partnerId) {
        return {
          status: 'ON_PITCH',
          label: '🟢 ON PITCH (Partner)',
          isOut: false,
          disabled: true
        };
      }
    }

    // 4. In Change Batsman context:
    if (options?.context === 'CHANGE_BATSMAN') {
      if (batsmanReplacingPosition === 'Striker' && liveState.nonStriker?.playerId === playerId) {
        return {
          status: 'NON_STRIKER',
          label: '🟢 ON PITCH (Partner Non-Striker)',
          isOut: false,
          disabled: true
        };
      }
      if (batsmanReplacingPosition === 'NonStriker' && liveState.striker?.playerId === playerId) {
        return {
          status: 'STRIKER',
          label: '🟢 ON PITCH (Partner Striker)',
          isOut: false,
          disabled: true
        };
      }
      if (liveState.striker?.playerId === playerId) {
        return {
          status: 'STRIKER',
          label: 'Current Striker',
          isOut: false,
          disabled: false
        };
      }
      if (liveState.nonStriker?.playerId === playerId) {
        return {
          status: 'NON_STRIKER',
          label: 'Current Non-Striker',
          isOut: false,
          disabled: false
        };
      }
    }

    // 5. Default pitch positions
    if (liveState.striker?.playerId === playerId) {
      return {
        status: 'STRIKER',
        label: 'ON PITCH (Striker)',
        isOut: false,
        disabled: batsmanReplacingPosition !== 'Striker'
      };
    }

    if (liveState.nonStriker?.playerId === playerId) {
      return {
        status: 'NON_STRIKER',
        label: 'ON PITCH (Non-Striker)',
        isOut: false,
        disabled: batsmanReplacingPosition !== 'NonStriker'
      };
    }

    return {
      status: 'AVAILABLE',
      label: '🏏 Yet to Bat (Eligible)',
      isOut: false,
      disabled: false
    };
  };

  const filterPlayersByTeam = (teamId?: number | null, teamName?: string) => {
    if (!teamId && !teamName) return [];
    const teamObj = teams.find(t => (teamId && t.id === teamId) || (teamName && t.teamName?.toLowerCase() === teamName?.toLowerCase()));
    const effTeamId = teamId || teamObj?.id;
    const targetName = (teamName || teamObj?.teamName || '').trim().toLowerCase();
    const targetShort = (teamObj?.shortName || '').trim().toLowerCase();

    const matched = allPlayers.filter(p => {
      // 1. Direct teamId match
      if (effTeamId && (p.currentTeamId === effTeamId || (Array.isArray(p.teamIds) && p.teamIds.includes(effTeamId)))) {
        return true;
      }

      // 2. Exact or substring match on player's currentTeamName
      const pTeamName = (p.currentTeamName || '').trim().toLowerCase();
      if (targetName && pTeamName && (pTeamName === targetName || (targetName.length > 2 && pTeamName.includes(targetName)))) {
        return true;
      }
      if (targetShort && pTeamName && targetShort.length > 1 && (pTeamName === targetShort || pTeamName.includes(targetShort))) {
        return true;
      }

      // 3. Player's teamNames array
      if (Array.isArray(p.teamNames) && p.teamNames.some(tn => {
        if (!tn || typeof tn !== 'string') return false;
        const tnl = tn.trim().toLowerCase();
        return (targetName && (tnl === targetName || (targetName.length > 2 && tnl.includes(targetName)))) ||
          (targetShort && targetShort.length > 1 && (tnl === targetShort || tnl.includes(targetShort)));
      })) {
        return true;
      }

      return false;
    });

    // Priority: If team has designated Playing 11, use ONLY those players for match scoring!
    if (teamObj?.playing11Ids && Array.isArray(teamObj.playing11Ids) && teamObj.playing11Ids.length > 0) {
      const p11Players = matched.filter(p => teamObj.playing11Ids!.includes(p.id));
      if (p11Players.length > 0) {
        return p11Players;
      }
    }

    const p11ByFlag = matched.filter(p => p.isPlaying11);
    if (p11ByFlag.length > 0) {
      return p11ByFlag;
    }

    return matched; // Fallback to full squad from database if Playing 11 not yet set
  };

  const isFetchingLiveRef = useRef<boolean>(false);

  const fetchLiveState = async (matchId: number) => {
    if (document.hidden || isFetchingLiveRef.current) return;
    isFetchingLiveRef.current = true;
    try {
      const res = await cricketApi.getLiveState(matchId);
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching live state:', err);
    } finally {
      isFetchingLiveRef.current = false;
    }
  };

  useEffect(() => {
    fetchMatches();
  }, [currentUserId, isAdmin, isSuperAdmin]);

  useEffect(() => {
    const qMatchId = searchParams.get('matchId') ? Number(searchParams.get('matchId')) : null;
    if (qMatchId && qMatchId !== selectedMatchId) {
      setSelectedMatchId(qMatchId);
    }
  }, [searchParams]);

  useEffect(() => {
    if (selectedMatchId) {
      fetchLiveState(selectedMatchId);
      const interval = setInterval(() => {
        fetchLiveState(selectedMatchId);
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [selectedMatchId]);

  const scorableMatches = matches.filter(userCanScore);

  const selectedMatch = matches.find((m) => m.id === selectedMatchId);

  // Fast squad player fetching for selected match's teams only
  useEffect(() => {
    if (!selectedMatch) return;
    let cancelled = false;

    const loadMatchSquads = async () => {
      try {
        const t1Id = selectedMatch.team1Id;
        const t2Id = selectedMatch.team2Id;
        const [p1Res, p2Res, t1Res, t2Res] = await Promise.all([
          t1Id ? cricketApi.getPlayers({ teamId: t1Id, pageSize: 100 }).catch(() => null) : null,
          t2Id ? cricketApi.getPlayers({ teamId: t2Id, pageSize: 100 }).catch(() => null) : null,
          t1Id ? cricketApi.getTeamById(t1Id).catch(() => null) : null,
          t2Id ? cricketApi.getTeamById(t2Id).catch(() => null) : null
        ]);

        if (cancelled) return;

        // Merge detailed team info (including playing11Ids) into teams state
        const detailedTeams = [t1Res?.data?.data, t2Res?.data?.data].filter(
          (dt): dt is NonNullable<typeof dt> => Boolean(dt)
        );
        if (detailedTeams.length > 0) {
          setTeams(prev => {
            const next = [...prev];
            for (const dt of detailedTeams) {
              const idx = next.findIndex(t => t.id === dt.id);
              if (idx >= 0) next[idx] = { ...next[idx], ...dt };
              else next.push(dt);
            }
            return next;
          });
        }

        const combined: Player[] = [];
        const addPlayersList = (items?: Player[] | null) => {
          if (!Array.isArray(items)) return;
          for (const p of items) {
            if (p && !combined.some(existing => existing.id === p.id)) {
              combined.push(p);
            }
          }
        };

        addPlayersList(p1Res?.data?.success ? p1Res.data.data?.items : null);
        addPlayersList(p2Res?.data?.success ? p2Res.data.data?.items : null);
        addPlayersList(t1Res?.data?.success ? t1Res.data.data?.squad : null);
        addPlayersList(t2Res?.data?.success ? t2Res.data.data?.squad : null);

        if (combined.length > 0) {
          setAllPlayers(combined);
        } else {
          // Fallback: fetch players with a reasonable limit
          const fallbackRes = await cricketApi.getPlayers({ pageSize: 100 }).catch(() => null);
          if (!cancelled && fallbackRes?.data?.success && fallbackRes.data.data?.items) {
            setAllPlayers(fallbackRes.data.data.items);
          }
        }
      } catch (err) {
        console.error('Error loading squad players:', err);
      }
    };

    loadMatchSquads();
    return () => { cancelled = true; };
  }, [selectedMatch?.id, selectedMatch?.team1Id, selectedMatch?.team2Id]);

  // Dynamic batting/bowling team resolution (falls back to selectedMatch when liveState is not yet initialized)
  const activeBattingTeamId = liveState?.battingTeamId || selectedMatch?.currentBattingTeamId || selectedMatch?.team1Id;
  const activeBattingTeamName = liveState?.battingTeamName || (
    activeBattingTeamId === selectedMatch?.team2Id ? selectedMatch?.team2Name : selectedMatch?.team1Name
  ) || 'Batting Team';
  const activeBowlingTeamId = liveState?.bowlingTeamId || (
    activeBattingTeamId === selectedMatch?.team2Id ? selectedMatch?.team1Id : selectedMatch?.team2Id
  );
  const activeBowlingTeamName = liveState?.bowlingTeamName || (
    activeBowlingTeamId === selectedMatch?.team1Id ? selectedMatch?.team1Name : selectedMatch?.team2Name
  ) || 'Bowling Team';

  // Dynamic batting squad and all-out calculation
  const battingPlayers = filterPlayersByTeam(activeBattingTeamId, activeBattingTeamName);
  const maxWickets = liveState?.maxWickets ?? Math.max(1, battingPlayers.length > 0 ? battingPlayers.length - 1 : 10);
  const isAllOut = (liveState?.wickets ?? 0) >= maxWickets || Boolean(liveState?.isAllOut);
  const willBeAllOutOnWicket = ((liveState?.wickets ?? 0) + 1) >= maxWickets;
  const isInnings1Ended = liveState?.currentInningsNumber === 1 && (liveState?.isCompleted || isAllOut);
  const isMatchCompleted = selectedMatch?.status === 'Completed' || (liveState?.currentInningsNumber === 2 && (liveState?.isCompleted || isAllOut));

  const matchCreatorId = liveState?.createdByUserId ?? selectedMatch?.createdByUserId;
  const matchCreatorName = liveState?.createdByUserName || selectedMatch?.createdByUserName || 'Match Creator';

  // Authorization: Only the member who created this match (or an admin) can score or manage
  const canManageMatch = Boolean(
    (matchCreatorId && currentUserId && (matchCreatorId == currentUserId || Number(matchCreatorId) === Number(currentUserId))) ||
    isAdmin ||
    isSuperAdmin ||
    !matchCreatorId
  );
  const isMatchCreator = canManageMatch;

  const canScore = canManageMatch && !isMatchCompleted && !isInnings1Ended;

  // Security redirect: only redirect if authenticated and definitely unauthorized
  useEffect(() => {
    if (loading || auctionAuth.isLoading || heroesAuth.loading) return;
    if (selectedMatch && !isMatchCreator && !isAdmin && !isSuperAdmin) {
      navigate(`/heroes/matches/${selectedMatch.id}`, { replace: true });
    }
  }, [selectedMatch, isMatchCreator, isAdmin, isSuperAdmin, loading, auctionAuth.isLoading, heroesAuth.loading, navigate]);

  const handleScoreBall = async (
    runsScored: number,
    extraType?: string,
    isWicket = false,
    customExtras?: number
  ) => {
    if (!selectedMatchId || !liveState) return;

    if (!canScore) {
      setSuccessMessage(`Permission Denied: Only ${matchCreatorName} has permission to score this match.`);
      return;
    }

    if (!liveState.striker) {
      setBatsmanReplacingPosition('Striker');
      setShowChangeBatsmanModal(true);
      setSuccessMessage('Please select a Striker to begin scoring.');
      return;
    }

    if (!liveState.nonStriker) {
      setBatsmanReplacingPosition('NonStriker');
      setShowChangeBatsmanModal(true);
      setSuccessMessage('Please select a Non-Striker before scoring.');
      return;
    }

    if (!liveState.currentBowler) {
      setShowChangeBowlerModal(true);
      setSuccessMessage('Please select a Bowler to begin scoring.');
      return;
    }

    if (isWicket) {
      setShowWicketModal(true);
      return;
    }

    setSubmitting(true);
    setSuccessMessage(null);

    let extrasVal = 0;
    if (customExtras !== undefined) {
      extrasVal = customExtras;
    } else if (extraType) {
      extrasVal = 1;
    }

    // Include selected ball direction in commentary / metadata without changing core functionality
    let finalCommentary = commentary.trim();
    if (selectedBallDirection) {
      const dirTag = `[${selectedBallDirection.name} ${selectedBallDirection.angle}°]`;
      if (finalCommentary) {
        finalCommentary = `${dirTag} ${finalCommentary}`;
      } else {
        finalCommentary = `Shot played towards ${selectedBallDirection.label}`;
      }
    }

    try {
      const payload = {
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber,
        runsScored: runsScored,
        extras: extrasVal,
        extraType: extraType || null,
        isWicket: false,
        batsmanId: liveState.striker.playerId,
        bowlerId: liveState.currentBowler.playerId,
        commentary: finalCommentary || undefined
      };

      const prevOvers = liveState.overs;
      const res = await cricketApi.updateLiveBall(payload);
      if (res.data.success && res.data.data) {
        const nextState = res.data.data;
        setLiveState(nextState);
        const totalThisBall = runsScored + extrasVal;
        setCommentary('');
        setShowExtrasModal(false);

        // Trigger Cricket Broadcast Animation on Boundary (4) or Maximum (6)
        if (runsScored === 4) {
          setCelebrationEvent({
            type: 'FOUR',
            batsmanName: liveState.striker?.playerName,
            bowlerName: liveState.currentBowler?.playerName,
            id: Date.now()
          });
        } else if (runsScored === 6) {
          setCelebrationEvent({
            type: 'SIX',
            batsmanName: liveState.striker?.playerName,
            bowlerName: liveState.currentBowler?.playerName,
            id: Date.now(),
            distanceMeters: Math.floor(Math.random() * 25) + 88
          });
        }

        const dirText = selectedBallDirection ? ` [${selectedBallDirection.label} ${selectedBallDirection.arrow}]` : '';
        if (autoResetDirection) {
          setSelectedBallDirection(null);
        }

        const isOverEnded = Math.floor(nextState.overs) > Math.floor(prevOvers) && (nextState.overs % 1 === 0);
        if (isOverEnded && !isMatchCompleted) {
          setSuccessMessage(`🔔 Over ${Math.floor(nextState.overs)} completed! Select bowler for next over.`);
          setSelectedNewBowlerId(null);
          setShowChangeBowlerModal(true);
        } else {
          setSuccessMessage(`Delivery registered: ${totalThisBall} run(s) ${extraType ? `(${extraType})` : ''}${dirText}`);
        }
      }
    } catch (err: any) {
      console.error('Error recording ball:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmWicket = async () => {
    if (!selectedMatchId || !liveState) return;

    if (!willBeAllOutOnWicket && !newBatsmanId) {
      setSuccessMessage('⚠️ Please select the next incoming batsman to continue.');
      return;
    }

    if (!liveState.currentBowler) {
      setShowChangeBowlerModal(true);
      setSuccessMessage('⚠️ Please select a Bowler before recording a wicket.');
      return;
    }

    const dismissedPlayer = dismissedBatsmanPosition === 'NonStriker' ? liveState.nonStriker : liveState.striker;
    const dismissedPlayerId = dismissedPlayer?.playerId || liveState.striker?.playerId || 1;
    const dismissedPlayerName = dismissedPlayer?.playerName || liveState.striker?.playerName || 'Batsman';

    setSubmitting(true);
    try {
      let finalCommentary = commentary.trim();
      if (selectedBallDirection) {
        const dirTag = `[${selectedBallDirection.name} ${selectedBallDirection.angle}°]`;
        finalCommentary = finalCommentary
          ? `${dirTag} ${finalCommentary}`
          : `WICKET! ${dismissedPlayerName} dismissed (${wicketType}) towards ${selectedBallDirection.label}.`;
      } else if (!finalCommentary) {
        finalCommentary = `WICKET! ${dismissedPlayerName} dismissed (${wicketType}).`;
      }

      const payload = {
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber,
        runsScored: 0,
        extras: 0,
        isWicket: true,
        dismissalType: wicketType,
        batsmanId: liveState.striker?.playerId || 1,
        bowlerId: liveState.currentBowler.playerId,
        dismissedBatsmanId: dismissedPlayerId,
        fielderId: wicketFielderId,
        newBatsmanId: willBeAllOutOnWicket ? null : newBatsmanId,
        commentary: finalCommentary
      };

      const prevOvers = liveState.overs;
      const res = await cricketApi.updateLiveBall(payload);
      if (res.data.success && res.data.data) {
        const nextState = res.data.data;
        setLiveState(nextState);
        setShowWicketModal(false);
        setNewBatsmanId(null);
        setWicketFielderId(null);
        setDismissedBatsmanPosition('Striker');

        // Trigger WICKET Broadcast Celebration (auto-closes in 2 to 3 seconds)
        setCelebrationEvent({
          type: 'WICKET',
          batsmanName: dismissedPlayerName,
          bowlerName: liveState.currentBowler?.playerName,
          wicketType: wicketType,
          id: Date.now()
        });

        if (autoResetDirection) {
          setSelectedBallDirection(null);
        }

        if (!willBeAllOutOnWicket && nextStrikePosition === 'NonStriker') {
          try {
            const swapRes = await cricketApi.swapStrike(selectedMatchId);
            if (swapRes.data?.success && swapRes.data?.data) {
              setLiveState(swapRes.data.data);
            }
          } catch (swapErr) {
            console.warn("Strike swap error:", swapErr);
          }
        }
        setNextStrikePosition('Incoming');

        // Check if Innings 1 just completed (All Out or Overs)
        if (nextState.currentInningsNumber === 1 && (nextState.isCompleted || nextState.isAllOut || nextState.wickets >= maxWickets)) {
          setSuccessMessage(`⚠️ Wicket registered! ${liveState.battingTeamName} is ALL OUT (${nextState.wickets} wickets). Target: ${nextState.target || (nextState.totalRuns + 1)} runs.`);
          setShowEndInningsModal(true);
        } else if (nextState.currentInningsNumber === 2 && (nextState.isCompleted || nextState.isAllOut || nextState.wickets >= maxWickets)) {
          setSuccessMessage(`🏆 Match completed! ${nextState.statusSummary || ''}`);
          await fetchMatches();
          await fetchMatchReport(selectedMatchId);
          setShowReportModal(true);
        } else {
          const isOverEnded = Math.floor(nextState.overs) > Math.floor(prevOvers) && (nextState.overs % 1 === 0);
          if (isOverEnded && !isMatchCompleted) {
            setSuccessMessage(`Wicket registered! Over ${Math.floor(nextState.overs)} completed. Select bowler for next over.`);
            setSelectedNewBowlerId(null);
            setShowChangeBowlerModal(true);
          } else {
            setSuccessMessage(`Wicket registered! ${wicketType}.`);
          }
        }
      }
    } catch (err) {
      console.error('Error recording wicket:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwapStrike = async () => {
    if (!selectedMatchId || !liveState || !canScore) return;

    if (!liveState.striker && !liveState.nonStriker) {
      setBatsmanReplacingPosition('Striker');
      setShowChangeBatsmanModal(true);
      setSuccessMessage('Please assign a batsman on pitch first.');
      return;
    }

    try {
      const res = await cricketApi.swapStrike(selectedMatchId);
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        const strikerName = res.data.data.striker?.playerName;
        setSuccessMessage(strikerName ? `Strike rotated: ${strikerName} is now on strike.` : 'Strike rotated.');
      } else {
        setSuccessMessage(res.data.message || 'Cannot swap strike.');
      }
    } catch (err: any) {
      console.error('Strike swap error:', err);
      setSuccessMessage(err?.response?.data?.message || 'Failed to rotate strike.');
    }
  };

  const handleUndo = async () => {
    if (!selectedMatchId || !canManageMatch || selectedMatch?.status === 'Completed') return;
    try {
      const res = await cricketApi.undoLastBall(selectedMatchId);
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setSuccessMessage('Last ball rolled back successfully.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleChangeBowler = async () => {
    if (!selectedMatchId || !liveState || !selectedNewBowlerId || !canManageMatch) return;
    try {
      const res = await cricketApi.changeBowler({
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber,
        bowlerId: selectedNewBowlerId
      });
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setShowChangeBowlerModal(false);
        setSuccessMessage('Bowler updated.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleChangeBatsman = async () => {
    if (!selectedMatchId || !liveState || !selectedNewBatsmanId || !canManageMatch) return;
    try {
      const res = await cricketApi.changeBatsman({
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber,
        incomingPlayerId: selectedNewBatsmanId,
        replacingPosition: batsmanReplacingPosition
      });
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setShowChangeBatsmanModal(false);
        setSelectedNewBatsmanId(null);
        setSuccessMessage(`${batsmanReplacingPosition} set successfully.`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetOpeners = async () => {
    if (!selectedMatchId || !canScore) return;
    try {
      const res = await cricketApi.resetOpeners(selectedMatchId);
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setSuccessMessage('Pitch selection reset. Please select your opening batsmen and bowler.');
      } else {
        setSuccessMessage(res.data.message || 'Cannot reset pitch.');
      }
    } catch (err: any) {
      console.error('Failed to reset pitch selection:', err);
      setSuccessMessage(err?.response?.data?.message || 'Failed to reset pitch selection.');
    }
  };

  const handleSaveToss = async () => {
    if (!selectedMatch || !selectedTossWinnerId || !canScore) return;
    setSavingToss(true);
    try {
      const payload = {
        tournamentId: selectedMatch.tournamentId,
        matchType: selectedMatch.matchType,
        team1Id: selectedMatch.team1Id,
        team2Id: selectedMatch.team2Id,
        venue: selectedMatch.venue,
        city: selectedMatch.city,
        matchDate: selectedMatch.matchDate ? selectedMatch.matchDate.split('T')[0] : '',
        startTime: selectedMatch.startTime,
        status: selectedMatch.status,
        tossWinnerId: selectedTossWinnerId,
        tossDecision: selectedTossDecision,
      };
      const res = await cricketApi.updateMatch(selectedMatch.id, payload);
      if (res.data.success) {
        setSuccessMessage('Match Toss updated successfully! Batting team adjusted.');
        setShowTossModal(false);
        await fetchLiveState(selectedMatch.id);
        await fetchMatches();
      }
    } catch (err: any) {
      console.error('Failed to update toss:', err);
      setSuccessMessage(err?.response?.data?.message || 'Failed to update toss.');
    } finally {
      setSavingToss(false);
    }
  };

  const handleEndInnings = async () => {
    if (!selectedMatchId || !liveState || !canManageMatch) return;
    try {
      const res = await cricketApi.endInnings({
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber,
        nextStrikerId: inn2StrikerId,
        nextNonStrikerId: inn2NonStrikerId,
        nextOpeningBowlerId: inn2BowlerId
      });
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setShowEndInningsModal(false);
        setSuccessMessage('Innings switched. 2nd Innings Target set!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMatchReport = async (matchId: number) => {
    try {
      setLoadingReport(true);
      const res = await cricketApi.getMatchReport(matchId);
      if (res.data.success && res.data.data) {
        setMatchReport(res.data.data);
      }
    } catch (err) {
      console.error('Error loading match report:', err);
    } finally {
      setLoadingReport(false);
    }
  };

  const openCompleteMatchModal = () => {
    if (!canManageMatch) {
      setSuccessMessage(`Permission Denied: Only ${matchCreatorName} or an Admin can finalize this match.`);
      return;
    }
    if (selectedMatch) {
      if (selectedMatch.winnerTeamId) {
        setWinnerTeamId(selectedMatch.winnerTeamId);
      }
      if (selectedMatch.resultSummary) {
        setResultSummary(selectedMatch.resultSummary);
      }
      if (selectedMatch.playerOfMatchId) {
        setPlayerOfMatchId(selectedMatch.playerOfMatchId);
      }

      // Auto-compute winner and Cricbuzz-style result summary if available from liveState
      if (liveState) {
        const target = liveState.targetRuns || liveState.target;
        const totOvers = liveState.totalOvers || 20;
        if (liveState.currentInningsNumber === 2 && target) {
          if (liveState.totalRuns >= target) {
            if (liveState.battingTeamId) setWinnerTeamId(liveState.battingTeamId);
            const wktsLeft = Math.max(1, maxWickets - liveState.wickets);
            setResultSummary(`${liveState.battingTeamName} won by ${wktsLeft} wicket${wktsLeft > 1 ? 's' : ''}`);
          } else if (liveState.isCompleted || isAllOut || liveState.wickets >= maxWickets || liveState.overs >= totOvers) {
            if (liveState.bowlingTeamId) setWinnerTeamId(liveState.bowlingTeamId);
            const runDiff = Math.max(1, (target - 1) - liveState.totalRuns);
            setResultSummary(`${liveState.bowlingTeamName} won by ${runDiff} run${runDiff > 1 ? 's' : ''}`);
          } else if (!winnerTeamId && !selectedMatch.winnerTeamId) {
            const leadingTeamId = liveState.totalRuns >= target ? liveState.battingTeamId : liveState.bowlingTeamId;
            const leadingTeamName = liveState.totalRuns >= target ? liveState.battingTeamName : liveState.bowlingTeamName;
            if (leadingTeamId) setWinnerTeamId(leadingTeamId);
            setResultSummary(`${leadingTeamName || selectedMatch.team1Name} won the match`);
          }
        } else if (!winnerTeamId && !selectedMatch.winnerTeamId) {
          setWinnerTeamId(selectedMatch.team1Id);
          setResultSummary(`${selectedMatch.team1Name} won the match`);
        }
      } else if (!winnerTeamId && !selectedMatch.winnerTeamId) {
        setWinnerTeamId(selectedMatch.team1Id);
        setResultSummary(`${selectedMatch.team1Name} won the match`);
      }
    }
    setShowCompleteMatchModal(true);
  };

  const handleCompleteMatch = async () => {
    if (!selectedMatchId) return;
    if (!canManageMatch) {
      setSuccessMessage(`Permission Denied: Only ${matchCreatorName} or an Admin can finalize this match.`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await cricketApi.completeMatch({
        matchId: selectedMatchId,
        winnerTeamId: winnerTeamId,
        resultSummary: resultSummary.trim() || 'Match completed',
        playerOfMatchId: playerOfMatchId
      });
      if (res.data?.success) {
        setShowCompleteMatchModal(false);
        setSuccessMessage('Match finalized and awards calculated!');
        await fetchMatches();
        await fetchMatchReport(selectedMatchId);
        setShowReportModal(true);
      } else {
        setSuccessMessage(res.data?.message || 'Failed to finalize match.');
      }
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.message || err.message || 'Failed to finalize match. Please check server logs.';
      setSuccessMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5 font-display">
            <Radio className="w-6 h-6 text-blue-400 animate-pulse" /> CricHeroes Live Scorer
          </h1>
          <p className="text-xs text-slate-400 font-mono">
            Real-time ball-by-ball console for grassroots, box cricket, and tournament matches.
          </p>
        </div>

        {/* Top Actions: Match Selector + Report + Start Match Button */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-slate-400 font-mono">Active Match:</span>
          <select
            value={selectedMatchId || ''}
            onChange={(e) => setSelectedMatchId(Number(e.target.value))}
            disabled={loading}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:border-blue-500 outline-none max-w-xs sm:max-w-md truncate cursor-pointer shadow-xs disabled:opacity-50"
          >
            {loading ? (
              <option value="" disabled>⚡ Loading matches...</option>
            ) : matches.length === 0 ? (
              <option value="" disabled>No Matches Scheduled (Click 'Start New Match')</option>
            ) : (
              matches.map((m) => {
                const isMine = userCanScore(m);
                return (
                  <option key={m.id} value={m.id}>
                    🏏 {m.team1ShortName || m.team1Name || 'Team 1'} vs {m.team2ShortName || m.team2Name || 'Team 2'} • {m.tournamentName || m.matchType || ''} [{m.status}]{isMine ? ' ⭐' : ''}
                  </option>
                );
              })
            )}
          </select>

          {selectedMatchId && (
            <button
              type="button"
              onClick={() => {
                fetchMatchReport(selectedMatchId);
                setShowReportModal(true);
              }}
              className="px-3.5 py-2.5 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/30 font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer font-mono"
            >
              <Trophy className="w-4 h-4" /> Match Report
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowStartMatchModal(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-sm active:scale-95 transition cursor-pointer"
            title="Launch Wizard to Start and Score a New Match"
          >
            <Zap className="w-4 h-4" /> Start New Match
          </button>

          <Link
            to="/heroes/admin/matches"
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-sm active:scale-95 transition cursor-pointer"
            title="Create and Schedule Tournament Matches"
          >
            <Calendar className="w-4 h-4" /> Create & Schedule Match
          </Link>
        </div>
      </div>

      {/* Locked Match Banner if match is completed */}
      {isMatchCompleted && (
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-blue-600/15 via-slate-900 to-red-600/15 border border-slate-800 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-center gap-3.5 text-center sm:text-left">
            <div className="p-3 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-400 shadow-inner">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black uppercase tracking-wider">
                  Match Completed
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-200 text-[10px] font-bold flex items-center gap-1">
                  <Lock className="w-3 h-3 text-blue-400" /> Scorecard Locked
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-white mt-1">
                {selectedMatch?.resultSummary || 'Final match result confirmed.'}
              </h3>
              <p className="text-xs text-slate-300 font-medium">
                Scores and statistics cannot be modified. Full awards and performance ratings have been computed.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowStartMatchModal(true)}
              className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs flex items-center gap-2 shadow-sm transition active:scale-95 cursor-pointer"
              title="Launch Wizard to Start a New Live Match"
            >
              <Zap className="w-4 h-4" /> Start Next Match
            </button>

            <Link
              to="/heroes/admin/matches"
              className="px-4 py-2.5 rounded-2xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 hover:text-white font-bold text-xs flex items-center gap-2 transition active:scale-95"
              title="Open Match Schedule & Tournament Creator"
            >
              <Calendar className="w-4 h-4" /> Create & Schedule Match
            </Link>

            <button
              type="button"
              onClick={() => {
                if (selectedMatchId) {
                  fetchMatchReport(selectedMatchId);
                  setShowReportModal(true);
                }
              }}
              className="px-4 py-2.5 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-black text-xs flex items-center gap-2 shadow-sm transition active:scale-95 cursor-pointer"
            >
              <Trophy className="w-4 h-4" /> View Full Report
            </button>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-blue-600/15 border border-blue-600/30 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
            <span>{successMessage}</span>
          </div>
          <button type="button" onClick={() => setSuccessMessage(null)} className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Match Creator & Scoring Permission Status Banner */}
      {selectedMatch && (
        <div
          className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md animate-fadeIn transition-colors ${canManageMatch
            ? 'bg-blue-600/10 border-blue-600/30 text-blue-300'
            : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`p-2.5 rounded-xl border shrink-0 ${canManageMatch
                ? 'bg-blue-600/15 border-blue-600/30 text-blue-400'
                : 'bg-red-500/20 border-red-500/40 text-red-400'
                }`}
            >
              {canManageMatch ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider font-mono">
                  {canManageMatch ? 'Scoring Permission Enabled' : 'View-Only Mode (Restricted)'}
                </span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-300 font-mono font-bold">
                  Created by: {matchCreatorName}
                </span>
                {(isAdmin || isSuperAdmin) && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600/20 border border-slate-800 text-blue-300 font-mono font-bold">
                    Admin Override Active
                  </span>
                )}
                {isMatchCompleted && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600/20 border border-slate-800 text-blue-300 font-mono font-bold">
                    Match Completed
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {canManageMatch
                  ? `You are logged in as ${currentUserName || matchCreatorName} and have permission to score and manage this match.`
                  : `Only the member who created this match (${matchCreatorName}) has permission to score or edit this scorecard. All scoring controls are disabled.`}
              </p>
            </div>
          </div>

          {!isAuthenticated && !canManageMatch && (
            <Link
              to="/heroes/login"
              className="px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-slate-950 font-black text-xs transition cursor-pointer font-mono shrink-0 shadow-md"
            >
              Log In as Creator
            </Link>
          )}
        </div>
      )}

      {/* Main Scoring Dashboard or Empty State */}
      {scorableMatches.length === 0 && !loading ? (
        <div className="max-w-xl mx-auto py-16 text-center space-y-5 p-8 rounded-3xl bg-slate-900/60 border border-slate-800 shadow-2xl animate-fadeIn">
          <div className="w-16 h-16 rounded-3xl bg-blue-600/10 border border-slate-800 text-blue-400 mx-auto flex items-center justify-center shadow-inner">
            <Radio className="w-8 h-8 text-blue-400" />
          </div>
          <h2 className="text-xl font-black text-white font-display">No Matches to Score</h2>
          <p className="text-xs text-slate-300 leading-relaxed max-w-md mx-auto">
            Scoring access is only available for the player or member who created the match. You do not currently have any active matches created under your account.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowStartMatchModal(true)}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-sm transition cursor-pointer"
            >
              <Zap className="w-4 h-4" /> Start New Match
            </button>
            <Link
              to="/heroes/matches"
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-2 transition"
            >
              <Swords className="w-4 h-4 text-blue-400" /> View Live Match Scores
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: LIVE SCORECARD DISPLAY (STADIUM ELECTRONIC SCOREBOARD) */}
          <div className="lg:col-span-5 space-y-6">
            <div className={`relative rounded-3xl overflow-hidden glass-panel bg-slate-950 border-2 p-6 shadow-xl space-y-5 text-white transition-all duration-500 ${celebrationEvent?.type === 'WICKET'
              ? 'border-red-500 ring-2 ring-rose-500/80 '
              : celebrationEvent?.type === 'SIX'
                ? 'border-blue-500  '
                : celebrationEvent?.type === 'FOUR'
                  ? 'border-blue-500  '
                  : 'border-slate-800'
              }`}>
              {celebrationEvent && (
                <ScoreSideShotAnimation
                  event={celebrationEvent}
                  autoCloseMs={2300}
                  onClose={() => setCelebrationEvent(null)}
                />
              )}
              {/* Status Header */}
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-blue-600/15 border border-blue-600/30 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                  <Radio className="w-3 h-3 animate-pulse text-blue-600 dark:text-blue-400" /> {selectedMatch?.status || 'Live'}
                </span>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Innings {liveState?.currentInningsNumber || 1}
                </span>
              </div>

              {/* Big Score Display */}
              <div className="text-center space-y-1.5 py-1">
                <div className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">
                  {liveState?.battingTeamName || selectedMatch?.team1Name || 'Batting Team'}
                </div>
                <div className="text-5xl sm:text-6xl font-black text-slate-950 dark:text-white tracking-tight font-mono">
                  {liveState?.totalRuns ?? 0}
                  <span className="text-blue-600 dark:text-blue-400">/{liveState?.wickets ?? 0}</span>
                  {isAllOut && (
                    <span className="ml-2.5 text-xs font-black uppercase px-2.5 py-1 rounded-lg bg-red-500/20 text-rose-600 dark:text-red-400 border border-red-500/40 align-middle">
                      ALL OUT
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  ({liveState?.overs.toFixed(1) ?? '0.0'} Overs) • CRR: <strong className="text-slate-900 dark:text-slate-200">{liveState?.currentRunRate.toFixed(2) ?? '0.00'}</strong>
                  {liveState?.requiredRunRate ? <span className="text-red-400"> • RRR: <strong>{liveState.requiredRunRate.toFixed(2)}</strong></span> : ''}
                </div>
              </div>

              {/* Status & Target Summary */}
              <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs font-bold text-blue-700 dark:text-blue-400 shadow-inner flex items-center justify-between gap-2">
                <span className="truncate">{liveState?.statusSummary || 'First innings in progress'}</span>
                {canScore && (!liveState || (liveState.overs === 0 && liveState.totalRuns === 0 && liveState.wickets === 0)) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTossWinnerId(selectedMatch?.tossWinnerId || selectedMatch?.team1Id || null);
                      setSelectedTossDecision(selectedMatch?.tossDecision?.toLowerCase().startsWith('bowl') ? 'Bowl' : 'Bat');
                      setShowTossModal(true);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 text-[10px] font-mono font-bold flex items-center gap-1 shrink-0 transition cursor-pointer"
                    title="Change who won the toss and batting/bowling decision"
                  >
                    <Coins className="w-3.5 h-3.5 text-red-400" />
                    <span>Change Toss</span>
                  </button>
                )}
              </div>

              {/* Batsmen Pair on Pitch */}
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Batsmen on Pitch</span>
                  <div className="flex items-center gap-2">
                    {liveState && liveState.overs === 0 && liveState.totalRuns === 0 && liveState.wickets === 0 && (!liveState.recentOverBalls || liveState.recentOverBalls.length === 0) && (liveState.striker || liveState.nonStriker || liveState.currentBowler) && (
                      <button
                        type="button"
                        disabled={!canScore}
                        onClick={handleResetOpeners}
                        className="text-[11px] font-bold text-red-400 hover:text-red-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-500/30 transition active:scale-95 shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        title={canScore ? "Clear batsmen and bowler to re-select from scratch" : "Only match creator can edit pitch"}
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Clear Pitch
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!canScore}
                      onClick={handleSwapStrike}
                      className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/15 border border-blue-600/30 transition active:scale-95 shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      title={canScore ? "Swap Striker & Non-Striker" : "Only match creator can swap strike"}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" /> Swap Strike
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {/* Striker Card */}
                  {liveState?.striker ? (
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border-2 border-blue-600/60 space-y-2 relative shadow-md">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-950 dark:text-white flex items-center gap-1.5 truncate">
                          <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 shadow-sm shadow-blue-400 animate-pulse" />
                          <span className="truncate">{liveState.striker.playerName} *</span>
                        </span>
                        <button
                          type="button"
                          disabled={!canScore}
                          onClick={() => {
                            setBatsmanReplacingPosition('Striker');
                            setShowChangeBatsmanModal(true);
                          }}
                          className="text-[10px] font-bold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Change
                        </button>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px] flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <span className="text-blue-600 dark:text-blue-400 font-black text-base">{liveState.striker.runs ?? 0}</span>
                          <span className="text-xs">({liveState.striker.balls ?? 0}b)</span>
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">4s:{liveState.striker.fours ?? 0} 6s:{liveState.striker.sixes ?? 0}</span>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canScore}
                      onClick={() => {
                        setBatsmanReplacingPosition('Striker');
                        setShowChangeBatsmanModal(true);
                      }}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border-2 border-dashed border-blue-600/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600 dark:text-blue-400 text-center font-bold flex flex-col items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>+ Select Striker</span>
                    </button>
                  )}

                  {/* Non-Striker Card */}
                  {liveState?.nonStriker ? (
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 relative shadow-md">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-950 dark:text-slate-200 truncate">
                          {liveState.nonStriker.playerName}
                        </span>
                        <button
                          type="button"
                          disabled={!canScore}
                          onClick={() => {
                            setBatsmanReplacingPosition('NonStriker');
                            setShowChangeBatsmanModal(true);
                          }}
                          className="text-[10px] font-bold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Change
                        </button>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px] flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <span className="text-slate-950 dark:text-slate-200 font-black text-base">{liveState.nonStriker.runs ?? 0}</span>
                          <span className="text-xs">({liveState.nonStriker.balls ?? 0}b)</span>
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">4s:{liveState.nonStriker.fours ?? 0} 6s:{liveState.nonStriker.sixes ?? 0}</span>
                      </div>
                    </div>
                  ) : isAllOut ? (
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-center flex flex-col items-center justify-center gap-1 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                      <span className="font-bold text-rose-600 dark:text-red-400">Team is ALL OUT</span>
                      <span className="text-[10px]">No batting partner remaining</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canScore}
                      onClick={() => {
                        setBatsmanReplacingPosition('NonStriker');
                        setShowChangeBatsmanModal(true);
                      }}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-center font-bold flex flex-col items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <PlusCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>+ Select Non-Striker</span>
                    </button>
                  )}
                </div>

                {/* Bowler Figures Card */}
                {liveState?.currentBowler ? (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs shadow-md">
                    <div className="flex items-center gap-2.5">
                      <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-950 dark:text-white block">
                          {liveState.currentBowler.playerName}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">Bowling figures</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-blue-600 dark:text-blue-400 font-black text-base">
                        {liveState.currentBowler.wickets ?? 0}-{liveState.currentBowler.runsConceded ?? 0}
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-normal"> ({liveState.currentBowler.overs.toFixed(1) ?? '0.0'})</span>
                      </span>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canManageMatch}
                    onClick={() => {
                      setSelectedNewBowlerId(null);
                      setShowChangeBowlerModal(true);
                    }}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border-2 border-dashed border-blue-500/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600 dark:text-blue-400 text-center font-bold flex items-center justify-center gap-2 transition cursor-pointer w-full shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>+ Select Bowler</span>
                  </button>
                )}
              </div>

              {/* Recent Deliveries Separated By Over */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-black text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
                      Overs Breakdown
                    </span>
                    {groupedOvers.length > 0 && (
                      <span className="text-[10px] font-bold text-blue-400 bg-blue-950/60 border border-blue-800/40 px-2 py-0.5 rounded-full">
                        {groupedOvers.length} {groupedOvers.length === 1 ? 'Over' : 'Overs'} Bowled
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!canManageMatch || selectedMatch?.status === 'Completed'}
                    onClick={handleUndo}
                    className="text-[11px] font-bold text-red-400 hover:text-red-300 flex items-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer bg-rose-950/30 hover:bg-rose-950/50 px-2 py-1 rounded-lg border border-rose-900/30"
                    title="Undo Last Ball"
                  >
                    <Undo2 className="w-3.5 h-3.5" /> Undo Last Ball
                  </button>
                </div>

                {groupedOvers.length > 0 ? (
                  <div
                    ref={oversContainerRef}
                    className="flex items-stretch gap-2.5 overflow-x-auto pb-2 pt-1 scrollbar-thin scrollbar-thumb-slate-700 select-none"
                  >
                    {groupedOvers.map((over, idx) => {
                      const isLatest = idx === groupedOvers.length - 1;
                      const isCurrentActive = !over.isCompleted;

                      return (
                        <div
                          key={over.overNum}
                          className={`flex flex-col justify-between p-3 rounded-2xl border shrink-0 transition-all shadow-md min-w-[215px] max-w-[260px] ${isCurrentActive
                            ? 'bg-slate-900 border-slate-800  shadow-sm'
                            : 'bg-slate-900/80 border-slate-800/90 hover:border-slate-700/80'
                            }`}
                        >
                          {/* Over Top Bar */}
                          <div className="flex items-center justify-between gap-1.5 pb-2 mb-2 border-b border-slate-800/80">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-[11px] font-black px-2 py-0.5 rounded-lg flex items-center gap-1 ${isCurrentActive
                                  ? 'bg-blue-500 text-slate-950 shadow-sm'
                                  : 'bg-slate-800 text-blue-400 border border-slate-700/60'
                                  }`}
                              >
                                Over {over.displayOverNum}
                              </span>
                              {over.bowlerName && (
                                <span
                                  className="text-[11px] font-bold text-slate-300 truncate max-w-[85px]"
                                  title={`Bowler: ${over.bowlerName}`}
                                >
                                  {over.bowlerName}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[11px] font-black text-blue-400 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded-md">
                                {over.totalRuns} {over.totalRuns === 1 ? 'run' : 'runs'}
                              </span>
                              {over.wickets > 0 && (
                                <span className="text-[11px] font-black text-white bg-red-600 px-1.5 py-0.5 rounded-md shadow-sm">
                                  {over.wickets}w
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Deliveries Row */}
                          <div className="flex items-center gap-1.5 flex-wrap min-h-[34px] py-1">
                            {over.balls.map((b, bIdx) => (
                              <span
                                key={b.id || bIdx}
                                onClick={() => {
                                  if (b.isWicket) {
                                    setCelebrationEvent({
                                      type: 'WICKET',
                                      batsmanName: b.batsmanName || liveState?.striker?.playerName || 'Batsman',
                                      bowlerName: b.bowlerName || over.bowlerName,
                                      id: b.id || Date.now()
                                    });
                                  } else if (b.runsScored === 4) {
                                    setCelebrationEvent({
                                      type: 'FOUR',
                                      batsmanName: b.batsmanName || liveState?.striker?.playerName || 'Striker',
                                      bowlerName: b.bowlerName || over.bowlerName,
                                      id: b.id || Date.now()
                                    });
                                  } else if (b.runsScored === 6) {
                                    setCelebrationEvent({
                                      type: 'SIX',
                                      batsmanName: b.batsmanName || liveState?.striker?.playerName || 'Striker',
                                      bowlerName: b.bowlerName || over.bowlerName,
                                      id: b.id || Date.now(),
                                      distanceMeters: Math.floor(Math.random() * 25) + 88
                                    });
                                  }
                                }}
                                title={`Ball ${b.ballNumber}: ${b.runsScored} runs${b.extraType ? ` (${b.extraType})` : ''}${b.isWicket ? ' • WICKET (Click to replay animation)' : ''}${b.runsScored === 4 || b.runsScored === 6 ? ' (Click to replay cricket animation)' : ''}`}
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 transition-transform hover:scale-125 shadow-sm ${b.runsScored === 4 || b.runsScored === 6 || b.isWicket ? 'cursor-pointer active:scale-90' : 'cursor-default'
                                  } ${b.isWicket
                                    ? 'bg-red-600 text-white shadow-sm ring-1 ring-red-400'
                                    : b.runsScored === 4
                                      ? 'bg-blue-600 text-white font-black shadow-sm ring-2 ring-blue-400 animate-badge-four'
                                      : b.runsScored === 6
                                        ? 'bg-red-600 text-white font-black shadow-sm ring-2 ring-red-400 animate-badge-six'
                                        : b.extras > 0
                                          ? 'bg-red-500/20 text-red-300 border border-red-500/50'
                                          : 'bg-slate-800 text-slate-200 border border-slate-700/60'
                                  }`}
                              >
                                {b.ballDisplay || (b.isWicket ? 'W' : b.runsScored)}
                              </span>
                            ))}

                            {/* If current over in progress, show dashed placeholder slots for remaining balls up to 6 */}
                            {isCurrentActive && over.legalBallsCount < 6 && (
                              Array.from({ length: 6 - over.legalBallsCount }).map((_, phIdx) => (
                                <span
                                  key={`ph-${phIdx}`}
                                  className="w-7 h-7 rounded-full border border-dashed border-slate-700/70 flex items-center justify-center text-[10px] text-slate-500 font-bold shrink-0"
                                  title={`Ball ${over.legalBallsCount + phIdx + 1} (pending)`}
                                >
                                  {over.legalBallsCount + phIdx + 1}
                                </span>
                              ))
                            )}
                          </div>

                          {/* Over Footer Status */}
                          <div className="pt-2 mt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px]">
                            <span className="text-slate-400 font-medium">
                              {over.legalBallsCount}/6 legal {over.legalBallsCount === 1 ? 'ball' : 'balls'}
                              {over.balls.length > over.legalBallsCount && ` (${over.balls.length - over.legalBallsCount} extra)`}
                            </span>
                            <span className="font-bold flex items-center gap-1">
                              {isCurrentActive ? (
                                <span className="text-blue-400 flex items-center gap-1 font-extrabold">
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping"></span>
                                  In Progress
                                </span>
                              ) : (
                                <span className="text-slate-400 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-blue-400" />
                                  Completed
                                </span>
                              )}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-4 px-3 rounded-xl bg-slate-900/60 border border-dashed border-slate-800 text-center space-y-1">
                    <span className="text-xs text-slate-400 font-medium">No deliveries bowled in this innings yet</span>
                    <p className="text-[10px] text-slate-500">Tap runs or extras on the scoring keypad to record balls</p>
                  </div>
                )}
              </div>

              {/* Quick Match Control Buttons */}
              <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  disabled={!canManageMatch || isMatchCompleted || liveState?.currentInningsNumber === 2}
                  onClick={() => setShowEndInningsModal(true)}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title={liveState?.currentInningsNumber === 2 ? "Already in 2nd Innings. Click Finalize Match to conclude the match." : undefined}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" /> End / Switch Innings
                </button>
                <button
                  type="button"
                  disabled={!canManageMatch}
                  onClick={openCompleteMatchModal}
                  className="py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed shadow-md cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5" /> Finalize Match
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: CRICHEROES INSTANT KEYPAD */}
          <div className="lg:col-span-7 space-y-6">
            <div className="glass-panel bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl relative overflow-hidden transition-colors">
              {/* Lock Overlay Banner if Match is Completed */}
              {isMatchCompleted && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-3 shadow-md mb-4">
                  <div className="flex items-center gap-2.5">
                    <Lock className="w-5 h-5 text-red-400" />
                    <div>
                      <span className="text-xs font-black text-red-300 block font-mono">
                        Scorecard is Finalized & Locked
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        Keypad is disabled. You can view all match awards and player impact ratings.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedMatchId) {
                        fetchMatchReport(selectedMatchId);
                        setShowReportModal(true);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white font-black text-xs hover:bg-blue-500 transition cursor-pointer font-mono"
                  >
                    View Report
                  </button>
                </div>
              )}

              {/* 1st Innings Completed (ALL OUT / Overs) Banner */}
              {isInnings1Ended && !isMatchCompleted && (
                <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/40 flex items-center justify-between gap-3 shadow-md mb-4 animate-fadeIn">
                  <div className="flex items-center gap-2.5">
                    <ArrowLeftRight className="w-5 h-5 text-blue-400 shrink-0" />
                    <div>
                      <span className="text-xs font-black text-blue-300 block font-mono">
                        1st Innings Completed {isAllOut ? '(ALL OUT)' : '(Overs Complete)'}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        Target: <strong className="text-white">{liveState?.targetRuns || (liveState?.totalRuns ?? 0) + 1} runs</strong> needed by {liveState?.bowlingTeamName || '2nd Batting Team'} in Innings 2.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowEndInningsModal(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-500 text-white font-black text-xs hover:bg-blue-400 transition cursor-pointer font-mono shrink-0 shadow-md"
                  >
                    Start 2nd Innings
                  </button>
                </div>
              )}

              {/* Lock Overlay Banner if User is Not Match Creator */}
              {!isMatchCreator && !isMatchCompleted && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-3 shadow-md mb-4 animate-fadeIn">
                  <div className="flex items-center gap-2.5">
                    <Lock className="w-5 h-5 text-red-400 shrink-0" />
                    <div>
                      <span className="text-xs font-black text-red-300 block font-mono">
                        Scoring Keypad Locked (View-Only)
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        Only the match creator ({matchCreatorName}) can score this match.
                      </span>
                    </div>
                  </div>
                  {!isAuthenticated && (
                    <Link
                      to="/heroes/login"
                      className="px-3.5 py-1.5 rounded-xl bg-blue-500 text-white font-black text-xs hover:bg-blue-400 transition cursor-pointer font-mono shrink-0"
                    >
                      Log In
                    </Link>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <h3 className="text-base font-black text-white flex items-center gap-2 font-display">
                  <Zap className="w-5 h-5 text-blue-400 fill-blue-400" /> CricHeroes Scoring Keypad
                </h3>
                <div className="flex items-center gap-3">
                  <label className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 cursor-pointer select-none font-mono">
                    <input
                      type="checkbox"
                      checked={autoResetDirection}
                      onChange={(e) => setAutoResetDirection(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-950 text-blue-500 focus:ring-blue-500"
                    />
                    <span>Auto-reset direction</span>
                  </label>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full border font-mono ${isMatchCompleted
                    ? 'bg-red-500/10 text-red-400 border-red-500/30'
                    : !isMatchCreator
                      ? 'bg-red-500/10 text-red-400 border-red-500/30'
                      : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                    }`}>
                    {isMatchCompleted ? '🔒 Locked' : !isMatchCreator ? '🔒 View-Only' : '⚡ 1-Touch Instant Scoring'}
                  </span>
                </div>
              </div>

              {/* Ball Direction / Wagon Wheel Sector Selector */}
              <BallDirectionWheel
                selectedDirection={selectedBallDirection}
                onSelectDirection={setSelectedBallDirection}
                disabled={!canScore || submitting}
              />

              {/* Standard Runs Scoring Buttons */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-mono">
                    Run Scoring Buttons:
                  </div>
                  {selectedBallDirection && (
                    <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 animate-pulse font-mono">
                      ⚡ Scoring with shot towards: {selectedBallDirection.label} {selectedBallDirection.arrow}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
                  {[0, 1, 2, 3, 4, 5, 6].map((num) => (
                    <button
                      type="button"
                      key={num}
                      disabled={!canScore || submitting}
                      onClick={() => handleScoreBall(num)}
                      className={`h-16 rounded-2xl font-black text-xl transition-all flex flex-col items-center justify-center shadow-md active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer ${num === 4
                        ? 'bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600 hover:from-blue-300 hover:to-blue-500 text-slate-950 ring-2 ring-blue-300/80 shadow-sm hover:scale-105'
                        : num === 6
                          ? 'bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 hover:from-amber-300 hover:to-orange-500 text-slate-950 ring-2 ring-amber-300/80 shadow-sm font-extrabold hover:scale-105'
                          : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-800 hover:border-blue-500'
                        }`}
                    >
                      <span>{num}</span>
                      <span className="text-[10px] font-semibold opacity-90 font-mono">
                        {num === 0 ? 'Dot' : num === 4 ? '⚡ Boundary' : num === 6 ? '🔥 Maximum' : 'Runs'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Extras & Wicket Triggers */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-mono">Extras & Event Triggers:</span>
                  <span className="text-[11px] text-blue-400 dark:text-blue-400 font-bold font-mono">Tap to select runs (e.g. 1 Wide + 4 Runs)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <button
                    type="button"
                    disabled={!canScore || submitting}
                    onClick={() => {
                      setExtrasModalType('WIDE');
                      setShowExtrasModal(true);
                    }}
                    className="p-3.5 rounded-2xl bg-blue-600/10 hover:bg-blue-600/20 border border-slate-800 text-blue-300 dark:text-blue-300 font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition disabled:opacity-30 disabled:cursor-not-allowed shadow-xs cursor-pointer font-mono"
                  >
                    <span className="text-base font-black">WD</span>
                    <span>Wide Ball ▾</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canScore || submitting}
                    onClick={() => {
                      setExtrasModalType('NOBALL');
                      setShowExtrasModal(true);
                    }}
                    className="p-3.5 rounded-2xl bg-blue-600/10 hover:bg-blue-600/20 border border-slate-800 text-blue-300 dark:text-blue-300 font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition disabled:opacity-30 disabled:cursor-not-allowed shadow-xs cursor-pointer font-mono"
                  >
                    <span className="text-base font-black">NB</span>
                    <span>No Ball ▾</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canScore || submitting}
                    onClick={() => {
                      setExtrasModalType('LEGBYE');
                      setShowExtrasModal(true);
                    }}
                    className="p-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-200 font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition disabled:opacity-30 disabled:cursor-not-allowed shadow-xs cursor-pointer font-mono border"
                  >
                    <span className="text-base font-black">LB</span>
                    <span>Leg Bye ▾</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canScore || submitting}
                    onClick={() => {
                      setExtrasModalType('BYE');
                      setShowExtrasModal(true);
                    }}
                    className="p-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-200 font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition disabled:opacity-30 disabled:cursor-not-allowed shadow-xs cursor-pointer font-mono border"
                  >
                    <span className="text-base font-black">BYE</span>
                    <span>Bye ▾</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canScore || submitting}
                    onClick={() => setShowWicketModal(true)}
                    className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-black text-xs flex flex-col items-center justify-center gap-1 shadow-sm active:scale-95 transition disabled:opacity-30 disabled:cursor-not-allowed sm:col-span-1 col-span-2 cursor-pointer font-mono"
                  >
                    <span className="text-base font-black">WICKET</span>
                    <span>Dismissal (Out)</span>
                  </button>
                </div>

                {/* Quick 1-Touch Boundary Extras Combos */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 font-mono">Quick Combos:</span>
                  <button
                    type="button"
                    disabled={!canScore || submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 5)}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-slate-800 text-blue-300 dark:text-blue-300 font-black text-xs flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer font-mono disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <span>⚡ 1 WD + 4 (5 Wides)</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canScore || submitting}
                    onClick={() => handleScoreBall(4, 'NOBALL', false, 1)}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/40 text-indigo-700 dark:text-blue-300 font-black text-xs flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer font-mono disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <span>⚡ NB + 4 (5 Runs)</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canScore || submitting}
                    onClick={() => handleScoreBall(0, 'LEGBYE', false, 4)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer font-mono disabled:opacity-30 disabled:cursor-not-allowed border"
                  >
                    <span>4 Leg Byes</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canScore || submitting}
                    onClick={() => handleScoreBall(0, 'BYE', false, 4)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer font-mono disabled:opacity-30 disabled:cursor-not-allowed border"
                  >
                    <span>4 Byes</span>
                  </button>
                </div>
              </div>

              {/* Custom Ball Commentary Field */}
              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 font-mono">
                  <Volume2 className="w-4 h-4 text-blue-500 dark:text-blue-400" /> Optional Custom Commentary:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    disabled={!canScore}
                    placeholder="e.g. In the air and taken brilliantly at deep mid-wicket!"
                    value={commentary}
                    onChange={(e) => setCommentary(e.target.value)}
                    className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-medium text-white placeholder-slate-500 focus:border-blue-500 outline-none shadow-xs font-mono disabled:opacity-40 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: START MATCH MODAL */}
      <StartMatchModal
        isOpen={showStartMatchModal}
        onClose={() => setShowStartMatchModal(false)}
        onMatchStarted={(newMatchId) => {
          setSelectedMatchId(newMatchId);
          fetchMatches();
          fetchLiveState(newMatchId);
        }}
      />

      {/* MODAL 2: CHANGE / ASSIGN BATSMAN MODAL */}
      {showChangeBatsmanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/85 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-lg glass-panel bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-2 font-display">
                  <span>🏏 Select / Change {batsmanReplacingPosition}</span>
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                  Batting Team: <strong className="text-slate-900 dark:text-white">{activeBattingTeamName}</strong>
                </p>
              </div>
              <button type="button" onClick={() => setShowChangeBatsmanModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Position Selector */}
            <div className="flex gap-2 p-1.5 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setBatsmanReplacingPosition('Striker')}
                className={`flex-1 py-2 text-xs font-black rounded-lg transition cursor-pointer font-mono ${batsmanReplacingPosition === 'Striker' ? 'bg-blue-500 text-slate-950 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Striker
              </button>
              <button
                type="button"
                onClick={() => setBatsmanReplacingPosition('NonStriker')}
                className={`flex-1 py-2 text-xs font-black rounded-lg transition cursor-pointer font-mono ${batsmanReplacingPosition === 'NonStriker' ? 'bg-blue-500 text-slate-950 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Non-Striker
              </button>
            </div>

            {/* Batting Team Squad Badge */}
            <div className="flex items-center gap-2">
              <div className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 font-mono bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/40">
                <Shield className="w-3.5 h-3.5" />
                {activeBattingTeamName} Squad Only
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-mono">
                Choose Batsman ({activeBattingTeamName})
              </label>
              <select
                value={selectedNewBatsmanId || ''}
                onChange={(e) => setSelectedNewBatsmanId(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-blue-500"
              >
                <option value="">-- Select Batsman --</option>
                {filterPlayersByTeam(activeBattingTeamId, activeBattingTeamName).map((p) => {
                  const status = getBatsmanStatus(p.id, { context: 'CHANGE_BATSMAN' });
                  return (
                    <option key={p.id} value={p.id} disabled={status.disabled}>
                      {p.displayName} ({p.playingRole}) — [{status.label}]
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Visual Quick-Select Squad Cards */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider font-mono">
                Quick Squad Pick ({activeBattingTeamName}):
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {(() => {
                  const playersToShow = filterPlayersByTeam(activeBattingTeamId, activeBattingTeamName);

                  if (playersToShow.length === 0) {
                    return (
                      <div className="p-4 text-center rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-mono">
                        No registered players found in {activeBattingTeamName} squad.
                      </div>
                    );
                  }

                  return playersToShow.map((p) => {
                    const status = getBatsmanStatus(p.id, { context: 'CHANGE_BATSMAN' });
                    const isSelected = selectedNewBatsmanId === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          if (!status.disabled) setSelectedNewBatsmanId(p.id);
                        }}
                        className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition cursor-pointer ${status.isOut
                          ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40 opacity-60 cursor-not-allowed'
                          : status.status === 'STRIKER' || status.status === 'NON_STRIKER'
                            ? 'bg-slate-900 dark:bg-slate-900 border-blue-500 dark:border-slate-800 opacity-90 cursor-not-allowed'
                            : isSelected
                              ? 'bg-blue-500/20 border-blue-500 text-slate-950 dark:text-white shadow-md'
                              : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-blue-500 text-slate-900 dark:text-slate-200'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-[10px] text-slate-800 dark:text-white font-mono">
                            {p.displayName.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-slate-950 dark:text-white block">{p.displayName}</span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{p.playingRole} • {p.battingStyle || 'Right Hand'}</span>
                          </div>
                        </div>

                        <div>
                          {status.isOut ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-rose-700 dark:text-red-400 border border-red-500/30 font-mono">
                              🔴 OUT / WICKET
                            </span>
                          ) : status.status === 'STRIKER' || status.status === 'NON_STRIKER' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600/20 text-blue-400 dark:text-blue-400 border border-slate-800 font-mono">
                              🟢 ON PITCH ({status.status === 'STRIKER' ? 'Striker' : 'Non-Striker'})
                            </span>
                          ) : (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${isSelected ? 'bg-blue-500 text-slate-950 font-black' : 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20'
                              }`}>
                              {isSelected ? '✓ Selected' : '🏏 Yet to Bat'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            <button
              type="button"
              onClick={handleChangeBatsman}
              disabled={!selectedNewBatsmanId}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-sm transition disabled:opacity-50 cursor-pointer font-mono"
            >
              Confirm {batsmanReplacingPosition}
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: DISMISSAL / WICKET MODAL */}
      {showWicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/85 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-lg glass-panel bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-rose-600 dark:text-red-400 uppercase tracking-wider flex items-center gap-2 font-display">
                  <span>🏏 Dismissal Details</span>
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                  Dismissed Batsman: <strong className="text-slate-900 dark:text-white">
                    {dismissedBatsmanPosition === 'NonStriker' ? (liveState?.nonStriker?.playerName || 'Non-Striker') : (liveState?.striker?.playerName || 'Striker')}
                  </strong>
                </p>
              </div>
              <button type="button" onClick={() => setShowWicketModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Who Got Out Toggle */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 font-mono">
                Who got out?
              </label>
              <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setDismissedBatsmanPosition('Striker');
                    setNewBatsmanId(null);
                  }}
                  className={`py-2 text-xs font-black rounded-lg transition cursor-pointer font-mono ${dismissedBatsmanPosition === 'Striker'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  Striker ({liveState?.striker?.playerName || 'Striker'})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDismissedBatsmanPosition('NonStriker');
                    setNewBatsmanId(null);
                  }}
                  className={`py-2 text-xs font-black rounded-lg transition cursor-pointer font-mono ${dismissedBatsmanPosition === 'NonStriker'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  Non-Striker ({liveState?.nonStriker?.playerName || 'Non-Striker'})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-mono">Dismissal Type</label>
                <select
                  value={wicketType}
                  onChange={(e) => setWicketType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-red-500"
                >
                  <option value="Bowled">Bowled</option>
                  <option value="Caught">Caught</option>
                  <option value="LBW">LBW</option>
                  <option value="Run Out">Run Out</option>
                  <option value="Stumped">Stumped</option>
                  <option value="Hit Wicket">Hit Wicket</option>
                  <option value="Retired">Retired Hurt</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-mono">
                  Fielder ({liveState?.bowlingTeamName || 'Fielding Team'})
                </label>
                <select
                  value={wicketFielderId || ''}
                  onChange={(e) => setWicketFielderId(e.target.value ? Number(e.target.value) : null)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-red-500"
                >
                  <option value="">None / Keeper / Direct Hit</option>
                  {filterPlayersByTeam(liveState?.bowlingTeamId, liveState?.bowlingTeamName).map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName}</option>
                  ))}
                </select>
              </div>
            </div>

            {(() => {
              const activeDismissedPlayer = dismissedBatsmanPosition === 'NonStriker' ? liveState?.nonStriker : liveState?.striker;
              const activeDismissedPlayerId = activeDismissedPlayer?.playerId;

              return (
                <>
                  {willBeAllOutOnWicket ? (
                    <div className="p-3.5 rounded-2xl bg-blue-600/15 border border-slate-800 text-blue-300 text-xs font-mono space-y-1.5 animate-fadeIn">
                      <div className="flex items-center gap-2 font-bold text-blue-400">
                        <span className="text-base">⚠️</span>
                        <span>Team will be ALL OUT on this dismissal!</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600/20 border border-slate-800">
                          {(liveState?.wickets ?? 0) + 1}/{maxWickets} Wickets
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        With this wicket, {liveState?.battingTeamName || 'Batting Team'} reaches the maximum wickets limit ({maxWickets}). No incoming batsman is required.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Next Incoming Batsman Selector */}
                      <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider font-mono">
                            Next Incoming Batsman ({liveState?.battingTeamName || 'Batting Team'} Squad Only)
                          </label>
                        </div>

                        <select
                          value={newBatsmanId || ''}
                          onChange={(e) => setNewBatsmanId(e.target.value ? Number(e.target.value) : null)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-blue-500"
                        >
                          <option value="">-- Select Next Incoming Batsman --</option>
                          {filterPlayersByTeam(liveState?.battingTeamId, liveState?.battingTeamName).map((p) => {
                            const status = getBatsmanStatus(p.id, { context: 'WICKET', dismissedPlayerId: activeDismissedPlayerId });
                            return (
                              <option key={p.id} value={p.id} disabled={status.disabled}>
                                {p.displayName} ({p.playingRole}) — [{status.label}]
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      {/* Quick Squad Pick Cards for Next Batsman */}
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider font-mono">
                          Quick Squad Pick ({liveState?.battingTeamName || 'Batting Team'}):
                        </div>
                        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                          {filterPlayersByTeam(liveState?.battingTeamId, liveState?.battingTeamName).map((p) => {
                            const status = getBatsmanStatus(p.id, { context: 'WICKET', dismissedPlayerId: activeDismissedPlayerId });
                            const isSelected = newBatsmanId === p.id;
                            return (
                              <div
                                key={p.id}
                                onClick={() => {
                                  if (!status.disabled) setNewBatsmanId(p.id);
                                }}
                                className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition ${status.disabled
                                  ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40 opacity-60 cursor-not-allowed'
                                  : isSelected
                                    ? 'bg-blue-500/20 border-blue-500 text-slate-950 dark:text-white shadow-md cursor-pointer'
                                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-blue-500 text-slate-900 dark:text-slate-200 cursor-pointer'
                                  }`}
                              >
                                <div className="flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-[10px] text-slate-800 dark:text-white font-mono">
                                    {p.displayName.charAt(0)}
                                  </div>
                                  <div>
                                    <span className="font-bold text-slate-950 dark:text-white block">{p.displayName}</span>
                                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{p.playingRole} • {p.battingStyle || 'Right Hand'}</span>
                                  </div>
                                </div>

                                <div>
                                  {status.isOut ? (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-rose-700 dark:text-red-400 border border-red-500/30 font-mono">
                                      🔴 OUT
                                    </span>
                                  ) : status.disabled ? (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600/20 text-blue-400 dark:text-blue-400 border border-slate-800 font-mono">
                                      🟢 ON PITCH (Partner)
                                    </span>
                                  ) : (
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${isSelected ? 'bg-blue-500 text-slate-950 font-black' : 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20'
                                      }`}>
                                      {isSelected ? '✓ Selected' : '🏏 Yet to Bat'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Who takes Strike for the next ball? */}
                      <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 font-mono">
                          Who takes Strike for the next ball?
                        </label>
                        <div className="grid grid-cols-2 gap-2.5 font-mono">
                          <button
                            type="button"
                            onClick={() => setNextStrikePosition('Incoming')}
                            className={`py-3 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer border ${nextStrikePosition === 'Incoming'
                              ? 'bg-blue-500 text-slate-950 border-blue-500 shadow-md font-black'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-950 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800'
                              }`}
                          >
                            <span className="text-sm">🏏</span>
                            <span>Incoming Player (On Strike)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setNextStrikePosition('NonStriker')}
                            className={`py-3 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer border ${nextStrikePosition === 'NonStriker'
                              ? 'bg-blue-500 text-slate-950 border-blue-500 shadow-md font-black'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-950 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800'
                              }`}
                          >
                            <span>Non-Striker Partner</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={handleConfirmWicket}
                    disabled={submitting || (!willBeAllOutOnWicket && !newBatsmanId)}
                    className={`w-full py-3 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg transition cursor-pointer font-mono ${willBeAllOutOnWicket
                      ? 'bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white shadow-sm'
                      : 'bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed'
                      }`}
                  >
                    {willBeAllOutOnWicket ? 'Confirm Wicket & Team ALL OUT 🏁' : 'Confirm Wicket & Bring Next Batsman'}
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL 3: CHANGE BOWLER MODAL */}
      {showChangeBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/85 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider font-display">
                  Select Bowler for Next Over
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                  Bowling Team: <strong className="text-slate-900 dark:text-white">{activeBowlingTeamName}</strong>
                </p>
              </div>
              <button type="button" onClick={() => setShowChangeBowlerModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cricket Rules Note Banner */}
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-800 dark:text-blue-300 leading-relaxed font-mono">
              💡 <strong>Cricket Rule:</strong> Players who bowled earlier can bowl their <strong>2nd or 3rd over</strong>. The bowler who bowled the immediate previous over cannot bowl back-to-back overs.
            </div>

            {/* Bowling Team Squad Badge */}
            <div className="flex items-center gap-2">
              <div className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 font-mono bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/40">
                <Shield className="w-3.5 h-3.5" />
                {activeBowlingTeamName} Squad Only
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-mono">
                Choose Bowler ({activeBowlingTeamName})
              </label>
              <select
                value={selectedNewBowlerId || ''}
                onChange={(e) => setSelectedNewBowlerId(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-blue-500"
              >
                <option value="">Select Bowler from Squad</option>
                {filterPlayersByTeam(activeBowlingTeamId, activeBowlingTeamName).map((p) => {
                  const bowlerStats = liveState?.inningsBowlers?.find(b => b.playerId === p.id);
                  const isCurrentBowler = liveState?.currentBowler?.playerId === p.id;
                  const statText = bowlerStats ? `(${bowlerStats.wickets}-${bowlerStats.runsConceded} in ${bowlerStats.overs} ov)` : '';
                  const tag = isCurrentBowler ? ' [Last Over Bowler]' : bowlerStats ? ' [Ready for 2nd/3rd over]' : '';
                  return (
                    <option key={p.id} value={p.id}>
                      {p.displayName} ({p.bowlingStyle || p.playingRole}) {statText}{tag}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Visual Quick-Select Bowler Squad Cards */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider font-mono">
                Quick Bowler Pick ({activeBowlingTeamName}):
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {(() => {
                  const bowlersToShow = filterPlayersByTeam(activeBowlingTeamId, activeBowlingTeamName);

                  if (bowlersToShow.length === 0) {
                    return (
                      <div className="p-4 text-center rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-mono">
                        No bowlers found in {activeBowlingTeamName} squad.
                      </div>
                    );
                  }

                  return bowlersToShow.map((p) => {
                    const bowlerStats = liveState?.inningsBowlers?.find(b => b.playerId === p.id);
                    const isSelected = selectedNewBowlerId === p.id;
                    const isCurrentBowler = liveState?.currentBowler?.playerId === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => setSelectedNewBowlerId(p.id)}
                        className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition cursor-pointer ${isSelected
                          ? 'bg-blue-500/20 border-blue-500 text-slate-950 dark:text-white shadow-md'
                          : isCurrentBowler
                            ? 'bg-slate-900 dark:bg-slate-900 border-blue-500 dark:border-slate-800 text-blue-400 dark:text-blue-300'
                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-blue-500 text-slate-900 dark:text-slate-200'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-[10px] text-slate-800 dark:text-white font-mono">
                            {p.displayName.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-slate-950 dark:text-white block">{p.displayName}</span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{p.bowlingStyle || p.playingRole}</span>
                          </div>
                        </div>

                        <div>
                          {isCurrentBowler ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600/20 text-blue-400 dark:text-blue-400 border border-slate-800 font-mono">
                              ⚡ Bowled Last Over
                            </span>
                          ) : bowlerStats ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30 font-mono">
                              {bowlerStats.wickets}w / {bowlerStats.runsConceded}r ({bowlerStats.overs} ov)
                            </span>
                          ) : (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${isSelected ? 'bg-blue-500 text-slate-950 font-black' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}>
                              {isSelected ? '✓ Selected' : 'Ready'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            <button
              type="button"
              onClick={handleChangeBowler}
              disabled={!selectedNewBowlerId}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-sm transition disabled:opacity-50 cursor-pointer font-mono"
            >
              Set Active Bowler
            </button>
          </div>
        </div>
      )}

      {/* MODAL 4: END INNINGS MODAL */}
      {showEndInningsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/85 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider font-display">
                  Switch Innings & Set Target
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                  2nd Innings Batting: <strong className="text-slate-900 dark:text-white">{liveState?.bowlingTeamName || 'Team 2'}</strong>
                </p>
              </div>
              <button type="button" onClick={() => setShowEndInningsModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 font-mono">
              1st Innings Total: <strong className="text-slate-900 dark:text-white">{liveState?.totalRuns} runs</strong>. Target for 2nd Innings:{' '}
              <strong className="text-blue-600 dark:text-blue-400">{(liveState?.totalRuns ?? 0) + 1} runs</strong>.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-mono">
                  2nd Innings Striker ({liveState?.bowlingTeamName || 'Batting Team'})
                </label>
                <select
                  value={inn2StrikerId || ''}
                  onChange={(e) => setInn2StrikerId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-blue-500"
                >
                  <option value="">Select Striker</option>
                  {filterPlayersByTeam(liveState?.bowlingTeamId, liveState?.bowlingTeamName).map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName} ({p.playingRole})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-mono">
                  2nd Innings Non-Striker ({liveState?.bowlingTeamName || 'Batting Team'})
                </label>
                <select
                  value={inn2NonStrikerId || ''}
                  onChange={(e) => setInn2NonStrikerId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-blue-500"
                >
                  <option value="">Select Non-Striker</option>
                  {filterPlayersByTeam(liveState?.bowlingTeamId, liveState?.bowlingTeamName).map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName} ({p.playingRole})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 font-mono">
                  2nd Innings Opening Bowler ({liveState?.battingTeamName || 'Bowling Team'})
                </label>
                <select
                  value={inn2BowlerId || ''}
                  onChange={(e) => setInn2BowlerId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-blue-500"
                >
                  <option value="">Select Opening Bowler</option>
                  {filterPlayersByTeam(liveState?.battingTeamId, liveState?.battingTeamName).map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName} ({p.bowlingStyle || p.playingRole})</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleEndInnings}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-sm transition cursor-pointer font-mono"
            >
              Start 2nd Innings
            </button>
          </div>
        </div>
      )}

      {/* MODAL 5: COMPLETE MATCH MODAL */}
      {showCompleteMatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/85 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-blue-400 dark:text-blue-400 uppercase tracking-wider font-display">
                Finalize Match & Declare Winner
              </h3>
              <button type="button" onClick={() => setShowCompleteMatchModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-mono">Winner Team</label>
              <select
                value={winnerTeamId || ''}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setWinnerTeamId(val);
                  if (val && selectedMatch) {
                    const chosen = val === selectedMatch.team1Id ? selectedMatch.team1Name : selectedMatch.team2Name;
                    if (!resultSummary || resultSummary.toUpperCase() === 'WIN' || resultSummary === 'Match completed') {
                      setResultSummary(`${chosen} won the match`);
                    }
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-blue-500"
              >
                <option value="">Select Winner Team</option>
                {selectedMatch && (
                  <>
                    <option value={selectedMatch.team1Id}>{selectedMatch.team1Name}</option>
                    <option value={selectedMatch.team2Id}>{selectedMatch.team2Name}</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-mono">Result Summary</label>
              <input
                type="text"
                placeholder="e.g. Royal Strikers won by 18 runs"
                value={resultSummary}
                onChange={(e) => setResultSummary(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-mono">Player of the Match (Playing Teams Only)</label>
              <select
                value={playerOfMatchId || ''}
                onChange={(e) => setPlayerOfMatchId(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs outline-none font-mono focus:border-blue-500"
              >
                <option value="">Select Player of the Match</option>
                {(() => {
                  const t1 = filterPlayersByTeam(selectedMatch?.team1Id, selectedMatch?.team1Name);
                  const t2 = filterPlayersByTeam(selectedMatch?.team2Id, selectedMatch?.team2Name);
                  const combined = [...t1, ...t2.filter(p2 => !t1.some(p1 => p1.id === p2.id))];
                  return combined.map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName} ({p.currentTeamName || p.playingRole})</option>
                  ));
                })()}
              </select>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleCompleteMatch}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider shadow-sm transition cursor-pointer font-mono disabled:opacity-50"
            >
              {submitting ? 'Finalizing Match...' : 'Confirm Match Result & Update Points Table'}
            </button>
          </div>
        </div>
      )}

      {/* MODAL 6: EXTRAS & COMBOS MODAL */}
      {showExtrasModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/85 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5 text-white">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-2xl bg-blue-600/20 border border-slate-800 flex items-center justify-center text-blue-400 dark:text-blue-400 font-black text-sm shadow-xs font-mono">
                  {extrasModalType === 'WIDE' ? 'WD' : extrasModalType === 'NOBALL' ? 'NB' : extrasModalType === 'LEGBYE' ? 'LB' : 'BYE'}
                </span>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                    {extrasModalType === 'WIDE' && 'Wide Ball Delivery (+1 Penalty)'}
                    {extrasModalType === 'NOBALL' && 'No Ball Delivery (+1 Penalty)'}
                    {extrasModalType === 'LEGBYE' && 'Leg Bye Delivery'}
                    {extrasModalType === 'BYE' && 'Bye Delivery'}
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                    {extrasModalType === 'WIDE' && 'Select additional runs scored on wide:'}
                    {extrasModalType === 'NOBALL' && 'Select runs scored on this No Ball:'}
                    {(extrasModalType === 'LEGBYE' || extrasModalType === 'BYE') && 'Select number of runs taken:'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExtrasModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Options for WIDE */}
            {extrasModalType === 'WIDE' && (
              <div className="space-y-3 font-mono">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 1)}
                    className="p-3.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-slate-700 text-left transition flex items-center justify-between group active:scale-95 shadow-xs cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-400 dark:group-hover:text-blue-400">1 Wide (WD)</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Standard wide (+1 extra)</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-600/15 text-blue-300 dark:text-blue-400 text-xs font-black font-mono">+1</span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 2)}
                    className="p-3.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-slate-700 text-left transition flex items-center justify-between group active:scale-95 shadow-xs cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-400 dark:group-hover:text-blue-400">Wide + 1 Run</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">1 wide + 1 bye taken</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-600/15 text-blue-300 dark:text-blue-400 text-xs font-black font-mono">+2</span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 3)}
                    className="p-3.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-slate-700 text-left transition flex items-center justify-between group active:scale-95 shadow-xs cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-400 dark:group-hover:text-blue-400">Wide + 2 Runs</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">1 wide + 2 byes taken</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-600/15 text-blue-300 dark:text-blue-400 text-xs font-black font-mono">+3</span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 4)}
                    className="p-3.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-slate-700 text-left transition flex items-center justify-between group active:scale-95 shadow-xs cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-400 dark:group-hover:text-blue-400">Wide + 3 Runs</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">1 wide + 3 byes taken</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-600/15 text-blue-300 dark:text-blue-400 text-xs font-black font-mono">+4</span>
                  </button>

                  {/* Highlighted Wide + 4 Boundary */}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 5)}
                    className="p-4 rounded-xl bg-gradient-to-r from-amber-500/15 to-blue-600/15 hover:from-amber-500/25 hover:to-blue-600/25 border border-blue-500/60 text-left transition flex items-center justify-between group sm:col-span-2 shadow-md active:scale-95 cursor-pointer"
                  >
                    <div>
                      <div className="text-base font-black text-blue-300 dark:text-blue-300 group-hover:text-blue-400 dark:group-hover:text-blue-300 flex items-center gap-2 font-display">
                        <span>⚡ 1 Wide + 4 Runs (5 Wides)</span>
                        <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[10px] font-black uppercase font-mono">Boundary</span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 font-mono">Wide ball beat keeper and went to boundary for FOUR (5 runs total)</div>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-black text-sm font-mono shadow-xs">5 WD</span>
                  </button>
                </div>
              </div>
            )}

            {/* Options for NOBALL */}
            {extrasModalType === 'NOBALL' && (
              <div className="space-y-3 font-mono">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Runs Scored off Bat (+1 NB penalty):</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-center transition group active:scale-95 shadow-xs cursor-pointer"
                  >
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-400 dark:group-hover:text-blue-400">NB + 0</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Total: 1 run</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(1, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-center transition group active:scale-95 shadow-xs cursor-pointer"
                  >
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-400 dark:group-hover:text-blue-400">NB + 1 Run</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Total: 2 runs</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(2, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-center transition group active:scale-95 shadow-xs cursor-pointer"
                  >
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-400 dark:group-hover:text-blue-400">NB + 2 Runs</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Total: 3 runs</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(3, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-center transition group active:scale-95 shadow-xs cursor-pointer"
                  >
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-400 dark:group-hover:text-blue-400">NB + 3 Runs</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Total: 4 runs</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(4, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-slate-900 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-blue-500/40 text-center transition group shadow-xs active:scale-95 cursor-pointer"
                  >
                    <div className="text-sm font-black text-indigo-700 dark:text-blue-300 group-hover:text-indigo-900 dark:group-hover:text-white">NB + 4 (Four!)</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Total: 5 runs</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(6, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-500/40 text-center transition group shadow-xs active:scale-95 cursor-pointer"
                  >
                    <div className="text-sm font-black text-blue-700 dark:text-blue-300 group-hover:text-blue-900 dark:group-hover:text-white">NB + 6 (Sixer!)</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Total: 7 runs</div>
                  </button>
                </div>
              </div>
            )}

            {/* Options for LEGBYE / BYE */}
            {(extrasModalType === 'LEGBYE' || extrasModalType === 'BYE') && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
                {[1, 2, 3, 4].map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, extrasModalType, false, r)}
                    className={`p-3.5 rounded-xl text-center font-bold text-sm border transition active:scale-95 cursor-pointer shadow-xs ${r === 4
                      ? 'bg-gradient-to-br from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 border-indigo-500 text-white font-black shadow-md'
                      : 'bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white'
                      }`}
                  >
                    <div className="text-base font-black">+{r}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold opacity-90">
                      {r === 4 ? 'Boundary' : `${r} ${extrasModalType === 'LEGBYE' ? 'Leg Bye' : 'Bye'}`}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: CONDUCT / CHANGE MATCH TOSS */}
      {showTossModal && selectedMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white font-display">Conduct Match Toss</h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {selectedMatch.team1Name} vs {selectedMatch.team2Name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTossModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Toss Winner Selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono block">
                Who Won The Toss?
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTossWinnerId(selectedMatch.team1Id)}
                  className={`p-3 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${selectedTossWinnerId === selectedMatch.team1Id
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300 font-black shadow-sm'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                >
                  <span className="truncate">{selectedMatch.team1ShortName || selectedMatch.team1Name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTossWinnerId(selectedMatch.team2Id)}
                  className={`p-3 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${selectedTossWinnerId === selectedMatch.team2Id
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300 font-black shadow-sm'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                >
                  <span className="truncate">{selectedMatch.team2ShortName || selectedMatch.team2Name}</span>
                </button>
              </div>
            </div>

            {/* Decision: Batting or Bowling */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono block">
                Elected To?
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTossDecision('Bat')}
                  className={`p-3 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${selectedTossDecision === 'Bat'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300 font-black shadow-sm'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                >
                  🏏 Batting First
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTossDecision('Bowl')}
                  className={`p-3 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${selectedTossDecision === 'Bowl'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300 font-black shadow-sm'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                >
                  ⚾ Bowling First
                </button>
              </div>
            </div>

            {/* Live Preview Summary */}
            {selectedTossWinnerId && (
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300">
                <span className="text-blue-400 font-bold">Outcome: </span>
                {(() => {
                  const winnerName = selectedTossWinnerId === selectedMatch.team1Id ? selectedMatch.team1Name : selectedMatch.team2Name;
                  const battingName = (selectedTossWinnerId === selectedMatch.team1Id)
                    ? (selectedTossDecision === 'Bat' ? selectedMatch.team1Name : selectedMatch.team2Name)
                    : (selectedTossDecision === 'Bat' ? selectedMatch.team2Name : selectedMatch.team1Name);
                  const bowlingName = battingName === selectedMatch.team1Name ? selectedMatch.team2Name : selectedMatch.team1Name;
                  return `${winnerName} won toss & elected to ${selectedTossDecision.toLowerCase()} first (${battingName} bats, ${bowlingName} bowls).`;
                })()}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowTossModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingToss || !selectedTossWinnerId}
                onClick={handleSaveToss}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-black text-xs transition active:scale-95 disabled:opacity-50 cursor-pointer shadow-md"
              >
                {savingToss ? 'Saving Toss...' : 'Confirm Toss'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: FULL MATCH AWARDS & PERFORMANCE REPORT MODAL */}
      <MatchReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        report={matchReport}
        loading={loadingReport}
      />

      {/* MODAL 8: START NEW MATCH & QUICK WIZARD MODAL */}
      <StartMatchModal
        isOpen={showStartMatchModal}
        onClose={() => setShowStartMatchModal(false)}
        onMatchStarted={async (newId) => {
          setShowStartMatchModal(false);
          await fetchMatches();
          setSelectedMatchId(newId);
          await fetchLiveState(newId);
          setSuccessMessage('Match initialized! You can now start live ball-by-ball scoring.');
        }}
      />
    </div>
  );
}
