import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppButton,
  AppHeader,
  AppIcon,
  AppGradient,
  Badge,
  LiveTimer,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppModal,
} from '../../components';
import { useAuction } from '../../store/AuctionContext';
import { useAuth } from '../../store/AuthContext';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { formatCurrency, formatFullCurrency } from '../../utils/currencyFormatter';
import {
  PLAYER_TYPE_CONFIG,
  BATTING_STYLE_LABELS,
  BOWLING_STYLE_LABELS,
} from '../../constants/cricketConstants';
import { PlayerType, BattingStyle, BowlingStyle, AuctionStatus } from '../../types';

export const LiveAuctionArenaScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const auctionId = route.params?.auctionId || 1;
  const auctionTitle = route.params?.title || 'Live Auction Arena';

  const { user, isAuctioneer, isAdmin, isTeamManager } = useAuth();
  const { colors, isDark } = useTheme();
  const {
    liveState,
    isConnected,
    isLoading,
    remainingSeconds,
    recentBids,
    upcomingQueue,
    soldResult,
    unsoldResult,
    clearResults,
    joinAuctionRoom,
    leaveAuctionRoom,
    placeQuickBid,
    hammerSold,
    hammerUnsold,
    nextPlayer,
    pauseAuction,
    resumeAuction,
  } = useAuction();

  const [queueModalVisible, setQueueModalVisible] = useState(false);
  const [biddingLoading, setBiddingLoading] = useState(false);

  useEffect(() => {
    joinAuctionRoom(auctionId, user?.teamId);
    return () => {
      leaveAuctionRoom();
    };
  }, [auctionId, user?.teamId, joinAuctionRoom, leaveAuctionRoom]);

  const currentPlayer = liveState?.currentPlayer;
  const currentRegistration = liveState?.currentRegistration || liveState?.currentPlayerRegistration;
  const currentBid = Number(liveState?.currentBid || 0);
  const basePrice = Number(liveState?.basePrice || currentRegistration?.basePrice || 0);
  const currentPrice = liveState?.currentWinningTeamId
    ? Number(liveState.currentBid || 0)
    : (basePrice > 0 ? basePrice : Number(liveState?.currentBid || 0));

  const winningTeamName = liveState?.currentWinningTeamName || 'None';
  const isAuctionLive = (liveState?.status as any) === 6 || (liveState?.status as any) === 'Live' || (liveState?.status as any) === 8;
  const isBiddingOpen = liveState?.isBiddingOpen !== false && !!currentPlayer;

  // Find franchise info
  const teamsList = liveState?.allTeams || liveState?.teamPurses || [];
  const currentTeamSummary = (user?.teamId && Number(user.teamId) > 0)
    ? teamsList.find((t: any) => Number(t.teamId || t.id) === Number(user.teamId))
    : null;
  const isWinning = Boolean(
    user?.teamId &&
    liveState?.currentWinningTeamId &&
    Number(liveState.currentWinningTeamId) === Number(user.teamId)
  );

  const getDynamicIncrement = (val: number) => {
    if (val < 100000) return 10000;          // < 1 Lakh => +10k
    if (val < 1000000) return 50000;         // 1 - 10 Lakh => +50k
    if (val < 5000000) return 200000;        // 10 - 50 Lakh => +2 Lakh
    if (val < 10000000) return 500000;       // 50 Lakh - 1 Cr => +5 Lakh
    if (val < 50000000) return 2500000;      // 1-5 Cr => +25 Lakh
    if (val < 100000000) return 5000000;     // 5-10 Cr => +50 Lakh
    return 10000000;                         // 10+ Cr => +1 Cr
  };

  const increment = getDynamicIncrement(currentPrice);
  const calculatedNext = liveState?.currentWinningTeamId ? (currentPrice + increment) : currentPrice;
  const nextMinBid = (liveState?.currentWinningTeamId && liveState?.nextValidBid && liveState.nextValidBid >= calculatedNext)
    ? liveState.nextValidBid
    : calculatedNext;

  const quickBidOptions = (() => {
    if (liveState?.quickBidOptions && liveState.quickBidOptions.length > 0) {
      return liveState.quickBidOptions;
    }
    const opts = [nextMinBid];
    let cur = nextMinBid;
    for (let i = 0; i < 3; i++) {
      cur += getDynamicIncrement(cur);
      opts.push(cur);
    }
    return opts;
  })();

  const playerRoleConfig = currentPlayer?.playerType
    ? PLAYER_TYPE_CONFIG[currentPlayer.playerType]
    : PLAYER_TYPE_CONFIG[PlayerType.Batsman];

  const handleQuickBid = async (targetBidAmount: number) => {
    if (!currentPlayer?.id) {
      Alert.alert('No Player', 'There is no active player on the spotlight floor.');
      return;
    }

    if (!user?.teamId && !isAdmin && !isAuctioneer) {
      Alert.alert('Bidding Restricted', 'You must be logged in as an approved Franchise Team Manager to place bids.');
      return;
    }

    if (currentTeamSummary && currentTeamSummary.currentPurse < targetBidAmount) {
      Alert.alert('Insufficient Purse', `Your franchise purse (${formatCurrency(currentTeamSummary.currentPurse)}) cannot cover bid of ${formatCurrency(targetBidAmount)}.`);
      return;
    }

    setBiddingLoading(true);
    try {
      const res = await placeQuickBid(auctionId, currentPlayer.id, targetBidAmount, user?.teamId);
      if (!res.success) {
        Alert.alert('Bid Rejected', res.message || 'Your bid could not be placed. Please check room status.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Network error placing bid');
    } finally {
      setBiddingLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      {/* Top Header */}
      <AppHeader
        title={liveState?.auctionName || auctionTitle}
        subtitle={isConnected ? 'REAL-TIME ARENA CONNECTED' : 'CONNECTING TO ARENA...'}
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <View style={styles.headerRight}>
            <View style={[styles.liveDot, { backgroundColor: isConnected ? colors.success : colors.danger }]} />
            <TouchableOpacity
              onPress={() => setQueueModalVisible(true)}
              style={[styles.queueBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <AppIcon name="users" size={18} color={colors.textPrimary} />
              <AppText variant="caption" weight="800" style={styles.queueCount}>
                {upcomingQueue.length}
              </AppText>
            </TouchableOpacity>
          </View>
        }
      />

      {isLoading && !liveState ? (
        <AppLoader fullScreen message="Entering Live Auction Arena..." />
      ) : (
        <ScrollView
          style={styles.mainScroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Main Stage / Spotlight Card with Dynamic Gradient */}
          {currentPlayer ? (
            <AppCard
              variant="gradient"
              gradient={isDark ? colors.gradientCard : colors.gradientHero}
              padding={spacing.lg}
              style={[styles.stageCard, { borderColor: colors.gold, borderWidth: 1.5 }]}
            >
              {/* Player Top Badges */}
              <View style={styles.playerBadgeRow}>
                <Badge
                  label={playerRoleConfig.label}
                  color={playerRoleConfig.color}
                  bgColor={playerRoleConfig.bgColor}
                  size="md"
                />
                {currentRegistration?.categoryName && (
                  <Badge
                    label={currentRegistration.categoryName}
                    color={colors.gold}
                    bgColor={colors.goldMuted}
                    variant="gradient"
                    size="md"
                  />
                )}
                {currentPlayer.isOverseas ? (
                  <Badge label="OVERSEAS" color={colors.accent} bgColor={colors.accentMuted} size="md" />
                ) : (
                  <Badge label="DOMESTIC" color={colors.secondary} bgColor={colors.secondaryMuted} size="md" />
                )}
              </View>

              {/* Player Info & Photo */}
              <View style={styles.playerInfoRow}>
                <View style={styles.playerAvatarContainer}>
                  {currentPlayer.profileImage ? (
                    <Image source={{ uri: currentPlayer.profileImage }} style={styles.playerPhoto} />
                  ) : (
                    <View style={[styles.avatarFallback, { backgroundColor: colors.backgroundSecondary }]}>
                      <AppIcon name="user" size={48} color={colors.textSecondary} />
                    </View>
                  )}
                </View>

                <View style={styles.playerDetails}>
                  <AppText variant="h1" color={colors.textPrimary} weight="800">
                    {currentPlayer.displayName || `${currentPlayer.firstName || ''} ${currentPlayer.lastName || ''}`.trim() || 'Player'}
                  </AppText>
                  <AppText variant="subtitle2" color={colors.gold} weight="700">
                    {currentPlayer.country || '—'}
                  </AppText>
                  <View style={styles.stylesList}>
                    <AppText variant="caption" color={colors.textSecondary}>
                      Bat: {BATTING_STYLE_LABELS[currentPlayer.battingStyle ?? BattingStyle.RightHand]}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      Bowl: {BOWLING_STYLE_LABELS[currentPlayer.bowlingStyle ?? BowlingStyle.RightArmMedium]}
                    </AppText>
                  </View>
                </View>

                {/* Countdown Timer Widget */}
                <LiveTimer
                  seconds={remainingSeconds}
                  isPaused={liveState?.isTimerPaused}
                  size="md"
                />
              </View>

              {/* Career Statistics Strip */}
              <View style={[styles.statsStrip, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, borderWidth: 1 }]}>
                <View style={styles.statCol}>
                  <AppText variant="caption" color={colors.textSecondary} weight="700">MATCHES</AppText>
                  <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                    {currentPlayer.careerStats?.matches ?? 0}
                  </AppText>
                </View>
                <View style={styles.statCol}>
                  <AppText variant="caption" color={colors.textSecondary} weight="700">RUNS</AppText>
                  <AppText variant="subtitle1" weight="800" color={colors.accent}>
                    {currentPlayer.careerStats?.runs ?? 0}
                  </AppText>
                </View>
                <View style={styles.statCol}>
                  <AppText variant="caption" color={colors.textSecondary} weight="700">AVG / SR</AppText>
                  <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                    {currentPlayer.careerStats?.battingAverage ? currentPlayer.careerStats.battingAverage.toFixed(1) : '—'} / {currentPlayer.careerStats?.strikeRate ? currentPlayer.careerStats.strikeRate.toFixed(1) : '—'}
                  </AppText>
                </View>
                <View style={styles.statCol}>
                  <AppText variant="caption" color={colors.textSecondary} weight="700">WKTS</AppText>
                  <AppText variant="subtitle1" weight="800" color={colors.success}>
                    {currentPlayer.careerStats?.wickets ?? 0}
                  </AppText>
                </View>
              </View>

              {/* Current Bidding War Status Box */}
              <View style={[styles.biddingStatusBox, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, borderWidth: 1 }]}>
                <View style={styles.bidCol}>
                  <AppText variant="caption" color={colors.textSecondary} weight="800">
                    BASE PRICE
                  </AppText>
                  <AppText variant="h3" color={colors.textSecondary} weight="800">
                    {formatCurrency(basePrice)}
                  </AppText>
                </View>

                <View style={[styles.bidDivider, { backgroundColor: colors.border }]} />

                <View style={styles.bidColCenter}>
                  <AppText variant="caption" color={colors.gold} weight="800">
                    CURRENT WINNING BID
                  </AppText>
                  <AppText variant="display" color={colors.gold} weight="800">
                    {formatCurrency(currentBid > 0 ? currentBid : basePrice)}
                  </AppText>
                  <View style={[styles.winningTeamBadge, { backgroundColor: colors.goldMuted, borderColor: colors.gold, borderWidth: 1 }]}>
                    <AppIcon name="shield" size={14} color={colors.gold} />
                    <AppText variant="caption" color={colors.textPrimary} weight="800" style={styles.teamNameText}>
                      {winningTeamName}
                    </AppText>
                  </View>
                </View>
              </View>
            </AppCard>
          ) : (
            <AppCard variant="outlined" padding={spacing.xl} style={[styles.stageCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.waitingStageBox}>
                <AppGradient
                  colors={colors.gradientGold}
                  borderRadius={borderRadius.round}
                  style={styles.waitingIconCircle}
                >
                  <AppIcon name="gavel" size={36} color="#070C18" />
                </AppGradient>
                <AppText variant="h3" weight="800" color={colors.textPrimary} align="center">
                  Stage Idle — Waiting for Next Player
                </AppText>
                <AppText variant="body2" color={colors.textSecondary} align="center" style={styles.waitingDesc}>
                  The auctioneer will call the next player to the stage shortly. Watch the queue or check team purse balances.
                </AppText>
                <Badge
                  label={upcomingQueue.length > 0 ? `${upcomingQueue.length} Players in Queue` : 'Queue Empty'}
                  color={colors.accent}
                  bgColor={colors.accentMuted}
                  size="md"
                />
              </View>
            </AppCard>
          )}

          {/* Bidding Desk / Franchise Bidding Actions */}
          <View style={styles.bidActionsSection}>
            {isTeamManager && currentTeamSummary ? (
              <View>
                {/* User Franchise Status Bar */}
                <View style={[styles.franchisePurseBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View>
                    <AppText variant="caption" color={colors.textSecondary} weight="700">YOUR FRANCHISE</AppText>
                    <AppText variant="subtitle2" color={colors.textPrimary} weight="800">
                      {currentTeamSummary.teamName}
                    </AppText>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <AppText variant="caption" color={colors.textSecondary} weight="700">PURSE BALANCE</AppText>
                    <AppText variant="subtitle2" color={colors.success} weight="800">
                      {formatCurrency(currentTeamSummary.currentPurse)}
                    </AppText>
                  </View>
                </View>

                {isWinning ? (
                  <View style={[styles.winningHoldCard, { backgroundColor: colors.success + '20', borderColor: colors.success }]}>
                    <View style={styles.winningHoldHeader}>
                      <AppIcon name="shield" size={18} color={colors.success} />
                      <AppText variant="subtitle2" color={colors.success} weight="800" style={{ marginLeft: spacing.xs }}>
                        YOU CURRENTLY HOLD THE WINNING BID!
                      </AppText>
                    </View>
                    <AppText variant="caption" color={colors.textSecondary} align="center" style={{ marginTop: 4 }}>
                      Awaiting timer expiration or next counter-bid from rival franchises.
                    </AppText>
                  </View>
                ) : (
                  <View>
                    <AppText variant="subtitle2" color={colors.textPrimary} weight="800" style={styles.bidActionTitle}>
                      QUICK BID INCREMENTS (NEXT: {formatCurrency(nextMinBid)})
                    </AppText>

                    {/* Quick Bid Button Grid */}
                    <View style={styles.quickBidGrid}>
                      {quickBidOptions.map((opt) => {
                        const isAffordable = currentTeamSummary.currentPurse >= opt;
                        return (
                          <TouchableOpacity
                            key={opt}
                            onPress={() => handleQuickBid(opt)}
                            disabled={biddingLoading || !isAffordable || !isBiddingOpen}
                            activeOpacity={0.82}
                            style={[styles.quickBidBtnWrapper, (!isAffordable || !isBiddingOpen) && { opacity: 0.5 }]}
                          >
                            <AppGradient
                              colors={isAffordable ? colors.gradientGold : ['#334155', '#1e293b']}
                              borderRadius={borderRadius.md}
                              style={styles.quickBidBtnGradient}
                            >
                              <AppText variant="h4" color={isAffordable ? '#070C18' : '#94a3b8'} weight="800">
                                {formatCurrency(opt, { compact: true, symbol: true })}
                              </AppText>
                              <AppText variant="caption" color={isAffordable ? '#070C18' : '#94a3b8'} weight="700">
                                Place Bid
                              </AppText>
                            </AppGradient>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Primary Raise Bid Button */}
                    <AppButton
                      title={
                        biddingLoading
                          ? 'PLACING BID...'
                          : currentTeamSummary.currentPurse < nextMinBid
                          ? `INSUFFICIENT PURSE (${formatCurrency(currentTeamSummary.currentPurse)})`
                          : !currentPlayer
                          ? 'STAGE STANDBY'
                          : `BID ${formatCurrency(nextMinBid)}`
                      }
                      variant="primary"
                      size="lg"
                      disabled={biddingLoading || currentTeamSummary.currentPurse < nextMinBid || !isBiddingOpen}
                      onPress={() => handleQuickBid(nextMinBid)}
                      leftIcon="gavel"
                      style={styles.primaryRaiseBtn}
                    />
                  </View>
                )}
              </View>
            ) : isTeamManager && !currentTeamSummary ? (
              <View style={[styles.infoBanner, { backgroundColor: colors.warning + '15', borderColor: colors.warning }]}>
                <AppText variant="subtitle2" color={colors.warning} weight="800" align="center">
                  Franchise Not Enrolled in this League
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} align="center" style={{ marginTop: 4 }}>
                  Your team is not registered for {liveState?.auctionName || 'this tournament'}. Only enrolled teams can submit live bids.
                </AppText>
              </View>
            ) : (isAdmin || isAuctioneer) ? (
              <View style={[styles.infoBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <AppText variant="subtitle2" color={colors.accent} weight="800" align="center">
                  Auctioneer & Official Desk
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} align="center" style={{ marginTop: 4 }}>
                  Logged in as Auction Official. Manage players, timers, and hammer decisions using the Hammer Console below.
                </AppText>
                {isBiddingOpen && (
                  <View style={{ marginTop: spacing.md }}>
                    <AppButton
                      title={`Official Bid: ${formatCurrency(nextMinBid)}`}
                      variant="secondary"
                      size="sm"
                      loading={biddingLoading}
                      onPress={() => handleQuickBid(nextMinBid)}
                      leftIcon="check-circle"
                    />
                  </View>
                )}
              </View>
            ) : (
              <View style={[styles.infoBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <AppText variant="subtitle2" color={colors.textPrimary} weight="800" align="center">
                  Live Viewer Mode
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} align="center" style={{ marginTop: 4 }}>
                  {user ? `Logged in as ${user.fullName || user.username}. Only franchise team managers can place bids.` : 'Sign in as a franchise manager to place real-time bids.'}
                </AppText>
              </View>
            )}
          </View>

          {/* Hammer Console Shortcut for Auctioneers */}
          {(isAuctioneer || isAdmin) && (
            <View style={styles.auctioneerQuickActions}>
              <AppButton
                title="Open Hammer Desk Console"
                variant="primary"
                size="md"
                onPress={() =>
                  navigation.navigate('AuctioneerConsole', {
                    auctionId,
                    title: liveState?.auctionName || auctionTitle,
                  })
                }
                leftIcon="gavel"
                style={styles.hammerDeskBtn}
              />
            </View>
          )}

          {/* Recent Bid Stream */}
          <View style={styles.recentBidsSection}>
            <View style={styles.recentBidsHeader}>
              <AppIcon name="activity" size={18} color={colors.gold} />
              <AppText variant="h3" color={colors.textPrimary} weight="800" style={{ marginLeft: spacing.xs }}>
                Live Bidding Stream
              </AppText>
            </View>

            {recentBids && recentBids.length > 0 ? (
              recentBids.slice(0, 5).map((bid, idx) => (
                <AppCard
                  key={bid.id || idx}
                  variant="outlined"
                  padding={spacing.sm}
                  style={[styles.bidHistoryCard, { backgroundColor: colors.surface, borderColor: idx === 0 ? colors.gold : colors.border }]}
                >
                  <View style={styles.bidRow}>
                    <View style={[styles.bidIndexCircle, { backgroundColor: idx === 0 ? colors.goldMuted : colors.backgroundSecondary }]}>
                      <AppText variant="caption" weight="800" color={idx === 0 ? colors.gold : colors.textSecondary}>
                        #{idx + 1}
                      </AppText>
                    </View>
                    <View style={styles.bidTeamInfo}>
                      <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                        {bid.teamName || 'Team'}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary}>
                        {bid.bidTime ? new Date(bid.bidTime).toLocaleTimeString() : 'Live'}
                      </AppText>
                    </View>
                    <View style={styles.bidAmountBox}>
                      <AppText variant="subtitle1" weight="800" color={idx === 0 ? colors.gold : colors.textPrimary}>
                        {formatCurrency(bid.bidAmount)}
                      </AppText>
                    </View>
                  </View>
                </AppCard>
              ))
            ) : (
              <AppCard variant="filled" padding={spacing.md}>
                <AppText variant="body2" color={colors.textSecondary} align="center">
                  No bids placed for this player yet. Starting at {formatCurrency(basePrice)}.
                </AppText>
              </AppCard>
            )}
          </View>
        </ScrollView>
      )}

      {/* Queue Modal */}
      <AppModal
        visible={queueModalVisible}
        onClose={() => setQueueModalVisible(false)}
        title="Upcoming Player Queue"
        subtitle={`${upcomingQueue.length} players waiting for auction stage`}
      >
        <ScrollView style={styles.queueModalList}>
          {upcomingQueue.map((item, idx) => {
            const role = PLAYER_TYPE_CONFIG[item.playerType] || PLAYER_TYPE_CONFIG[1];
            return (
              <View
                key={item.id}
                style={[
                  styles.queueModalItem,
                  { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, borderBottomWidth: 1 },
                ]}
              >
                <View style={[styles.queueIndexBox, { backgroundColor: colors.surface }]}>
                  <AppText variant="caption" weight="800" color={colors.gold}>
                    {idx + 1}
                  </AppText>
                </View>
                <View style={styles.queueItemInfo}>
                  <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                    {item.playerName}
                  </AppText>
                  <View style={styles.queueBadgeRow}>
                    <Badge label={role.label} color={role.color} size="sm" />
                    {item.categoryName && (
                      <Badge label={item.categoryName} color={colors.gold} bgColor={colors.goldMuted} size="sm" />
                    )}
                  </View>
                </View>
                <AppText variant="subtitle2" weight="800" color={colors.gold}>
                  {formatCurrency(item.basePrice)}
                </AppText>
              </View>
            );
          })}
        </ScrollView>
      </AppModal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  queueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  queueCount: {
    marginLeft: 4,
  },
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  stageCard: {
    marginBottom: spacing.lg,
  },
  playerBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  playerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  playerAvatarContainer: {
    marginRight: spacing.md,
  },
  playerPhoto: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.round,
  },
  avatarFallback: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerDetails: {
    flex: 1,
  },
  stylesList: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: 2,
  },
  statsStrip: {
    flexDirection: 'row',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  biddingStatusBox: {
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  bidCol: {
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  bidDivider: {
    height: 1,
    marginVertical: spacing.xs,
  },
  bidColCenter: {
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  winningTeamBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    marginTop: spacing.xs,
  },
  teamNameText: {
    marginLeft: spacing.xs,
  },
  waitingStageBox: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  waitingIconCircle: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  waitingDesc: {
    marginVertical: spacing.md,
    lineHeight: 20,
    maxWidth: 280,
  },
  bidActionsSection: {
    marginBottom: spacing.lg,
  },
  franchisePurseBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  winningHoldCard: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  winningHoldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bidActionTitle: {
    marginBottom: spacing.xs,
  },
  quickBidGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  quickBidBtnWrapper: {
    flex: 1,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    ...shadows.sm,
  },
  quickBidBtnGradient: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryRaiseBtn: {
    width: '100%',
    marginTop: spacing.xs,
  },
  infoBanner: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  auctioneerQuickActions: {
    marginBottom: spacing.lg,
  },
  hammerDeskBtn: {
    width: '100%',
  },
  recentBidsSection: {
    marginBottom: spacing.xl,
  },
  recentBidsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  bidHistoryCard: {
    marginBottom: spacing.xs,
  },
  bidRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bidIndexCircle: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  bidTeamInfo: {
    flex: 1,
  },
  bidAmountBox: {
    alignItems: 'flex-end',
  },
  queueModalList: {
    maxHeight: 380,
  },
  queueModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.xs,
  },
  queueIndexBox: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  queueItemInfo: {
    flex: 1,
  },
  queueBadgeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: 2,
  },
});
