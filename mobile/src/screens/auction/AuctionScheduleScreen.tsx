import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppButton,
  ScreenContainer,
  AppLoader,
  EmptyState,
} from '../../components';
import { auctionService } from '../../services/api/auctionService';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Auction, AuctionStatus } from '../../types';
import { AUCTION_STATUS_CONFIG } from '../../constants/cricketConstants';
import { formatDate } from '../../utils/dateUtils';
import { formatCurrency } from '../../utils/currencyFormatter';

export const AuctionScheduleScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAuctions = async () => {
    try {
      const res = await auctionService.getAuctions();
      if (res.success && res.data) {
        const items = Array.isArray(res.data) ? res.data : (res.data as any)?.items || [];
        setAuctions(items);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAuctions();
  }, []);

  const safeAuctions = Array.isArray(auctions) ? auctions : [];
  const filteredAuctions = safeAuctions.filter((a) => {
    if (selectedFilter === 'ALL') return true;
    if (selectedFilter === 'LIVE') return a.status === AuctionStatus.Live;
    if (selectedFilter === 'UPCOMING')
      return (
        a.status === AuctionStatus.Scheduled ||
        a.status === AuctionStatus.RegistrationOpen ||
        a.status === AuctionStatus.Ready
      );
    if (selectedFilter === 'COMPLETED') return a.status === AuctionStatus.Completed;
    return true;
  });

  const filterTabs = ['ALL', 'LIVE', 'UPCOMING', 'COMPLETED'];

  return (
    <ScreenContainer scrollable={false} hasTabBar={true} padding={0} backgroundColor={colors.background}>
      <AppHeader title="Auction Schedule" subtitle="Tournaments & Bidding Events" />

      {/* Filter Tabs */}
      <View style={[styles.filterTabsRow, { backgroundColor: colors.surface, borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
        {filterTabs.map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setSelectedFilter(tab)}
            style={[
              styles.filterTab,
              selectedFilter === tab && { backgroundColor: colors.goldMuted, borderColor: colors.gold, borderWidth: 1 },
            ]}
          >
            <AppText
              variant="caption"
              weight="800"
              color={selectedFilter === tab ? colors.gold : colors.textSecondary}
            >
              {tab}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <AppLoader fullScreen={false} message="Loading auction events..." />
      ) : (
        <FlatList
          data={filteredAuctions}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContent, { paddingBottom: 110 }]}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadAuctions();
          }}
          renderItem={({ item }) => {
            const statusCfg = AUCTION_STATUS_CONFIG[item.status] || AUCTION_STATUS_CONFIG[1];
            const isLive = item.status === AuctionStatus.Live;

            return (
              <AppCard
                variant={isLive ? 'gradient' : 'elevated'}
                gradient={isLive ? (isDark ? colors.gradientCard : colors.gradientHero) : undefined}
                padding={spacing.lg}
                style={[styles.card, isLive && { borderColor: colors.gold, borderWidth: 1.5 }]}
              >
                <View style={styles.cardHeader}>
                  <Badge
                    label={statusCfg.label}
                    color={statusCfg.color}
                    bgColor={statusCfg.bgColor}
                    variant={isLive ? 'gradient' : 'subtle'}
                    size="sm"
                  />
                  <AppText variant="caption" color={colors.textSecondary} weight="700">
                    {formatDate(item.startDate, { showTime: true })}
                  </AppText>
                </View>

                <AppText variant="h3" color={colors.textPrimary} weight="800" style={styles.title}>
                  {item.name}
                </AppText>

                {item.description && (
                  <AppText variant="body2" color={colors.textSecondary} numberOfLines={2} style={styles.desc}>
                    {item.description}
                  </AppText>
                )}

                <View style={[styles.metaRow, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, borderWidth: 1 }]}>
                  <View style={styles.metaCol}>
                    <AppText variant="caption" color={colors.textSecondary} weight="700">TYPE</AppText>
                    <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                      {item.auctionType === 1 ? 'Mega Auction' : 'Mini Auction'}
                    </AppText>
                  </View>
                  <View style={styles.metaCol}>
                    <AppText variant="caption" color={colors.textSecondary} weight="700">TOP BID</AppText>
                    <AppText variant="subtitle2" weight="800" color={colors.gold}>
                      {formatCurrency(item.currentBid)}
                    </AppText>
                  </View>
                </View>

                {item.status === AuctionStatus.Completed ? (
                  <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
                    <AppButton
                      title="AUCTION COMMAND CENTER ⚡"
                      variant="gold"
                      gradientColors={['#10B981', '#059669', '#0284C7', '#1D4ED8']}
                      size="md"
                      onPress={() =>
                        navigation.navigate('AuctionCommandCenter', {
                          auctionId: item.id,
                          auctionName: item.name,
                        })
                      }
                      leftIcon="zap"
                    />
                    <AppButton
                      title="SCHEDULE CRICKETHEROES MATCH ↗"
                      variant="outline"
                      size="sm"
                      onPress={() =>
                        navigation.navigate('ScheduleMatch', {
                          auctionId: item.id,
                          tournamentId: item.seasonId || 1,
                        })
                      }
                      leftIcon="calendar"
                    />
                  </View>
                ) : (
                  <AppButton
                    title={isLive ? 'Enter Live Arena' : 'View Auction Room'}
                    variant={isLive ? 'gold' : 'primary'}
                    size="md"
                    onPress={() =>
                      navigation.navigate('LiveAuctionArena', {
                        auctionId: item.id,
                        title: item.name,
                      })
                    }
                    leftIcon="gavel"
                    rightIcon="chevron-right"
                    style={styles.actionBtn}
                  />
                )}
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="calendar"
              title="No Auctions Found"
              description="There are no auctions matching the selected filter."
            />
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  filterTabsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  filterTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
  },
  listContent: {
    padding: spacing.lg,
  },
  card: {
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  title: {
    marginVertical: spacing.xs,
  },
  desc: {
    marginBottom: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  metaCol: {
    flex: 1,
  },
  actionBtn: {
    width: '100%',
  },
});
