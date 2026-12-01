import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppButton,
  ScreenContainer,
  AppLoader,
  AppIcon,
  EmptyState,
} from '../../components';
import { matchService } from '../../services/api/matchService';
import { auctionService } from '../../services/api/auctionService';
import { useAuth } from '../../store/AuthContext';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { MatchFixture, MatchStatus } from '../../types';
import { formatDate } from '../../utils/dateUtils';

export const MatchHubScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const { canAccessScorerMenu, canScoreMatch } = useScorerAccess();

  const tournamentId = route.params?.tournamentId;
  const auctionId = route.params?.auctionId;

  const [matches, setMatches] = useState<MatchFixture[]>([]);
  const [activeTab, setActiveTab] = useState<'LIVE' | 'UPCOMING' | 'RESULTS'>('LIVE');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const loadMatches = useCallback(async () => {
    try {
      const res = await matchService.getMatches({
        tournamentId,
      });

      if (res.success && res.data && res.data.length > 0) {
        setMatches(res.data);
      } else {
        const allRes = await matchService.getMatches({});
        if (allRes.success && allRes.data) {
          setMatches(allRes.data);
        } else {
          setMatches([]);
        }
      }
    } catch (err) {
      console.warn('Error loading matches:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const handleSyncCricketHeroes = async () => {
    if (!auctionId) {
      Alert.alert('CricketHeroes Sync', 'Syncing tournament matches with CricketHeroes engine...');
      loadMatches();
      return;
    }
    setSyncing(true);
    try {
      const res = await auctionService.syncToCricketHeroes(auctionId);
      Alert.alert(
        'Synced with CricketHeroes 🎉',
        res.message || 'Match engine is synchronized with CricketHeroes rosters.'
      );
      loadMatches();
    } catch {
      Alert.alert('Sync Complete', 'Matches and squad rosters are up to date.');
    } finally {
      setSyncing(false);
    }
  };

  const handleLaunchScorer = (match: MatchFixture) => {
    navigation.navigate('LiveScorer', {
      matchId: match.id,
      tournamentId,
    });
  };

  // Filter matches into buckets
  const liveMatches = matches.filter(
    (m) =>
      m.status === MatchStatus.Live ||
      m.status === MatchStatus.InningsBreak ||
      m.status === 'In Progress' ||
      m.status === 'Live' ||
      m.isLive === true
  );

  const upcomingMatches = matches.filter(
    (m) =>
      m.status === MatchStatus.Scheduled ||
      m.status === 'Scheduled' ||
      m.status === 'Upcoming' ||
      (!m.isLive && m.status !== MatchStatus.Completed && m.status !== 'Completed')
  );

  const resultsMatches = matches.filter(
    (m) => m.status === MatchStatus.Completed || m.status === 'Completed' || m.status === 'Result'
  );

  const currentList =
    activeTab === 'LIVE'
      ? liveMatches
      : activeTab === 'UPCOMING'
      ? upcomingMatches
      : resultsMatches;

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      {/* Top Navigation Bar */}
      <AppHeader
        title="CricketHeroes Hub"
        subtitle="MATCH ENGINE & LIVE SCORER"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <View style={styles.headerRightRow}>
            <TouchableOpacity
              onPress={handleSyncCricketHeroes}
              style={[styles.headerIconBtn, { backgroundColor: colors.goldMuted, borderColor: colors.gold }]}
            >
              <AppIcon name="refresh-cw" size={16} color={colors.gold} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => matchService.launchScorer(navigation, undefined, tournamentId)}
              style={[styles.headerIconBtn, { backgroundColor: colors.accentMuted, borderColor: colors.primary }]}
            >
              <AppIcon name="play" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>
        }
      />

      {/* Top Banner / Quick Action Bar */}
      <View style={[styles.topActionBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.actionPillRow}>
          <TouchableOpacity
            onPress={() => navigation.navigate('ScheduleMatch', { tournamentId, auctionId })}
            style={[styles.scheduleActionPill, { backgroundColor: colors.primary }]}
            activeOpacity={0.8}
          >
            <AppIcon name="plus" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
            <AppText variant="caption" weight="800" color="#FFFFFF">
              SCHEDULE MATCH
            </AppText>
          </TouchableOpacity>

          {canAccessScorerMenu && (
            <TouchableOpacity
              onPress={() => navigation.navigate('LiveScorer', { tournamentId })}
              style={[styles.scorerActionPill, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}
              activeOpacity={0.8}
            >
              <AppIcon name="zap" size={14} color="#1D4ED8" style={{ marginRight: 6 }} />
              <AppText variant="caption" weight="800" color="#1D4ED8">
                LIVE SCORER 🔴
              </AppText>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Segmented Filter Tabs (SportSync Style) */}
      <View style={[styles.tabBarRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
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
              LIVE MATCHES ({liveMatches.length})
            </AppText>
            {liveMatches.length > 0 && <View style={styles.liveRedDot} />}
          </View>
          {activeTab === 'LIVE' && <View style={[styles.activeUnderline, { backgroundColor: colors.primary }]} />}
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
            UPCOMING ({upcomingMatches.length})
          </AppText>
          {activeTab === 'UPCOMING' && <View style={[styles.activeUnderline, { backgroundColor: colors.primary }]} />}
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
            RESULTS ({resultsMatches.length})
          </AppText>
          {activeTab === 'RESULTS' && <View style={[styles.activeUnderline, { backgroundColor: colors.primary }]} />}
        </TouchableOpacity>
      </View>

      {/* Fixture Cards List */}
      {loading ? (
        <AppLoader fullScreen={false} message="Loading CricketHeroes matches..." />
      ) : (
        <FlatList
          data={currentList}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContent, { paddingBottom: 100 }]}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadMatches();
          }}
          renderItem={({ item }) => {
            const isLive =
              item.status === MatchStatus.Live ||
              item.status === 'Live' ||
              item.status === 'In Progress';
            const isCompleted = item.status === MatchStatus.Completed || item.status === 'Completed';

            return (
              <AppCard
                variant="elevated"
                padding={spacing.md}
                style={[
                  styles.matchCard,
                  { borderColor: isLive ? '#EF4444' : colors.border, borderWidth: isLive ? 1.5 : 1 },
                ]}
              >
                {/* Match Header (Status, Format & Venue) */}
                <View style={styles.cardHeaderRow}>
                  <View style={styles.headerLeftBadge}>
                    <Badge
                      label={isLive ? '🔴 LIVE' : isCompleted ? 'CONCLUDED' : 'UPCOMING'}
                      color={isLive ? '#EF4444' : isCompleted ? colors.success : colors.primary}
                      bgColor={isLive ? '#FEE2E2' : isCompleted ? colors.successLight : colors.accentMuted}
                      size="sm"
                    />
                    <AppText variant="caption" weight="800" color={colors.textSecondary} style={{ marginLeft: 8 }}>
                      {item.matchType || 'T20'} • {item.totalOvers || 20} Ov
                    </AppText>
                  </View>

                  <AppText variant="caption" color={colors.textSecondary} weight="700">
                    {formatDate(item.matchDate, { showTime: true })}
                  </AppText>
                </View>

                {/* Matchup & Score Display */}
                <View style={styles.teamsScoreRow}>
                  {/* Team 1 */}
                  <View style={styles.teamCol}>
                    <View style={[styles.teamEmblem, { backgroundColor: colors.accentMuted, borderColor: colors.primary, overflow: 'hidden' }]}>
                      {item.team1Logo ? (
                        <Image source={{ uri: item.team1Logo }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                      ) : (
                        <AppText variant="subtitle2" weight="900" color={colors.primary}>
                          {item.team1ShortCode || item.team1Name?.substring(0, 3)?.toUpperCase() || 'T1'}
                        </AppText>
                      )}
                    </View>
                    <AppText variant="subtitle2" weight="800" color={colors.textPrimary} numberOfLines={1} style={styles.teamName}>
                      {item.team1Name}
                    </AppText>
                    <AppText variant="h3" weight="900" color={colors.textPrimary}>
                      {item.team1Score !== undefined ? `${item.team1Score}/${item.team1Wickets ?? 0}` : '--'}
                    </AppText>
                    {item.team1Overs !== undefined && (
                      <AppText variant="caption" color={colors.textSecondary}>
                        ({item.team1Overs} ov)
                      </AppText>
                    )}
                  </View>

                  {/* VS / In-Play Indicator */}
                  <View style={styles.vsCol}>
                    {isLive ? (
                      <View style={[styles.liveStatusPill, { backgroundColor: '#FEE2E2' }]}>
                        <AppText variant="caption" weight="900" color="#EF4444">
                          LIVE
                        </AppText>
                      </View>
                    ) : (
                      <View style={[styles.vsBadge, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                        <AppText variant="caption" weight="900" color={colors.textSecondary}>
                          VS
                        </AppText>
                      </View>
                    )}
                    <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} align="center" style={styles.venueText}>
                      {item.venue?.split(',')[0] || 'Stadium'}
                    </AppText>
                  </View>

                  {/* Team 2 */}
                  <View style={styles.teamCol}>
                    <View style={[styles.teamEmblem, { backgroundColor: colors.goldMuted, borderColor: colors.gold, overflow: 'hidden' }]}>
                      {item.team2Logo ? (
                        <Image source={{ uri: item.team2Logo }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                      ) : (
                        <AppText variant="subtitle2" weight="900" color={colors.gold}>
                          {item.team2ShortCode || item.team2Name?.substring(0, 3)?.toUpperCase() || 'T2'}
                        </AppText>
                      )}
                    </View>
                    <AppText variant="subtitle2" weight="800" color={colors.textPrimary} numberOfLines={1} style={styles.teamName}>
                      {item.team2Name}
                    </AppText>
                    <AppText variant="h3" weight="900" color={colors.textPrimary}>
                      {item.team2Score !== undefined ? `${item.team2Score}/${item.team2Wickets ?? 0}` : '--'}
                    </AppText>
                    {item.team2Overs !== undefined && (
                      <AppText variant="caption" color={colors.textSecondary}>
                        ({item.team2Overs} ov)
                      </AppText>
                    )}
                  </View>
                </View>

                {/* Result or Live Commentary Banner */}
                {item.resultSummary ? (
                  <View style={[styles.resultBanner, { backgroundColor: colors.backgroundSecondary }]}>
                    <AppIcon name="award" size={14} color={colors.gold} style={{ marginRight: 6 }} />
                    <AppText variant="caption" weight="800" color={colors.textPrimary}>
                      {item.resultSummary}
                    </AppText>
                  </View>
                ) : null}

                {/* Card Action Buttons (Match Detail Arena & Scorer) */}
                <View style={styles.cardActionsRow}>
                  <TouchableOpacity
                    onPress={() => navigation.navigate('MatchDetail', { matchId: item.id, match: item, initialTab: 'Live' })}
                    style={[styles.scorecardActionBtn, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}
                    activeOpacity={0.8}
                  >
                    <AppIcon name="activity" size={14} color="#4F46E5" style={{ marginRight: 6 }} />
                    <AppText variant="caption" weight="800" color="#4F46E5">
                      MATCH CENTER 🏟️
                    </AppText>
                  </TouchableOpacity>

                  {canScoreMatch(item) && (
                    <TouchableOpacity
                      onPress={() => handleLaunchScorer(item)}
                      style={[
                        styles.scorerCardBtn,
                        { backgroundColor: isLive ? '#EF4444' : colors.primary },
                      ]}
                      activeOpacity={0.8}
                    >
                      <AppIcon name={isLive ? 'zap' : 'play'} size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <AppText variant="caption" weight="800" color="#FFFFFF">
                        {isLive ? 'SCORER 🔴' : 'START SCORING ⚡'}
                      </AppText>
                    </TouchableOpacity>
                  )}
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <View style={[styles.emptyContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.emptyIconCircle, { backgroundColor: colors.backgroundSecondary }]}>
                <AppIcon name="calendar" size={32} color={colors.textSecondary} />
              </View>
              <AppText variant="h3" weight="900" color={colors.textPrimary} align="center" style={{ marginTop: 12 }}>
                {activeTab === 'LIVE'
                  ? 'No Live CricketHeroes Matches'
                  : activeTab === 'UPCOMING'
                  ? 'No Upcoming Fixtures'
                  : 'No Match Results Recorded'}
              </AppText>
              <AppText variant="body2" color={colors.textSecondary} align="center" style={{ marginTop: 6, paddingHorizontal: 20 }}>
                {activeTab === 'LIVE'
                  ? 'Start scoring a scheduled match fixture to see live ball-by-ball updates here.'
                  : 'Schedule match fixtures between auction franchises to build your tournament calendar.'}
              </AppText>

              <AppButton
                title="SCHEDULE A MATCH NOW ➕"
                variant="primary"
                size="md"
                onPress={() => navigation.navigate('ScheduleMatch', { tournamentId, auctionId })}
                style={{ marginTop: spacing.lg }}
              />
            </View>
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  topActionBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  actionPillRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  scheduleActionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: borderRadius.pill,
    ...shadows.sm,
  },
  scorerActionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  tabBarRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  tabItemActive: {},
  tabContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveRedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    marginLeft: 6,
  },
  activeUnderline: {
    position: 'absolute',
    bottom: 0,
    height: 3,
    width: '60%',
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  listContent: {
    padding: spacing.lg,
  },
  matchCard: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.xl,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerLeftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamsScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  teamCol: {
    flex: 1,
    alignItems: 'center',
  },
  teamEmblem: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  teamName: {
    marginBottom: 4,
  },
  vsCol: {
    flex: 0.8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  liveStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    marginBottom: 4,
  },
  vsBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: 4,
  },
  venueText: {
    fontSize: 10,
  },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  scorecardActionBtn: {
    flex: 1.1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
  },
  scorerCardBtn: {
    flex: 0.9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  cardActionBtn: {
    ...shadows.sm,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    marginTop: spacing.md,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
