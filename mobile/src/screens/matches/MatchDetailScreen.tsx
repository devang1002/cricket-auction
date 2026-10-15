import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
  RefreshControl,
} from 'react-native';
import Svg, {
  Ellipse,
  Rect,
  Line,
  Circle,
  Path,
  G,
  Defs,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppButton,
  AppLoader,
  AppIcon,
} from '../../components';
import { matchService } from '../../services/api/matchService';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { MatchFixture, MatchStatus, LiveMatchState, BattingPerformance, BallByBall } from '../../types';
import { formatDate } from '../../utils/dateUtils';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type ViewMode = 'scorecard' | 'field' | 'summary';

export const MatchDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();

  const matchId = route.params?.matchId ? Number(route.params.matchId) : 6;
  const initialTitle = route.params?.title || 'Crik Heros';

  // 3 Modes matching the user reference design
  const [viewMode, setViewMode] = useState<ViewMode>('field');
  const [activeInningTab, setActiveInningTab] = useState<1 | 2>(1);
  const [activeInnerTab, setActiveInnerTab] = useState<'Scorecard' | 'Ball by Ball' | 'Match Info'>('Scorecard');

  const [match, setMatch] = useState<MatchFixture | null>(null);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const pollIntervalRef = useRef<any>(null);

  const loadData = useCallback(async () => {
    if (!matchId) return;
    try {
      const [matchRes, liveRes] = await Promise.all([
        matchService.getMatchById(matchId),
        matchService.getLiveState(matchId),
      ]);

      if (matchRes.success && matchRes.data) {
        setMatch(matchRes.data);
      }
      if (liveRes.success && liveRes.data) {
        setLiveState(liveRes.data);
      }
    } catch (err) {
      console.warn('Error loading match details:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadData();

    // Live polling every 4 seconds
    pollIntervalRef.current = setInterval(() => {
      loadData();
    }, 4000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [loadData]);

  const handleLaunchScorer = () => {
    navigation.navigate('LiveScorer', { matchId });
  };

  if (loading && !match) {
    return <AppLoader fullScreen message="Loading Crik Heros Live Arena..." />;
  }

  // Team names & abbreviations
  const team1Name = liveState?.battingTeamName || match?.team1Name || 'Team 1';
  const team2Name = liveState?.bowlingTeamName || match?.team2Name || 'Team 2';
  const team1Short = (match as any)?.team1ShortName || team1Name.substring(0, 4).toUpperCase();
  const team2Short = (match as any)?.team2ShortName || team2Name.substring(0, 4).toUpperCase();

  // Current Scores & Innings
  const currentRuns = liveState?.totalRuns ?? (match?.team1Score ?? 0);
  const currentWickets = liveState?.wickets ?? (match?.team1Wickets ?? 0);
  const currentOvers = liveState?.overs ?? (match?.team1Overs ?? 0);
  const totalOvers = liveState?.totalOvers || match?.totalOvers || 20;

  const target = liveState?.target || (match?.team2Score ? match.team2Score + 1 : 0);
  const runsNeeded = liveState?.runsNeeded || Math.max(0, target - currentRuns);
  const ballsRemaining = liveState?.ballsRemaining || Math.max(0, Math.round(totalOvers * 6 - currentOvers * 6));
  const equationText = target > 0
    ? (runsNeeded > 0 && ballsRemaining > 0 ? `Need ${runsNeeded} runs in ${ballsRemaining} balls` : (currentRuns >= target ? `${team1Name} won the match` : `Target: ${target} runs`))
    : (match?.resultSummary || (match?.status === 'Live' ? '1st Innings in progress' : 'Fixture Ready'));

  const crr = liveState?.currentRunRate ? liveState.currentRunRate.toFixed(2) : (currentOvers > 0 ? (currentRuns / currentOvers).toFixed(2) : '0.00');
  const rrr = liveState?.requiredRunRate ? liveState.requiredRunRate.toFixed(2) : (ballsRemaining > 0 && runsNeeded > 0 ? ((runsNeeded / ballsRemaining) * 6).toFixed(2) : '0.00');

  // Real Batters from live match state
  const battersList: BattingPerformance[] = (liveState?.inningsBatsmen && liveState.inningsBatsmen.length > 0)
    ? liveState.inningsBatsmen
    : [];

  // Recent over deliveries
  const recentBalls: BallByBall[] = (liveState?.recentOverBalls && liveState.recentOverBalls.length > 0)
    ? liveState.recentOverBalls
    : [];

  // Team Emblem Renderer matching reference mockups (Royal Crowns / Crests)
  const renderTeamEmblem = (name: string, logo?: string, size = 48, crown = false) => {
    if (logo) {
      return (
        <Image
          source={{ uri: logo }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          resizeMode="cover"
        />
      );
    }
    const isGold = crown || name.toLowerCase().includes('csk') || name.toLowerCase().includes('chennai') || name.toLowerCase().includes('che');
    return (
      <View
        style={[
          styles.teamEmblemCircle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: isGold ? '#FEF3C7' : '#EFF6FF',
            borderColor: isGold ? '#F59E0B' : '#2563EB',
            overflow: 'hidden',
          },
        ]}
      >
        <Svg width={size * 0.72} height={size * 0.72} viewBox="0 0 32 32">
          {isGold ? (
            <G>
              {/* Golden Lion/Crown Crest */}
              <Path
                d="M5 24 L7 12 L12 17 L16 8 L20 17 L25 12 L27 24 Z"
                fill="#D97706"
              />
              <Circle cx="7" cy="10" r="1.8" fill="#F59E0B" />
              <Circle cx="16" cy="6" r="2.2" fill="#F59E0B" />
              <Circle cx="25" cy="10" r="1.8" fill="#F59E0B" />
              <Rect x="5" y="24" width="22" height="3" rx="1.5" fill="#B45309" />
            </G>
          ) : (
            <G>
              {/* Blue Royalty Crown Crest */}
              <Path
                d="M5 24 L7 12 L12 17 L16 8 L20 17 L25 12 L27 24 Z"
                fill="#2563EB"
              />
              <Circle cx="7" cy="10" r="1.8" fill="#F59E0B" />
              <Circle cx="16" cy="6" r="2.2" fill="#F59E0B" />
              <Circle cx="25" cy="10" r="1.8" fill="#F59E0B" />
              <Rect x="5" y="24" width="22" height="3" rx="1.5" fill="#1D4ED8" />
            </G>
          )}
        </Svg>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* 1. App Top Header (Back < | Crik Heros | Bell 🔔) */}
      <View style={styles.topHeaderBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerIconButton}
          activeOpacity={0.7}
        >
          <AppIcon name="chevron-left" size={22} color="#0F172A" />
        </TouchableOpacity>

        <AppText variant="h3" weight="900" color="#0F172A" style={styles.headerTitle}>
          Crik Heros
        </AppText>

        <View style={styles.headerRightActions}>
          <TouchableOpacity
            onPress={handleLaunchScorer}
            style={styles.headerScorerPill}
            activeOpacity={0.8}
          >
            <AppIcon name="zap" size={13} color="#1D4ED8" />
            <AppText variant="caption" weight="800" color="#1D4ED8" style={{ marginLeft: 3 }}>
              Scorer
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('NotificationCenter')}
            style={styles.headerIconButton}
            activeOpacity={0.7}
          >
            <AppIcon name="bell" size={20} color="#0F172A" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Top Design Mode Switcher (1. Scorecard | 2. Field View | 3. Summary) */}
      <View style={styles.modeTabsBar}>
        <TouchableOpacity
          onPress={() => setViewMode('scorecard')}
          style={[styles.modeTabPill, viewMode === 'scorecard' && styles.modeTabPillActive]}
          activeOpacity={0.8}
        >
          <AppText
            variant="caption"
            weight="800"
            color={viewMode === 'scorecard' ? '#FFFFFF' : '#64748B'}
            numberOfLines={1}
            style={{ fontSize: 11 }}
          >
            1. Scorecard
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setViewMode('field')}
          style={[styles.modeTabPill, viewMode === 'field' && styles.modeTabPillActive]}
          activeOpacity={0.8}
        >
          <AppText
            variant="caption"
            weight="800"
            color={viewMode === 'field' ? '#FFFFFF' : '#64748B'}
            numberOfLines={1}
            style={{ fontSize: 11 }}
          >
            2. Field View
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setViewMode('summary')}
          style={[styles.modeTabPill, viewMode === 'summary' && styles.modeTabPillActive]}
          activeOpacity={0.8}
        >
          <AppText
            variant="caption"
            weight="800"
            color={viewMode === 'summary' ? '#FFFFFF' : '#64748B'}
            numberOfLines={1}
            style={{ fontSize: 11 }}
          >
            3. Summary
          </AppText>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            colors={['#1D4ED8', '#D97706']}
            tintColor="#1D4ED8"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* ============================================================== */}
        {/* MODE 1: MINIMAL LIVE SCORE CARD (Simple & Clean)                */}
        {/* ============================================================== */}
        {viewMode === 'scorecard' && (
          <View style={styles.minimalCardWrapper}>
            {/* Live Badge */}
            <View style={styles.liveCenterRow}>
              <View style={styles.redLivePill}>
                <View style={styles.livePulseDot} />
                <AppText variant="caption" weight="800" color="#DC2626">
                  Live
                </AppText>
              </View>
            </View>

            {/* Duel Header (Mumbai Masters vs Chennai Kings) */}
            <View style={styles.teamsDuelRow}>
              <View style={styles.teamColLeft}>
                {renderTeamEmblem(team1Name, match?.team1Logo, 52, false)}
                <AppText variant="subtitle2" weight="900" color="#0F172A" align="center" style={{ marginTop: 6 }} numberOfLines={1}>
                  {team1Name}
                </AppText>
              </View>

              <AppText variant="subtitle1" weight="900" color="#4F46E5" style={styles.vsText}>
                VS
              </AppText>

              <View style={styles.teamColRight}>
                {renderTeamEmblem(team2Name, match?.team2Logo, 52, true)}
                <AppText variant="subtitle2" weight="900" color="#0F172A" align="center" style={{ marginTop: 6 }} numberOfLines={1}>
                  {team2Name}
                </AppText>
              </View>
            </View>

            {/* Big Center Score (128/3 (14.2 ov)) */}
            <View style={styles.bigScoreRow}>
              <AppText variant="display" weight="900" color="#0F172A" style={styles.mainScoreNumber}>
                {currentRuns}/{currentWickets}
              </AppText>
              <AppText variant="subtitle1" weight="700" color="#64748B" style={styles.mainScoreOvers}>
                ({currentOvers} ov)
              </AppText>
            </View>

            {/* Target Equation & Progress Bar */}
            <AppText variant="caption" weight="700" color="#475569" align="center" style={{ marginBottom: 8 }}>
              {equationText}
            </AppText>
            <View style={styles.progressBarTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${Math.min(100, target > 0 ? (currentRuns / target) * 100 : 60)}%` },
                ]}
              />
            </View>

            {/* Sub Tabs: [Scorecard] [Ball by Ball] [Match Info] */}
            <View style={styles.subPillRow}>
              {(['Scorecard', 'Ball by Ball', 'Match Info'] as const).map((tab) => (
                <TouchableOpacity
                  key={tab}
                  onPress={() => setActiveInnerTab(tab)}
                  style={[styles.subPill, activeInnerTab === tab && styles.subPillActive]}
                  activeOpacity={0.8}
                >
                  <AppText
                    variant="caption"
                    weight="800"
                    color={activeInnerTab === tab ? '#FFFFFF' : '#64748B'}
                  >
                    {tab}
                  </AppText>
                </TouchableOpacity>
              ))}
            </View>

            {/* Inning Table Section */}
            <AppCard variant="elevated" padding={spacing.md} style={styles.scorecardTableCard}>
              <View style={styles.inningTitleRow}>
                <AppText variant="subtitle2" weight="900" color="#0F172A">
                  {activeInningTab === 1 ? `${team1Name} - 1st Innings` : `${team2Name} - 2nd Innings`}
                </AppText>
                <View style={styles.inningTogglePills}>
                  <TouchableOpacity
                    onPress={() => setActiveInningTab(1)}
                    style={[styles.miniInningBtn, activeInningTab === 1 && styles.miniInningBtnActive]}
                  >
                    <AppText variant="caption" weight="800" color={activeInningTab === 1 ? '#1D4ED8' : '#64748B'}>
                      1st Inn
                    </AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setActiveInningTab(2)}
                    style={[styles.miniInningBtn, activeInningTab === 2 && styles.miniInningBtnActive]}
                  >
                    <AppText variant="caption" weight="800" color={activeInningTab === 2 ? '#1D4ED8' : '#64748B'}>
                      2nd Inn
                    </AppText>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Table Header: Batsman | R | B | 4s | 6s | SR */}
              <View style={styles.tableHeaderRow}>
                <AppText variant="caption" weight="800" color="#64748B" style={{ flex: 2.3 }}>
                  Batsman
                </AppText>
                <AppText variant="caption" weight="800" color="#64748B" align="center" style={{ flex: 0.7 }}>
                  R
                </AppText>
                <AppText variant="caption" weight="800" color="#64748B" align="center" style={{ flex: 0.7 }}>
                  B
                </AppText>
                <AppText variant="caption" weight="800" color="#64748B" align="center" style={{ flex: 0.7 }}>
                  4s
                </AppText>
                <AppText variant="caption" weight="800" color="#64748B" align="center" style={{ flex: 0.7 }}>
                  6s
                </AppText>
                <AppText variant="caption" weight="800" color="#64748B" align="right" style={{ flex: 1.1 }}>
                  SR
                </AppText>
              </View>

              {/* Batter Rows */}
              {battersList.length === 0 ? (
                <View style={{ paddingVertical: spacing.md, alignItems: 'center' }}>
                  <AppText variant="caption" color="#64748B">
                    Innings scorecard details will appear here once batting begins.
                  </AppText>
                </View>
              ) : (
                battersList.map((b, idx) => (
                  <View key={b.id || idx} style={styles.tableRow}>
                    <View style={{ flex: 2.3 }}>
                      <AppText variant="body2" weight="800" color="#0F172A" numberOfLines={1}>
                        {b.playerName}
                      </AppText>
                      <AppText
                        variant="caption"
                        weight="700"
                        color={b.isNotOut || b.dismissal === 'not out' ? '#16A34A' : '#64748B'}
                        style={{ fontSize: 10, marginTop: 1 }}
                      >
                        {b.dismissal || 'not out'}
                      </AppText>
                    </View>

                    <AppText variant="body2" weight="900" color="#0F172A" align="center" style={{ flex: 0.7 }}>
                      {b.runs}
                    </AppText>
                    <AppText variant="body2" color="#64748B" align="center" style={{ flex: 0.7 }}>
                      {b.balls}
                    </AppText>
                    <AppText variant="body2" color="#475569" align="center" style={{ flex: 0.7 }}>
                      {b.fours}
                    </AppText>
                    <AppText variant="body2" color="#475569" align="center" style={{ flex: 0.7 }}>
                      {b.sixes}
                    </AppText>
                    <AppText variant="body2" weight="700" color="#0F172A" align="right" style={{ flex: 1.1 }}>
                      {b.strikeRate ? b.strikeRate.toFixed(1) : (b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0')}
                    </AppText>
                  </View>
                ))
              )}

              {/* Extras Row */}
              <View style={styles.extrasRow}>
                <AppText variant="caption" weight="700" color="#64748B" style={{ flex: 2.3 }}>
                  Extras
                </AppText>
                <AppText variant="caption" weight="800" color="#0F172A" align="right" style={{ flex: 3.9 }}>
                  12 (b 4, lb 4, wd 4)
                </AppText>
              </View>

              {/* Total Row */}
              <View style={styles.totalRow}>
                <AppText variant="subtitle2" weight="900" color="#0F172A" style={{ flex: 2.3 }}>
                  Total
                </AppText>
                <AppText variant="subtitle2" weight="900" color="#0F172A" align="right" style={{ flex: 3.9 }}>
                  {currentRuns}/{currentWickets} ({currentOvers} Ov)
                </AppText>
              </View>

              {/* Bottom Run Rate Bar */}
              <View style={styles.footerRateRow}>
                <AppText variant="caption" weight="800" color="#64748B">
                  RR: {crr}  |  CRR: {crr}
                </AppText>
              </View>
            </AppCard>
          </View>
        )}

        {/* ============================================================== */}
        {/* MODE 2: CRICKET FIELD VIEW (Visual & Unique)                    */}
        {/* ============================================================== */}
        {viewMode === 'field' && (
          <View style={styles.fieldViewWrapper}>
            {/* Dark Stadium Card Top */}
            <View style={styles.stadiumTopBanner}>
              <View style={styles.redLivePill}>
                <View style={styles.livePulseDot} />
                <AppText variant="caption" weight="800" color="#DC2626">
                  Live
                </AppText>
              </View>

              <View style={styles.stadiumTeamsRow}>
                {/* Team 1 (MI) */}
                <View style={styles.stadiumTeamCol}>
                  {renderTeamEmblem(team1Name, match?.team1Logo, 40, false)}
                  <AppText variant="caption" weight="900" color="#FFFFFF" style={{ marginTop: 4 }}>
                    {team1Short}
                  </AppText>
                  <AppText variant="subtitle1" weight="900" color="#FFFFFF">
                    {currentRuns}/{currentWickets}
                  </AppText>
                  <AppText variant="caption" color="#94A3B8" style={{ fontSize: 10 }}>
                    ({currentOvers} ov)
                  </AppText>
                </View>

                {/* Team 2 (CSK) */}
                <View style={[styles.stadiumTeamCol, { alignItems: 'flex-end' }]}>
                  {renderTeamEmblem(team2Name, match?.team2Logo, 40, true)}
                  <AppText variant="caption" weight="900" color="#FFFFFF" style={{ marginTop: 4 }}>
                    {team2Short}
                  </AppText>
                  <AppText variant="subtitle1" weight="900" color="#FFFFFF">
                    {target}/{match?.team2Wickets ?? 7}
                  </AppText>
                  <AppText variant="caption" color="#94A3B8" style={{ fontSize: 10 }}>
                    ({totalOvers} ov)
                  </AppText>
                </View>
              </View>

              {/* THE 3D CRICKET FIELD GRAPHIC (SVG) */}
              <View style={styles.svgFieldContainer}>
                <Svg width={SCREEN_WIDTH - 48} height={240} viewBox="0 0 340 240">
                  <Defs>
                    {/* Lush Stadium Grass Radial Gradient */}
                    <RadialGradient id="stadiumGrass" cx="50%" cy="50%" rx="50%" ry="50%">
                      <Stop offset="0%" stopColor="#22C55E" />
                      <Stop offset="65%" stopColor="#16A34A" />
                      <Stop offset="100%" stopColor="#15803D" />
                    </RadialGradient>
                    {/* 30-Yard Circle Glow */}
                    <RadialGradient id="circleGlow" cx="50%" cy="50%" rx="50%" ry="50%">
                      <Stop offset="0%" stopColor="#4ADE80" stopOpacity="0.28" />
                      <Stop offset="100%" stopColor="#16A34A" stopOpacity="0.05" />
                    </RadialGradient>
                  </Defs>

                  {/* Outfield Oval Ground */}
                  <Ellipse
                    cx="170"
                    cy="120"
                    rx="160"
                    ry="110"
                    fill="url(#stadiumGrass)"
                    stroke="#4ADE80"
                    strokeWidth="3"
                  />

                  {/* Lawn Mower Outfield Ring Pattern */}
                  <Ellipse
                    cx="170"
                    cy="120"
                    rx="135"
                    ry="92"
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="9"
                  />

                  {/* 30-Yard Inner Circle (Dashed Ring) */}
                  <Ellipse
                    cx="170"
                    cy="120"
                    rx="95"
                    ry="65"
                    fill="url(#circleGlow)"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                    strokeDasharray="5, 4"
                    strokeOpacity="0.8"
                  />

                  {/* Central Clay Pitch Strip */}
                  <Rect
                    x="156"
                    y="84"
                    width="28"
                    height="72"
                    rx="3"
                    fill="#E9C46A"
                    stroke="#D4A373"
                    strokeWidth="1"
                  />

                  {/* Pitch Crease Lines */}
                  <Line x1="154" y1="95" x2="186" y2="95" stroke="#FFFFFF" strokeWidth="1.5" />
                  <Line x1="154" y1="145" x2="186" y2="145" stroke="#FFFFFF" strokeWidth="1.5" />

                  {/* Wickets (3 Stumps at each end) */}
                  <Rect x="166" y="92" width="8" height="2" rx="1" fill="#FFFFFF" />
                  <Rect x="166" y="146" width="8" height="2" rx="1" fill="#FFFFFF" />

                  {/* Players / Figurines on Field */}
                  {/* Wicket-keeper behind stumps (Gold) */}
                  <Circle cx="170" cy="78" r="5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.2" />

                  {/* Striker Batsman at crease (Blue) */}
                  <Circle cx="170" cy="98" r="5.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5" />
                  {/* Bat indication */}
                  <Line x1="174" y1="96" x2="180" y2="92" stroke="#FFFFFF" strokeWidth="1.8" />

                  {/* Non-Striker Batsman at bowler end (Blue) */}
                  <Circle cx="163" cy="143" r="5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.2" />

                  {/* Bowler in delivery stride (Yellow/Gold) */}
                  <Circle cx="170" cy="162" r="5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.2" />

                  {/* 8 Fielders accurately stationed */}
                  {/* Slip 1 */}
                  <Circle cx="184" cy="75" r="4.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1" />
                  {/* Point */}
                  <Circle cx="230" cy="72" r="4.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1" />
                  {/* Cover */}
                  <Circle cx="225" cy="120" r="4.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1" />
                  {/* Mid-Off */}
                  <Circle cx="195" cy="140" r="4.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1" />
                  {/* Mid-On */}
                  <Circle cx="145" cy="140" r="4.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1" />
                  {/* Mid-Wicket */}
                  <Circle cx="115" cy="122" r="4.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1" />
                  {/* Square Leg */}
                  <Circle cx="108" cy="95" r="4.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1" />
                  {/* Fine Leg */}
                  <Circle cx="118" cy="65" r="4.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1" />
                  {/* Deep Long-On */}
                  <Circle cx="130" cy="188" r="4.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1" />
                </Svg>

                {/* Floating Equation Pill Over Field */}
                <View style={styles.floatingEquationPill}>
                  <AppText variant="caption" weight="800" color="#FFFFFF">
                    {equationText}
                  </AppText>
                </View>
              </View>
            </View>

            {/* Stats Card: 3 Columns (Run Rate, Required RR, Target) */}
            <View style={styles.statsCardRow}>
              <View style={styles.statBoxCol}>
                <AppText variant="caption" weight="700" color="#64748B">
                  Run Rate
                </AppText>
                <AppText variant="h3" weight="900" color="#0F172A" style={{ marginTop: 2 }}>
                  {crr}
                </AppText>
              </View>

              <View style={[styles.statBoxCol, styles.statBoxDivider]}>
                <AppText variant="caption" weight="700" color="#64748B">
                  Required RR
                </AppText>
                <AppText variant="h3" weight="900" color="#0F172A" style={{ marginTop: 2 }}>
                  {rrr}
                </AppText>
              </View>

              <View style={styles.statBoxCol}>
                <AppText variant="caption" weight="700" color="#64748B">
                  Target
                </AppText>
                <AppText variant="h3" weight="900" color="#0F172A" style={{ marginTop: 2 }}>
                  {target}
                </AppText>
              </View>
            </View>

            {/* Over Ball Strip (1, 4, 0, 1, 6, W, >) */}
            <View style={styles.ballsStripCard}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ballsScroll}>
                {recentBalls.length === 0 ? (
                  <View style={{ paddingVertical: 4, paddingHorizontal: 12 }}>
                    <AppText variant="caption" color="#94A3B8">
                      Awaiting deliveries...
                    </AppText>
                  </View>
                ) : (
                  recentBalls.map((b, i) => {
                    let bg = '#E2E8F0';
                    let textColor = '#1E293B';
                    if (b.isWicket) {
                      bg = '#EF4444';
                      textColor = '#FFFFFF';
                    } else if (b.runsScored === 4) {
                      bg = '#22C55E';
                      textColor = '#FFFFFF';
                    } else if (b.runsScored === 6) {
                      bg = '#2563EB';
                      textColor = '#FFFFFF';
                    }
                    return (
                      <View key={i} style={[styles.ballCircle, { backgroundColor: bg }]}>
                        <AppText variant="caption" weight="900" color={textColor}>
                          {b.isWicket ? 'W' : b.runsScored}
                        </AppText>
                      </View>
                    );
                  })
                )}
                {recentBalls.length > 0 && (
                  <TouchableOpacity style={styles.ballArrowBtn} activeOpacity={0.7}>
                    <AppIcon name="chevron-right" size={16} color="#64748B" />
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>
          </View>
        )}

        {/* ============================================================== */}
        {/* MODE 3: SCORE SUMMARY PANEL (Compact & Modern)                  */}
        {/* ============================================================== */}
        {viewMode === 'summary' && (
          <View style={styles.summaryWrapper}>
            {/* Modern Dark Header Card */}
            <View style={styles.summaryDarkCard}>
              {/* Header: Live Pill & Match Type */}
              <View style={styles.liveCenterRow}>
                <View style={styles.redLivePill}>
                  <View style={styles.livePulseDot} />
                  <AppText variant="caption" weight="800" color="#DC2626">
                    Live
                  </AppText>
                </View>
              </View>
              <AppText variant="caption" weight="700" color="#94A3B8" align="center" style={{ marginTop: 2 }}>
                {match?.matchType || 'T20 Match'}
              </AppText>

              {/* Team Duel with Crests & Scores */}
              <View style={styles.summaryDuelRow}>
                {/* Team 1 (MI) */}
                <View style={styles.summaryTeamCol}>
                  {renderTeamEmblem(team1Name, match?.team1Logo, 48, false)}
                  <AppText variant="subtitle2" weight="900" color="#FFFFFF" style={{ marginTop: 4 }}>
                    {team1Short}
                  </AppText>
                  <AppText variant="h2" weight="900" color="#FFFFFF">
                    {currentRuns}/{currentWickets}
                  </AppText>
                  <AppText variant="caption" color="#94A3B8">
                    ({currentOvers} ov)
                  </AppText>
                </View>

                {/* Stylized VS */}
                <AppText variant="h3" weight="900" color="#818CF8" style={styles.summaryVsText}>
                  Vs
                </AppText>

                {/* Team 2 (CSK) */}
                <View style={[styles.summaryTeamCol, { alignItems: 'flex-end' }]}>
                  {renderTeamEmblem(team2Name, match?.team2Logo, 48, true)}
                  <AppText variant="subtitle2" weight="900" color="#FFFFFF" style={{ marginTop: 4 }}>
                    {team2Short}
                  </AppText>
                  <AppText variant="h2" weight="900" color="#FFFFFF">
                    {target}/{match?.team2Wickets ?? 7}
                  </AppText>
                  <AppText variant="caption" color="#94A3B8">
                    ({totalOvers} ov)
                  </AppText>
                </View>
              </View>
            </View>

            {/* Overlapping White Panel Card with Target Equation & 3 Metrics */}
            <View style={styles.summaryWhitePanel}>
              {/* Target Equation Card with Target Icon */}
              <View style={styles.equationCardLight}>
                <AppIcon name="target" size={16} color="#DC2626" style={{ marginRight: 6 }} />
                <AppText variant="subtitle2" weight="900" color="#0F172A">
                  {equationText}
                </AppText>
              </View>

              {/* 3 Metrics with Icons */}
              <View style={styles.summaryMetricsRow}>
                {/* Metric 1: Run Rate */}
                <View style={styles.summaryMetricItem}>
                  <AppIcon name="activity" size={18} color="#2563EB" />
                  <AppText variant="caption" weight="700" color="#64748B" style={{ marginTop: 4 }}>
                    Run Rate
                  </AppText>
                  <AppText variant="subtitle1" weight="900" color="#0F172A">
                    {crr}
                  </AppText>
                </View>

                {/* Metric 2: Required RR */}
                <View style={[styles.summaryMetricItem, styles.statBoxDivider]}>
                  <AppIcon name="zap" size={18} color="#D97706" />
                  <AppText variant="caption" weight="700" color="#64748B" style={{ marginTop: 4 }}>
                    Required RR
                  </AppText>
                  <AppText variant="subtitle1" weight="900" color="#0F172A">
                    {rrr}
                  </AppText>
                </View>

                {/* Metric 3: Target */}
                <View style={styles.summaryMetricItem}>
                  <AppIcon name="award" size={18} color="#EAB308" />
                  <AppText variant="caption" weight="700" color="#64748B" style={{ marginTop: 4 }}>
                    Target
                  </AppText>
                  <AppText variant="subtitle1" weight="900" color="#0F172A">
                    {target}
                  </AppText>
                </View>
              </View>
            </View>

            {/* Key Players Card */}
            <AppCard variant="elevated" padding={spacing.md} style={styles.keyPlayersCard}>
              <AppText variant="subtitle2" weight="900" color="#0F172A" style={{ marginBottom: 12 }}>
                Key Players
              </AppText>

              {battersList.length === 0 ? (
                <View style={{ paddingVertical: spacing.sm, alignItems: 'center' }}>
                  <AppText variant="caption" color="#64748B">
                    Active players will be displayed once the innings commences.
                  </AppText>
                </View>
              ) : (
                <>
                  <View style={styles.playerItemRow}>
                    <View style={styles.playerAvatarCircle}>
                      <AppIcon name="user" size={16} color="#1D4ED8" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <AppText variant="body2" weight="800" color="#0F172A">
                        {battersList[0]?.playerName || 'Striker'}
                      </AppText>
                      <AppText variant="caption" color="#64748B">
                        {battersList[0]?.runs ?? 0} ({battersList[0]?.balls ?? 0} balls)
                      </AppText>
                    </View>
                    <View style={styles.notOutBadge}>
                      <AppText variant="caption" weight="800" color="#1D4ED8" style={{ fontSize: 11 }}>
                        {battersList[0]?.isNotOut ? 'Not Out' : 'Out'}
                      </AppText>
                    </View>
                  </View>

                  {battersList.length > 1 && (
                    <>
                      <View style={styles.itemDivider} />
                      <View style={styles.playerItemRow}>
                        <View style={[styles.playerAvatarCircle, { backgroundColor: '#FEF3C7' }]}>
                          <AppIcon name="user" size={16} color="#D97706" />
                        </View>
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <AppText variant="body2" weight="800" color="#0F172A">
                            {battersList[1]?.playerName || 'Non-Striker'}
                          </AppText>
                          <AppText variant="caption" color="#64748B">
                            {battersList[1]?.runs ?? 0} ({battersList[1]?.balls ?? 0} balls)
                          </AppText>
                        </View>
                        <View style={styles.captainBadge}>
                          <AppText variant="caption" weight="900" color="#475569" style={{ fontSize: 11 }}>
                            {battersList[1]?.isNotOut ? 'Not Out' : 'Out'}
                          </AppText>
                        </View>
                      </View>
                    </>
                  )}
                </>
              )}
            </AppCard>

            {/* Action Button: View Full Scorecard */}
            <TouchableOpacity
              onPress={() => setViewMode('scorecard')}
              style={styles.fullScorecardBtn}
              activeOpacity={0.8}
            >
              <AppIcon name="play" size={14} color="#1D4ED8" style={{ marginRight: 6 }} />
              <AppText variant="subtitle2" weight="800" color="#1D4ED8">
                View Full Scorecard →
              </AppText>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  headerTitle: {
    letterSpacing: -0.3,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerScorerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: borderRadius.pill,
  },

  // Top Mode Tabs (1. Scorecard | 2. Field View | 3. Summary)
  modeTabsBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 6,
  },
  modeTabPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: borderRadius.pill,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTabPillActive: {
    backgroundColor: '#1D4ED8',
  },

  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 40,
  },

  // Common Elements
  liveCenterRow: {
    alignItems: 'center',
    marginBottom: 6,
  },
  redLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEE2E2',
    borderColor: '#FECACA',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DC2626',
  },
  teamEmblemCircle: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },

  // MODE 1: Minimal Live Scorecard
  minimalCardWrapper: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: spacing.md,
    borderColor: '#E2E8F0',
    borderWidth: 1,
    ...shadows.sm,
  },
  teamsDuelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    marginTop: 4,
  },
  teamColLeft: {
    alignItems: 'center',
    width: 100,
  },
  teamColRight: {
    alignItems: 'center',
    width: 100,
  },
  vsText: {
    fontStyle: 'italic',
  },
  bigScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 4,
    gap: 6,
  },
  mainScoreNumber: {
    letterSpacing: -0.5,
  },
  mainScoreOvers: {
    fontSize: 16,
  },
  progressBarTrack: {
    height: 5,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
    marginHorizontal: spacing.md,
    marginBottom: 16,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#22C55E',
    borderRadius: 3,
  },
  subPillRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  subPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    backgroundColor: '#F1F5F9',
  },
  subPillActive: {
    backgroundColor: '#1D4ED8',
  },
  scorecardTableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderColor: '#E2E8F0',
    borderWidth: 1,
  },
  inningTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 8,
  },
  inningTogglePills: {
    flexDirection: 'row',
    gap: 4,
  },
  miniInningBtn: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  miniInningBtnActive: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  extrasRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  totalRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  footerRateRow: {
    paddingTop: 8,
    alignItems: 'center',
  },

  // MODE 2: Cricket Field View
  fieldViewWrapper: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  stadiumTopBanner: {
    backgroundColor: '#070E24',
    paddingTop: 12,
    paddingHorizontal: spacing.md,
    paddingBottom: 8,
    borderRadius: 20,
    alignItems: 'center',
  },
  stadiumTeamsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 8,
    marginTop: 4,
  },
  stadiumTeamCol: {
    alignItems: 'flex-start',
  },
  svgFieldContainer: {
    marginTop: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  floatingEquationPill: {
    position: 'absolute',
    bottom: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  statsCardRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginTop: 10,
    paddingVertical: 12,
    borderColor: '#E2E8F0',
    borderWidth: 1,
    ...shadows.sm,
  },
  statBoxCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statBoxDivider: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#F1F5F9',
  },
  ballsStripCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderColor: '#E2E8F0',
    borderWidth: 1,
    ...shadows.sm,
  },
  ballsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ballCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ballArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // MODE 3: Summary Panel
  summaryWrapper: {},
  summaryDarkCard: {
    backgroundColor: '#090E20',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    padding: spacing.md,
    paddingBottom: 26,
    ...shadows.md,
  },
  summaryDuelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 8,
  },
  summaryTeamCol: {
    alignItems: 'flex-start',
  },
  summaryVsText: {
    fontStyle: 'italic',
  },
  summaryWhitePanel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginTop: -16,
    padding: spacing.md,
    borderColor: '#E2E8F0',
    borderWidth: 1,
    ...shadows.md,
  },
  equationCardLight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  summaryMetricsRow: {
    flexDirection: 'row',
    marginTop: 14,
    paddingTop: 4,
  },
  summaryMetricItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPlayersCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderColor: '#E2E8F0',
    borderWidth: 1,
    marginTop: 12,
  },
  playerItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playerAvatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notOutBadge: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
  },
  captainBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#CBD5E1',
    borderWidth: 1,
  },
  itemDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  fullScorecardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: 14,
    marginTop: 14,
    paddingVertical: 12,
  },
});

export default MatchDetailScreen;
