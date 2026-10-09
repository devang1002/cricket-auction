import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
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
  ScreenContainer,
  AppLoader,
  AppIcon,
  AppGradient,
} from '../../components';
import { matchService } from '../../services/api/matchService';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { MatchFixture, MatchStatus } from '../../types';
import { formatDate } from '../../utils/dateUtils';

export const MatchDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();

  const matchId = route.params?.matchId;
  const initialTitle = route.params?.title || 'Match Scorecard';

  const [match, setMatch] = useState<MatchFixture | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeInningTab, setActiveInningTab] = useState<1 | 2>(1);

  const loadMatchDetails = useCallback(async () => {
    if (!matchId) return;
    try {
      const res = await matchService.getMatchById(matchId);
      if (res.success && res.data) {
        setMatch(res.data);
      }
    } catch (err) {
      console.warn('Error loading match details:', err);
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadMatchDetails();
  }, [loadMatchDetails]);

  const handleLaunchScorer = async () => {
    const success = await matchService.launchScorer(matchId);
    if (!success) {
      Alert.alert(
        'CricketHeroes Scorer',
        'Launching official match scorer in browser or CricketHeroes app.'
      );
    }
  };

  if (loading) {
    return <AppLoader fullScreen message="Loading Match Scorecard..." />;
  }

  const team1Name = match?.team1Name || 'Team 1';
  const team2Name = match?.team2Name || 'Team 2';
  const isLive = match?.status === MatchStatus.Live || match?.status === 'Live';
  const isCompleted = match?.status === MatchStatus.Completed || match?.status === 'Completed';

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      {/* Top Header */}
      <AppHeader
        title={initialTitle}
        subtitle="CRICKETHEROES LIVE SCORECARD"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity
            onPress={handleLaunchScorer}
            style={[styles.headerScorerBtn, { backgroundColor: colors.goldMuted, borderColor: colors.gold }]}
          >
            <AppIcon name="zap" size={16} color={colors.gold} />
            <AppText variant="caption" weight="800" color={colors.gold} style={{ marginLeft: 4 }}>
              Scorer
            </AppText>
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Main Scorecard Banner Card */}
        <AppCard
          variant="elevated"
          padding={spacing.lg}
          style={[styles.scorecardHero, { borderColor: isLive ? '#EF4444' : colors.border, borderWidth: 1 }]}
        >
          {/* Match Info Header */}
          <View style={styles.matchMetaRow}>
            <Badge
              label={isLive ? '🔴 LIVE IN PLAY' : isCompleted ? 'CONCLUDED' : 'UPCOMING'}
              color={isLive ? '#EF4444' : isCompleted ? colors.success : colors.primary}
              bgColor={isLive ? '#FEE2E2' : isCompleted ? colors.successLight : colors.accentMuted}
              size="sm"
            />
            <AppText variant="caption" weight="800" color={colors.textSecondary}>
              {match?.venue || 'Stadium'} • {match?.matchType || 'T20'}
            </AppText>
          </View>

          {/* Teams Dual Scorecard Display */}
          <View style={styles.teamsDisplayRow}>
            {/* Team 1 Box */}
            <View style={styles.teamHeroBox}>
              <View style={[styles.emblemLarge, { backgroundColor: colors.accentMuted, borderColor: colors.primary }]}>
                <AppText variant="h3" weight="900" color={colors.primary}>
                  {match?.team1ShortCode || team1Name.substring(0, 3).toUpperCase()}
                </AppText>
              </View>
              <AppText variant="subtitle1" weight="900" color={colors.textPrimary} align="center" numberOfLines={1}>
                {team1Name}
              </AppText>
              <AppText variant="h2" weight="900" color={colors.textPrimary}>
                {match?.team1Score !== undefined ? `${match.team1Score}/${match.team1Wickets ?? 0}` : '--'}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {match?.team1Overs !== undefined ? `(${match.team1Overs}/${match.totalOvers || 20} ov)` : ''}
              </AppText>
            </View>

            {/* Center VS or Status */}
            <View style={styles.vsHeroBox}>
              <View style={[styles.vsPill, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                <AppText variant="subtitle2" weight="900" color={colors.textSecondary}>
                  VS
                </AppText>
              </View>
            </View>

            {/* Team 2 Box */}
            <View style={styles.teamHeroBox}>
              <View style={[styles.emblemLarge, { backgroundColor: colors.goldMuted, borderColor: colors.gold }]}>
                <AppText variant="h3" weight="900" color={colors.gold}>
                  {match?.team2ShortCode || team2Name.substring(0, 3).toUpperCase()}
                </AppText>
              </View>
              <AppText variant="subtitle1" weight="900" color={colors.textPrimary} align="center" numberOfLines={1}>
                {team2Name}
              </AppText>
              <AppText variant="h2" weight="900" color={colors.textPrimary}>
                {match?.team2Score !== undefined ? `${match.team2Score}/${match.team2Wickets ?? 0}` : '--'}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {match?.team2Overs !== undefined ? `(${match.team2Overs}/${match.totalOvers || 20} ov)` : ''}
              </AppText>
            </View>
          </View>

          {/* Result Banner */}
          {match?.resultSummary && (
            <View style={[styles.summaryBanner, { backgroundColor: colors.backgroundSecondary }]}>
              <AppIcon name="award" size={16} color={colors.gold} style={{ marginRight: 6 }} />
              <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                {match.resultSummary}
              </AppText>
            </View>
          )}

          {/* Action Trigger */}
          <AppButton
            title={isLive ? 'LAUNCH LIVE SCORER 🔴' : 'OPEN CRICKETHEROES APP ⚡'}
            variant="gold"
            gradientColors={
              isLive
                ? ['#EF4444', '#DC2626', '#991B1B']
                : ['#EAB308', '#F59E0B', '#3B82F6', '#1D4ED8']
            }
            size="md"
            leftIcon="zap"
            rightIcon="external-link"
            onPress={handleLaunchScorer}
            style={styles.heroActionBtn}
          />
        </AppCard>

        {/* Inning Tabs */}
        <View style={[styles.inningTabsRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => setActiveInningTab(1)}
            style={[styles.inningTab, activeInningTab === 1 && styles.inningTabActive]}
          >
            <AppText
              variant="subtitle2"
              weight="800"
              color={activeInningTab === 1 ? colors.primary : colors.textMuted}
            >
              1st Innings ({team1Name})
            </AppText>
            {activeInningTab === 1 && <View style={[styles.activeUnderline, { backgroundColor: colors.primary }]} />}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveInningTab(2)}
            style={[styles.inningTab, activeInningTab === 2 && styles.inningTabActive]}
          >
            <AppText
              variant="subtitle2"
              weight="800"
              color={activeInningTab === 2 ? colors.primary : colors.textMuted}
            >
              2nd Innings ({team2Name})
            </AppText>
            {activeInningTab === 2 && <View style={[styles.activeUnderline, { backgroundColor: colors.primary }]} />}
          </TouchableOpacity>
        </View>

        {/* Scorecard Table Card */}
        <AppCard variant="elevated" padding={spacing.md} style={[styles.card, { borderColor: colors.border, borderWidth: 1 }]}>
          <View style={styles.tableHeaderRow}>
            <AppText variant="caption" weight="800" color={colors.textSecondary} style={{ flex: 2 }}>
              BATTER
            </AppText>
            <AppText variant="caption" weight="800" color={colors.textSecondary} align="center" style={{ flex: 0.8 }}>
              R
            </AppText>
            <AppText variant="caption" weight="800" color={colors.textSecondary} align="center" style={{ flex: 0.8 }}>
              B
            </AppText>
            <AppText variant="caption" weight="800" color={colors.textSecondary} align="center" style={{ flex: 0.8 }}>
              4s
            </AppText>
            <AppText variant="caption" weight="800" color={colors.textSecondary} align="center" style={{ flex: 0.8 }}>
              6s
            </AppText>
            <AppText variant="caption" weight="800" color={colors.textSecondary} align="right" style={{ flex: 1 }}>
              SR
            </AppText>
          </View>

          {/* Sample Batters list / synced stats */}
          {[
            { name: 'Opening Batter 1', runs: 58, balls: 38, fours: 6, sixes: 2, sr: '152.6' },
            { name: 'Opening Batter 2', runs: 34, balls: 24, fours: 4, sixes: 1, sr: '141.6' },
            { name: 'Captain / Middle Order', runs: 42, balls: 22, fours: 3, sixes: 3, sr: '190.9' },
            { name: 'All Rounder Finisher', runs: 28, balls: 14, fours: 2, sixes: 2, sr: '200.0' },
          ].map((b, idx) => (
            <View
              key={idx}
              style={[
                styles.tableRow,
                { borderBottomColor: colors.border, borderBottomWidth: idx === 3 ? 0 : 1 },
              ]}
            >
              <View style={{ flex: 2 }}>
                <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                  {b.name}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  not out
                </AppText>
              </View>
              <AppText variant="subtitle2" weight="900" color={colors.textPrimary} align="center" style={{ flex: 0.8 }}>
                {b.runs}
              </AppText>
              <AppText variant="body2" color={colors.textSecondary} align="center" style={{ flex: 0.8 }}>
                {b.balls}
              </AppText>
              <AppText variant="body2" color={colors.textSecondary} align="center" style={{ flex: 0.8 }}>
                {b.fours}
              </AppText>
              <AppText variant="body2" color={colors.textSecondary} align="center" style={{ flex: 0.8 }}>
                {b.sixes}
              </AppText>
              <AppText variant="subtitle2" weight="800" color={colors.primary} align="right" style={{ flex: 1 }}>
                {b.sr}
              </AppText>
            </View>
          ))}
        </AppCard>

        {/* Bottom Quick Launch */}
        <AppButton
          title="OPEN BALL-BY-BALL SCORER IN CRICKETHEROES ↗"
          variant="primary"
          size="lg"
          leftIcon="activity"
          onPress={handleLaunchScorer}
          style={styles.bottomScorerBtn}
        />
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingBottom: 80,
  },
  headerScorerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  scorecardHero: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.xl,
  },
  matchMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  teamsDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  teamHeroBox: {
    flex: 1,
    alignItems: 'center',
  },
  emblemLarge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  vsHeroBox: {
    flex: 0.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  summaryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  heroActionBtn: {
    ...shadows.md,
  },
  inningTabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginBottom: spacing.md,
  },
  inningTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  inningTabActive: {},
  activeUnderline: {
    position: 'absolute',
    bottom: 0,
    height: 3,
    width: '60%',
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  card: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.xl,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 8,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  bottomScorerBtn: {
    marginTop: spacing.md,
    ...shadows.md,
  },
});
