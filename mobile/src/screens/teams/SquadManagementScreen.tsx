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
} from '../../components';
import { teamService } from '../../services/api/teamService';
import { useTheme } from '../../store/ThemeContext';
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
  const teamId = route.params?.teamId || 1;
  const teamName = route.params?.teamName || 'Squad Roster';

  const [squad, setSquad] = useState<TeamSquadMember[]>([]);
  const [selectedType, setSelectedType] = useState<number | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);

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
