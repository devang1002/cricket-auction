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
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppButton,
  AppIcon,
  Badge,
  AppLogo,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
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
} from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatDate } from '../../utils/dateUtils';
import { getRoleColor } from '../../utils/formatters';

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
};

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user, isAdmin, isAuctioneer } = useAuth();
  const { colors, isDark } = useTheme();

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
      if (seasonRes.success && seasonRes.data) {
        seasonsList = Array.isArray(seasonRes.data)
          ? seasonRes.data
          : (seasonRes.data as any)?.items || [];
        setSeasons(seasonsList);
        if (seasonsList.length > 0 && !selectedSeason) {
          const activeS = seasonsList.find((s) => s.status === 3) || seasonsList[0];
          setSelectedSeason(activeS);
        }
      }

      let defaultAuctionId = 1;
      if (auctionRes.success && auctionRes.data) {
        const auctionsList: Auction[] = Array.isArray(auctionRes.data)
          ? auctionRes.data
          : (auctionRes.data as any)?.items || [];
        setAuctions(auctionsList);
        if (auctionsList.length > 0) {
          const liveOrScheduled =
            auctionsList.find((a: Auction) => a.status === AuctionStatus.Live) || auctionsList[0];
          defaultAuctionId = liveOrScheduled.id;
          setSelectedAuctionId(liveOrScheduled.id);
        }
      }

      // 2. Teams for Active Season
      const teamsRes = await teamService
        .getTeams({ seasonId: selectedSeason?.id })
        .catch(() => ({ success: false, data: [] }));

      if (teamsRes.success && teamsRes.data) {
        const teamList = Array.isArray(teamsRes.data)
          ? teamsRes.data
          : (teamsRes.data as any)?.items || [];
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

      const pointsRes = await heroesService
        .getPointsTable(activeTournId)
        .catch(() => ({ success: true, data: [] }));

      if (matchesRes.success && matchesRes.data) {
        const loadedMatches = Array.isArray(matchesRes.data)
          ? matchesRes.data
          : (matchesRes.data as any)?.items || [];
        setMatches(loadedMatches);
        const liveIdx = loadedMatches.findIndex((m: Match) => m.status === 'Live');
        setActiveMatchIndex(liveIdx !== -1 ? liveIdx : 0);
      }

      if (pointsRes.success && pointsRes.data) {
        setPointsTable(Array.isArray(pointsRes.data) ? pointsRes.data : []);
      }

      // 4. Live Auction State & Sold Deals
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
  }, [selectedSeason]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  // Active items
  const activeMatch = matches[activeMatchIndex] || matches[0] || null;
  const activeTournament = tournaments[0] || null;
  const currentAuction = auctions.find((a) => a.id === selectedAuctionId) || auctions[0] || null;
  const isAuctionLive = currentAuction?.status === AuctionStatus.Live || liveAuctionState?.status === AuctionStatus.Live;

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
    const bg = TEAM_CREST_COLORS[code] || colors.primaryLight;
    if (logoUrl && (logoUrl.startsWith('http') || logoUrl.startsWith('data:'))) {
      return (
        <Image
          source={{ uri: logoUrl }}
          style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surface }}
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

  return (
    <View style={[styles.screenRoot, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* ============================================================== */}
      {/* 1. TOP APP BAR (BRAND + NOTIFICATION + USER PROFILE)          */}
      {/* ============================================================== */}
      <View style={[styles.topNavBar, { borderBottomColor: colors.border }]}>
        <View style={styles.topNavLeft}>
          <AppLogo size={32} variant="round" style={{ marginRight: 8 }} />
          <View>
            <View style={styles.brandRow}>
              <AppText variant="h3" weight="900" color={colors.textPrimary}>
                Cricket<AppText variant="h3" weight="900" color={colors.gold}>Hub</AppText>
              </AppText>
              <View style={[styles.activeDot, { backgroundColor: colors.accent }]} />
            </View>
            {selectedSeason && (
              <TouchableOpacity
                onPress={() => setShowSeasonSelector(true)}
                style={styles.seasonPickerBtn}
                activeOpacity={0.7}
              >
                <AppText variant="caption" weight="600" color={colors.textSecondary} style={{ fontSize: 11 }}>
                  {selectedSeason.name}
                </AppText>
                <AppIcon name="chevron-down" size={12} color={colors.textSecondary} style={{ marginLeft: 3 }} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.topNavRight}>
          <TouchableOpacity
            onPress={() => navigation.navigate('NotificationCenter')}
            style={[styles.iconButton, { backgroundColor: colors.surfaceElevated }]}
            activeOpacity={0.7}
          >
            <AppIcon name="bell" size={18} color={colors.textPrimary} />
            <View style={[styles.bellBadge, { backgroundColor: colors.liveIndicator }]} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('ProfileTab')}
            style={[styles.profileButton, { backgroundColor: colors.surfaceElevated }]}
            activeOpacity={0.8}
          >
            <View style={[styles.avatarCircle, { backgroundColor: colors.accentMuted }]}>
              <AppText variant="caption" weight="900" color={colors.accent}>
                {(user?.fullName?.charAt(0) || user?.username?.charAt(0) || 'U').toUpperCase()}
              </AppText>
            </View>
            <View style={[styles.roleBadge, { backgroundColor: isAdmin ? colors.gold : colors.accent }]}>
              <AppText variant="caption" weight="900" color="#000000" style={{ fontSize: 7 }}>
                {isAdmin ? 'ADMIN' : isAuctioneer ? 'HAMMER' : 'USER'}
              </AppText>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* ============================================================== */}
      {/* 2. SCROLLABLE DASHBOARD FEED                                  */}
      {/* ============================================================== */}
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.gold, colors.accent]}
            tintColor={colors.gold}
          />
        }
      >
        {/* ============================================================ */}
        {/* TOP QUICK ACTION CIRCLES (4 KEY SHORTCUTS)                    */}
        {/* ============================================================ */}
        <View style={styles.quickActionsContainer}>
          {/* Action 1: Live Scorer */}
          <TouchableOpacity
            style={styles.quickActionItem}
            activeOpacity={0.75}
            onPress={() => {
              if (activeMatch) {
                navigation.navigate('LiveScorer', { matchId: activeMatch.id });
              } else {
                navigation.navigate('MatchHub');
              }
            }}
          >
            <View style={[styles.quickActionCircle, { borderColor: colors.accent, backgroundColor: colors.surfaceElevated }]}>
              <AppIcon name="edit" size={20} color={colors.accent} />
            </View>
            <AppText variant="caption" weight="700" color={colors.textPrimary} style={styles.quickActionLabel}>
              Live Scorer
            </AppText>
          </TouchableOpacity>

          {/* Action 2: Join Auction */}
          <TouchableOpacity
            style={styles.quickActionItem}
            activeOpacity={0.75}
            onPress={() => {
              navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId });
            }}
          >
            <View style={[styles.quickActionCircle, { borderColor: colors.gold, backgroundColor: colors.surfaceElevated }]}>
              <AppIcon name="layers" size={20} color={colors.gold} />
            </View>
            <AppText variant="caption" weight="700" color={colors.textPrimary} style={styles.quickActionLabel}>
              Join Auction
            </AppText>
          </TouchableOpacity>

          {/* Action 3: Matches */}
          <TouchableOpacity
            style={styles.quickActionItem}
            activeOpacity={0.75}
            onPress={() => navigation.navigate('MatchHub')}
          >
            <View style={[styles.quickActionCircle, { borderColor: '#818CF8', backgroundColor: colors.surfaceElevated }]}>
              <AppIcon name="calendar" size={20} color="#818CF8" />
            </View>
            <AppText variant="caption" weight="700" color={colors.textPrimary} style={styles.quickActionLabel}>
              Matches
            </AppText>
          </TouchableOpacity>

          {/* Action 4: Standings */}
          <TouchableOpacity
            style={styles.quickActionItem}
            activeOpacity={0.75}
            onPress={() => setShowStandingsModal(true)}
          >
            <View style={[styles.quickActionCircle, { borderColor: '#34D399', backgroundColor: colors.surfaceElevated }]}>
              <AppIcon name="trophy" size={20} color="#34D399" />
            </View>
            <AppText variant="caption" weight="700" color={colors.textPrimary} style={styles.quickActionLabel}>
              Standings
            </AppText>
          </TouchableOpacity>
        </View>

        {/* ============================================================ */}
        {/* HERO ZONE: LIVE MATCH BROADCAST CARD                         */}
        {/* ============================================================ */}
        {activeMatch ? (
          <AppCard
            style={[
              styles.heroMatchCard,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            {/* Header: Stage + Live Pulse Badge */}
            <View style={styles.heroCardHeader}>
              <AppText variant="caption" weight="800" color={colors.textSecondary} style={{ letterSpacing: 0.8 }}>
                {activeMatch.tournamentName?.toUpperCase() || 'CRICKET TOURNAMENT'}
                {activeMatch.matchNumber ? ` • MATCH ${activeMatch.matchNumber}` : ''}
              </AppText>

              <View
                style={[
                  styles.liveIndicatorBadge,
                  {
                    backgroundColor:
                      activeMatch.status?.toLowerCase() === 'live'
                        ? 'rgba(239, 68, 68, 0.15)'
                        : 'rgba(245, 158, 11, 0.15)',
                  },
                ]}
              >
                <View
                  style={[
                    styles.pulsingDot,
                    {
                      backgroundColor:
                        activeMatch.status?.toLowerCase() === 'live' ? colors.liveIndicator : colors.gold,
                    },
                  ]}
                />
                <AppText
                  variant="caption"
                  weight="900"
                  color={
                    activeMatch.status?.toLowerCase() === 'live' ? colors.liveIndicator : colors.gold
                  }
                  style={{ fontSize: 10 }}
                >
                  {activeMatch.status?.toUpperCase() || 'LIVE'}
                </AppText>
              </View>
            </View>

            {/* Match Teams & Live Score Display */}
            <View style={styles.heroScoreRow}>
              {/* Team 1 */}
              <View style={styles.heroTeamBlock}>
                {renderTeamEmblem(activeMatch.team1ShortName || activeMatch.team1Name, activeMatch.team1Logo, 46)}
                <AppText variant="h3" weight="900" color={colors.textPrimary} style={{ marginTop: 6 }}>
                  {activeMatch.team1Score !== undefined ? `${activeMatch.team1Score}/${activeMatch.team1Wickets ?? 0}` : '0/0'}
                </AppText>
                <AppText variant="caption" weight="600" color={colors.textSecondary} style={{ fontSize: 11 }}>
                  {activeMatch.team1Overs !== undefined ? `(${activeMatch.team1Overs} ov)` : activeMatch.team1ShortName || activeMatch.team1Name}
                </AppText>
              </View>

              {/* Center VS Indicator */}
              <View style={styles.heroVsBlock}>
                <View style={[styles.vsBadge, { backgroundColor: colors.surfaceMuted }]}>
                  <AppText variant="caption" weight="900" color={colors.textSecondary} style={{ fontSize: 11 }}>
                    VS
                  </AppText>
                </View>
                {matches.length > 1 && (
                  <View style={styles.carouselDotsRow}>
                    {matches.slice(0, 4).map((_, idx) => (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => setActiveMatchIndex(idx)}
                        style={[
                          styles.carouselDot,
                          {
                            backgroundColor:
                              idx === activeMatchIndex ? colors.accent : colors.textDisabled,
                            width: idx === activeMatchIndex ? 14 : 5,
                          },
                        ]}
                      />
                    ))}
                  </View>
                )}
              </View>

              {/* Team 2 */}
              <View style={[styles.heroTeamBlock, { alignItems: 'flex-end' }]}>
                {renderTeamEmblem(activeMatch.team2ShortName || activeMatch.team2Name, activeMatch.team2Logo, 46)}
                <AppText variant="h3" weight="900" color={colors.textPrimary} style={{ marginTop: 6 }}>
                  {activeMatch.team2Score !== undefined ? `${activeMatch.team2Score}/${activeMatch.team2Wickets ?? 0}` : '0/0'}
                </AppText>
                <AppText variant="caption" weight="600" color={colors.textSecondary} style={{ fontSize: 11 }}>
                  {activeMatch.team2Overs !== undefined ? `(${activeMatch.team2Overs} ov)` : activeMatch.team2ShortName || activeMatch.team2Name}
                </AppText>
              </View>
            </View>

            {/* Status / Venue Note */}
            {(activeMatch.resultSummary || activeMatch.venue) && (
              <AppText
                variant="caption"
                weight="600"
                color={colors.textSecondary}
                style={styles.heroMatchSummary}
                numberOfLines={1}
              >
                {activeMatch.resultSummary || `📍 ${activeMatch.venue}`}
              </AppText>
            )}

            {/* Direct Action Button */}
            <AppButton
              title="LIVE SCORECARD"
              variant="outline"
              size="md"
              leftIcon="activity"
              onPress={() => {
                navigation.navigate('MatchDetail', { matchId: activeMatch.id });
              }}
              style={[styles.heroScorecardBtn, { borderColor: colors.accent }]}
              textStyle={{ color: colors.accent, fontWeight: '800', letterSpacing: 0.5 }}
            />
          </AppCard>
        ) : (
          <AppCard
            style={[
              styles.emptyHeroCard,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <AppIcon name="calendar" size={32} color={colors.textSecondary} />
            <AppText variant="body1" weight="700" color={colors.textPrimary} style={{ marginTop: 8 }}>
              No Live Matches Currently
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ textAlign: 'center', marginTop: 4 }}>
              Check the match hub for upcoming schedules or create a new fixture.
            </AppText>
            <AppButton
              title="View Match Hub"
              size="sm"
              variant="primary"
              style={{ marginTop: 12 }}
              onPress={() => navigation.navigate('MatchHub')}
            />
          </AppCard>
        )}

        {/* ============================================================ */}
        {/* DYNAMIC ZONE: 3-TAB SEGMENTED SELECTOR                       */}
        {/* ============================================================ */}
        <View style={[styles.tabSelectorContainer, { backgroundColor: colors.surfaceElevated }]}>
          <TouchableOpacity
            style={[
              styles.tabSelectorButton,
              activeTab === 'tournaments' && [styles.activeTabButton, { backgroundColor: colors.accent }],
            ]}
            onPress={() => setActiveTab('tournaments')}
            activeOpacity={0.8}
          >
            <AppText
              variant="caption"
              weight="900"
              color={activeTab === 'tournaments' ? '#000000' : colors.textSecondary}
              style={styles.tabButtonText}
            >
              TOURNAMENTS
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabSelectorButton,
              activeTab === 'auction' && [styles.activeTabButton, { backgroundColor: colors.gold }],
            ]}
            onPress={() => setActiveTab('auction')}
            activeOpacity={0.8}
          >
            <AppText
              variant="caption"
              weight="900"
              color={activeTab === 'auction' ? '#000000' : colors.textSecondary}
              style={styles.tabButtonText}
            >
              LIVE AUCTION
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabSelectorButton,
              activeTab === 'fixtures' && [styles.activeTabButton, { backgroundColor: colors.accent }],
            ]}
            onPress={() => setActiveTab('fixtures')}
            activeOpacity={0.8}
          >
            <AppText
              variant="caption"
              weight="900"
              color={activeTab === 'fixtures' ? '#000000' : colors.textSecondary}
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
              <AppCard style={[styles.tournamentCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                <View style={styles.tournHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="h3" weight="900" color={colors.textPrimary}>
                      {activeTournament.tournamentName}
                    </AppText>
                    <AppText variant="caption" weight="600" color={colors.textSecondary} style={{ marginTop: 2 }}>
                      {activeTournament.format || 'T20'} • {activeTournament.isActive ? 'Active Tournament' : 'Upcoming'}
                    </AppText>
                  </View>
                  <Badge
                    label={activeTournament.isActive ? 'ACTIVE' : 'UPCOMING'}
                    color={activeTournament.isActive ? colors.success : colors.warning}
                    variant="subtle"
                    size="sm"
                  />
                </View>

                {/* KPI Metrics */}
                <View style={styles.tournMetricsRow}>
                  <View style={styles.tournMetricItem}>
                    <AppText variant="caption" weight="700" color={colors.textSecondary}>
                      Teams
                    </AppText>
                    <AppText variant="h4" weight="900" color={colors.textPrimary}>
                      {activeTournament.teamsCount || teams.length || 8} TEAMS
                    </AppText>
                  </View>
                  <View style={styles.tournMetricItem}>
                    <AppText variant="caption" weight="700" color={colors.textSecondary}>
                      Matches
                    </AppText>
                    <AppText variant="h4" weight="900" color={colors.accent}>
                      {activeTournament.matchesCount || matches.length || 14} GAMES
                    </AppText>
                  </View>
                </View>

                {/* Tournament Progress Bar */}
                <View style={styles.progressContainer}>
                  <View style={styles.progressLabelRow}>
                    <AppText variant="caption" weight="700" color={colors.textSecondary}>
                      Tournament Progress
                    </AppText>
                    <AppText variant="caption" weight="800" color={colors.gold}>
                      64%
                    </AppText>
                  </View>
                  <View style={[styles.progressBarTrack, { backgroundColor: colors.surfaceMuted }]}>
                    <View style={[styles.progressBarFill, { width: '64%', backgroundColor: colors.gold }]} />
                  </View>
                </View>

                {/* Points Table Top 3 Preview */}
                {pointsTable.length > 0 && (
                  <View style={styles.tablePreviewContainer}>
                    <View style={styles.tablePreviewHeader}>
                      <AppText variant="caption" weight="800" color={colors.textSecondary}>
                        LEADERBOARD STANDINGS
                      </AppText>
                      <TouchableOpacity onPress={() => setShowStandingsModal(true)}>
                        <AppText variant="caption" weight="700" color={colors.accent}>
                          Full Table →
                        </AppText>
                      </TouchableOpacity>
                    </View>

                    {pointsTable.slice(0, 3).map((item, idx) => (
                      <View key={item.teamId || idx} style={[styles.tableRowPreview, { borderBottomColor: colors.borderLight }]}>
                        <AppText variant="caption" weight="900" color={colors.gold} style={{ width: 20 }}>
                          #{idx + 1}
                        </AppText>
                        <AppText variant="body2" weight="700" color={colors.textPrimary} style={{ flex: 1 }}>
                          {item.teamName}
                        </AppText>
                        <AppText variant="caption" weight="700" color={colors.textSecondary} style={{ width: 40, textAlign: 'center' }}>
                          {item.played}P
                        </AppText>
                        <AppText variant="caption" weight="900" color={colors.accent} style={{ width: 45, textAlign: 'right' }}>
                          {item.points} PTS
                        </AppText>
                      </View>
                    ))}
                  </View>
                )}

                <AppButton
                  title="Explore All Tournaments"
                  variant="outline"
                  size="sm"
                  style={{ marginTop: 14 }}
                  onPress={() => navigation.navigate('TournamentsList')}
                />
              </AppCard>
            ) : (
              <AppCard style={[styles.emptyTabCard, { backgroundColor: colors.surfaceElevated }]}>
                <AppText variant="body1" weight="700" color={colors.textPrimary}>
                  No Tournaments Loaded
                </AppText>
                <AppButton
                  title="View Tournaments Directory"
                  size="sm"
                  style={{ marginTop: 10 }}
                  onPress={() => navigation.navigate('TournamentsList')}
                />
              </AppCard>
            )}
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 2: LIVE AUCTION ARENA                                    */}
        {/* ============================================================ */}
        {activeTab === 'auction' && (
          <View style={styles.tabContentContainer}>
            <AppCard style={[styles.auctionCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              {/* Auction Header */}
              <View style={styles.auctionHeaderRow}>
                <View style={{ flex: 1 }}>
                  <AppText variant="h3" weight="900" color={colors.textPrimary}>
                    {currentAuction?.name || 'Premier Cricket Auction'}
                  </AppText>
                  <AppText variant="caption" weight="600" color={colors.textSecondary} style={{ marginTop: 2 }}>
                    Season: {selectedSeason?.name || 'Active Season'}
                  </AppText>
                </View>
                <Badge
                  label={isAuctionLive ? 'LIVE NOW' : 'SCHEDULED'}
                  color={isAuctionLive ? colors.danger : colors.accent}
                  variant="subtle"
                  size="sm"
                />
              </View>

              {/* Live Hammer Purse Meter */}
              <View style={styles.purseMeterContainer}>
                <View style={styles.progressLabelRow}>
                  <AppText variant="caption" weight="700" color={colors.textSecondary}>
                    Total Spent Purse: {formatCurrency(totalSpentAllTeams)}
                  </AppText>
                  <AppText variant="caption" weight="800" color={colors.gold}>
                    {purseSpentPercent}% Spent
                  </AppText>
                </View>
                <View style={[styles.progressBarTrack, { backgroundColor: colors.surfaceMuted }]}>
                  <View
                    style={[styles.progressBarFill, { width: `${purseSpentPercent}%`, backgroundColor: colors.gold }]}
                  />
                </View>
              </View>

              {/* Recent Sold Hammer Deals */}
              {auctionResults.length > 0 && (
                <View style={styles.soldDealsContainer}>
                  <AppText variant="caption" weight="800" color={colors.textSecondary} style={{ marginBottom: 8 }}>
                    RECENT HAMMER DEALS
                  </AppText>
                  {auctionResults.slice(0, 3).map((deal, idx) => (
                    <View key={deal.id || idx} style={[styles.dealItemRow, { borderBottomColor: colors.borderLight }]}>
                      <View style={{ flex: 1 }}>
                        <AppText variant="body2" weight="800" color={colors.textPrimary}>
                          {deal.playerName}
                        </AppText>
                        <AppText variant="caption" weight="600" color={colors.textSecondary}>
                          Sold to: {deal.winningTeamName || 'Franchise'}
                        </AppText>
                      </View>
                      <AppText variant="body2" weight="900" color={colors.gold}>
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
                style={{ marginTop: 14 }}
                onPress={() => {
                  navigation.navigate('LiveAuctionArena', { auctionId: selectedAuctionId });
                }}
              />

              <AppButton
                title="Auction Schedule & Logs"
                variant="outline"
                size="sm"
                style={{ marginTop: 8 }}
                onPress={() => navigation.navigate('AuctionSchedule')}
              />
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
                    {
                      backgroundColor:
                        fixtureFilter === filterKey ? colors.accent : colors.surfaceElevated,
                    },
                  ]}
                  activeOpacity={0.8}
                >
                  <AppText
                    variant="caption"
                    weight="800"
                    color={fixtureFilter === filterKey ? '#000000' : colors.textSecondary}
                    style={{ textTransform: 'capitalize' }}
                  >
                    {filterKey}
                  </AppText>
                </TouchableOpacity>
              ))}
            </View>

            {/* Fixtures List */}
            {filteredMatches.length > 0 ? (
              filteredMatches.slice(0, 4).map((matchItem) => (
                <TouchableOpacity
                  key={matchItem.id}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('MatchDetail', { matchId: matchItem.id })}
                >
                  <AppCard
                    style={[
                      styles.fixtureCard,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                    ]}
                  >
                    <View style={styles.fixtureCardHeader}>
                      <AppText variant="caption" weight="700" color={colors.textSecondary}>
                        {matchItem.matchDate ? formatDate(matchItem.matchDate) : 'Upcoming'} • {matchItem.venue || 'Stadium'}
                      </AppText>
                      <Badge
                        label={matchItem.status || 'SCHEDULED'}
                        color={matchItem.status?.toLowerCase() === 'live' ? colors.danger : colors.accent}
                        variant="subtle"
                        size="sm"
                      />
                    </View>

                    <View style={styles.fixtureTeamsRow}>
                      <View style={styles.fixtureTeamLine}>
                        {renderTeamEmblem(matchItem.team1ShortName || matchItem.team1Name, matchItem.team1Logo, 26)}
                        <AppText variant="body2" weight="800" color={colors.textPrimary} style={{ marginLeft: 8, flex: 1 }}>
                          {matchItem.team1Name}
                        </AppText>
                        <AppText variant="body2" weight="800" color={colors.textPrimary}>
                          {matchItem.team1Score !== undefined ? `${matchItem.team1Score}/${matchItem.team1Wickets ?? 0}` : '-'}
                        </AppText>
                      </View>

                      <View style={[styles.fixtureTeamLine, { marginTop: 6 }]}>
                        {renderTeamEmblem(matchItem.team2ShortName || matchItem.team2Name, matchItem.team2Logo, 26)}
                        <AppText variant="body2" weight="800" color={colors.textPrimary} style={{ marginLeft: 8, flex: 1 }}>
                          {matchItem.team2Name}
                        </AppText>
                        <AppText variant="body2" weight="800" color={colors.textPrimary}>
                          {matchItem.team2Score !== undefined ? `${matchItem.team2Score}/${matchItem.team2Wickets ?? 0}` : '-'}
                        </AppText>
                      </View>
                    </View>

                    {matchItem.resultSummary && (
                      <AppText variant="caption" weight="600" color={colors.accent} style={{ marginTop: 6 }}>
                        {matchItem.resultSummary}
                      </AppText>
                    )}
                  </AppCard>
                </TouchableOpacity>
              ))
            ) : (
              <AppCard style={[styles.emptyTabCard, { backgroundColor: colors.surfaceElevated }]}>
                <AppText variant="body1" weight="700" color={colors.textPrimary}>
                  No {fixtureFilter} fixtures found
                </AppText>
              </AppCard>
            )}

            <AppButton
              title="Full Match Center & Schedules"
              variant="outline"
              size="sm"
              style={{ marginTop: 12 }}
              onPress={() => navigation.navigate('MatchHub')}
            />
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
          <View style={[styles.modalContent, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" weight="900" color={colors.textPrimary}>
                Select Season
              </AppText>
              <TouchableOpacity onPress={() => setShowSeasonSelector(false)}>
                <AppIcon name="x" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 280 }}>
              {seasons.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[
                    styles.seasonItemRow,
                    { borderBottomColor: colors.borderLight },
                    selectedSeason?.id === s.id && { backgroundColor: colors.surfaceMuted },
                  ]}
                  onPress={() => {
                    setSelectedSeason(s);
                    setShowSeasonSelector(false);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <AppText variant="body1" weight="800" color={colors.textPrimary}>
                      {s.name}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      {s.code} • {s.status === 3 ? 'Active' : 'Completed'}
                    </AppText>
                  </View>
                  {selectedSeason?.id === s.id && (
                    <AppIcon name="check" size={18} color={colors.accent} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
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
          <View style={[styles.modalContent, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <AppText variant="h3" weight="900" color={colors.textPrimary}>
                  Tournament Standings
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Official Points Table
                </AppText>
              </View>
              <TouchableOpacity onPress={() => setShowStandingsModal(false)}>
                <AppIcon name="x" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Table Header */}
            <View style={[styles.pointsTableHeader, { borderBottomColor: colors.border }]}>
              <AppText variant="caption" weight="900" color={colors.textSecondary} style={{ width: 30 }}>
                #
              </AppText>
              <AppText variant="caption" weight="900" color={colors.textSecondary} style={{ flex: 1 }}>
                TEAM
              </AppText>
              <AppText variant="caption" weight="900" color={colors.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                P
              </AppText>
              <AppText variant="caption" weight="900" color={colors.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                W
              </AppText>
              <AppText variant="caption" weight="900" color={colors.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                L
              </AppText>
              <AppText variant="caption" weight="900" color={colors.accent} style={{ width: 44, textAlign: 'right' }}>
                PTS
              </AppText>
            </View>

            {/* Table Rows */}
            <ScrollView style={{ flexGrow: 0 }}>
              {pointsTable.map((item, index) => (
                <View key={item.teamId || index} style={[styles.pointsTableRow, { borderBottomColor: colors.borderLight }]}>
                  <AppText variant="caption" weight="900" color={colors.gold} style={{ width: 30 }}>
                    {index + 1}
                  </AppText>
                  <AppText variant="body2" weight="700" color={colors.textPrimary} style={{ flex: 1 }}>
                    {item.teamName}
                  </AppText>
                  <AppText variant="caption" weight="600" color={colors.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                    {item.played}
                  </AppText>
                  <AppText variant="caption" weight="600" color={colors.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                    {item.won}
                  </AppText>
                  <AppText variant="caption" weight="600" color={colors.textSecondary} style={{ width: 36, textAlign: 'center' }}>
                    {item.lost}
                  </AppText>
                  <AppText variant="body2" weight="900" color={colors.accent} style={{ width: 44, textAlign: 'right' }}>
                    {item.points}
                  </AppText>
                </View>
              ))}
            </ScrollView>

            <AppButton
              title="Close"
              variant="outline"
              size="sm"
              style={{ marginTop: 14 }}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  topNavLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: 6,
  },
  seasonPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  topNavRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 20,
    position: 'relative',
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleBadge: {
    position: 'absolute',
    bottom: -3,
    right: -2,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  quickActionItem: {
    alignItems: 'center',
    flex: 1,
  },
  quickActionCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    ...shadows.sm,
  },
  quickActionLabel: {
    fontSize: 11,
    textAlign: 'center',
  },
  heroMatchCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    ...shadows.md,
  },
  heroCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  liveIndicatorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  pulsingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  heroScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  heroTeamBlock: {
    flex: 1,
    alignItems: 'flex-start',
  },
  heroVsBlock: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  vsBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginBottom: 4,
  },
  carouselDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  carouselDot: {
    height: 4,
    borderRadius: 2,
  },
  heroMatchSummary: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  heroScorecardBtn: {
    borderWidth: 1.5,
    borderRadius: 12,
  },
  emptyHeroCard: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 16,
  },
  tabSelectorContainer: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tabSelectorButton: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  activeTabButton: {
    ...shadows.sm,
  },
  tabButtonText: {
    fontSize: 11,
    letterSpacing: 0.5,
  },
  tabContentContainer: {
    marginBottom: 16,
  },
  tournamentCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    ...shadows.md,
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
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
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
    paddingVertical: 7,
    borderBottomWidth: 0.5,
  },
  auctionCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    ...shadows.md,
  },
  auctionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  purseMeterContainer: {
    marginBottom: 14,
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
  },
  fixtureFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  fixtureCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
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
    gap: 4,
  },
  fixtureTeamLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyTabCard: {
    padding: 24,
    borderRadius: 14,
    alignItems: 'center',
  },
  teamEmblemFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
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
  },
  pointsTableHeader: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  pointsTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
  },
});
