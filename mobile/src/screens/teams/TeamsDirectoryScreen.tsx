import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, Image } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  AppInput,
  ScreenContainer,
  AppLoader,
  EmptyState,
} from '../../components';
import { teamService } from '../../services/api/teamService';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Team } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';

export const TeamsDirectoryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const [teams, setTeams] = useState<Team[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTeams = useCallback(async () => {
    try {
      const res = await teamService.getTeams();
      if (res.success && res.data) {
        const items = Array.isArray(res.data) ? res.data : (res.data as any)?.items || [];
        setTeams(items);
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
      loadTeams();
    }, [loadTeams])
  );

  const safeTeams = Array.isArray(teams) ? teams : [];
  const filteredTeams = safeTeams.filter(
    (t) =>
      t.teamName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.shortCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.homeCity && t.homeCity.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <ScreenContainer scrollable={false} hasTabBar={true} padding={0} backgroundColor={colors.background}>
      <AppHeader title="Franchises" subtitle="Teams, Squads & Purse Budgets" />

      <View style={[styles.searchBarContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
        <AppInput
          placeholder="Search franchises by name or city..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          leftIcon="search"
          clearable
          containerStyle={styles.searchInput}
        />
      </View>

      {loading ? (
        <AppLoader message="Loading team directory..." />
      ) : (
        <FlatList
          data={filteredTeams}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContent, { paddingBottom: 110 }]}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadTeams();
          }}
          renderItem={({ item }) => {
            const initialPurse = item.initialPurse || item.currentPurse || 0;
            const currentPurse = item.currentPurse || 0;
            const spentPercent = initialPurse > 0
              ? Math.min(100, Math.max(0, ((initialPurse - currentPurse) / initialPurse) * 100))
              : 0;

            return (
              <AppCard
                variant="elevated"
                padding={spacing.lg}
                style={[styles.teamCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() =>
                  navigation.navigate('TeamDetail', {
                    teamId: item.id,
                    teamName: item.teamName,
                  })
                }
              >
                <View style={styles.cardHeader}>
                  <View
                    style={[
                      styles.teamAvatar,
                      { backgroundColor: item.primaryColor || colors.accent },
                    ]}
                  >
                    {item.logo ? (
                      <Image source={{ uri: item.logo }} style={styles.avatarImage} />
                    ) : (
                      <AppText variant="h3" color="#FFFFFF" weight="800">
                        {item.shortCode}
                      </AppText>
                    )}
                  </View>

                  <View style={styles.teamDetails}>
                    <AppText variant="h3" color={colors.textPrimary} weight="800">
                      {item.teamName}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      {item.homeCity ? `City: ${item.homeCity}` : 'Franchise'}
                    </AppText>
                  </View>

                  <View style={styles.purseSummary}>
                    <AppText variant="caption" color={colors.textSecondary} weight="700">
                      AVAILABLE PURSE
                    </AppText>
                    <AppText variant="h3" color={colors.gold} weight="800">
                      {formatCurrency(currentPurse)}
                    </AppText>
                  </View>
                </View>

                {/* Purse Progress Bar */}
                <View style={[styles.progressTrack, { backgroundColor: colors.backgroundSecondary }]}>
                  <View
                    style={[
                      styles.progressBar,
                      {
                        width: `${spentPercent}%`,
                        backgroundColor: spentPercent > 80 ? colors.danger : colors.gold,
                      },
                    ]}
                  />
                </View>

                <View style={styles.cardFooter}>
                  <AppText variant="caption" color={colors.textSecondary}>
                    Squad: {item.playersBoughtCount || 0} / {item.maxSquadSize || 25}
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    Overseas: {item.foreignPlayersCount || 0} / {item.maxForeignPlayers || 8}
                  </AppText>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="shield"
              title="No Franchises Found"
              description="No cricket teams found matching your search."
            />
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  searchBarContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  searchInput: {
    marginBottom: 0,
  },
  listContent: {
    padding: spacing.lg,
  },
  teamCard: {
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  teamAvatar: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  teamDetails: {
    flex: 1,
  },
  purseSummary: {
    alignItems: 'flex-end',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  progressBar: {
    height: '100%',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
});
