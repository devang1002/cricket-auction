import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  ScreenContainer,
  AppLoader,
  EmptyState,
} from '../../components';
import { reportService } from '../../services/api/reportService';
import { useTheme } from '../../store/ThemeContext';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { LeaderboardSummary, LeaderboardEntry } from '../../types';

export const LeaderboardScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const [leaderboard, setLeaderboard] = useState<LeaderboardSummary | null>(null);
  const [activeTab, setActiveTab] = useState<'BUYS' | 'TEAMS' | 'PURSE'>('BUYS');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadLeaderboard = async () => {
    try {
      const res = await reportService.getLeaderboard();
      if (res.success && res.data) {
        setLeaderboard(res.data);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const getActiveData = (): LeaderboardEntry[] => {
    if (!leaderboard) return [];
    if (activeTab === 'BUYS') return Array.isArray(leaderboard.topPurchases) ? leaderboard.topPurchases : [];
    if (activeTab === 'TEAMS') return Array.isArray(leaderboard.topSpendingTeams) ? leaderboard.topSpendingTeams : [];
    if (activeTab === 'PURSE') return Array.isArray(leaderboard.remainingPurseStandings) ? leaderboard.remainingPurseStandings : [];
    return [];
  };

  return (
    <ScreenContainer scrollable={false} padding={0}>
      <AppHeader title="Leaderboard" subtitle="Top Buys, Spending & Standings" />

      {/* Segmented Tab Bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          onPress={() => setActiveTab('BUYS')}
          style={[styles.tabItem, activeTab === 'BUYS' && styles.tabItemActive]}
        >
          <AppText
            variant="caption"
            weight="700"
            color={activeTab === 'BUYS' ? colors.accent : colors.textSecondary}
          >
            TOP SIGNINGS
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('TEAMS')}
          style={[styles.tabItem, activeTab === 'TEAMS' && styles.tabItemActive]}
        >
          <AppText
            variant="caption"
            weight="700"
            color={activeTab === 'TEAMS' ? colors.accent : colors.textSecondary}
          >
            BIG SPENDERS
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('PURSE')}
          style={[styles.tabItem, activeTab === 'PURSE' && styles.tabItemActive]}
        >
          <AppText
            variant="caption"
            weight="700"
            color={activeTab === 'PURSE' ? colors.accent : colors.textSecondary}
          >
            PURSE STANDINGS
          </AppText>
        </TouchableOpacity>
      </View>

      {loading ? (
        <AppLoader message="Loading leaderboard statistics..." />
      ) : (
        <FlatList
          data={getActiveData()}
          keyExtractor={(item, index) => `${item.title}-${index}`}
          contentContainerStyle={[styles.listContent, { paddingBottom: 60 }]}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadLeaderboard();
          }}
          renderItem={({ item, index }) => {
            const isGold = index === 0;
            const isSilver = index === 1;
            const isBronze = index === 2;

            let rankColor = colors.textSecondary;
            let rankBg = colors.backgroundSecondary;

            if (isGold) {
              rankColor = colors.goldDark;
              rankBg = colors.goldLight;
            } else if (isSilver) {
              rankColor = colors.secondaryDark;
              rankBg = colors.secondaryMuted;
            } else if (isBronze) {
              rankColor = '#B45309';
              rankBg = '#FEF3C7';
            }

            return (
              <AppCard
                variant={isGold ? 'gold' : 'outlined'}
                padding={spacing.md}
                style={styles.card}
              >
                <View style={styles.cardRow}>
                  <View style={[styles.rankBadge, { backgroundColor: rankBg }]}>
                    <AppText variant="subtitle2" weight="800" color={rankColor}>
                      #{item.rank || index + 1}
                    </AppText>
                  </View>

                  <View style={styles.info}>
                    <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                      {item.title}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      {item.subtitle}
                    </AppText>
                  </View>

                  <View style={styles.valueBox}>
                    <AppText variant="h4" color={colors.successDark} weight="800">
                      {item.value}
                    </AppText>
                    {item.badge && (
                      <Badge label={item.badge} color={colors.accent} size="sm" />
                    )}
                  </View>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="award"
              title="No Leaderboard Data"
              description="Rankings will be available once the live auction commences."
            />
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: spacing.xs,
  },
  tabItem: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.md,
  },
  tabItemActive: {
    backgroundColor: colors.accentMuted,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  card: {
    marginBottom: spacing.xs,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankBadge: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  info: {
    flex: 1,
  },
  valueBox: {
    alignItems: 'flex-end',
    gap: 2,
  },
});
