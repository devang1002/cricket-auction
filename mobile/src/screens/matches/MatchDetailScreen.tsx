import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppButton,
  AppLoader,
  AppIcon,
  Badge,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import { matchService } from '../../services/api/matchService';
import { teamService } from '../../services/api/teamService';
import { spacing } from '../../theme/spacing';
import { shadows } from '../../theme/shadows';
import {
  MatchFixture,
  LiveMatchState,
  BattingPerformance,
  BowlingPerformance,
  BallByBall,
  MatchInnings,
  TeamSquadMember,
} from '../../types';
import { formatDate } from '../../utils/dateUtils';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Premium Minimalist Navy & Cyber Royal Blue Palette (Midnight Navy #0F172A, Cyber Blue #2563EB, Pure White #FFFFFF)
const PALETTE = {
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  cardMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  cricbuzzGreen: '#2563EB',
  greenDark: '#1D4ED8',
  greenMuted: '#EFF6FF',
  greenBorder: '#BFDBFE',
  gold: '#2563EB',
  goldMuted: '#EFF6FF',
  goldBorder: '#BFDBFE',
  blue: '#0F172A',
  blueDark: '#020617',
  blueMuted: '#F1F5F9',
  purple: '#1E293B',
  purpleMuted: '#F1F5F9',
  red: '#EF4444',
  redMuted: '#FEF2F2',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
};

type CricbuzzTab = 'Info' | 'Live' | 'Scorecard' | 'Squads' | 'Overs';

export const MatchDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const { canScoreMatch } = useScorerAccess();

  const matchId = route.params?.matchId ? Number(route.params.matchId) : 8;
  const initialMatchParam = route.params?.match as (MatchFixture & { innings?: MatchInnings[] }) | undefined;
  const initialTabParam = route.params?.initialTab as CricbuzzTab | undefined;

  // Active Top Navigation Tab (Default intelligently based on status if provided, or 'Live')
  const defaultTab: CricbuzzTab = initialTabParam || (
    initialMatchParam?.status?.toLowerCase() === 'completed'
      ? 'Scorecard'
      : initialMatchParam?.status?.toLowerCase() === 'scheduled' || initialMatchParam?.status?.toLowerCase() === 'upcoming'
      ? 'Info'
      : 'Live'
  );
  const [activeTab, setActiveTab] = useState<CricbuzzTab>(defaultTab);

  // Track if user manually switched between 1st Inn and 2nd Inn
  const hasUserSelectedInningRef = useRef<boolean>(false);

  // Active Inning Tab inside Scorecard (1st Inning vs 2nd Inning)
  const [selectedInningNumber, setSelectedInningNumber] = useState<number>(1);

  // Sync active tab if param changes
  useEffect(() => {
    if (initialTabParam) {
      setActiveTab(initialTabParam);
    }
  }, [initialTabParam]);

  // Data states
  const [match, setMatch] = useState<(MatchFixture & { innings?: MatchInnings[] }) | null>(initialMatchParam || null);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);
  const [team1Squad, setTeam1Squad] = useState<TeamSquadMember[]>([]);
  const [team2Squad, setTeam2Squad] = useState<TeamSquadMember[]>([]);
  const [loading, setLoading] = useState(!initialMatchParam);
  const [refreshing, setRefreshing] = useState(false);

  const pollIntervalRef = useRef<any>(null);

  // Load Match Data & Live State
  const loadData = useCallback(async () => {
    if (!matchId) return;
    try {
      const [matchRes, liveRes] = await Promise.all([
        matchService.getMatchById(matchId).catch(() => ({ success: false, data: null })),
        matchService.getLiveState(matchId).catch(() => ({ success: false, data: null })),
      ]);

      if (matchRes.success && matchRes.data) {
        const raw = matchRes.data as any;
        const matchData = raw.match ? { ...raw.match, innings: raw.innings } : raw;
        setMatch(matchData);

        // Intelligently set active tab if user hasn't explicitly set initialTabParam
        if (!initialTabParam) {
          const mStatus = (matchData.status || '').toLowerCase();
          if (mStatus === 'scheduled' || mStatus === 'upcoming') {
            setActiveTab(prev => prev === 'Live' ? 'Info' : prev);
          } else if (mStatus === 'completed') {
            setActiveTab(prev => prev === 'Live' ? 'Scorecard' : prev);
          }
        }

        // If backend scorecard detail already contains liveState
        if (raw.liveState && !liveRes?.data) {
          setLiveState(raw.liveState);
        }

        // Fetch Squads if team IDs are available
        const t1Id = matchData.team1Id;
        const t2Id = matchData.team2Id;
        if (t1Id) {
          teamService.getTeamSquad(t1Id).then((res) => {
            if (res.success && res.data) setTeam1Squad(res.data);
          }).catch(() => {});
        }
        if (t2Id) {
          teamService.getTeamSquad(t2Id).then((res) => {
            if (res.success && res.data) setTeam2Squad(res.data);
          }).catch(() => {});
        }
      }

      if (liveRes.success && liveRes.data) {
        setLiveState(liveRes.data);
        // Only set default inning on initial load if user hasn't manually selected an inning
        if (!hasUserSelectedInningRef.current && liveRes.data.currentInningsNumber) {
          setSelectedInningNumber(liveRes.data.currentInningsNumber);
        }
      }
    } catch (err) {
      console.warn('Error loading match details:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [matchId, initialTabParam]);

  useEffect(() => {
    loadData();

    // Auto-poll every 4 seconds if live
    pollIntervalRef.current = setInterval(() => {
      if (match?.status?.toLowerCase() === 'completed') return;
      loadData();
    }, 4000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [loadData, match?.status]);

  // Team Identity
  const team1Name = match?.team1Name || liveState?.battingTeamName || 'Team 1';
  const team2Name = match?.team2Name || liveState?.bowlingTeamName || 'Team 2';
  const team1Short = (match as any)?.team1ShortName || (match as any)?.team1ShortCode || team1Name.slice(0, 4).toUpperCase();
  const team2Short = (match as any)?.team2ShortName || (match as any)?.team2ShortCode || team2Name.slice(0, 4).toUpperCase();

  // Match Series & Venue
  const seriesName = match?.tournamentName || (match as any)?.season || 'Rising Stars Challenger 2027';
  const venueText = match?.venue ? `${match.venue}${(match as any)?.city ? ', ' + (match as any).city : ''}` : 'Local Cricket Ground';

  // Innings extraction (merges match.innings and liveState properly)
  const inningsList: MatchInnings[] = useMemo(() => {
    const list: MatchInnings[] = [];
    if (match?.innings && Array.isArray(match.innings)) {
      list.push(...match.innings);
    }
    if (liveState && liveState.currentInningsNumber) {
      const idx = list.findIndex((i) => i.inningsNumber === liveState.currentInningsNumber);
      if (idx >= 0) {
        if (liveState.overs >= list[idx].overs) {
          list[idx] = {
            ...list[idx],
            totalRuns: liveState.totalRuns,
            wickets: liveState.wickets,
            overs: liveState.overs,
            runRate: liveState.currentRunRate || list[idx].runRate,
            battingPerformances: (liveState.inningsBatsmen && liveState.inningsBatsmen.length > 0) ? liveState.inningsBatsmen : list[idx].battingPerformances,
            bowlingPerformances: (liveState.inningsBowlers && liveState.inningsBowlers.length > 0) ? liveState.inningsBowlers : list[idx].bowlingPerformances,
            recentBalls: (liveState.recentOverBalls && liveState.recentOverBalls.length > 0) ? liveState.recentOverBalls : list[idx].recentBalls,
          };
        }
      } else {
        const liveInning: MatchInnings = {
          id: liveState.matchId,
          matchId: liveState.matchId,
          inningsNumber: liveState.currentInningsNumber,
          battingTeamId: liveState.battingTeamId || (liveState.currentInningsNumber === 1 ? match?.team1Id : match?.team2Id) || 1,
          battingTeamName: liveState.battingTeamName || (liveState.currentInningsNumber === 1 ? team1Name : team2Name),
          bowlingTeamId: liveState.bowlingTeamId || (liveState.currentInningsNumber === 1 ? match?.team2Id : match?.team1Id) || 2,
          bowlingTeamName: liveState.bowlingTeamName || (liveState.currentInningsNumber === 1 ? team2Name : team1Name),
          totalRuns: liveState.totalRuns || 0,
          wickets: liveState.wickets || 0,
          overs: liveState.overs || 0,
          extras: 0,
          byes: 0,
          legByes: 0,
          wides: 0,
          noBalls: 0,
          runRate: liveState.currentRunRate || 0,
          isCompleted: false,
          battingPerformances: liveState.inningsBatsmen || [],
          bowlingPerformances: liveState.inningsBowlers || [],
          recentBalls: liveState.recentOverBalls || [],
          partnerships: [],
        };
        list.push(liveInning);
      }
    }
    return list;
  }, [match, liveState, team1Name, team2Name]);

  // Selected Active Inning (strictly returns matching inning, or null if that inning hasn't started)
  const activeInning = useMemo(() => {
    return inningsList.find((inn) => inn.inningsNumber === selectedInningNumber) || null;
  }, [inningsList, selectedInningNumber]);

  // Scores Summary
  const isMatchLive = match?.status?.toLowerCase() === 'live';
  const isMatchCompleted = match?.status?.toLowerCase() === 'completed';

  const inning1 = inningsList.find((i) => i.inningsNumber === 1);
  const inning2 = inningsList.find((i) => i.inningsNumber === 2);

  const team1ScoreText = inning1
    ? `${inning1.totalRuns}/${inning1.wickets} (${inning1.overs})`
    : match?.team1Score !== undefined
    ? `${match.team1Score}/${match.team1Wickets ?? 0} (${match.team1Overs ?? 0})`
    : (liveState && liveState.battingTeamId === match?.team1Id)
    ? `${liveState.totalRuns}/${liveState.wickets} (${liveState.overs})`
    : '-';

  const team2ScoreText = inning2
    ? `${inning2.totalRuns}/${inning2.wickets} (${inning2.overs})`
    : match?.team2Score !== undefined && match.team2Score > 0
    ? `${match.team2Score}/${match.team2Wickets ?? 0} (${match.team2Overs ?? 0})`
    : (isMatchLive && liveState && (liveState.currentInningsNumber === 2 || liveState.battingTeamId === match?.team2Id))
    ? `${liveState.totalRuns}/${liveState.wickets} (${liveState.overs})`
    : 'Yet to bat';

  // Status Equation / Result line
  const matchResultLine = useMemo(() => {
    if (isMatchCompleted && match?.resultSummary) {
      return match.resultSummary;
    }
    if (isMatchLive) {
      if (liveState?.statusSummary) return liveState.statusSummary;
      if (liveState?.targetRuns && liveState.targetRuns > 0) {
        return `Target: ${liveState.targetRuns} • Need ${liveState.runsNeeded ?? 0} off ${liveState.ballsRemaining ?? 0} balls`;
      }
      return `${match?.team1Name || 'Batting team'} chose to bat • CRR: ${(liveState?.currentRunRate || 0).toFixed(2)}`;
    }
    return match?.resultSummary || 'Match Scheduled';
  }, [isMatchCompleted, isMatchLive, match, liveState]);

  // Player of the Match / Top Performer (100% Real API Data)
  const playerOfTheMatch = useMemo(() => {
    // 1. If backend specified playerOfMatchName
    const pomName = (match as any)?.playerOfMatchName;
    if (pomName) {
      // Find their stats in innings
      let statSummary = '';
      for (const inn of inningsList) {
        const bat = inn.battingPerformances?.find((b) => b.playerName.toLowerCase() === pomName.toLowerCase());
        const bowl = inn.bowlingPerformances?.find((b) => b.playerName.toLowerCase() === pomName.toLowerCase());
        if (bat) statSummary += `${bat.runs}(${bat.balls})`;
        if (bowl) statSummary += `${statSummary ? ' • ' : ''}${bowl.wickets}-${bowl.runsConceded}`;
      }
      return {
        name: pomName,
        stats: statSummary || 'Player of the Match',
        image: null,
      };
    }

    // 2. If live match or completed without tag: pick top performer from batting or bowling
    let topBatter: BattingPerformance | null = null;
    let topBowler: BowlingPerformance | null = null;

    for (const inn of inningsList) {
      for (const b of inn.battingPerformances || []) {
        if (!topBatter || b.runs > topBatter.runs) topBatter = b;
      }
      for (const bw of inn.bowlingPerformances || []) {
        if (!topBowler || bw.wickets > topBowler.wickets || (bw.wickets === topBowler.wickets && bw.runsConceded < topBowler.runsConceded)) {
          topBowler = bw;
        }
      }
    }

    if (topBatter && topBatter.runs > 0) {
      const bowlStat = topBowler && topBowler.wickets > 0 ? ` • ${topBowler.wickets}-${topBowler.runsConceded}` : '';
      return {
        name: topBatter.playerName,
        stats: `${topBatter.runs}(${topBatter.balls})${bowlStat}`,
        image: topBatter.playerImage || null,
      };
    }

    if (topBowler && topBowler.wickets > 0) {
      return {
        name: topBowler.playerName,
        stats: `${topBowler.wickets}/${topBowler.runsConceded} (${topBowler.overs} ov)`,
        image: topBowler.playerImage || null,
      };
    }

    return null;
  }, [match, inningsList]);

  // Dynamic Bowler Over Balls (0 to 5)
  const liveBowlerOverBalls = useMemo(() => {
    if (!liveState?.currentBowler?.overs) return 0;
    return Math.round((liveState.currentBowler.overs % 1) * 10);
  }, [liveState]);

  // Cleanly aggregate bowler spells so each bowler appears once with their bowled figures
  const uniqueBowlers = useMemo(() => {
    if (!activeInning?.bowlingPerformances) return [];
    const map = new Map<string, BowlingPerformance>();
    activeInning.bowlingPerformances.forEach((bw) => {
      const key = `${bw.playerId || bw.playerName}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { ...bw });
      } else {
        if (bw.overs > existing.overs) {
          map.set(key, { ...bw });
        }
      }
    });
    const list = Array.from(map.values());
    const bowled = list.filter((b) => b.overs > 0);
    return bowled.length > 0 ? bowled : list;
  }, [activeInning]);

  // Fall of wickets calculation from recent balls / dismissals
  const fallOfWickets = useMemo(() => {
    if (!activeInning?.battingPerformances) return [];
    return activeInning.battingPerformances.filter((b) => !b.isNotOut && b.dismissal && b.dismissal !== 'not out');
  }, [activeInning]);

  // Group deliveries by over for the 'Overs' Tab
  const oversGrouped = useMemo(() => {
    const balls = activeInning?.recentBalls || liveState?.recentOverBalls || [];
    const grouped: Record<number, BallByBall[]> = {};
    balls.forEach((b) => {
      const overNum = b.overNumber ?? 0;
      if (!grouped[overNum]) grouped[overNum] = [];
      grouped[overNum].push(b);
    });
    return Object.keys(grouped)
      .map(Number)
      .sort((a, b) => b - a)
      .map((overNum) => ({
        overNum,
        balls: grouped[overNum],
        totalRuns: grouped[overNum].reduce((sum, b) => sum + (b.runsScored ?? 0) + (b.extras ?? 0), 0),
        bowlerName: grouped[overNum][0]?.bowlerName || 'Bowler',
      }));
  }, [activeInning, liveState]);

  if (loading && !match) {
    return <AppLoader fullScreen message="Loading Match Center..." />;
  }

  return (
    <View style={[styles.screenRoot, { backgroundColor: PALETTE.bg }]}>
      <StatusBar barStyle="dark-content" />

      {/* ============================================================== */}
      {/* 1. TOP APP BAR                                                 */}
      {/* ============================================================== */}
      <View style={[styles.topNavBar, { paddingTop: Math.max(insets.top, 10) + 4 }]}>
        <View style={styles.topNavRow}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.navBackBtn}
            activeOpacity={0.7}
          >
            <AppIcon name="chevron-left" size={24} color={PALETTE.textPrimary} />
          </TouchableOpacity>

          <View style={styles.navTitleCol}>
            <AppText variant="h3" weight="900" color={PALETTE.textPrimary} numberOfLines={1} style={styles.matchTitleText}>
              {team1Name} vs {team2Name}
            </AppText>
            <AppText variant="caption" weight="600" color={PALETTE.textSecondary} numberOfLines={1} style={styles.seriesSubtitleText}>
              Series: <AppText weight="700" color={PALETTE.textPrimary}>{seriesName}</AppText> • Venue: {venueText}
            </AppText>
          </View>

          {isMatchLive && canScoreMatch(match) && (
            <TouchableOpacity
              onPress={() => navigation.navigate('LiveScorer', { matchId })}
              style={styles.scorerActionBtn}
              activeOpacity={0.8}
            >
              <AppIcon name="zap" size={14} color="#FFFFFF" style={{ marginRight: 3 }} />
              <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 11 }}>
                Scorer
              </AppText>
            </TouchableOpacity>
          )}
        </View>

        {/* ============================================================ */}
        {/* 2. CRICBUZZ-STYLE NAVIGATION TABS STRIP                     */}
        {/* ============================================================ */}
        <View style={styles.tabsStrip}>
          {(['Info', 'Live', 'Scorecard', 'Squads', 'Overs'] as CricbuzzTab[]).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tabButton, isActive && styles.tabButtonActive]}
                activeOpacity={0.75}
              >
                <AppText
                  variant="caption"
                  weight={isActive ? '900' : '700'}
                  color={isActive ? PALETTE.cricbuzzGreen : PALETTE.textSecondary}
                  style={styles.tabButtonText}
                >
                  {tab}
                </AppText>
                {isActive && <View style={styles.tabActiveUnderline} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ============================================================== */}
      {/* 3. SCROLLABLE FEED                                             */}
      {/* ============================================================== */}
      <ScrollView
        style={styles.scrollFeed}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            colors={[PALETTE.cricbuzzGreen, PALETTE.gold]}
            tintColor={PALETTE.cricbuzzGreen}
          />
        }
      >
        {/* ============================================================ */}
        {/* HEADER SUMMARY CARD (Directly matching Cricbuzz UI)          */}
        {/* ============================================================ */}
        <AppCard style={styles.summaryCard}>
          {/* Result / Status Line in Blue */}
          <AppText variant="body1" weight="800" color={PALETTE.blue} style={styles.matchResultText}>
            {matchResultLine}
          </AppText>

          {/* Teams & Scores */}
          <View style={styles.scoresBlock}>
            {/* Team 1 Score */}
            <View style={styles.teamScoreLine}>
              <AppText variant="h3" weight="900" color={PALETTE.textSecondary} style={styles.teamCodeText}>
                {team1Short}
              </AppText>
              <AppText variant="h3" weight="900" color={PALETTE.textPrimary} style={{ marginLeft: 14 }}>
                {team1ScoreText}
              </AppText>
            </View>

            {/* Team 2 Score */}
            <View style={[styles.teamScoreLine, { marginTop: 6 }]}>
              <AppText variant="h3" weight="900" color={PALETTE.textPrimary} style={styles.teamCodeText}>
                {team2Short}
              </AppText>
              <AppText variant="h3" weight="900" color={PALETTE.textPrimary} style={{ marginLeft: 14 }}>
                {team2ScoreText}
              </AppText>
            </View>
          </View>

          {/* PLAYER OF THE MATCH (Directly matching reference image) */}
          {playerOfTheMatch && (
            <View style={styles.potmContainer}>
              <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.potmHeading}>
                PLAYER OF THE MATCH
              </AppText>

              <View style={styles.potmRow}>
                {playerOfTheMatch.image ? (
                  <Image source={{ uri: playerOfTheMatch.image }} style={styles.potmAvatar} />
                ) : (
                  <View style={styles.potmAvatarFallback}>
                    <AppText variant="caption" weight="900" color={PALETTE.blueDark} style={{ fontSize: 16 }}>
                      {playerOfTheMatch.name.charAt(0).toUpperCase()}
                    </AppText>
                  </View>
                )}

                <View style={{ marginLeft: 12, flex: 1 }}>
                  <AppText variant="body1" weight="800" color={PALETTE.textPrimary}>
                    {playerOfTheMatch.name}
                  </AppText>
                  <AppText variant="caption" weight="700" color={PALETTE.textSecondary} style={{ marginTop: 2 }}>
                    {playerOfTheMatch.stats}
                  </AppText>
                </View>
              </View>
            </View>
          )}
        </AppCard>

        {/* ============================================================ */}
        {/* TAB 1: SCORECARD (100% REAL DATA - NO HARDCODED STATICS)     */}
        {/* ============================================================ */}
        {activeTab === 'Scorecard' && (
          <View style={styles.tabSection}>
            {/* Innings Switcher Tabs */}
            <View style={styles.inningsSwitchContainer}>
              <TouchableOpacity
                onPress={() => {
                  hasUserSelectedInningRef.current = true;
                  setSelectedInningNumber(1);
                }}
                style={[
                  styles.inningsSwitchBtn,
                  selectedInningNumber === 1 && styles.inningsSwitchBtnActive,
                ]}
                activeOpacity={0.8}
              >
                <AppText
                  variant="caption"
                  weight="900"
                  color={selectedInningNumber === 1 ? '#FFFFFF' : PALETTE.textSecondary}
                  style={{ fontSize: 11 }}
                >
                  1st Inn: {team1Short} ({inning1?.totalRuns ?? match?.team1Score ?? 0}/{inning1?.wickets ?? match?.team1Wickets ?? 0})
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  hasUserSelectedInningRef.current = true;
                  setSelectedInningNumber(2);
                }}
                style={[
                  styles.inningsSwitchBtn,
                  selectedInningNumber === 2 && styles.inningsSwitchBtnActive,
                ]}
                activeOpacity={0.8}
              >
                <AppText
                  variant="caption"
                  weight="900"
                  color={selectedInningNumber === 2 ? '#FFFFFF' : PALETTE.textSecondary}
                  style={{ fontSize: 11 }}
                >
                  2nd Inn: {team2Short} ({inning2 && (inning2.totalRuns > 0 || inning2.overs > 0) ? `${inning2.totalRuns}/${inning2.wickets}` : 'Yet to bat'})
                </AppText>
              </TouchableOpacity>
            </View>

            {/* Innings Content */}
            {activeInning && (activeInning.battingPerformances?.length > 0 || activeInning.totalRuns > 0) ? (
              <AppCard style={styles.tableCard}>
                {/* Batting Section Header */}
                <View style={styles.tableCardHeader}>
                  <AppText variant="body1" weight="900" color={PALETTE.textPrimary}>
                    {activeInning.battingTeamName || (selectedInningNumber === 1 ? team1Name : team2Name)} Batting
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.cricbuzzGreen}>
                    {activeInning.totalRuns}/{activeInning.wickets} ({activeInning.overs} ov)
                  </AppText>
                </View>

                {/* Batting Table Header */}
                <View style={styles.battingHeaderRow}>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={{ flex: 2.2 }}>
                    Batter
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>
                    R
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>
                    B
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>
                    4s
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>
                    6s
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colSR}>
                    SR
                  </AppText>
                </View>

                {/* Real Batting Rows */}
                {activeInning.battingPerformances && activeInning.battingPerformances.length > 0 ? (
                  activeInning.battingPerformances.map((batter, idx) => (
                    <View key={batter.id || idx} style={styles.battingRow}>
                      <View style={{ flex: 2.2 }}>
                        <AppText variant="body2" weight="800" color={PALETTE.textPrimary} numberOfLines={1}>
                          {batter.playerName}
                          {batter.isNotOut ? '*' : ''}
                        </AppText>
                        <AppText
                          variant="caption"
                          weight="600"
                          color={batter.isNotOut ? PALETTE.cricbuzzGreen : PALETTE.textSecondary}
                          style={{ fontSize: 10, marginTop: 1 }}
                        >
                          {batter.dismissal || (batter.isNotOut ? 'not out' : 'out')}
                        </AppText>
                      </View>

                      <AppText variant="body2" weight="900" color={PALETTE.textPrimary} style={styles.colStat}>
                        {batter.runs}
                      </AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textSecondary} style={styles.colStat}>
                        {batter.balls}
                      </AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textSecondary} style={styles.colStat}>
                        {batter.fours}
                      </AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textSecondary} style={styles.colStat}>
                        {batter.sixes}
                      </AppText>
                      <AppText variant="body2" weight="700" color={PALETTE.textPrimary} style={styles.colSR}>
                        {batter.strikeRate ? batter.strikeRate.toFixed(1) : batter.balls > 0 ? ((batter.runs / batter.balls) * 100).toFixed(1) : '0.0'}
                      </AppText>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                    <AppText variant="caption" color={PALETTE.textSecondary}>
                      No batting records recorded for this innings yet.
                    </AppText>
                  </View>
                )}

                {/* Real Extras Row */}
                <View style={styles.extrasLine}>
                  <AppText variant="caption" weight="800" color={PALETTE.textPrimary} style={{ flex: 1 }}>
                    Extras
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textPrimary}>
                    {activeInning.extras || 0}{' '}
                    <AppText variant="caption" color={PALETTE.textSecondary}>
                      (b {activeInning.byes || 0}, lb {activeInning.legByes || 0}, w {activeInning.wides || 0}, nb {activeInning.noBalls || 0})
                    </AppText>
                  </AppText>
                </View>

                {/* Real Total Row */}
                <View style={styles.totalLine}>
                  <AppText variant="body1" weight="900" color={PALETTE.textPrimary} style={{ flex: 1 }}>
                    Total
                  </AppText>
                  <AppText variant="body1" weight="900" color={PALETTE.textPrimary}>
                    {activeInning.totalRuns}/{activeInning.wickets}{' '}
                    <AppText variant="caption" weight="700" color={PALETTE.textSecondary}>
                      ({activeInning.overs} Ov, RR: {(activeInning.runRate || (activeInning.overs > 0 ? activeInning.totalRuns / activeInning.overs : 0)).toFixed(2)})
                    </AppText>
                  </AppText>
                </View>

                {/* Fall of Wickets */}
                {fallOfWickets.length > 0 && (
                  <View style={styles.fowSection}>
                    <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={{ marginBottom: 4 }}>
                      FALL OF WICKETS
                    </AppText>
                    <View style={styles.fowWrap}>
                      {fallOfWickets.map((w, idx) => (
                        <AppText key={w.id || idx} variant="caption" weight="700" color={PALETTE.textPrimary} style={styles.fowItem}>
                          {idx + 1}-{w.runs} ({w.playerName})
                          {idx < fallOfWickets.length - 1 ? ' • ' : ''}
                        </AppText>
                      ))}
                    </View>
                  </View>
                )}

                {/* Bowling Table Header */}
                <View style={[styles.tableCardHeader, { marginTop: 18, borderTopWidth: 1, borderTopColor: PALETTE.border, paddingTop: 14 }]}>
                  <AppText variant="body1" weight="900" color={PALETTE.textPrimary}>
                    Bowling
                  </AppText>
                </View>

                <View style={styles.bowlingHeaderRow}>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={{ flex: 2.2 }}>
                    Bowler
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>
                    O
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>
                    M
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>
                    R
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>
                    W
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colSR}>
                    ECO
                  </AppText>
                </View>

                {/* Real Bowling Rows */}
                {uniqueBowlers.length > 0 ? (
                  uniqueBowlers.map((bowler, idx) => (
                    <View key={bowler.id || idx} style={styles.bowlingRow}>
                      <AppText variant="body2" weight="800" color={PALETTE.textPrimary} numberOfLines={1} style={{ flex: 2.2 }}>
                        {bowler.playerName}
                      </AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textSecondary} style={styles.colStat}>
                        {bowler.overs}
                      </AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textSecondary} style={styles.colStat}>
                        {bowler.maidens}
                      </AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textSecondary} style={styles.colStat}>
                        {bowler.runsConceded}
                      </AppText>
                      <AppText variant="body2" weight="900" color={PALETTE.cricbuzzGreen} style={styles.colStat}>
                        {bowler.wickets}
                      </AppText>
                      <AppText variant="body2" weight="700" color={PALETTE.textPrimary} style={styles.colSR}>
                        {bowler.economyRate ? bowler.economyRate.toFixed(1) : bowler.overs > 0 ? (bowler.runsConceded / bowler.overs).toFixed(1) : '0.0'}
                      </AppText>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                    <AppText variant="caption" color={PALETTE.textSecondary}>
                      No bowling records recorded for this innings yet.
                    </AppText>
                  </View>
                )}
              </AppCard>
            ) : selectedInningNumber === 2 ? (
              /* 2nd INNINGS: YET TO BAT / COMMENCE */
              <AppCard style={styles.tableCard}>
                <View style={styles.tableCardHeader}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="body1" weight="900" color={PALETTE.textPrimary}>
                      {team2Name} Batting (2nd Innings)
                    </AppText>
                    <AppText variant="caption" weight="700" color={PALETTE.blue} style={{ marginTop: 2 }}>
                      Target: {inning1 ? inning1.totalRuns + 1 : match?.team1Score !== undefined ? match.team1Score + 1 : '-'} runs to win
                    </AppText>
                  </View>
                  <Badge label="YET TO BAT" color={PALETTE.gold} variant="subtle" size="sm" />
                </View>

                {/* Batting Lineup Header */}
                <View style={styles.battingHeaderRow}>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={{ flex: 2.2 }}>
                    Batter
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>R</AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>B</AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>4s</AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colStat}>6s</AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={styles.colSR}>SR</AppText>
                </View>

                {team2Squad.length > 0 ? (
                  team2Squad.map((player, idx) => (
                    <View key={player.id || idx} style={styles.battingRow}>
                      <View style={{ flex: 2.2 }}>
                        <AppText variant="body2" weight="800" color={PALETTE.textPrimary} numberOfLines={1}>
                          {player.playerName}
                          {player.isCaptain ? ' (C)' : player.isViceCaptain ? ' (VC)' : ''}
                        </AppText>
                        <AppText variant="caption" weight="600" color={PALETTE.textMuted} style={{ fontSize: 10, marginTop: 1 }}>
                          yet to bat
                        </AppText>
                      </View>
                      <AppText variant="body2" weight="600" color={PALETTE.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textMuted} style={styles.colSR}>-</AppText>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                    <AppText variant="body2" weight="700" color={PALETTE.textSecondary}>
                      {team2Name} has not started batting yet.
                    </AppText>
                    <AppText variant="caption" color={PALETTE.textMuted} style={{ marginTop: 4 }}>
                      Detailed scorecard will populate dynamically once 2nd innings begins.
                    </AppText>
                  </View>
                )}

                <View style={[styles.extrasLine, { borderTopWidth: 1, borderTopColor: PALETTE.borderLight }]}>
                  <AppText variant="caption" weight="800" color={PALETTE.textSecondary}>
                    Match Equation:
                  </AppText>
                  <AppText variant="caption" weight="800" color={PALETTE.blue}>
                    {team2Name} need {inning1 ? inning1.totalRuns + 1 : match?.team1Score !== undefined ? match.team1Score + 1 : '-'} runs to win
                  </AppText>
                </View>
              </AppCard>
            ) : (
              /* 1st INNINGS: YET TO COMMENCE */
              <AppCard style={styles.tableCard}>
                <View style={styles.tableCardHeader}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="body1" weight="900" color={PALETTE.textPrimary}>
                      {team1Name} Batting (1st Innings)
                    </AppText>
                    <AppText variant="caption" weight="700" color={PALETTE.textSecondary} style={{ marginTop: 2 }}>
                      Match Scheduled • Play commences shortly
                    </AppText>
                  </View>
                  <Badge label="UPCOMING" color={PALETTE.blue} variant="subtle" size="sm" />
                </View>

                {team1Squad.length > 0 ? (
                  team1Squad.map((player, idx) => (
                    <View key={player.id || idx} style={styles.battingRow}>
                      <View style={{ flex: 2.2 }}>
                        <AppText variant="body2" weight="800" color={PALETTE.textPrimary} numberOfLines={1}>
                          {player.playerName}
                          {player.isCaptain ? ' (C)' : player.isViceCaptain ? ' (VC)' : ''}
                        </AppText>
                        <AppText variant="caption" weight="600" color={PALETTE.textMuted} style={{ fontSize: 10, marginTop: 1 }}>
                          yet to bat
                        </AppText>
                      </View>
                      <AppText variant="body2" weight="600" color={PALETTE.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={PALETTE.textMuted} style={styles.colSR}>-</AppText>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                    <AppIcon name="clock" size={28} color={PALETTE.textMuted} />
                    <AppText variant="body2" weight="700" color={PALETTE.textSecondary} style={{ marginTop: 6 }}>
                      Innings Has Not Commenced
                    </AppText>
                    <AppText variant="caption" color={PALETTE.textMuted} style={{ textAlign: 'center', marginTop: 4 }}>
                      Detailed ball-by-ball scorecards will populate dynamically once play begins.
                    </AppText>
                  </View>
                )}
              </AppCard>
            )}
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 2: LIVE CENTER                                           */}
        {/* ============================================================ */}
        {activeTab === 'Live' && (
          <View style={styles.tabSection}>
            {/* Live On-Crease Striker & Non-Striker Card */}
            <AppCard style={styles.livePitchCard}>
              <View style={styles.liveCardHeader}>
                <AppText variant="body1" weight="900" color={PALETTE.textPrimary}>
                  On Pitch Action
                </AppText>
                <Badge label="ACTIVE CREASE" color={PALETTE.cricbuzzGreen} variant="subtle" size="sm" />
              </View>

              {/* Striker */}
              {liveState?.striker && (
                <View style={styles.pitchPlayerLine}>
                  <AppText variant="body2" weight="900" color={PALETTE.cricbuzzGreen} style={{ marginRight: 6 }}>
                    ▶
                  </AppText>
                  <View style={{ flex: 1 }}>
                    <AppText variant="body2" weight="900" color={PALETTE.textPrimary}>
                      {liveState.striker.playerName}*
                    </AppText>
                    <AppText variant="caption" color={PALETTE.textSecondary}>
                      Striker • 4s: {liveState.striker.fours} • 6s: {liveState.striker.sixes}
                    </AppText>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <AppText variant="body1" weight="900" color={PALETTE.textPrimary}>
                      {liveState.striker.runs}
                      <AppText variant="caption" color={PALETTE.textSecondary}> ({liveState.striker.balls})</AppText>
                    </AppText>
                    <AppText variant="caption" weight="700" color={PALETTE.textMuted}>
                      SR: {liveState.striker.strikeRate ? liveState.striker.strikeRate.toFixed(1) : '0.0'}
                    </AppText>
                  </View>
                </View>
              )}

              {/* Non-Striker */}
              {liveState?.nonStriker && (
                <View style={[styles.pitchPlayerLine, { borderTopWidth: 0.5, borderTopColor: PALETTE.borderLight, paddingTop: 8 }]}>
                  <AppText variant="body2" weight="900" color="transparent" style={{ marginRight: 6 }}>
                    ▶
                  </AppText>
                  <View style={{ flex: 1 }}>
                    <AppText variant="body2" weight="800" color={PALETTE.textPrimary}>
                      {liveState.nonStriker.playerName}
                    </AppText>
                    <AppText variant="caption" color={PALETTE.textSecondary}>
                      Non-Striker • 4s: {liveState.nonStriker.fours} • 6s: {liveState.nonStriker.sixes}
                    </AppText>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <AppText variant="body1" weight="800" color={PALETTE.textSecondary}>
                      {liveState.nonStriker.runs}
                      <AppText variant="caption" color={PALETTE.textSecondary}> ({liveState.nonStriker.balls})</AppText>
                    </AppText>
                    <AppText variant="caption" weight="700" color={PALETTE.textMuted}>
                      SR: {liveState.nonStriker.strikeRate ? liveState.nonStriker.strikeRate.toFixed(1) : '0.0'}
                    </AppText>
                  </View>
                </View>
              )}

              {/* Current Bowler */}
              {liveState?.currentBowler && (
                <View style={[styles.pitchPlayerLine, { borderTopWidth: 1, borderTopColor: PALETTE.border, paddingTop: 10, marginTop: 4 }]}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="body2" weight="900" color={PALETTE.textPrimary}>
                      {liveState.currentBowler.playerName}
                    </AppText>
                    <AppText variant="caption" color={PALETTE.textSecondary}>
                      Current Bowler • Econ: {liveState.currentBowler.economyRate?.toFixed(1) || '0.0'}
                    </AppText>
                    {/* Bowler Dots in Over */}
                    <View style={styles.bowlerDotsRow}>
                      {[0, 1, 2, 3, 4, 5].map((ballIdx) => (
                        <View
                          key={ballIdx}
                          style={[
                            styles.bowlerDot,
                            {
                              backgroundColor:
                                ballIdx < liveBowlerOverBalls ? PALETTE.cricbuzzGreen : PALETTE.border,
                            },
                          ]}
                        />
                      ))}
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <AppText variant="h3" weight="900" color={PALETTE.cricbuzzGreen}>
                      {liveState.currentBowler.wickets}/{liveState.currentBowler.runsConceded}
                    </AppText>
                    <AppText variant="caption" weight="700" color={PALETTE.textSecondary}>
                      {liveState.currentBowler.overs} ov
                    </AppText>
                  </View>
                </View>
              )}

              {/* Graceful state if match is in break or waiting */}
              {!liveState?.striker && !liveState?.currentBowler && (
                <View style={{ paddingVertical: 18, alignItems: 'center' }}>
                  <AppIcon name="activity" size={28} color={PALETTE.cricbuzzGreen} />
                  <AppText variant="body2" weight="800" color={PALETTE.textPrimary} style={{ marginTop: 8 }}>
                    {isMatchCompleted ? 'Match Completed' : 'Live Match Center'}
                  </AppText>
                  <AppText variant="caption" color={PALETTE.textSecondary} style={{ textAlign: 'center', marginTop: 4 }}>
                    {matchResultLine}
                  </AppText>
                </View>
              )}
            </AppCard>

            {/* Live Deliveries (This Over) */}
            {liveState?.recentOverBalls && liveState.recentOverBalls.length > 0 && (
              <AppCard style={styles.overCard}>
                <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={{ marginBottom: 8 }}>
                  RECENT DELIVERIES (THIS OVER)
                </AppText>
                <View style={styles.ballsRow}>
                  {liveState.recentOverBalls.slice(-6).map((ball, idx) => {
                    const isWicket = ball.isWicket;
                    const runs = ball.runsScored ?? 0;
                    const isSix = runs === 6;
                    const isFour = runs === 4;

                    let bg = PALETTE.cardMuted;
                    let textClr = PALETTE.textPrimary;
                    if (isWicket) {
                      bg = PALETTE.red;
                      textClr = '#FFFFFF';
                    } else if (isSix) {
                      bg = PALETTE.purple;
                      textClr = '#FFFFFF';
                    } else if (isFour) {
                      bg = PALETTE.cricbuzzGreen;
                      textClr = '#FFFFFF';
                    }

                    return (
                      <View key={idx} style={[styles.ballCircle, { backgroundColor: bg }]}>
                        <AppText variant="caption" weight="900" color={textClr}>
                          {isWicket ? 'W' : ball.ballDisplay || `${runs}`}
                        </AppText>
                      </View>
                    );
                  })}
                </View>
              </AppCard>
            )}

            {/* Quick Switch to Full Scorecard */}
            <TouchableOpacity
              onPress={() => setActiveTab('Scorecard')}
              style={styles.viewScorecardFromLiveBtn}
              activeOpacity={0.8}
            >
              <AppIcon name="file-text" size={16} color={PALETTE.cricbuzzGreen} style={{ marginRight: 6 }} />
              <AppText variant="body2" weight="900" color={PALETTE.cricbuzzGreen}>
                View Full Scorecard
              </AppText>
              <AppIcon name="chevron-right" size={18} color={PALETTE.cricbuzzGreen} style={{ marginLeft: 4 }} />
            </TouchableOpacity>
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 3: INFO                                                  */}
        {/* ============================================================ */}
        {activeTab === 'Info' && (
          <View style={styles.tabSection}>
            <AppCard style={styles.infoCard}>
              <AppText variant="h3" weight="900" color={PALETTE.textPrimary} style={{ marginBottom: 14 }}>
                Match Information
              </AppText>

              <View style={styles.infoRow}>
                <AppText variant="body2" weight="700" color={PALETTE.textSecondary} style={styles.infoLabel}>
                  Match
                </AppText>
                <AppText variant="body2" weight="800" color={PALETTE.textPrimary} style={styles.infoValue}>
                  {(match as any)?.matchNumber ? `Match ${(match as any).matchNumber}` : `Match #${match?.id}`}, {match?.matchType || '20 Overs'}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="body2" weight="700" color={PALETTE.textSecondary} style={styles.infoLabel}>
                  Series
                </AppText>
                <AppText variant="body2" weight="800" color={PALETTE.textPrimary} style={styles.infoValue}>
                  {seriesName}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="body2" weight="700" color={PALETTE.textSecondary} style={styles.infoLabel}>
                  Date & Time
                </AppText>
                <AppText variant="body2" weight="800" color={PALETTE.textPrimary} style={styles.infoValue}>
                  {match?.matchDate ? formatDate(match.matchDate) : 'Today'}
                  {(match as any)?.startTime ? ` • ${(match as any).startTime.slice(0, 5)}` : ''}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="body2" weight="700" color={PALETTE.textSecondary} style={styles.infoLabel}>
                  Toss
                </AppText>
                <AppText variant="body2" weight="800" color={PALETTE.textPrimary} style={styles.infoValue}>
                  {(match as any)?.tossWinnerName || team1Name} won the toss & opted to {match?.tossDecision || 'Bat'}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="body2" weight="700" color={PALETTE.textSecondary} style={styles.infoLabel}>
                  Venue
                </AppText>
                <AppText variant="body2" weight="800" color={PALETTE.textPrimary} style={styles.infoValue}>
                  {venueText}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="body2" weight="700" color={PALETTE.textSecondary} style={styles.infoLabel}>
                  Status
                </AppText>
                <AppText variant="body2" weight="800" color={isMatchLive ? PALETTE.red : PALETTE.cricbuzzGreen} style={styles.infoValue}>
                  {match?.status?.toUpperCase() || 'SCHEDULED'}
                </AppText>
              </View>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <AppText variant="body2" weight="700" color={PALETTE.textSecondary} style={styles.infoLabel}>
                  Match Officials
                </AppText>
                <AppText variant="body2" weight="800" color={PALETTE.textPrimary} style={styles.infoValue}>
                  {(match as any)?.createdByUserName || 'Master Cricket Official'}
                </AppText>
              </View>
            </AppCard>
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 4: SQUADS                                                */}
        {/* ============================================================ */}
        {activeTab === 'Squads' && (
          <View style={styles.tabSection}>
            <AppCard style={styles.squadCard}>
              <AppText variant="h3" weight="900" color={PALETTE.textPrimary} style={{ marginBottom: 12 }}>
                {team1Name} Playing Squad
              </AppText>

              {team1Squad.length > 0 ? (
                team1Squad.map((member) => (
                  <View key={member.id} style={styles.squadMemberRow}>
                    <View style={styles.squadAvatarBox}>
                      <AppText variant="caption" weight="900" color={PALETTE.blueDark}>
                        {member.playerName?.charAt(0) || 'P'}
                      </AppText>
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <AppText variant="body2" weight="800" color={PALETTE.textPrimary}>
                        {member.playerName}
                        {member.isCaptain ? ' (C)' : member.isViceCaptain ? ' (VC)' : ''}
                      </AppText>
                      <AppText variant="caption" color={PALETTE.textSecondary}>
                        {member.country} • {member.isOverseas ? 'Overseas' : 'Domestic'}
                      </AppText>
                    </View>
                  </View>
                ))
              ) : (
                <View style={{ paddingVertical: 12 }}>
                  <AppText variant="caption" color={PALETTE.textSecondary}>
                    Playing XI registered on scorecard.
                  </AppText>
                </View>
              )}

              <View style={{ marginTop: 20, borderTopWidth: 1, borderTopColor: PALETTE.border, paddingTop: 14 }}>
                <AppText variant="h3" weight="900" color={PALETTE.textPrimary} style={{ marginBottom: 12 }}>
                  {team2Name} Playing Squad
                </AppText>

                {team2Squad.length > 0 ? (
                  team2Squad.map((member) => (
                    <View key={member.id} style={styles.squadMemberRow}>
                      <View style={[styles.squadAvatarBox, { backgroundColor: PALETTE.goldMuted, borderColor: PALETTE.goldBorder }]}>
                        <AppText variant="caption" weight="900" color={PALETTE.gold}>
                          {member.playerName?.charAt(0) || 'P'}
                        </AppText>
                      </View>
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <AppText variant="body2" weight="800" color={PALETTE.textPrimary}>
                          {member.playerName}
                          {member.isCaptain ? ' (C)' : member.isViceCaptain ? ' (VC)' : ''}
                        </AppText>
                        <AppText variant="caption" color={PALETTE.textSecondary}>
                          {member.country} • {member.isOverseas ? 'Overseas' : 'Domestic'}
                        </AppText>
                      </View>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 12 }}>
                    <AppText variant="caption" color={PALETTE.textSecondary}>
                      Playing XI registered on scorecard.
                    </AppText>
                  </View>
                )}
              </View>
            </AppCard>
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 5: OVERS                                                 */}
        {/* ============================================================ */}
        {activeTab === 'Overs' && (
          <View style={styles.tabSection}>
            {oversGrouped.length > 0 ? (
              oversGrouped.map((overItem) => (
                <AppCard key={overItem.overNum} style={styles.overGroupCard}>
                  <View style={styles.overGroupHeader}>
                    <View>
                      <AppText variant="body1" weight="900" color={PALETTE.textPrimary}>
                        Over {overItem.overNum + 1}
                      </AppText>
                      <AppText variant="caption" weight="600" color={PALETTE.textSecondary}>
                        Bowled by {overItem.bowlerName}
                      </AppText>
                    </View>
                    <AppText variant="h3" weight="900" color={PALETTE.cricbuzzGreen}>
                      {overItem.totalRuns} Runs
                    </AppText>
                  </View>

                  <View style={styles.ballsRow}>
                    {overItem.balls.map((b, idx) => {
                      const isW = b.isWicket;
                      const runs = b.runsScored ?? 0;
                      let bg = PALETTE.cardMuted;
                      let tc = PALETTE.textPrimary;
                      if (isW) {
                        bg = PALETTE.red;
                        tc = '#FFFFFF';
                      } else if (runs === 6) {
                        bg = PALETTE.purple;
                        tc = '#FFFFFF';
                      } else if (runs === 4) {
                        bg = PALETTE.cricbuzzGreen;
                        tc = '#FFFFFF';
                      }
                      return (
                        <View key={b.id || idx} style={[styles.ballCircle, { backgroundColor: bg }]}>
                          <AppText variant="caption" weight="900" color={tc}>
                            {isW ? 'W' : b.ballDisplay || `${runs}`}
                          </AppText>
                        </View>
                      );
                    })}
                  </View>
                </AppCard>
              ))
            ) : (
              <AppCard style={styles.emptyInningCard}>
                <AppIcon name="clock" size={32} color={PALETTE.textMuted} />
                <AppText variant="body1" weight="800" color={PALETTE.textPrimary} style={{ marginTop: 8 }}>
                  No Overs Bowled Yet
                </AppText>
                <AppText variant="caption" color={PALETTE.textSecondary} style={{ textAlign: 'center', marginTop: 4 }}>
                  Ball breakdown per over will be logged here in real-time.
                </AppText>
              </AppCard>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
  },
  topNavBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
    ...shadows.sm,
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  navBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PALETTE.cardMuted,
    marginRight: 10,
  },
  navTitleCol: {
    flex: 1,
  },
  matchTitleText: {
    fontSize: 17,
    letterSpacing: -0.3,
  },
  seriesSubtitleText: {
    fontSize: 11,
    marginTop: 1,
  },
  scorerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PALETTE.cricbuzzGreen,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginLeft: 8,
  },

  // Cricbuzz Tab Strip
  tabsStrip: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    borderTopWidth: 0.5,
    borderTopColor: PALETTE.borderLight,
  },
  tabButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonActive: {},
  tabButtonText: {
    fontSize: 13,
  },
  tabActiveUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 12,
    right: 12,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: PALETTE.cricbuzzGreen,
  },

  // Scroll Content
  scrollFeed: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
  },

  // Summary Card (from Cricbuzz image)
  summaryCard: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 16,
    marginBottom: 14,
    ...shadows.sm,
  },
  matchResultText: {
    fontSize: 15,
    marginBottom: 12,
  },
  scoresBlock: {
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.borderLight,
    paddingBottom: 14,
  },
  teamScoreLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamCodeText: {
    width: 70,
  },

  // Player of the Match Card (from image)
  potmContainer: {
    paddingTop: 14,
  },
  potmHeading: {
    fontSize: 11,
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  potmRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  potmAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: PALETTE.cardMuted,
  },
  potmAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: PALETTE.blueMuted,
    borderWidth: 1,
    borderColor: PALETTE.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Scorecard Section
  tabSection: {
    marginBottom: 16,
  },
  inningsSwitchContainer: {
    flexDirection: 'row',
    backgroundColor: PALETTE.border,
    borderRadius: 10,
    padding: 3,
    marginBottom: 12,
  },
  inningsSwitchBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  inningsSwitchBtnActive: {
    backgroundColor: PALETTE.cricbuzzGreen,
  },

  tableCard: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    ...shadows.sm,
  },
  tableCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  battingHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
    backgroundColor: PALETTE.cardMuted,
    paddingHorizontal: 6,
    borderRadius: 6,
    marginBottom: 4,
  },
  bowlingHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
    backgroundColor: PALETTE.cardMuted,
    paddingHorizontal: 6,
    borderRadius: 6,
    marginBottom: 4,
  },
  colStat: {
    width: 30,
    textAlign: 'center',
  },
  colSR: {
    width: 44,
    textAlign: 'right',
  },
  battingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: PALETTE.borderLight,
    paddingHorizontal: 6,
  },
  bowlingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: PALETTE.borderLight,
    paddingHorizontal: 6,
  },
  extrasLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: PALETTE.border,
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 6,
    backgroundColor: PALETTE.cardMuted,
    borderRadius: 8,
    marginTop: 6,
  },
  fowSection: {
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderTopWidth: 0.5,
    borderTopColor: PALETTE.borderLight,
    marginTop: 8,
  },
  fowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  fowItem: {
    fontSize: 11,
  },
  emptyInningCard: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Live Tab Styles
  livePitchCard: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    marginBottom: 12,
    ...shadows.sm,
  },
  liveCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pitchPlayerLine: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  bowlerDotsRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 4,
  },
  bowlerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  overCard: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    marginBottom: 12,
    ...shadows.sm,
  },
  ballsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ballCircle: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Info Tab Styles
  infoCard: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 16,
    ...shadows.sm,
  },
  infoRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: PALETTE.borderLight,
  },
  infoLabel: {
    width: 110,
  },
  infoValue: {
    flex: 1,
  },

  // Squad Tab Styles
  squadCard: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 16,
    ...shadows.sm,
  },
  squadMemberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: PALETTE.borderLight,
  },
  squadAvatarBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: PALETTE.blueMuted,
    borderWidth: 1,
    borderColor: PALETTE.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Overs Tab Styles
  overGroupCard: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    marginBottom: 10,
    ...shadows.sm,
  },
  overGroupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  viewScorecardFromLiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PALETTE.cardBg,
    borderWidth: 1,
    borderColor: PALETTE.greenBorder,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 10,
    ...shadows.sm,
  },
});
