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
  AppGradient,
  Badge,
  StatCard,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppLogo,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useTheme } from '../../store/ThemeContext';
import { seasonService } from '../../services/api/seasonService';
import { auctionService } from '../../services/api/auctionService';
import { teamService } from '../../services/api/teamService';
import { reportService } from '../../services/api/reportService';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import {
  Season,
  Auction,
  Team,
  LeaderboardSummary,
  AuctionStatus,
} from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatDate } from '../../utils/dateUtils';
import { AUCTION_STATUS_CONFIG } from '../../constants/cricketConstants';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, isAdmin, isAuctioneer } = useAuth();
  const { colors, isDark } = useTheme();

  const [activeSeason, setActiveSeason] = useState<Season | null>(null);
  const [liveAuctions, setLiveAuctions] = useState<Auction[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardSummary | null>(null);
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

  const [activeTab, setActiveTab] = useState<'LIVE' | 'UPCOMING' | 'RESULTS'>('LIVE');
  const [searchQuery, setSearchQuery] = useState('');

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
        {/* Search Bar Input Pill */}
        <View style={[styles.searchBar, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
          <AppIcon name="search" size={18} color={colors.textMuted} style={styles.searchIcon} />
          <AppInput
            placeholder="Search auctions, teams, players..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            containerStyle={styles.searchInputContainer}
            inputStyle={styles.searchInputText}
          />
        </View>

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

        {/* Quick Operations & Navigation Shortcuts */}
        <View style={styles.sectionHeader}>
          <AppText variant="h3" color={colors.textPrimary} weight="800">
            Quick Hubs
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
            <View style={[styles.tileIcon, { backgroundColor: colors.accentMuted }]}>
              <AppIcon name="zap" size={22} color={colors.primary} />
            </View>
            <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
              Match Hub
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              CricketHeroes Fixtures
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

        {/* CricketHeroes Integration Card Banner */}
        <AppCard
          variant="elevated"
          padding={spacing.lg}
          style={[styles.cricketheroesBanner, { borderColor: colors.border, borderWidth: 1 }]}
        >
          <View style={styles.bannerHeaderRow}>
            <View style={[styles.chLogoBadge, { backgroundColor: colors.primary }]}>
              <AppIcon name="activity" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.bannerHeaderText}>
              <AppText variant="subtitle1" weight="900" color={colors.textPrimary}>
                CricketHeroes Match Engine
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Schedule fixtures & score matches directly on your phone
              </AppText>
            </View>
          </View>

          <View style={styles.bannerButtonsRow}>
            <AppButton
              title="SCHEDULE MATCH 🏏"
              variant="gold"
              gradientColors={['#EAB308', '#F59E0B', '#3B82F6', '#1D4ED8']}
              size="sm"
              onPress={() =>
                navigation.navigate('ScheduleMatch', {
                  tournamentId: activeSeason?.id || 1,
                  auctionId: primaryAuction?.id || 1,
                })
              }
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
  topNavRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: borderRadius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 12,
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
});
