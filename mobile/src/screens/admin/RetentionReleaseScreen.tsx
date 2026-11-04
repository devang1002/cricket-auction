import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Image,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppButton,
  AppInput,
  AppDropdown,
  AppModal,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppIcon,
} from '../../components';
import { seasonService } from '../../services/api/seasonService';
import { teamService } from '../../services/api/teamService';
import { playerService } from '../../services/api/playerService';
import { useTheme } from '../../store/ThemeContext';
import { useDialog } from '../../store/DialogContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Season, Team, TeamSquadMember, PlayerType } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { PLAYER_TYPE_CONFIG } from '../../constants/cricketConstants';

type SquadFilter = 'ALL' | 'RETAINED' | 'ROSTER';

export const RetentionReleaseScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const initialSeasonId = route.params?.seasonId;

  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number>(initialSeasonId || 1);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number>(1);
  const [squad, setSquad] = useState<TeamSquadMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [squadFilter, setSquadFilter] = useState<SquadFilter>('ALL');

  // Retain Modal
  const [retainModalVisible, setRetainModalVisible] = useState(false);
  const [targetMember, setTargetMember] = useState<TeamSquadMember | null>(null);
  const [retentionCost, setRetentionCost] = useState('180000000');
  const [retaining, setRetaining] = useState(false);

  const loadSeasons = useCallback(async () => {
    try {
      const seasonRes = await seasonService.getSeasons();
      if (seasonRes.success && seasonRes.data) {
        const items = Array.isArray(seasonRes.data)
          ? seasonRes.data
          : (seasonRes.data as any)?.items || [];
        setSeasons(items);
        if (items.length > 0 && !selectedSeasonId) {
          setSelectedSeasonId(items[0].id);
        }
      }
    } catch {
      // Fallback
    }
  }, [selectedSeasonId]);

  const loadTeams = useCallback(async () => {
    if (!selectedSeasonId) return;
    try {
      const teamsRes = await teamService.getTeams({ seasonId: selectedSeasonId });
      if (teamsRes.success && teamsRes.data) {
        const items = Array.isArray(teamsRes.data)
          ? teamsRes.data
          : (teamsRes.data as any)?.items || [];
        setTeams(items);
        if (items.length > 0) {
          setSelectedTeamId(items[0].id);
        }
      }
    } catch {
      // Fallback
    }
  }, [selectedSeasonId]);

  const loadSquad = useCallback(async () => {
    if (!selectedTeamId) return;
    setLoading(true);
    try {
      const squadRes = await teamService.getTeamSquad(selectedTeamId);
      if (squadRes.success && squadRes.data) {
        setSquad(squadRes.data);
      } else {
        setSquad([]);
      }
    } catch {
      setSquad([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedTeamId]);

  useEffect(() => {
    loadSeasons();
  }, [loadSeasons]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  useEffect(() => {
    loadSquad();
  }, [loadSquad]);

  const selectedTeam = useMemo(
    () => teams.find((t) => t.id === selectedTeamId) || teams[0] || null,
    [teams, selectedTeamId]
  );

  const retainedCount = useMemo(() => squad.filter((s) => s.isRetained).length, [squad]);
  const totalRosterCount = squad.length;

  const filteredSquad = useMemo(() => {
    return squad.filter((m) => {
      const matchFilter =
        squadFilter === 'ALL' ||
        (squadFilter === 'RETAINED' && m.isRetained) ||
        (squadFilter === 'ROSTER' && !m.isRetained);
      const matchSearch =
        !searchQuery ||
        m.playerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.country?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchFilter && matchSearch;
    });
  }, [squad, squadFilter, searchQuery]);

  const handleOpenRetain = (member: TeamSquadMember) => {
    setTargetMember(member);
    setRetentionCost(member.boughtPrice ? member.boughtPrice.toString() : '180000000');
    setRetainModalVisible(true);
  };

  const handleConfirmRetain = async () => {
    if (!targetMember) return;
    setRetaining(true);

    try {
      const res = await playerService.retainPlayer({
        seasonId: selectedSeasonId,
        teamId: selectedTeamId,
        playerId: targetMember.playerId,
        retentionCost: parseFloat(retentionCost) || 0,
      });

      if (res.success) {
        showSuccess(`${targetMember.playerName} has been marked as retained for the upcoming season.`, 'Player Retained');
        setRetainModalVisible(false);
        loadSquad();
      } else {
        showInfo(res.message || 'Player retention registered.', 'Notice');
        setRetainModalVisible(false);
        loadSquad();
      }
    } catch {
      showError('Network error registering retention.', 'Error');
    } finally {
      setRetaining(false);
    }
  };

  const handleReleasePlayer = (member: TeamSquadMember) => {
    Alert.alert(
      'Release Player',
      `Release ${member.playerName} back into the auction pool? This frees up team purse balance.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Release to Pool',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await playerService.releasePlayer({
                seasonId: selectedSeasonId,
                teamId: selectedTeamId,
                playerId: member.playerId,
                reason: 'Released prior to auction',
              });

              if (res.success) {
                showSuccess(`${member.playerName} released to auction pool.`, 'Released');
                loadSquad();
              } else {
                showInfo(res.message || 'Player released.', 'Notice');
                loadSquad();
              }
            } catch {
              showError('Network error releasing player.', 'Error');
            }
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <AppHeader
        title="Retentions & Releases"
        subtitle="Manage pre-auction franchise player retention contracts"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <Badge label="ADMIN" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
        }
      />

      {/* Top Selectors Bar */}
      <View style={[styles.selectorsBar, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
        {seasons.length > 0 && (
          <View style={styles.dropdownWrap}>
            <AppDropdown
              label="Tournament Season"
              options={seasons.map((s) => ({ label: s.name, value: s.id }))}
              selectedValue={selectedSeasonId}
              onSelect={(v) => setSelectedSeasonId(v as number)}
              required
            />
          </View>
        )}

        {/* Horizontal Team Pill Selector */}
        {teams.length > 0 && (
          <View style={styles.teamCarouselWrap}>
            <AppText variant="caption" weight="800" color={colors.textSecondary} style={styles.teamSelectLabel}>
              SELECT FRANCHISE TEAM
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.teamPillsRow}>
              {teams.map((t) => {
                const isSelected = t.id === selectedTeamId;
                return (
                  <TouchableOpacity
                    key={t.id}
                    onPress={() => setSelectedTeamId(t.id)}
                    style={[
                      styles.teamPill,
                      {
                        backgroundColor: isSelected ? '#2563EB' : colors.backgroundSecondary,
                        borderColor: isSelected ? '#2563EB' : colors.borderLight,
                      },
                    ]}
                  >
                    <AppText
                      variant="caption"
                      weight={isSelected ? '800' : '600'}
                      color={isSelected ? colors.white : colors.textPrimary}
                    >
                      {t.shortCode || t.teamName}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Franchise Purse & Overview Hero Card */}
      {selectedTeam && (
        <View style={styles.purseContainer}>
          <AppCard variant="elevated" padding={spacing.md} style={styles.purseHeroCard}>
            <View style={styles.purseRow}>
              <View>
                <AppText variant="caption" weight="700" color={colors.textSecondary}>
                  {selectedTeam.teamName.toUpperCase()}
                </AppText>
                <AppText variant="h2" color={colors.successDark} weight="800">
                  {formatCurrency(selectedTeam.currentPurse)}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Available Purse for Bidding
                </AppText>
              </View>

              <View style={styles.statsPillGroup}>
                <View style={[styles.statBadgeItem, { backgroundColor: colors.goldLight, borderColor: colors.goldDark }]}>
                  <AppText variant="caption" weight="800" color={colors.goldDark}>
                    {retainedCount} Retained
                  </AppText>
                </View>

                <View style={[styles.statBadgeItem, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
                  <AppText variant="caption" weight="800" color={colors.textPrimary}>
                    {totalRosterCount} Squad Size
                  </AppText>
                </View>
              </View>
            </View>
          </AppCard>
        </View>
      )}

      {/* Filter and Search Bar */}
      <View style={[styles.filterBar, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
        <AppInput
          placeholder="Search squad player name or country..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          leftIcon="search"
          clearButtonMode="while-editing"
          containerStyle={styles.searchInput}
        />

        <View style={styles.squadFilterRow}>
          {(['ALL', 'RETAINED', 'ROSTER'] as SquadFilter[]).map((f) => {
            const isFilterActive = squadFilter === f;
            const label = f === 'ALL' ? `All (${squad.length})` : f === 'RETAINED' ? `Retained (${retainedCount})` : `Auction Pool (${squad.length - retainedCount})`;
            return (
              <TouchableOpacity
                key={f}
                onPress={() => setSquadFilter(f)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: isFilterActive ? '#2563EB' : colors.backgroundSecondary,
                    borderColor: isFilterActive ? '#2563EB' : colors.borderLight,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  weight={isFilterActive ? '800' : '600'}
                  color={isFilterActive ? colors.white : colors.textSecondary}
                >
                  {label}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Squad Members List */}
      {loading ? (
        <AppLoader message="Loading squad roster..." />
      ) : (
        <FlatList
          data={filteredSquad}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listPadding, { paddingBottom: 60 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadSquad();
              }}
            />
          }
          renderItem={({ item }) => {
            const roleConfig = PLAYER_TYPE_CONFIG[item.playerType as PlayerType] || PLAYER_TYPE_CONFIG[1];
            const avatarUri = item.playerImage;

            return (
              <AppCard variant="elevated" padding={spacing.md} style={styles.memberCard}>
                <View style={styles.memberRow}>
                  {/* Player Avatar */}
                  {avatarUri ? (
                    <Image source={{ uri: avatarUri }} style={styles.playerAvatar} />
                  ) : (
                    <View style={[styles.playerAvatarPlaceholder, { backgroundColor: roleConfig.color || '#2563EB' }]}>
                      <AppText variant="subtitle2" weight="800" color={colors.white}>
                        {item.playerName ? item.playerName.charAt(0).toUpperCase() : 'P'}
                      </AppText>
                    </View>
                  )}

                  {/* Player Information */}
                  <View style={styles.memberInfo}>
                    <View style={styles.nameLine}>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary} numberOfLines={1}>
                        {item.playerName}
                      </AppText>
                      {item.isOverseas && (
                        <Badge label="OS" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
                      )}
                    </View>

                    <View style={styles.metaRow}>
                      <Badge label={roleConfig.label} color={roleConfig.color} size="sm" />
                      <AppText variant="caption" color={colors.textSecondary}>
                        • {item.country || 'India'}
                      </AppText>
                    </View>

                    <AppText variant="caption" weight="700" color={colors.successDark} style={styles.priceText}>
                      Contract Value: {formatCurrency(item.boughtPrice)}
                    </AppText>
                  </View>

                  {/* Retain / Release Action */}
                  <View style={styles.actionsCol}>
                    {item.isRetained ? (
                      <View style={styles.retainedActionCluster}>
                        <Badge label="RETAINED" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
                        <TouchableOpacity
                          style={[styles.releaseBtn, { borderColor: colors.danger }]}
                          onPress={() => handleReleasePlayer(item)}
                        >
                          <AppIcon name="log-out" size={13} color={colors.danger} />
                          <AppText variant="caption" weight="800" color={colors.danger}>
                            Release
                          </AppText>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={[styles.retainBtn, { backgroundColor: '#2563EB' }]}
                        onPress={() => handleOpenRetain(item)}
                      >
                        <AppIcon name="shield" size={14} color={colors.white} />
                        <AppText variant="caption" weight="800" color={colors.white}>
                          Retain
                        </AppText>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="users"
              title="No Squad Members Found"
              description="No registered squad members found for this franchise in the current season."
            />
          }
        />
      )}

      {/* Retain Player Modal */}
      <AppModal
        visible={retainModalVisible}
        onClose={() => setRetainModalVisible(false)}
        title="Retain Player"
        subtitle={targetMember?.playerName}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => setRetainModalVisible(false)}
              style={styles.halfBtn}
            />
            <AppButton
              title="Confirm Retention"
              variant="primary"
              size="md"
              onPress={handleConfirmRetain}
              loading={retaining}
              style={styles.halfBtn}
            />
          </View>
        }
      >
        <AppText variant="body2" color={colors.textSecondary} style={styles.retainDesc}>
          Retaining this player locks their contract for the upcoming tournament and deducts the fee directly from the team's initial purse before the auction starts.
        </AppText>

        <AppInput
          label="Retention Deduction Cost (₹)"
          value={retentionCost}
          onChangeText={setRetentionCost}
          leftIcon="dollar-sign"
          keyboardType="numeric"
          required
        />
      </AppModal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  selectorsBar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  dropdownWrap: {
    marginBottom: spacing.xs,
  },
  teamCarouselWrap: {
    marginTop: 2,
  },
  teamSelectLabel: {
    marginBottom: 6,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  teamPillsRow: {
    gap: spacing.xs,
  },
  teamPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: borderRadius.round,
    borderWidth: 1,
  },
  purseContainer: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  purseHeroCard: {
    borderRadius: borderRadius.lg,
  },
  purseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsPillGroup: {
    alignItems: 'flex-end',
    gap: 6,
  },
  statBadgeItem: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  filterBar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
  },
  searchInput: {
    marginBottom: spacing.xs,
  },
  squadFilterRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingBottom: 4,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.round,
    borderWidth: 1,
  },
  listPadding: {
    padding: spacing.md,
  },
  memberCard: {
    marginBottom: spacing.xs,
    borderRadius: borderRadius.md,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  playerAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  playerAvatarPlaceholder: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInfo: {
    flex: 1,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  priceText: {
    marginTop: 4,
  },
  actionsCol: {
    marginLeft: spacing.xs,
  },
  retainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  retainedActionCluster: {
    alignItems: 'flex-end',
    gap: 6,
  },
  releaseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    backgroundColor: '#FEF2F2',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfBtn: {
    flex: 1,
  },
  retainDesc: {
    marginBottom: spacing.md,
    lineHeight: 20,
  },
});
