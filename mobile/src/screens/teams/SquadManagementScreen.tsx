import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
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
  AppModal,
  AppInput,
  AppButton,
} from '../../components';
import { teamService } from '../../services/api/teamService';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { useDialog } from '../../store/DialogContext';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { TeamSquadMember, PlayerType } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { PLAYER_TYPE_CONFIG } from '../../constants/cricketConstants';

export const SquadManagementScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { user, isTeamManager, hasAdminPrivileges } = useAuth();
  const { confirm, showSuccess, showError } = useDialog();
  const teamId = route.params?.teamId || 1;
  const teamName = route.params?.teamName || 'Squad Roster';

  const canManage = hasAdminPrivileges || (isTeamManager && (Number(user?.teamId) === Number(teamId) || (Boolean(user?.teamName) && (user!.teamName || '').toLowerCase() === teamName.toLowerCase())));

  const [squad, setSquad] = useState<TeamSquadMember[]>([]);
  const [selectedType, setSelectedType] = useState<number | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);

  // Direct Add Player (Without Auction) modal states - exact web parity with TeamsGallery
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [availablePlayers, setAvailablePlayers] = useState<any[]>([]);
  const [searchPlayerQuery, setSearchPlayerQuery] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<any | null>(null);
  const [contractPrice, setContractPrice] = useState('20000000');
  const [deductFromPurse, setDeductFromPurse] = useState(true);
  const [loadingAvailable, setLoadingAvailable] = useState(false);
  const [submittingAdd, setSubmittingAdd] = useState(false);

  useEffect(() => {
    loadSquad();
  }, [teamId]);

  const loadSquad = async () => {
    try {
      const res = await teamService.getTeamSquad(teamId);
      if (res.success && res.data) {
        setSquad(res.data);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddPlayerModal = async () => {
    setIsAddModalOpen(true);
    setSelectedPlayer(null);
    setSearchPlayerQuery('');
    setLoadingAvailable(true);
    try {
      const res = await teamService.getAvailablePlayers(teamId);
      if (res.success && res.data) {
        setAvailablePlayers(Array.isArray(res.data) ? res.data : []);
      }
    } catch {
      setAvailablePlayers([]);
    } finally {
      setLoadingAvailable(false);
    }
  };

  const handleDirectAddSubmit = async () => {
    if (!selectedPlayer) {
      showError('Please select a player to sign.');
      return;
    }
    const price = parseFloat(contractPrice.replace(/,/g, '')) || 0;
    setSubmittingAdd(true);
    try {
      const res = await teamService.directAddSquadPlayer(teamId, {
        playerId: selectedPlayer.id,
        boughtPrice: price,
        deductFromPurse,
        reason: 'Direct tournament franchise signing without auction floor',
      });
      if (res.success) {
        showSuccess(`Signed ${selectedPlayer.displayName || selectedPlayer.firstName} to ${teamName}!`, 'Player Signed');
        setIsAddModalOpen(false);
        loadSquad();
      } else {
        showError(res.message || 'Failed to directly sign player.');
      }
    } catch (err: any) {
      showError(err?.message || 'Network error signing player.');
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleRemoveMember = (squadMemberId: number, memberName: string) => {
    confirm({
      title: 'Release Squad Member',
      message: `Are you sure you want to release ${memberName} from the squad?`,
      confirmText: 'Release Player',
      cancelText: 'Cancel',
      type: 'destructive',
      icon: 'trash-2',
      onConfirm: async () => {
        try {
          const res = await teamService.removeSquadMember(squadMemberId);
          if (res.success) {
            showSuccess(`${memberName} has been released from the squad.`, 'Player Released');
            loadSquad();
          } else {
            showError(res.message || 'Failed to release player.');
          }
        } catch {
          showError('Network error releasing player.');
        }
      },
    });
  };

  const handleMakeCaptain = async (playerId: number, playerName: string) => {
    try {
      const res = await teamService.assignCaptaincy(teamId, { captainPlayerId: playerId });
      if (res.success) {
        showSuccess(`${playerName} is now appointed Captain!`, 'Captain Assigned');
        loadSquad();
      } else {
        showError(res.message || 'Failed to appoint captain');
      }
    } catch {
      showError('Network error updating captain');
    }
  };

  const filteredSquad = squad.filter((m) => {
    if (selectedType === 'ALL') return true;
    return m.playerType === selectedType;
  });

  const filterOptions: { label: string; value: number | 'ALL' }[] = [
    { label: 'ALL', value: 'ALL' },
    { label: 'BAT', value: PlayerType.Batsman },
    { label: 'BOWL', value: PlayerType.Bowler },
    { label: 'ALL-R', value: PlayerType.AllRounder },
    { label: 'WK', value: PlayerType.WicketKeeper },
  ];

  return (
    <ScreenContainer scrollable={false} padding={0}>
      <AppHeader
        title={teamName}
        subtitle={`Squad Roster (${squad.length} Players)`}
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          canManage ? (
            <TouchableOpacity
              onPress={handleOpenAddPlayerModal}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: colors.accent,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
                gap: 4,
              }}
            >
              <AppIcon name="user-plus" size={14} color="#FFFFFF" />
              <AppText variant="caption" weight="800" color="#FFFFFF">
                + Sign Player
              </AppText>
            </TouchableOpacity>
          ) : undefined
        }
      />

      {/* Role Filters */}
      <View style={styles.filterRow}>
        {filterOptions.map((opt) => (
          <TouchableOpacity
            key={opt.label}
            onPress={() => setSelectedType(opt.value)}
            style={[styles.filterChip, selectedType === opt.value && styles.filterChipActive]}
          >
            <AppText
              variant="caption"
              weight="700"
              color={selectedType === opt.value ? colors.accent : colors.textSecondary}
            >
              {opt.label}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <AppLoader message="Loading squad players..." />
      ) : (
        <FlatList
          data={filteredSquad}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContent, { paddingBottom: 60 }]}
          renderItem={({ item }) => {
            const roleConfig = PLAYER_TYPE_CONFIG[item.playerType] || PLAYER_TYPE_CONFIG[1];
            return (
              <AppCard
                variant="outlined"
                padding={spacing.md}
                style={styles.card}
                onPress={() =>
                  navigation.navigate('PlayerDetail', {
                    playerId: item.playerId,
                    playerName: item.playerName,
                  })
                }
              >
                <View style={styles.memberRow}>
                  <View style={styles.leftInfo}>
                    <View style={styles.nameRow}>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                        {item.playerName}
                      </AppText>
                      {item.jerseyNumber && (
                        <AppText variant="caption" weight="700" color={colors.textMuted}>
                          #{item.jerseyNumber}
                        </AppText>
                      )}
                    </View>

                    <View style={styles.tagRow}>
                      <Badge label={roleConfig.label} color={roleConfig.color} size="sm" />
                      {item.isOverseas && (
                        <Badge label="OVERSEAS" color={colors.accent} size="sm" />
                      )}
                      {item.isCaptain && (
                        <Badge label="C" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
                      )}
                    </View>
                  </View>

                  <View style={styles.rightInfo}>
                    <AppText variant="caption" color={colors.textSecondary}>
                      BOUGHT PRICE
                    </AppText>
                    <AppText variant="h4" color={colors.successDark} weight="800">
                      {formatCurrency(item.boughtPrice)}
                    </AppText>
                  </View>
                </View>

                {canManage && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border, gap: 8 }}>
                    {!item.isCaptain && (
                      <TouchableOpacity
                        style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.goldMuted, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: colors.gold }}
                        onPress={() => handleMakeCaptain(item.playerId, item.playerName)}
                      >
                        <AppIcon name="award" size={12} color={colors.goldDark} style={{ marginRight: 4 }} />
                        <AppText variant="caption" weight="800" color={colors.goldDark} style={{ fontSize: 10 }}>
                          Make Captain
                        </AppText>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.dangerLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: colors.danger }}
                      onPress={() => handleRemoveMember(item.id, item.playerName)}
                    >
                      <AppIcon name="trash-2" size={12} color={colors.dangerDark} style={{ marginRight: 4 }} />
                      <AppText variant="caption" weight="800" color={colors.dangerDark} style={{ fontSize: 10 }}>
                        Release
                      </AppText>
                    </TouchableOpacity>
                  </View>
                )}
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="users"
              title="No Players in Category"
              description="No squad members match the selected filter."
            />
          }
        />
      )}

      {/* Direct Add Player Modal (Exact Web Parity) */}
      <AppModal
        visible={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Direct Sign Player (Without Auction)"
        type="center"
        scrollable={true}
      >
        <View style={{ padding: spacing.sm }}>
          <AppText variant="caption" color={colors.textSecondary} style={{ marginBottom: spacing.sm }}>
            Sign available unassigned players directly into your franchise squad without going through the auction floor.
          </AppText>

          <AppInput
            placeholder="Search available players..."
            value={searchPlayerQuery}
            onChangeText={setSearchPlayerQuery}
            leftIcon="search"
            clearable
            containerStyle={{ marginBottom: spacing.sm }}
          />

          {/* Available Players List */}
          <View style={{ maxHeight: 220, marginBottom: spacing.md }}>
            {loadingAvailable ? (
              <AppLoader message="Checking eligible players..." />
            ) : (
              <FlatList
                data={availablePlayers.filter((p: any) =>
                  !searchPlayerQuery.trim() ||
                  (p.displayName || `${p.firstName} ${p.lastName}`).toLowerCase().includes(searchPlayerQuery.toLowerCase())
                )}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => {
                  const isSelected = selectedPlayer?.id === item.id;
                  return (
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedPlayer(item);
                        setContractPrice((item.basePrice || 20000000).toString());
                      }}
                      style={{
                        padding: spacing.sm,
                        borderRadius: borderRadius.md,
                        borderWidth: 1.5,
                        borderColor: isSelected ? colors.accent : colors.border,
                        backgroundColor: isSelected ? colors.accentMuted : colors.surface,
                        marginBottom: spacing.xs,
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                          {item.displayName || `${item.firstName} ${item.lastName}`}
                        </AppText>
                        <AppText variant="caption" color={colors.textSecondary}>
                          {item.country || 'India'}
                        </AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <AppText variant="caption" weight="800" color={colors.accent}>
                          {formatCurrency(item.basePrice || 20000000)}
                        </AppText>
                        <AppText variant="caption" color={isSelected ? colors.accent : colors.textSecondary} style={{ fontSize: 9 }}>
                          {isSelected ? '✓ SELECTED' : 'Select'}
                        </AppText>
                      </View>
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <EmptyState
                    icon="user-x"
                    title="No Available Players"
                    description="No unsigned players found matching search."
                  />
                }
              />
            )}
          </View>

          {/* Form fields when player is selected */}
          {selectedPlayer && (
            <View style={{ backgroundColor: colors.backgroundSecondary, padding: spacing.md, borderRadius: borderRadius.md, marginBottom: spacing.md }}>
              <AppText variant="caption" weight="800" color={colors.textPrimary} style={{ marginBottom: spacing.xs }}>
                Signing: {selectedPlayer.displayName || selectedPlayer.firstName}
              </AppText>

              <AppInput
                label="Contract Price (₹)"
                value={contractPrice}
                onChangeText={setContractPrice}
                keyboardType="numeric"
                containerStyle={{ marginBottom: spacing.xs }}
              />

              <TouchableOpacity
                onPress={() => setDeductFromPurse(!deductFromPurse)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}
              >
                <AppIcon name={deductFromPurse ? 'check-circle' : 'circle'} size={18} color={colors.accent} />
                <AppText variant="caption" color={colors.textPrimary} weight="700">
                  Deduct contract amount from team available purse
                </AppText>
              </TouchableOpacity>
            </View>
          )}

          <AppButton
            title={submittingAdd ? 'Signing Player...' : 'Confirm Direct Signing'}
            variant="primary"
            size="md"
            disabled={!selectedPlayer || submittingAdd}
            loading={submittingAdd}
            onPress={handleDirectAddSubmit}
            leftIcon="check-circle"
          />
        </View>
      </AppModal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: spacing.xs,
  },
  filterChip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
  },
  filterChipActive: {
    backgroundColor: colors.accentMuted,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  card: {
    marginBottom: spacing.xs,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 4,
  },
  tagRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  rightInfo: {
    alignItems: 'flex-end',
  },
});
