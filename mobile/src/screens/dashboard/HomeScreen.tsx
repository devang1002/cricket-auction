import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppButton,
  AppInput,
  AppIcon,
  Badge,
  ScreenContainer,
  AppLogo,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useTheme } from '../../store/ThemeContext';
import { seasonService } from '../../services/api/seasonService';
import { auctionService } from '../../services/api/auctionService';
import { teamService } from '../../services/api/teamService';
import { reportService } from '../../services/api/reportService';
import { heroesService } from '../../services/api/heroesService';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import {
  Season,
  Auction,
  Team,
  LeaderboardSummary,
  AuctionStatus,
  Tournament,
  Player,
  News,
} from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatDate } from '../../utils/dateUtils';
import { getHeroTier, getRoleColor } from '../../utils/formatters';
import { AUCTION_STATUS_CONFIG } from '../../constants/cricketConstants';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, isAdmin, isAuctioneer } = useAuth();
  const { colors, isDark } = useTheme();

  // Unified Mode Switcher: Cricket Auction vs CricHeroes
  const [moduleMode, setModuleMode] = useState<'AUCTION' | 'HEROES'>('AUCTION');

  // Auction State
  const [activeSeason, setActiveSeason] = useState<Season | null>(null);
  const [liveAuctions, setLiveAuctions] = useState<Auction[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardSummary | null>(null);
  const [activeTab, setActiveTab] = useState<'LIVE' | 'UPCOMING' | 'RESULTS'>('LIVE');
  const [searchQuery, setSearchQuery] = useState('');

  // CricHeroes State
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [heroRankings, setHeroRankings] = useState<Player[]>([]);
  const [newsList, setNewsList] = useState<News[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      // 1. Seasons
      const seasonRes = await seasonService.getSeasons();
      let activeSeasonId = 1;
      if (seasonRes.success && seasonRes.data) {
        const seasonItems: Season[] = Array.isArray(seasonRes.data)
          ? seasonRes.data
          : (seasonRes.data as any)?.items || [];
        if (seasonItems.length > 0) {
          const active = seasonItems.find((s) => s.status === 3) || seasonItems[0];
          setActiveSeason(active);
          activeSeasonId = active.id;
        }
      }

      // 2. Auctions
      let firstAuctionId = 1;
      const auctionRes = await auctionService.getAuctions();
      if (auctionRes.success && auctionRes.data) {
        const auctionItems: Auction[] = Array.isArray(auctionRes.data)
          ? auctionRes.data
          : (auctionRes.data as any)?.items || [];
        setLiveAuctions(auctionItems);
        if (auctionItems.length > 0) {
          firstAuctionId = auctionItems[0].id;
        }
      }

      // 3. Teams
      const teamsRes = await teamService.getTeams();
      if (teamsRes.success && teamsRes.data) {
        const teamItems: Team[] = Array.isArray(teamsRes.data)
          ? teamsRes.data
          : (teamsRes.data as any)?.items || [];
        setTeams(teamItems);
      }

      // 4. Leaderboard & Overview
      const leaderRes = await reportService.getLeaderboard(firstAuctionId);
      if (leaderRes.success && leaderRes.data) {
        setLeaderboard(leaderRes.data);
      }

      // 5. CricHeroes Tournaments, Rankings & News
      try {
        const tournRes = await heroesService.getTournaments();
        const heroesRes = await heroesService.getHeroRankings({ pageSize: 5 });
        const newsRes = await heroesService.getNews({ pageSize: 4 });

        if (tournRes.success && tournRes.data) {
          setTournaments(tournRes.data.items || []);
        }
        if (heroesRes.success && heroesRes.data) {
          setHeroRankings(heroesRes.data.items || []);
        }
        if (newsRes.success && newsRes.data) {
          setNewsList(newsRes.data.items || []);
        }
      } catch (hErr) {
        console.warn('CricHeroes load error:', hErr);
      }
    } catch (err) {
      console.warn('Dashboard load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const safeAuctions = Array.isArray(liveAuctions) ? liveAuctions : [];
  const safeTeams = Array.isArray(teams) ? teams : [];
  const primaryAuction = safeAuctions.find((a) => a.status === AuctionStatus.Live) || safeAuctions[0];

  // Exact status-based auction lists
  const liveAuctionsList = safeAuctions.filter((a) => a.status === AuctionStatus.Live);
  const upcomingAuctionsList = safeAuctions.filter(
    (a) =>
      a.status === AuctionStatus.Draft ||
      a.status === AuctionStatus.Scheduled ||
      a.status === AuctionStatus.RegistrationOpen ||
      a.status === AuctionStatus.RegistrationClosed ||
      a.status === AuctionStatus.Ready ||
      a.status === AuctionStatus.Paused
  );
  const resultsAuctionsList = safeAuctions.filter(
    (a) => a.status === AuctionStatus.Completed || a.status === AuctionStatus.Cancelled
  );

  const displayedAuctions = (() => {
    let list: Auction[] = [];
    if (activeTab === 'LIVE') list = liveAuctionsList;
    else if (activeTab === 'UPCOMING') list = upcomingAuctionsList;
    else list = resultsAuctionsList;

    if (!searchQuery.trim()) return list;
    return list.filter((item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  })();

  // Filtered CricHeroes items
  const filteredTournaments = tournaments.filter(
    (t) =>
      !searchQuery.trim() ||
      t.tournamentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.shortName || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredHeroes = heroRankings.filter(
    (p) =>
      !searchQuery.trim() ||
      (p.name || p.displayName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.playingRole || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredNews = newsList.filter(
    (n) =>
      !searchQuery.trim() ||
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.category || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <ScreenContainer
      scrollable
      hasTabBar={true}
      refreshing={refreshing}
      onRefresh={handleRefresh}
      padding={0}
      backgroundColor={colors.background}
    >
      {/* Top Header Bar */}
      <View style={[styles.topNavBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.topNavCenter}>
          <AppLogo size={34} variant="badge" style={{ marginRight: 8 }} />
          <AppText variant="h2" weight="900" color={colors.textPrimary} style={styles.appTitle}>
            Cricket<AppText variant="h2" weight="900" color={colors.gold || colors.accent}>Auction</AppText>
          </AppText>
          <View style={[styles.headerHeroBadge, { backgroundColor: '#7C3AED' }]}>
            <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 9 }}>
              ⚡ HEROES
            </AppText>
          </View>
        </View>

        <View style={styles.topNavRight}>
          <TouchableOpacity
            onPress={() => navigation.navigate('ReportsTab')}
            style={styles.profileChip}
            activeOpacity={0.8}
          >
            <View style={[styles.avatarCircle, { backgroundColor: colors.accentMuted }]}>
              <AppIcon name="user" size={16} color={colors.accent} />
            </View>
            <AppText variant="subtitle2" weight="800" color={colors.textPrimary} style={styles.userNameText}>
              {user?.fullName?.split(' ')[0] || 'User'} 🏏
            </AppText>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.mainContainer}>
        {/* Module Switcher Segmented Control */}
        <View style={[styles.moduleSwitcherContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TouchableOpacity
            style={[
              styles.moduleBtn,
              moduleMode === 'AUCTION' && [styles.moduleBtnActive, { backgroundColor: colors.primary }]
            ]}
            onPress={() => setModuleMode('AUCTION')}
            activeOpacity={0.8}
          >
            <AppIcon
              name="gavel"
              size={16}
              color={moduleMode === 'AUCTION' ? '#FFFFFF' : colors.textSecondary}
            />
            <AppText
              variant="subtitle2"
              weight="900"
              color={moduleMode === 'AUCTION' ? '#FFFFFF' : colors.textSecondary}
            >
              Cricket Auction
            </AppText>
            {liveAuctionsList.length > 0 && (
              <View style={[styles.modeIndicatorDot, { backgroundColor: '#F59E0B' }]}>
                <AppText variant="caption" weight="900" color="#000000" style={styles.badgeTextSmall}>
                  LIVE
                </AppText>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.moduleBtn,
              moduleMode === 'HEROES' && [styles.moduleBtnActive, { backgroundColor: '#7C3AED' }]
            ]}
            onPress={() => setModuleMode('HEROES')}
            activeOpacity={0.8}
          >
            <AppIcon
              name="zap"
              size={16}
              color={moduleMode === 'HEROES' ? '#FFFFFF' : colors.textSecondary}
            />
            <AppText
              variant="subtitle2"
              weight="900"
              color={moduleMode === 'HEROES' ? '#FFFFFF' : colors.textSecondary}
            >
              CricHeroes Live
            </AppText>
            <View style={[styles.modeIndicatorDot, { backgroundColor: '#10B981' }]}>
              <AppText variant="caption" weight="900" color="#FFFFFF" style={styles.badgeTextSmall}>
                HUBS
              </AppText>
            </View>
          </TouchableOpacity>
        </View>

        {/* Global Search Bar */}
        <View style={[styles.searchBar, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
          <AppIcon name="search" size={18} color={colors.textMuted} style={styles.searchIcon} />
          <AppInput
            placeholder={
              moduleMode === 'AUCTION'
                ? 'Search auctions, franchises, players...'
                : 'Search tournaments, hero players, news...'
            }
            value={searchQuery}
            onChangeText={setSearchQuery}
            containerStyle={styles.searchInputContainer}
            inputStyle={styles.searchInputText}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <AppIcon name="x" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* ============================================================== */}
        {/* MODULE 1: CRICKET AUCTION VIEW                                 */}
        {/* ============================================================== */}
        {moduleMode === 'AUCTION' && (
          <>
            {/* Segmented Filter Tabs (LIVE AUCTIONS 🟡 • UPCOMING • RESULTS) */}
            <View style={[styles.tabBarRow, { borderBottomColor: colors.border }]}>
              <TouchableOpacity
                onPress={() => setActiveTab('LIVE')}
                style={[styles.tabItem, activeTab === 'LIVE' && styles.tabItemActive]}
                activeOpacity={0.7}
              >
                <View style={styles.tabContentRow}>
                  <AppText
                    variant="subtitle2"
                    weight="800"
                    color={activeTab === 'LIVE' ? colors.textPrimary : colors.textMuted}
                  >
                    LIVE AUCTIONS ({liveAuctionsList.length})
                  </AppText>
                  {liveAuctionsList.length > 0 && (
                    <View style={[styles.liveAmberDot, { backgroundColor: colors.gold }]} />
                  )}
                </View>
                {activeTab === 'LIVE' && (
                  <View style={[styles.activeUnderline, { backgroundColor: colors.primary }]} />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveTab('UPCOMING')}
                style={[styles.tabItem, activeTab === 'UPCOMING' && styles.tabItemActive]}
                activeOpacity={0.7}
              >
                <AppText
                  variant="subtitle2"
                  weight="800"
                  color={activeTab === 'UPCOMING' ? colors.textPrimary : colors.textMuted}
                >
                  UPCOMING ({upcomingAuctionsList.length})
                </AppText>
                {activeTab === 'UPCOMING' && (
                  <View style={[styles.activeUnderline, { backgroundColor: colors.primary }]} />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveTab('RESULTS')}
                style={[styles.tabItem, activeTab === 'RESULTS' && styles.tabItemActive]}
                activeOpacity={0.7}
              >
                <AppText
                  variant="subtitle2"
                  weight="800"
                  color={activeTab === 'RESULTS' ? colors.textPrimary : colors.textMuted}
                >
                  RESULTS ({resultsAuctionsList.length})
                </AppText>
                {activeTab === 'RESULTS' && (
                  <View style={[styles.activeUnderline, { backgroundColor: colors.primary }]} />
                )}
              </TouchableOpacity>
            </View>

            {/* Dynamic Content Per Tab */}
            {displayedAuctions.length > 0 ? (
              displayedAuctions.map((auction, idx) => (
                <View
                  key={auction.id || idx}
                  style={[
                    styles.matchCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: auction.status === AuctionStatus.Live ? '#FDE68A' : colors.border,
                    },
                  ]}
                >
                  {/* Match / Auction Header */}
                  <View style={styles.matchCardHeader}>
                    <View style={styles.cardBadgeRow}>
                      <Badge
                        label={AUCTION_STATUS_CONFIG[auction.status]?.label || (auction.status === AuctionStatus.Live ? 'LIVE' : 'SCHEDULED')}
                        color={AUCTION_STATUS_CONFIG[auction.status]?.color || colors.accent}
                        bgColor={AUCTION_STATUS_CONFIG[auction.status]?.bgColor}
                        size="sm"
                      />
                      <AppText variant="caption" weight="700" color={colors.textSecondary}>
                        {formatDate(auction.startDate, { showTime: true })}
                      </AppText>
                    </View>
                    <AppText variant="subtitle1" weight="900" color={colors.textPrimary} style={styles.matchTitleText}>
                      {auction.name.toUpperCase()}
                    </AppText>
                  </View>

                  {/* Score / Bid & Emblems Row */}
                  <View style={styles.scoreRow}>
                    {/* Left Team Logo */}
                    <View style={[styles.teamEmblem, { backgroundColor: safeTeams[0]?.primaryColor || '#2563EB', overflow: 'hidden' }]}>
                      {safeTeams[0]?.logo ? (
                        <Image source={{ uri: safeTeams[0].logo }} style={styles.teamLogoImage} />
                      ) : (
                        <AppText variant="h4" color="#FFFFFF" weight="900">
                          {safeTeams[0]?.shortCode || 'MI'}
                        </AppText>
                      )}
                    </View>

                    {/* Center Live Score / Bid and Time */}
                    <View style={styles.centerScoreBlock}>
                      <AppText variant="h1" weight="900" color={colors.textPrimary} style={styles.scoreText}>
                        {auction.currentBid > 0 ? formatCurrency(auction.currentBid) : (auction.status === AuctionStatus.Live ? '₹0.00' : 'SCHEDULED')}
                      </AppText>
                      <View style={styles.liveClockRow}>
                        {auction.status === AuctionStatus.Live ? (
                          <>
                            <View style={[styles.redLiveDot, { backgroundColor: colors.danger }]} />
                            <AppText variant="caption" weight="800" color={colors.danger} style={styles.liveClockText}>
                              {auction.remainingTimerSeconds ? `${auction.remainingTimerSeconds}s Live` : 'Live Bidding'}
                            </AppText>
                          </>
                        ) : (
                          <AppText variant="caption" weight="800" color={colors.textSecondary} style={styles.liveClockText}>
                            {auction.auctionType === 1 ? 'Mega Auction' : 'Mini Auction'}
                          </AppText>
                        )}
                      </View>
                    </View>

                    {/* Right Team Logo */}
                    <View style={[styles.teamEmblem, { backgroundColor: safeTeams[1]?.primaryColor || '#EAB308', overflow: 'hidden' }]}>
                      {safeTeams[1]?.logo ? (
                        <Image source={{ uri: safeTeams[1].logo }} style={styles.teamLogoImage} />
                      ) : (
                        <AppText variant="h4" color="#FFFFFF" weight="900">
                          {safeTeams[1]?.shortCode || 'CSK'}
                        </AppText>
                      )}
                    </View>
                  </View>

                  {/* 3-Column Stats Grid */}
                  <View style={styles.statsGrid}>
                    <View style={styles.statLine}>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary} style={styles.statValLeft}>
                        {safeTeams[0]?.currentPurse ? formatCurrency(safeTeams[0].currentPurse) : '₹18.5 Cr'}
                      </AppText>
                      <AppText variant="caption" weight="700" color={colors.textSecondary} style={styles.statLabelCenter}>
                        Purse Left
                      </AppText>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary} style={styles.statValRight}>
                        {safeTeams[1]?.currentPurse ? formatCurrency(safeTeams[1].currentPurse) : '₹22.0 Cr'}
                      </AppText>
                    </View>

                    <View style={styles.statLine}>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary} style={styles.statValLeft}>
                        {safeTeams[0]?.playersBoughtCount ? `${safeTeams[0].playersBoughtCount}/${safeTeams[0].maxSquadSize || 25}` : '18/25'}
                      </AppText>
                      <AppText variant="caption" weight="700" color={colors.textSecondary} style={styles.statLabelCenter}>
                        Squad Size
                      </AppText>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary} style={styles.statValRight}>
                        {safeTeams[1]?.playersBoughtCount ? `${safeTeams[1].playersBoughtCount}/${safeTeams[1].maxSquadSize || 25}` : '19/25'}
                      </AppText>
                    </View>
                  </View>

                  {/* Action Button */}
                  {activeTab === 'RESULTS' || auction.status === AuctionStatus.Completed ? (
                    <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
                      <AppButton
                        title="COMMAND CENTER & MATCH ENGINE ⚡"
                        variant="gold"
                        gradientColors={['#10B981', '#059669', '#0284C7', '#1D4ED8']}
                        size="md"
                        onPress={() =>
                          navigation.navigate('AuctionCommandCenter', {
                            auctionId: auction.id,
                            auctionName: auction.name,
                          })
                        }
                        style={styles.cardActionBtn}
                      />
                      <AppButton
                        title="SCHEDULE MATCHES IN CRICKETHEROES ↗"
                        variant="outline"
                        size="sm"
                        onPress={() =>
                          navigation.navigate('ScheduleMatch', {
                            auctionId: auction.id,
                            tournamentId: activeSeason?.id || 1,
                          })
                        }
                      />
                    </View>
                  ) : (
                    <AppButton
                      title={
                        auction.status === AuctionStatus.Live
                          ? 'ENTER LIVE AUCTION ARENA →'
                          : 'VIEW AUCTION SCHEDULE →'
                      }
                      variant="gold"
                      gradientColors={['#EAB308', '#F59E0B', '#3B82F6', '#1D4ED8']}
                      size="md"
                      onPress={() =>
                        auction.status === AuctionStatus.Live
                          ? navigation.navigate('LiveAuctionArena', {
                              auctionId: auction.id,
                              title: auction.name,
                            })
                          : navigation.navigate('AuctionSchedule')
                      }
                      style={styles.cardActionBtn}
                    />
                  )}
                </View>
              ))
            ) : (
              <View style={[styles.emptyTabCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.emptyIconCircle, { backgroundColor: colors.backgroundSecondary }]}>
                  <AppIcon
                    name={activeTab === 'LIVE' ? 'activity' : activeTab === 'UPCOMING' ? 'calendar' : 'award'}
                    size={32}
                    color={colors.textSecondary}
                  />
                </View>
                <AppText variant="h3" weight="800" color={colors.textPrimary} align="center" style={styles.emptyTitle}>
                  {activeTab === 'LIVE'
                    ? 'No Live Auctions Running'
                    : activeTab === 'UPCOMING'
                    ? 'No Upcoming Auctions Scheduled'
                    : 'No Completed Auction Results'}
                </AppText>
                <AppText variant="body2" color={colors.textSecondary} align="center" style={styles.emptySubtitle}>
                  {activeTab === 'LIVE'
                    ? 'There are currently no live bidding sessions in progress. Check the Upcoming tab to view scheduled sessions.'
                    : activeTab === 'UPCOMING'
                    ? 'New auction schedules will appear here once configured by administrators.'
                    : 'Archived records will appear here after auctions conclude.'}
                </AppText>

                {activeTab === 'LIVE' && upcomingAuctionsList.length > 0 && (
                  <AppButton
                    title="VIEW UPCOMING AUCTIONS →"
                    variant="primary"
                    size="md"
                    onPress={() => setActiveTab('UPCOMING')}
                    style={styles.emptyActionBtn}
                  />
                )}
              </View>
            )}

            {/* Auction Quick Hubs */}
            <View style={styles.sectionHeader}>
              <AppText variant="h3" color={colors.textPrimary} weight="800">
                Auction Hubs
              </AppText>
            </View>

            <View style={styles.actionsGrid}>
              <TouchableOpacity
                onPress={() => navigation.navigate('AuctionsTab')}
                style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: colors.accentMuted }]}>
                  <AppIcon name="gavel" size={22} color={colors.accent} />
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  All Auctions
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Schedules & Rooms
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.navigate('PlayersTab')}
                style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: colors.successLight }]}>
                  <AppIcon name="user" size={22} color={colors.success} />
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  Players Hub
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Profiles & Stats
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.navigate('TeamsTab')}
                style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: colors.goldMuted }]}>
                  <AppIcon name="shield" size={22} color={colors.gold} />
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  Franchises
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Purses & Squads
                </AppText>
              </TouchableOpacity>

              {/* CricketHeroes Match Engine Quick Tile */}
              <TouchableOpacity
                onPress={() => navigation.navigate('MatchHub', { tournamentId: activeSeason?.id || 1 })}
                style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: '#F3E8FF' }]}>
                  <AppIcon name="zap" size={22} color="#7C3AED" />
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  Match Hub
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  CricHeroes Fixtures
                </AppText>
              </TouchableOpacity>

              {isAdmin ? (
                <TouchableOpacity
                  onPress={() => navigation.navigate('SeasonManagement')}
                  style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={[styles.tileIcon, { backgroundColor: colors.accentMuted }]}>
                    <AppIcon name="settings" size={22} color={colors.accent} />
                  </View>
                  <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                    Admin Hub
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    Manage Season
                  </AppText>
                </TouchableOpacity>
              ) : isAuctioneer ? (
                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate('AuctioneerConsole', {
                      auctionId: primaryAuction?.id || 1,
                      title: 'Hammer Console',
                    })
                  }
                  style={[styles.actionTile, { backgroundColor: colors.dangerLight }]}>
                  <View style={[styles.tileIcon, { backgroundColor: colors.dangerLight }]}>
                    <AppIcon name="gavel" size={22} color={colors.danger} />
                  </View>
                  <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                    Hammer Desk
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    Live Control
                  </AppText>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={() => navigation.navigate('ReportsTab')}
                  style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={[styles.tileIcon, { backgroundColor: colors.infoLight }]}>
                    <AppIcon name="trending-up" size={22} color={colors.info} />
                  </View>
                  <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                    Leaderboard
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    Top Buys & Stats
                  </AppText>
                </TouchableOpacity>
              )}
            </View>

            {/* CricketHeroes Integration Banner */}
            <AppCard
              variant="elevated"
              padding={spacing.lg}
              style={[styles.cricketheroesBanner, { borderColor: colors.border, borderWidth: 1 }]}
            >
              <View style={styles.bannerHeaderRow}>
                <View style={[styles.chLogoBadge, { backgroundColor: '#7C3AED' }]}>
                  <AppIcon name="activity" size={18} color="#FFFFFF" />
                </View>
                <View style={styles.bannerHeaderText}>
                  <AppText variant="subtitle1" weight="900" color={colors.textPrimary}>
                    CricHeroes Match Engine & Scoring
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    Schedule fixtures, live ball-by-ball scorecards, & hero stats
                  </AppText>
                </View>
              </View>

              <View style={styles.bannerButtonsRow}>
                <AppButton
                  title="SWITCH TO HEROES ⚡"
                  variant="gold"
                  gradientColors={['#7C3AED', '#6D28D9', '#2563EB', '#1D4ED8']}
                  size="sm"
                  onPress={() => setModuleMode('HEROES')}
                  style={{ flex: 1 }}
                />

                <AppButton
                  title="VIEW MATCHES ↗"
                  variant="primary"
                  size="sm"
                  onPress={() =>
                    navigation.navigate('MatchHub', {
                      tournamentId: activeSeason?.id || 1,
                    })
                  }
                  style={{ flex: 1 }}
                />
              </View>
            </AppCard>
          </>
        )}

        {/* ============================================================== */}
        {/* MODULE 2: CRICHEROES LIVE VIEW                                 */}
        {/* ============================================================== */}
        {moduleMode === 'HEROES' && (
          <>
            {/* CricHeroes Navigation Hubs */}
            <View style={styles.sectionHeader}>
              <AppText variant="h3" color={colors.textPrimary} weight="800">
                CricHeroes Hub
              </AppText>
            </View>

            <View style={styles.actionsGrid}>
              <TouchableOpacity
                onPress={() => navigation.navigate('TournamentsList')}
                style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: '#EDE9FE' }]}>
                  <AppIcon name="trophy" size={22} color="#7C3AED" />
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  Tournaments
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Leagues & Tables
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.navigate('MatchHub', { tournamentId: activeSeason?.id || 1 })}
                style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: '#DCFCE7' }]}>
                  <AppIcon name="activity" size={22} color="#10B981" />
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  Match Center
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Live Scores & Balls
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.navigate('HeroRankings')}
                style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: '#FEF3C7' }]}>
                  <AppIcon name="star" size={22} color="#F59E0B" />
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  Hero Rankings
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  MVP & Ratings
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.navigate('Records')}
                style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: '#E0F2FE' }]}>
                  <AppIcon name="award" size={22} color="#0284C7" />
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  Records
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  All-Time Bests
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.navigate('NewsList')}
                style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: '#FCE7F3' }]}>
                  <AppIcon name="newspaper" size={22} color="#EC4899" />
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  Cricket News
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Latest Updates
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ScheduleMatch', {
                    tournamentId: activeSeason?.id || 1,
                    auctionId: primaryAuction?.id || 1,
                  })
                }
                style={[styles.actionTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: '#FFEDD5' }]}>
                  <AppIcon name="plus" size={22} color="#EA580C" />
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  Schedule Match
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  New Fixture ↗
                </AppText>
              </TouchableOpacity>
            </View>

            {/* Active Tournaments Section */}
            <View style={styles.sectionHeaderRow}>
              <View>
                <AppText variant="h3" color={colors.textPrimary} weight="800">
                  Active Tournaments
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Live standings, teams & schedules
                </AppText>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('TournamentsList')}
                style={styles.seeAllBtn}
              >
                <AppText variant="subtitle2" weight="800" color={colors.primary}>
                  View All ({tournaments.length}) →
                </AppText>
              </TouchableOpacity>
            </View>

            {filteredTournaments.length > 0 ? (
              filteredTournaments.slice(0, 3).map((tourn) => (
                <View
                  key={tourn.id}
                  style={[
                    styles.tournCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.tournHeaderRow}>
                    <View style={styles.tournTitleCol}>
                      <AppText variant="subtitle1" weight="900" color={colors.textPrimary}>
                        {tourn.tournamentName}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary}>
                        {tourn.tournamentType || 'T20 Championship'} • {tourn.season || '2026'}
                      </AppText>
                    </View>
                    <Badge
                      label={tourn.format || 'T20'}
                      color="#7C3AED"
                      bgColor="rgba(124, 58, 237, 0.12)"
                      size="sm"
                    />
                  </View>

                  <View style={styles.tournStatsRow}>
                    <View style={styles.tournStatItem}>
                      <AppText variant="h3" weight="900" color={colors.textPrimary}>
                        {tourn.teamsCount || 8}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary}>
                        Franchises
                      </AppText>
                    </View>
                    <View style={styles.tournStatDivider} />
                    <View style={styles.tournStatItem}>
                      <AppText variant="h3" weight="900" color={colors.textPrimary}>
                        {tourn.matchesCount || 14}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary}>
                        Fixtures
                      </AppText>
                    </View>
                    <View style={styles.tournStatDivider} />
                    <View style={styles.tournStatItem}>
                      <AppText variant="h3" weight="900" color={colors.textPrimary}>
                        {tourn.oversPerInnings || 20}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary}>
                        Overs/Side
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.tournActionsRow}>
                    <AppButton
                      title="STANDINGS & FIXTURES ↗"
                      variant="primary"
                      size="sm"
                      onPress={() =>
                        navigation.navigate('TournamentDetail', {
                          id: tourn.id,
                          tournamentName: tourn.tournamentName,
                        })
                      }
                      style={{ flex: 1 }}
                    />
                    <AppButton
                      title="MATCH HUB"
                      variant="outline"
                      size="sm"
                      onPress={() =>
                        navigation.navigate('MatchHub', {
                          tournamentId: tourn.id,
                        })
                      }
                    />
                  </View>
                </View>
              ))
            ) : (
              <AppCard style={{ marginBottom: spacing.lg, alignItems: 'center' }}>
                <AppText variant="body2" color={colors.textSecondary}>
                  No tournaments match your search.
                </AppText>
              </AppCard>
            )}

            {/* Hero Legends Spotlight */}
            <View style={styles.sectionHeaderRow}>
              <View>
                <AppText variant="h3" color={colors.textPrimary} weight="800">
                  Hero Legends Spotlight
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Highest rated CricHeroes performers
                </AppText>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('HeroRankings')}
                style={styles.seeAllBtn}
              >
                <AppText variant="subtitle2" weight="800" color={colors.primary}>
                  Rankings →
                </AppText>
              </TouchableOpacity>
            </View>

            {filteredHeroes.length > 0 ? (
              filteredHeroes.slice(0, 4).map((player, idx) => {
                const tier = getHeroTier(player.heroScore);
                const role = getRoleColor(player.playingRole);
                const playerName = player.name || player.displayName || player.fullName || 'Player';
                const playerPhoto = player.image || player.profileImage;
                return (
                  <TouchableOpacity
                    key={player.id || idx}
                    onPress={() =>
                      navigation.navigate('PlayerDetail', {
                        playerId: player.id,
                        playerName: playerName,
                      })
                    }
                    style={[
                      styles.heroPlayerRow,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                    activeOpacity={0.7}
                  >
                    <View style={styles.heroRankBadge}>
                      <AppText variant="subtitle2" weight="900" color={colors.textPrimary}>
                        #{idx + 1}
                      </AppText>
                    </View>

                    <View style={[styles.heroAvatar, { backgroundColor: colors.accentMuted }]}>
                      {playerPhoto ? (
                        <Image source={{ uri: playerPhoto }} style={styles.heroAvatarImg} />
                      ) : (
                        <AppText variant="subtitle2" weight="900" color={colors.accent}>
                          {playerName.charAt(0)}
                        </AppText>
                      )}
                    </View>

                    <View style={styles.heroInfoCol}>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                        {playerName}
                      </AppText>
                      <View style={styles.heroTagRow}>
                        <View style={[styles.roleMiniTag, { backgroundColor: role.bg }]}>
                          <AppText variant="caption" weight="800" color={role.color} style={{ fontSize: 10 }}>
                            {role.label}
                          </AppText>
                        </View>
                        <AppText variant="caption" color={colors.textSecondary}>
                          {player.country || 'India'}
                        </AppText>
                      </View>
                    </View>

                    <View style={[styles.heroScorePill, { backgroundColor: tier.bg }]}>
                      <AppText variant="caption" weight="900" color={tier.color}>
                        ★ {player.heroScore || 85}
                      </AppText>
                      <AppText variant="caption" weight="800" color={tier.color} style={{ fontSize: 10 }}>
                        {tier.tier}
                      </AppText>
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : null}

            {/* Cricket News & Buzz */}
            <View style={styles.sectionHeaderRow}>
              <View>
                <AppText variant="h3" color={colors.textPrimary} weight="800">
                  Cricket Pulse & News
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Breaking stories & tournament analysis
                </AppText>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('NewsList')}
                style={styles.seeAllBtn}
              >
                <AppText variant="subtitle2" weight="800" color={colors.primary}>
                  All News →
                </AppText>
              </TouchableOpacity>
            </View>

            {filteredNews.slice(0, 3).map((item) => (
              <TouchableOpacity
                key={item.id}
                onPress={() =>
                  navigation.navigate('NewsDetail', {
                    slug: item.slug,
                    title: item.title,
                  })
                }
                style={[
                  styles.newsCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                activeOpacity={0.7}
              >
                <View style={styles.newsBadgeRow}>
                  <Badge
                    label={item.category || 'Cricket'}
                    color={colors.primary}
                    bgColor="rgba(37, 99, 235, 0.12)"
                    size="sm"
                  />
                  <AppText variant="caption" color={colors.textSecondary}>
                    {formatDate(item.publishedAt || item.publishedDate)}
                  </AppText>
                </View>
                <AppText variant="subtitle1" weight="800" color={colors.textPrimary} style={{ marginVertical: 4 }}>
                  {item.title}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} numberOfLines={2}>
                  {item.summary}
                </AppText>
              </TouchableOpacity>
            ))}

            {/* Return to Auction Bridge Banner */}
            <AppCard
              variant="elevated"
              padding={spacing.lg}
              style={[styles.cricketheroesBanner, { borderColor: colors.border, borderWidth: 1 }]}
            >
              <View style={styles.bannerHeaderRow}>
                <View style={[styles.chLogoBadge, { backgroundColor: colors.gold || '#F59E0B' }]}>
                  <AppIcon name="gavel" size={18} color="#000000" />
                </View>
                <View style={styles.bannerHeaderText}>
                  <AppText variant="subtitle1" weight="900" color={colors.textPrimary}>
                    Cricket Auction Arena
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    Live player bidding, franchise budgets & hammer console
                  </AppText>
                </View>
              </View>

              <AppButton
                title="SWITCH TO AUCTION ARENA 🔨"
                variant="primary"
                size="sm"
                onPress={() => setModuleMode('AUCTION')}
              />
            </AppCard>
          </>
        )}
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  topNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  topNavCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  appTitle: {
    letterSpacing: -0.5,
  },
  headerHeroBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
    marginLeft: 8,
  },
  topNavRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  profileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.xs,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userNameText: {
    fontSize: 14,
  },
  mainContainer: {
    padding: spacing.lg,
  },
  moduleSwitcherContainer: {
    flexDirection: 'row',
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    padding: 4,
    marginBottom: spacing.md,
  },
  moduleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: borderRadius.pill,
    gap: 6,
  },
  moduleBtnActive: {
    ...shadows.sm,
  },
  modeIndicatorDot: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: borderRadius.pill,
  },
  badgeTextSmall: {
    fontSize: 9,
    lineHeight: 11,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    height: 46,
    marginBottom: spacing.md,
  },
  searchIcon: {
    marginRight: spacing.xs,
  },
  searchInputContainer: {
    flex: 1,
    marginBottom: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  searchInputText: {
    fontSize: 14,
  },
  tabBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    marginBottom: spacing.lg,
  },
  tabItem: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginRight: spacing.sm,
    position: 'relative',
  },
  tabItemActive: {},
  tabContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveAmberDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.round,
  },
  activeUnderline: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 3,
    borderRadius: borderRadius.pill,
  },
  matchCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.md,
  },
  matchCardHeader: {
    marginBottom: spacing.md,
  },
  cardBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: spacing.xs,
  },
  matchTitleText: {
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  emptyTabCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    lineHeight: 20,
  },
  emptyActionBtn: {
    width: '100%',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  teamEmblem: {
    width: 58,
    height: 58,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...shadows.sm,
  },
  teamLogoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  centerScoreBlock: {
    alignItems: 'center',
  },
  scoreText: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  liveClockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  redLiveDot: {
    width: 6,
    height: 6,
    borderRadius: borderRadius.round,
  },
  liveClockText: {
    fontSize: 12,
  },
  statsGrid: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  statLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statValLeft: {
    width: '35%',
    textAlign: 'left',
  },
  statLabelCenter: {
    width: '30%',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  statValRight: {
    width: '35%',
    textAlign: 'right',
  },
  cardActionBtn: {
    marginTop: spacing.xs,
  },
  sectionHeader: {
    marginVertical: spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  seeAllBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  actionTile: {
    width: '48%',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    ...shadows.sm,
  },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  cricketheroesBanner: {
    borderRadius: borderRadius.xl,
    marginTop: spacing.xs,
    marginBottom: spacing.xxl,
    ...shadows.sm,
  },
  bannerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  chLogoBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  bannerHeaderText: {
    flex: 1,
  },
  bannerButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tournCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  tournHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  tournTitleCol: {
    flex: 1,
    marginRight: spacing.sm,
  },
  tournStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
    marginVertical: spacing.sm,
  },
  tournStatItem: {
    alignItems: 'center',
  },
  tournStatDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
  },
  tournActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  heroPlayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  heroRankBadge: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    overflow: 'hidden',
  },
  heroAvatarImg: {
    width: '100%',
    height: '100%',
  },
  heroInfoCol: {
    flex: 1,
  },
  heroTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  roleMiniTag: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.pill,
  },
  heroScorePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  newsCard: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  newsBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
