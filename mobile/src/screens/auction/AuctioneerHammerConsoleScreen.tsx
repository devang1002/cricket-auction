import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  RefreshControl,
  Modal,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppIcon,
  Badge,
  LiveTimer,
  ScreenContainer,
} from '../../components';
import { useAuction } from '../../store/AuctionContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { formatCurrency } from '../../utils/currencyFormatter';
import {
  PLAYER_TYPE_CONFIG,
  BATTING_STYLE_LABELS,
  BOWLING_STYLE_LABELS,
} from '../../constants/cricketConstants';
import { PlayerType, BattingStyle, BowlingStyle, AuctionStatus, AuctionQueueItem } from '../../types';

export const AuctioneerHammerConsoleScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const auctionId = Number(route.params?.auctionId) || 1;
  const auctionTitle = route.params?.title || 'Live Auction Arena';

  const {
    liveState,
    isConnected,
    isLoading,
    remainingSeconds,
    recentBids,
    upcomingQueue,
    joinAuctionRoom,
    startAuction,
    pauseAuction,
    resumeAuction,
    hammerSold,
    hammerUnsold,
    nextPlayer,
    resetTimer,
    refreshLiveState,
  } = useAuction();

  const [actionLoading, setActionLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCallCount, setActiveCallCount] = useState<number>(0);
  const [queueModalVisible, setQueueModalVisible] = useState<boolean>(false);

  // Connect to room on mount
  useEffect(() => {
    joinAuctionRoom(auctionId);
  }, [auctionId, joinAuctionRoom]);

  // Pull-to-refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshLiveState(auctionId);
      if (!isConnected) {
        await joinAuctionRoom(auctionId);
      }
    } finally {
      setRefreshing(false);
    }
  }, [auctionId, isConnected, joinAuctionRoom, refreshLiveState]);

  // Reset call counts when player changes
  useEffect(() => {
    setActiveCallCount(0);
  }, [liveState?.currentPlayer?.id]);

  const handleAction = async (actionFn: () => Promise<boolean>, actionName: string) => {
    setActionLoading(true);
    try {
      const success = await actionFn();
      if (!success) {
        Alert.alert('Action Notice', `Unable to execute ${actionName}. Please verify room status and network connection.`);
      }
    } catch (err: any) {
      Alert.alert('Execution Error', err?.message || `Failed to execute ${actionName}.`);
    } finally {
      setActionLoading(false);
    }
  };

  const currentPlayer = liveState?.currentPlayer;
  const currentRegistration = liveState?.currentRegistration || liveState?.currentPlayerRegistration;
  const currentBid = liveState?.currentBid || 0;
  const basePrice = liveState?.basePrice || currentRegistration?.basePrice || 0;
  const winningTeam = liveState?.currentWinningTeamName || 'No Bids Yet';
  const isTimerPaused = liveState?.isTimerPaused ?? false;
  const auctionStatus = liveState?.status;
  const isAuctionLive = auctionStatus === AuctionStatus.Live;

  const playerRoleConfig = currentPlayer?.playerType
    ? PLAYER_TYPE_CONFIG[currentPlayer.playerType]
    : PLAYER_TYPE_CONFIG[PlayerType.Batsman];

  const canHammerSold = !!currentPlayer && currentBid > 0;
  const canHammerUnsold = !!currentPlayer;

  const renderQueueItem = ({ item }: { item: AuctionQueueItem }) => {
    const name = item.playerName || 'Player';
    const roleCfg = item.playerType && PLAYER_TYPE_CONFIG[item.playerType as PlayerType]
      ? PLAYER_TYPE_CONFIG[item.playerType as PlayerType]
      : null;

    return (
      <TouchableOpacity
        style={styles.queueItemCard}
        onPress={() => {
          setQueueModalVisible(false);
          Alert.alert(
            'Bring to Stage',
            `Spotlight ${name} under the hammer next?`,
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'CALL TO STAGE 🔨',
                onPress: () => handleAction(() => nextPlayer(auctionId, item.playerId), `Call ${name}`),
              },
            ]
          );
        }}
        activeOpacity={0.7}
      >
        <View style={styles.queueItemLeft}>
          <View style={styles.queueOrderBadge}>
            <AppText variant="caption" weight="900" color="#2563EB">
              #{item.orderIndex}
            </AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="subtitle2" weight="900" color="#0F172A" numberOfLines={1}>
              {name}
            </AppText>
            <AppText variant="caption" color="#64748B">
              Set {item.setNumber} • Base: {formatCurrency(item.basePrice || 0)}
            </AppText>
          </View>
        </View>

        {roleCfg && (
          <Badge
            label={roleCfg.label}
            color={roleCfg.color}
            bgColor={roleCfg.bgColor}
            size="sm"
          />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor="#F8FAFC">
      <StatusBar barStyle="dark-content" />

      {/* 1. Light Header Bar: Clean Slate & Crisp White */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <AppIcon name="x" size={20} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <View style={styles.titleRow}>
            <AppIcon name="gavel" size={17} color="#2563EB" style={{ marginRight: 6 }} />
            <AppText variant="subtitle1" weight="900" color="#0F172A">
              HAMMER DESK CONSOLE
            </AppText>
          </View>
          <AppText variant="caption" color="#64748B" numberOfLines={1}>
            {liveState?.auctionName || auctionTitle} • Official Gavel
          </AppText>
        </View>

        <TouchableOpacity
          onPress={handleRefresh}
          style={styles.headerRightBadge}
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.pulseDot,
              { backgroundColor: isConnected ? '#2563EB' : '#DC2626' },
            ]}
          />
          <AppText
            variant="badge"
            weight="800"
            color={isConnected ? '#2563EB' : '#DC2626'}
          >
            {isConnected ? 'LIVE SYNC' : 'RECONNECT'}
          </AppText>
        </TouchableOpacity>
      </View>

      {/* Main Scrollable Console Area with Pull-To-Refresh */}
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || (isLoading && !liveState)}
            onRefresh={handleRefresh}
            colors={['#2563EB']}
            tintColor="#2563EB"
          />
        }
      >
        {/* 2. Spotlight Under Hammer Banner (Crisp White Card with Royal Blue Accents) */}
        {currentPlayer ? (
          <View style={styles.spotlightCard}>
            {/* Top Tag & Role Badge */}
            <View style={styles.spotlightHeaderRow}>
              <View style={styles.hammerTagPill}>
                <AppIcon name="zap" size={12} color="#2563EB" style={{ marginRight: 4 }} />
                <AppText variant="badge" weight="900" color="#2563EB">
                  ON STAGE UNDER HAMMER
                </AppText>
              </View>

              <Badge
                label={playerRoleConfig.label}
                color={playerRoleConfig.color}
                bgColor={playerRoleConfig.bgColor}
                size="sm"
              />
            </View>

            {/* Player Name & Country */}
            <View style={styles.playerInfoRow}>
              <View style={styles.playerTextCol}>
                <AppText variant="h2" weight="900" color="#0F172A" style={styles.playerName}>
                  {currentPlayer.displayName ||
                    `${currentPlayer.firstName || ''} ${currentPlayer.lastName || ''}`.trim() ||
                    'Player on Stage'}
                </AppText>
                <AppText variant="subtitle2" weight="700" color="#64748B">
                  {currentPlayer.country || 'India'} •{' '}
                  {BATTING_STYLE_LABELS[currentPlayer.battingStyle ?? BattingStyle.RightHand]} •{' '}
                  {BOWLING_STYLE_LABELS[currentPlayer.bowlingStyle ?? BowlingStyle.RightArmMedium]}
                </AppText>
              </View>

              {/* Live Countdown Timer Widget */}
              <View style={styles.timerWrap}>
                <LiveTimer seconds={remainingSeconds} size="md" isPaused={isTimerPaused} />
              </View>
            </View>

            {/* Price & Current Winning Franchise Strip */}
            <View style={styles.priceStrip}>
              <View style={styles.priceBox}>
                <AppText variant="caption" weight="800" color="#64748B">
                  BASE PRICE
                </AppText>
                <AppText variant="subtitle1" weight="800" color="#0F172A">
                  {formatCurrency(basePrice)}
                </AppText>
              </View>

              <View style={styles.priceDivider} />

              <View style={styles.priceBoxCenter}>
                <AppText variant="caption" weight="800" color="#2563EB">
                  CURRENT WINNING BID
                </AppText>
                <AppText variant="display" weight="900" color="#2563EB" style={styles.bigBidText}>
                  {formatCurrency(currentBid > 0 ? currentBid : basePrice)}
                </AppText>
              </View>

              <View style={styles.priceDivider} />

              <View style={styles.priceBox}>
                <AppText variant="caption" weight="800" color="#64748B">
                  STATUS
                </AppText>
                <AppText
                  variant="subtitle1"
                  weight="800"
                  color={currentBid > 0 ? '#2563EB' : '#D97706'}
                >
                  {currentBid > 0 ? 'ACTIVE BID' : 'OPENING'}
                </AppText>
              </View>
            </View>

            {/* Winning Team Bar */}
            <View style={styles.winningTeamBar}>
              <View style={styles.teamLeadingLeft}>
                <View style={styles.teamIconBadge}>
                  <AppIcon name="shield" size={16} color="#2563EB" />
                </View>
                <View>
                  <AppText variant="badge" weight="800" color="#64748B">
                    LEADING FRANCHISE
                  </AppText>
                  <AppText variant="subtitle1" weight="900" color="#0F172A">
                    {winningTeam}
                  </AppText>
                </View>
              </View>

              {currentBid > 0 && (
                <View style={styles.leadingBidBadge}>
                  <AppText variant="caption" weight="900" color="#2563EB">
                    HIGHEST OFFER
                  </AppText>
                </View>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.emptyStageCard}>
            <View style={styles.emptyIconCircle}>
              <AppIcon name="gavel" size={32} color="#2563EB" />
            </View>
            <AppText variant="h3" weight="900" color="#0F172A" align="center">
              STAGE IDLE • WAITING FOR PLAYER
            </AppText>
            <AppText variant="body2" color="#64748B" align="center" style={styles.emptySubtitle}>
              {!isAuctionLive
                ? 'The auction is not currently LIVE. Tap "START LIVE BIDDING FLOOR" below to open the room.'
                : 'No player is currently on stage under the hammer. Tap "CALL NEXT PLAYER" to draw the next candidate.'}
            </AppText>

            {/* Quick Actions in Empty State */}
            <View style={styles.emptyActionsRow}>
              {!isAuctionLive ? (
                <TouchableOpacity
                  style={[styles.emptyActionBtn, styles.emptyActionBtnPrimary]}
                  onPress={() => handleAction(() => startAuction(auctionId), 'Start Auction')}
                  disabled={actionLoading}
                  activeOpacity={0.8}
                >
                  <AppIcon name="play" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <AppText variant="subtitle2" weight="900" color="#FFFFFF">
                    START LIVE BIDDING FLOOR
                  </AppText>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.emptyActionBtn, styles.emptyActionBtnPrimary]}
                  onPress={() => handleAction(() => nextPlayer(auctionId), 'Call Next Player')}
                  disabled={actionLoading}
                  activeOpacity={0.8}
                >
                  <AppIcon name="user-plus" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <AppText variant="subtitle2" weight="900" color="#FFFFFF">
                    CALL NEXT PLAYER 👤
                  </AppText>
                </TouchableOpacity>
              )}

              {upcomingQueue.length > 0 && (
                <TouchableOpacity
                  style={[styles.emptyActionBtn, styles.emptyActionBtnOutline]}
                  onPress={() => setQueueModalVisible(true)}
                  activeOpacity={0.8}
                >
                  <AppIcon name="users" size={18} color="#2563EB" style={{ marginRight: 6 }} />
                  <AppText variant="subtitle2" weight="900" color="#2563EB">
                    PICK FROM QUEUE ({upcomingQueue.length})
                  </AppText>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              onPress={() => setQueueModalVisible(true)}
              style={styles.queueCountPill}
              activeOpacity={0.7}
            >
              <AppIcon name="layers" size={14} color="#2563EB" style={{ marginRight: 6 }} />
              <AppText variant="caption" weight="800" color="#2563EB">
                {upcomingQueue.length} Players Available in Queue • View List
              </AppText>
            </TouchableOpacity>
          </View>
        )}

        {/* 3. Auctioneer Call Sequence (Going Once, Going Twice, Final Call) */}
        {currentPlayer && currentBid > 0 && (
          <View style={styles.callStripCard}>
            <AppText variant="caption" weight="800" color="#64748B" style={{ marginBottom: 8 }}>
              OFFICIAL HAMMER CALL SEQUENCE
            </AppText>
            <View style={styles.callButtonsRow}>
              <TouchableOpacity
                onPress={() => setActiveCallCount(1)}
                style={[
                  styles.callPill,
                  activeCallCount === 1 && styles.callPillActive,
                ]}
                activeOpacity={0.75}
              >
                <AppText
                  variant="caption"
                  weight="900"
                  color={activeCallCount === 1 ? '#FFFFFF' : '#475569'}
                >
                  GOING ONCE 1️⃣
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveCallCount(2)}
                style={[
                  styles.callPill,
                  activeCallCount === 2 && styles.callPillActive,
                ]}
                activeOpacity={0.75}
              >
                <AppText
                  variant="caption"
                  weight="900"
                  color={activeCallCount === 2 ? '#FFFFFF' : '#475569'}
                >
                  GOING TWICE 2️⃣
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveCallCount(3)}
                style={[
                  styles.callPill,
                  activeCallCount === 3 && styles.callPillUrgent,
                ]}
                activeOpacity={0.75}
              >
                <AppText
                  variant="caption"
                  weight="900"
                  color={activeCallCount === 3 ? '#FFFFFF' : '#DC2626'}
                >
                  FINAL CALL 🚨
                </AppText>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 4. Primary Decision Gavel Actions (HAMMER SOLD vs PASS UNSOLD) */}
        <View style={styles.hammerActionsSection}>
          <TouchableOpacity
            onPress={() =>
              Alert.alert(
                'Confirm Final Hammer Sale',
                `Sell ${currentPlayer?.displayName || 'player'} to ${winningTeam} for ${formatCurrency(currentBid)}?`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'CONFIRM SOLD 🔨',
                    onPress: () => handleAction(() => hammerSold(auctionId), 'Hammer Sold'),
                  },
                ]
              )
            }
            disabled={!canHammerSold || actionLoading}
            style={[
              styles.hammerSoldBtn,
              (!canHammerSold || actionLoading) && styles.btnDisabled,
            ]}
            activeOpacity={0.85}
          >
            <View style={styles.soldIconCircle}>
              {actionLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <AppIcon name="gavel" size={24} color="#FFFFFF" />
              )}
            </View>
            <View style={styles.soldTextCol}>
              <AppText variant="h3" weight="900" color="#FFFFFF">
                HAMMER SOLD 🔨
              </AppText>
              <AppText variant="caption" weight="700" color="rgba(255, 255, 255, 0.9)">
                {canHammerSold
                  ? `Hammer to ${winningTeam} for ${formatCurrency(currentBid)}`
                  : 'Requires active player and placed bid'}
              </AppText>
            </View>
            <AppIcon name="check" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              Alert.alert(
                'Confirm Pass Unsold',
                `Pass ${currentPlayer?.displayName || 'player'} unsold into the re-entry pool?`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'PASS UNSOLD ❌',
                    style: 'destructive',
                    onPress: () => handleAction(() => hammerUnsold(auctionId), 'Hammer Unsold'),
                  },
                ]
              )
            }
            disabled={!canHammerUnsold || actionLoading}
            style={[
              styles.hammerUnsoldBtn,
              (!canHammerUnsold || actionLoading) && styles.btnDisabled,
            ]}
            activeOpacity={0.85}
          >
            <AppIcon name="x-circle" size={20} color="#DC2626" style={{ marginRight: 8 }} />
            <AppText variant="subtitle1" weight="900" color="#DC2626">
              PASS UNSOLD (RE-ENTRY POOL)
            </AppText>
          </TouchableOpacity>
        </View>

        {/* 5. Stage & Timer Control Desk */}
        <View style={styles.controlDeskCard}>
          <View style={styles.deskHeaderRow}>
            <AppIcon name="sliders" size={17} color="#2563EB" style={{ marginRight: 6 }} />
            <AppText variant="subtitle2" weight="900" color="#0F172A">
              STAGE & TIMER DESK
            </AppText>
          </View>

          <View style={styles.grid2x2}>
            {/* Call Next Player */}
            <TouchableOpacity
              onPress={() => handleAction(() => nextPlayer(auctionId), 'Call Next Player')}
              disabled={actionLoading}
              style={[styles.deskBtn, styles.deskBtnPrimary]}
              activeOpacity={0.8}
            >
              <AppIcon name="user-plus" size={18} color="#FFFFFF" />
              <AppText variant="subtitle2" weight="800" color="#FFFFFF">
                Call Next Player
              </AppText>
            </TouchableOpacity>

            {/* Reset Timer */}
            <TouchableOpacity
              onPress={() => handleAction(() => resetTimer(auctionId), 'Reset Timer')}
              disabled={actionLoading}
              style={[styles.deskBtn, styles.deskBtnOutline]}
              activeOpacity={0.8}
            >
              <AppIcon name="refresh-cw" size={18} color="#2563EB" />
              <AppText variant="subtitle2" weight="800" color="#2563EB">
                Reset Timer
              </AppText>
            </TouchableOpacity>
          </View>

          <View style={styles.grid2x2}>
            {/* Pause / Resume Auction */}
            <TouchableOpacity
              onPress={() =>
                handleAction(
                  () => (isTimerPaused ? resumeAuction(auctionId) : pauseAuction(auctionId)),
                  isTimerPaused ? 'Resume Auction' : 'Pause Auction'
                )
              }
              disabled={actionLoading}
              style={[
                styles.deskBtn,
                isTimerPaused ? styles.deskBtnResume : styles.deskBtnPause,
              ]}
              activeOpacity={0.8}
            >
              <AppIcon
                name={isTimerPaused ? 'play' : 'pause'}
                size={18}
                color={isTimerPaused ? '#FFFFFF' : '#475569'}
              />
              <AppText
                variant="subtitle2"
                weight="800"
                color={isTimerPaused ? '#FFFFFF' : '#475569'}
              >
                {isTimerPaused ? 'Resume Stage' : 'Pause Stage'}
              </AppText>
            </TouchableOpacity>

            {/* Queue Picker Drawer Trigger */}
            <TouchableOpacity
              onPress={() => setQueueModalVisible(true)}
              style={[styles.deskBtn, styles.deskBtnOutline]}
              activeOpacity={0.8}
            >
              <AppIcon name="users" size={18} color="#2563EB" />
              <AppText variant="subtitle2" weight="800" color="#2563EB">
                Queue ({upcomingQueue.length})
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Jump to Full Arena View */}
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('LiveAuctionArena', {
                auctionId,
                title: liveState?.auctionName || auctionTitle,
              })
            }
            style={styles.fullArenaBtn}
            activeOpacity={0.8}
          >
            <AppIcon name="external-link" size={16} color="#2563EB" style={{ marginRight: 6 }} />
            <AppText variant="subtitle2" weight="800" color="#2563EB">
              Open Full Live Auction Arena Screen
            </AppText>
          </TouchableOpacity>
        </View>

        {/* 6. Live Bids Monitor Strip */}
        <View style={styles.recentBidsCard}>
          <View style={styles.recentBidsHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AppIcon name="activity" size={16} color="#2563EB" style={{ marginRight: 6 }} />
              <AppText variant="subtitle2" weight="800" color="#0F172A">
                Live Gavel Bid Feed
              </AppText>
            </View>
            <AppText variant="caption" color="#64748B">
              {recentBids.length} Offers Logged
            </AppText>
          </View>

          {recentBids.length > 0 ? (
            recentBids.slice(0, 6).map((bid, idx) => (
              <View
                key={bid.id || `${bid.teamId}-${bid.bidAmount}-${idx}`}
                style={[
                  styles.bidFeedRow,
                  idx === 0 && styles.bidFeedRowTop,
                ]}
              >
                <View style={styles.feedTeamCol}>
                  <AppText variant="body2" weight="800" color="#0F172A">
                    {bid.teamName || 'Franchise'}
                  </AppText>
                  <AppText variant="caption" color="#64748B">
                    {bid.bidTime ? new Date(bid.bidTime).toLocaleTimeString() : 'Recent'}
                  </AppText>
                </View>

                <View style={styles.feedAmountCol}>
                  <AppText
                    variant="subtitle1"
                    weight="900"
                    color={idx === 0 ? '#2563EB' : '#0F172A'}
                  >
                    {formatCurrency(bid.bidAmount)}
                  </AppText>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyBidFeed}>
              <AppText variant="caption" color="#94A3B8">
                No active bids recorded in this round yet.
              </AppText>
            </View>
          )}
        </View>
      </ScrollView>

      {/* 7. Upcoming Queue Modal */}
      <Modal
        visible={queueModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setQueueModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <AppText variant="subtitle1" weight="900" color="#0F172A">
                  Upcoming Auction Queue
                </AppText>
                <AppText variant="caption" color="#64748B">
                  {upcomingQueue.length} Players ready for stage
                </AppText>
              </View>
              <TouchableOpacity
                onPress={() => setQueueModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <AppIcon name="x" size={20} color="#0F172A" />
              </TouchableOpacity>
            </View>

            {upcomingQueue.length === 0 ? (
              <View style={styles.emptyQueueBox}>
                <AppIcon name="users" size={36} color="#94A3B8" />
                <AppText variant="body2" color="#64748B" style={{ marginTop: 8 }}>
                  No more players queued for this auction.
                </AppText>
              </View>
            ) : (
              <FlatList
                data={upcomingQueue}
                keyExtractor={(item) => item.id?.toString() || item.playerId?.toString()}
                renderItem={renderQueueItem}
                contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
              />
            )}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  headerTitleWrap: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerRightBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  mainScroll: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },

  // Spotlight Card
  spotlightCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: '#93C5FD',
    ...shadows.sm,
  },
  spotlightHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  hammerTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  playerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  playerTextCol: {
    flex: 1,
    marginRight: spacing.sm,
  },
  playerName: {
    letterSpacing: -0.5,
    marginBottom: 2,
  },
  timerWrap: {
    alignItems: 'flex-end',
  },
  priceStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: spacing.md,
  },
  priceBox: {
    flex: 1,
    alignItems: 'center',
  },
  priceBoxCenter: {
    flex: 1.6,
    alignItems: 'center',
  },
  bigBidText: {
    fontSize: 22,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  priceDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E2E8F0',
  },
  winningTeamBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  teamLeadingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  teamIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  leadingBidBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },

  // Empty State Card
  emptyStageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.sm,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptySubtitle: {
    marginTop: 6,
    marginBottom: spacing.md,
    maxWidth: 320,
    lineHeight: 20,
  },
  emptyActionsRow: {
    width: '100%',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 12,
  },
  emptyActionBtnPrimary: {
    backgroundColor: '#2563EB',
  },
  emptyActionBtnOutline: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  queueCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  // Call Sequence Strip
  callStripCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.sm,
  },
  callButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  callPill: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  callPillActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  callPillUrgent: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },

  // Hammer Buttons
  hammerActionsSection: {
    gap: spacing.sm,
  },
  hammerSoldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 18,
    padding: spacing.md,
    ...shadows.md,
  },
  soldIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  soldTextCol: {
    flex: 1,
  },
  hammerUnsoldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  btnDisabled: {
    opacity: 0.45,
  },

  // Stage Desk
  controlDeskCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: spacing.sm,
    ...shadows.sm,
  },
  deskHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  grid2x2: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  deskBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  deskBtnPrimary: {
    backgroundColor: '#2563EB',
  },
  deskBtnOutline: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  deskBtnPause: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  deskBtnResume: {
    backgroundColor: '#2563EB',
  },
  fullArenaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginTop: 4,
  },

  // Bid Feed
  recentBidsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.sm,
  },
  recentBidsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  bidFeedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  bidFeedRowTop: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  feedTeamCol: {
    flex: 1,
  },
  feedAmountCol: {
    alignItems: 'flex-end',
  },
  emptyBidFeed: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '75%',
    paddingBottom: spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  queueItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  queueOrderBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  emptyQueueBox: {
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
