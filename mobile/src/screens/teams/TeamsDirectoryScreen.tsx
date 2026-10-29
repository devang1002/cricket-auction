import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  AppText,
  AppHeader,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppIcon,
} from '../../components';
import { teamService } from '../../services/api/teamService';
import { seasonService } from '../../services/api/seasonService';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Team, Season } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';

const PALETTE = {
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  cardElevated: '#FFFFFF',
  cardMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  blue: '#2563EB',
  blueDark: '#1D4ED8',
  blueMuted: '#EFF6FF',
  blueBorder: '#BFDBFE',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  success: '#10B981',
  successMuted: '#ECFDF5',
  successBorder: '#A7F3D0',
  danger: '#EF4444',
  dangerMuted: '#FEF2F2',
  dangerBorder: '#FECACA',
};

export const TeamsDirectoryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const { user, isTeamManager, hasAdminPrivileges } = useAuth();

  const [teams, setTeams] = useState<Team[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadInitialData = useCallback(async () => {
    try {
      const [teamsRes, seasonsRes] = await Promise.all([
        teamService.getTeams(),
        seasonService.getSeasons().catch(() => ({ data: [] } as any)),
      ]);

      if (teamsRes.success && teamsRes.data) {
        const items = Array.isArray(teamsRes.data) ? teamsRes.data : (teamsRes.data as any)?.items || [];
        setTeams(items);
      }

      if (seasonsRes.success && seasonsRes.data) {
        const seasonItems = Array.isArray(seasonsRes.data) ? seasonsRes.data : (seasonsRes.data as any)?.items || [];
        setSeasons(seasonItems);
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
      loadInitialData();
    }, [loadInitialData])
  );

  const checkIsMyTeam = (item: Team) => {
    if (!isTeamManager) return false;
    if (user?.teamId && Number(user.teamId) === Number(item.id)) return true;
    const userTeam = (user?.teamName || '').trim().toLowerCase();
    const itemTeam = (item.teamName || '').trim().toLowerCase();
    if (userTeam && itemTeam && userTeam === itemTeam) return true;
    const userEmail = (user?.email || '').trim().toLowerCase();
    const itemEmail = (item.ownerEmail || '').trim().toLowerCase();
    if (userEmail && itemEmail && userEmail === itemEmail) return true;
    const userFull = (user?.fullName || '').trim().toLowerCase();
    const userName = (user?.username || '').trim().toLowerCase();
    const itemOwner = (item.ownerName || '').trim().toLowerCase();
    if (userFull && itemOwner && userFull === itemOwner) return true;
    if (userName && itemOwner && userName === itemOwner) return true;
    return false;
  };

  const safeTeams = Array.isArray(teams) ? teams : [];

  const filteredTeams = useMemo(() => {
    return safeTeams
      .filter((t) => {
        // Season filter
        if (selectedSeasonId !== 'all') {
          if (t.seasonId && Number(t.seasonId) !== Number(selectedSeasonId)) {
            return false;
          }
        }

        // Search filter
        const query = searchQuery.trim().toLowerCase();
        if (!query) return true;
        return (
          t.teamName.toLowerCase().includes(query) ||
          t.shortCode.toLowerCase().includes(query) ||
          (t.homeCity && t.homeCity.toLowerCase().includes(query)) ||
          (t.ownerName && t.ownerName.toLowerCase().includes(query))
        );
      })
      .sort((a, b) => {
        const aIsMine = checkIsMyTeam(a) ? 1 : 0;
        const bIsMine = checkIsMyTeam(b) ? 1 : 0;
        return bIsMine - aIsMine;
      });
  }, [safeTeams, selectedSeasonId, searchQuery, user, isTeamManager]);

  // Summary Metrics Bar
  const metrics = useMemo(() => {
    const totalTeams = filteredTeams.length;
    const totalPurse = filteredTeams.reduce((acc, t) => acc + (t.currentPurse || 0), 0);
    const totalPlayers = filteredTeams.reduce((acc, t) => acc + (t.playersBoughtCount || 0), 0);
    return { totalTeams, totalPurse, totalPlayers };
  }, [filteredTeams]);

  return (
    <ScreenContainer scrollable={false} hasTabBar={true} padding={0} backgroundColor={PALETTE.bg}>
      {/* Top Header */}
      <AppHeader
        title="Franchises"
        subtitle="Teams, Squad Rosters & Purse Budgets"
        rightElement={
          isTeamManager ? (
            <View style={styles.rolePill}>
              <AppIcon name="shield" size={12} color={PALETTE.blue} />
              <AppText variant="caption" weight="800" color={PALETTE.blue} style={{ fontSize: 10 }}>
                MANAGER
              </AppText>
            </View>
          ) : hasAdminPrivileges ? (
            <TouchableOpacity
              style={[styles.rolePill, { backgroundColor: '#10B981', borderColor: '#059669', paddingHorizontal: 10, paddingVertical: 5 }]}
              onPress={() => navigation.navigate('TournamentsFranchiseRegistration', { initialTab: 'form' })}
              activeOpacity={0.8}
            >
              <AppIcon name="plus" size={12} color="#FFFFFF" />
              <AppText variant="caption" weight="800" color="#FFFFFF" style={{ fontSize: 11, marginLeft: 2 }}>
                Add Franchise
              </AppText>
            </TouchableOpacity>
          ) : undefined
        }
      />

      {/* Search Input Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchInputWrapper}>
          <AppIcon name="search" size={16} color={PALETTE.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInputText}
            placeholder="Search team, shortcode, city or owner..."
            placeholderTextColor={PALETTE.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearBtn}>
              <AppIcon name="x" size={14} color={PALETTE.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Tournament / League Quick Filter Pills */}
        {seasons.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            <TouchableOpacity
              onPress={() => setSelectedSeasonId('all')}
              style={[
                styles.filterChip,
                selectedSeasonId === 'all' && styles.filterChipActive,
              ]}
              activeOpacity={0.7}
            >
              <AppText
                variant="caption"
                weight="800"
                color={selectedSeasonId === 'all' ? PALETTE.blue : PALETTE.textSecondary}
              >
                All Leagues ({safeTeams.length})
              </AppText>
            </TouchableOpacity>

            {seasons.map((s) => {
              const count = safeTeams.filter((t) => Number(t.seasonId) === Number(s.id)).length;
              const isSelected = selectedSeasonId === s.id;
              return (
                <TouchableOpacity
                  key={s.id}
                  onPress={() => setSelectedSeasonId(s.id)}
                  style={[
                    styles.filterChip,
                    isSelected && styles.filterChipActive,
                  ]}
                  activeOpacity={0.7}
                >
                  <AppText
                    variant="caption"
                    weight="800"
                    color={isSelected ? PALETTE.blue : PALETTE.textSecondary}
                  >
                    🏆 {s.name} ({count})
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* Quick Metrics Ribbon */}
      <View style={styles.metricsRibbon}>
        <View style={styles.metricItem}>
          <AppText variant="caption" color={PALETTE.textMuted} weight="700" style={styles.metricLabel}>
            TOTAL TEAMS
          </AppText>
          <AppText variant="subtitle2" weight="900" color={PALETTE.textPrimary}>
            {metrics.totalTeams}
          </AppText>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <AppText variant="caption" color={PALETTE.textMuted} weight="700" style={styles.metricLabel}>
            COMBINED PURSE
          </AppText>
          <AppText variant="subtitle2" weight="900" color={PALETTE.blue}>
            {formatCurrency(metrics.totalPurse, { compact: true })}
          </AppText>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <AppText variant="caption" color={PALETTE.textMuted} weight="700" style={styles.metricLabel}>
            PLAYERS SIGNED
          </AppText>
          <AppText variant="subtitle2" weight="900" color={PALETTE.textPrimary}>
            {metrics.totalPlayers}
          </AppText>
        </View>
      </View>

      {loading ? (
        <AppLoader message="Loading team directory..." />
      ) : (
        <FlatList
          data={filteredTeams}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadInitialData();
          }}
          renderItem={({ item }) => {
            const initialPurse = item.initialPurse || item.currentPurse || 0;
            const currentPurse = item.currentPurse || 0;
            const spentAmount = item.spentAmount || (initialPurse > currentPurse ? initialPurse - currentPurse : 0);
            const spentPercent = initialPurse > 0
              ? Math.min(100, Math.max(0, (spentAmount / initialPurse) * 100))
              : 0;

            const isMyTeam = checkIsMyTeam(item);
            const teamPrimaryColor = item.primaryColor || PALETTE.blue;

            return (
              <TouchableOpacity
                activeOpacity={0.9}
                style={[
                  styles.card,
                  isMyTeam && styles.myTeamCard,
                ]}
                onPress={() =>
                  navigation.navigate('TeamDetail', {
                    teamId: item.id,
                    teamName: item.teamName,
                  })
                }
              >
                {/* Team Brand Accent Top Strip */}
                <View style={[styles.cardAccentStrip, { backgroundColor: teamPrimaryColor }]} />

                <View style={styles.cardInner}>
                  {/* Card Header Row: Logo, Team Details, Franchise Tag */}
                  <View style={styles.headerRow}>
                    {/* Team Logo / Badge */}
                    <View style={[styles.avatarBox, { borderColor: PALETTE.border }]}>
                      {item.logo ? (
                        <Image source={{ uri: item.logo }} style={styles.avatarImg} />
                      ) : (
                        <View style={[styles.avatarPlaceholder, { backgroundColor: teamPrimaryColor }]}>
                          <AppText variant="body2" weight="900" color="#FFFFFF">
                            {item.shortCode || (item.teamName || 'TM').slice(0, 3).toUpperCase()}
                          </AppText>
                        </View>
                      )}
                    </View>

                    {/* Team Title & City */}
                    <View style={styles.titleCol}>
                      <View style={styles.titleTopRow}>
                        <AppText variant="body1" weight="900" color={PALETTE.textPrimary} numberOfLines={1} style={styles.teamTitle}>
                          {item.teamName}
                        </AppText>
                      </View>
                      <View style={styles.subtitleRow}>
                        <View style={[styles.shortCodePill, { backgroundColor: PALETTE.blueMuted }]}>
                          <AppText variant="caption" weight="800" color={PALETTE.blue} style={{ fontSize: 9 }}>
                            {item.shortCode || 'TEAM'}
                          </AppText>
                        </View>
                        <AppText variant="caption" color={PALETTE.textSecondary} style={{ fontSize: 11 }} numberOfLines={1}>
                          {item.homeCity ? `📍 ${item.homeCity}` : 'Official Franchise'}
                        </AppText>
                      </View>
                    </View>

                    {/* My Franchise Pill */}
                    {isMyTeam && (
                      <View style={styles.myTeamBadge}>
                        <AppIcon name="award" size={10} color={PALETTE.blue} />
                        <AppText variant="caption" weight="900" color={PALETTE.blue} style={styles.myTeamBadgeText}>
                          YOUR TEAM
                        </AppText>
                      </View>
                    )}
                  </View>

                  {/* Financial & Squad Stats Box */}
                  <View style={styles.statsBox}>
                    <View style={styles.statsRow}>
                      <View style={{ flex: 1 }}>
                        <AppText variant="caption" color={PALETTE.textMuted} weight="700" style={{ fontSize: 10 }}>
                          REMAINING PURSE
                        </AppText>
                        <AppText variant="subtitle1" weight="900" color={PALETTE.blue} style={{ fontSize: 15, marginTop: 1 }}>
                          {formatCurrency(currentPurse)}
                        </AppText>
                      </View>

                      <View style={{ alignItems: 'flex-end' }}>
                        <AppText variant="caption" color={PALETTE.textMuted} weight="700" style={{ fontSize: 10 }}>
                          SPENT AMOUNT
                        </AppText>
                        <AppText variant="caption" weight="800" color={PALETTE.textSecondary} style={{ fontSize: 12, marginTop: 2 }}>
                          {formatCurrency(spentAmount)}
                        </AppText>
                      </View>
                    </View>

                    {/* Purse Utilization Progress Track */}
                    <View style={styles.progressContainer}>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressBar,
                            {
                              width: `${spentPercent}%`,
                              backgroundColor: spentPercent > 80 ? PALETTE.danger : PALETTE.blue,
                            },
                          ]}
                        />
                      </View>
                      <AppText variant="caption" color={PALETTE.textMuted} style={styles.percentText}>
                        {Math.round(spentPercent)}% Spent
                      </AppText>
                    </View>

                    {/* Squad Capacity Row */}
                    <View style={styles.squadCapacityRow}>
                      <View style={styles.capacityItem}>
                        <AppIcon name="users" size={12} color={PALETTE.textSecondary} />
                        <AppText variant="caption" color={PALETTE.textSecondary} style={{ fontSize: 11 }}>
                          Squad: <AppText variant="caption" weight="800" color={PALETTE.textPrimary}>{item.playersBoughtCount || 0}/{item.maxSquadSize || 25}</AppText>
                        </AppText>
                      </View>

                      <View style={styles.capacityItem}>
                        <AppIcon name="shield" size={12} color={PALETTE.textSecondary} />
                        <AppText variant="caption" color={PALETTE.textSecondary} style={{ fontSize: 11 }}>
                          Overseas: <AppText variant="caption" weight="800" color={PALETTE.textPrimary}>{item.foreignPlayersCount || 0}/{item.maxForeignPlayers || 8}</AppText>
                        </AppText>
                      </View>
                    </View>
                  </View>

                  {/* Action Buttons Row */}
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.inspectBtn}
                      activeOpacity={0.8}
                      onPress={() =>
                        navigation.navigate('TeamDetail', {
                          teamId: item.id,
                          teamName: item.teamName,
                        })
                      }
                    >
                      <AppText variant="caption" weight="800" color={PALETTE.textPrimary} style={{ fontSize: 12 }}>
                        Inspect Profile & Purse
                      </AppText>
                      <AppIcon name="chevron-right" size={14} color={PALETTE.textSecondary} />
                    </TouchableOpacity>

                    {isMyTeam && (
                      <TouchableOpacity
                        style={styles.manageBtn}
                        activeOpacity={0.8}
                        onPress={() =>
                          navigation.navigate('SquadManagement', {
                            teamId: item.id,
                            teamName: item.teamName,
                          })
                        }
                      >
                        <AppIcon name="users" size={13} color="#FFFFFF" />
                        <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 12 }}>
                          Manage Squad & Signs
                        </AppText>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            safeTeams.length === 0 && hasAdminPrivileges ? (
              <EmptyState
                icon="shield"
                title="No Franchises Created"
                description="Get started by registering franchises for your tournament season."
                actionTitle="+ Add Franchise"
                onActionPress={() => navigation.navigate('TournamentsFranchiseRegistration', { initialTab: 'form' })}
              />
            ) : (
              <EmptyState
                icon="shield"
                title="No Franchises Found"
                description="No cricket teams found matching your search or league filter."
              />
            )
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PALETTE.blueMuted,
    borderWidth: 1,
    borderColor: PALETTE.blueBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  searchSection: {
    backgroundColor: PALETTE.cardBg,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
    paddingTop: 10,
    paddingBottom: 8,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PALETTE.cardMuted,
    marginHorizontal: 16,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInputText: {
    flex: 1,
    fontSize: 13,
    color: PALETTE.textPrimary,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  filterScroll: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: PALETTE.cardMuted,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  filterChipActive: {
    backgroundColor: PALETTE.blueMuted,
    borderColor: PALETTE.blueBorder,
  },
  metricsRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PALETTE.cardBg,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 9,
    marginBottom: 2,
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: PALETTE.border,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    marginBottom: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  myTeamCard: {
    borderColor: PALETTE.blue,
    borderWidth: 1.5,
    shadowColor: PALETTE.blue,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  cardAccentStrip: {
    height: 4,
    width: '100%',
  },
  cardInner: {
    padding: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PALETTE.cardMuted,
    marginRight: 12,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
  },
  titleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamTitle: {
    fontSize: 15,
    lineHeight: 20,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  shortCodePill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  myTeamBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PALETTE.blueMuted,
    borderWidth: 1,
    borderColor: PALETTE.blueBorder,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  myTeamBadgeText: {
    fontSize: 9,
  },
  statsBox: {
    backgroundColor: PALETTE.cardMuted,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  progressTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: PALETTE.border,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
  },
  percentText: {
    fontSize: 10,
  },
  squadCapacityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: PALETTE.border,
  },
  capacityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  inspectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PALETTE.cardMuted,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 4,
  },
  manageBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PALETTE.blue,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 5,
  },
});
