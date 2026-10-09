import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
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
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Season, Team, TeamSquadMember } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { PLAYER_TYPE_CONFIG } from '../../constants/cricketConstants';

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
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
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

  const selectedTeam = teams.find((t) => t.id === selectedTeamId);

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
        Alert.alert('Player Retained', `${targetMember.playerName} has been marked as retained for the upcoming season.`);
        setRetainModalVisible(false);
        loadSquad();
      } else {
        Alert.alert('Notice', res.message || 'Player retention registered.');
        setRetainModalVisible(false);
        loadSquad();
      }
    } catch {
      Alert.alert('Error', 'Network error registering retention.');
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
                Alert.alert('Released', `${member.playerName} released to auction pool.`);
                loadSquad();
              } else {
                Alert.alert('Notice', res.message || 'Player released.');
                loadSquad();
              }
            } catch {
              Alert.alert('Error', 'Network error releasing player.');
            }
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Retentions & Releases"
        subtitle="Manage pre-auction franchise player retention contracts"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <Badge label="ADMIN" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
        }
      />

      {/* Selectors Bar */}
      <View style={styles.selectorsBar}>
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

        {teams.length > 0 && (
          <View style={styles.dropdownWrap}>
            <AppDropdown
              label="Franchise Team"
              options={teams.map((t) => ({ label: `${t.teamName} (${t.shortCode})`, value: t.id }))}
              selectedValue={selectedTeamId}
              onSelect={(v) => setSelectedTeamId(v as number)}
              required
            />
          </View>
        )}
      </View>

      {/* Team Purse Card */}
      {selectedTeam && (
        <View style={styles.purseContainer}>
          <AppCard variant="filled" padding={spacing.md} style={styles.purseCard}>
            <View style={styles.purseRow}>
              <View>
                <AppText variant="caption" color={colors.textSecondary}>
                  FRANCHISE PURSE REMAINING
                </AppText>
                <AppText variant="h3" color={colors.successDark} weight="800">
                  {formatCurrency(selectedTeam.currentPurse)}
                </AppText>
              </View>

              <Badge
                label={`${squad.filter((s) => s.isRetained).length} Retained`}
                color={colors.goldDark}
                bgColor={colors.goldLight}
                size="md"
              />
            </View>
          </AppCard>
        </View>
      )}

      {loading ? (
        <AppLoader message="Loading squad roster..." />
      ) : (
        <FlatList
          data={squad}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listPadding, { paddingBottom: 60 }]}
          renderItem={({ item }) => {
            const roleConfig = PLAYER_TYPE_CONFIG[item.playerType] || PLAYER_TYPE_CONFIG[1];

            return (
              <AppCard variant="outlined" padding={spacing.md} style={styles.card}>
                <View style={styles.memberRow}>
                  <View style={styles.memberInfo}>
                    <View style={styles.nameLine}>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                        {item.playerName}
                      </AppText>
                      <Badge label={roleConfig.label} color={roleConfig.color} size="sm" />
                      {item.isRetained && (
                        <Badge label="RETAINED" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
                      )}
                    </View>

                    <AppText variant="caption" color={colors.textSecondary}>
                      Contract Value: {formatCurrency(item.boughtPrice)}
                    </AppText>
                  </View>

                  <View style={styles.actionsCol}>
                    {!item.isRetained ? (
                      <AppButton
                        title="Retain"
                        variant="gold"
                        size="sm"
                        onPress={() => handleOpenRetain(item)}
                        leftIcon="shield"
                        fullWidth={false}
                      />
                    ) : (
                      <AppButton
                        title="Release"
                        variant="danger"
                        size="sm"
                        onPress={() => handleReleasePlayer(item)}
                        leftIcon="log-out"
                        fullWidth={false}
                      />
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
              description="No registered squad members found for this franchise."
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
          Retaining this player will deduct the retention contract fee directly from the team's initial purse budget before the auction draft commences.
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
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  dropdownWrap: {
    marginBottom: spacing.xs,
  },
  purseContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  purseCard: {
    borderRadius: borderRadius.md,
  },
  purseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listPadding: {
    padding: spacing.lg,
  },
  card: {
    marginBottom: spacing.xs,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  memberInfo: {
    flex: 1,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 2,
  },
  actionsCol: {
    marginLeft: spacing.sm,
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
