import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Image,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Trophy, Calendar, Users, Activity } from '../../components/common/Icons';
import { AppStackParamList } from '../../navigation/types';
import { colors, spacing, typography } from '../../theme';
import { cricketApi } from '../../api/client';
import { Tournament } from '../../types';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppHeader } from '../../components/common/AppHeader';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingView } from '../../components/feedback/LoadingView';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatDate } from '../../utils/formatters';

type NavProp = NativeStackNavigationProp<AppStackParamList>;

export const TournamentsListScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const fetchTournaments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getTournaments({
        search: search.trim() || undefined,
        pageSize: 30,
      });

      if (res.data.success && res.data.data) {
        setTournaments(res.data.data.items || []);
      }
    } catch (err) {
      console.warn('Failed to fetch tournaments:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useEffect(() => {
    fetchTournaments();
  }, [fetchTournaments]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTournaments();
  };

  return (
    <ScreenContainer scrollable={false} hasTabBar={true} padding={0}>
      <AppHeader title="Tournaments & Leagues" subtitle="CricHeroes Championship & Match Engine" />

      {/* Unified CricHeroes Hub Selector */}
      <View style={styles.hubContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hubChipsScroll}
        >
          <TouchableOpacity style={[styles.hubChip, styles.hubChipActive]}>
            <Text style={[styles.hubChipText, styles.hubChipTextActive]}>🏆 Tournaments</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.hubChip}
            onPress={() => {
              const nav = navigation.getParent() || navigation;
              (nav as any).navigate('ScheduleMatch');
            }}
          >
            <Text style={styles.hubChipText}>⚡ Schedule Match</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.hubChip}
            onPress={() => {
              const nav = navigation.getParent() || navigation;
              (nav as any).navigate('LiveScorer');
            }}
          >
            <Text style={styles.hubChipText}>🏏 Live Scorer</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.hubChip}
            onPress={() => {
              const nav = navigation.getParent() || navigation;
              (nav as any).navigate('MatchHub');
            }}
          >
            <Text style={styles.hubChipText}>🔴 Match Center</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.hubChip}
            onPress={() => {
              const nav = navigation.getParent() || navigation;
              (nav as any).navigate('HeroRankings');
            }}
          >
            <Text style={styles.hubChipText}>⭐ Hero Rankings</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.hubChip}
            onPress={() => {
              const nav = navigation.getParent() || navigation;
              (nav as any).navigate('Records');
            }}
          >
            <Text style={styles.hubChipText}>📊 Records</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.hubChip}
            onPress={() => {
              const nav = navigation.getParent() || navigation;
              (nav as any).navigate('NewsList');
            }}
          >
            <Text style={styles.hubChipText}>📰 News</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.hubChip, styles.auctionChip]}
            onPress={() => {
              const nav = navigation.getParent() || navigation;
              (nav as any).navigate('AuctionsTab');
            }}
          >
            <Text style={[styles.hubChipText, styles.auctionChipText]}>🔨 Auction Arena</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <View style={styles.filtersHeader}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search leagues, tournaments..."
        />
      </View>

      {loading && !refreshing ? (
        <LoadingView message="Loading tournament championships..." />
      ) : (
        <FlatList
          data={tournaments}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title="No Tournaments Found"
              description="No active or upcoming tournaments found in the database."
              icon={<Trophy size={48} color={colors.textMuted} />}
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() =>
                navigation.navigate('TournamentDetail', { id: item.id, tournament: item })
              }
              activeOpacity={0.8}
            >
              <View style={styles.topRow}>
                {item.logo ? (
                  <Image source={{ uri: item.logo }} style={styles.logo} />
                ) : (
                  <View style={styles.logoPlaceholder}>
                    <Trophy size={24} color={colors.gold} />
                  </View>
                )}

                <View style={styles.infoCol}>
                  <Text style={styles.title}>{item.tournamentName}</Text>
                  <View style={styles.badgeRow}>
                    <StatusBadge
                      label={item.tournamentType || 'League'}
                      color={colors.primary}
                      bg={colors.primarySubtle}
                      size="sm"
                    />
                    <StatusBadge
                      label={item.format || 'T20'}
                      color={colors.gold}
                      bg={colors.goldSubtle}
                      size="sm"
                    />
                    {item.season && (
                      <StatusBadge
                        label={`Season ${item.season}`}
                        color={colors.infoCyan}
                        bg="rgba(6, 182, 212, 0.12)"
                        size="sm"
                      />
                    )}
                  </View>
                </View>
              </View>

              {item.description ? (
                <Text style={styles.description} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}

              <View style={styles.footerRow}>
                <View style={styles.footerItem}>
                  <Users size={13} color={colors.textMuted} />
                  <Text style={styles.footerText}>
                    {item.teamsCount || item.teams?.length || 0} Teams
                  </Text>
                </View>

                <View style={styles.footerItem}>
                  <Activity size={13} color={colors.textMuted} />
                  <Text style={styles.footerText}>
                    {item.matchesCount || item.matches?.length || 0} Matches
                  </Text>
                </View>

                {item.startDate && (
                  <View style={styles.footerItem}>
                    <Calendar size={13} color={colors.textMuted} />
                    <Text style={styles.footerText}>{formatDate(item.startDate)}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  hubContainer: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  hubChipsScroll: {
    paddingHorizontal: spacing.screenPadding,
    gap: 8,
  },
  hubChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubChipActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  hubChipText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  hubChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  auctionChip: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
  },
  auctionChipText: {
    color: colors.gold,
    fontWeight: '800',
  },
  filtersHeader: {
    paddingHorizontal: spacing.screenPadding,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  listContent: {
    padding: spacing.screenPadding,
    paddingBottom: spacing.xxxl,
  },
  card: {
    backgroundColor: colors.surfaceCard,
    borderRadius: spacing.borderRadius.lg,
    padding: spacing.cardPadding,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  logo: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.surfaceElevated,
    marginRight: spacing.md,
  },
  logoPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  infoCol: {
    flex: 1,
  },
  title: {
    ...typography.h4,
    color: colors.text,
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginVertical: spacing.xs,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: 4,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
