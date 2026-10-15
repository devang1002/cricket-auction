import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Trophy, Calendar, Users, Activity } from '../../components/common/Icons';
import { AppStackParamList } from '../../navigation/types';
import { colors, spacing, typography } from '../../theme';
import { cricketApi } from '../../api/client';
import { Tournament, PointsTableItem, Team, Match } from '../../types';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppHeader } from '../../components/common/AppHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MatchCard } from '../../components/cards/MatchCard';
import { TeamCard } from '../../components/cards/TeamCard';
import { LoadingView } from '../../components/feedback/LoadingView';
import { ErrorView } from '../../components/feedback/ErrorView';
import { formatDate } from '../../utils/formatters';

type Props = NativeStackScreenProps<AppStackParamList, 'TournamentDetail'>;

export const TournamentDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const id = route.params?.id || route.params?.tournamentId || 1;
  const initialTournament = route.params?.tournament;

  const [tournament, setTournament] = useState<Tournament | null>(initialTournament || null);
  const [pointsTable, setPointsTable] = useState<PointsTableItem[]>([]);
  const [activeTab, setActiveTab] = useState<'standings' | 'matches' | 'teams'>('standings');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTournamentData = useCallback(async () => {
    try {
      setError(null);
      const [tourneyRes, pointsRes] = await Promise.allSettled([
        cricketApi.getTournamentById(id),
        cricketApi.getPointsTable(id),
      ]);

      if (tourneyRes.status === 'fulfilled' && tourneyRes.value.data.success) {
        setTournament(tourneyRes.value.data.data || null);
      }

      if (pointsRes.status === 'fulfilled' && pointsRes.value.data.success) {
        setPointsTable(pointsRes.value.data.data || []);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch tournament data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTournamentData();
  }, [fetchTournamentData]);

  if (loading && !refreshing && !tournament) {
    return (
      <ScreenContainer>
        <AppHeader title="Tournament Center" showBack onBack={() => navigation.goBack()} />
        <LoadingView message="Loading points table & championship standings..." />
      </ScreenContainer>
    );
  }

  if (error && !tournament) {
    return (
      <ScreenContainer>
        <AppHeader title="Tournament Center" showBack onBack={() => navigation.goBack()} />
        <ErrorView message={error} onRetry={fetchTournamentData} />
      </ScreenContainer>
    );
  }

  const teams: Team[] = tournament?.teams || [];
  const matches: Match[] = tournament?.matches || [];

  return (
    <ScreenContainer scrollable={false} padding={0}>
      <AppHeader
        title={tournament?.tournamentName || 'Tournament Center'}
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchTournamentData();
            }}
            tintColor={colors.primary}
          />
        }
      >
        {/* Tournament Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.topRow}>
            {tournament?.logo ? (
              <Image source={{ uri: tournament.logo }} style={styles.logo} />
            ) : (
              <View style={styles.logoPlaceholder}>
                <Trophy size={28} color={colors.gold} />
              </View>
            )}

            <View style={styles.infoCol}>
              <Text style={styles.tournamentTitle}>{tournament?.tournamentName}</Text>
              <View style={styles.badgeRow}>
                <StatusBadge
                  label={tournament?.tournamentType || 'League'}
                  color={colors.primary}
                  bg={colors.primarySubtle}
                  size="sm"
                />
                <StatusBadge
                  label={tournament?.format || 'T20'}
                  color={colors.gold}
                  bg={colors.goldSubtle}
                  size="sm"
                />
                {tournament?.season && (
                  <StatusBadge
                    label={`Season ${tournament.season}`}
                    color={colors.infoCyan}
                    bg="rgba(6, 182, 212, 0.12)"
                    size="sm"
                  />
                )}
              </View>
            </View>
          </View>

          {tournament?.description ? (
            <Text style={styles.description}>{tournament.description}</Text>
          ) : null}

          {tournament?.startDate && (
            <View style={styles.dateRow}>
              <Calendar size={14} color={colors.textMuted} />
              <Text style={styles.dateText}>
                {formatDate(tournament.startDate)} {tournament.endDate ? `to ${formatDate(tournament.endDate)}` : ''}
              </Text>
            </View>
          )}
        </View>

        {/* Navigation Tabs: Standings / Fixtures / Teams */}
        <View style={styles.navTabs}>
          <TouchableOpacity
            style={[styles.navTab, activeTab === 'standings' && styles.activeNavTab]}
            onPress={() => setActiveTab('standings')}
          >
            <Text style={[styles.navTabText, activeTab === 'standings' && styles.activeNavTabText]}>
              Points Table
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navTab, activeTab === 'matches' && styles.activeNavTab]}
            onPress={() => setActiveTab('matches')}
          >
            <Text style={[styles.navTabText, activeTab === 'matches' && styles.activeNavTabText]}>
              Fixtures ({matches.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navTab, activeTab === 'teams' && styles.activeNavTab]}
            onPress={() => setActiveTab('teams')}
          >
            <Text style={[styles.navTabText, activeTab === 'teams' && styles.activeNavTabText]}>
              Teams ({teams.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* TAB 1: POINTS TABLE / STANDINGS */}
        {activeTab === 'standings' && (
          <View style={styles.tabContent}>
            {pointsTable.length > 0 ? (
              <View style={styles.tableCard}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.thCell, styles.thPos]}>#</Text>
                  <Text style={[styles.thCell, styles.thTeam]}>TEAM</Text>
                  <Text style={styles.thCell}>P</Text>
                  <Text style={styles.thCell}>W</Text>
                  <Text style={styles.thCell}>L</Text>
                  <Text style={[styles.thCell, styles.thNRR]}>NRR</Text>
                  <Text style={[styles.thCell, styles.thPts]}>PTS</Text>
                </View>

                {pointsTable.map((row, idx) => (
                  <View
                    key={row.teamId || idx}
                    style={[styles.tableRow, idx < 4 && styles.playoffRow]}
                  >
                    <Text style={[styles.tdCell, styles.thPos, idx < 4 && styles.playoffPos]}>
                      {row.position || idx + 1}
                    </Text>

                    <View style={styles.teamNameCol}>
                      {row.teamLogo ? (
                        <Image source={{ uri: row.teamLogo }} style={styles.tableTeamLogo} />
                      ) : null}
                      <Text style={styles.tableNameText} numberOfLines={1}>
                        {row.shortName || row.teamName}
                      </Text>
                    </View>

                    <Text style={styles.tdCell}>{row.played}</Text>
                    <Text style={[styles.tdCell, { color: colors.primary }]}>{row.won}</Text>
                    <Text style={[styles.tdCell, { color: colors.liveRed }]}>{row.lost}</Text>
                    <Text style={[styles.tdCell, styles.thNRR]}>
                      {row.netRunRate ? (row.netRunRate > 0 ? `+${row.netRunRate.toFixed(3)}` : row.netRunRate.toFixed(3)) : '0.000'}
                    </Text>
                    <Text style={[styles.tdCell, styles.thPts, styles.ptsText]}>
                      {row.points}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>Points table will update as tournament fixtures conclude.</Text>
              </View>
            )}
          </View>
        )}

        {/* TAB 2: FIXTURES */}
        {activeTab === 'matches' && (
          <View style={styles.tabContent}>
            {matches.length > 0 ? (
              matches.map((m) => (
                <MatchCard
                  key={m.id}
                  match={m}
                  onPress={(match) => navigation.navigate('MatchDetail', { matchId: match.id, title: match.tournamentName || match.matchType })}
                />
              ))
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No tournament match fixtures scheduled yet.</Text>
              </View>
            )}
          </View>
        )}

        {/* TAB 3: TEAMS */}
        {activeTab === 'teams' && (
          <View style={styles.tabContent}>
            {teams.length > 0 ? (
              teams.map((t) => (
                <TeamCard
                  key={t.id}
                  team={t}
                  onPress={(team) => navigation.navigate('TeamDetail', { id: team.id, team })}
                />
              ))
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No participating teams registered yet.</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.screenPadding,
    paddingBottom: spacing.xxxl,
  },
  heroCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: spacing.borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surfaceElevated,
    marginRight: spacing.md,
  },
  logoPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  infoCol: {
    flex: 1,
  },
  tournamentTitle: {
    ...typography.h3,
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
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  dateText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  navTabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceElevated,
    borderRadius: spacing.borderRadius.md,
    padding: 3,
    marginBottom: spacing.md,
  },
  navTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: spacing.borderRadius.sm,
  },
  activeNavTab: {
    backgroundColor: colors.primary,
  },
  navTabText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '700',
  },
  activeNavTabText: {
    color: colors.white,
  },
  tabContent: {
    marginBottom: spacing.xl,
  },
  tableCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: spacing.borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: 6,
    marginBottom: 6,
  },
  thCell: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '800',
    textAlign: 'center',
    width: 24,
  },
  thPos: {
    width: 24,
  },
  thTeam: {
    flex: 1,
    textAlign: 'left',
  },
  thNRR: {
    width: 52,
  },
  thPts: {
    width: 32,
    textAlign: 'right',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  playoffRow: {
    backgroundColor: 'rgba(16, 185, 129, 0.04)',
  },
  playoffPos: {
    color: colors.primary,
    fontWeight: '900',
  },
  tdCell: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    width: 24,
  },
  teamNameCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tableTeamLogo: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginRight: 6,
  },
  tableNameText: {
    ...typography.bodySmall,
    color: colors.text,
    fontWeight: '700',
  },
  ptsText: {
    ...typography.body,
    fontWeight: '900',
    color: colors.gold,
  },
  emptyCard: {
    backgroundColor: colors.surfaceCard,
    padding: spacing.xl,
    borderRadius: spacing.borderRadius.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
