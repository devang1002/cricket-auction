import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  Dimensions,
  Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppButton,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppIcon,
} from '../../components';
import { auctionService } from '../../services/api/auctionService';
import { seasonService } from '../../services/api/seasonService';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Auction, AuctionStatus, Season } from '../../types';
import { AUCTION_STATUS_CONFIG } from '../../constants/cricketConstants';
import { formatDate } from '../../utils/dateUtils';
import { formatCurrency } from '../../utils/currencyFormatter';

const { width } = Dimensions.get('window');

export const AuctionScheduleScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const { isAuctioneer, hasAdminPrivileges, canOrganizeMatches } = useAuth();
  const isOperator = isAuctioneer || hasAdminPrivileges;

  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'LIVE' | 'UPCOMING' | 'COMPLETED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAuctions = useCallback(async () => {
    try {
      const [auctionRes, seasonsRes] = await Promise.all([
        auctionService.getAuctions(),
        seasonService.getSeasons().catch(() => ({ success: false, data: [] })),
      ]);

      if (auctionRes.success && auctionRes.data) {
        let items: Auction[] = Array.isArray(auctionRes.data)
          ? auctionRes.data
          : (auctionRes.data as any)?.items || [];

        // If active seasons list is available, filter out auctions whose parent season was deleted
        if (seasonsRes.success && seasonsRes.data) {
          const validSeasons: Season[] = Array.isArray(seasonsRes.data)
            ? seasonsRes.data
            : (seasonsRes.data as any)?.items || [];
          if (validSeasons.length > 0) {
            const validSeasonIds = new Set(validSeasons.map((s) => s.id));
            items = items.filter((a) => !a.seasonId || validSeasonIds.has(a.seasonId));
          }
        }

        setAuctions(items);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAuctions();
    }, [loadAuctions])
  );

  const safeAuctions = Array.isArray(auctions) ? auctions : [];

  // Filter calculations
  const liveCount = safeAuctions.filter((a) => a.status === AuctionStatus.Live).length;
  const upcomingCount = safeAuctions.filter(
    (a) =>
      a.status === AuctionStatus.Scheduled ||
      a.status === AuctionStatus.RegistrationOpen ||
      a.status === AuctionStatus.Ready ||
      a.status === AuctionStatus.Draft
  ).length;
  const completedCount = safeAuctions.filter((a) => a.status === AuctionStatus.Completed).length;

  const filteredAuctions = safeAuctions.filter((a) => {
    if (selectedFilter === 'ALL') return true;
    if (selectedFilter === 'LIVE') return a.status === AuctionStatus.Live;
    if (selectedFilter === 'UPCOMING')
      return (
        a.status === AuctionStatus.Scheduled ||
        a.status === AuctionStatus.RegistrationOpen ||
        a.status === AuctionStatus.Ready ||
        a.status === AuctionStatus.Draft
      );
    if (selectedFilter === 'COMPLETED') return a.status === AuctionStatus.Completed;
    return true;
  });

  const handleStartAuction = async (auctionId: number) => {
    try {
      const res = await auctionService.startAuction(auctionId);
      if (res.success) {
        Alert.alert('Auction Started 🔨', 'The live floor bidding is now open.');
        loadAuctions();
      } else {
        Alert.alert('Notice', res.message || 'Unable to start auction floor.');
      }
    } catch {
      Alert.alert('Error', 'Network error opening live auction.');
    }
  };

  const handleCompleteAuction = async (auctionId: number) => {
    Alert.alert(
      'Complete Auction',
      'Are you sure you want to officially end this auction event and finalize squads?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Officially End',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await auctionService.completeAuction(auctionId);
              if (res.success) {
                Alert.alert('Auction Closed', 'Event marked as completed.');
                loadAuctions();
              }
            } catch {
              Alert.alert('Error', 'Network error completing auction.');
            }
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer scrollable={false} hasTabBar={true} padding={0} backgroundColor={isDark ? '#0B0F19' : '#F8FAFC'}>
      {/* Header */}
      <AppHeader
        title="Auction Schedule"
        subtitle="Tournaments, Draft Queues & Live Floor"
        withGradient
        rightElement={
          isOperator ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <TouchableOpacity
                style={[styles.adminActionPill, { backgroundColor: '#10B981' }]}
                onPress={() => navigation.navigate('AuctionManagement', { autoOpenCreate: true })}
                activeOpacity={0.8}
              >
                <AppIcon name="plus" size={13} color="#FFFFFF" />
                <AppText variant="caption" weight="800" color="#FFFFFF">
                  Create
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.adminActionPill}
                onPress={() => navigation.navigate('AuctionManagement')}
                activeOpacity={0.8}
              >
                <AppIcon name="settings" size={13} color="#FFFFFF" />
                <AppText variant="caption" weight="800" color="#FFFFFF">
                  Console
                </AppText>
              </TouchableOpacity>
            </View>
          ) : undefined
        }
      />

      {/* Filter Tabs Bar with Live Counters */}
      <View style={[styles.filterBar, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
        {[
          { id: 'ALL', label: `All (${safeAuctions.length})`, icon: 'layers' as const },
          { id: 'LIVE', label: `Live (${liveCount})`, icon: 'zap' as const, isLive: true },
          { id: 'UPCOMING', label: `Upcoming (${upcomingCount})`, icon: 'calendar' as const },
          { id: 'COMPLETED', label: `Done (${completedCount})`, icon: 'check-circle' as const },
        ].map((tab) => {
          const isSelected = selectedFilter === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setSelectedFilter(tab.id as any)}
              style={[
                styles.filterTabItem,
                isSelected && styles.filterTabItemActive,
                tab.isLive && liveCount > 0 && styles.filterTabItemLive,
              ]}
              activeOpacity={0.8}
            >
              {tab.isLive && liveCount > 0 && <View style={styles.liveIndicatorDot} />}
              <AppText
                variant="caption"
                weight={isSelected ? '900' : '700'}
                color={
                  isSelected
                    ? '#FFFFFF'
                    : tab.isLive && liveCount > 0
                    ? '#DC2626'
                    : colors.textSecondary
                }
                style={styles.tabText}
              >
                {tab.label}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Main Auction Events List */}
      {loading ? (
        <AppLoader fullScreen={false} message="Loading scheduled bidding events..." />
      ) : (
        <FlatList
          data={filteredAuctions}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadAuctions();
              }}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => {
            const isLive = item.status === AuctionStatus.Live;
            const isCompleted = item.status === AuctionStatus.Completed;
            const statusCfg = AUCTION_STATUS_CONFIG[item.status] || AUCTION_STATUS_CONFIG[1];

            return (
              <AppCard
                variant={isLive ? 'gradient' : 'elevated'}
                padding={spacing.md}
                style={[
                  styles.auctionCard,
                  isLive && styles.liveCardBorder,
                ]}
              >
                {/* Card Header Strip */}
                <View style={styles.cardHeaderRow}>
                  <View style={styles.statusBadgesRow}>
                    <Badge
                      label={statusCfg.label}
                      color={statusCfg.color}
                      bgColor={statusCfg.bgColor}
                      variant="subtle"
                      size="sm"
                    />
                    <Badge
                      label={item.auctionType === 1 ? 'MEGA DRAFT' : 'MINI DRAFT'}
                      color="#2563EB"
                      bgColor="#EFF6FF"
                      variant="subtle"
                      size="sm"
                    />
                  </View>

                  <View style={styles.dateBadge}>
                    <AppIcon name="clock" size={12} color="#64748B" />
                    <AppText variant="caption" weight="700" color="#64748B" style={styles.dateText}>
                      {formatDate(item.startDate, { showTime: true })}
                    </AppText>
                  </View>
                </View>

                {/* Auction Title & Moniker */}
                <AppText variant="h2" weight="900" color={colors.textPrimary} style={styles.eventTitle}>
                  {item.name}
                </AppText>

                {item.description ? (
                  <AppText variant="body2" color={colors.textSecondary} numberOfLines={2} style={styles.eventDescription}>
                    {item.description}
                  </AppText>
                ) : null}

                {/* Metrics Matrix Strip */}
                <View style={[styles.metricsStrip, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC' }]}>
                  <View style={styles.metricCol}>
                    <AppText variant="caption" weight="700" color="#64748B" style={styles.metricLabel}>
                      CURRENT HAMMER
                    </AppText>
                    <AppText variant="subtitle1" weight="900" color="#D97706">
                      {formatCurrency(item.currentBid || 2000000)}
                    </AppText>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricCol}>
                    <AppText variant="caption" weight="700" color="#64748B" style={styles.metricLabel}>
                      BID CLOCK
                    </AppText>
                    <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                      {item.bidTimerSeconds || 20}s Auto
                    </AppText>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricCol}>
                    <AppText variant="caption" weight="700" color="#64748B" style={styles.metricLabel}>
                      CHAMPIONSHIP
                    </AppText>
                    <AppText variant="subtitle1" weight="800" color="#2563EB" numberOfLines={1}>
                      {item.seasonName || `Season #${item.seasonId}`}
                    </AppText>
                  </View>
                </View>

                {/* Action Buttons Row */}
                <View style={styles.actionContainer}>
                  {isLive ? (
                    <View style={styles.dualButtonRow}>
                      <TouchableOpacity
                        style={styles.primaryLiveBtn}
                        onPress={() =>
                          navigation.navigate('LiveAuctionArena', {
                            auctionId: item.id,
                            title: item.name,
                          })
                        }
                        activeOpacity={0.8}
                      >
                        <AppIcon name="gavel" size={16} color="#FFFFFF" />
                        <AppText variant="body2" weight="900" color="#FFFFFF">
                          Enter Live Floor 🔴
                        </AppText>
                      </TouchableOpacity>

                      {isOperator && (
                        <TouchableOpacity
                          style={styles.endBtn}
                          onPress={() => handleCompleteAuction(item.id)}
                          activeOpacity={0.8}
                        >
                          <AppIcon name="x-circle" size={15} color="#DC2626" />
                          <AppText variant="caption" weight="800" color="#DC2626">
                            End
                          </AppText>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : isCompleted ? (
                    <View style={styles.dualButtonRow}>
                      <TouchableOpacity
                        style={styles.commandCenterBtn}
                        onPress={() =>
                          navigation.navigate('AuctionCommandCenter', {
                            auctionId: item.id,
                            auctionName: item.name,
                          })
                        }
                        activeOpacity={0.8}
                      >
                        <AppIcon name="zap" size={15} color="#2563EB" />
                        <AppText variant="caption" weight="900" color="#2563EB">
                          Command Center ⚡
                        </AppText>
                      </TouchableOpacity>

                      {canOrganizeMatches && (
                        <TouchableOpacity
                          style={styles.scheduleMatchBtn}
                          onPress={() =>
                            navigation.navigate('ScheduleMatch', {
                              auctionId: item.id,
                              tournamentId: item.seasonId || 1,
                            })
                          }
                          activeOpacity={0.8}
                        >
                          <AppIcon name="calendar" size={15} color="#1D4ED8" />
                          <AppText variant="caption" weight="900" color="#1D4ED8">
                            Schedule Match
                          </AppText>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    <View style={styles.dualButtonRow}>
                      <TouchableOpacity
                        style={styles.viewRoomBtn}
                        onPress={() =>
                          navigation.navigate('LiveAuctionArena', {
                            auctionId: item.id,
                            title: item.name,
                          })
                        }
                        activeOpacity={0.8}
                      >
                        <AppIcon name="eye" size={15} color="#FFFFFF" />
                        <AppText variant="body2" weight="800" color="#FFFFFF">
                          Preview Floor
                        </AppText>
                      </TouchableOpacity>

                      {isOperator && (
                        <TouchableOpacity
                          style={styles.startLiveBtn}
                          onPress={() => handleStartAuction(item.id)}
                          activeOpacity={0.8}
                        >
                          <AppIcon name="play" size={14} color="#FFFFFF" />
                          <AppText variant="caption" weight="900" color="#FFFFFF">
                            Start Auction
                          </AppText>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            safeAuctions.length === 0 && isOperator ? (
              <EmptyState
                icon="gavel"
                title="No Auctions Created Yet"
                description="Get started by creating your first player draft or mega auction event."
                actionTitle="+ Create Auction"
                onActionPress={() => navigation.navigate('AuctionManagement', { autoOpenCreate: true })}
              />
            ) : (
              <EmptyState
                icon="calendar"
                title="No Auctions Matching Filter"
                description="No scheduled tournaments or bidding events found in this category."
                actionTitle="View All Auctions"
                onActionPress={() => setSelectedFilter('ALL')}
              />
            )
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  adminActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.pill,
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
    borderBottomWidth: 1,
  },
  filterTabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: borderRadius.pill,
    backgroundColor: 'transparent',
    gap: 4,
  },
  filterTabItemActive: {
    backgroundColor: '#2563EB',
  },
  filterTabItemLive: {
    borderColor: '#FCA5A5',
    borderWidth: 1,
  },
  liveIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DC2626',
  },
  tabText: {
    fontSize: 11,
  },
  listContainer: {
    padding: spacing.md,
    paddingBottom: 100,
  },
  auctionCard: {
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  liveCardBorder: {
    borderColor: '#DC2626',
    borderWidth: 1.5,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  statusBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 11,
  },
  eventTitle: {
    fontSize: 18,
    marginTop: 2,
    marginBottom: 4,
  },
  eventDescription: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: spacing.xs,
  },
  metricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  metricCol: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 9,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
    marginHorizontal: spacing.xs,
  },
  actionContainer: {
    marginTop: spacing.xs,
  },
  dualButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  primaryLiveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    gap: 6,
  },
  endBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    gap: 4,
  },
  commandCenterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    gap: 4,
  },
  scheduleMatchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    gap: 4,
  },
  viewRoomBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
    borderWidth: 1,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
    gap: 6,
  },
  startLiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
    gap: 4,
  },
});
