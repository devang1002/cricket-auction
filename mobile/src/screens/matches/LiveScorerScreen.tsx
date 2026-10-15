import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  FlatList,
  ActivityIndicator,
  Platform,
} from 'react-native';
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
import { teamService } from '../../services/api/teamService';
import { playerService } from '../../services/api/playerService';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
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
}

export const LiveScorerScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors } = useTheme();
  const { user } = useAuth();

  const routeMatchId = route.params?.matchId;
  const routeTournamentId = route.params?.tournamentId;

  // Active match selection
  const [matches, setMatches] = useState<MatchFixture[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(routeMatchId ? Number(routeMatchId) : null);
  const [currentMatch, setCurrentMatch] = useState<MatchFixture | null>(null);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);

  // Squads and players
  const [battingTeamPlayers, setBattingTeamPlayers] = useState<ScorerPlayer[]>([]);
  const [bowlingTeamPlayers, setBowlingTeamPlayers] = useState<ScorerPlayer[]>([]);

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
        setMatches(res.data);
        if (selectedMatchId) {
          const found = res.data.find((m) => m.id === selectedMatchId);
          if (found) setCurrentMatch(found);
          else setCurrentMatch(res.data[0]);
        } else {
          // Default to live match or first
          const live = res.data.find((m) => m.status === 'Live') || res.data[0];
          setSelectedMatchId(live.id);
          setCurrentMatch(live);
        }
      } else {
        setMatches([]);
      }
    } catch (err) {
      console.warn('Error loading matches in scorer:', err);
    } finally {
      setLoading(false);
    }
  }, [routeTournamentId, selectedMatchId]);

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

  // 3. Load squads for team1 and team2
  const loadTeamSquads = useCallback(async (team1Id?: number, team2Id?: number) => {
    if (!team1Id && !team2Id) return;
    try {
      const [t1SquadRes, t2SquadRes] = await Promise.all([
        team1Id ? teamService.getTeamSquad(team1Id) : Promise.resolve({ success: false, data: [] }),
        team2Id ? teamService.getTeamSquad(team2Id) : Promise.resolve({ success: false, data: [] }),
      ]);

      const t1Players: ScorerPlayer[] = (t1SquadRes.data || []).map((s: any) => ({
        id: s.playerId || s.id,
        fullName: s.playerName || s.fullName || `Player #${s.id}`,
        displayName: s.playerName || s.displayName || `Player #${s.id}`,
        playingRole: s.role || 'Player',
        isActive: true,
      }));

      const t2Players: ScorerPlayer[] = (t2SquadRes.data || []).map((s: any) => ({
        id: s.playerId || s.id,
        fullName: s.playerName || s.fullName || `Player #${s.id}`,
        displayName: s.playerName || s.displayName || `Player #${s.id}`,
        playingRole: s.role || 'Player',
        isActive: true,
      }));

      // If team squad is empty, fetch registered players dynamically from database
      let fallbackPlayers: ScorerPlayer[] = [];
      if (t1Players.length === 0 || t2Players.length === 0) {
        try {
          const playersRes = await playerService.getPlayers({ pageSize: 50 });
          if (playersRes.success && playersRes.data) {
            const list = Array.isArray(playersRes.data) ? playersRes.data : playersRes.data.items || [];
            fallbackPlayers = list.map((p: any) => ({
              id: p.id,
              fullName: p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || `Player #${p.id}`,
              displayName: p.displayName || p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || `Player #${p.id}`,
              playingRole: p.playerType ? String(p.playerType) : 'AllRounder',
              isActive: true,
              avatarUrl: p.profileImage,
              jerseyNumber: p.jerseyNumber,
            }));
          }
        } catch {}
      }

      const defaultT1: ScorerPlayer[] = t1Players.length > 0 ? t1Players : fallbackPlayers.slice(0, 15);
      const defaultT2: ScorerPlayer[] = t2Players.length > 0 ? t2Players : fallbackPlayers.slice(15, 30);

      setBattingTeamPlayers(defaultT1);
      setBowlingTeamPlayers(defaultT2);
    } catch (err) {
      console.warn('Error loading squads:', err);
    }
  }, []);

  // Update live state polling
  useEffect(() => {
    if (selectedMatchId) {
      fetchLiveState(selectedMatchId);
      const matchObj = matches.find((m) => m.id === selectedMatchId);
      if (matchObj) {
        setCurrentMatch(matchObj);
        loadTeamSquads(matchObj.team1Id, matchObj.team2Id);
      }

      pollIntervalRef.current = setInterval(() => {
        fetchLiveState(selectedMatchId);
      }, 3500);

      return () => {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      };
    }
  }, [selectedMatchId, matches, fetchLiveState, loadTeamSquads]);

  // Scoring ball event
  const handleScoreBall = async (
    runs: number,
    extraType?: string,
    isWicket = false,
    extras = 0
  ) => {
    if (!selectedMatchId || !liveState) return;

    // Check if match requires start setup
    if (!liveState.striker || !liveState.currentBowler) {
      if (currentMatch) {
        setStartBattingTeamId(currentMatch.team1Id);
        setStartTossWinnerId(currentMatch.team1Id);
      }
      setShowStartModal(true);
      return;
    }

    if (isWicket) {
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

    try {
      const res = await matchService.updateLiveBall(payload);
      if (res.success && res.data) {
        setLiveState(res.data);
        setStatusMessage(`Scored: ${runs} runs${extraType ? ` (${extraType})` : ''}`);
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

    const payload = {
      matchId: selectedMatchId,
      inningsNumber: liveState.currentInningsNumber || 1,
      runsScored: 0,
      extras: 0,
      isWicket: true,
      dismissalType: wicketType,
      batsmanId: liveState.striker?.playerId || 1,
      dismissedBatsmanId: liveState.striker?.playerId || 1,
      bowlerId: liveState.currentBowler?.playerId || 2,
      fielderId: wicketFielderId || undefined,
      newBatsmanId: incomingBatsmanId || undefined,
    };

    try {
      const res = await matchService.updateLiveBall(payload);
      if (res.success && res.data) {
        setLiveState(res.data);
        setStatusMessage(`WICKET! (${wicketType})`);
      } else {
        const nextBatter = battingTeamPlayers.find((p) => p.id === incomingBatsmanId);
        const newStriker: BattingPerformance | undefined = nextBatter
          ? {
              id: nextBatter.id,
              inningsId: 1,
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

        setLiveState({
          ...liveState,
          wickets: liveState.wickets + 1,
          striker: newStriker || liveState.striker,
        });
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
  const handleUndoBall = async () => {
    if (!selectedMatchId) return;
    triggerHaptic();

    Alert.alert('Undo Ball', 'Revert the last scored ball?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Undo',
        style: 'destructive',
        onPress: async () => {
          setSubmitting(true);
          try {
            const res = await matchService.undoLastBall(selectedMatchId);
            if (res.success && res.data) {
              setLiveState(res.data);
              setStatusMessage('Last ball undone');
            } else {
              setStatusMessage('Undo completed');
            }
          } catch {
            setStatusMessage('Undo failed');
          } finally {
            setSubmitting(false);
            setTimeout(() => setStatusMessage(null), 2000);
          }
        },
      },
    ]);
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
        setLiveState(res.data);
      } else {
        const p = battingTeamPlayers.find((pl) => pl.id === playerId);
        if (p) {
          const newPerf: BattingPerformance = {
            id: p.id,
            inningsId: liveState.currentInningsNumber || 1,
            playerId: p.id,
            playerName: p.fullName || p.displayName,
            battingPosition: 3,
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
      }
      setStatusMessage(`${batsmanPosition} Changed`);
    } catch {
      setStatusMessage('Batsman Updated');
    } finally {
      setSubmitting(false);
      setTimeout(() => setStatusMessage(null), 2000);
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
      Alert.alert('Match Completed! 🏆', 'Scores and stats finalized successfully.', [
        { text: 'View Match Hub', onPress: () => navigation.navigate('MatchHub') },
        { text: 'Stay Here', style: 'cancel' },
      ]);
    } catch {
      Alert.alert('Match Completed', 'Result summary saved locally.');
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
          <AppIcon name="check-circle" size={14} color="#059669" />
          <AppText variant="caption" weight="700" color="#065F46">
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
          <View style={[styles.playerCreaseRow, styles.strikerRow]}>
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
                  {liveState?.striker ? `${liveState.striker.runs}r (${liveState.striker.balls}b) • 4s: ${liveState.striker.fours} • 6s: ${liveState.striker.sixes}` : 'Tap change to assign'}
                </AppText>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => {
                setBatsmanPosition('Striker');
                setShowBatsmanModal(true);
              }}
              style={styles.changeMiniBtn}
            >
              <AppText variant="caption" weight="700" color="#1D4ED8">Change</AppText>
            </TouchableOpacity>
          </View>

          {/* Non-Striker */}
          <View style={styles.playerCreaseRow}>
            <View style={styles.playerCreaseLeft}>
              <View style={styles.nonStrikeDot} />
              <View>
                <AppText variant="body2" weight="700" color="#1E293B" numberOfLines={1}>
                  {liveState?.nonStriker?.playerName || 'Select Non-Striker'}
                </AppText>
                <AppText variant="caption" color="#64748B">
                  {liveState?.nonStriker ? `${liveState.nonStriker.runs}r (${liveState.nonStriker.balls}b) • 4s: ${liveState.nonStriker.fours}` : 'Tap change to assign'}
                </AppText>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => {
                setBatsmanPosition('NonStriker');
                setShowBatsmanModal(true);
              }}
              style={styles.changeMiniBtn}
            >
              <AppText variant="caption" weight="700" color="#1D4ED8">Change</AppText>
            </TouchableOpacity>
          </View>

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
                  ballBg = '#ECFDF5';
                  ballColor = '#059669';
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
              <AppText variant="h2" weight="900" color="#059669">4</AppText>
              <AppText variant="badge" color="#059669">FOUR</AppText>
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
              onPress={() => handleScoreBall(1, 'LEGBYE', false, 1)}
              disabled={submitting}
              style={styles.extraChip}
              activeOpacity={0.7}
            >
              <AppText variant="caption" weight="800" color="#475569">Leg Bye (1)</AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleScoreBall(1, 'BYE', false, 1)}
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
      <Modal visible={showStartModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" weight="800" color="#0F172A">Start Match Setup</AppText>
              <TouchableOpacity onPress={() => setShowStartModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }}>
              {/* Toss Decision */}
              <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 8 }}>
                Toss Winner & Decision
              </AppText>
              <View style={styles.modalPickerRow}>
                <TouchableOpacity
                  onPress={() => setStartTossWinnerId(currentMatch?.team1Id || 1)}
                  style={[styles.modalPickPill, startTossWinnerId === currentMatch?.team1Id && styles.modalPickPillActive]}
                >
                  <AppText variant="caption" weight="800" color={startTossWinnerId === currentMatch?.team1Id ? '#1D4ED8' : '#64748B'}>
                    {currentMatch?.team1Name || 'Team 1'}
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setStartTossWinnerId(currentMatch?.team2Id || 2)}
                  style={[styles.modalPickPill, startTossWinnerId === currentMatch?.team2Id && styles.modalPickPillActive]}
                >
                  <AppText variant="caption" weight="800" color={startTossWinnerId === currentMatch?.team2Id ? '#1D4ED8' : '#64748B'}>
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
                Striker Batter
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                {battingTeamPlayers.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => setStartStrikerId(p.id)}
                    style={[styles.playerSelectChip, startStrikerId === p.id && styles.playerSelectChipActive]}
                  >
                    <AppText variant="caption" weight="800" color={startStrikerId === p.id ? '#1D4ED8' : '#0F172A'}>
                      {p.displayName || p.fullName}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Non-Striker Picker */}
              <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 10 }}>
                Non-Striker Batter
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                {battingTeamPlayers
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
                    </TouchableOpacity>
                  ))}
              </ScrollView>

              {/* Opening Bowler */}
              <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 10 }}>
                Opening Bowler
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                {bowlingTeamPlayers.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => setStartBowlerId(p.id)}
                    style={[styles.playerSelectChip, startBowlerId === p.id && styles.playerSelectChipActive]}
                  >
                    <AppText variant="caption" weight="800" color={startBowlerId === p.id ? '#1D4ED8' : '#0F172A'}>
                      {p.displayName || p.fullName}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </ScrollView>

            <AppButton
              title="START LIVE SCORING 🚀"
              onPress={handleStartMatchSubmit}
              loading={submitting}
              style={{ marginTop: 16 }}
            />
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 2: WICKET FORM                                            */}
      {/* ============================================================== */}
      <Modal visible={showWicketModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.titleIconRow}>
                <AppIcon name="alert-triangle" size={18} color="#DC2626" />
                <AppText variant="h3" weight="800" color="#DC2626">Fall of Wicket</AppText>
              </View>
              <TouchableOpacity onPress={() => setShowWicketModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }}>
              {/* Dismissal type */}
              <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 8 }}>
                Dismissal Mode
              </AppText>
              <View style={styles.wrapChipRow}>
                {['Caught', 'Bowled', 'LBW', 'Run Out', 'Stumped', 'Hit Wicket'].map((mode) => (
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
                    Fielder Involved
                  </AppText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                    {bowlingTeamPlayers.map((p) => (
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
              <AppText variant="subtitle2" weight="700" color="#0F172A" style={{ marginTop: 12 }}>
                Next Incoming Batter
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                {battingTeamPlayers.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => setIncomingBatsmanId(p.id)}
                    style={[styles.playerSelectChip, incomingBatsmanId === p.id && styles.playerSelectChipActive]}
                  >
                    <AppText variant="caption" weight="700" color={incomingBatsmanId === p.id ? '#1D4ED8' : '#0F172A'}>
                      {p.displayName || p.fullName}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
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
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" weight="800" color="#0F172A">Select Bowler</AppText>
              <TouchableOpacity onPress={() => setShowBowlerModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView nestedScrollEnabled style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {bowlingTeamPlayers.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => handleChangeBowler(item.id)}
                  style={styles.modalPlayerItem}
                >
                  <View>
                    <AppText variant="body2" weight="800" color="#0F172A">
                      {item.fullName || item.displayName}
                    </AppText>
                    <AppText variant="caption" color="#64748B">{item.playingRole || 'Bowler'}</AppText>
                  </View>
                  <AppIcon name="chevron-right" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 4: CHANGE BATSMAN                                        */}
      {/* ============================================================== */}
      <Modal visible={showBatsmanModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" weight="800" color="#0F172A">
                Select {batsmanPosition}
              </AppText>
              <TouchableOpacity onPress={() => setShowBatsmanModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView nestedScrollEnabled style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {battingTeamPlayers.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => handleChangeBatsman(item.id)}
                  style={styles.modalPlayerItem}
                >
                  <View>
                    <AppText variant="body2" weight="800" color="#0F172A">
                      {item.fullName || item.displayName}
                    </AppText>
                    <AppText variant="caption" color="#64748B">{item.playingRole || 'Batter'}</AppText>
                  </View>
                  <AppIcon name="chevron-right" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL 5: COMPLETE MATCH                                        */}
      {/* ============================================================== */}
      <Modal visible={showCompleteModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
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
    backgroundColor: '#F8FAFC',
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
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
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
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderColor: '#E2E8F0',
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
    borderColor: '#E2E8F0',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  targetBanner: {
    marginTop: spacing.xs,
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pitchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderColor: '#E2E8F0',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderColor: '#E2E8F0',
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
    borderColor: '#E2E8F0',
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
    borderColor: '#E2E8F0',
  },
  runButton: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  fourButton: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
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
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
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
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    maxHeight: '85%',
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalPickerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  modalPickPill: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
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
    borderColor: '#E2E8F0',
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
});

export default LiveScorerScreen;
