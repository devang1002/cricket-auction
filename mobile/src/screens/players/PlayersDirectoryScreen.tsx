import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  AppInput,
  Badge,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppIcon,
} from '../../components';
import { playerService } from '../../services/api/playerService';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Player, PlayerType } from '../../types';
import { PLAYER_TYPE_CONFIG } from '../../constants/cricketConstants';

export const PlayersDirectoryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const [players, setPlayers] = useState<Player[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<number | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const loadPlayers = useCallback(
    async (pageToLoad: number = 1, isRefresh: boolean = false) => {
      try {
        if (pageToLoad === 1) {
          if (!isRefresh) setLoading(true);
        } else {
          setLoadingMore(true);
        }

        const roleParam = selectedRole === 'ALL' ? undefined : selectedRole;
        const res = await playerService.getPlayers({
          search: searchQuery.trim() || undefined,
          playerType: roleParam,
          pageNumber: pageToLoad,
          pageSize: 40,
        });

        if (res.success && res.data) {
          const pagedData = res.data as any;
          const items: Player[] = Array.isArray(pagedData) ? pagedData : pagedData.items || [];
          const total = pagedData.totalRecords ?? items.length;
          setTotalRecords(total);

          if (pageToLoad === 1) {
            setPlayers(items);
          } else {
            setPlayers((prev) => {
              const existingIds = new Set(prev.map((p) => p.id));
              const newItems = items.filter((p) => !existingIds.has(p.id));
              return [...prev, ...newItems];
            });
          }

          setPage(pageToLoad);
          setHasMore(items.length === 40 && pageToLoad * 40 < total);
        } else {
          if (pageToLoad === 1) {
            setPlayers([]);
            setTotalRecords(0);
          }
          setHasMore(false);
        }
      } catch (err) {
        console.warn('Error loading players:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [searchQuery, selectedRole]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPlayers(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [loadPlayers]);

  const onRefresh = () => {
    setRefreshing(true);
    loadPlayers(1, true);
  };

  const handleLoadMore = () => {
    if (!loading && !loadingMore && hasMore) {
      loadPlayers(page + 1);
    }
  };

  const roleFilters: { label: string; value: number | 'ALL' }[] = [
    { label: 'ALL', value: 'ALL' },
    { label: 'BAT', value: PlayerType.Batsman },
    { label: 'BOWL', value: PlayerType.Bowler },
    { label: 'ALL-R', value: PlayerType.AllRounder },
    { label: 'WK', value: PlayerType.WicketKeeper },
  ];

  return (
    <ScreenContainer scrollable={false} hasTabBar={false} padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Players Hub"
        subtitle={totalRecords > 0 ? `${totalRecords} Players Found` : 'Catalog, Statistics & Profiles'}
        rightIcon="plus"
        onRightPress={() => navigation.navigate('PlayerRegistration')}
      />

      <View style={[styles.searchSection, { backgroundColor: colors.surface, borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
        <AppInput
          placeholder="Search players by name or nationality..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          leftIcon="search"
          clearable
          containerStyle={styles.searchInput}
        />

        <View style={styles.filterRow}>
          {roleFilters.map((r) => (
            <TouchableOpacity
              key={r.label}
              onPress={() => setSelectedRole(r.value)}
              style={[
                styles.filterChip,
                { backgroundColor: selectedRole === r.value ? colors.goldMuted : colors.backgroundSecondary, borderColor: selectedRole === r.value ? colors.gold : colors.border },
              ]}
            >
              <AppText
                variant="caption"
                weight="800"
                color={selectedRole === r.value ? colors.gold : colors.textSecondary}
              >
                {r.label}
              </AppText>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <AppLoader message="Loading players catalog..." />
      ) : (
        <FlatList
          style={styles.flexOne}
          data={players}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContent, { paddingBottom: 85 }]}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.gold} />
                <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 6 }}>
                  Loading more players...
                </AppText>
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            const roleConfig = PLAYER_TYPE_CONFIG[item.playerType] || PLAYER_TYPE_CONFIG[1];

            return (
              <AppCard
                variant="elevated"
                padding={spacing.md}
                style={[styles.playerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() =>
                  navigation.navigate('PlayerDetail', {
                    playerId: item.id,
                    playerName: item.displayName || `${item.firstName} ${item.lastName}`,
                  })
                }
              >
                <View style={styles.playerRow}>
                  <View style={[styles.avatarBox, { backgroundColor: colors.backgroundSecondary }]}>
                    {item.profileImage ? (
                      <Image source={{ uri: item.profileImage }} style={styles.avatarImg} />
                    ) : (
                      <AppIcon name="user" size={24} color={colors.textSecondary} />
                    )}
                  </View>

                  <View style={styles.infoCol}>
                    <View style={styles.nameBadgeRow}>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                        {item.displayName || `${item.firstName} ${item.lastName}`}
                      </AppText>
                      <Badge label={roleConfig.label} color={roleConfig.color} size="sm" />
                    </View>

                    <AppText variant="caption" color={colors.textSecondary}>
                      {item.country || 'International'} {item.isOverseas ? '• Overseas' : '• Domestic'}
                    </AppText>
                  </View>

                  <View style={styles.statsCol}>
                    <AppText variant="caption" color={colors.textSecondary} weight="700">
                      RUNS / WKTS
                    </AppText>
                    <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                      {item.careerStats?.runs ?? 0} / {item.careerStats?.wickets ?? 0}
                    </AppText>
                  </View>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="user"
              title="No Players Found"
              description="No cricket players match your search filter."
            />
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  searchSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  searchInput: {
    marginBottom: spacing.xs,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  flexOne: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    flexGrow: 1,
  },
  footerLoader: {
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerCard: {
    marginBottom: spacing.sm,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  infoCol: {
    flex: 1,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 2,
  },
  statsCol: {
    alignItems: 'flex-end',
  },
});
