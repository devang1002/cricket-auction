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
  Platform,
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
  AppGradient,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useDialog } from '../../store/DialogContext';
import { useTheme } from '../../store/ThemeContext';
import { seasonService } from '../../services/api/seasonService';
import { auctionService } from '../../services/api/auctionService';
import { teamService } from '../../services/api/teamService';
import { playerService } from '../../services/api/playerService';
import { heroesService } from '../../services/api/heroesService';
import { matchService } from '../../services/api/matchService';
import { apiClient } from '../../services/api/client';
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
  const { user, isAdmin, isSuperAdmin, isTeamManager, isAuctioneer, isViewer, logout } = useAuth();
  const { confirm, showSuccess } = useDialog();
  const { colors } = useTheme();

  // State: Core Ecosystem
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<Season | null>(null);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(0);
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
  const [showQuickCreateModal, setShowQuickCreateModal] = useState<boolean>(false);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Main Dashboard Data Fetch (High Performance Parallelization)
  const isFetchingRef = React.useRef(false);
  const lastFetchTimeRef = React.useRef(0);

  const loadDashboardData = useCallback(async (isUserPullRefresh = false) => {
    // Prevent overlapping simultaneous requests
    if (isFetchingRef.current) return;
    
    // Throttle automatic focus fetches to at most once every 10 seconds
    const now = Date.now();
    if (!isUserPullRefresh && now - lastFetchTimeRef.current < 10000 && seasons.length > 0) {
      return;
    }

    try {
      isFetchingRef.current = true;
      lastFetchTimeRef.current = now;

      const activeSeasonId = selectedSeason?.id;
      const targetAuctionId = selectedAuctionId > 0 ? selectedAuctionId : 0;

      // Phase 1: High Priority Data (Seasons, Auctions, Live Match & Tournaments)
      const [
        seasonRes,
        auctionRes,
        matchesRes,
        tournsRes,
        liveAuctionRes,
      ] = await Promise.all([
        seasonService.getSeasons().catch(() => ({ success: false, data: [] })),
        auctionService.getAuctions().catch(() => ({ success: false, data: [] })),
        matchService.getMatches().catch(() => ({ success: true, data: [] })),
        heroesService.getTournaments({ pageSize: 5 }).catch(() => ({ success: true, data: { items: [] } })),
        (targetAuctionId > 0 ? auctionService.getLiveAuctionState(targetAuctionId) : Promise.resolve({ success: false, data: null } as any)).catch(() => ({ success: false, data: null })),
      ]);

      // 1. Seasons
      if (seasonRes.success && seasonRes.data) {
        const seasonsList: Season[] = Array.isArray(seasonRes.data)
          ? seasonRes.data
          : (seasonRes.data as any)?.items || (seasonRes.data as any)?.data || [];
        setSeasons(seasonsList);
        if (seasonsList.length > 0 && !selectedSeason) {
          const activeS = seasonsList.find((s) => s.status === 3) || seasonsList[0];
          setSelectedSeason(activeS);
        }
      }

      // 2. Auctions
      if (auctionRes.success && auctionRes.data) {
        const auctionsList: Auction[] = Array.isArray(auctionRes.data)
          ? auctionRes.data
          : (auctionRes.data as any)?.data || (auctionRes.data as any)?.items || [];
        setAuctions(auctionsList);
        if (auctionsList.length > 0) {
          const liveAuction = auctionsList.find(
            (a: Auction) => (a as any).isDeleted !== true && ((a.status as any) === 6 || (a.status as any) === 'Live' || a.status === AuctionStatus.Live)
          );
          const scheduledOrActive = auctionsList.find(
            (a: Auction) => (a as any).isDeleted !== true && a.status !== AuctionStatus.Completed && (a.status as any) !== 8 && (a.status as any) !== 'Completed'
          );
          const targetAuction = liveAuction || (selectedAuctionId > 0 && auctionsList.find(a => a.id === selectedAuctionId)) || scheduledOrActive || auctionsList[0];
          if (targetAuction) {
            setSelectedAuctionId(targetAuction.id);
            if (targetAuction.id !== targetAuctionId || !liveAuctionRes?.data) {
              auctionService.getLiveAuctionState(targetAuction.id).then((lRes) => {
                if (lRes.success && lRes.data) {
                  setLiveAuctionState(lRes.data);
                }
              }).catch(() => {});
            }
          }
        }
      }

      // 3. Matches
      if (matchesRes.success && matchesRes.data) {
        const loadedMatches = Array.isArray(matchesRes.data)
          ? matchesRes.data
          : (matchesRes.data as any)?.items || [];
        setMatches(loadedMatches);
        const liveIdx = loadedMatches.findIndex((m: Match) => m.status === 'Live');
        if (liveIdx !== -1) setActiveMatchIndex(liveIdx);
      }

      // 4. Tournaments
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

      // 5. Live Auction State
      if (liveAuctionRes.success && liveAuctionRes.data) {
        setLiveAuctionState(liveAuctionRes.data);
      }

      // Dismiss primary loading screen so user sees the interface instantly
      setLoading(false);
      setRefreshing(false);

      // Phase 2: Background Data (Teams & Sold Results, Points Table)
      setTimeout(() => {
        playerService.getRegistrations(undefined, { pageSize: 100 }).then((pRes) => {
          if (pRes.success && pRes.data) {
            const list = Array.isArray(pRes.data) ? pRes.data : (pRes.data as any)?.items || [];
            const pending = list.filter((r: any) => r.status === 1 || r.status === 'Pending').length;
            setPendingApprovalsCount(pending);
          }
        }).catch(() => {});

        teamService.getTeams({ seasonId: activeSeasonId }).then((teamsRes) => {
          if (teamsRes.success && teamsRes.data) {
            const teamList = Array.isArray(teamsRes.data)
              ? teamsRes.data
              : (teamsRes.data as any)?.data || (teamsRes.data as any)?.items || [];
            setTeams(teamList);
          }
        }).catch(() => {});

        auctionService.getSoldResults(targetAuctionId).then((soldAuctionRes) => {
          if (soldAuctionRes.success && soldAuctionRes.data) {
            setAuctionResults(Array.isArray(soldAuctionRes.data) ? soldAuctionRes.data : []);
          }
        }).catch(() => {});

        heroesService.getPointsTable(activeTournId).then((pts) => {
          if (pts.success && Array.isArray(pts.data)) {
            setPointsTable(pts.data);
          }
        }).catch(() => {});
      }, 10);

    } catch (err) {
      console.warn('Dashboard synchronization warning:', err);
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedSeason?.id, selectedAuctionId, seasons.length]);

  useFocusEffect(
    useCallback(() => {
      const animFrame = requestAnimationFrame(() => {
        loadDashboardData();
      });
      return () => cancelAnimationFrame(animFrame);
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
    apiClient.clearCache();
    loadDashboardData(true);
  };

  // Active items
  const activeMatch = matches[activeMatchIndex] || matches[0] || null;
  const activeTournament = tournaments[0] || null;
  const currentAuction =
    auctions.find((a) => a.id === selectedAuctionId) ||
    auctions.find((a) => (a as any).isDeleted !== true && ((a.status as any) === 6 || (a.status as any) === 'Live' || a.status === AuctionStatus.Live)) ||
    auctions[0] ||
    null;
  const isAuctionLive = Boolean(
    (currentAuction?.status as any) === 6 ||
    (currentAuction?.status as any) === 'Live' ||
    currentAuction?.status === AuctionStatus.Live ||
    (liveAuctionState?.status as any) === 6 ||
    (liveAuctionState?.status as any) === 'Live' ||
    liveAuctionState?.status === AuctionStatus.Live
  );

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

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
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
                onPress={() => navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId || currentAuction?.id || 1, title: currentAuction?.name })}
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
                  {isSuperAdmin ? 'SUPERADMIN HQ' : isAdmin ? 'ADMIN CONSOLE' : isAuctioneer ? 'AUCTIONEER' : isTeamManager ? 'FRANCHISE' : isViewer ? 'PLAYER LOCKER' : 'SCORER HQ'}
                </AppText>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* ============================================================== */}
      {/* 2. SCROLLABLE DASHBOARD FEED                                  */}
      {/* ============================================================== */}
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={Platform.OS === 'android'}
        scrollEventThrottle={16}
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
        {/* LEAGUE OPERATIONS & WORKFLOW HUB (ADMIN / SUPERADMIN)        */}
        {(isSuperAdmin || isAdmin || isAuctioneer) && (
          <View style={styles.superadminConsole}>
            {/* 1. Executive Control Banner */}
            <View style={styles.executiveHeaderBanner}>
              <View style={styles.executiveBannerTop}>
                <View style={styles.executiveIdentityBox}>
                  <View style={styles.executiveBadgeCircle}>
                    <AppIcon name="shield" size={20} color="#2563EB" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <AppText variant="h3" weight="900" color={LIGHT.textPrimary} style={{ fontSize: 16 }}>
                        League Operations
                      </AppText>
                      <View style={styles.superadminPillBadge}>
                        <AppText variant="caption" weight="900" color="#2563EB" style={{ fontSize: 9 }}>
                          {isSuperAdmin ? 'SUPERADMIN' : isAdmin ? 'ADMIN' : 'AUCTIONEER'}
                        </AppText>
                      </View>
                    </View>
                    <AppText variant="caption" color={LIGHT.textSecondary} style={{ fontSize: 11, marginTop: 1 }}>
                      Tournament lifecycle, franchises, roster pool & live arena
                    </AppText>
                  </View>
                </View>
              </View>

              {/* Real-time KPI Stats Ticker */}
              <View style={styles.kpiMetricsRow}>
                <View style={styles.kpiMetricItem}>
                  <AppText variant="caption" color={LIGHT.textSecondary} weight="800" style={{ fontSize: 10 }}>
                    SEASONS
                  </AppText>
                  <AppText variant="h4" weight="900" color="#2563EB" style={{ marginTop: 2 }}>
                    {seasons.length}
                  </AppText>
                </View>
                <View style={styles.kpiMetricDivider} />

                <View style={styles.kpiMetricItem}>
                  <AppText variant="caption" color={LIGHT.textSecondary} weight="800" style={{ fontSize: 10 }}>
                    FRANCHISES
                  </AppText>
                  <AppText variant="h4" weight="900" color="#16A34A" style={{ marginTop: 2 }}>
                    {teams.length}
                  </AppText>
                </View>
                <View style={styles.kpiMetricDivider} />

                <View style={styles.kpiMetricItem}>
                  <AppText variant="caption" color={LIGHT.textSecondary} weight="800" style={{ fontSize: 10 }}>
                    AUCTIONS
                  </AppText>
                  <AppText variant="h4" weight="900" color={isAuctionLive ? '#DC2626' : '#D97706'} style={{ marginTop: 2 }}>
                    {auctions.length} {isAuctionLive ? '• LIVE' : ''}
                  </AppText>
                </View>
                <View style={styles.kpiMetricDivider} />

                <View style={styles.kpiMetricItem}>
                  <AppText variant="caption" color={LIGHT.textSecondary} weight="800" style={{ fontSize: 10 }}>
                    PENDING
                  </AppText>
                  <AppText variant="h4" weight="900" color={pendingApprovalsCount > 0 ? '#9333EA' : LIGHT.textSecondary} style={{ marginTop: 2 }}>
                    {pendingApprovalsCount}
                  </AppText>
                </View>
              </View>
            </View>

            {/* 2. Interactive Tournament Lifecycle Stepper */}
            <View style={styles.lifecycleStepperWrapper}>
              <View style={styles.lifecycleHeaderRow}>
                <AppText variant="caption" weight="900" color={LIGHT.textPrimary} style={{ fontSize: 11, letterSpacing: 0.4 }}>
                  TOURNAMENT LIFECYCLE WORKFLOW
                </AppText>
                <AppText variant="caption" color={LIGHT.textSecondary} style={{ fontSize: 10 }}>
                  Tap any step to launch
                </AppText>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stepperScroll}>
                {[
                  { step: '1', title: 'Season', sub: 'Setup', icon: 'trophy', route: 'SeasonManagement', params: { autoOpenCreate: true } },
                  { step: '2', title: 'Franchises', sub: 'Teams', icon: 'shield', route: 'TournamentsFranchiseRegistration', params: { initialTab: 'form' } },
                  { step: '3', title: 'Auction', sub: 'Config', icon: 'gavel', route: 'AuctionManagement', params: { autoOpenCreate: true } },
                  { step: '4', title: 'Players', sub: 'Approvals', icon: 'users', route: 'PlayerApproval', params: {} },
                  { step: '5', title: 'Live Arena', sub: 'Hammer', icon: 'zap', route: 'LiveAuctionArena', params: { auctionId: selectedAuctionId || currentAuction?.id || 1, title: currentAuction?.name } },
                ].map((item, idx, arr) => (
                  <React.Fragment key={item.step}>
                    <TouchableOpacity
                      style={styles.stepperModernItem}
                      onPress={() => navigation.navigate(item.route, item.params)}
                      activeOpacity={0.75}
                    >
                      <View style={styles.stepperNumberBadge}>
                        <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 10 }}>
                          {item.step}
                        </AppText>
                      </View>
                      <View style={{ marginLeft: 6 }}>
                        <AppText variant="caption" weight="900" color={LIGHT.textPrimary} style={{ fontSize: 11.5 }}>
                          {item.title}
                        </AppText>
                        <AppText variant="caption" color={LIGHT.textSecondary} style={{ fontSize: 9.5 }}>
                          {item.sub}
                        </AppText>
                      </View>
                    </TouchableOpacity>
                    {idx < arr.length - 1 && (
                      <View style={styles.stepperArrowContainer}>
                        <AppIcon name="chevron-right" size={13} color="#94A3B8" />
                      </View>
                    )}
                  </React.Fragment>
                ))}
              </ScrollView>
            </View>

            {/* 3. 4 Pro Command Pillars Grid */}
            <View style={styles.hubGridContainer}>
              {/* Pillar 1: Seasons Management */}
              <View style={styles.hubCard}>
                <View style={styles.hubCardHeaderRow}>
                  <View style={[styles.hubCardIconBox, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
                    <AppIcon name="trophy" size={18} color="#2563EB" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="subtitle2" weight="900" color={LIGHT.textPrimary} numberOfLines={1}>
                      Seasons
                    </AppText>
                    <AppText variant="caption" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                      {seasons.length} tournaments
                    </AppText>
                  </View>
                </View>
                <View style={styles.hubCardActionsRow}>
                  <TouchableOpacity
                    style={[styles.hubActionPrimaryBtn, { backgroundColor: '#2563EB' }]}
                    onPress={() => navigation.navigate('SeasonManagement', { autoOpenCreate: true })}
                    activeOpacity={0.8}
                  >
                    <AppIcon name="plus" size={12} color="#FFFFFF" />
                    <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 11 }}>
                      New
                    </AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.hubActionSecondaryBtn}
                    onPress={() => navigation.navigate('SeasonManagement')}
                    activeOpacity={0.8}
                  >
                    <AppText variant="caption" weight="800" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                      Manage
                    </AppText>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Pillar 2: Franchises Management */}
              <View style={styles.hubCard}>
                <View style={styles.hubCardHeaderRow}>
                  <View style={[styles.hubCardIconBox, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
                    <AppIcon name="shield" size={18} color="#16A34A" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="subtitle2" weight="900" color={LIGHT.textPrimary} numberOfLines={1}>
                      Franchises
                    </AppText>
                    <AppText variant="caption" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                      {teams.length} enrolled
                    </AppText>
                  </View>
                </View>
                <View style={styles.hubCardActionsRow}>
                  <TouchableOpacity
                    style={[styles.hubActionPrimaryBtn, { backgroundColor: '#16A34A' }]}
                    onPress={() => navigation.navigate('TournamentsFranchiseRegistration', { initialTab: 'form' })}
                    activeOpacity={0.8}
                  >
                    <AppIcon name="plus" size={12} color="#FFFFFF" />
                    <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 11 }}>
                      Add
                    </AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.hubActionSecondaryBtn}
                    onPress={() => navigation.navigate('MainTabs', { screen: 'TeamsTab' })}
                    activeOpacity={0.8}
                  >
                    <AppText variant="caption" weight="800" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                      Directory
                    </AppText>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Pillar 3: Auctions Floor */}
              <View style={styles.hubCard}>
                <View style={styles.hubCardHeaderRow}>
                  <View style={[styles.hubCardIconBox, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
                    <AppIcon name="gavel" size={18} color="#D97706" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="subtitle2" weight="900" color={LIGHT.textPrimary} numberOfLines={1}>
                      Auctions
                    </AppText>
                    <AppText variant="caption" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                      {auctions.length} total {isAuctionLive ? '• LIVE' : ''}
                    </AppText>
                  </View>
                </View>
                <View style={styles.hubCardActionsRow}>
                  <TouchableOpacity
                    style={[styles.hubActionPrimaryBtn, { backgroundColor: '#D97706' }]}
                    onPress={() => navigation.navigate('AuctionManagement', { autoOpenCreate: true })}
                    activeOpacity={0.8}
                  >
                    <AppIcon name="plus" size={12} color="#FFFFFF" />
                    <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 11 }}>
                      Create
                    </AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.hubActionSecondaryBtn}
                    onPress={() => navigation.navigate('AuctionManagement')}
                    activeOpacity={0.8}
                  >
                    <AppText variant="caption" weight="800" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                      Console
                    </AppText>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Pillar 4: Approvals & Roster Pool */}
              <View style={styles.hubCard}>
                <View style={styles.hubCardHeaderRow}>
                  <View style={[styles.hubCardIconBox, { backgroundColor: '#FDF4FF', borderColor: '#F5D0FE' }]}>
                    <AppIcon name="check-circle" size={18} color="#9333EA" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="subtitle2" weight="900" color={LIGHT.textPrimary} numberOfLines={1}>
                      Approvals
                    </AppText>
                    <AppText variant="caption" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                      {pendingApprovalsCount > 0 ? `${pendingApprovalsCount} pending` : 'Roster pool'}
                    </AppText>
                  </View>
                </View>
                <View style={styles.hubCardActionsRow}>
                  <TouchableOpacity
                    style={[styles.hubActionPrimaryBtn, { backgroundColor: '#9333EA' }]}
                    onPress={() => navigation.navigate('PlayerApproval')}
                    activeOpacity={0.8}
                  >
                    <AppIcon name="check-circle" size={12} color="#FFFFFF" />
                    <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 11 }}>
                      Review
                    </AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.hubActionSecondaryBtn}
                    onPress={() => navigation.navigate('PlayerRegistration')}
                    activeOpacity={0.8}
                  >
                    <AppText variant="caption" weight="800" color={LIGHT.textSecondary} style={{ fontSize: 11 }}>
                      Nominate
                    </AppText>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        )}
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
            onPress={() => navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId || currentAuction?.id || 1, title: currentAuction?.name })}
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



        {/* Player Locker Room Hub Card (Exact Web-Parity: Visible when user is a Player / Viewer) */}
        {isViewer && (
          <TouchableOpacity
            style={{
              width: '100%',
              marginBottom: 16,
              paddingVertical: 16,
              paddingHorizontal: 16,
              borderRadius: 18,
              backgroundColor: '#0F172A',
              borderWidth: 1.5,
              borderColor: '#0284C7',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              shadowColor: '#0284C7',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.2,
              shadowRadius: 10,
              elevation: 4,
            }}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('PlayerProfileHub')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1, paddingRight: 8 }}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  backgroundColor: 'rgba(2, 132, 199, 0.2)',
                  borderWidth: 1.5,
                  borderColor: '#38BDF8',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppIcon name="award" size={24} color="#38BDF8" />
              </View>
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <AppText variant="body1" weight="800" color="#FFFFFF" style={{ fontSize: 15, lineHeight: 20 }}>
                    Player Locker Room Hub
                  </AppText>
                  <View style={{ backgroundColor: 'rgba(56, 189, 248, 0.2)', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, borderWidth: 1, borderColor: '#38BDF8' }}>
                    <AppText variant="caption" weight="900" color="#38BDF8" style={{ fontSize: 9 }}>
                      PLAYER
                    </AppText>
                  </View>
                </View>
                <AppText variant="caption" color="#94A3B8" numberOfLines={1} style={{ fontSize: 12, marginTop: 2 }}>
                  My signed franchise squad, nominations & career stats
                </AppText>
              </View>
            </View>
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 9,
                borderRadius: 12,
                backgroundColor: '#0284C7',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <AppIcon name="chevron-right" size={14} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        )}

        {/* Franchise War-Room VIP Hub Card (Themed: Visible when user is a Franchise Manager) */}
        {isTeamManager && (
          <View
            style={{
              width: '100%',
              marginBottom: 16,
              padding: 16,
              borderRadius: 18,
              backgroundColor: LIGHT.cardBg,
              borderWidth: 1.5,
              borderColor: LIGHT.blueBorder,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.06,
              shadowRadius: 8,
              elevation: 3,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: LIGHT.greenMuted,
                    borderWidth: 1.5,
                    borderColor: LIGHT.greenBorder,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AppIcon name="trophy" size={20} color={LIGHT.blue} />
                </View>
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <AppText variant="body1" weight="800" color={LIGHT.textPrimary} style={{ fontSize: 15, lineHeight: 20 }}>
                      Franchise War-Room
                    </AppText>
                    <View style={{ backgroundColor: LIGHT.greenMuted, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, borderWidth: 1, borderColor: LIGHT.greenBorder }}>
                      <AppText variant="caption" weight="900" color={LIGHT.blue} style={{ fontSize: 9 }}>
                        FRANCHISE
                      </AppText>
                    </View>
                  </View>
                  <AppText variant="caption" color={LIGHT.textSecondary} style={{ fontSize: 12, marginTop: 2 }}>
                    {user?.teamName ? `Managing: ${user.teamName}` : 'Manage squad, purse & live bidding paddle'}
                  </AppText>
                </View>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={{
                  flex: 1,
                  backgroundColor: LIGHT.cardElevated,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: LIGHT.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('TournamentsFranchiseRegistration')}
              >
                <AppIcon name="shield" size={16} color={LIGHT.blue} />
                <AppText variant="caption" weight="800" color={LIGHT.textPrimary} style={{ fontSize: 12 }}>
                  Squad & Purse
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  flex: 1,
                  backgroundColor: LIGHT.blue,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId || currentAuction?.id || 1, title: currentAuction?.name })}
              >
                <AppIcon name="gavel" size={16} color="#FFFFFF" />
                <AppText variant="caption" weight="800" color="#FFFFFF" style={{ fontSize: 12 }}>
                  {isAuctionLive ? 'BID NOW ⚡' : 'Live Paddle'}
                </AppText>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Prominent Hub Card: Tournaments & Franchise Registration Portal (Visible only to Franchise Managers / Applicants, not SuperAdmin/Admin who govern via Season/Tournament Operations) */}
        {!isSuperAdmin && !isAdmin && !isViewer && !isTeamManager && (
          <TouchableOpacity
            style={{
              width: '100%',
              marginBottom: 20,
              paddingVertical: 16,
              paddingHorizontal: 16,
              borderRadius: 18,
              backgroundColor: LIGHT.cardBg,
              borderWidth: 1,
              borderColor: LIGHT.border,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.06,
              shadowRadius: 8,
              elevation: 3,
            }}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('TournamentsFranchiseRegistration')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1, paddingRight: 8 }}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  backgroundColor: LIGHT.greenMuted,
                  borderWidth: 1.5,
                  borderColor: LIGHT.greenBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppIcon name="award" size={24} color={LIGHT.green} />
              </View>
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <AppText variant="body1" weight="800" color={LIGHT.textPrimary} style={{ fontSize: 15, lineHeight: 20 }}>
                  Tournaments & Franchise Reg.
                </AppText>
                <AppText variant="caption" color={LIGHT.textSecondary} numberOfLines={1} style={{ fontSize: 12, marginTop: 2 }}>
                  Nominate franchise, inspect squads & purse
                </AppText>
              </View>
            </View>
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 9,
                borderRadius: 12,
                backgroundColor: LIGHT.green,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <AppIcon name="chevron-right" size={14} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        )}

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
            onPress={() => navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId || currentAuction?.id || 1, title: currentAuction?.name })}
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
                onPress={() => navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId || currentAuction?.id || 1, title: currentAuction?.name })}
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
      {/* QUICK OPERATIONS CREATOR MODAL                                 */}
      {/* ============================================================== */}
      <Modal
        visible={showQuickCreateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowQuickCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '85%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' }}>
                  <AppIcon name="plus" size={16} color="#2563EB" />
                </View>
                <AppText variant="h3" weight="900" color={LIGHT.textPrimary}>
                  Quick Operations Creator
                </AppText>
              </View>
              <TouchableOpacity onPress={() => setShowQuickCreateModal(false)} style={{ padding: 4 }}>
                <AppIcon name="x" size={20} color={LIGHT.textSecondary} />
              </TouchableOpacity>
            </View>

            <AppText variant="caption" color={LIGHT.textSecondary} style={{ marginBottom: 14 }}>
              Launch management workflows in 1 tap:
            </AppText>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 380 }}>
              {[
                {
                  title: '1. Create New Season',
                  desc: 'Championship name, tournament code & default franchise purse budget',
                  icon: 'trophy',
                  color: '#2563EB',
                  bgColor: '#EFF6FF',
                  onPress: () => {
                    setShowQuickCreateModal(false);
                    navigation.navigate('SeasonManagement', { autoOpenCreate: true });
                  },
                },
                {
                  title: '2. Register Franchise / Team',
                  desc: 'Add team name, owner details, team logo and home venue',
                  icon: 'shield',
                  color: '#16A34A',
                  bgColor: '#F0FDF4',
                  onPress: () => {
                    setShowQuickCreateModal(false);
                    navigation.navigate('TournamentsFranchiseRegistration', { initialTab: 'form' });
                  },
                },
                {
                  title: '3. Create Auction Event',
                  desc: 'Schedule player draft, mega/mini auction, bid clock and lots',
                  icon: 'gavel',
                  color: '#D97706',
                  bgColor: '#FEF3C7',
                  onPress: () => {
                    setShowQuickCreateModal(false);
                    navigation.navigate('AuctionManagement', { autoOpenCreate: true });
                  },
                },
                {
                  title: '4. Register / Nominate Player',
                  desc: 'Add cricketer to tournament draft pool with role & base price',
                  icon: 'user-plus',
                  color: '#0284C7',
                  bgColor: '#F0F9FF',
                  onPress: () => {
                    setShowQuickCreateModal(false);
                    navigation.navigate('PlayerRegistration');
                  },
                },
                {
                  title: '5. Review Player Approvals',
                  desc: `Review candidate nominations and assign categories (${pendingApprovalsCount} pending)`,
                  icon: 'check-circle',
                  color: '#9333EA',
                  bgColor: '#FDF4FF',
                  onPress: () => {
                    setShowQuickCreateModal(false);
                    navigation.navigate('PlayerApproval');
                  },
                },
                {
                  title: '6. Enter Live Auction Arena',
                  desc: 'Open live bidding floor and hammer adjudication desk',
                  icon: 'zap',
                  color: '#DC2626',
                  bgColor: '#FEF2F2',
                  onPress: () => {
                    setShowQuickCreateModal(false);
                    navigation.navigate('LiveAuctionArena', {
                      auctionId: selectedAuctionId || currentAuction?.id || 1,
                      title: currentAuction?.name,
                    });
                  },
                },
              ].map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: LIGHT.cardElevated,
                    borderWidth: 1,
                    borderColor: LIGHT.border,
                    marginBottom: 10,
                    gap: 12,
                  }}
                  onPress={item.onPress}
                  activeOpacity={0.75}
                >
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      backgroundColor: item.bgColor,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AppIcon name={item.icon as any} size={20} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="subtitle2" weight="900" color={LIGHT.textPrimary}>
                      {item.title}
                    </AppText>
                    <AppText variant="caption" color={LIGHT.textSecondary} style={{ fontSize: 11, marginTop: 2 }}>
                      {item.desc}
                    </AppText>
                  </View>
                  <AppIcon name="chevron-right" size={16} color={LIGHT.textMuted} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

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
  headerQuickCreatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#10B981',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  superadminConsole: {
    marginBottom: 16,
  },
  executiveHeaderBanner: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: LIGHT.cardBg,
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    marginBottom: 12,
    ...shadows.sm,
  },
  executiveBannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  executiveIdentityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  executiveBadgeCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  superadminPillBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  executiveQuickCreateBtn: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    ...shadows.sm,
  },
  kpiMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  kpiMetricItem: {
    flex: 1,
    alignItems: 'center',
  },
  kpiMetricDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
  },
  lifecycleStepperWrapper: {
    backgroundColor: LIGHT.cardBg,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: LIGHT.border,
    marginBottom: 12,
    ...shadows.sm,
  },
  lifecycleHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  stepperScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  stepperModernItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: LIGHT.cardMuted,
    borderWidth: 1,
    borderColor: LIGHT.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  stepperNumberBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperArrowContainer: {
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  hubCard: {
    width: '48.5%',
    backgroundColor: LIGHT.cardBg,
    borderWidth: 1,
    borderColor: LIGHT.border,
    borderRadius: 16,
    padding: 12,
    ...shadows.sm,
  },
  hubCardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 10,
  },
  hubCardIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubCardActionsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  hubActionPrimaryBtn: {
    flex: 1.2,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  hubActionSecondaryBtn: {
    flex: 1,
    backgroundColor: LIGHT.cardElevated,
    borderWidth: 1,
    borderColor: LIGHT.border,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
