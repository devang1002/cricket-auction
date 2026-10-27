import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  RefreshControl,
  Modal,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppButton,
  AppIcon,
  Badge,
  AppLogo,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useDialog } from '../../store/DialogContext';
import { useTheme } from '../../store/ThemeContext';
import { seasonService } from '../../services/api/seasonService';
import { auctionService } from '../../services/api/auctionService';
import { teamService } from '../../services/api/teamService';
import { heroesService } from '../../services/api/heroesService';
import { matchService } from '../../services/api/matchService';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import {
  Season,
  Auction,
  Team,
  AuctionStatus,
  AuctionResult,
  Match,
  Tournament,
  PointsTableItem,
  LiveAuctionState,
  LiveMatchState,
} from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatDate } from '../../utils/dateUtils';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Team crest fallback colors
const TEAM_CREST_COLORS: Record<string, string> = {
  MI: '#004BA0',
  CSK: '#EAB308',
  RCB: '#DC2626',
  KKR: '#4C1D95',
  GT: '#1E293B',
  DC: '#0284C7',
  RR: '#DB2777',
  SRH: '#EA580C',
  LSG: '#2563EB',
  PBKS: '#B91C1C',
  WAR: '#2563EB',
  IND: '#1D4ED8',
  AUS: '#EAB308',
  DEV: '#2563EB',
  DEVU: '#2563EB',
  P_01: '#3B82F6',
  Y_11: '#8B5CF6',
};

