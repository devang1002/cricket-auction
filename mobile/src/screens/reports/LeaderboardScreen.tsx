import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppIcon,
} from '../../components';
import { reportService } from '../../services/api/reportService';
import { auctionService } from '../../services/api/auctionService';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { Auction } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';

interface DisplayEntry {
  rank: number;
  title: string;
  subtitle: string;
  value: string;
  badge?: string;
  badgeColor?: string;
}

export const LeaderboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors } = useTheme();

  const routeAuctionId = route.params?.auctionId;

  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(routeAuctionId || 2);
  const [leaderboardData, setLeaderboardData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'BUYS' | 'SPENDERS' | 'PLAYERS' | 'PURSE'>('BUYS');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // 1. Fetch auctions list
  const loadAuctions = useCallback(async () => {
    try {
      const res = await auctionService.getAuctions();
      const items: Auction[] = res.success && res.data
        ? Array.isArray(res.data)
          ? res.data
          : (res.data as any)?.data || (res.data as any)?.items || []
        : [];
      if (items.length > 0) {
        setAuctions(items);
      }
    } catch (err) {
      console.warn('Error loading auctions for leaderboard:', err);
    }
  }, []);

  // 2. Fetch leaderboard for selected auction
  const loadLeaderboard = useCallback(async () => {
    try {
      setLoading(true);
      const res = await reportService.getLeaderboard(selectedAuctionId || 2);
      if (res.success && res.data) {
        setLeaderboardData(res.data);
      }
    } catch (err) {
      console.warn('Error loading leaderboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedAuctionId]);

  useEffect(() => {
    loadAuctions();
  }, [loadAuctions]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  // Normalize data entries across backend response formats
  const getNormalizedEntries = (): DisplayEntry[] => {
    if (!leaderboardData) return [];

    if (activeTab === 'BUYS') {
      const list = leaderboardData.topPurchases || [];
      return list.map((item: any, idx: number) => ({
        rank: idx + 1,
        title: item.playerName || item.title || 'Player',
        subtitle: item.winningTeamName || item.subtitle || 'Franchise Signee',
        value: typeof item.finalPrice === 'number'
          ? formatCurrency(item.finalPrice)
          : item.value || '₹0',
        badge: item.country ? (item.isOverseas ? 'Overseas' : 'Domestic') : item.badge,
        badgeColor: item.isOverseas ? '#2563EB' : '#1D4ED8',
      }));
    }

    if (activeTab === 'SPENDERS') {
      const list = leaderboardData.mostSpentTeams || leaderboardData.topSpendingTeams || [];
      return list.map((item: any, idx: number) => ({
        rank: idx + 1,
        title: item.teamName || item.title || 'Team',
        subtitle: item.totalPlayersBought !== undefined
          ? `${item.totalPlayersBought} players signed`
          : item.subtitle || 'Active Franchise',
        value: typeof item.spentAmount === 'number'
          ? formatCurrency(item.spentAmount)
          : typeof item.totalSpent === 'number'
          ? formatCurrency(item.totalSpent)
          : item.value || '₹0',
        badge: 'Top Spender',
        badgeColor: '#D97706',
      }));
    }

    if (activeTab === 'PLAYERS') {
      const list = leaderboardData.mostPlayersBoughtTeams || leaderboardData.mostPlayersBought || [];
      return list.map((item: any, idx: number) => ({
        rank: idx + 1,
        title: item.teamName || item.title || 'Team',
        subtitle: typeof item.spentAmount === 'number'
          ? `${formatCurrency(item.spentAmount)} spent`
          : item.subtitle || 'Squad Total',
        value: `${item.totalPlayersBought ?? item.playersBought ?? item.value ?? 0} Players`,
        badge: (item.totalPlayersBought || 0) >= 18 ? 'Min Squad Met' : 'Building',
        badgeColor: '#7C3AED',
      }));
    }

    if (activeTab === 'PURSE') {
      const list = leaderboardData.topRemainingPurseTeams || leaderboardData.remainingPurseStandings || [];
      return list.map((item: any, idx: number) => {
        const remaining = item.remainingPurse ?? item.value ?? 0;
        return {
          rank: idx + 1,
          title: item.teamName || item.title || 'Team',
          subtitle: item.initialPurse
            ? `Initial: ${formatCurrency(item.initialPurse)}`
            : item.subtitle || 'Purse Balance',
          value: typeof remaining === 'number' ? formatCurrency(remaining) : `${remaining}`,
          badge: typeof remaining === 'number' && remaining < 100000000 ? 'Low Purse' : 'Healthy',
          badgeColor: typeof remaining === 'number' && remaining < 100000000 ? '#DC2626' : '#1D4ED8',
        };
      });
    }

    return [];
  };

  const displayEntries = getNormalizedEntries();

  const tabs: { key: 'BUYS' | 'SPENDERS' | 'PLAYERS' | 'PURSE'; label: string; icon: string }[] = [
    { key: 'BUYS', label: 'Top Signings', icon: 'zap' },
    { key: 'SPENDERS', label: 'Big Spenders', icon: 'dollar-sign' },
    { key: 'PLAYERS', label: 'Squad Size', icon: 'users' },
    { key: 'PURSE', label: 'Purse Balance', icon: 'shield' },
  ];

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor="#F8FAFC">
      {/* Top App Header with Back navigation */}
      <AppHeader
        title="Auction Leaderboard"
        subtitle="Live Draft Standings, Top Signings & Purse Ranks"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <Badge label="OFFICIAL" color="#D97706" bgColor="#FFFBEB" size="sm" />
        }
      />

      {/* Auction Selector Strip (if multiple auctions) */}
      {auctions.length > 1 && (
        <View style={styles.auctionSelectorBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.auctionPillsRow}>
            {auctions.map((a) => {
              const active = a.id === selectedAuctionId;
              return (
                <TouchableOpacity
                  key={a.id}
                  onPress={() => setSelectedAuctionId(a.id)}
                  style={[
                    styles.auctionPill,
                    active && styles.auctionPillActive,
                  ]}
                  activeOpacity={0.7}
                >
                  <AppText
                    variant="caption"
                    weight={active ? '900' : '600'}
                    color={active ? '#0F172A' : '#64748B'}
                  >
                    {a.name}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Segmented Tab Bar */}
      <View style={styles.tabBar}>
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[styles.tabItem, isSelected && styles.tabItemActive]}
              activeOpacity={0.7}
            >
              <AppText
                variant="caption"
                weight={isSelected ? '900' : '700'}
                color={isSelected ? '#1D4ED8' : '#64748B'}
                style={styles.tabText}
              >
                {tab.label}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Main List */}
      {loading ? (
        <AppLoader message="Loading leaderboard statistics..." />
      ) : (
        <FlatList
          data={displayEntries}
          keyExtractor={(item) => `${activeTab}-${item.rank}-${item.title}`}
          contentContainerStyle={[styles.listContent, { paddingBottom: 60 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadLeaderboard();
              }}
              colors={['#009270', '#D97706']}
            />
          }
          renderItem={({ item }) => {
            const isGold = item.rank === 1;
            const isSilver = item.rank === 2;
            const isBronze = item.rank === 3;

            let rankBg = '#F1F5F9';
            let rankBorder = '#E2E8F0';
            let rankColor = '#475569';

            if (isGold) {
              rankBg = '#FEF3C7';
              rankBorder = '#FDE68A';
              rankColor = '#B45309';
            } else if (isSilver) {
              rankBg = '#F1F5F9';
              rankBorder = '#CBD5E1';
              rankColor = '#334155';
            } else if (isBronze) {
              rankBg = '#FFEDD5';
              rankBorder = '#FED7AA';
              rankColor = '#C2410C';
            }

            return (
              <AppCard
                variant="outlined"
                padding={spacing.md}
                style={[
                  styles.card,
                  isGold && styles.goldBorderCard,
                ]}
              >
                <View style={styles.cardRow}>
                  {/* Rank Badge */}
                  <View style={[styles.rankBadge, { backgroundColor: rankBg, borderColor: rankBorder }]}>
                    <AppText variant="subtitle2" weight="900" color={rankColor}>
                      #{item.rank}
                    </AppText>
                  </View>

                  {/* Title and Subtitle */}
                  <View style={styles.infoCol}>
                    <AppText variant="subtitle1" weight="800" color="#0F172A" numberOfLines={1}>
                      {item.title}
                    </AppText>
                    <AppText variant="caption" weight="600" color="#64748B" numberOfLines={1} style={{ marginTop: 2 }}>
                      {item.subtitle}
                    </AppText>
                  </View>

                  {/* Value and Pill Badge */}
                  <View style={styles.valueCol}>
                    <AppText variant="subtitle1" weight="900" color="#1D4ED8">
                      {item.value}
                    </AppText>
                    {item.badge && (
                      <Badge
                        label={item.badge}
                        color={item.badgeColor || '#1D4ED8'}
                        variant="subtle"
                        size="sm"
                      />
                    )}
                  </View>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="trophy"
              title="No Leaderboard Data"
              description="Standings will update automatically as bids and purchases are registered in the auction arena."
            />
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  auctionSelectorBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 8,
  },
  auctionPillsRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  auctionPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  auctionPillActive: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 6,
    ...shadows.sm,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabItemActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  tabText: {
    fontSize: 11,
  },
  listContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
    ...shadows.sm,
  },
  goldBorderCard: {
    borderColor: '#FDE68A',
    backgroundColor: '#FFFEFA',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoCol: {
    flex: 1,
    marginRight: 8,
  },
  valueCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
});
