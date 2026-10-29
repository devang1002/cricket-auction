import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  AppButton,
  AppIcon,
  Badge,
  StatCard,
  ScreenContainer,
  AppLoader,
} from '../../components';
import { teamService } from '../../services/api/teamService';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { Team, TeamSquadMember } from '../../types';
import { formatCurrency, formatFullCurrency } from '../../utils/currencyFormatter';
import { PLAYER_TYPE_CONFIG } from '../../constants/cricketConstants';

export const TeamProfileScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { user, isTeamManager, hasAdminPrivileges } = useAuth();
  const teamId = route.params?.teamId || 1;
  const teamNameParam = route.params?.teamName || 'Team Profile';

  const [team, setTeam] = useState<Team | null>(null);
  const [squad, setSquad] = useState<TeamSquadMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTeamData();
  }, [teamId]);

  const loadTeamData = async () => {
    try {
      const [teamRes, squadRes] = await Promise.all([
        teamService.getTeamById(teamId),
        teamService.getTeamSquad(teamId),
      ]);

      if (teamRes.success && teamRes.data) {
        setTeam(teamRes.data);
      }
      if (squadRes.success && squadRes.data) {
        setSquad(squadRes.data);
      }
    } catch (err) {
      console.warn('Error loading team profile:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !team) {
    return (
      <ScreenContainer scrollable={false} padding={0}>
        <AppHeader title={teamNameParam} showBack onBack={() => navigation.goBack()} />
        <AppLoader message="Loading team profile..." />
      </ScreenContainer>
    );
  }

  const teamColor = team?.primaryColor || colors.accent;
  const initialPurse = team?.initialPurse || 100000000;
  const currentPurse = team?.currentPurse || 0;
  const spentAmount = initialPurse - currentPurse;

  return (
    <ScreenContainer scrollable padding={0}>
      <AppHeader
        title={team?.teamName || teamNameParam}
        subtitle={`${team?.shortCode || 'TEAM'} • ${team?.homeCity || 'Franchise'}`}
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        {/* Team Hero Header */}
        <AppCard variant="elevated" padding={spacing.lg} style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={[styles.bigLogo, { backgroundColor: teamColor }]}>
              {team?.logo ? (
                <Image source={{ uri: team.logo }} style={styles.bigLogoImage} />
              ) : (
                <AppText variant="h1" color={colors.textInverse} weight="800">
                  {team?.shortCode || 'TM'}
                </AppText>
              )}
            </View>

            <View style={styles.heroDetails}>
              <AppText variant="h2" color={colors.textPrimary} weight="800">
                {team?.teamName}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Owner: {team?.ownerName || 'Franchise Group'}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Home Base: {team?.homeCity || 'City Arena'}
              </AppText>
            </View>
          </View>

          {/* Purse Ledger Summary */}
          <View style={styles.purseBox}>
            <View style={styles.purseItem}>
              <AppText variant="caption" color={colors.textSecondary}>
                INITIAL PURSE
              </AppText>
              <AppText variant="subtitle1" color={colors.textPrimary} weight="700">
                {formatCurrency(initialPurse)}
              </AppText>
            </View>

            <View style={styles.purseDivider} />

            <View style={styles.purseItem}>
              <AppText variant="caption" color={colors.textSecondary}>
                SPENT AMOUNT
              </AppText>
              <AppText variant="subtitle1" color={colors.danger} weight="700">
                {formatCurrency(spentAmount)}
              </AppText>
            </View>

            <View style={styles.purseDivider} />

            <View style={styles.purseItem}>
              <AppText variant="caption" color={colors.successDark} weight="700">
                REMAINING
              </AppText>
              <AppText variant="subtitle1" color={colors.successDark} weight="800">
                {formatCurrency(currentPurse)}
              </AppText>
            </View>
          </View>

          <View style={styles.actionsRow}>
            <AppButton
              title="Full Squad List"
              variant="primary"
              size="md"
              onPress={() =>
                navigation.navigate('SquadManagement', {
                  teamId,
                  teamName: team?.teamName || teamNameParam,
                })
              }
              leftIcon="users"
              style={styles.halfBtn}
            />
            <AppButton
              title="Purse History"
              variant="outline"
              size="md"
              onPress={() =>
                navigation.navigate('PurseTransactions', {
                  teamId,
                  teamName: team?.teamName || teamNameParam,
                })
              }
              leftIcon="dollar-sign"
              style={styles.halfBtn}
            />
          </View>

          {/* Franchise War-Room Live Action (Matching Web Franchise Portal) */}
          {(isTeamManager || hasAdminPrivileges) && (
            <View style={{ marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border }}>
              <AppButton
                title="Enter Live Auction War-Room"
                variant="primary"
                size="md"
                onPress={() => navigation.navigate('LiveAuctionArena', { auctionId: (team as any)?.auctionId || route.params?.auctionId })}
                leftIcon="gavel"
                style={{ backgroundColor: colors.goldDark }}
                textStyle={{ color: '#0F172A', fontWeight: '900' }}
              />
            </View>
          )}
        </AppCard>

        {/* Squad Composition Breakdown */}
        <View style={styles.sectionHeader}>
          <AppText variant="h3" color={colors.textPrimary} weight="700">
            Squad Breakdown ({squad.length} Players)
          </AppText>
        </View>

        <View style={styles.statsGrid}>
          <StatCard
            label="Total Squad"
            value={`${squad.length} / ${team?.maxSquadSize || 25}`}
            icon="users"
          />
          <StatCard
            label="Overseas"
            value={`${squad.filter((s) => s.isOverseas).length} / ${team?.maxForeignPlayers || 8}`}
            icon="shield"
            iconColor={colors.goldDark}
            iconBgColor={colors.goldLight}
          />
        </View>

        {/* Key Squad Members Preview */}
        <View style={styles.sectionHeader}>
          <AppText variant="h3" color={colors.textPrimary} weight="700">
            Top Acquired Players
          </AppText>
        </View>

        {squad.slice(0, 5).map((member) => {
          const roleConfig = PLAYER_TYPE_CONFIG[member.playerType] || PLAYER_TYPE_CONFIG[1];
          return (
            <AppCard
              key={member.id}
              variant="outlined"
              padding={spacing.md}
              style={styles.memberCard}
              onPress={() =>
                navigation.navigate('PlayerDetail', {
                  playerId: member.playerId,
                  playerName: member.playerName,
                })
              }
            >
              <View style={styles.memberRow}>
                <View style={styles.memberInfo}>
                  <View style={styles.memberNameRow}>
                    <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                      {member.playerName}
                    </AppText>
                    {member.isCaptain && (
                      <Badge label="CAPTAIN" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
                    )}
                  </View>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {member.country} • {roleConfig.label}
                  </AppText>
                </View>

                <View style={styles.memberPrice}>
                  <AppText variant="subtitle1" color={colors.successDark} weight="800">
                    {formatCurrency(member.boughtPrice)}
                  </AppText>
                  <Badge
                    label={member.isRetained ? 'RETAINED' : 'BOUGHT'}
                    color={member.isRetained ? colors.roleAllRounder : colors.accent}
                    size="sm"
                  />
                </View>
              </View>
            </AppCard>
          );
        })}
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
  },
  heroCard: {
    marginBottom: spacing.lg,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  bigLogo: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    overflow: 'hidden',
    ...shadows.md,
  },
  bigLogoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroDetails: {
    flex: 1,
  },
  purseBox: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  purseItem: {
    flex: 1,
    alignItems: 'center',
  },
  purseDivider: {
    width: 1,
    backgroundColor: colors.border,
    height: 30,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfBtn: {
    flex: 1,
  },
  sectionHeader: {
    marginVertical: spacing.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  memberCard: {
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
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 2,
  },
  memberPrice: {
    alignItems: 'flex-end',
    gap: 2,
  },
});