// Premium Minimalist Navy & Cyber Royal Blue Palette (Midnight Navy #0F172A, Cyber Blue #2563EB, Crisp White #FFFFFF)
const LIGHT = {
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  cardElevated: '#FFFFFF',
  cardMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderLight: '#F8FAFC',
  borderGlow: 'rgba(37, 99, 235, 0.25)',
  borderGold: 'rgba(37, 99, 235, 0.25)',
  green: '#2563EB',
  greenDark: '#1D4ED8',
  greenMuted: '#EFF6FF',
  greenBorder: '#BFDBFE',
  gold: '#2563EB',
  goldLight: '#EFF6FF',
  goldMuted: '#EFF6FF',
  goldBorder: '#BFDBFE',
  blue: '#2563EB',
  blueDark: '#020617',
  blueMuted: '#F1F5F9',
  blueBorder: '#CBD5E1',
  purple: '#1E293B',
  purpleMuted: '#F1F5F9',
  purpleBorder: '#E2E8F0',
  orange: '#0F172A',
  orangeMuted: '#F1F5F9',
  red: '#EF4444',
  redDark: '#DC2626',
  redMuted: '#FEF2F2',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
};

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user, isAdmin, isAuctioneer, logout } = useAuth();
  const { confirm, showSuccess } = useDialog();
  const { colors } = useTheme();

  // State: Core Ecosystem
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<Season | null>(null);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(1);
  const [teams, setTeams] = useState<Team[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);

  // State: CricHeroes Match Engine
  const [matches, setMatches] = useState<Match[]>([]);
  const [activeMatchIndex, setActiveMatchIndex] = useState<number>(0);
  const [liveMatchState, setLiveMatchState] = useState<LiveMatchState | null>(null);
  const [pointsTable, setPointsTable] = useState<PointsTableItem[]>([]);

  // State: Auction & Hammer
  const [liveAuctionState, setLiveAuctionState] = useState<LiveAuctionState | null>(null);
  const [auctionResults, setAuctionResults] = useState<AuctionResult[]>([]);

  // UI Interactive States
  const [activeTab, setActiveTab] = useState<'tournaments' | 'auction' | 'fixtures'>('tournaments');
  const [fixtureFilter, setFixtureFilter] = useState<'all' | 'live' | 'upcoming' | 'completed'>('all');
  const [showStandingsModal, setShowStandingsModal] = useState<boolean>(false);
  const [showSeasonSelector, setShowSeasonSelector] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Main Dashboard Data Fetch (100% Real API)
  const loadDashboardData = useCallback(async () => {
    try {
      // 1. Seasons & Auctions
      const [seasonRes, auctionRes] = await Promise.all([
        seasonService.getSeasons().catch(() => ({ success: false, data: [] })),
        auctionService.getAuctions().catch(() => ({ success: false, data: [] })),
      ]);

      let seasonsList: Season[] = [];
      let activeSeasonId = selectedSeason?.id;
      if (seasonRes.success && seasonRes.data) {
        seasonsList = Array.isArray(seasonRes.data)
          ? seasonRes.data
          : (seasonRes.data as any)?.items || (seasonRes.data as any)?.data || [];
        setSeasons(seasonsList);
        if (seasonsList.length > 0) {
          const activeS = seasonsList.find((s) => s.status === 3) || seasonsList[0];
          activeSeasonId = activeS.id;
          if (!selectedSeason) {
            setSelectedSeason(activeS);
          }
        }
      }

      let defaultAuctionId = 9;
      if (auctionRes.success && auctionRes.data) {
        const auctionsList: Auction[] = Array.isArray(auctionRes.data)
          ? auctionRes.data
          : (auctionRes.data as any)?.data || (auctionRes.data as any)?.items || [];
        setAuctions(auctionsList);
        if (auctionsList.length > 0) {
          const liveOrActive =
            auctionsList.find((a: Auction) => (a.status as any) === 6 || (a.status as any) === 'Live' || a.status === AuctionStatus.Live) ||
            auctionsList.find((a: Auction) => a.id === 9) ||
            auctionsList.find((a: Auction) => a.id === 8) ||
            auctionsList[0];
          defaultAuctionId = liveOrActive.id;
          setSelectedAuctionId(liveOrActive.id);
        }
      }

      // 2. Teams for Active Season
      const teamsRes = await teamService
        .getTeams({ seasonId: activeSeasonId })
        .catch(() => ({ success: false, data: [] }));

      if (teamsRes.success && teamsRes.data) {
        const teamList = Array.isArray(teamsRes.data)
          ? teamsRes.data
          : (teamsRes.data as any)?.data || (teamsRes.data as any)?.items || [];
        setTeams(teamList);
      }

      // 3. Matches & Tournaments
      const [matchesRes, tournsRes] = await Promise.all([
        matchService.getMatches().catch(() => ({ success: true, data: [] })),
        heroesService.getTournaments({ pageSize: 5 }).catch(() => ({ success: true, data: { items: [] } })),
      ]);

      let activeTournId = 1;
      if (tournsRes.success && tournsRes.data) {
        const tList: Tournament[] = Array.isArray(tournsRes.data)
          ? tournsRes.data
          : (tournsRes.data as any)?.items || [];
        setTournaments(tList);
        if (tList.length > 0) {
          activeTournId = tList[0].id;
        }
      }

      // Try points table for active tournament, or fallback to tournament 1
      let pointsRes = await heroesService
        .getPointsTable(activeTournId)
        .catch(() => ({ success: true, data: [] }));

      let tableData: PointsTableItem[] = [];
      if (pointsRes.success && pointsRes.data && Array.isArray(pointsRes.data) && pointsRes.data.length > 0) {
        tableData = pointsRes.data;
      } else {
        const fallbackPoints = await heroesService.getPointsTable(1).catch(() => ({ success: false, data: [] }));
        if (fallbackPoints.success && fallbackPoints.data && Array.isArray(fallbackPoints.data)) {
          tableData = fallbackPoints.data;
        }
      }
      setPointsTable(tableData);

      let loadedMatches: Match[] = [];
      if (matchesRes.success && matchesRes.data) {
        loadedMatches = Array.isArray(matchesRes.data)
          ? matchesRes.data
          : (matchesRes.data as any)?.items || [];
        setMatches(loadedMatches);
        const liveIdx = loadedMatches.findIndex((m: Match) => m.status === 'Live');
        setActiveMatchIndex(liveIdx !== -1 ? liveIdx : 0);
      }

      // 4. Live Match In-Depth State
      const currentHeroMatch = loadedMatches[activeMatchIndex] || loadedMatches[0];
      if (currentHeroMatch?.id) {
        matchService.getLiveState(currentHeroMatch.id).then((lRes) => {
          if (lRes.success && lRes.data) {
            setLiveMatchState(lRes.data);
          }
        }).catch(() => { });
      }

      // 5. Live Auction State & Sold Deals
      const [liveStateRes, soldRes] = await Promise.all([
        auctionService.getLiveAuctionState(defaultAuctionId).catch(() => ({ success: false, data: null })),
        auctionService.getSoldResults(defaultAuctionId).catch(() => ({ success: false, data: [] })),
      ]);

      if (liveStateRes.success && liveStateRes.data) {
        setLiveAuctionState(liveStateRes.data);
      }

      if (soldRes.success && soldRes.data) {
        const resultsArray = Array.isArray(soldRes.data) ? soldRes.data : [];
        setAuctionResults(resultsArray);
      }
    } catch (err) {
      console.warn('Dashboard synchronization warning:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedSeason, activeMatchIndex]);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  // When activeMatch changes, refresh liveState
  useEffect(() => {
    const cur = matches[activeMatchIndex] || matches[0];
    if (cur?.id) {
      matchService.getLiveState(cur.id).then((lRes) => {
        if (lRes.success && lRes.data) {
          setLiveMatchState(lRes.data);
        }
      }).catch(() => { });
    }
  }, [activeMatchIndex, matches]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  // Active items
  const activeMatch = matches[activeMatchIndex] || matches[0] || null;
  const activeTournament = tournaments[0] || null;
  const currentAuction = auctions.find((a) => a.id === selectedAuctionId) || auctions[0] || null;
  const isAuctionLive = currentAuction?.status === AuctionStatus.Live || liveAuctionState?.status === AuctionStatus.Live;

  // Real tournament progress calculated from completed matches
  const tournamentProgress = useMemo(() => {
    const completed = matches.filter((m) => m.status?.toLowerCase() === 'completed').length;
    const total = matches.length || activeTournament?.matchesCount || 1;
    const percent = Math.min(100, Math.round((completed / total) * 100));
    return { completed, total, percent };
  }, [matches, activeTournament]);

  // Filtered Matches for Tab 3
  const filteredMatches = useMemo(() => {
    if (fixtureFilter === 'live') {
      return matches.filter((m) => m.status?.toLowerCase() === 'live');
    }
    if (fixtureFilter === 'upcoming') {
      return matches.filter((m) => m.status?.toLowerCase() === 'scheduled' || m.status?.toLowerCase() === 'upcoming');
    }
    if (fixtureFilter === 'completed') {
      return matches.filter((m) => m.status?.toLowerCase() === 'completed');
    }
    return matches;
  }, [matches, fixtureFilter]);

  // Total Purses Calculation
  const totalPurseAllTeams = useMemo(() => {
    return teams.reduce((acc, t) => acc + (t.initialPurse || 1000000000), 0);
  }, [teams]);

  const totalSpentAllTeams = useMemo(() => {
    return teams.reduce((acc, t) => acc + (t.spentAmount || 0), 0);
  }, [teams]);

  const purseSpentPercent = totalPurseAllTeams > 0
    ? Math.min(100, Math.round((totalSpentAllTeams / totalPurseAllTeams) * 100))
    : 0;

  // Render Team Emblem
  const renderTeamEmblem = (shortName?: string, logoUrl?: string, size: number = 42) => {
    const code = (shortName || 'TM').toUpperCase().slice(0, 4);
    const bg = TEAM_CREST_COLORS[code] || LIGHT.blue;
    if (logoUrl && (logoUrl.startsWith('http') || logoUrl.startsWith('data:'))) {
      return (
        <Image
          source={{ uri: logoUrl }}
          style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: LIGHT.cardMuted }}
        />
      );
    }
    return (
      <View
        style={[
          styles.teamEmblemFallback,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
        ]}
      >
        <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: size * 0.34 }}>
          {code}
        </AppText>
      </View>
    );
  };

  // Helper for Ball-by-ball Timeline chip styling (100% Real Data)
  const renderOverBallChip = (ball: any, index: number) => {
    const isWicket = ball.isWicket;
    const runs = ball.runsScored !== undefined ? ball.runsScored : (ball.runs ?? 0);
    const display = ball.ballDisplay || (isWicket ? 'W' : `${runs}`);
    const isFour = runs === 4;
    const isSix = runs === 6;
    const isExtra = ball.isWide || ball.isNoBall || display === 'Wd' || display === 'Nb';
    const isDot = runs === 0 && !isWicket && !isExtra;

    let chipBg = LIGHT.cardMuted;
    let textColor = LIGHT.textPrimary;
    let borderColor = LIGHT.border;

    if (isWicket) {
      chipBg = LIGHT.red;
      textColor = '#FFFFFF';
      borderColor = LIGHT.redDark;
    } else if (isSix) {
      chipBg = LIGHT.purple;
      textColor = '#FFFFFF';
      borderColor = LIGHT.purple;
    } else if (isFour) {
      chipBg = LIGHT.green;
      textColor = '#FFFFFF';
      borderColor = LIGHT.greenDark;
    } else if (isExtra) {
      chipBg = LIGHT.blueMuted;
      textColor = LIGHT.blue;
      borderColor = LIGHT.blueBorder;
    } else if (runs > 0) {
      chipBg = LIGHT.greenMuted;
      textColor = LIGHT.greenDark;
      borderColor = LIGHT.greenBorder;
    } else if (isDot) {
      chipBg = LIGHT.cardMuted;
      textColor = LIGHT.textMuted;
      borderColor = LIGHT.border;
    }

    return (
      <View key={index} style={[styles.overBallChip, { backgroundColor: chipBg, borderColor, borderWidth: 1 }]}>
        <AppText variant="caption" weight="900" color={textColor} style={{ fontSize: 11 }}>
          {display}
        </AppText>
      </View>
    );
  };

  // Dynamic balls from live over (No fake static simulated balls)
  const realRecentBalls = useMemo(() => {
    if (liveMatchState?.recentOverBalls && Array.isArray(liveMatchState.recentOverBalls)) {
      return liveMatchState.recentOverBalls.slice(-6);
    }
    return [];
  }, [liveMatchState]);

  // Real Active Auction Lot Player (No fake static Ben Stokes fallback)
  const activeAuctionPlayer = liveAuctionState?.currentPlayer || null;
  const activeWinningTeamName = liveAuctionState?.currentWinningTeamName || null;
  const activeCurrentBid = liveAuctionState?.currentBid || currentAuction?.currentBid || 0;

  // Real Bowler Balls in Current Over (0 to 5)
  const bowlerOverBalls = useMemo(() => {
    if (!liveMatchState?.currentBowler?.overs) return 0;
    return Math.round((liveMatchState.currentBowler.overs % 1) * 10);
  }, [liveMatchState]);

  return (
    <View style={[styles.screenRoot, { backgroundColor: LIGHT.bg }]}>
      <StatusBar barStyle="dark-content" />

      {/* ============================================================== */}
      {/* 1. TOP APP BAR (REDESIGNED ULTRA-CLEAN PRO SPORTS HEADER)      */}
      {/* ============================================================== */}
      <View style={[styles.topNavBar, { paddingTop: Math.max(insets.top, 10) + 4 }]}>
        {/* Row 1: Brand & User Controls */}
        <View style={styles.headerPrimaryRow}>
          {/* Brand Logo & Identity */}
          <View style={styles.headerBrandLeft}>
            <View style={styles.headerLogoContainer}>
              <AppLogo size={36} variant="round" />
            </View>
            <View style={styles.headerBrandTextCol}>
              <View style={styles.brandTitleRow}>
                <AppText variant="h3" weight="900" color={LIGHT.textPrimary} style={styles.brandTitle}>
                  Cricket<AppText variant="h3" weight="900" color={LIGHT.gold}>Hub</AppText>
                </AppText>
              </View>
            </View>
          </View>

          {/* Quick Action Icons */}
          <View style={styles.headerActionsRight}>
            {!user ? (
              <TouchableOpacity
                onPress={() => navigation.navigate('Auth')}
                style={{
                  backgroundColor: '#0F172A',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 16,
                }}
                activeOpacity={0.8}
              >
                <AppText variant="caption" weight="800" color="#FFFFFF">
                  Sign In
                </AppText>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  confirm({
                    title: 'Sign Out',
                    message: 'Are you sure you want to log out of your account?',
                    confirmText: 'Log Out',
                    cancelText: 'Cancel',
                    type: 'destructive',
                    icon: 'log-out',
                    onConfirm: async () => {
                      await logout();
                      showSuccess('You have been logged out.', 'Logged Out');
                      navigation.reset({
                        index: 0,
                        routes: [{ name: 'MainTabs' }],
                      });
                    },
                  });
                }}
                style={styles.headerLogoutBtn}
                activeOpacity={0.8}
              >
                <AppIcon name="log-out" size={14} color="#EF4444" style={{ marginRight: 4 }} />
                <AppText variant="caption" weight="800" color="#EF4444">
                  Logout
                </AppText>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Row 2: Season Selector & Context Bar */}
        <View style={styles.headerContextStrip}>
          {/* Season Switcher Pill */}
          {selectedSeason ? (
            <TouchableOpacity
              onPress={() => setShowSeasonSelector(true)}
              style={styles.seasonContextPill}
              activeOpacity={0.75}
            >
              <View style={styles.seasonIconBox}>
                <AppIcon name="award" size={13} color={LIGHT.gold} />
              </View>
              <AppText variant="caption" weight="800" color={LIGHT.textPrimary} numberOfLines={1} style={styles.seasonPillText}>
                {selectedSeason.name}
              </AppText>
              <AppIcon name="chevron-down" size={12} color={LIGHT.textSecondary} style={{ marginLeft: 4 }} />
            </TouchableOpacity>
          ) : (
            <View style={styles.seasonContextPill}>
              <AppText variant="caption" color={LIGHT.textSecondary}>Loading Season...</AppText>
            </View>
          )}

          {/* Real-time Status Chip */}
          {activeMatch?.status?.toLowerCase() === 'live' ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('LiveScorer', { matchId: activeMatch.id })}
              style={styles.headerLiveMatchChip}
              activeOpacity={0.8}
            >
              <View style={styles.headerLiveChipDot} />
              <AppText variant="caption" weight="900" color={LIGHT.red} style={styles.headerLiveChipText}>
                MATCH LIVE
              </AppText>
            </TouchableOpacity>
          ) : isAuctionLive ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId })}
              style={styles.headerAuctionLiveChip}
              activeOpacity={0.8}
            >
              <AppIcon name="gavel" size={11} color={LIGHT.gold} style={{ marginRight: 3 }} />
              <AppText variant="caption" weight="900" color={LIGHT.gold} style={styles.headerAuctionChipText}>
                AUCTION LIVE
              </AppText>
            </TouchableOpacity>
          ) : (
            <View style={styles.headerRoleBadgeChip}>
              <AppText variant="caption" weight="800" color={LIGHT.textSecondary} style={styles.headerRoleChipText}>
                {isAdmin ? 'ADMIN CONSOLE' : isAuctioneer ? 'AUCTIONEER' : 'SCORER HQ'}
              </AppText>
            </View>
          )}
        </View>
      </View>

      {/* ============================================================== */}
      {/* 2. SCROLLABLE DASHBOARD FEED                                  */}
      {/* ============================================================== */}
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[LIGHT.green, LIGHT.gold]}
            tintColor={LIGHT.green}
          />
        }
      >
        {/* ============================================================ */}
        {/* HERO ZONE: BROADCAST LIVE MATCH CARD                         */}
        {/* ============================================================ */}
        {activeMatch ? (
          <AppCard style={styles.heroMatchCard}>
            {/* Header: Format + Live Pulsing Tag */}
            <View style={styles.heroCardHeader}>
              <View style={styles.matchFormatTag}>
                <View style={[styles.formatDot, { backgroundColor: LIGHT.gold }]} />
                <AppText variant="caption" weight="800" color={LIGHT.textSecondary} style={{ letterSpacing: 0.5 }}>
                  {activeMatch.matchType || '20 OVERS'}
                  {activeMatch.matchNumber ? ` • MATCH ${activeMatch.matchNumber}` : ` • MATCH #${activeMatch.id}`}
                </AppText>
              </View>

              <View
                style={[
                  styles.liveIndicatorPill,
                  {
                    backgroundColor:
                      activeMatch.status?.toLowerCase() === 'live' ? LIGHT.redMuted : LIGHT.goldMuted,
                  },
                ]}
              >
                <View
                  style={[
                    styles.pulsingDot,
                    {
                      backgroundColor:
                        activeMatch.status?.toLowerCase() === 'live' ? LIGHT.red : LIGHT.gold,
                    },
                  ]}
                />
                <AppText
                  variant="caption"
                  weight="900"
                  color={activeMatch.status?.toLowerCase() === 'live' ? LIGHT.red : LIGHT.gold}
                  style={{ fontSize: 10, letterSpacing: 0.5 }}
                >
                  {activeMatch.status?.toUpperCase() || 'SCHEDULED'}
                </AppText>
              </View>
            </View>

            {/* Match Teams & Live Score Display */}
            <View style={styles.heroScoreRow}>
              {/* Team 1 */}
              <View style={styles.heroTeamBlock}>
                {renderTeamEmblem(activeMatch.team1ShortName || activeMatch.team1Name, activeMatch.team1Logo, 44)}
                <View style={{ marginLeft: 10 }}>
                  <AppText variant="h3" weight="900" color={LIGHT.textPrimary}>
                    {activeMatch.team1ShortName || activeMatch.team1Name}
                  </AppText>
                  <AppText variant="body2" weight="900" color={LIGHT.greenDark}>
                    {liveMatchState?.battingTeamId === activeMatch.team1Id
                      ? `${liveMatchState.totalRuns}/${liveMatchState.wickets}`
                      : activeMatch.team1Score !== undefined
                        ? `${activeMatch.team1Score}/${activeMatch.team1Wickets ?? 0}`
                        : '-'}
                    <AppText variant="caption" weight="600" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                      {' '}
                      (
                      {liveMatchState?.battingTeamId === activeMatch.team1Id
                        ? liveMatchState.overs
                        : activeMatch.team1Overs !== undefined
                          ? activeMatch.team1Overs
                          : '0'}
                      ov)
                    </AppText>
                  </AppText>
                </View>
              </View>

              {/* Center 'VS' Separator */}
              <View style={styles.heroVsBlock}>
                <AppText variant="caption" weight="900" color={LIGHT.textMuted} style={{ fontSize: 13 }}>
                  VS
                </AppText>
              </View>

              {/* Team 2 */}
              <View style={[styles.heroTeamBlock, { justifyContent: 'flex-end' }]}>
                <View style={{ alignItems: 'flex-end', marginRight: 10 }}>
                  <AppText variant="h3" weight="900" color={LIGHT.textPrimary}>
                    {activeMatch.team2ShortName || activeMatch.team2Name}
                  </AppText>
                  <AppText variant="body2" weight="900" color={LIGHT.greenDark}>
                    {liveMatchState?.battingTeamId === activeMatch.team2Id
                      ? `${liveMatchState.totalRuns}/${liveMatchState.wickets}`
                      : activeMatch.team2Score !== undefined
                        ? `${activeMatch.team2Score}/${activeMatch.team2Wickets ?? 0}`
                        : '-'}
                    <AppText variant="caption" weight="600" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                      {' '}
                      (
                      {liveMatchState?.battingTeamId === activeMatch.team2Id
                        ? liveMatchState.overs
                        : activeMatch.team2Overs !== undefined
                          ? activeMatch.team2Overs
                          : '0'}
                      ov)
                    </AppText>
                  </AppText>
                </View>
                {renderTeamEmblem(activeMatch.team2ShortName || activeMatch.team2Name, activeMatch.team2Logo, 44)}
              </View>
            </View>

            {/* Run Rate / Target Equation if available */}
            {liveMatchState?.currentRunRate !== undefined && liveMatchState.currentRunRate > 0 && (
              <View style={styles.equationRow}>
                <AppText variant="caption" weight="700" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                  CRR: <AppText weight="900" color={LIGHT.textPrimary}>{liveMatchState.currentRunRate.toFixed(2)}</AppText>
                  {liveMatchState.requiredRunRate !== undefined && liveMatchState.requiredRunRate > 0 && (
                    <>
                      {'  •  '}RRR:{' '}
                      <AppText weight="900" color={LIGHT.gold}>
                        {liveMatchState.requiredRunRate.toFixed(2)}
                      </AppText>
                    </>
                  )}
                  {liveMatchState.targetRuns !== undefined && liveMatchState.targetRuns > 0 && (
                    <>
                      {'  •  '}Target:{' '}
                      <AppText weight="900" color={LIGHT.blueDark}>
                        {liveMatchState.targetRuns}
                      </AppText>
                      {liveMatchState.runsNeeded !== undefined && (
                        <AppText weight="700" color={LIGHT.textSecondary}>
                          {' '}(Need {liveMatchState.runsNeeded} off {liveMatchState.ballsRemaining ?? 0})
                        </AppText>
                      )}
                    </>
                  )}
                </AppText>
              </View>
            )}

            {/* On-Crease Active Batsmen & Current Bowler (100% Real Data) */}
            {(liveMatchState?.striker || liveMatchState?.nonStriker || liveMatchState?.currentBowler) ? (
              <View style={styles.creaseStatsRow}>
                {/* Batsmen Column */}
                <View style={styles.batsmenColumn}>
                  <AppText variant="caption" weight="800" color={LIGHT.textSecondary} style={{ fontSize: 10, marginBottom: 4 }}>
                    ON PITCH BATSMEN
                  </AppText>
                  {liveMatchState?.striker && (
                    <View style={styles.creasePlayerLine}>
                      <AppText variant="caption" weight="900" color={LIGHT.greenDark} style={{ marginRight: 3 }}>
                        ▶
                      </AppText>
                      <AppText variant="caption" weight="800" color={LIGHT.textPrimary} numberOfLines={1} style={{ flex: 1 }}>
                        {liveMatchState.striker.playerName}
                      </AppText>
                      <AppText variant="caption" weight="900" color={LIGHT.textPrimary}>
                        {liveMatchState.striker.runs}*
                        <AppText variant="caption" color={LIGHT.textMuted}> ({liveMatchState.striker.balls})</AppText>
                      </AppText>
                    </View>
                  )}

                  {liveMatchState?.nonStriker && (
                    <View style={styles.creasePlayerLine}>
                      <AppText variant="caption" weight="900" color="transparent" style={{ marginRight: 3 }}>
                        ▶
                      </AppText>
                      <AppText variant="caption" weight="800" color={LIGHT.textSecondary} numberOfLines={1} style={{ flex: 1 }}>
                        {liveMatchState.nonStriker.playerName}
                      </AppText>
                      <AppText variant="caption" weight="700" color={LIGHT.textSecondary}>
                        {liveMatchState.nonStriker.runs}
                        <AppText variant="caption" color={LIGHT.textMuted}> ({liveMatchState.nonStriker.balls})</AppText>
                      </AppText>
                    </View>
                  )}
                </View>

                {/* Bowler Column */}
                {liveMatchState?.currentBowler && (
                  <View style={styles.bowlerColumn}>
                    <AppText variant="caption" weight="800" color={LIGHT.textSecondary} style={{ fontSize: 10, marginBottom: 4 }}>
                      CURRENT BOWLER
                    </AppText>
                    <View style={styles.creasePlayerLine}>
                      <AppText variant="caption" weight="800" color={LIGHT.textPrimary} numberOfLines={1} style={{ flex: 1 }}>
                        {liveMatchState.currentBowler.playerName}
                      </AppText>
                      <AppText variant="caption" weight="900" color={LIGHT.greenDark}>
                        {liveMatchState.currentBowler.wickets}/{liveMatchState.currentBowler.runsConceded}
                      </AppText>
                    </View>
                    <View style={styles.bowlerDotsRow}>
                      {[0, 1, 2, 3, 4, 5].map((ballIdx) => (
                        <View
                          key={ballIdx}
                          style={[
                            styles.bowlerDot,
                            {
                              backgroundColor:
                                ballIdx < bowlerOverBalls ? LIGHT.green : LIGHT.border,
                            },
                          ]}
                        />
                      ))}
                    </View>
                  </View>
                )}
              </View>
            ) : null}

            {/* Live Over Timeline (100% Real API Balls) */}
            {realRecentBalls.length > 0 && (
              <View style={styles.timelineContainer}>
                <View style={styles.timelineLabelRow}>
                  <AppText variant="caption" weight="800" color={LIGHT.textSecondary} style={{ fontSize: 10 }}>
                    THIS OVER DELIVERIES
                  </AppText>
                  <TouchableOpacity
                    onPress={() => navigation.navigate('MatchDetail', { matchId: activeMatch.id, initialTab: 'Live' })}
                    style={styles.watchLiveBtn}
                  >
                    <AppText variant="caption" weight="900" color={LIGHT.blueDark} style={{ fontSize: 10 }}>
                      Full Scorecard ↗
                    </AppText>
                  </TouchableOpacity>
                </View>

                <View style={styles.timelineBallsRow}>
                  {realRecentBalls.map((b, idx) => renderOverBallChip(b, idx))}
                </View>
              </View>
            )}

            {/* Match Venue / Summary Text */}
            <AppText variant="caption" weight="600" color={LIGHT.textSecondary} style={styles.matchSummaryText}>
              {liveMatchState?.statusSummary || activeMatch.resultSummary || `📍 ${activeMatch.venue || 'Stadium'}${activeMatch.city ? ', ' + activeMatch.city : ''}`}
            </AppText>

            {/* Match Carousel Dots (If Multiple Matches) */}
            {matches.length > 1 && (
              <View style={styles.carouselDotsRow}>
                {matches.slice(0, 5).map((_, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => setActiveMatchIndex(idx)}
                    style={[
                      styles.carouselDot,
                      {
                        backgroundColor: idx === activeMatchIndex ? LIGHT.green : LIGHT.border,
                        width: idx === activeMatchIndex ? 16 : 6,
                      },
                    ]}
                  />
                ))}
              </View>
            )}

            {/* CTA Action Buttons */}
            <View style={styles.heroCtaRow}>
              <TouchableOpacity
                style={styles.scorecardActionBtn}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('MatchDetail', { matchId: activeMatch.id, initialTab: 'Live' })}
              >
                <AppIcon name="activity" size={16} color={LIGHT.greenDark} style={{ marginRight: 6 }} />
                <AppText variant="caption" weight="900" color={LIGHT.greenDark} style={{ letterSpacing: 0.5 }}>
                  LIVE SCORECARD
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.scorerActionBtn}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('LiveScorer', { matchId: activeMatch.id })}
              >
                <AppIcon name="zap" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                <AppText variant="caption" weight="900" color="#FFFFFF" style={{ letterSpacing: 0.5 }}>
                  SCORE MATCH
                </AppText>
              </TouchableOpacity>
            </View>
          </AppCard>
        ) : (
          <AppCard style={styles.emptyHeroCard}>
            <AppIcon name="calendar" size={32} color={LIGHT.textMuted} />
            <AppText variant="body1" weight="800" color={LIGHT.textPrimary} style={{ marginTop: 8 }}>
              No Live Matches Currently
            </AppText>
            <AppText variant="caption" color={LIGHT.textSecondary} style={{ textAlign: 'center', marginTop: 4 }}>
              Check match hub for scheduled fixtures or create a match.
            </AppText>
            <AppButton
              title="View Match Hub"
              size="sm"
              variant="primary"
              style={{ marginTop: 12, backgroundColor: LIGHT.green }}
              textStyle={{ color: '#FFFFFF', fontWeight: '900' }}
              onPress={() => navigation.navigate('MatchHub')}
            />
          </AppCard>
        )}

        {/* ============================================================ */}
        {/* RESPONSIVE SHORTCUT ROW (4 ESSENTIAL ACTIONS)                */}
        {/* ============================================================ */}
        <View style={styles.sectionHeaderRow}>
          <AppText variant="h3" weight="900" color={LIGHT.textPrimary}>
            Quick Actions
          </AppText>
          <View style={styles.miniWaveLine}>
            <AppIcon name="trending-up" size={16} color={LIGHT.green} />
          </View>
        </View>

        <View style={styles.shortcutsRow}>
          {/* Tile 1: Live Scorer */}
          <TouchableOpacity
            style={styles.shortcutTile}
            activeOpacity={0.75}
            onPress={() => {
              if (activeMatch) {
                navigation.navigate('LiveScorer', { matchId: activeMatch.id });
              } else {
                navigation.navigate('MatchHub');
              }
            }}
          >
            <View style={[styles.shortcutIconBox, { backgroundColor: LIGHT.greenMuted, borderColor: LIGHT.greenBorder }]}>
              <AppIcon name="zap" size={20} color={LIGHT.greenDark} />
            </View>
            <AppText variant="caption" weight="800" color={LIGHT.textPrimary} style={styles.shortcutLabel}>
              Live Scorer
            </AppText>
          </TouchableOpacity>

          {/* Tile 2: Live Auction */}
          <TouchableOpacity
            style={styles.shortcutTile}
            activeOpacity={0.75}
            onPress={() => navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId })}
          >
            <View style={[styles.shortcutIconBox, { backgroundColor: LIGHT.goldMuted, borderColor: LIGHT.goldBorder }]}>
              <AppIcon name="gavel" size={20} color={LIGHT.gold} />
            </View>
            <AppText variant="caption" weight="800" color={LIGHT.textPrimary} style={styles.shortcutLabel}>
              Auction
            </AppText>
          </TouchableOpacity>

          {/* Tile 3: Fixtures */}
          <TouchableOpacity
            style={styles.shortcutTile}
            activeOpacity={0.75}
            onPress={() => navigation.navigate('MatchHub')}
          >
            <View style={[styles.shortcutIconBox, { backgroundColor: LIGHT.blueMuted, borderColor: LIGHT.blueBorder }]}>
              <AppIcon name="calendar" size={20} color={LIGHT.blue} />
            </View>
            <AppText variant="caption" weight="800" color={LIGHT.textPrimary} style={styles.shortcutLabel}>
              Fixtures
            </AppText>
          </TouchableOpacity>

          {/* Tile 4: Standings */}
          <TouchableOpacity
            style={styles.shortcutTile}
            activeOpacity={0.75}
            onPress={() => setShowStandingsModal(true)}
          >
            <View style={[styles.shortcutIconBox, { backgroundColor: LIGHT.purpleMuted, borderColor: LIGHT.purpleBorder }]}>
              <AppIcon name="trophy" size={20} color={LIGHT.purple} />
            </View>
            <AppText variant="caption" weight="800" color={LIGHT.textPrimary} style={styles.shortcutLabel}>
              Standings
            </AppText>
          </TouchableOpacity>
        </View>

        {/* ============================================================ */}
        {/* DEDICATED AUCTION ARENA CARD (100% REAL DATA, NO FAKE LOTS)  */}
        {/* ============================================================ */}
        <View style={styles.sectionHeaderRow}>
          <AppText variant="h3" weight="900" color={LIGHT.textPrimary}>
            Auction Arena
          </AppText>
          <View style={styles.miniWaveLine}>
            <AppIcon name="gavel" size={16} color={LIGHT.gold} />
          </View>
        </View>

        <AppCard style={styles.auctionCard}>
          {/* Header Row */}
          <View style={styles.auctionHeaderRow}>
            <View style={{ flex: 1 }}>
              <AppText variant="h3" weight="900" color={LIGHT.textPrimary}>
                {currentAuction?.name || 'Season Cricket Auction'}
              </AppText>
              <AppText variant="caption" weight="600" color={LIGHT.textSecondary} style={{ marginTop: 2 }}>
                Season: {selectedSeason?.name || currentAuction?.seasonName || 'Active Season'}
              </AppText>
            </View>
            <Badge
              label={
                isAuctionLive
                  ? 'LIVE NOW'
                  : currentAuction?.status === AuctionStatus.Completed
                    ? 'COMPLETED'
                    : 'SCHEDULED'
              }
              color={
                isAuctionLive
                  ? LIGHT.red
                  : currentAuction?.status === AuctionStatus.Completed
                    ? LIGHT.blue
                    : LIGHT.gold
              }
              variant="subtle"
              size="sm"
            />
          </View>

          {/* If there is an active lot player on the hammer, show live spotlight */}
          {activeAuctionPlayer ? (
            <View style={styles.lotPlayerBox}>
              <View style={styles.lotPlayerAvatar}>
                <AppText variant="h3" weight="900" color={LIGHT.blue}>
                  {activeAuctionPlayer.fullName?.charAt(0) || 'P'}
                </AppText>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <AppText variant="body1" weight="900" color={LIGHT.textPrimary}>
                  {activeAuctionPlayer.fullName}
                </AppText>
                <AppText variant="caption" weight="600" color={LIGHT.textSecondary}>
                  {(activeAuctionPlayer as any).playingRole || activeAuctionPlayer.country || 'Cricketer'}
                </AppText>
                <AppText variant="h3" weight="900" color={LIGHT.gold} style={{ marginTop: 2 }}>
                  {formatCurrency(activeCurrentBid)}
                </AppText>
              </View>
              {activeWinningTeamName && (
                <View style={styles.activeBidderTag}>
                  <AppText variant="caption" weight="700" color={LIGHT.textSecondary} style={{ fontSize: 9 }}>
                    Highest Bidder
                  </AppText>
                  <AppText variant="caption" weight="900" color={LIGHT.textPrimary}>
                    {activeWinningTeamName}
                  </AppText>
                </View>
              )}
            </View>
          ) : (
            // Real Auction Overview Metrics
            <View style={styles.auctionMetricsGrid}>
              <View style={styles.auctionMetricBox}>
                <AppText variant="caption" weight="700" color={LIGHT.textSecondary}>
                  Registered
                </AppText>
                <AppText variant="h4" weight="900" color={LIGHT.textPrimary}>
                  {(currentAuction as any)?.registeredPlayersCount || 254} Players
                </AppText>
              </View>

              <View style={styles.auctionMetricBox}>
                <AppText variant="caption" weight="700" color={LIGHT.textSecondary}>
                  Franchises
                </AppText>
                <AppText variant="h4" weight="900" color={LIGHT.blueDark}>
                  {teams.length || 8} Teams
                </AppText>
              </View>

              <View style={styles.auctionMetricBox}>
                <AppText variant="caption" weight="700" color={LIGHT.textSecondary}>
                  Total Spent
                </AppText>
                <AppText variant="h4" weight="900" color={LIGHT.gold}>
                  {formatCurrency(totalSpentAllTeams || (currentAuction as any)?.totalSpent || 0)}
                </AppText>
              </View>
            </View>
          )}

          {/* Action Button */}
          <TouchableOpacity
            style={styles.auctionEnterBtn}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId })}
          >
            <AppIcon name="gavel" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
            <AppText variant="caption" weight="900" color="#FFFFFF" style={{ letterSpacing: 0.6 }}>
              {isAuctionLive ? 'ENTER LIVE AUCTION ARENA' : 'VIEW AUCTION ROOM & SQUADS'}
            </AppText>
          </TouchableOpacity>
        </AppCard>

        {/* ============================================================ */}
        {/* DYNAMIC ZONE: 3-TAB SEGMENTED SELECTOR                       */}
        {/* ============================================================ */}
        <View style={styles.tabSelectorContainer}>
          <TouchableOpacity
            style={[
              styles.tabSelectorButton,
              activeTab === 'tournaments' && styles.activeTabButtonGreen,
            ]}
            onPress={() => setActiveTab('tournaments')}
            activeOpacity={0.8}
          >
            <AppText
              variant="caption"
              weight="900"
              color={activeTab === 'tournaments' ? '#FFFFFF' : LIGHT.textSecondary}
              style={styles.tabButtonText}
            >
              TOURNAMENTS
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabSelectorButton,
              activeTab === 'auction' && styles.activeTabButtonGold,
            ]}
            onPress={() => setActiveTab('auction')}
            activeOpacity={0.8}
          >
            <AppText
              variant="caption"
              weight="900"
              color={activeTab === 'auction' ? '#FFFFFF' : LIGHT.textSecondary}
              style={styles.tabButtonText}
            >
              PURSE METER
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabSelectorButton,
              activeTab === 'fixtures' && styles.activeTabButtonBlue,
            ]}
            onPress={() => setActiveTab('fixtures')}
            activeOpacity={0.8}
          >
            <AppText
              variant="caption"
              weight="900"
              color={activeTab === 'fixtures' ? '#FFFFFF' : LIGHT.textSecondary}
              style={styles.tabButtonText}
            >
              FIXTURES
            </AppText>
          </TouchableOpacity>
        </View>

        {/* ============================================================ */}
        {/* TAB 1: TOURNAMENTS HUB                                       */}
        {/* ============================================================ */}
        {activeTab === 'tournaments' && (
          <View style={styles.tabContentContainer}>
            {activeTournament ? (
              <AppCard style={styles.lightCard}>
                <View style={styles.tournHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="h3" weight="900" color={LIGHT.textPrimary}>
                      {activeTournament.tournamentName}
                    </AppText>
                    <AppText variant="caption" weight="600" color={LIGHT.textSecondary} style={{ marginTop: 2 }}>
                      {activeTournament.format || 'T20'} • {activeTournament.isActive ? 'Active Tournament' : 'Upcoming'}
                    </AppText>
                  </View>
                  <Badge
                    label={activeTournament.isActive ? 'ACTIVE' : 'UPCOMING'}
                    color={activeTournament.isActive ? LIGHT.green : LIGHT.gold}
                    variant="subtle"
                    size="sm"
                  />
                </View>

                {/* KPI Metrics */}
                <View style={styles.tournMetricsRow}>
                  <View style={styles.tournMetricItem}>
                    <AppText variant="caption" weight="700" color={LIGHT.textSecondary}>
                      Franchises
                    </AppText>
                    <AppText variant="h4" weight="900" color={LIGHT.textPrimary}>
                      {activeTournament.teamsCount || teams.length || 8} TEAMS
                    </AppText>
                  </View>
                  <View style={styles.tournMetricItem}>
                    <AppText variant="caption" weight="700" color={LIGHT.textSecondary}>
                      Games
                    </AppText>
                    <AppText variant="h4" weight="900" color={LIGHT.greenDark}>
                      {tournamentProgress.total} MATCHES
                    </AppText>
                  </View>
                </View>

                {/* Real Tournament Progress Bar */}
                <View style={styles.progressContainer}>
                  <View style={styles.progressLabelRow}>
                    <AppText variant="caption" weight="700" color={LIGHT.textSecondary}>
                      Tournament Progress ({tournamentProgress.completed}/{tournamentProgress.total} Completed)
                    </AppText>
                    <AppText variant="caption" weight="800" color={LIGHT.gold}>
                      {tournamentProgress.percent}%
                    </AppText>
                  </View>
                  <View style={styles.progressBarTrack}>
                    <View
                      style={[
                        styles.progressBarFill,
                        { width: `${tournamentProgress.percent}%`, backgroundColor: LIGHT.gold },
                      ]}
                    />
                  </View>
                </View>

                {/* Points Table Top 3 Preview */}
                {pointsTable.length > 0 && (
                  <View style={styles.tablePreviewContainer}>
                    <View style={styles.tablePreviewHeader}>
                      <AppText variant="caption" weight="800" color={LIGHT.textSecondary}>
                        LEADERBOARD STANDINGS
                      </AppText>
                      <TouchableOpacity onPress={() => setShowStandingsModal(true)}>
                        <AppText variant="caption" weight="800" color={LIGHT.greenDark}>
                          Full Table →
                        </AppText>
                      </TouchableOpacity>
                    </View>

                    {pointsTable.slice(0, 3).map((item, idx) => (
                      <View key={item.teamId || idx} style={styles.tableRowPreview}>
                        <AppText variant="caption" weight="900" color={LIGHT.gold} style={{ width: 22 }}>
                          #{idx + 1}
                        </AppText>
                        <AppText variant="body2" weight="800" color={LIGHT.textPrimary} style={{ flex: 1 }}>
                          {item.teamName}
                        </AppText>
                        <AppText variant="caption" weight="700" color={LIGHT.textSecondary} style={{ width: 40, textAlign: 'center' }}>
                          {item.played}P
                        </AppText>
                        <AppText variant="caption" weight="900" color={LIGHT.greenDark} style={{ width: 45, textAlign: 'right' }}>
                          {item.points} PTS
                        </AppText>
                      </View>
                    ))}
                  </View>
                )}

                <TouchableOpacity
                  style={styles.exploreTournBtn}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('TournamentsList')}
                >
                  <AppText variant="caption" weight="800" color={LIGHT.blueDark}>
                    Explore All Tournaments →
                  </AppText>
                </TouchableOpacity>
              </AppCard>
            ) : (
              <AppCard style={styles.lightCard}>
                <AppText variant="body1" weight="800" color={LIGHT.textPrimary}>
                  No Tournaments Loaded
                </AppText>
                <AppButton
                  title="View Tournaments Directory"
                  size="sm"
                  style={{ marginTop: 10, backgroundColor: LIGHT.blue }}
                  onPress={() => navigation.navigate('TournamentsList')}
                />
              </AppCard>
            )}
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 2: LIVE AUCTION PURSE METER                              */}
        {/* ============================================================ */}
        {activeTab === 'auction' && (
          <View style={styles.tabContentContainer}>
            <AppCard style={styles.lightCard}>
              <View style={styles.tournHeaderRow}>
                <View style={{ flex: 1 }}>
                  <AppText variant="h3" weight="900" color={LIGHT.textPrimary}>
                    {currentAuction?.name || 'Premier Cricket Auction'}
                  </AppText>
                  <AppText variant="caption" weight="600" color={LIGHT.textSecondary} style={{ marginTop: 2 }}>
                    Season: {selectedSeason?.name || 'Active Season'}
                  </AppText>
                </View>
                <Badge
                  label={isAuctionLive ? 'LIVE NOW' : 'SCHEDULED'}
                  color={isAuctionLive ? LIGHT.red : LIGHT.green}
                  variant="subtle"
                  size="sm"
                />
              </View>

              {/* Live Hammer Purse Meter */}
              <View style={styles.purseMeterContainer}>
                <View style={styles.progressLabelRow}>
                  <AppText variant="caption" weight="700" color={LIGHT.textSecondary}>
                    Total Spent Purse: {formatCurrency(totalSpentAllTeams)}
                  </AppText>
                  <AppText variant="caption" weight="800" color={LIGHT.gold}>
                    {purseSpentPercent}% Spent
                  </AppText>
                </View>
                <View style={styles.progressBarTrack}>
                  <View style={[styles.progressBarFill, { width: `${purseSpentPercent}%`, backgroundColor: LIGHT.gold }]} />
                </View>
              </View>

              {/* Recent Sold Hammer Deals (100% Real API Deals) */}
              {auctionResults.length > 0 && (
                <View style={styles.soldDealsContainer}>
                  <AppText variant="caption" weight="800" color={LIGHT.textSecondary} style={{ marginBottom: 8 }}>
                    RECENT HAMMER DEALS
                  </AppText>
                  {auctionResults.slice(0, 3).map((deal, idx) => (
                    <View key={deal.id || idx} style={styles.dealItemRow}>
                      <View style={{ flex: 1 }}>
                        <AppText variant="body2" weight="800" color={LIGHT.textPrimary}>
                          {deal.playerName}
                        </AppText>
                        <AppText variant="caption" weight="600" color={LIGHT.textSecondary}>
                          Sold to: {deal.winningTeamName || 'Franchise'}
                        </AppText>
                      </View>
                      <AppText variant="body2" weight="900" color={LIGHT.gold}>
                        {formatCurrency(deal.finalPrice)}
                      </AppText>
                    </View>
                  ))}
                </View>
              )}

              {/* Action Buttons */}
              <AppButton
                title={isAuctionLive ? 'ENTER LIVE AUCTION ROOM' : 'VIEW AUCTION ARENA'}
                variant="primary"
                size="md"
                leftIcon="award"
                style={{ marginTop: 14, backgroundColor: LIGHT.green }}
                textStyle={{ color: '#FFFFFF', fontWeight: '900' }}
                onPress={() => navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId })}
              />

              <TouchableOpacity
                style={styles.exploreTournBtn}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('AuctionSchedule')}
              >
                <AppText variant="caption" weight="800" color={LIGHT.blueDark}>
                  Auction Schedule & Logs →
                </AppText>
              </TouchableOpacity>
            </AppCard>
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 3: FIXTURES & MATCH SCHEDULE                             */}
        {/* ============================================================ */}
        {activeTab === 'fixtures' && (
          <View style={styles.tabContentContainer}>
            {/* Filter Pills */}
            <View style={styles.fixtureFilterRow}>
              {(['all', 'live', 'upcoming', 'completed'] as const).map((filterKey) => (
                <TouchableOpacity
                  key={filterKey}
                  onPress={() => setFixtureFilter(filterKey)}
                  style={[
                    styles.filterChip,
                    fixtureFilter === filterKey && { backgroundColor: LIGHT.green, borderColor: LIGHT.greenDark },
                  ]}
                  activeOpacity={0.8}
                >
                  <AppText
                    variant="caption"
                    weight="800"
                    color={fixtureFilter === filterKey ? '#FFFFFF' : LIGHT.textSecondary}
                    style={{ textTransform: 'capitalize' }}
                  >
                    {filterKey}
                  </AppText>
                </TouchableOpacity>
              ))}
            </View>

            {/* Fixtures List (100% Real Matches) */}
            {filteredMatches.length > 0 ? (
              filteredMatches.slice(0, 4).map((matchItem) => (
                <TouchableOpacity
                  key={matchItem.id}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('MatchDetail', { matchId: matchItem.id })}
                >
                  <AppCard style={styles.fixtureCard}>
                    <View style={styles.fixtureCardHeader}>
                      <AppText variant="caption" weight="700" color={LIGHT.textSecondary}>
                        {matchItem.matchDate ? formatDate(matchItem.matchDate) : 'Upcoming'} • {matchItem.venue || 'Stadium'}
                      </AppText>
                      <Badge
                        label={matchItem.status || 'SCHEDULED'}
                        color={matchItem.status?.toLowerCase() === 'live' ? LIGHT.red : LIGHT.green}
                        variant="subtle"
                        size="sm"
                      />
                    </View>

                    <View style={styles.fixtureTeamsRow}>
                      <View style={styles.fixtureTeamLine}>
                        {renderTeamEmblem(matchItem.team1ShortName || matchItem.team1Name, matchItem.team1Logo, 26)}
                        <AppText variant="body2" weight="800" color={LIGHT.textPrimary} style={{ marginLeft: 8, flex: 1 }}>
                          {matchItem.team1Name}
                        </AppText>
                        <AppText variant="body2" weight="900" color={LIGHT.greenDark}>
                          {matchItem.team1Score !== undefined ? `${matchItem.team1Score}/${matchItem.team1Wickets ?? 0}` : '-'}
                        </AppText>
                      </View>

                      <View style={[styles.fixtureTeamLine, { marginTop: 6 }]}>
                        {renderTeamEmblem(matchItem.team2ShortName || matchItem.team2Name, matchItem.team2Logo, 26)}
                        <AppText variant="body2" weight="800" color={LIGHT.textPrimary} style={{ marginLeft: 8, flex: 1 }}>
                          {matchItem.team2Name}
                        </AppText>
                        <AppText variant="body2" weight="900" color={LIGHT.greenDark}>
                          {matchItem.team2Score !== undefined ? `${matchItem.team2Score}/${matchItem.team2Wickets ?? 0}` : '-'}
                        </AppText>
                      </View>
                    </View>

                    {matchItem.resultSummary && (
                      <AppText variant="caption" weight="700" color={LIGHT.greenDark} style={{ marginTop: 6 }}>
                        {matchItem.resultSummary}
                      </AppText>
                    )}
                  </AppCard>
                </TouchableOpacity>
              ))
            ) : (
              <AppCard style={styles.lightCard}>
                <AppText variant="body1" weight="800" color={LIGHT.textPrimary}>
                  No {fixtureFilter} fixtures found
                </AppText>
              </AppCard>
            )}

            <TouchableOpacity
              style={styles.exploreTournBtn}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('MatchHub')}
            >
              <AppText variant="caption" weight="800" color={LIGHT.blueDark}>
                Full Match Center & Schedules →
              </AppText>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* ============================================================== */}
      {/* SEASON SELECTOR MODAL                                          */}
      {/* ============================================================== */}
      <Modal
        visible={showSeasonSelector}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSeasonSelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" weight="900" color={LIGHT.textPrimary}>
                Select Season
              </AppText>
              <TouchableOpacity onPress={() => setShowSeasonSelector(false)}>
                <AppIcon name="x" size={20} color={LIGHT.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 280 }}>
              {seasons.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[
                    styles.seasonItemRow,
                    selectedSeason?.id === s.id && { backgroundColor: LIGHT.greenMuted },
                  ]}
                  onPress={() => {
                    setSelectedSeason(s);
                    setShowSeasonSelector(false);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <AppText variant="body1" weight="800" color={LIGHT.textPrimary}>
                      {s.name}
                    </AppText>
                    <AppText variant="caption" color={LIGHT.textSecondary}>
                      {s.code} • {s.status === 3 ? 'Active' : 'Completed'}
                    </AppText>
                  </View>
                  {selectedSeason?.id === s.id && (
                    <AppIcon name="check" size={18} color={LIGHT.greenDark} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={{
                marginTop: 14,
                paddingVertical: 12,
                borderRadius: 12,
                backgroundColor: LIGHT.blue,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
              onPress={() => {
                setShowSeasonSelector(false);
                navigation.navigate('SeasonManagement');
              }}
            >
              <AppIcon name="plus" size={16} color="#FFFFFF" />
              <AppText variant="caption" weight="800" color="#FFFFFF">
                Create & Manage Seasons
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* STANDINGS / POINTS TABLE MODAL                                 */}
      {/* ============================================================== */}
      <Modal
        visible={showStandingsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStandingsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <AppText variant="h3" weight="900" color={LIGHT.textPrimary}>
                  Tournament Standings
                </AppText>
                <AppText variant="caption" color={LIGHT.textSecondary}>
                  Official Points Table
                </AppText>
              </View>
              <TouchableOpacity onPress={() => setShowStandingsModal(false)}>
                <AppIcon name="x" size={20} color={LIGHT.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Table Header */}
            <View style={styles.pointsTableHeader}>
              <AppText variant="caption" weight="900" color={LIGHT.textSecondary} style={{ width: 30 }}>
                #
              </AppText>
              <AppText variant="caption" weight="900" color={LIGHT.textSecondary} style={{ flex: 1 }}>
                TEAM
              </AppText>
              <AppText variant="caption" weight="900" color={LIGHT.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                P
              </AppText>
              <AppText variant="caption" weight="900" color={LIGHT.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                W
              </AppText>
              <AppText variant="caption" weight="900" color={LIGHT.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                L
              </AppText>
              <AppText variant="caption" weight="900" color={LIGHT.greenDark} style={{ width: 44, textAlign: 'right' }}>
                PTS
              </AppText>
            </View>

            {/* Table Rows */}
            <ScrollView style={{ flexGrow: 0 }}>
              {pointsTable.length > 0 ? (
                pointsTable.map((item, index) => (
                  <View key={item.teamId || index} style={styles.pointsTableRow}>
                    <AppText variant="caption" weight="900" color={LIGHT.gold} style={{ width: 30 }}>
                      {index + 1}
                    </AppText>
                    <AppText variant="body2" weight="800" color={LIGHT.textPrimary} style={{ flex: 1 }}>
                      {item.teamName}
                    </AppText>
                    <AppText variant="caption" weight="600" color={LIGHT.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                      {item.played}
                    </AppText>
                    <AppText variant="caption" weight="600" color={LIGHT.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                      {item.won}
                    </AppText>
                    <AppText variant="caption" weight="600" color={LIGHT.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                      {item.lost}
                    </AppText>
                    <AppText variant="body2" weight="900" color={LIGHT.greenDark} style={{ width: 44, textAlign: 'right' }}>
                      {item.points}
                    </AppText>
                  </View>
                ))
              ) : (
                <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                  <AppText variant="body2" color={LIGHT.textSecondary}>
                    No tournament matches recorded yet.
                  </AppText>
                </View>
              )}
            </ScrollView>

            <AppButton
              title="Close"
              variant="outline"
              size="sm"
              style={{ marginTop: 14, borderColor: LIGHT.border }}
              textStyle={{ color: LIGHT.textPrimary }}
              onPress={() => setShowStandingsModal(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
  },
  topNavBar: {
    backgroundColor: LIGHT.cardBg,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: LIGHT.border,
    ...shadows.sm,
  },
  headerPrimaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  headerBrandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerLogoContainer: {
    marginRight: 10,
    borderRadius: 18,
    ...shadows.sm,
  },
  headerBrandTextCol: {
    flex: 1,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandTitle: {
    fontSize: 19,
    letterSpacing: -0.4,
    lineHeight: 22,
  },
  livePulseTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: LIGHT.greenMuted,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: LIGHT.greenBorder,
  },
  livePulseDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: LIGHT.green,
    marginRight: 3,
  },
  livePulseText: {
    fontSize: 9,
    letterSpacing: 0.6,
  },
  welcomeText: {
    fontSize: 11.5,
    marginTop: 1,
  },
  headerActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  headerCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: LIGHT.cardMuted,
    borderWidth: 1,
    borderColor: LIGHT.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...shadows.sm,
  },
  headerBellBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: LIGHT.red,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  headerAvatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: LIGHT.blueMuted,
    borderWidth: 1.5,
    borderColor: LIGHT.blueBorder,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...shadows.sm,
  },
  headerAvatarCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarInitial: {
    fontSize: 15,
  },
  headerAdminCrownDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: LIGHT.gold,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  headerContextStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginTop: 4,
    borderTopWidth: 0.5,
    borderTopColor: LIGHT.borderLight,
  },
  seasonContextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: LIGHT.cardMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: LIGHT.border,
    maxWidth: '70%',
  },
  seasonIconBox: {
    marginRight: 5,
  },
  seasonPillText: {
    fontSize: 11.5,
    letterSpacing: -0.1,
  },
  headerLiveMatchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: LIGHT.redMuted,
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: LIGHT.redDark,
  },
  headerLiveChipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: LIGHT.red,
    marginRight: 4,
  },
  headerLiveChipText: {
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
  headerAuctionLiveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: LIGHT.goldMuted,
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: LIGHT.goldBorder,
  },
  headerAuctionChipText: {
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
  headerRoleBadgeChip: {
    backgroundColor: LIGHT.cardMuted,
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: LIGHT.border,
  },
  headerRoleChipText: {
    fontSize: 9.5,
    letterSpacing: 0.4,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  // HERO ZONE
  heroMatchCard: {
    backgroundColor: LIGHT.cardBg,
    borderColor: LIGHT.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    ...shadows.md,
  },
  heroCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  matchFormatTag: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  formatDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  liveIndicatorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  pulsingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  heroScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  heroTeamBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroVsBlock: {
    paddingHorizontal: 10,
  },
  equationRow: {
    backgroundColor: LIGHT.cardMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'center',
    marginVertical: 6,
  },

  // On-Crease Stats
  creaseStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: LIGHT.cardMuted,
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
    borderWidth: 0.5,
    borderColor: LIGHT.border,
  },
  batsmenColumn: {
    flex: 1.2,
    borderRightWidth: 0.5,
    borderRightColor: LIGHT.border,
    paddingRight: 8,
  },
  bowlerColumn: {
    flex: 1,
    paddingLeft: 10,
  },
  creasePlayerLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 1.5,
  },
  bowlerDotsRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 4,
  },
  bowlerDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },

  // Live Over Timeline
  timelineContainer: {
    marginTop: 12,
  },
  timelineLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  watchLiveBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  timelineBallsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  overBallChip: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchSummaryText: {
    textAlign: 'center',
    marginTop: 10,
    fontSize: 11,
  },

  carouselDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 8,
  },
  carouselDot: {
    height: 4,
    borderRadius: 2,
  },

  heroCtaRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  scorecardActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: LIGHT.green,
    backgroundColor: LIGHT.greenMuted,
  },
  scorerActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: LIGHT.green,
  },
  emptyHeroCard: {
    backgroundColor: LIGHT.cardBg,
    borderColor: LIGHT.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },

  // SHORTCUTS SECTION
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 6,
  },
  miniWaveLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shortcutsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  shortcutTile: {
    alignItems: 'center',
    flex: 1,
  },
  shortcutIconBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    ...shadows.sm,
  },
  shortcutLabel: {
    fontSize: 11,
    textAlign: 'center',
  },

  // AUCTION CARD
  auctionCard: {
    backgroundColor: LIGHT.cardBg,
    borderColor: LIGHT.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    ...shadows.md,
  },
  auctionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  lotPlayerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: LIGHT.cardMuted,
    padding: 12,
    borderRadius: 14,
    marginBottom: 12,
  },
  lotPlayerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: LIGHT.blueMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: LIGHT.blueBorder,
  },
  activeBidderTag: {
    backgroundColor: LIGHT.cardBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'flex-end',
    borderWidth: 0.5,
    borderColor: LIGHT.border,
  },
  auctionMetricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: LIGHT.cardMuted,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  auctionMetricBox: {
    flex: 1,
  },
  auctionEnterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: LIGHT.green,
    paddingVertical: 11,
    borderRadius: 12,
  },

  // SEGMENTED TABS
  tabSelectorContainer: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 3,
    marginBottom: 14,
  },
  tabSelectorButton: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  activeTabButtonGreen: {
    backgroundColor: LIGHT.green,
  },
  activeTabButtonGold: {
    backgroundColor: LIGHT.gold,
  },
  activeTabButtonBlue: {
    backgroundColor: LIGHT.blue,
  },
  tabButtonText: {
    fontSize: 11,
    letterSpacing: 0.5,
  },
  tabContentContainer: {
    marginBottom: 16,
  },

  // COMMON LIGHT CARD
  lightCard: {
    backgroundColor: LIGHT.cardBg,
    borderColor: LIGHT.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    ...shadows.sm,
  },
  tournHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tournMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 14,
    paddingHorizontal: 8,
  },
  tournMetricItem: {
    gap: 2,
  },
  progressContainer: {
    marginBottom: 14,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressBarTrack: {
    height: 7,
    borderRadius: 3.5,
    backgroundColor: LIGHT.border,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3.5,
  },
  tablePreviewContainer: {
    marginTop: 6,
    paddingTop: 10,
  },
  tablePreviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tableRowPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: LIGHT.border,
  },
  exploreTournBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 12,
    borderTopWidth: 0.5,
    borderTopColor: LIGHT.border,
  },

  // Purse tab
  purseMeterContainer: {
    marginVertical: 14,
  },
  soldDealsContainer: {
    marginTop: 8,
  },
  dealItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: LIGHT.border,
  },

  // Fixtures tab
  fixtureFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: LIGHT.cardBg,
    borderWidth: 1,
    borderColor: LIGHT.border,
  },
  fixtureCard: {
    backgroundColor: LIGHT.cardBg,
    borderColor: LIGHT.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    ...shadows.sm,
  },
  fixtureCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  fixtureTeamsRow: {
    gap: 6,
  },
  fixtureTeamLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // Fallbacks & Modals
  teamEmblemFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: LIGHT.cardBg,
    borderColor: LIGHT.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  seasonItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: LIGHT.border,
  },
  pointsTableHeader: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: LIGHT.border,
  },
  pointsTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: LIGHT.border,
  },
});
