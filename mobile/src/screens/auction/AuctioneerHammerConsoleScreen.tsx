import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppButton,
  AppHeader,
  AppIcon,
  ScreenContainer,
  LiveTimer,
} from '../../components';
import { useAuction } from '../../store/AuctionContext';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { formatCurrency } from '../../utils/currencyFormatter';

export const AuctioneerHammerConsoleScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const auctionId = route.params?.auctionId || 1;

  const {
    liveState,
    remainingSeconds,
    hammerSold,
    hammerUnsold,
    nextPlayer,
    pauseAuction,
    resumeAuction,
    resetTimer,
  } = useAuction();
  const { colors, isDark } = useTheme();

  const [loading, setLoading] = useState(false);

  const handleAction = async (actionFn: () => Promise<boolean>, actionName: string) => {
    setLoading(true);
    try {
      const success = await actionFn();
      if (!success) {
        Alert.alert('Notice', `Unable to execute ${actionName}`);
      }
    } catch {
      Alert.alert('Error', `Network error executing ${actionName}`);
    } finally {
      setLoading(false);
    }
  };

  const currentPlayer = liveState?.currentPlayer;
  const currentBid = liveState?.currentBid || 0;
  const winningTeam = liveState?.currentWinningTeamName || 'None';

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Auctioneer Hammer Console"
        subtitle="Official Hammer & Gavel Controls"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        {/* Under Hammer Player Banner */}
        <AppCard
          variant="gradient"
          gradient={isDark ? colors.gradientCard : colors.gradientHero}
          padding={spacing.lg}
          style={[styles.card, { borderColor: colors.gold, borderWidth: 1.5 }]}
        >
          <AppText variant="caption" color={colors.gold} weight="800">
            CURRENT PLAYER UNDER HAMMER
          </AppText>
          <AppText variant="h2" color={colors.textPrimary} weight="800" style={styles.playerName}>
            {currentPlayer?.displayName || 'No Player on Stage'}
          </AppText>
          <AppText variant="subtitle2" color={colors.textSecondary}>
            {currentPlayer ? (currentPlayer.country || '—') : 'Stage Idle • Call next player'}
          </AppText>

          <View style={styles.bidRow}>
            <View>
              <AppText variant="caption" color={colors.textSecondary} weight="700">
                CURRENT HIGHEST BID
              </AppText>
              <AppText variant="display" color={colors.gold} weight="800">
                {formatCurrency(currentBid)}
              </AppText>
            </View>

            <LiveTimer seconds={remainingSeconds} size="md" isPaused={liveState?.isTimerPaused} />
          </View>

          <View style={[styles.winningTeamBox, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, borderWidth: 1 }]}>
            <AppText variant="caption" color={colors.textSecondary} weight="700">
              LEADING FRANCHISE:
            </AppText>
            <AppText variant="subtitle1" color={colors.textPrimary} weight="800">
              {winningTeam}
            </AppText>
          </View>
        </AppCard>

        {/* Primary Hammer Actions */}
        <View style={styles.hammerActionsRow}>
          <AppButton
            title="HAMMER SOLD (GAVEL)"
            variant="gold"
            size="lg"
            onPress={() => handleAction(() => hammerSold(auctionId), 'Hammer Sold')}
            disabled={!currentPlayer || currentBid === 0 || loading}
            leftIcon="gavel"
            style={styles.actionBtn}
          />

          <AppButton
            title="PASS UNSOLD"
            variant="outline"
            size="md"
            onPress={() => handleAction(() => hammerUnsold(auctionId), 'Hammer Unsold')}
            disabled={!currentPlayer || loading}
            leftIcon="x-circle"
            style={styles.actionBtn}
          />
        </View>

        {/* Stage Navigation & Timer Controls */}
        <AppCard variant="outlined" padding={spacing.lg} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText variant="h3" color={colors.textPrimary} weight="800" style={styles.sectionTitle}>
            Stage & Timer Controls
          </AppText>

          <View style={styles.controlGrid}>
            <AppButton
              title="Call Next Player"
              variant="primary"
              size="md"
              onPress={() => handleAction(() => nextPlayer(auctionId), 'Call Next Player')}
              disabled={loading}
              leftIcon="user"
              style={styles.gridBtn}
            />

            <AppButton
              title="Reset Timer"
              variant="outline"
              size="md"
              onPress={() => handleAction(() => resetTimer(auctionId), 'Reset Timer')}
              leftIcon="refresh-cw"
              style={styles.gridBtn}
            />
          </View>

          <View style={styles.controlGrid}>
            <AppButton
              title={liveState?.isTimerPaused ? 'Resume Auction' : 'Pause Auction'}
              variant={liveState?.isTimerPaused ? 'success' : 'secondary'}
              size="md"
              onPress={() =>
                handleAction(
                  () => (liveState?.isTimerPaused ? resumeAuction(auctionId) : pauseAuction(auctionId)),
                  'Toggle Pause'
                )
              }
              leftIcon={liveState?.isTimerPaused ? 'play' : 'pause'}
              style={styles.gridBtn}
            />
          </View>
        </AppCard>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
  },
  card: {
    marginBottom: spacing.lg,
  },
  playerName: {
    marginVertical: 2,
  },
  bidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: spacing.md,
  },
  winningTeamBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  hammerActionsRow: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  actionBtn: {
    width: '100%',
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  controlGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  gridBtn: {
    flex: 1,
  },
});
