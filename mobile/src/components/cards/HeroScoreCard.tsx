import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Shield, TrendingUp, Award, Zap, Target, Flame } from 'lucide-react-native';
import { HeroScoreDetail } from '../../types';
import { colors, spacing, typography } from '../../theme';
import { getHeroTier } from '../../utils/formatters';

interface HeroScoreCardProps {
  heroScore?: HeroScoreDetail;
  totalScore?: number;
}

export const HeroScoreCard: React.FC<HeroScoreCardProps> = ({
  heroScore,
  totalScore = 0,
}) => {
  const score = heroScore?.totalScore || totalScore;
  const tier = getHeroTier(score);

  const factors = [
    {
      name: 'Career Performance',
      weight: '30%',
      val: heroScore?.performanceScore || 0,
      icon: <Target size={14} color={colors.infoCyan} />,
      color: colors.infoCyan,
    },
    {
      name: 'Consistency Factor',
      weight: '20%',
      val: heroScore?.consistencyScore || 0,
      icon: <TrendingUp size={14} color={colors.primary} />,
      color: colors.primary,
    },
    {
      name: 'Recent Form Index',
      weight: '20%',
      val: heroScore?.recentFormScore || 0,
      icon: <Flame size={14} color={colors.liveRed} />,
      color: colors.liveRed,
    },
    {
      name: 'Match Impact',
      weight: '15%',
      val: heroScore?.matchImpactScore || 0,
      icon: <Zap size={14} color={colors.gold} />,
      color: colors.gold,
    },
    {
      name: 'Awards & Milestones',
      weight: '10%',
      val: heroScore?.awardsScore || 0,
      icon: <Award size={14} color={colors.purpleHero} />,
      color: colors.purpleHero,
    },
    {
      name: 'Big-Match Multiplier',
      weight: '5%',
      val: heroScore?.bigMatchImpactScore || 0,
      icon: <Shield size={14} color="#F472B6" />,
      color: '#F472B6',
    },
  ];

  return (
    <View style={styles.card}>
      {/* Header with Total Score Dial */}
      <View style={styles.header}>
        <View style={styles.scoreDialContainer}>
          <View style={[styles.dialCircle, { borderColor: tier.color, backgroundColor: tier.bg }]}>
            <Shield size={22} color={tier.color} />
            <Text style={[styles.dialNumber, { color: tier.color }]}>
              {score.toFixed(1)}
            </Text>
            <Text style={styles.dialMax}>/ 100</Text>
          </View>
        </View>

        <View style={styles.headerInfo}>
          <View style={[styles.tierBadge, { backgroundColor: tier.bg, borderColor: tier.color }]}>
            <Text style={[styles.tierBadgeText, { color: tier.color }]}>
              {heroScore?.performanceLevel || tier.name} RATING
            </Text>
          </View>
          <Text style={styles.title}>Dynamic Hero Score™</Text>
          <Text style={styles.subtitle}>
            6-Factor Weighted Cricket Intelligence Rating Engine
          </Text>
        </View>
      </View>

      {/* 6-Factor Breakdown List */}
      <View style={styles.factorsList}>
        {factors.map((f, i) => (
          <View key={i} style={styles.factorItem}>
            <View style={styles.factorHeader}>
              <View style={styles.factorNameRow}>
                {f.icon}
                <Text style={styles.factorName}>{f.name}</Text>
                <Text style={styles.factorWeight}>({f.weight})</Text>
              </View>
              <Text style={[styles.factorScore, { color: f.color }]}>
                {f.val.toFixed(1)}
              </Text>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressBar,
                  {
                    width: `${Math.min(100, Math.max(0, f.val))}%`,
                    backgroundColor: f.color,
                  },
                ]}
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceCard,
    borderRadius: spacing.borderRadius.lg,
    padding: spacing.cardPadding,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  scoreDialContainer: {
    marginRight: spacing.md,
  },
  dialCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialNumber: {
    fontSize: 20,
    fontWeight: '900',
    marginTop: 1,
  },
  dialMax: {
    fontSize: 8,
    fontWeight: '700',
    color: colors.textMuted,
  },
  headerInfo: {
    flex: 1,
  },
  tierBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    marginBottom: 4,
  },
  tierBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  title: {
    ...typography.h4,
    color: colors.text,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  factorsList: {
    gap: spacing.md,
  },
  factorItem: {
    gap: 4,
  },
  factorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  factorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  factorName: {
    ...typography.bodySmall,
    color: colors.text,
    fontWeight: '600',
  },
  factorWeight: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 10.5,
  },
  factorScore: {
    ...typography.label,
    fontWeight: '700',
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
});
