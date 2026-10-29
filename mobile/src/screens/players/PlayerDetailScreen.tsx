import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Image, ScrollView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  StatCard,
  ScreenContainer,
  AppLoader,
  AppIcon,
} from '../../components';
import { playerService } from '../../services/api/playerService';
import { useTheme } from '../../store/ThemeContext';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { Player, BattingStyle, BowlingStyle, PlayerType } from '../../types';
import {
  PLAYER_TYPE_CONFIG,
  BATTING_STYLE_LABELS,
  BOWLING_STYLE_LABELS,
} from '../../constants/cricketConstants';

export const PlayerDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const playerId = route.params?.playerId || 1;
  const playerNameParam = route.params?.playerName || 'Player Profile';

  const [player, setPlayer] = useState<Player | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlayer();
  }, [playerId]);

  const loadPlayer = async () => {
    try {
      const res = await playerService.getPlayerById(playerId);
      if (res.success && res.data) {
        setPlayer(res.data);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  if (loading && !player) {
    return (
      <ScreenContainer scrollable={false} padding={0}>
        <AppHeader title={playerNameParam} showBack onBack={() => navigation.goBack()} />
        <AppLoader message="Loading player profile..." />
      </ScreenContainer>
    );
  }

  const roleConfig = player?.playerType
    ? PLAYER_TYPE_CONFIG[player.playerType]
    : PLAYER_TYPE_CONFIG[PlayerType.Batsman];

  const rawEcon = player?.careerStats?.bowlingEconomy;
  const hasBowled = (player?.careerStats?.wickets ?? 0) > 0 || (rawEcon != null && rawEcon > 0);
  const bowlingEconomy = hasBowled && rawEcon != null
    ? Number(rawEcon).toFixed(2)
    : '—';

  const rawAvg = player?.careerStats?.bowlingAverage;
  const bowlingAverage = (rawAvg != null && rawAvg > 0)
    ? Number(rawAvg).toFixed(2)
    : '—';

  const stats = {
    matches: player?.careerStats?.matches ?? 0,
    runs: player?.careerStats?.runs ?? 0,
    battingAverage: player?.careerStats?.battingAverage != null ? player.careerStats.battingAverage.toFixed(2) : '—',
    strikeRate: player?.careerStats?.strikeRate != null ? player.careerStats.strikeRate.toFixed(2) : '—',
    hundreds: player?.careerStats?.hundreds ?? 0,
    fifties: player?.careerStats?.fifties ?? 0,
    wickets: player?.careerStats?.wickets ?? 0,
    bowlingEconomy,
    bowlingAverage,
    catches: player?.careerStats?.catches ?? 0,
    stumpings: player?.careerStats?.stumpings ?? 0,
  };

  return (
    <ScreenContainer scrollable padding={0}>
      <AppHeader
        title={player?.displayName || playerNameParam}
        subtitle={`${player?.country || player?.nationality || 'Player'} • ${roleConfig.label}`}
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        {/* Player Profile Card */}
        <AppCard variant="elevated" padding={spacing.lg} style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={styles.avatarBox}>
              {player?.profileImage ? (
                <Image source={{ uri: player.profileImage }} style={styles.avatar} />
              ) : (
                <AppIcon name="user" size={48} color={colors.textSecondary} />
              )}
            </View>

            <View style={styles.heroInfo}>
              <View style={styles.badgesRow}>
                <Badge label={roleConfig.label} color={roleConfig.color} bgColor={roleConfig.bgColor} size="md" />
                {player?.isOverseas ? (
                  <Badge label="OVERSEAS" color={colors.accent} size="md" />
                ) : (
                  <Badge label="DOMESTIC" color={colors.secondary} size="md" />
                )}
                {player?.isWicketKeeper && (
                  <Badge label="WK" color={colors.goldDark} bgColor={colors.goldLight} size="md" />
                )}
              </View>

              <AppText variant="h2" weight="800" color={colors.textPrimary} style={styles.playerName}>
                {player?.displayName || `${player?.firstName || ''} ${player?.lastName || ''}`.trim() || playerNameParam}
              </AppText>
              <AppText variant="subtitle2" color={colors.textSecondary}>
                Nationality: {player?.nationality || player?.country || '—'}
              </AppText>
            </View>
          </View>

          {/* Playing Style Box */}
          <View style={styles.styleBox}>
            <View style={styles.styleCol}>
              <AppText variant="caption" color={colors.textSecondary}>
                BATTING STYLE
              </AppText>
              <AppText variant="subtitle2" weight="700" color={colors.textPrimary}>
                {BATTING_STYLE_LABELS[player?.battingStyle ?? BattingStyle.RightHand]}
              </AppText>
            </View>

            <View style={styles.styleDivider} />

            <View style={styles.styleCol}>
              <AppText variant="caption" color={colors.textSecondary}>
                BOWLING STYLE
              </AppText>
              <AppText variant="subtitle2" weight="700" color={colors.textPrimary}>
                {BOWLING_STYLE_LABELS[player?.bowlingStyle ?? BowlingStyle.RightArmMedium]}
              </AppText>
            </View>
          </View>
        </AppCard>

        {/* Batting Career Records */}
        <View style={styles.sectionHeader}>
          <AppText variant="h3" color={colors.textPrimary} weight="700">
            Batting Records
          </AppText>
        </View>

        <View style={styles.statsGrid}>
          <StatCard label="Matches" value={stats.matches} icon="activity" />
          <StatCard label="Total Runs" value={stats.runs} icon="award" iconColor={colors.accent} />
        </View>

        <View style={styles.statsGrid}>
          <StatCard label="Batting Avg" value={stats.battingAverage} />
          <StatCard label="Strike Rate" value={stats.strikeRate} />
        </View>

        <View style={styles.statsGrid}>
          <StatCard label="Centuries (100s)" value={stats.hundreds} />
          <StatCard label="Half Centuries (50s)" value={stats.fifties} />
        </View>

        {/* Bowling & Fielding Records */}
        <View style={styles.sectionHeader}>
          <AppText variant="h3" color={colors.textPrimary} weight="700">
            Bowling & Fielding
          </AppText>
        </View>

        <View style={styles.statsGrid}>
          <StatCard
            label="Wickets"
            value={stats.wickets}
            icon="disc"
            iconColor={colors.roleBowler}
            iconBgColor={isDark ? 'rgba(37, 99, 235, 0.15)' : '#EFF6FF'}
          />
          <StatCard
            label="Economy"
            value={stats.bowlingEconomy}
            icon="target"
            iconColor="#10B981"
            iconBgColor={isDark ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5'}
            sublabel={stats.bowlingEconomy !== '—' ? 'Runs / Over' : undefined}
          />
        </View>

        <View style={styles.statsGrid}>
          <StatCard
            label="Bowling Avg"
            value={stats.bowlingAverage}
            icon="activity"
            iconColor="#8B5CF6"
            iconBgColor={isDark ? 'rgba(139, 92, 246, 0.15)' : '#F5F3FF'}
          />
          <StatCard
            label="Catches Taken"
            value={stats.catches}
            icon="shield"
            iconColor="#F59E0B"
            iconBgColor={isDark ? 'rgba(245, 158, 11, 0.15)' : '#FEF3C7'}
          />
        </View>

        {(stats.stumpings > 0 || player?.isWicketKeeper) && (
          <View style={styles.statsGrid}>
            <StatCard
              label="Stumpings"
              value={stats.stumpings}
              icon="award"
              iconColor="#EC4899"
              iconBgColor={isDark ? 'rgba(236, 72, 153, 0.15)' : '#FDF2F8'}
            />
            <View style={{ flex: 1 }} />
          </View>
        )}

        {/* Biography / Notes */}
        {player?.biography && (
          <AppCard variant="outlined" padding={spacing.lg} style={styles.bioCard}>
            <AppText variant="h4" color={colors.textPrimary} weight="700" style={styles.bioTitle}>
              Player Biography
            </AppText>
            <AppText variant="body2" color={colors.textSecondary} style={styles.bioText}>
              {player.biography}
            </AppText>
          </AppCard>
        )}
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
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatarBox: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: spacing.md,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  heroInfo: {
    flex: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: 4,
  },
  playerName: {
    marginVertical: 2,
  },
  styleBox: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundSecondary,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  styleCol: {
    flex: 1,
  },
  styleDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginHorizontal: spacing.sm,
  },
  sectionHeader: {
    marginVertical: spacing.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  bioCard: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  bioTitle: {
    marginBottom: spacing.xs,
  },
  bioText: {
    lineHeight: 22,
  },
});
