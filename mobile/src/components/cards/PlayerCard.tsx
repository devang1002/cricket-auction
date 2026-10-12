import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Star, Shield } from 'lucide-react-native';
import { Player } from '../../types';
import { colors, spacing, typography } from '../../theme';
import { getHeroTier, getRoleColor } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface PlayerCardProps {
  player: Player;
  onPress: (player: Player) => void;
  onToggleFavorite?: (player: Player) => void;
  showFavorite?: boolean;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  onPress,
  onToggleFavorite,
  showFavorite = true,
}) => {
  const roleInfo = getRoleColor(player.playingRole);
  const heroTier = getHeroTier(player.heroScore);

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(player)}
      activeOpacity={0.8}
    >
      <View style={styles.topRow}>
        {/* Profile Image / Avatar */}
        <View style={styles.avatarWrapper}>
          {player.profileImage ? (
            <Image source={{ uri: player.profileImage }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarInitial}>
                {(player.displayName || player.fullName || 'P').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          {player.jerseyNumber ? (
            <View style={styles.jerseyBadge}>
              <Text style={styles.jerseyText}>#{player.jerseyNumber}</Text>
            </View>
          ) : null}
        </View>

        {/* Player Name & Country */}
        <View style={styles.infoContainer}>
          <View style={styles.nameRow}>
            <Text style={styles.playerName} numberOfLines={1}>
              {player.displayName || player.fullName}
            </Text>
          </View>

          <View style={styles.metaRow}>
            {player.countryFlagImage ? (
              <Image
                source={{ uri: player.countryFlagImage }}
                style={styles.flagIcon}
              />
            ) : null}
            <Text style={styles.countryName} numberOfLines={1}>
              {player.countryName || player.nationality || 'Cricket Legend'}
            </Text>
          </View>

          <View style={styles.badgeRow}>
            <StatusBadge
              label={roleInfo.label}
              color={roleInfo.color}
              bg={roleInfo.bg}
              size="sm"
            />
            {player.isRetired && (
              <StatusBadge
                label="Retired"
                color={colors.textMuted}
                bg={colors.surfaceElevated}
                size="sm"
              />
            )}
          </View>
        </View>

        {/* Hero Score Badge */}
        <View style={styles.heroScoreContainer}>
          <View style={[styles.heroBadge, { backgroundColor: heroTier.bg, borderColor: heroTier.color }]}>
            <Shield size={12} color={heroTier.color} />
            <Text style={[styles.heroScoreText, { color: heroTier.color }]}>
              {player.heroScore?.toFixed(1) || '—'}
            </Text>
          </View>
          <Text style={[styles.tierText, { color: heroTier.color }]}>
            {heroTier.name}
          </Text>
        </View>
      </View>

      {/* Stats Footer Row */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{player.totalMatches || 0}</Text>
          <Text style={styles.statLabel}>Matches</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{player.totalRuns || 0}</Text>
          <Text style={styles.statLabel}>Runs</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{player.totalWickets || 0}</Text>
          <Text style={styles.statLabel}>Wickets</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{player.totalHundreds || 0}</Text>
          <Text style={styles.statLabel}>100s</Text>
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
    marginBottom: spacing.md,
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: spacing.md,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 2,
    borderColor: colors.borderLight,
  },
  avatarPlaceholder: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.borderLight,
  },
  avatarInitial: {
    ...typography.h3,
    color: colors.primary,
  },
  jerseyBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: colors.surfaceHighlight,
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: colors.border,
  },
  jerseyText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.gold,
  },
  infoContainer: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playerName: {
    ...typography.h4,
    color: colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 4,
  },
  flagIcon: {
    width: 14,
    height: 10,
    borderRadius: 2,
    marginRight: 5,
  },
  countryName: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  heroScoreContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: spacing.borderRadius.md,
    borderWidth: 1,
  },
  heroScoreText: {
    fontSize: 13,
    fontWeight: '800',
  },
  tierText: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
    textTransform: 'uppercase',
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.surfaceElevated,
    borderRadius: spacing.borderRadius.md,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    ...typography.label,
    color: colors.text,
    fontWeight: '700',
  },
  statLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 18,
    backgroundColor: colors.borderLight,
  },
});
