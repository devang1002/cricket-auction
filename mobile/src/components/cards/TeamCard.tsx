import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Users, Trophy, MapPin } from 'lucide-react-native';
import { Team } from '../../types';
import { colors, spacing, typography } from '../../theme';
import { StatusBadge } from '../common/StatusBadge';

interface TeamCardProps {
  team: Team;
  onPress: (team: Team) => void;
}

export const TeamCard: React.FC<TeamCardProps> = ({ team, onPress }) => {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(team)}
      activeOpacity={0.8}
    >
      <View style={styles.topRow}>
        {team.teamLogo ? (
          <Image source={{ uri: team.teamLogo }} style={styles.teamLogo} />
        ) : (
          <View style={styles.logoPlaceholder}>
            <Text style={styles.placeholderText}>
              {team.shortName || team.teamName.substring(0, 3).toUpperCase()}
            </Text>
          </View>
        )}

        <View style={styles.infoContainer}>
          <Text style={styles.teamName} numberOfLines={1}>
            {team.teamName}
          </Text>
          <View style={styles.badgeRow}>
            <StatusBadge
              label={team.teamType || 'Franchise'}
              color={colors.primary}
              bg={colors.primarySubtle}
              size="sm"
            />
            {team.shortName && (
              <StatusBadge
                label={team.shortName}
                color={colors.gold}
                bg={colors.goldSubtle}
                size="sm"
              />
            )}
          </View>
        </View>
      </View>

      {team.homeGround ? (
        <View style={styles.groundRow}>
          <MapPin size={13} color={colors.textMuted} />
          <Text style={styles.groundText} numberOfLines={1}>
            {team.homeGround}
          </Text>
        </View>
      ) : null}

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Users size={14} color={colors.textSecondary} />
          <Text style={styles.statText}>
            {team.playersCount || team.squad?.length || 0} Players
          </Text>
        </View>
        <View style={styles.statItem}>
          <Trophy size={14} color={colors.gold} />
          <Text style={styles.statText}>
            {team.winsCount || 0} Wins / {team.matchesCount || 0} Matches
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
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
  teamLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surfaceElevated,
    marginRight: spacing.md,
  },
  logoPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  placeholderText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '800',
  },
  infoContainer: {
    flex: 1,
  },
  teamName: {
    ...typography.h4,
    color: colors.text,
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  groundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: spacing.sm,
  },
  groundText: {
    ...typography.bodySmall,
    color: colors.textMuted,
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: spacing.borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
