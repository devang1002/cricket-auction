import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppLoader,
  AppIcon,
} from '../../components';
import { matchService } from '../../services/api/matchService';
import {
  MatchFixture,
  LiveMatchState,
  MatchInnings,
} from '../../types';

type ScorecardTab = 'Live' | 'Scorecard' | 'Overs' | 'Info';

const PALETTE = {
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  cardMuted: '#F1F5F9',
  border: '#E2E8F0',
  cricbuzzGreen: '#2563EB',
  greenDark: '#1D4ED8',
  greenMuted: '#EFF6FF',
  greenBorder: '#BFDBFE',
  gold: '#2563EB',
  blue: '#2563EB',
  red: '#EF4444',
  redMuted: '#FEF2F2',
  purple: '#1E293B',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
};

export const GuestScorecardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<ScorecardTab>('Live');
  const [selectedInningNumber, setSelectedInningNumber] = useState<number>(1);
  const [match, setMatch] = useState<(MatchFixture & { innings?: MatchInnings[] }) | null>(null);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);
  const [allMatches, setAllMatches] = useState<MatchFixture[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const pollIntervalRef = useRef<any>(null);

  // 1. Fetch available matches
  const loadMatchesList = useCallback(async () => {
    try {
      const res = await matchService.getMatches({});
      if (res.success && res.data && res.data.length > 0) {
        setAllMatches(res.data);
        const liveMatch = res.data.find((m) => m.status?.toLowerCase() === 'live' || (m as any).isLive);
        const target = liveMatch || res.data[0];
        if (target && !selectedMatchId) {
          setSelectedMatchId(target.id);
        }
      }
    } catch (err) {
      console.warn('Error loading matches list:', err);
    }
  }, [selectedMatchId]);

  // 2. Fetch specific match details
  const loadMatchData = useCallback(async () => {
    if (!selectedMatchId) return;
    try {
      const [matchRes, liveRes] = await Promise.all([
        matchService.getMatchById(selectedMatchId).catch(() => ({ success: false, data: null })),
        matchService.getLiveState(selectedMatchId).catch(() => ({ success: false, data: null })),
      ]);

      if (matchRes.success && matchRes.data) {
        setMatch(matchRes.data);
      }
      if (liveRes.success && liveRes.data) {
        setLiveState(liveRes.data);
        if (liveRes.data.currentInningsNumber) {
          setSelectedInningNumber(liveRes.data.currentInningsNumber);
        }
      }
    } catch (err) {
      console.warn('Error loading match details:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedMatchId]);

  useEffect(() => {
    loadMatchesList();
  }, [loadMatchesList]);

  useEffect(() => {
    if (selectedMatchId) {
      loadMatchData();
      pollIntervalRef.current = setInterval(() => {
        loadMatchData();
      }, 5000);
      return () => {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      };
    }
  }, [selectedMatchId, loadMatchData]);

  // Names & Details
  const team1Name = match?.team1Name || liveState?.battingTeamName || 'Team 1';
  const team2Name = match?.team2Name || liveState?.bowlingTeamName || 'Team 2';
  const team1Short = (match as any)?.team1ShortName || (match as any)?.team1ShortCode || team1Name.slice(0, 4).toUpperCase();
  const team2Short = (match as any)?.team2ShortName || (match as any)?.team2ShortCode || team2Name.slice(0, 4).toUpperCase();
  const seriesName = match?.tournamentName || 'T20 Championship';
  const venueText = match?.venue || 'Cricket Stadium';

  const isMatchLive = match?.status?.toLowerCase() === 'live';

  const matchResultLine = useMemo(() => {
    if (match?.resultSummary) return match.resultSummary;
    if (liveState?.statusSummary) return liveState.statusSummary;
    if (isMatchLive) {
      return `${liveState?.battingTeamName || team1Name} is batting • Innings ${liveState?.currentInningsNumber || 1}`;
    }
    return match?.status ? `Match ${match.status}` : 'Match In Progress';
  }, [match, liveState, isMatchLive, team1Name]);

  // Innings list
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

  // Selected Active Inning
  const activeInning = useMemo(() => {
    return inningsList.find((inn) => inn.inningsNumber === selectedInningNumber) || inningsList[0] || null;
  }, [inningsList, selectedInningNumber]);

  const inning1 = inningsList.find((i) => i.inningsNumber === 1);
  const inning2 = inningsList.find((i) => i.inningsNumber === 2);

  const isMatchCompleted = match?.status?.toLowerCase() === 'completed';

  // Toss determination
  const tossWinnerTeamName = useMemo(() => {
    if ((match as any)?.tossWinnerName) return (match as any).tossWinnerName;
    if (match?.tossWinnerId) {
      if (match.tossWinnerId === match.team1Id) return team1Name;
      if (match.tossWinnerId === match.team2Id) return team2Name;
    }
    return team1Name;
  }, [match, team1Name, team2Name]);

  const tossDecisionText = useMemo(() => {
    const dec = match?.tossDecision ? match.tossDecision.toLowerCase() : 'bat';
    return dec === 'bowl' || dec === 'field' ? 'Bowl' : 'Bat';
  }, [match?.tossDecision]);

  // Determine which team bats 1st and 2nd innings
  const inning1BattingTeamName = useMemo(() => {
    if (inning1?.battingTeamName) return inning1.battingTeamName;
    if (inning1?.battingTeamId) {
      return inning1.battingTeamId === match?.team2Id ? team2Name : team1Name;
    }
    if (match?.tossWinnerId) {
      const tossWinnerIsTeam1 = match.tossWinnerId === match.team1Id;
      const optedToBat = tossDecisionText === 'Bat';
      return (tossWinnerIsTeam1 ? optedToBat : !optedToBat) ? team1Name : team2Name;
    }
    return team1Name;
  }, [inning1, match, team1Name, team2Name, tossDecisionText]);

  const inning2BattingTeamName = useMemo(() => {
    if (inning2?.battingTeamName) return inning2.battingTeamName;
    if (inning2?.battingTeamId) {
      return inning2.battingTeamId === match?.team1Id ? team1Name : team2Name;
    }
    return inning1BattingTeamName === team1Name ? team2Name : team1Name;
  }, [inning2, inning1BattingTeamName, team1Name, team2Name]);

  // Scores correctly mapped to each team
  const team1ScoreText = useMemo(() => {
    const isTeam1BattingLive = liveState && (
      liveState.battingTeamId === match?.team1Id ||
      (!liveState.battingTeamId && (
        (liveState.currentInningsNumber === 1 && inning1BattingTeamName === team1Name) ||
        (liveState.currentInningsNumber === 2 && inning2BattingTeamName === team1Name)
      ))
    );
    if (isTeam1BattingLive) {
      return `${liveState.totalRuns}/${liveState.wickets} (${liveState.overs} ov)`;
    }

    const t1Inning = inningsList.find((i) =>
      i.battingTeamId === match?.team1Id ||
      (i.inningsNumber === 1 && inning1BattingTeamName === team1Name) ||
      (i.inningsNumber === 2 && inning2BattingTeamName === team1Name)
    );
    if (t1Inning && (t1Inning.totalRuns > 0 || t1Inning.overs > 0 || t1Inning.isCompleted)) {
      return `${t1Inning.totalRuns}/${t1Inning.wickets} (${t1Inning.overs} ov)`;
    }

    if (match?.team1Score !== undefined && match.team1Score !== null && (match.team1Score > 0 || (match.team1Overs ?? 0) > 0)) {
      return `${match.team1Score}/${match.team1Wickets ?? 0} (${match.team1Overs ?? 0} ov)`;
    }

    if (isMatchLive && liveState?.currentInningsNumber === 1 && inning1BattingTeamName !== team1Name) {
      return 'Yet to bat';
    }

    return '-';
  }, [liveState, match, inningsList, inning1BattingTeamName, inning2BattingTeamName, team1Name, isMatchLive]);

  const team2ScoreText = useMemo(() => {
    const isTeam2BattingLive = liveState && (
      liveState.battingTeamId === match?.team2Id ||
      (!liveState.battingTeamId && (
        (liveState.currentInningsNumber === 1 && inning1BattingTeamName === team2Name) ||
        (liveState.currentInningsNumber === 2 && inning2BattingTeamName === team2Name)
      ))
    );
    if (isTeam2BattingLive) {
      return `${liveState.totalRuns}/${liveState.wickets} (${liveState.overs} ov)`;
    }

    const t2Inning = inningsList.find((i) =>
      i.battingTeamId === match?.team2Id ||
      (i.inningsNumber === 1 && inning1BattingTeamName === team2Name) ||
      (i.inningsNumber === 2 && inning2BattingTeamName === team2Name)
    );
    if (t2Inning && (t2Inning.totalRuns > 0 || t2Inning.overs > 0 || t2Inning.isCompleted)) {
      return `${t2Inning.totalRuns}/${t2Inning.wickets} (${t2Inning.overs} ov)`;
    }

    if (match?.team2Score !== undefined && match.team2Score !== null && (match.team2Score > 0 || (match.team2Overs ?? 0) > 0)) {
      return `${match.team2Score}/${match.team2Wickets ?? 0} (${match.team2Overs ?? 0} ov)`;
    }

    if (isMatchLive && liveState?.currentInningsNumber === 1 && inning1BattingTeamName !== team2Name) {
      return 'Yet to bat';
    }

    return '-';
  }, [liveState, match, inningsList, inning1BattingTeamName, inning2BattingTeamName, team2Name, isMatchLive]);

  return (
    <View style={[styles.screenRoot, { backgroundColor: PALETTE.bg }]}>
      <StatusBar barStyle="dark-content" />

      {/* ============================================================== */}
      {/* 1. TOP APP BAR                                                 */}
      {/* ============================================================== */}
      <View style={[styles.topNavBar, { paddingTop: Math.max(insets.top, 10) + 4 }]}>
        <View style={styles.topNavRow}>
          <View style={styles.navTitleCol}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AppIcon name="activity" size={16} color={PALETTE.greenDark} />
              <AppText variant="h3" weight="900" color={PALETTE.textPrimary}>
                Live Scorecard
              </AppText>
            </View>
            <AppText variant="caption" weight="600" color={PALETTE.textSecondary} numberOfLines={1}>
              {seriesName} • {venueText}
            </AppText>
          </View>

          {/* SIGN IN BUTTON */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Auth')}
            style={styles.signInBtn}
            activeOpacity={0.8}
          >
            <AppIcon name="user" size={14} color="#FFFFFF" style={{ marginRight: 5 }} />
            <AppText variant="caption" weight="900" color="#FFFFFF">
              Sign In
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Cricket Match Switcher Horizontal Strip (if multiple matches) */}
        {allMatches.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.matchPillsRow}
          >
            {allMatches.map((m) => {
              const isSelected = m.id === selectedMatchId;
              const t1 = (m as any).team1ShortName || m.team1Name?.slice(0, 4);
              const t2 = (m as any).team2ShortName || m.team2Name?.slice(0, 4);
              return (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => setSelectedMatchId(m.id)}
                  style={[
                    styles.matchSelectorPill,
                    isSelected && styles.matchSelectorPillActive,
                  ]}
                  activeOpacity={0.75}
                >
                  <AppText
                    variant="caption"
                    weight={isSelected ? '900' : '700'}
                    color={isSelected ? '#FFFFFF' : PALETTE.textSecondary}
                  >
                    {t1} vs {t2}
                  </AppText>
                  {m.status?.toLowerCase() === 'live' && (
                    <View style={styles.liveDot} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Cricbuzz Style Sub-Tabs */}
        <View style={styles.tabsStrip}>
          {(['Live', 'Scorecard', 'Overs', 'Info'] as ScorecardTab[]).map((tab) => {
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
      {/* 2. SCROLLABLE FEED                                             */}
      {/* ============================================================== */}
      {loading && !match ? (
        <AppLoader fullScreen={false} message="Loading live scorecard..." />
      ) : (
        <ScrollView
          style={styles.scrollFeed}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadMatchData();
              }}
              colors={[PALETTE.cricbuzzGreen]}
              tintColor={PALETTE.cricbuzzGreen}
            />
          }
        >
          {/* Cricket Stadium Billboard Score Header Card (White Theme) */}
          {/* Modern Cricket Match Arena Stadium Billboard (White Theme + Cricbuzz Pro Aesthetics) */}
          <View style={styles.cricketBillboardCard}>
            {/* Top Match Header: Series Badge + Stadium Live Pill */}
            <View style={styles.billboardHeader}>
              <View style={styles.seriesTagPill}>
                <AppIcon name="award" size={13} color="#2563EB" style={{ marginRight: 5 }} />
                <AppText variant="caption" weight="800" color="#1E293B" numberOfLines={1} style={{ fontSize: 11.5 }}>
                  {seriesName}
                </AppText>
              </View>

              <View style={[styles.liveMatchBadge, !isMatchLive && { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' }]}>
                <View style={[styles.liveDot, { backgroundColor: isMatchLive ? '#EF4444' : '#64748B' }]} />
                <AppText variant="caption" weight="900" color={isMatchLive ? '#EF4444' : '#64748B'} style={{ fontSize: 10.5, letterSpacing: 0.6 }}>
                  {isMatchLive ? 'LIVE' : (match?.status?.toUpperCase() || 'SCHEDULED')}
                </AppText>
              </View>
            </View>

            {/* Duel Scoreboard: Team 1 vs Team 2 */}
            <View style={styles.cricketTeamsRow}>
              {/* Team 1 Column */}
              <View style={styles.cricketTeamCol}>
                <View style={[styles.teamBadgeCircle, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
                  <AppText variant="caption" weight="900" color="#1D4ED8" style={{ fontSize: 13 }}>
                    {team1Short.slice(0, 3)}
                  </AppText>
                </View>
                <AppText variant="subtitle2" weight="900" color="#0F172A" numberOfLines={1} style={{ marginTop: 6 }}>
                  {team1Name}
                </AppText>
                <AppText variant="h1" weight="900" color="#0F172A" style={styles.scoreTextMain}>
                  {team1ScoreText}
                </AppText>
              </View>

              {/* Center Match Type & VS Badge */}
              <View style={styles.vsDividerCol}>
                <View style={styles.cricketBallIconContainer}>
                  <AppText variant="caption" weight="900" color="#DC2626" style={{ fontSize: 10 }}>
                    VS
                  </AppText>
                </View>
                <View style={styles.matchTypePill}>
                  <AppText variant="caption" weight="800" color="#64748B" style={{ fontSize: 9.5 }}>
                    {match?.matchType || 'T20'}
                  </AppText>
                </View>
              </View>

              {/* Team 2 Column */}
              <View style={[styles.cricketTeamCol, { alignItems: 'flex-end' }]}>
                <View style={[styles.teamBadgeCircle, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
                  <AppText variant="caption" weight="900" color="#B45309" style={{ fontSize: 13 }}>
                    {team2Short.slice(0, 3)}
                  </AppText>
                </View>
                <AppText variant="subtitle2" weight="900" color="#0F172A" numberOfLines={1} style={{ marginTop: 6, textAlign: 'right' }}>
                  {team2Name}
                </AppText>
                <AppText
                  variant="h1"
                  weight="900"
                  color={team2ScoreText === 'Yet to bat' ? '#94A3B8' : '#0F172A'}
                  style={styles.scoreTextMain}
                >
                  {team2ScoreText}
                </AppText>
              </View>
            </View>

            {/* Run Rate & Match Dynamics Strip */}
            <View style={styles.runRateStrip}>
              <View style={styles.rateCol}>
                <AppText variant="caption" weight="700" color="#64748B">CRR</AppText>
                <AppText variant="caption" weight="900" color="#0F172A">
                  {liveState?.currentRunRate ? liveState.currentRunRate.toFixed(2) : (activeInning?.runRate ? activeInning.runRate.toFixed(2) : '0.00')}
                </AppText>
              </View>
              {liveState?.requiredRunRate ? (
                <>
                  <View style={styles.rateDivider} />
                  <View style={styles.rateCol}>
                    <AppText variant="caption" weight="700" color="#64748B">REQ</AppText>
                    <AppText variant="caption" weight="900" color="#DC2626">
                      {liveState.requiredRunRate.toFixed(2)}
                    </AppText>
                  </View>
                </>
              ) : null}
              <View style={styles.rateDivider} />
              <View style={[styles.rateCol, { flex: 2, alignItems: 'flex-end' }]}>
                <AppText variant="caption" weight="700" color="#64748B">VENUE</AppText>
                <AppText variant="caption" weight="800" color="#1E293B" numberOfLines={1}>
                  {venueText}
                </AppText>
              </View>
            </View>

            {/* Live Match Equation / Result Bar */}
            <View style={styles.cricketStatusBar}>
              <AppIcon name="info" size={13} color="#D97706" style={{ marginRight: 6 }} />
              <AppText variant="caption" weight="800" color="#1E293B" numberOfLines={2} style={{ flex: 1, fontSize: 11.5, lineHeight: 16 }}>
                {matchResultLine}
              </AppText>
            </View>
          </View>

          {/* Innings Selector Tabs (1st Innings vs 2nd Innings) */}
          {inningsList.length > 1 && (
            <View style={styles.inningsSwitchRow}>
              {inningsList.map((inn) => {
                const isSelected = inn.inningsNumber === selectedInningNumber;
                const innBatTeamName = inn.battingTeamName || (inn.inningsNumber === 1 ? inning1BattingTeamName : inning2BattingTeamName);
                return (
                  <TouchableOpacity
                    key={inn.inningsNumber}
                    onPress={() => setSelectedInningNumber(inn.inningsNumber)}
                    style={[
                      styles.inningTabBtn,
                      isSelected && styles.inningTabBtnActive,
                    ]}
                    activeOpacity={0.8}
                  >
                    <AppText
                      variant="caption"
                      weight="900"
                      color={isSelected ? '#FFFFFF' : PALETTE.textPrimary}
                    >
                      {innBatTeamName} ({inn.totalRuns}/{inn.wickets})
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* TAB CONTENT */}
          {activeTab === 'Scorecard' && (
            <View style={styles.scorecardContainer}>
              {/* BATTING TABLE */}
              <View style={styles.tableCard}>
                <View style={styles.tableHeaderRow}>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={{ flex: 3 }}>
                    BATTER
                  </AppText>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={styles.numCol}>
                    R
                  </AppText>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={styles.numCol}>
                    B
                  </AppText>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={styles.numCol}>
                    4s
                  </AppText>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={styles.numCol}>
                    6s
                  </AppText>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={styles.numColWide}>
                    SR
                  </AppText>
                </View>

                {(activeInning?.battingPerformances && activeInning.battingPerformances.length > 0) ? (
                  activeInning.battingPerformances.map((b) => (
                    <View key={b.playerId || b.id} style={styles.tableDataRow}>
                      <View style={{ flex: 3 }}>
                        <AppText variant="body2" weight="800" color={PALETTE.textPrimary}>
                          {b.playerName} {b.isNotOut ? '*' : ''}
                        </AppText>
                        <AppText variant="caption" color={PALETTE.textMuted} numberOfLines={1} style={{ fontSize: 10 }}>
                          {b.dismissal || (b.isNotOut ? 'not out' : 'out')}
                        </AppText>
                      </View>
                      <AppText variant="body2" weight="900" color={PALETTE.textPrimary} style={styles.numCol}>
                        {b.runs}
                      </AppText>
                      <AppText variant="caption" color={PALETTE.textSecondary} style={styles.numCol}>
                        {b.balls}
                      </AppText>
                      <AppText variant="caption" color={PALETTE.textSecondary} style={styles.numCol}>
                        {b.fours}
                      </AppText>
                      <AppText variant="caption" color={PALETTE.textSecondary} style={styles.numCol}>
                        {b.sixes}
                      </AppText>
                      <AppText variant="caption" weight="700" color={PALETTE.textSecondary} style={styles.numColWide}>
                        {b.strikeRate ? Number(b.strikeRate).toFixed(1) : '0.0'}
                      </AppText>
                    </View>
                  ))
                ) : (
                  <View style={{ padding: 16, alignItems: 'center' }}>
                    <AppText variant="caption" color={PALETTE.textMuted}>
                      Batting details will appear once the innings commences.
                    </AppText>
                  </View>
                )}
              </View>

              {/* BOWLING TABLE */}
              <View style={[styles.tableCard, { marginTop: 14 }]}>
                <View style={styles.tableHeaderRow}>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={{ flex: 3 }}>
                    BOWLER
                  </AppText>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={styles.numCol}>
                    O
                  </AppText>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={styles.numCol}>
                    M
                  </AppText>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={styles.numCol}>
                    R
                  </AppText>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={styles.numCol}>
                    W
                  </AppText>
                  <AppText variant="caption" weight="900" color={PALETTE.textSecondary} style={styles.numColWide}>
                    ECON
                  </AppText>
                </View>

                {(activeInning?.bowlingPerformances && activeInning.bowlingPerformances.length > 0) ? (
                  activeInning.bowlingPerformances.map((bw) => (
                    <View key={bw.playerId || bw.id} style={styles.tableDataRow}>
                      <AppText variant="body2" weight="800" color={PALETTE.textPrimary} style={{ flex: 3 }}>
                        {bw.playerName}
                      </AppText>
                      <AppText variant="body2" weight="900" color={PALETTE.textPrimary} style={styles.numCol}>
                        {bw.overs}
                      </AppText>
                      <AppText variant="caption" color={PALETTE.textSecondary} style={styles.numCol}>
                        {bw.maidens}
                      </AppText>
                      <AppText variant="caption" color={PALETTE.textSecondary} style={styles.numCol}>
                        {bw.runsConceded}
                      </AppText>
                      <AppText variant="body2" weight="900" color={PALETTE.greenDark} style={styles.numCol}>
                        {bw.wickets}
                      </AppText>
                      <AppText variant="caption" weight="700" color={PALETTE.textSecondary} style={styles.numColWide}>
                        {bw.economyRate ? Number(bw.economyRate).toFixed(1) : (bw.overs > 0 ? (bw.runsConceded / bw.overs).toFixed(1) : '0.0')}
                      </AppText>
                    </View>
                  ))
                ) : (
                  <View style={{ padding: 16, alignItems: 'center' }}>
                    <AppText variant="caption" color={PALETTE.textMuted}>
                      Bowling details will appear once bowling starts.
                    </AppText>
                  </View>
                )}
              </View>
            </View>
          )}

          {activeTab === 'Live' && (
            <View style={{ gap: 12 }}>
              {isMatchCompleted ? (
                /* Completed Match Summary Card */
                <View style={styles.tableCard}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <AppText variant="body1" weight="900" color={PALETTE.textPrimary}>
                      Match Summary
                    </AppText>
                    <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1' }}>
                      <AppText variant="caption" weight="800" color="#475569" style={{ fontSize: 11 }}>
                        COMPLETED
                      </AppText>
                    </View>
                  </View>
                  <View style={{ paddingVertical: 10, alignItems: 'center' }}>
                    <AppText variant="h3" weight="900" color={PALETTE.greenDark} style={{ textAlign: 'center' }}>
                      {matchResultLine}
                    </AppText>
                    <AppText variant="caption" color={PALETTE.textSecondary} style={{ textAlign: 'center', marginTop: 6 }}>
                      {venueText} • {match?.matchDate ? new Date(match.matchDate).toLocaleDateString() : 'Completed'}
                    </AppText>
                  </View>

                  {/* Innings summary breakdown */}
                  {inningsList.length > 0 && (
                    <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: PALETTE.border, paddingTop: 10 }}>
                      <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={{ marginBottom: 8 }}>
                        INNINGS BREAKDOWN
                      </AppText>
                      {inningsList.map((inn) => {
                        const innName = inn.battingTeamName || (inn.inningsNumber === 1 ? inning1BattingTeamName : inning2BattingTeamName);
                        return (
                          <View key={inn.inningsNumber} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 }}>
                            <AppText variant="body2" weight="800" color={PALETTE.textPrimary}>
                              {innName}
                            </AppText>
                            <AppText variant="body2" weight="900" color={PALETTE.textPrimary}>
                              {inn.totalRuns}/{inn.wickets} <AppText variant="caption" color={PALETTE.textSecondary}>({inn.overs} ov)</AppText>
                            </AppText>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              ) : (
                /* On-Crease Pitch Action Card */
                <View style={styles.tableCard}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <AppText variant="body1" weight="900" color={PALETTE.textPrimary}>
                      On Pitch Action
                    </AppText>
                    <View style={{ backgroundColor: PALETTE.greenMuted, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1, borderColor: PALETTE.greenBorder }}>
                      <AppText variant="caption" weight="800" color={PALETTE.cricbuzzGreen} style={{ fontSize: 11 }}>
                        LIVE CREASE
                      </AppText>
                    </View>
                  </View>

                  {/* Striker */}
                  {liveState?.striker ? (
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
                          SR: {liveState.striker.strikeRate ? liveState.striker.strikeRate.toFixed(1) : (liveState.striker.balls > 0 ? ((liveState.striker.runs / liveState.striker.balls) * 100).toFixed(1) : '0.0')}
                        </AppText>
                      </View>
                    </View>
                  ) : null}

                  {/* Non-Striker */}
                  {liveState?.nonStriker ? (
                    <View style={[styles.pitchPlayerLine, { borderTopWidth: 0.5, borderTopColor: PALETTE.border, paddingTop: 10, marginTop: 4 }]}>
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
                          SR: {liveState.nonStriker.strikeRate ? liveState.nonStriker.strikeRate.toFixed(1) : (liveState.nonStriker.balls > 0 ? ((liveState.nonStriker.runs / liveState.nonStriker.balls) * 100).toFixed(1) : '0.0')}
                        </AppText>
                      </View>
                    </View>
                  ) : null}

                  {/* Current Bowler */}
                  {liveState?.currentBowler ? (
                    <View style={[styles.pitchPlayerLine, { borderTopWidth: 1, borderTopColor: PALETTE.border, paddingTop: 10, marginTop: 6 }]}>
                      <View style={{ flex: 1 }}>
                        <AppText variant="body2" weight="900" color={PALETTE.textPrimary}>
                          {liveState.currentBowler.playerName}
                        </AppText>
                        <AppText variant="caption" color={PALETTE.textSecondary}>
                          Current Bowler • Econ: {liveState.currentBowler.economyRate?.toFixed(1) || '0.0'}
                        </AppText>
                        {/* Over Dots */}
                        <View style={styles.bowlerDotsRow}>
                          {[0, 1, 2, 3, 4, 5].map((ballIdx) => {
                            const totalOverBalls = liveState?.overs ? Math.round((liveState.overs % 1) * 10) : 0;
                            return (
                              <View
                                key={ballIdx}
                                style={[
                                  styles.bowlerDot,
                                  {
                                    backgroundColor:
                                      ballIdx < totalOverBalls ? PALETTE.cricbuzzGreen : PALETTE.border,
                                  },
                                ]}
                              />
                            );
                          })}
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
                  ) : null}

                  {/* Fallback if match break or scheduled */}
                  {!liveState?.striker && !liveState?.currentBowler && (
                    <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                      <AppText variant="body2" weight="800" color={PALETTE.textPrimary}>
                        Live Match Center
                      </AppText>
                      <AppText variant="caption" color={PALETTE.textSecondary} style={{ textAlign: 'center', marginTop: 4 }}>
                        {matchResultLine}
                      </AppText>
                    </View>
                  )}
                </View>
              )}

              {/* Recent Deliveries (This Over) */}
              {!isMatchCompleted && liveState?.recentOverBalls && liveState.recentOverBalls.length > 0 && (
                <View style={styles.tableCard}>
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
                        <View key={ball.id || idx} style={[styles.ballCircle, { backgroundColor: bg }]}>
                          <AppText variant="caption" weight="900" color={textClr} style={{ fontSize: 11 }}>
                            {isWicket ? 'W' : runs}
                          </AppText>
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Match Equation & Run Rates */}
              <View style={styles.tableCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <AppText variant="caption" weight="700" color={PALETTE.textMuted}>
                      {isMatchCompleted ? 'FINAL RUN RATE' : 'CURRENT RUN RATE'}
                    </AppText>
                    <AppText variant="body1" weight="900" color={PALETTE.textPrimary} style={{ marginTop: 2 }}>
                      {liveState?.currentRunRate?.toFixed(2) || (activeInning?.runRate ? activeInning.runRate.toFixed(2) : (activeInning?.overs ? (activeInning.totalRuns / activeInning.overs).toFixed(2) : '0.00'))}
                    </AppText>
                  </View>
                  {!isMatchCompleted && (
                    <View style={{ alignItems: 'flex-end' }}>
                      <AppText variant="caption" weight="700" color={PALETTE.textMuted}>
                        REQUIRED RUN RATE
                      </AppText>
                      <AppText variant="body1" weight="900" color={PALETTE.greenDark} style={{ marginTop: 2 }}>
                        {liveState?.requiredRunRate ? liveState.requiredRunRate.toFixed(2) : 'N/A'}
                      </AppText>
                    </View>
                  )}
                </View>

                {/* View Full Scorecard Button */}
                <TouchableOpacity
                  onPress={() => setActiveTab('Scorecard')}
                  style={styles.fullScorecardBtn}
                  activeOpacity={0.8}
                >
                  <AppText variant="caption" weight="900" color="#FFFFFF">
                    View Full Scorecard →
                  </AppText>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {activeTab === 'Overs' && (
            <View style={styles.tableCard}>
              <AppText variant="body1" weight="800" color={PALETTE.textPrimary}>
                Over by Over Summary
              </AppText>
              <AppText variant="caption" color={PALETTE.textMuted} style={{ marginTop: 6 }}>
                Completed overs: {liveState?.overs || match?.team1Overs || 0} ov
              </AppText>
            </View>
          )}

          {activeTab === 'Info' && (
            <View style={styles.tableCard}>
              <AppText variant="body1" weight="800" color={PALETTE.textPrimary} style={{ marginBottom: 8 }}>
                Match Information
              </AppText>
              <AppText variant="caption" color={PALETTE.textSecondary} style={{ marginBottom: 4 }}>
                Match: {team1Name} vs {team2Name}
              </AppText>
              <AppText variant="caption" color={PALETTE.textSecondary} style={{ marginBottom: 4 }}>
                Tournament: {seriesName}
              </AppText>
              <AppText variant="caption" color={PALETTE.textSecondary} style={{ marginBottom: 4 }}>
                Venue: {venueText}
              </AppText>
              <AppText variant="caption" color={PALETTE.textSecondary}>
                Date: {match?.matchDate ? new Date(match.matchDate).toLocaleDateString() : 'Today'}
              </AppText>
            </View>
          )}
        </ScrollView>
      )}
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
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  navTitleCol: {
    flex: 1,
  },
  signInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PALETTE.greenDark,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  matchPillsRow: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    gap: 8,
  },
  matchSelectorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  matchSelectorPillActive: {
    backgroundColor: PALETTE.cricbuzzGreen,
    borderColor: PALETTE.cricbuzzGreen,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: PALETTE.red,
  },
  tabsStrip: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: PALETTE.border,
    paddingHorizontal: 16,
  },
  tabButton: {
    paddingVertical: 10,
    marginRight: 24,
    position: 'relative',
  },
  tabButtonActive: {},
  tabActiveUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: PALETTE.cricbuzzGreen,
    borderRadius: 1.5,
  },
  scrollFeed: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  cricketBillboardCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  billboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  liveMatchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  seriesTagPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  cricketTeamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  cricketTeamCol: {
    flex: 2,
  },
  teamBadgeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
  },
  scoreTextMain: {
    fontSize: 16,
    marginTop: 4,
  },
  vsDividerCol: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  cricketBallIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchTypePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
    borderWidth: 0.5,
    borderColor: '#E2E8F0',
  },
  runRateStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  rateCol: {
    flex: 1,
    gap: 1,
  },
  rateDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 10,
  },
  cricketStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  teamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  teamCol: {
    flex: 1,
  },
  resultSummaryBox: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: PALETTE.border,
    alignItems: 'center',
  },
  inningsSwitchRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  inningTabBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inningTabBtnActive: {
    backgroundColor: PALETTE.cricbuzzGreen,
    borderColor: PALETTE.cricbuzzGreen,
  },
  scorecardContainer: {
    gap: 12,
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
    marginBottom: 6,
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#F1F5F9',
  },
  numCol: {
    width: 28,
    textAlign: 'center',
  },
  numColWide: {
    width: 44,
    textAlign: 'right',
  },
  pitchPlayerLine: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  bowlerDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  bowlerDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  ballsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  ballCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScorecardBtn: {
    marginTop: 14,
    backgroundColor: PALETTE.cricbuzzGreen,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

