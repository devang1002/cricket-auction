import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppButton,
  AppIcon,
  AppLoader,
  AppInput,
} from '../../components';
import { matchService } from '../../services/api/matchService';
import { heroesService } from '../../services/api/heroesService';
import { useTheme } from '../../store/ThemeContext';
import { colors } from '../../theme/colors';
import { useAuth } from '../../store/AuthContext';
import { useDialog } from '../../store/DialogContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { LiveMatchState, MatchFixture, BattingPerformance, BowlingPerformance } from '../../types';

export interface ScorerPlayer {
  id: number;
  fullName: string;
  displayName: string;
  playingRole: string;
  isActive: boolean;
  avatarUrl?: string;
  jerseyNumber?: number;
  teamId?: number;
  teamName?: string;
}

export const LiveScorerScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const { confirm, showSuccess, showError, showInfo } = useDialog();

  const routeMatchId = route.params?.matchId;
  const routeTournamentId = route.params?.tournamentId;

  // Active match selection
  const [matches, setMatches] = useState<MatchFixture[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(routeMatchId ? Number(routeMatchId) : null);
  const [currentMatch, setCurrentMatch] = useState<MatchFixture | null>(null);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);

  // Squads and players
  const [allPlayers, setAllPlayers] = useState<ScorerPlayer[]>([]);
  const [team1Squad, setTeam1Squad] = useState<ScorerPlayer[]>([]);
  const [team2Squad, setTeam2Squad] = useState<ScorerPlayer[]>([]);
  const [playerSearchQuery, setPlayerSearchQuery] = useState('');
  const [playerFilterTab, setPlayerFilterTab] = useState<'Team' | 'All'>('Team');

  // State loading
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Modals
  const [showStartModal, setShowStartModal] = useState(false);
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [showBatsmanModal, setShowBatsmanModal] = useState(false);
  const [batsmanPosition, setBatsmanPosition] = useState<'Striker' | 'NonStriker'>('Striker');
  const [showEndInningsModal, setShowEndInningsModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);

  // Start match modal state
  const [startBattingTeamId, setStartBattingTeamId] = useState<number | null>(null);
  const [startStrikerId, setStartStrikerId] = useState<number | null>(null);
  const [startNonStrikerId, setStartNonStrikerId] = useState<number | null>(null);
  const [startBowlerId, setStartBowlerId] = useState<number | null>(null);
  const [startTossWinnerId, setStartTossWinnerId] = useState<number | null>(null);
  const [startTossDecision, setStartTossDecision] = useState<'Batting' | 'Bowling'>('Batting');

  // Wicket modal state
  const [wicketType, setWicketType] = useState<string>('Caught');
  const [wicketFielderId, setWicketFielderId] = useState<number | null>(null);
  const [incomingBatsmanId, setIncomingBatsmanId] = useState<number | null>(null);
  const [nextStrikePosition, setNextStrikePosition] = useState<'Incoming' | 'NonStriker'>('Incoming');
  const [dismissedBatterEnd, setDismissedBatterEnd] = useState<'Striker' | 'NonStriker'>('Striker');

  // End innings state
  const [inn2StrikerId, setInn2StrikerId] = useState<number | null>(null);
  const [inn2NonStrikerId, setInn2NonStrikerId] = useState<number | null>(null);
  const [inn2BowlerId, setInn2BowlerId] = useState<number | null>(null);

  // Complete match state
  const [winnerTeamId, setWinnerTeamId] = useState<number | null>(null);
  const [resultSummary, setResultSummary] = useState<string>('');

  const pollIntervalRef = useRef<any>(null);

  // Haptic feedback helper (safe no-op to prevent Android SecurityException on devices lacking VIBRATE permission)
  const triggerHaptic = () => {
    // Intentionally no-op to prevent native SecurityException on Android
  };

  // 1. Fetch available matches
  const loadMatches = useCallback(async () => {
    try {
      setLoading(true);
      const res = await matchService.getMatches({
        tournamentId: routeTournamentId,
        pageSize: 50,
      });

      if (res.success && res.data && res.data.length > 0) {
        const items = res.data;
        setMatches(items);

        // Synchronize selectedMatchId with route param or live / first match
        const qMatchId = routeMatchId ? Number(routeMatchId) : null;
        if (qMatchId && items.some((m) => m.id === qMatchId)) {
          setSelectedMatchId(qMatchId);
        } else {
          setSelectedMatchId((prev) => {
            if (prev && items.some((m) => m.id === prev)) return prev;
            const live = items.find((m) => m.status === 'Live');
            const scheduled = items.find((m) => m.status === 'Upcoming' || m.status === 'Scheduled');
            return live ? live.id : scheduled ? scheduled.id : items[0].id;
          });
        }
      } else {
        setMatches([]);
      }
    } catch (err) {
      console.warn('Error loading matches in scorer:', err);
    } finally {
      setLoading(false);
    }
  }, [routeTournamentId, routeMatchId]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  // 2. Fetch live match state
  const fetchLiveState = useCallback(async (matchId: number) => {
    try {
      const res = await matchService.getLiveState(matchId);
      if (res.success && res.data) {
        setLiveState(res.data);
      }
    } catch (err) {
      console.warn('Error fetching live state:', err);
    }
  }, []);

  // 3. Load squads for team1 and team2, plus full player directory (Exact Web Parity)
  const loadTeamSquads = useCallback(async (team1Id?: number, team2Id?: number, matchT1Name?: string, matchT2Name?: string) => {
    try {
      const [t1Res, t2Res, p1Res, p2Res, playersRes] = await Promise.all([
        team1Id ? heroesService.getTeamById(team1Id).catch(() => ({ success: false, data: null })) : Promise.resolve({ success: false, data: null }),
        team2Id ? heroesService.getTeamById(team2Id).catch(() => ({ success: false, data: null })) : Promise.resolve({ success: false, data: null }),
        team1Id ? heroesService.getPlayers({ teamId: team1Id, pageSize: 50, isActive: true }).catch(() => ({ success: false, data: [] })) : Promise.resolve({ success: false, data: [] }),
        team2Id ? heroesService.getPlayers({ teamId: team2Id, pageSize: 50, isActive: true }).catch(() => ({ success: false, data: [] })) : Promise.resolve({ success: false, data: [] }),
        heroesService.getPlayers({ pageSize: 150, isActive: true }).catch(() => ({ success: false, data: [] })),
      ]);

      const t1Data = t1Res?.data;
      const t2Data = t2Res?.data;

      const t1SquadList = t1Data?.squad || (Array.isArray(t1Data) ? t1Data : []);
      const t2SquadList = t2Data?.squad || (Array.isArray(t2Data) ? t2Data : []);

      const mapPlayer = (s: any, teamId?: number, teamName?: string): ScorerPlayer => ({
        id: s.id || s.playerId,
        fullName: s.fullName || s.displayName || s.playerName || `Player #${s.id}`,
        displayName: s.displayName || s.fullName || s.playerName || `Player #${s.id}`,
        playingRole: s.playingRole || s.role || 'Player',
        isActive: s.isActive !== false,
        avatarUrl: s.profileImage || s.avatarUrl,
        jerseyNumber: s.jerseyNumber,
        teamId: teamId || s.currentTeamId || (s.teamIds && s.teamIds[0]),
        teamName: teamName || s.currentTeamName || (s.teamNames && s.teamNames[0]),
      });

      const p1Items = (Array.isArray(p1Res?.data) ? p1Res.data : (p1Res?.data as any)?.items || []).map((p: any) => mapPlayer(p, team1Id, matchT1Name));
      const p2Items = (Array.isArray(p2Res?.data) ? p2Res.data : (p2Res?.data as any)?.items || []).map((p: any) => mapPlayer(p, team2Id, matchT2Name));

      const t1Mapped = t1SquadList.map((s: any) => mapPlayer(s, team1Id, matchT1Name));
      const t2Mapped = t2SquadList.map((s: any) => mapPlayer(s, team2Id, matchT2Name));

      // Merge team 1 candidates
      const combinedT1: ScorerPlayer[] = [];
      const addT1 = (item: ScorerPlayer) => {
        if (!combinedT1.some((e) => e.id === item.id)) combinedT1.push(item);
      };
      t1Mapped.forEach(addT1);
      p1Items.forEach(addT1);

      // Merge team 2 candidates
      const combinedT2: ScorerPlayer[] = [];
      const addT2 = (item: ScorerPlayer) => {
        if (!combinedT2.some((e) => e.id === item.id)) combinedT2.push(item);
      };
      t2Mapped.forEach(addT2);
      p2Items.forEach(addT2);

      // Playing 11 prioritization matching web
      const t1Playing11Ids: number[] = Array.isArray(t1Data?.playing11Ids) ? t1Data.playing11Ids : [];
      const t2Playing11Ids: number[] = Array.isArray(t2Data?.playing11Ids) ? t2Data.playing11Ids : [];

      const finalT1 = t1Playing11Ids.length > 0
        ? combinedT1.filter((p) => t1Playing11Ids.includes(p.id))
        : combinedT1;
      const finalT2 = t2Playing11Ids.length > 0
        ? combinedT2.filter((p) => t2Playing11Ids.includes(p.id))
        : combinedT2;

      let allMapped: ScorerPlayer[] = [];
      if (playersRes.success && playersRes.data) {
        const rawList = Array.isArray(playersRes.data) ? playersRes.data : (playersRes.data as any).items || [];
        allMapped = rawList.map((p: any) => mapPlayer(p));
      }

      // Add match squads to allPlayers directory
      const directoryMap = new Map<number, ScorerPlayer>();
      allMapped.forEach((p) => directoryMap.set(p.id, p));
      combinedT1.forEach((p) => directoryMap.set(p.id, p));
      combinedT2.forEach((p) => directoryMap.set(p.id, p));

      setAllPlayers(Array.from(directoryMap.values()));
      setTeam1Squad(finalT1.length > 0 ? finalT1 : combinedT1);
      setTeam2Squad(finalT2.length > 0 ? finalT2 : combinedT2);
    } catch (err) {
      console.warn('Error loading squads:', err);
    }
  }, []);

  const isTeam2Batting = useMemo(() => {
    if (!currentMatch) return false;
    const t2Name = currentMatch.team2Name;
    return (
      (liveState?.battingTeamId && currentMatch.team2Id && liveState.battingTeamId === currentMatch.team2Id) ||
      (liveState?.battingTeamName && t2Name && liveState.battingTeamName.toLowerCase().includes(t2Name.toLowerCase()))
    );
  }, [currentMatch?.team2Id, currentMatch?.team2Name, liveState?.battingTeamId, liveState?.battingTeamName]);

  const battingTeamPlayers = useMemo<ScorerPlayer[]>(() => {
    return isTeam2Batting ? team2Squad : team1Squad;
  }, [isTeam2Batting, team1Squad, team2Squad]);

  const bowlingTeamPlayers = useMemo<ScorerPlayer[]>(() => {
    return isTeam2Batting ? team1Squad : team2Squad;
  }, [isTeam2Batting, team1Squad, team2Squad]);

  const getBatsmanStatus = useCallback((playerId: number, isWicketSelection = false) => {
    if (!liveState) return { status: 'AVAILABLE', label: 'Yet to Bat', isOut: false, disabled: false };

    // 1. Check if player was already dismissed in this innings
    const dismissed = liveState.inningsBatsmen?.find((b) => b.playerId === playerId && !b.isNotOut);
    if (dismissed) {
      return {
        status: 'OUT',
        label: `OUT (${dismissed.dismissal || 'Wkt'}, ${dismissed.runs}r)`,
        isOut: true,
        disabled: true,
      };
    }

    // 2. In Wicket context: the other active batsman surviving on pitch cannot be chosen as incoming batsman
    if (isWicketSelection || showWicketModal) {
      const dismissedEndId = dismissedBatterEnd === 'NonStriker'
        ? liveState.nonStriker?.playerId
        : liveState.striker?.playerId;
      const survivingPartnerId = liveState.striker?.playerId === dismissedEndId
        ? liveState.nonStriker?.playerId
        : liveState.striker?.playerId;
      if (survivingPartnerId && playerId === survivingPartnerId) {
        return {
          status: 'ON_PITCH',
          label: 'ON PITCH (Partner)',
          isOut: false,
          disabled: true,
        };
      }
      if (dismissedEndId && playerId === dismissedEndId) {
        return {
          status: 'OUT',
          label: 'OUT (Just Dismissed)',
          isOut: true,
          disabled: true,
        };
      }
    }

    // 3. In Change Batsman context: the partner at the other end cannot be selected to replace current position
    if (showBatsmanModal) {
      if (batsmanPosition === 'Striker' && liveState.nonStriker?.playerId === playerId) {
        return {
          status: 'NON_STRIKER',
          label: 'ON PITCH (Non-Striker)',
          isOut: false,
          disabled: true,
        };
      }
      if (batsmanPosition === 'NonStriker' && liveState.striker?.playerId === playerId) {
        return {
          status: 'STRIKER',
          label: 'ON PITCH (Striker)',
          isOut: false,
          disabled: true,
        };
      }
      // Selecting the batsman currently at this spot is allowed (re-selection)
      if (batsmanPosition === 'Striker' && liveState.striker?.playerId === playerId) {
        return {
          status: 'STRIKER',
          label: 'Current Striker',
          isOut: false,
          disabled: false,
        };
      }
      if (batsmanPosition === 'NonStriker' && liveState.nonStriker?.playerId === playerId) {
        return {
          status: 'NON_STRIKER',
          label: 'Current Non-Striker',
          isOut: false,
          disabled: false,
        };
      }
    }

    if (liveState.striker?.playerId === playerId) {
      return {
        status: 'STRIKER',
        label: 'ON PITCH (Striker)',
        isOut: false,
        disabled: isWicketSelection || showWicketModal || batsmanPosition !== 'Striker',
      };
    }

    if (liveState.nonStriker?.playerId === playerId) {
      return {
        status: 'NON_STRIKER',
        label: 'ON PITCH (Non-Striker)',
        isOut: false,
        disabled: isWicketSelection || showWicketModal || batsmanPosition !== 'NonStriker',
      };
    }

    return {
      status: 'AVAILABLE',
      label: 'Yet to Bat',
      isOut: false,
      disabled: false,
    };
  }, [liveState, batsmanPosition, showWicketModal, showBatsmanModal, dismissedBatterEnd]);

  const getFilteredModalPlayers = (teamPlayers: ScorerPlayer[], filterTab: 'Team' | 'All', query: string) => {
    const baseList = (filterTab === 'Team' && teamPlayers.length > 0) ? teamPlayers : (allPlayers.length > 0 ? allPlayers : teamPlayers);
    if (!query.trim()) return baseList;
    const q = query.trim().toLowerCase();
    return baseList.filter((p) =>
      (p.displayName && p.displayName.toLowerCase().includes(q)) ||
      (p.fullName && p.fullName.toLowerCase().includes(q)) ||
      (p.playingRole && p.playingRole.toLowerCase().includes(q)) ||
      (p.teamName && p.teamName.toLowerCase().includes(q))
    );
  };

  const filterTeamPlayers = useCallback((teamId?: number | null, teamName?: string) => {
    if (!teamId && !teamName) return allPlayers;
    const targetName = (teamName || '').trim().toLowerCase();
    const matched = allPlayers.filter((p) => {
      if (teamId && p.teamId === teamId) return true;
      const pTeam = (p.teamName || '').trim().toLowerCase();
      if (targetName && pTeam && (pTeam === targetName || pTeam.includes(targetName) || targetName.includes(pTeam))) return true;
      return false;
    });
    return matched.length > 0 ? matched : allPlayers;
  }, [allPlayers]);

  // Synchronize current match and load squads ONCE per match
  const lastSquadMatchIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!selectedMatchId || matches.length === 0) return;
    const matchObj = matches.find((m) => m.id === selectedMatchId) || matches[0];
    setCurrentMatch(matchObj);

    if (lastSquadMatchIdRef.current !== matchObj.id) {
      lastSquadMatchIdRef.current = matchObj.id;
      loadTeamSquads(matchObj.team1Id, matchObj.team2Id, matchObj.team1Name, matchObj.team2Name);
    }
  }, [selectedMatchId, matches, loadTeamSquads]);

  // Polling for live score state ONLY
  useEffect(() => {
    if (!selectedMatchId) return;

    fetchLiveState(selectedMatchId);

    const timer = setInterval(() => {
      fetchLiveState(selectedMatchId);
    }, 4000);

    return () => {
      clearInterval(timer);
    };
  }, [selectedMatchId, fetchLiveState]);

  // Synchronize route.params changes
  useEffect(() => {
    if (routeMatchId) {
      setSelectedMatchId(Number(routeMatchId));
    }
  }, [routeMatchId]);

  // Current user ID and creator authorization (Exact Web Parity)
  const currentUserId = user?.id;
  const matchCreatorId = liveState?.createdByUserId ?? currentMatch?.createdByUserId;
  const matchCreatorName = liveState?.createdByUserName || currentMatch?.createdByUserName || 'Match Creator';

  // Authorization: Only the user who created this match (or an Admin/SuperAdmin, or unassigned matches) can score or manage
  const canManageMatch = Boolean(
    isAdmin ||
    isSuperAdmin ||
    !matchCreatorId ||
    (matchCreatorId && currentUserId && (matchCreatorId == currentUserId || Number(matchCreatorId) === Number(currentUserId)))
  );

  // Security redirect for non-creators/players: only redirect if definitely loaded, match exists, match has a known creator, and user is unauthorized
  useEffect(() => {
    if (loading || !currentMatch) return;
    if (matchCreatorId && !canManageMatch) {
      showInfo('Viewing Live Scoreboard', `Only ${matchCreatorName} or an Admin can input scores for this match.`);
      navigation.replace('MatchDetail', { matchId: currentMatch.id, initialTab: 'Live' });
    }
  }, [loading, currentMatch, canManageMatch, matchCreatorId, matchCreatorName, navigation, showInfo]);

  // Scoring ball event
  const handleScoreBall = async (
    runs: number,
    extraType?: string,
    isWicket = false,
    extras = 0
  ) => {
    if (!selectedMatchId || !liveState) return;

    if (!canManageMatch) {
      showError('Permission Denied', `Only ${matchCreatorName} or an Admin can score this match.`);
      return;
    }

    // Check if match requires start setup
    if (!liveState.striker || !liveState.currentBowler) {
      const isMatchInProgress = (liveState.wickets || 0) > 0 || liveState.totalRuns > 0 || liveState.overs > 0 || (liveState.recentOverBalls && liveState.recentOverBalls.length > 0);
      if (isMatchInProgress) {
        if (!liveState.striker) {
          setBatsmanPosition('Striker');
          setShowBatsmanModal(true);
          setStatusMessage('Please select new Striker to take crease');
          return;
        }
        if (!liveState.nonStriker) {
          setBatsmanPosition('NonStriker');
          setShowBatsmanModal(true);
          setStatusMessage('Please select Non-Striker');
          return;
        }
        if (!liveState.currentBowler) {
          setShowBowlerModal(true);
          setStatusMessage('Please select current Bowler');
          return;
        }
      }

      if (currentMatch) {
        setStartBattingTeamId(currentMatch.team1Id);
        setStartTossWinnerId(currentMatch.team1Id);
      }
      setShowStartModal(true);
      return;
    }

    if (isWicket) {
      setWicketType('Caught');
      setWicketFielderId(null);
      setIncomingBatsmanId(null);
      setNextStrikePosition('Incoming');
      setDismissedBatterEnd('Striker');
      setPlayerSearchQuery('');
      setShowWicketModal(true);
      return;
    }

    triggerHaptic();
    setSubmitting(true);

    const payload = {
      matchId: selectedMatchId,
      inningsNumber: liveState.currentInningsNumber || 1,
      runsScored: runs,
      extras: extras,
      extraType: extraType,
      isWicket: false,
      batsmanId: liveState.striker?.playerId || 1,
      bowlerId: liveState.currentBowler?.playerId || 2,
    };

    const prevOvers = liveState.overs;

    try {
      const res = await matchService.updateLiveBall(payload);
      if (res.success && res.data) {
        const nextState = res.data;
        setLiveState(nextState);

        const isOverEnded = Math.floor(nextState.overs) > Math.floor(prevOvers) && (nextState.overs % 1 === 0);
        if (isOverEnded && !nextState.isCompleted) {
          setStatusMessage(`🔔 Over ${Math.floor(nextState.overs)} completed! Select bowler for next over.`);
          setShowBowlerModal(true);
        } else {
          setStatusMessage(`Scored: ${runs} runs${extraType ? ` (${extraType})` : ''}`);
        }
      } else {
        // Optimistic local update so scorer never lags
        const isOdd = runs % 2 !== 0;
        const newTotalRuns = liveState.totalRuns + runs + extras;
        const newStriker = liveState.striker
          ? {
              ...liveState.striker,
              runs: liveState.striker.runs + runs,
              balls: liveState.striker.balls + (extraType === 'WIDE' ? 0 : 1),
              fours: liveState.striker.fours + (runs === 4 ? 1 : 0),
              sixes: liveState.striker.sixes + (runs === 6 ? 1 : 0),
            }
          : undefined;

        const updatedState: LiveMatchState = {
          ...liveState,
          totalRuns: newTotalRuns,
          striker: isOdd ? liveState.nonStriker : newStriker,
          nonStriker: isOdd ? newStriker : liveState.nonStriker,
        };
        setLiveState(updatedState);
      }
    } catch (err: any) {
      setStatusMessage('Offline recorded');
    } finally {
      setSubmitting(false);
      setTimeout(() => setStatusMessage(null), 2500);
    }
  };

  // Confirm Wicket
  const handleConfirmWicket = async () => {
    if (!selectedMatchId || !liveState) return;

    triggerHaptic();
    setSubmitting(true);
    setShowWicketModal(false);

    const isStrikerOut = dismissedBatterEnd === 'Striker';
    const dismissedId = isStrikerOut ? (liveState.striker?.playerId || 1) : (liveState.nonStriker?.playerId || 2);
    const partnerId = isStrikerOut ? liveState.nonStriker?.playerId : liveState.striker?.playerId;

    // A standard over has 6 balls (0.1 through 0.6 / 1.0)
    // If balls bowled so far in this over is 5 (e.g. 0.5, 1.5, 2.5), this delivery finishes the over
    const currentOverBalls = Math.round((liveState.overs % 1) * 10);
    const isOverEndingThisBall = currentOverBalls === 5;
    const isRunningOver = !isOverEndingThisBall;

    const payload = {
      matchId: selectedMatchId,
      inningsNumber: liveState.currentInningsNumber || 1,
      runsScored: 0,
      extras: 0,
      isWicket: true,
      dismissalType: wicketType,
      batsmanId: liveState.striker?.playerId || 1,
      dismissedBatsmanId: dismissedId,
      bowlerId: liveState.currentBowler?.playerId || 2,
      fielderId: wicketFielderId || undefined,
      newBatsmanId: incomingBatsmanId || undefined,
    };

    const prevOvers = liveState.overs;

    try {
      const res = await matchService.updateLiveBall(payload);
      if (res.success && res.data) {
        let nextState = res.data;

        // Auto-align strike if incoming batter was selected
        if (incomingBatsmanId) {
          let expectedStrikerId: number | undefined;
          if (isStrikerOut) {
            if (isRunningOver) {
              // MCC Law 18.11: in running over, incoming batsman takes strike unless user explicitly chose NonStriker partner
              expectedStrikerId = (nextStrikePosition === 'NonStriker') ? partnerId : incomingBatsmanId;
            } else {
              // Over ended: not-out partner takes strike for next over
              expectedStrikerId = partnerId;
            }
          } else {
            // Non-striker dismissed: striker remains on strike during running over
            if (isRunningOver) {
              expectedStrikerId = liveState.striker?.playerId;
            } else {
              expectedStrikerId = incomingBatsmanId;
            }
          }

          // If both batsmen are on pitch, ensure the expected batsman is on strike
          if (
            expectedStrikerId &&
            nextState.striker &&
            nextState.nonStriker &&
            nextState.striker.playerId !== expectedStrikerId &&
            nextState.nonStriker.playerId === expectedStrikerId
          ) {
            try {
              const swapRes = await matchService.swapStrike(selectedMatchId);
              if (swapRes.success && swapRes.data) {
                nextState = swapRes.data;
              }
            } catch (e) {
              console.warn("Strike swap auto-alignment error:", e);
            }
          }
        }

        setLiveState(nextState);
        setNextStrikePosition('Incoming');
        setIncomingBatsmanId(null);
        setWicketFielderId(null);
        setDismissedBatterEnd('Striker');
        setPlayerSearchQuery('');

        const isOverEnded = Math.floor(nextState.overs) > Math.floor(prevOvers) && (nextState.overs % 1 === 0);
        if (isOverEnded && !nextState.isCompleted) {
          setStatusMessage(`🔔 Wicket! Over ${Math.floor(nextState.overs)} completed. Select bowler for next over.`);
          setShowBowlerModal(true);
        } else if (!incomingBatsmanId && !nextState.striker) {
          // If no incoming batter was selected in modal and striker position is empty:
          setBatsmanPosition('Striker');
          setShowBatsmanModal(true);
          setStatusMessage(`WICKET! (${wicketType}) - Select incoming batsman for Strike`);
        } else {
          setStatusMessage(`WICKET! (${wicketType})`);
        }
      } else {
        const nextBatter = allPlayers.find((p) => p.id === incomingBatsmanId) || battingTeamPlayers.find((p) => p.id === incomingBatsmanId);
        const newBatterPerf: BattingPerformance | undefined = nextBatter
          ? {
              id: nextBatter.id,
              inningsId: liveState.currentInningsNumber || 1,
              playerId: nextBatter.id,
              playerName: nextBatter.fullName || nextBatter.displayName,
              battingPosition: (liveState.inningsBatsmen?.length || 0) + 1,
              runs: 0,
              balls: 0,
              fours: 0,
              sixes: 0,
              strikeRate: 0,
              dismissal: 'not out',
              isNotOut: true,
            }
          : undefined;

        if (isStrikerOut) {
          if (isRunningOver) {
            if (nextStrikePosition === 'Incoming') {
              setLiveState({
                ...liveState,
                wickets: liveState.wickets + 1,
                striker: newBatterPerf,
                nonStriker: liveState.nonStriker,
              });
            } else {
              setLiveState({
                ...liveState,
                wickets: liveState.wickets + 1,
                striker: liveState.nonStriker,
                nonStriker: newBatterPerf,
              });
            }
          } else {
            // Over end: partner takes strike for next over
            setLiveState({
              ...liveState,
              wickets: liveState.wickets + 1,
              striker: liveState.nonStriker,
              nonStriker: newBatterPerf,
            });
          }
        } else {
          // Non-striker out
          if (isRunningOver) {
            setLiveState({
              ...liveState,
              wickets: liveState.wickets + 1,
              striker: liveState.striker,
              nonStriker: newBatterPerf,
            });
          } else {
            setLiveState({
              ...liveState,
              wickets: liveState.wickets + 1,
              striker: newBatterPerf,
              nonStriker: liveState.striker,
            });
          }
        }

        setNextStrikePosition('Incoming');
        setIncomingBatsmanId(null);
        setWicketFielderId(null);
        setDismissedBatterEnd('Striker');
        setPlayerSearchQuery('');
        setStatusMessage(`WICKET! (${wicketType})`);
      }
    } catch {
      setStatusMessage('Wicket recorded offline');
    } finally {
      setSubmitting(false);
      setTimeout(() => setStatusMessage(null), 2500);
    }
  };

  // Swap Strike
  const handleSwapStrike = async () => {
    if (!selectedMatchId || !liveState) return;
    triggerHaptic();

    // Optimistic swap
    const temp = liveState.striker;
    setLiveState({
      ...liveState,
      striker: liveState.nonStriker,
      nonStriker: temp,
    });

    try {
      await matchService.swapStrike(selectedMatchId);
      setStatusMessage('Strike Swapped');
    } catch {}
    setTimeout(() => setStatusMessage(null), 2000);
  };

  // Undo Last Ball
  const handleUndoBall = () => {
    if (!selectedMatchId) return;
    triggerHaptic();

    confirm({
      title: 'Undo Last Ball',
      message: 'Revert the last scored ball and recalculate match score?',
      confirmText: 'Undo Ball',
      cancelText: 'Cancel',
      type: 'warning',
      icon: 'refresh-cw',
      onConfirm: async () => {
        setSubmitting(true);
        try {
          const res = await matchService.undoLastBall(selectedMatchId);
          if (res.success && res.data) {
            setLiveState(res.data);
            showSuccess('Last ball reverted successfully', 'Undo Ball');
            setStatusMessage('Last ball undone');
          } else {
            showInfo(res.message || 'Undo completed', 'Notice');
            setStatusMessage('Undo completed');
          }
        } catch {
          showError('Failed to undo ball on server', 'Error');
          setStatusMessage('Undo failed');
        } finally {
          setSubmitting(false);
          setTimeout(() => setStatusMessage(null), 2000);
        }
      },
    });
  };

  // Start Match Setup
  const handleStartMatchSubmit = async () => {
    if (!selectedMatchId) return;
    triggerHaptic();
    setSubmitting(true);

    const payload = {
      matchId: selectedMatchId,
      team1Id: currentMatch?.team1Id,
      team2Id: currentMatch?.team2Id,
      tournamentId: currentMatch?.tournamentId,
      tossWinnerTeamId: startTossWinnerId || currentMatch?.team1Id,
      tossDecision: startTossDecision,
      strikerPlayerId: startStrikerId || battingTeamPlayers[0]?.id || 1,
      nonStrikerPlayerId: startNonStrikerId || battingTeamPlayers[1]?.id || 2,
      openingBowlerPlayerId: startBowlerId || bowlingTeamPlayers[0]?.id || 3,
    };

    try {
      const res = await matchService.startMatch(payload);
      setShowStartModal(false);
      if (res.success) {
        fetchLiveState(selectedMatchId);
        setStatusMessage('Match Started! Live scoring activated.');
      } else {
        // Local setup
        const s = battingTeamPlayers.find((p) => p.id === payload.strikerPlayerId) || battingTeamPlayers[0];
        const ns = battingTeamPlayers.find((p) => p.id === payload.nonStrikerPlayerId) || battingTeamPlayers[1];
        const b = bowlingTeamPlayers.find((p) => p.id === payload.openingBowlerPlayerId) || bowlingTeamPlayers[0];

        const initialStriker: BattingPerformance = {
          id: s?.id || 1,
          inningsId: 1,
          playerId: s?.id || 1,
          playerName: s?.fullName || 'Striker',
          battingPosition: 1,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          dismissal: 'not out',
          isNotOut: true,
        };

        const initialNonStriker: BattingPerformance = {
          id: ns?.id || 2,
          inningsId: 1,
          playerId: ns?.id || 2,
          playerName: ns?.fullName || 'Non-Striker',
          battingPosition: 2,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          dismissal: 'not out',
          isNotOut: true,
        };

        const initialBowler: BowlingPerformance = {
          id: b?.id || 3,
          inningsId: 1,
          playerId: b?.id || 3,
          playerName: b?.fullName || 'Bowler',
          overs: 0,
          maidens: 0,
          runsConceded: 0,
          wickets: 0,
          wides: 0,
          noBalls: 0,
          economyRate: 0,
        };

        setLiveState({
          matchId: selectedMatchId,
          currentInningsNumber: 1,
          battingTeamName: currentMatch?.team1Name || 'Batting Team',
          bowlingTeamName: currentMatch?.team2Name || 'Bowling Team',
          totalRuns: 0,
          wickets: 0,
          overs: 0,
          currentRunRate: 0,
          striker: initialStriker,
          nonStriker: initialNonStriker,
          currentBowler: initialBowler,
          recentOverBalls: [],
          statusSummary: 'Innings 1 in Progress',
        });
        setStatusMessage('Match Activated Locally');
      }
    } catch {
      setShowStartModal(false);
      setStatusMessage('Match Started Offline');
    } finally {
      setSubmitting(false);
      setTimeout(() => setStatusMessage(null), 2500);
    }
  };

  // Change Bowler
  const handleChangeBowler = async (bowlerId: number) => {
    if (!selectedMatchId || !liveState) return;
    triggerHaptic();
    setShowBowlerModal(false);
    setSubmitting(true);

    try {
      const res = await matchService.changeBowler({
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber || 1,
        bowlerId,
      });

      if (res.success && res.data) {
        setLiveState(res.data);
      } else {
        const b = bowlingTeamPlayers.find((p) => p.id === bowlerId);
        if (b) {
          setLiveState({
            ...liveState,
            currentBowler: {
              id: b.id,
              inningsId: liveState.currentInningsNumber || 1,
              playerId: b.id,
              playerName: b.fullName || b.displayName,
              overs: 0,
              maidens: 0,
              runsConceded: 0,
              wickets: 0,
              wides: 0,
              noBalls: 0,
              economyRate: 0,
            },
          });
        }
      }
      setStatusMessage('Bowler Changed');
    } catch {
      setStatusMessage('Bowler Updated Offline');
    } finally {
      setSubmitting(false);
      setTimeout(() => setStatusMessage(null), 2000);
    }
  };

  // Change Batsman
  const handleChangeBatsman = async (playerId: number) => {
    if (!selectedMatchId || !liveState) return;
    triggerHaptic();
    setShowBatsmanModal(false);
    setSubmitting(true);

    try {
      const res = await matchService.changeBatsman({
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber || 1,
        incomingPlayerId: playerId,
        replacingPosition: batsmanPosition,
      });

      if (res.success && res.data) {
        let updated = res.data;
        // Verify that the requested position received the selected player:
        if (batsmanPosition === 'Striker' && updated.striker?.playerId !== playerId && updated.nonStriker?.playerId === playerId) {
          // Backend placed them at Non-Striker due to position sorting! Swap strike so they are at Striker!
          try {
            const swapRes = await matchService.swapStrike(selectedMatchId);
            if (swapRes.success && swapRes.data) {
              updated = swapRes.data;
            }
          } catch (e) {
            console.warn("Strike correction error:", e);
          }
        } else if (batsmanPosition === 'NonStriker' && updated.nonStriker?.playerId !== playerId && updated.striker?.playerId === playerId) {
          // Backend placed them at Striker! Swap strike so they are at Non-Striker!
          try {
            const swapRes = await matchService.swapStrike(selectedMatchId);
            if (swapRes.success && swapRes.data) {
              updated = swapRes.data;
            }
          } catch (e) {
            console.warn("Strike correction error:", e);
          }
        }
        setLiveState(updated);
        setStatusMessage(`${batsmanPosition} Assigned`);
      } else {
        const p = battingTeamPlayers.find((pl) => pl.id === playerId) || allPlayers.find((pl) => pl.id === playerId);
        if (p) {
          const newPerf: BattingPerformance = {
            id: p.id,
            inningsId: liveState.currentInningsNumber || 1,
            playerId: p.id,
            playerName: p.fullName || p.displayName,
            battingPosition: (liveState.inningsBatsmen?.length || 0) + 1,
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
            strikeRate: 0,
            dismissal: 'not out',
            isNotOut: true,
          };
          if (batsmanPosition === 'Striker') {
            setLiveState({ ...liveState, striker: newPerf });
          } else {
            setLiveState({ ...liveState, nonStriker: newPerf });
          }
        }
        setStatusMessage(`${batsmanPosition} Changed locally`);
      }
    } catch {
      setStatusMessage('Batsman Updated Offline');
    } finally {
      setSubmitting(false);
      setTimeout(() => setStatusMessage(null), 2000);
    }
  };

  // End Innings Submit
  const handleEndInnings = async () => {
    if (!selectedMatchId || !liveState) return;
    triggerHaptic();
    setSubmitting(true);

    try {
      const res = await matchService.endInnings({
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber || 1,
        nextStrikerId: inn2StrikerId,
        nextNonStrikerId: inn2NonStrikerId,
        nextOpeningBowlerId: inn2BowlerId,
      });

      if (res.success && res.data) {
        setLiveState(res.data);
        setShowEndInningsModal(false);
        setStatusMessage('Innings switched. 2nd Innings Target set!');
      } else {
        // Fallback optimistic switch
        const nextBattingId = liveState.bowlingTeamId;
        const nextBattingName = liveState.bowlingTeamName;
        const nextBowlingId = liveState.battingTeamId;
        const nextBowlingName = liveState.battingTeamName;
        const targetRuns = (liveState.totalRuns || 0) + 1;

        const nextStriker = allPlayers.find((p) => p.id === inn2StrikerId) || bowlingTeamPlayers.find((p) => p.id === inn2StrikerId);
        const nextNonStriker = allPlayers.find((p) => p.id === inn2NonStrikerId) || bowlingTeamPlayers.find((p) => p.id === inn2NonStrikerId);
        const nextBowler = allPlayers.find((p) => p.id === inn2BowlerId) || battingTeamPlayers.find((p) => p.id === inn2BowlerId);

        setLiveState({
          ...liveState,
          currentInningsNumber: 2,
          battingTeamId: nextBattingId,
          battingTeamName: nextBattingName,
          bowlingTeamId: nextBowlingId,
          bowlingTeamName: nextBowlingName,
          totalRuns: 0,
          wickets: 0,
          overs: 0,
          recentOverBalls: [],
          targetRuns,
          target: targetRuns,
          striker: nextStriker ? {
            id: nextStriker.id,
            inningsId: 2,
            playerId: nextStriker.id,
            playerName: nextStriker.fullName || nextStriker.displayName,
            battingPosition: 1,
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
            strikeRate: 0,
            dismissal: 'not out',
            isNotOut: true,
          } : undefined,
          nonStriker: nextNonStriker ? {
            id: nextNonStriker.id,
            inningsId: 2,
            playerId: nextNonStriker.id,
            playerName: nextNonStriker.fullName || nextNonStriker.displayName,
            battingPosition: 2,
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
            strikeRate: 0,
            dismissal: 'not out',
            isNotOut: true,
          } : undefined,
          currentBowler: nextBowler ? {
            id: nextBowler.id,
            inningsId: 2,
            playerId: nextBowler.id,
            playerName: nextBowler.fullName || nextBowler.displayName,
            overs: 0,
            maidens: 0,
            runsConceded: 0,
            wickets: 0,
            wides: 0,
            noBalls: 0,
            economyRate: 0,
          } : undefined,
        });
        setShowEndInningsModal(false);
        setStatusMessage('Innings switched. 2nd Innings Target set!');
      }
    } catch {
      setStatusMessage('Failed to switch innings. Please retry.');
    } finally {
      setSubmitting(false);
      setTimeout(() => setStatusMessage(null), 2500);
    }
  };

  // Complete Match Submit
  const handleCompleteMatchSubmit = async () => {
    if (!selectedMatchId) return;
    triggerHaptic();
    setShowCompleteModal(false);
    setSubmitting(true);

    try {
      await matchService.completeMatch({
        matchId: selectedMatchId,
        winnerTeamId,
        resultSummary: resultSummary || 'Match concluded',
      });
      confirm({
        title: 'Match Completed! 🏆',
        message: 'Scores and stats finalized successfully. Would you like to view the match hub?',
        confirmText: 'View Match Hub',
        cancelText: 'Stay Here',
        type: 'primary',
        icon: 'award',
        onConfirm: () => navigation.navigate('MatchHub'),
      });
    } catch {
      showSuccess('Match result summary saved locally.', 'Match Completed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <AppLoader fullScreen message="Loading Match Scorer Console..." />;
  }

  const battingName = liveState?.battingTeamName || currentMatch?.team1Name || 'Batting Team';
  const bowlingName = liveState?.bowlingTeamName || currentMatch?.team2Name || 'Bowling Team';
  const currentRuns = liveState?.totalRuns ?? 0;
  const currentWickets = liveState?.wickets ?? 0;
  const currentOvers = liveState?.overs ?? 0;
  const crr = liveState?.currentRunRate ?? (currentOvers > 0 ? (currentRuns / currentOvers).toFixed(2) : '0.00');

  return (
    <View style={styles.container}>
      {/* 1. Header */}
      <AppHeader
        title="Live Match Scorer"
        subtitle={currentMatch ? `${(currentMatch as any).team1ShortName || currentMatch.team1Name?.substring(0, 3)?.toUpperCase() || 'T1'} vs ${(currentMatch as any).team2ShortName || currentMatch.team2Name?.substring(0, 3)?.toUpperCase() || 'T2'}` : 'Live Console'}
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <View style={styles.liveIndicatorPill}>
            <View style={styles.livePulseDot} />
            <AppText variant="badge" color="#DC2626">LIVE</AppText>
          </View>
        }
      />

      {/* Status banner toast */}
      {statusMessage && (
        <View style={styles.statusToast}>
          <AppIcon name="check-circle" size={14} color="#2563EB" />
          <AppText variant="caption" weight="700" color="#1D4ED8">
            {statusMessage}
          </AppText>
        </View>
      )}

      <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
        {/* Match Selector Strip */}
        {matches.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.matchSelectorRow}>
            {matches.map((m) => {
              const isActive = m.id === selectedMatchId;
              return (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => setSelectedMatchId(m.id)}
                  style={[styles.matchChip, isActive && styles.matchChipActive]}
                  activeOpacity={0.7}
                >
                  <AppText variant="caption" weight={isActive ? '800' : '600'} color={isActive ? '#1D4ED8' : '#64748B'}>
                    {(m as any).team1ShortName || m.team1Name?.substring(0, 3)?.toUpperCase() || 'T1'} v {(m as any).team2ShortName || m.team2Name?.substring(0, 3)?.toUpperCase() || 'T2'}
                  </AppText>
                  {m.status === 'Live' && <View style={styles.miniRedDot} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* 2. Main Scorecard Billboard Card */}
        <AppCard variant="elevated" padding={spacing.md} style={styles.billboardCard}>
          <View style={styles.billboardHeader}>
            <View style={styles.teamsHeaderRow}>
              <View style={styles.teamEmblemMini}>
                <AppText variant="caption" weight="900" color="#1D4ED8">
                  {(battingName.charAt(0) || 'T').toUpperCase()}
                </AppText>
              </View>
              <View style={styles.teamTitlesCol}>
                <AppText variant="subtitle1" weight="800" color="#0F172A" numberOfLines={1}>
                  {battingName}
                </AppText>
                <AppText variant="caption" color="#64748B">
                  vs {bowlingName} • Innings {liveState?.currentInningsNumber || 1}
                </AppText>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setShowStartModal(true)}
              style={styles.setupBtn}
              activeOpacity={0.7}
            >
              <AppIcon name="settings" size={14} color="#1D4ED8" />
              <AppText variant="caption" weight="700" color="#1D4ED8">
                Setup
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Big Score Display */}
          <View style={styles.scoreRow}>
            <View style={styles.scoreNumbersWrapper}>
              <AppText variant="display" weight="900" color="#0F172A" style={styles.bigScoreText}>
                {currentRuns}/{currentWickets}
              </AppText>
              <AppText variant="subtitle1" weight="700" color="#64748B" style={styles.oversText}>
                ({currentOvers} ov)
              </AppText>
            </View>

            <View style={styles.crrBadgeBox}>
              <AppText variant="caption" color="#64748B">CRR</AppText>
              <AppText variant="subtitle2" weight="800" color="#1D4ED8">{crr}</AppText>
            </View>
          </View>

          {/* Target / Run summary if present */}
          {liveState?.target ? (
            <View style={styles.targetBanner}>
              <AppText variant="caption" weight="700" color="#065F46">
                Target: {liveState.target} • Need {liveState.runsNeeded ?? Math.max(0, liveState.target - currentRuns)} runs in {liveState.ballsRemaining ?? 60} balls
              </AppText>
            </View>
          ) : null}
        </AppCard>

        {/* 3. Pitch Battle Card (Striker, Non-Striker, Bowler) */}
        <AppCard variant="elevated" padding={spacing.md} style={styles.pitchCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.titleIconRow}>
              <AppIcon name="user" size={16} color="#1D4ED8" />
              <AppText variant="subtitle2" weight="800" color="#0F172A">
                On Pitch Crease
              </AppText>
            </View>
            <TouchableOpacity onPress={handleSwapStrike} style={styles.swapStrikeBtn} activeOpacity={0.7}>
              <AppIcon name="refresh-cw" size={12} color="#1D4ED8" />
              <AppText variant="caption" weight="800" color="#1D4ED8">
                Swap Strike
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Striker */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              setBatsmanPosition('Striker');
              setShowBatsmanModal(true);
            }}
            style={[styles.playerCreaseRow, styles.strikerRow]}
          >
            <View style={styles.playerCreaseLeft}>
              <View style={styles.strikeIndicatorDot} />
              <View>
                <View style={styles.nameWithBadge}>
                  <AppText variant="body2" weight="800" color="#0F172A" numberOfLines={1}>
                    {liveState?.striker?.playerName || 'Select Striker *'}
                  </AppText>
                  <View style={styles.strikerTag}>
                    <AppText variant="badge" color="#1D4ED8">STRIKE</AppText>
                  </View>
                </View>
                <AppText variant="caption" color="#64748B">
                  {liveState?.striker ? `${liveState.striker.runs}r (${liveState.striker.balls}b) • 4s: ${liveState.striker.fours} • 6s: ${liveState.striker.sixes}` : 'Tap here to assign new striker'}
                </AppText>
              </View>
            </View>

            <View style={styles.changeMiniBtn}>
              <AppText variant="caption" weight="700" color="#1D4ED8">Change</AppText>
            </View>
          </TouchableOpacity>

          {/* Non-Striker */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              setBatsmanPosition('NonStriker');
              setShowBatsmanModal(true);
            }}
            style={styles.playerCreaseRow}
          >
            <View style={styles.playerCreaseLeft}>
              <View style={styles.nonStrikeDot} />
              <View>
                <AppText variant="body2" weight="700" color="#1E293B" numberOfLines={1}>
                  {liveState?.nonStriker?.playerName || 'Select Non-Striker'}
                </AppText>
                <AppText variant="caption" color="#64748B">
                  {liveState?.nonStriker ? `${liveState.nonStriker.runs}r (${liveState.nonStriker.balls}b) • 4s: ${liveState.nonStriker.fours}` : 'Tap here to assign non-striker'}
                </AppText>
              </View>
            </View>

            <View style={styles.changeMiniBtn}>
              <AppText variant="caption" weight="700" color="#1D4ED8">Change</AppText>
            </View>
          </TouchableOpacity>

          <View style={styles.dividerLine} />

          {/* Bowler Row */}
          <View style={styles.playerCreaseRow}>
            <View style={styles.playerCreaseLeft}>
              <View style={styles.bowlerIconBadge}>
                <AppIcon name="target" size={14} color="#7C3AED" />
              </View>
              <View>
                <AppText variant="body2" weight="800" color="#0F172A" numberOfLines={1}>
                  {liveState?.currentBowler?.playerName || 'Select Current Bowler'}
                </AppText>
                <AppText variant="caption" color="#64748B">
                  {liveState?.currentBowler ? `${liveState.currentBowler.overs} ov • ${liveState.currentBowler.maidens}m • ${liveState.currentBowler.runsConceded}r • ${liveState.currentBowler.wickets}w (Econ ${liveState.currentBowler.economyRate || 0})` : 'Tap change to assign'}
                </AppText>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setShowBowlerModal(true)}
              style={styles.changeMiniBtn}
            >
              <AppText variant="caption" weight="700" color="#7C3AED">Change</AppText>
            </TouchableOpacity>
          </View>
        </AppCard>

        {/* 4. Current Over Ball Strip */}
        <AppCard variant="elevated" padding={spacing.md} style={styles.overStripCard}>
          <View style={styles.cardHeaderRow}>
            <AppText variant="caption" weight="800" color="#64748B">
              CURRENT OVER BALLS
            </AppText>
            <TouchableOpacity onPress={handleUndoBall} style={styles.undoBtn} activeOpacity={0.7}>
              <AppIcon name="repeat" size={13} color="#D97706" />
              <AppText variant="caption" weight="700" color="#D97706">
                Undo
              </AppText>
            </TouchableOpacity>
          </View>

          <View style={styles.ballsRow}>
            {liveState?.recentOverBalls && liveState.recentOverBalls.length > 0 ? (
              liveState.recentOverBalls.map((b, idx) => {
                const isW = b.isWicket;
                const isFour = b.runsScored === 4;
                const isSix = b.runsScored === 6;
                const isDot = b.runsScored === 0 && !b.extras && !isW;

                let ballBg = '#F1F5F9';
                let ballColor = '#0F172A';

                if (isW) {
                  ballBg = '#FEF2F2';
                  ballColor = '#DC2626';
                } else if (isSix) {
                  ballBg = '#FAF5FF';
                  ballColor = '#7C3AED';
                } else if (isFour) {
                  ballBg = '#EFF6FF';
                  ballColor = '#2563EB';
                } else if (b.extraType) {
                  ballBg = '#FEF3C7';
                  ballColor = '#D97706';
                }

                return (
                  <View key={idx} style={[styles.ballCircle, { backgroundColor: ballBg }]}>
                    <AppText variant="caption" weight="900" color={ballColor}>
                      {isW ? 'W' : b.ballDisplay || b.runsScored.toString()}
                    </AppText>
                  </View>
                );
              })
            ) : (
              <AppText variant="caption" color="#94A3B8" style={{ paddingVertical: 6 }}>
                New over ready • Tap runs below to score
              </AppText>
            )}
          </View>
        </AppCard>

        {/* 5. Main Scoring Keypad */}
        <View style={styles.keypadSection}>
          {/* Top Run Row: 0, 1, 2, 3 */}
          <View style={styles.keypadRow}>
            <TouchableOpacity
              onPress={() => handleScoreBall(0)}
              disabled={submitting}
              style={[styles.scoreButton, styles.dotButton]}
              activeOpacity={0.75}
            >
              <AppText variant="h2" weight="900" color="#475569">0</AppText>
              <AppText variant="badge" color="#64748B">DOT</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleScoreBall(1)}
              disabled={submitting}
              style={[styles.scoreButton, styles.runButton]}
              activeOpacity={0.75}
            >
              <AppText variant="h2" weight="900" color="#1D4ED8">1</AppText>
              <AppText variant="badge" color="#1D4ED8">RUN</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleScoreBall(2)}
              disabled={submitting}
              style={[styles.scoreButton, styles.runButton]}
              activeOpacity={0.75}
            >
              <AppText variant="h2" weight="900" color="#1D4ED8">2</AppText>
              <AppText variant="badge" color="#1D4ED8">RUNS</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleScoreBall(3)}
              disabled={submitting}
              style={[styles.scoreButton, styles.runButton]}
              activeOpacity={0.75}
            >
              <AppText variant="h2" weight="900" color="#1D4ED8">3</AppText>
              <AppText variant="badge" color="#1D4ED8">RUNS</AppText>
            </TouchableOpacity>
          </View>

          {/* Boundaries Row: 4, 6, Wicket */}
          <View style={styles.keypadRow}>
            <TouchableOpacity
              onPress={() => handleScoreBall(4)}
              disabled={submitting}
              style={[styles.scoreButton, styles.fourButton]}
              activeOpacity={0.75}
            >
              <AppText variant="h2" weight="900" color="#2563EB">4</AppText>
              <AppText variant="badge" color="#2563EB">FOUR</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleScoreBall(6)}
              disabled={submitting}
              style={[styles.scoreButton, styles.sixButton]}
              activeOpacity={0.75}
            >
              <AppText variant="h2" weight="900" color="#7C3AED">6</AppText>
              <AppText variant="badge" color="#7C3AED">SIX</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleScoreBall(0, undefined, true)}
              disabled={submitting}
              style={[styles.scoreButton, styles.wicketButton]}
              activeOpacity={0.75}
            >
              <AppText variant="h2" weight="900" color="#DC2626">OUT</AppText>
              <AppText variant="badge" color="#DC2626">WICKET</AppText>
            </TouchableOpacity>
          </View>

          {/* Extras Row */}
          <View style={styles.extrasRow}>
            <TouchableOpacity
              onPress={() => handleScoreBall(0, 'WIDE', false, 1)}
              disabled={submitting}
              style={styles.extraChip}
              activeOpacity={0.7}
            >
              <AppText variant="caption" weight="800" color="#D97706">Wide (+1)</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleScoreBall(0, 'NOBALL', false, 1)}
              disabled={submitting}
              style={styles.extraChip}
              activeOpacity={0.7}
            >
              <AppText variant="caption" weight="800" color="#D97706">No Ball (+1)</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleScoreBall(0, 'LEGBYE', false, 1)}
              disabled={submitting}
              style={styles.extraChip}
              activeOpacity={0.7}
            >
              <AppText variant="caption" weight="800" color="#475569">Leg Bye (1)</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleScoreBall(0, 'BYE', false, 1)}
              disabled={submitting}
              style={styles.extraChip}
              activeOpacity={0.7}
            >
              <AppText variant="caption" weight="800" color="#475569">Bye (1)</AppText>
            </TouchableOpacity>
          </View>
        </View>

        {/* 6. Admin Actions (End Innings / Finish Match) */}
        <View style={styles.actionsFooterRow}>
          <TouchableOpacity
            onPress={() => setShowEndInningsModal(true)}
            style={styles.actionOutlineBtn}
            activeOpacity={0.75}
          >
            <AppIcon name="clock" size={15} color="#1D4ED8" />
            <AppText variant="caption" weight="800" color="#1D4ED8">
              End Innings
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowCompleteModal(true)}
            style={styles.actionPrimaryBtn}
            activeOpacity={0.75}
          >
            <AppIcon name="award" size={15} color="#FFFFFF" />
            <AppText variant="caption" weight="800" color="#FFFFFF">
              Finish Match
            </AppText>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ============================================================== */}
      {/* MODAL 1: START MATCH SETUP                                     */}
      {/* ============================================================== */}
      {/* ============================================================== */}
      {/* MODAL 1: START MATCH SETUP                                     */}
      {/* ============================================================== */}
      <Modal visible={showStartModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" weight="800" color="#0F172A">Start Match Setup</AppText>
              <TouchableOpacity onPress={() => setShowStartModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            {(() => {
              const effTossWinner = startTossWinnerId || currentMatch?.team1Id || 1;
              const isT1Winner = effTossWinner === currentMatch?.team1Id;
              const effBattingTeamId = startTossDecision === 'Bowling'
                ? (isT1Winner ? currentMatch?.team2Id : currentMatch?.team1Id)
                : effTossWinner;
              const effBowlingTeamId = startTossDecision === 'Bowling'
                ? effTossWinner
                : (isT1Winner ? currentMatch?.team2Id : currentMatch?.team1Id);

              const effBattingTeamName = effBattingTeamId === currentMatch?.team1Id ? currentMatch?.team1Name : currentMatch?.team2Name;
              const effBowlingTeamName = effBowlingTeamId === currentMatch?.team1Id ? currentMatch?.team1Name : currentMatch?.team2Name;

              const dynamicBattingSquad = filterTeamPlayers(effBattingTeamId, effBattingTeamName);
              const dynamicBowlingSquad = filterTeamPlayers(effBowlingTeamId, effBowlingTeamName);

              const battingOptions = dynamicBattingSquad.length > 0 ? dynamicBattingSquad : allPlayers;
              const bowlingOptions = dynamicBowlingSquad.length > 0 ? dynamicBowlingSquad : allPlayers;

              return (
                <ScrollView
                  style={{ maxHeight: 460 }}
                  contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 36 }}
                  showsVerticalScrollIndicator={false}
                >
                  {/* Toss Decision */}
                  <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 8 }}>
                    Toss Winner & Decision
                  </AppText>
                  <View style={styles.modalPickerRow}>
                    <TouchableOpacity
                      onPress={() => setStartTossWinnerId(currentMatch?.team1Id || 1)}
                      style={[styles.modalPickPill, effTossWinner === currentMatch?.team1Id && styles.modalPickPillActive]}
                    >
                      <AppText variant="caption" weight="800" color={effTossWinner === currentMatch?.team1Id ? '#1D4ED8' : '#64748B'}>
                        {currentMatch?.team1Name || 'Team 1'}
                      </AppText>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setStartTossWinnerId(currentMatch?.team2Id || 2)}
                      style={[styles.modalPickPill, effTossWinner === currentMatch?.team2Id && styles.modalPickPillActive]}
                    >
                      <AppText variant="caption" weight="800" color={effTossWinner === currentMatch?.team2Id ? '#1D4ED8' : '#64748B'}>
                        {currentMatch?.team2Name || 'Team 2'}
                      </AppText>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.modalPickerRow, { marginTop: 6 }]}>
                    <TouchableOpacity
                      onPress={() => setStartTossDecision('Batting')}
                      style={[styles.modalPickPill, startTossDecision === 'Batting' && styles.modalPickPillActive]}
                    >
                      <AppText variant="caption" weight="800" color={startTossDecision === 'Batting' ? '#1D4ED8' : '#64748B'}>
                        Elected to Bat
                      </AppText>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setStartTossDecision('Bowling')}
                      style={[styles.modalPickPill, startTossDecision === 'Bowling' && styles.modalPickPillActive]}
                    >
                      <AppText variant="caption" weight="800" color={startTossDecision === 'Bowling' ? '#1D4ED8' : '#64748B'}>
                        Elected to Bowl
                      </AppText>
                    </TouchableOpacity>
                  </View>

                  {/* Striker Picker */}
                  <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 14 }}>
                    Opening Striker ({effBattingTeamName || 'Batting Team'})
                  </AppText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                    {battingOptions.map((p) => (
                      <TouchableOpacity
                        key={p.id}
                        onPress={() => setStartStrikerId(p.id)}
                        style={[styles.playerSelectChip, startStrikerId === p.id && styles.playerSelectChipActive]}
                      >
                        <AppText variant="caption" weight="800" color={startStrikerId === p.id ? '#1D4ED8' : '#0F172A'}>
                          {p.displayName || p.fullName}
                        </AppText>
                        <AppText variant="caption" color="#64748B" style={{ fontSize: 9 }}>
                          {p.playingRole}
                        </AppText>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  {/* Non-Striker Picker */}
                  <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 10 }}>
                    Opening Non-Striker ({effBattingTeamName || 'Batting Team'})
                  </AppText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                    {battingOptions
                      .filter((p) => p.id !== startStrikerId)
                      .map((p) => (
                        <TouchableOpacity
                          key={p.id}
                          onPress={() => setStartNonStrikerId(p.id)}
                          style={[styles.playerSelectChip, startNonStrikerId === p.id && styles.playerSelectChipActive]}
                        >
                          <AppText variant="caption" weight="800" color={startNonStrikerId === p.id ? '#1D4ED8' : '#0F172A'}>
                            {p.displayName || p.fullName}
                          </AppText>
                          <AppText variant="caption" color="#64748B" style={{ fontSize: 9 }}>
                            {p.playingRole}
                          </AppText>
                        </TouchableOpacity>
                      ))}
                  </ScrollView>

                  {/* Opening Bowler */}
                  <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 10 }}>
                    Opening Bowler ({effBowlingTeamName || 'Bowling Team'})
                  </AppText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                    {bowlingOptions.map((p) => (
                      <TouchableOpacity
                        key={p.id}
                        onPress={() => setStartBowlerId(p.id)}
                        style={[styles.playerSelectChip, startBowlerId === p.id && styles.playerSelectChipActive]}
                      >
                        <AppText variant="caption" weight="800" color={startBowlerId === p.id ? '#1D4ED8' : '#0F172A'}>
                          {p.displayName || p.fullName}
                        </AppText>
                        <AppText variant="caption" color="#64748B" style={{ fontSize: 9 }}>
                          {p.playingRole}
                        </AppText>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <AppButton
                    title="START LIVE SCORING 🚀"
                    onPress={handleStartMatchSubmit}
                    loading={submitting}
                    style={{ marginTop: 20, marginBottom: 20 }}
                  />
                </ScrollView>
              );
            })()}
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 2: WICKET FORM                                            */}
      {/* ============================================================== */}
      <Modal visible={showWicketModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>
            <View style={styles.modalHeader}>
              <View style={styles.titleIconRow}>
                <AppIcon name="alert-triangle" size={18} color="#DC2626" />
                <View>
                  <AppText variant="h3" weight="800" color="#DC2626">Fall of Wicket</AppText>
                  <AppText variant="caption" color="#64748B">
                    Dismissed: <AppText variant="caption" weight="800" color="#0F172A">
                      {dismissedBatterEnd === 'Striker'
                        ? (liveState?.striker?.playerName || 'Striker')
                        : (liveState?.nonStriker?.playerName || 'Non-Striker')}
                    </AppText>
                  </AppText>
                </View>
              </View>
              <TouchableOpacity onPress={() => setShowWicketModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              {/* Who got Out? */}
              <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 8 }}>
                Who got Out?
              </AppText>
              <View style={styles.strikeSelectorRow}>
                <TouchableOpacity
                  onPress={() => setDismissedBatterEnd('Striker')}
                  style={[
                    styles.strikeOptionPill,
                    dismissedBatterEnd === 'Striker' && styles.strikeOptionPillActive,
                  ]}
                >
                  <AppText
                    variant="caption"
                    weight="800"
                    color={dismissedBatterEnd === 'Striker' ? '#DC2626' : '#475569'}
                  >
                    ⚡ Striker: {liveState?.striker?.playerName || 'Striker'}
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setDismissedBatterEnd('NonStriker')}
                  style={[
                    styles.strikeOptionPill,
                    dismissedBatterEnd === 'NonStriker' && styles.strikeOptionPillActive,
                  ]}
                >
                  <AppText
                    variant="caption"
                    weight="800"
                    color={dismissedBatterEnd === 'NonStriker' ? '#DC2626' : '#475569'}
                  >
                    🔄 Non-Striker: {liveState?.nonStriker?.playerName || 'Non-Striker'}
                  </AppText>
                </TouchableOpacity>
              </View>

              {/* Dismissal type */}
              <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 12 }}>
                Dismissal Mode
              </AppText>
              <View style={styles.wrapChipRow}>
                {['Caught', 'Bowled', 'LBW', 'Run Out', 'Stumped', 'Hit Wicket', 'Retired'].map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    onPress={() => setWicketType(mode)}
                    style={[styles.modalPickPill, wicketType === mode && styles.modalPickPillActive]}
                  >
                    <AppText variant="caption" weight="800" color={wicketType === mode ? '#1D4ED8' : '#475569'}>
                      {mode}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Fielder if caught/runout */}
              {(wicketType === 'Caught' || wicketType === 'Run Out' || wicketType === 'Stumped') && (
                <>
                  <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 12 }}>
                    Fielder Involved ({liveState?.bowlingTeamName || 'Bowling Team'})
                  </AppText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                    <TouchableOpacity
                      onPress={() => setWicketFielderId(null)}
                      style={[styles.playerSelectChip, !wicketFielderId && styles.playerSelectChipActive]}
                    >
                      <AppText variant="caption" weight="700" color={!wicketFielderId ? '#1D4ED8' : '#0F172A'}>
                        Direct Hit / Keeper
                      </AppText>
                    </TouchableOpacity>
                    {(bowlingTeamPlayers.length > 0 ? bowlingTeamPlayers : allPlayers).map((p) => (
                      <TouchableOpacity
                        key={p.id}
                        onPress={() => setWicketFielderId(p.id)}
                        style={[styles.playerSelectChip, wicketFielderId === p.id && styles.playerSelectChipActive]}
                      >
                        <AppText variant="caption" weight="700" color={wicketFielderId === p.id ? '#1D4ED8' : '#0F172A'}>
                          {p.displayName || p.fullName}
                        </AppText>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}

              {/* Incoming Batsman */}
              <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="subtitle2" weight="700" color="#0F172A">
                    Next Incoming Batter ({liveState?.battingTeamName || 'Batting Team'})
                  </AppText>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      onPress={() => setPlayerFilterTab('Team')}
                      style={[styles.modalTabBtn, playerFilterTab === 'Team' && styles.modalTabBtnActive]}
                    >
                      <AppText variant="caption" weight="800" color={playerFilterTab === 'Team' ? '#FFFFFF' : '#475569'}>
                        Squad
                      </AppText>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setPlayerFilterTab('All')}
                      style={[styles.modalTabBtn, playerFilterTab === 'All' && styles.modalTabBtnActive]}
                    >
                      <AppText variant="caption" weight="800" color={playerFilterTab === 'All' ? '#FFFFFF' : '#475569'}>
                        All ({allPlayers.length})
                      </AppText>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Search input for incoming batter */}
                <AppInput
                  placeholder="Search player by name or role..."
                  value={playerSearchQuery}
                  onChangeText={setPlayerSearchQuery}
                  clearable
                  leftIcon="search"
                  containerStyle={{ marginTop: 6, marginBottom: 4 }}
                />

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                  {getFilteredModalPlayers(battingTeamPlayers, playerFilterTab, playerSearchQuery).map((p) => {
                    const status = getBatsmanStatus(p.id, true);
                    const isSelected = incomingBatsmanId === p.id;
                    const isOnPitchOrDismissed = status.isOut || liveState?.striker?.playerId === p.id || liveState?.nonStriker?.playerId === p.id;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        disabled={isOnPitchOrDismissed}
                        onPress={() => setIncomingBatsmanId(p.id)}
                        style={[
                          styles.playerSelectChip,
                          isSelected && styles.playerSelectChipActive,
                          isOnPitchOrDismissed && { opacity: 0.45, backgroundColor: '#F1F5F9' },
                        ]}
                      >
                        <AppText
                          variant="caption"
                          weight="700"
                          color={isSelected ? '#1D4ED8' : isOnPitchOrDismissed ? '#94A3B8' : '#0F172A'}
                        >
                          {p.displayName || p.fullName}
                        </AppText>
                        <AppText variant="caption" color={isOnPitchOrDismissed ? '#DC2626' : '#64748B'} style={{ fontSize: 9 }}>
                          {status.status === 'OUT' ? 'OUT' : liveState?.striker?.playerId === p.id ? 'OUT (Striker)' : liveState?.nonStriker?.playerId === p.id ? 'ON PITCH' : p.playingRole}
                        </AppText>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Who takes Strike for the next ball? */}
              <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 8 }}>
                <AppText variant="subtitle2" weight="700" color="#0F172A">
                  Who takes Strike for the next ball?
                </AppText>
                <View style={styles.strikeSelectorRow}>
                  <TouchableOpacity
                    onPress={() => setNextStrikePosition('Incoming')}
                    style={[
                      styles.strikeOptionPill,
                      nextStrikePosition === 'Incoming' && styles.strikeOptionPillActive,
                    ]}
                  >
                    <AppText
                      variant="caption"
                      weight="800"
                      color={nextStrikePosition === 'Incoming' ? '#2563EB' : '#475569'}
                    >
                      {dismissedBatterEnd === 'Striker'
                        ? '🏏 Incoming Batter (Takes Strike)'
                        : `🏏 Striker (${liveState?.striker?.playerName || 'Striker'})`}
                    </AppText>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setNextStrikePosition('NonStriker')}
                    style={[
                      styles.strikeOptionPill,
                      nextStrikePosition === 'NonStriker' && styles.strikeOptionPillActive,
                    ]}
                  >
                    <AppText
                      variant="caption"
                      weight="800"
                      color={nextStrikePosition === 'NonStriker' ? '#2563EB' : '#475569'}
                    >
                      {dismissedBatterEnd === 'Striker'
                        ? `🔄 Partner (${liveState?.nonStriker?.playerName || 'Partner'})`
                        : '🔄 Incoming Batter'}
                    </AppText>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <AppButton
              title="CONFIRM WICKET ❌"
              variant="danger"
              onPress={handleConfirmWicket}
              loading={submitting}
              style={{ marginTop: 16 }}
            />
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 3: CHANGE BOWLER                                         */}
      {/* ============================================================== */}
      <Modal visible={showBowlerModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>
            <View style={styles.modalHeader}>
              <View>
                <AppText variant="h3" weight="800" color="#0F172A">Select Bowler</AppText>
                <AppText variant="caption" color="#64748B">{liveState?.bowlingTeamName || 'Bowling Team'}</AppText>
              </View>
              <TouchableOpacity onPress={() => setShowBowlerModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6, marginVertical: 6 }}>
              <TouchableOpacity
                onPress={() => setPlayerFilterTab('Team')}
                style={[styles.modalTabBtn, playerFilterTab === 'Team' && styles.modalTabBtnActive]}
              >
                <AppText variant="caption" weight="800" color={playerFilterTab === 'Team' ? '#FFFFFF' : '#475569'}>
                  Bowling Squad
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setPlayerFilterTab('All')}
                style={[styles.modalTabBtn, playerFilterTab === 'All' && styles.modalTabBtnActive]}
              >
                <AppText variant="caption" weight="800" color={playerFilterTab === 'All' ? '#FFFFFF' : '#475569'}>
                  All Players ({allPlayers.length})
                </AppText>
              </TouchableOpacity>
            </View>

            <AppInput
              placeholder="Search bowler by name or role..."
              value={playerSearchQuery}
              onChangeText={setPlayerSearchQuery}
              clearable
              leftIcon="search"
              containerStyle={{ marginBottom: 6 }}
            />

            <ScrollView nestedScrollEnabled style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {getFilteredModalPlayers(bowlingTeamPlayers, playerFilterTab, playerSearchQuery).map((item) => {
                const prevBowling = liveState?.inningsBowlers?.find((b) => b.playerId === item.id);
                const isCurrent = liveState?.currentBowler?.playerId === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => {
                      setShowBowlerModal(false);
                      setPlayerSearchQuery('');
                      handleChangeBowler(item.id);
                    }}
                    style={[styles.modalPlayerItem, isCurrent && { backgroundColor: '#EFF6FF' }]}
                  >
                    <View>
                      <AppText variant="body2" weight="800" color={isCurrent ? '#2563EB' : '#0F172A'}>
                        {item.fullName || item.displayName} {isCurrent ? '⚡ (Current)' : ''}
                      </AppText>
                      <AppText variant="caption" color="#64748B">
                        {item.playingRole || 'Bowler'} {item.teamName ? `• ${item.teamName}` : ''}
                      </AppText>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      {prevBowling && (
                        <AppText variant="caption" weight="700" color="#2563EB">
                          {prevBowling.wickets}-{prevBowling.runsConceded} ({prevBowling.overs} ov)
                        </AppText>
                      )}
                      <AppIcon name="chevron-right" size={16} color="#94A3B8" />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 4: CHANGE BATSMAN                                        */}
      {/* ============================================================== */}
      <Modal visible={showBatsmanModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>
            <View style={styles.modalHeader}>
              <View>
                <AppText variant="h3" weight="800" color="#0F172A">
                  Select {batsmanPosition}
                </AppText>
                <AppText variant="caption" color="#64748B">{liveState?.battingTeamName || 'Batting Team'}</AppText>
              </View>
              <TouchableOpacity onPress={() => setShowBatsmanModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6, marginVertical: 6 }}>
              <TouchableOpacity
                onPress={() => setPlayerFilterTab('Team')}
                style={[styles.modalTabBtn, playerFilterTab === 'Team' && styles.modalTabBtnActive]}
              >
                <AppText variant="caption" weight="800" color={playerFilterTab === 'Team' ? '#FFFFFF' : '#475569'}>
                  Batting Squad
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setPlayerFilterTab('All')}
                style={[styles.modalTabBtn, playerFilterTab === 'All' && styles.modalTabBtnActive]}
              >
                <AppText variant="caption" weight="800" color={playerFilterTab === 'All' ? '#FFFFFF' : '#475569'}>
                  All Players ({allPlayers.length})
                </AppText>
              </TouchableOpacity>
            </View>

            <AppInput
              placeholder="Search batter by name or role..."
              value={playerSearchQuery}
              onChangeText={setPlayerSearchQuery}
              clearable
              leftIcon="search"
              containerStyle={{ marginBottom: 6 }}
            />

            <ScrollView nestedScrollEnabled style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {getFilteredModalPlayers(battingTeamPlayers, playerFilterTab, playerSearchQuery).map((item) => {
                const status = getBatsmanStatus(item.id);
                return (
                  <TouchableOpacity
                    key={item.id}
                    disabled={status.disabled}
                    onPress={() => {
                      setShowBatsmanModal(false);
                      setPlayerSearchQuery('');
                      handleChangeBatsman(item.id);
                    }}
                    style={[
                      styles.modalPlayerItem,
                      status.disabled && { opacity: 0.45, backgroundColor: '#F8FAFC' },
                    ]}
                  >
                    <View>
                      <AppText
                        variant="body2"
                        weight="800"
                        color={status.isOut ? '#DC2626' : '#0F172A'}
                      >
                        {item.fullName || item.displayName}
                      </AppText>
                      <AppText variant="caption" color="#64748B">
                        {item.playingRole || 'Batter'} {item.teamName ? `• ${item.teamName}` : ''}
                      </AppText>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <View
                        style={[
                          styles.statusBadge,
                          status.isOut ? styles.statusBadgeOut : status.disabled ? styles.statusBadgePitch : styles.statusBadgeAvailable,
                        ]}
                      >
                        <AppText
                          variant="caption"
                          weight="700"
                          color={status.isOut ? '#DC2626' : status.disabled ? '#64748B' : '#2563EB'}
                          style={{ fontSize: 10 }}
                        >
                          {status.label}
                        </AppText>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 4.5: END INNINGS & SWITCH TARGET                        */}
      {/* ============================================================== */}
      <Modal visible={showEndInningsModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: '90%', paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>
            <View style={styles.modalHeader}>
              <View>
                <AppText variant="h3" weight="800" color="#0F172A">Switch Innings & Target</AppText>
                <AppText variant="caption" color="#64748B">
                  2nd Innings Batting: <AppText variant="caption" weight="700" color="#2563EB">{liveState?.bowlingTeamName || 'Team 2'}</AppText>
                </AppText>
              </View>
              <TouchableOpacity onPress={() => setShowEndInningsModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{ backgroundColor: '#EFF6FF', borderRadius: 10, padding: 12, marginVertical: 8, borderColor: '#BFDBFE', borderWidth: 1 }}>
                <AppText variant="caption" weight="700" color="#1E40AF">
                  1st Innings Total: <AppText variant="caption" weight="800" color="#0F172A">{liveState?.totalRuns || 0} runs</AppText> ({liveState?.overs || 0} ov)
                </AppText>
                <AppText variant="caption" weight="800" color="#2563EB" style={{ marginTop: 2 }}>
                  Target for 2nd Innings: {(liveState?.totalRuns || 0) + 1} runs
                </AppText>
              </View>

              {/* 2nd Innings Striker */}
              <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 8 }}>
                2nd Innings Striker ({liveState?.bowlingTeamName || 'Batting Team'})
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {bowlingTeamPlayers.map((p) => {
                    const isSelected = inn2StrikerId === p.id;
                    const isOther = inn2NonStrikerId === p.id;
                    return (
                      <TouchableOpacity
                        key={`inn2-str-${p.id}`}
                        onPress={() => setInn2StrikerId(p.id)}
                        disabled={isOther}
                        style={[
                          styles.modalPickPill,
                          isSelected && styles.modalPickPillActive,
                          isOther && { opacity: 0.35 },
                        ]}
                      >
                        <AppText variant="caption" weight="700" color={isSelected ? '#1D4ED8' : '#334155'}>
                          {p.displayName || p.fullName}
                        </AppText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {/* 2nd Innings Non-Striker */}
              <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 8 }}>
                2nd Innings Non-Striker ({liveState?.bowlingTeamName || 'Batting Team'})
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {bowlingTeamPlayers.map((p) => {
                    const isSelected = inn2NonStrikerId === p.id;
                    const isOther = inn2StrikerId === p.id;
                    return (
                      <TouchableOpacity
                        key={`inn2-nstr-${p.id}`}
                        onPress={() => setInn2NonStrikerId(p.id)}
                        disabled={isOther}
                        style={[
                          styles.modalPickPill,
                          isSelected && styles.modalPickPillActive,
                          isOther && { opacity: 0.35 },
                        ]}
                      >
                        <AppText variant="caption" weight="700" color={isSelected ? '#1D4ED8' : '#334155'}>
                          {p.displayName || p.fullName}
                        </AppText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {/* 2nd Innings Opening Bowler */}
              <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 8 }}>
                Opening Bowler ({liveState?.battingTeamName || 'Bowling Team'})
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {battingTeamPlayers.map((p) => {
                    const isSelected = inn2BowlerId === p.id;
                    return (
                      <TouchableOpacity
                        key={`inn2-bowl-${p.id}`}
                        onPress={() => setInn2BowlerId(p.id)}
                        style={[
                          styles.modalPickPill,
                          isSelected && styles.modalPickPillActive,
                        ]}
                      >
                        <AppText variant="caption" weight="700" color={isSelected ? '#1D4ED8' : '#334155'}>
                          {p.displayName || p.fullName}
                        </AppText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              <AppButton
                title="START 2ND INNINGS"
                onPress={handleEndInnings}
                loading={submitting}
                disabled={!inn2StrikerId || !inn2NonStrikerId || !inn2BowlerId || inn2StrikerId === inn2NonStrikerId}
                style={{ marginTop: 16, marginBottom: 8 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 5: COMPLETE MATCH                                        */}
      {/* ============================================================== */}
      <Modal visible={showCompleteModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" weight="800" color="#0F172A">Conclude Match</AppText>
              <TouchableOpacity onPress={() => setShowCompleteModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 10 }}>
              Winner Team
            </AppText>
            <View style={styles.modalPickerRow}>
              <TouchableOpacity
                onPress={() => setWinnerTeamId(currentMatch?.team1Id || 1)}
                style={[styles.modalPickPill, winnerTeamId === currentMatch?.team1Id && styles.modalPickPillActive]}
              >
                <AppText variant="caption" weight="800" color={winnerTeamId === currentMatch?.team1Id ? '#1D4ED8' : '#64748B'}>
                  {currentMatch?.team1Name || 'Team 1'}
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setWinnerTeamId(currentMatch?.team2Id || 2)}
                style={[styles.modalPickPill, winnerTeamId === currentMatch?.team2Id && styles.modalPickPillActive]}
              >
                <AppText variant="caption" weight="800" color={winnerTeamId === currentMatch?.team2Id ? '#1D4ED8' : '#64748B'}>
                  {currentMatch?.team2Name || 'Team 2'}
                </AppText>
              </TouchableOpacity>
            </View>

            <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 14 }}>
              Result Summary
            </AppText>
            <AppInput
              value={resultSummary}
              onChangeText={setResultSummary}
              placeholder="e.g. Praharsh_11 won by 6 wickets"
              containerStyle={{ marginTop: 4 }}
            />

            <AppButton
              title="FINISH & SAVE MATCH"
              onPress={handleCompleteMatchSubmit}
              loading={submitting}
              style={{ marginTop: 16 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  liveIndicatorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DC2626',
  },
  statusToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginHorizontal: spacing.md,
    marginTop: spacing.xs,
    borderRadius: borderRadius.md,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: 40,
  },
  matchSelectorRow: {
    gap: spacing.xs,
    paddingBottom: 4,
  },
  matchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.pill,
  },
  matchChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  miniRedDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#DC2626',
  },
  billboardCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderColor: colors.border,
    borderWidth: 1,
    ...shadows.sm,
  },
  billboardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  teamsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  teamEmblemMini: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamTitlesCol: {
    flex: 1,
  },
  setupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  scoreNumbersWrapper: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  bigScoreText: {
    letterSpacing: -0.5,
  },
  oversText: {
    marginBottom: 2,
  },
  crrBadgeBox: {
    alignItems: 'flex-end',
    backgroundColor: '#F8FAFC',
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  targetBanner: {
    marginTop: spacing.xs,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pitchCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderColor: colors.border,
    borderWidth: 1,
    ...shadows.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  titleIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swapStrikeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
  },
  playerCreaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  strikerRow: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 8,
    marginVertical: 2,
  },
  playerCreaseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  strikeIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1D4ED8',
  },
  nonStrikeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
  },
  nameWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  strikerTag: {
    backgroundColor: '#DBEAFE',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  changeMiniBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
  },
  dividerLine: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 4,
  },
  bowlerIconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overStripCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderColor: colors.border,
    borderWidth: 1,
    ...shadows.sm,
  },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  ballsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
  },
  ballCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: colors.border,
    borderWidth: 1,
  },
  keypadSection: {
    gap: spacing.sm,
  },
  keypadRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  scoreButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    ...shadows.sm,
  },
  dotButton: {
    backgroundColor: '#F8FAFC',
    borderColor: colors.border,
  },
  runButton: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  fourButton: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  sixButton: {
    backgroundColor: '#FAF5FF',
    borderColor: '#DDD6FE',
  },
  wicketButton: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  extrasRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 2,
  },
  extraChip: {
    flex: 1,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  actionsFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  actionOutlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
  },
  actionPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#1D4ED8',
    borderRadius: 12,
    paddingVertical: 11,
    ...shadows.sm,
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    paddingBottom: Platform.OS === 'android' ? 36 : 24,
    maxHeight: '90%',
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalPickerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  modalPickPill: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderColor: colors.border,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPickPillActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  playerSelectChip: {
    backgroundColor: '#F8FAFC',
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 6,
  },
  playerSelectChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  wrapChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  modalPlayerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 4,
  },
  modalTabBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
  },
  modalTabBtnActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  strikeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  strikeOptionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  strikeOptionPillActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusBadgeOut: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  statusBadgePitch: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  statusBadgeAvailable: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
});

export default LiveScorerScreen;
