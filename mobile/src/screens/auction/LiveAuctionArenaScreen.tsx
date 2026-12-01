import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Modal,
  RefreshControl,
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
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppModal,
} from '../../components';
import { useAuction } from '../../store/AuctionContext';
import { useAuth } from '../../store/AuthContext';
import { useTheme } from '../../store/ThemeContext';
import { useDialog } from '../../store/DialogContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { formatCurrency, formatFullCurrency } from '../../utils/currencyFormatter';
import {
  PLAYER_TYPE_CONFIG,
  BATTING_STYLE_LABELS,
  BOWLING_STYLE_LABELS,
} from '../../constants/cricketConstants';
import { PlayerType, BattingStyle, BowlingStyle, AuctionStatus, Auction } from '../../types';
import { auctionService } from '../../services/api/auctionService';
import { storageService } from '../../services/storage/storageService';

export const LiveAuctionArenaScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialAuctionId = route.params?.auctionId ? Number(route.params.auctionId) : 0;
  const initialTitle = route.params?.title || 'Live Auction Arena';

  const [currentAuctionId, setCurrentAuctionId] = useState<number>(initialAuctionId);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loadingAuctions, setLoadingAuctions] = useState<boolean>(true);
  const [auctionSelectorVisible, setAuctionSelectorVisible] = useState<boolean>(false);
  const [auctioneerActionLoading, setAuctioneerActionLoading] = useState<string | null>(null);

  const { user, isAuctioneer, isAdmin, isSuperAdmin, isTeamManager, isViewer } = useAuth();
  const { colors, isDark } = useTheme();
  const { showSuccess, showError, showToast } = useDialog();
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
    startAuction,
    refreshLiveState,
  } = useAuction();

  const [refreshing, setRefreshing] = useState(false);
  const isRefreshingRef = useRef(false);

  const handleManualRefresh = useCallback(async (isSilent = false) => {
    if (isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    if (!isSilent) setRefreshing(true);
    try {
      const tasks: Promise<any>[] = [];
      const targetAuctionId = currentAuctionId > 0 ? currentAuctionId : (liveState?.auctionId || 0);
      if (targetAuctionId > 0) {
        tasks.push(refreshLiveState(targetAuctionId));
      }
      tasks.push(
        auctionService.getAuctions().then((res) => {
          if (res.success && res.data) {
            const list: Auction[] = Array.isArray(res.data) ? res.data : (res.data as any)?.data || [];
            setAuctions(list);
          }
        }).catch(() => {})
      );
      await Promise.all(tasks);
    } catch (err) {
      console.warn('Error during manual refresh:', err);
    } finally {
      isRefreshingRef.current = false;
      if (!isSilent) setRefreshing(false);
    }
  }, [currentAuctionId, liveState?.auctionId, refreshLiveState]);

  const [queueModalVisible, setQueueModalVisible] = useState(false);
  const [biddingLoading, setBiddingLoading] = useState(false);
  const [customBidAmount, setCustomBidAmount] = useState('');

  // 1. Fetch available auctions & auto-detect Live Auction (Exact parity with web useAuctionStatus)
  useEffect(() => {
    let isMounted = true;
    const fetchAuctions = async () => {
      try {
        setLoadingAuctions(true);
        const res = await auctionService.getAuctions();
        if (isMounted && res.success && res.data) {
          const list: Auction[] = Array.isArray(res.data) ? res.data : (res.data as any)?.data || [];
          setAuctions(list);

          // Find live or active auction
          const liveAuction = list.find(
            (a: Auction) => (a as any).isDeleted !== true && ((a.status as any) === 6 || (a.status as any) === 'Live' || a.status === AuctionStatus.Live)
          );
          const scheduledOrActive = list.find(
            (a: Auction) => (a as any).isDeleted !== true && a.status !== AuctionStatus.Completed && (a.status as any) !== 8 && (a.status as any) !== 'Completed'
          );
          const target = liveAuction || (currentAuctionId > 0 && list.find(a => a.id === currentAuctionId)) || scheduledOrActive || list[0];

          // If currentAuctionId is 0 or if the passed auction is not live while another auction IS live, switch to live auction!
          const isPassedAuctionLive = list.some(a => a.id === currentAuctionId && ((a.status as any) === 6 || (a.status as any) === 'Live' || a.status === AuctionStatus.Live));
          if (!currentAuctionId || (liveAuction && currentAuctionId !== liveAuction.id && !isPassedAuctionLive)) {
            if (target) {
              setCurrentAuctionId(target.id);
            }
          }
        }
      } catch (err) {
        console.warn('Failed to fetch auctions in LiveAuctionArena:', err);
      } finally {
        if (isMounted) setLoadingAuctions(false);
      }
    };

    fetchAuctions();
    return () => { isMounted = false; };
  }, []);

  // 2. Find franchise info (matching teamId, teamName, ownerEmail, ownerName - exact web-parity)
  const rawTeamsList = (liveState?.allTeams || liveState?.teamPurses || []) as any[];
  const teamsList = useMemo(() => {
    return rawTeamsList.filter((t: any) => t.status === undefined || t.status === true || t.status === 1 || t.status === 'Approved');
  }, [rawTeamsList]);

  const [manualTeamId, setManualTeamId] = useState<number | null>(null);
  const [franchisePickerVisible, setFranchisePickerVisible] = useState<boolean>(false);

  // Restore saved manual franchise choice (exact web-parity)
  useEffect(() => {
    let active = true;
    const loadSavedFranchise = async () => {
      if (currentAuctionId && user?.id) {
        const saved = await storageService.getSelectedFranchise(currentAuctionId, user.id);
        if (active && saved) {
          setManualTeamId(saved);
        }
      }
    };
    loadSavedFranchise();
    return () => { active = false; };
  }, [currentAuctionId, user?.id]);

  const handleSelectFranchise = async (tid: number | null) => {
    setManualTeamId(tid);
    setFranchisePickerVisible(false);
    if (currentAuctionId && user?.id) {
      await storageService.setSelectedFranchise(currentAuctionId, user.id, tid);
    }
  };

  const autoMatchedFranchise = useMemo(() => {
    if (!user) return null;

    const norm = (s?: string | null) => (s || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
    const userFullName = norm(user.fullName);
    const userUsername = norm(user.username);
    const userEmail = norm(user.email);
    const userEmailPrefix = norm(user.email ? user.email.split('@')[0] : '');
    const userTeamName = norm((user as any).teamName);
    const userTeamId = user.teamId ? Number(user.teamId) : null;

    return teamsList.find((t: any) => {
      const tid = Number(t.teamId || t.id);
      if (userTeamId && tid === userTeamId) return true;

      const teamName = norm(t.teamName);
      const shortCode = norm(t.shortCode);
      const ownerName = norm(t.ownerName);
      const managerName = norm(t.managerName);
      const ownerEmail = norm(t.ownerEmail);

      if (userTeamName && (teamName === userTeamName || shortCode === userTeamName)) return true;
      if (ownerEmail && userEmail && ownerEmail === userEmail) return true;
      if (ownerName && (ownerName === userFullName || ownerName === userUsername || ownerName === userEmailPrefix)) return true;
      if (managerName && (managerName === userFullName || managerName === userUsername || managerName === userEmailPrefix)) return true;

      if (ownerName && userFullName && (userFullName.includes(ownerName) || ownerName.includes(userFullName))) return true;
      if (managerName && userFullName && (userFullName.includes(managerName) || managerName.includes(userFullName))) return true;
      if (ownerName && userUsername && (userUsername.includes(ownerName) || ownerName.includes(userUsername))) return true;
      if (managerName && userUsername && (userUsername.includes(managerName) || managerName.includes(userUsername))) return true;

      return false;
    }) || null;
  }, [teamsList, user]);

  // ONLY verified Franchise Managers (isTeamManager === true) can bid for their approved franchise
  // Matches web LiveBidPanel: auto-matched legitimate franchise is prioritized FIRST.
  // manualTeamId is only a fallback when auto-matching is not found.
  const currentTeamSummary = useMemo(() => {
    if (autoMatchedFranchise) return autoMatchedFranchise;
    if (manualTeamId) {
      const manualMatch = teamsList.find((t: any) => Number(t.teamId || t.id) === manualTeamId);
      if (manualMatch) return manualMatch;
    }
    return null;
  }, [autoMatchedFranchise, manualTeamId, teamsList]);

  const currentTeamId = !isViewer && currentTeamSummary ? Number(currentTeamSummary.teamId || currentTeamSummary.id) : null;
  const canBid = !isViewer && (isTeamManager || Boolean(currentTeamSummary));

  // 3. Connect to SignalR Room & Join Auction
  useEffect(() => {
    if (currentAuctionId > 0) {
      joinAuctionRoom(currentAuctionId, currentTeamId || undefined);
    }
    return () => {
      leaveAuctionRoom();
    };
  }, [currentAuctionId, currentTeamId, joinAuctionRoom, leaveAuctionRoom]);

  // Screen-level automatic 5-second refresh cycle for all auction data (silent background sync)
  useEffect(() => {
    const targetId = currentAuctionId > 0 ? currentAuctionId : (liveState?.auctionId || 0);
    if (targetId <= 0) return;
    const interval = setInterval(() => {
      handleManualRefresh(true);
    }, 5000);
    return () => clearInterval(interval);
  }, [currentAuctionId, liveState?.auctionId, handleManualRefresh]);

  const currentAuctionItem = auctions.find(a => a.id === currentAuctionId);
  const auctionTitle = liveState?.auctionName || currentAuctionItem?.name || initialTitle;
  const currentStatus = liveState?.status ?? currentAuctionItem?.status;

  const isAuctionLive = Boolean(
    (currentStatus as any) === 6 ||
    (currentStatus as any) === 'Live' ||
    currentStatus === AuctionStatus.Live
  );
  const isAuctionPaused = Boolean(
    (currentStatus as any) === 7 ||
    (currentStatus as any) === 'Paused' ||
    currentStatus === AuctionStatus.Paused
  );
  const isAuctionCompleted = Boolean(
    (currentStatus as any) === 8 ||
    (currentStatus as any) === 'Completed' ||
    currentStatus === AuctionStatus.Completed
  );

  const currentPlayer = liveState?.currentPlayer;
  const currentRegistration = liveState?.currentRegistration || liveState?.currentPlayerRegistration;
  const currentBid = Number(liveState?.currentBid || 0);
  const basePrice = Number(liveState?.basePrice || currentRegistration?.basePrice || 0);
  const currentPrice = liveState?.currentWinningTeamId
    ? Number(liveState.currentBid || 0)
    : (basePrice > 0 ? basePrice : Number(liveState?.currentBid || 0));

  const winningTeamName = liveState?.currentWinningTeamName || 'None';
  const isBiddingOpen = liveState?.isBiddingOpen !== false && !!currentPlayer;

  const winningTeamId = Number(
    liveState?.currentWinningTeamId ??
    (liveState as any)?.CurrentWinningTeamId ??
    0
  );

  const isWinning = Boolean(
    currentTeamId &&
    winningTeamId > 0 &&
    winningTeamId === currentTeamId
  );

  // Exact Web-Parity Dynamic Increment Ladder & Auction Rules
  const getDynamicIncrement = (val: number) => {
    const customTiers = (liveState as any)?.auctionRule?.bidIncrementRules || (liveState as any)?.bidIncrementRules;
    if (Array.isArray(customTiers) && customTiers.length > 0) {
      const match = customTiers.find((t: any) => val >= Number(t.minPrice) && val < Number(t.maxPrice));
      if (match && Number(match.incrementAmount) > 0) return Number(match.incrementAmount);
      const sorted = [...customTiers].sort((a: any, b: any) => Number(b.minPrice) - Number(a.minPrice));
      if (sorted[0] && val >= Number(sorted[0].minPrice) && Number(sorted[0].incrementAmount) > 0) {
        return Number(sorted[0].incrementAmount);
      }
    }

    if (val < 5000) return 500;              // < ₹5,000 => +₹500
    if (val < 25000) return 1000;            // ₹5k - ₹25k => +₹1,000
    if (val < 50000) return 2500;            // ₹25k - ₹50k => +₹2,500
    if (val < 100000) return 5000;           // ₹50k - ₹1 Lakh => +₹5,000
    if (val < 500000) return 10000;          // ₹1 Lakh - ₹5 Lakh => +₹10,000
    if (val < 2000000) return 25000;         // ₹5 Lakh - ₹20 Lakh => +₹25,000
    if (val < 5000000) return 50000;         // ₹20 Lakh - ₹50 Lakh => +₹50,000
    if (val < 10000000) return 100000;       // ₹50 Lakh - 1 Cr => +₹1 Lakh
    if (val < 50000000) return 500000;       // 1-5 Cr => +5 Lakh
    return 1000000;                          // 5+ Cr => +10 Lakh
  };

  const increment = getDynamicIncrement(currentPrice);
  const calculatedNext = liveState?.currentWinningTeamId ? (currentPrice + increment) : currentPrice;
  const nextMinBid = (liveState?.currentWinningTeamId && liveState?.nextValidBid && liveState.nextValidBid >= calculatedNext)
    ? liveState.nextValidBid
    : calculatedNext;

  const quickBidOptions = (() => {
    if (liveState?.quickBidOptions && liveState.quickBidOptions.length > 0) {
      return liveState.quickBidOptions.map(Number);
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

  // Official Auctioneer Quick Actions
  const handleAuctioneerAction = async (actionLabel: string, actionFn: () => Promise<boolean | any>) => {
    setAuctioneerActionLoading(actionLabel);
    try {
      const ok = await actionFn();
      if (ok) {
        showToast(`${actionLabel} completed ⚡`);
      } else {
        showError(`Could not perform ${actionLabel}. Please check auction state.`);
      }
    } catch (err: any) {
      showError(err?.message || `Failed to perform ${actionLabel}`);
    } finally {
      setAuctioneerActionLoading(null);
    }
  };

  // Place Bids (Strictly restricted to approved franchise team managers; admins/superadmins conduct only; players/viewers spectate)
  const handleQuickBid = async (targetBidAmount: number) => {
    if (isViewer) {
      showError('You are currently viewing in spectator mode. Bidding is reserved exclusively for registered franchise managers.', 'Spectator Mode');
      return;
    }

    if (!currentPlayer?.id) {
      showError('There is no active player on the spotlight floor.', 'No Player on Stage');
      return;
    }

    if (!canBid) {
      showError(
        'Real-time bidding is reserved exclusively for registered Franchise Team Managers. Superadmins and Auctioneers conduct the auction floor using Sold/Unsold hammer controls.',
        'Bidding Restricted'
      );
      return;
    }

    const biddingTeamId = (user?.teamId && Number(user.teamId) > 0)
      ? Number(user.teamId)
      : currentTeamId;
    if (!biddingTeamId) {
      showError('Please select your approved franchise in this tournament to place bids.', 'Select Franchise');
      setFranchisePickerVisible(true);
      return;
    }

    if (isWinning) {
      showError('Your team already holds the highest bid for this player. Awaiting counter-bids or the hammer.', 'Highest Bidder');
      return;
    }

    // Verify franchise purse
    if (currentTeamSummary && Number(currentTeamSummary.currentPurse) < targetBidAmount) {
      showError(
        `Franchise purse (${formatCurrency(currentTeamSummary.currentPurse)}) cannot cover bid of ${formatCurrency(targetBidAmount)}.`,
        'Insufficient Purse'
      );
      return;
    }

    setBiddingLoading(true);
    try {
      const res = await placeQuickBid(currentAuctionId, currentPlayer.id, targetBidAmount, biddingTeamId);
      if (res.success) {
        showSuccess(`Bid placed: ${formatCurrency(targetBidAmount)}`, 'Bid Submitted! ⚡');
      } else {
        const errorStr = (
          (res.message || '') + ' ' + (Array.isArray(res.errors) ? res.errors.join(' ') : String(res.errors || ''))
        ).toLowerCase();

        const isNotifDup =
          errorStr.includes('notification') ||
          errorStr.includes('11000') ||
          errorStr.includes('duplicatekey') ||
          errorStr.includes('_id_');

        const isAlreadyHighest =
          errorStr.includes('already holds the highest bid') ||
          errorStr.includes('highest bid');

        if (isNotifDup || isAlreadyHighest) {
          showSuccess(`Bid placed: ${formatCurrency(targetBidAmount)}`, 'Bid Submitted! ⚡');
        } else {
          const errorMsg = (res.errors && res.errors.length > 0)
            ? (Array.isArray(res.errors) ? res.errors.join('. ') : String(res.errors))
            : (res.message || 'Your bid could not be placed. Please check room status.');
          showError(errorMsg, 'Bid Rejected');
          console.log('[Bid Debug]', { currentAuctionId, currentPlayerId: currentPlayer?.id, targetBidAmount, biddingTeamId, res });
        }
      }
    } catch (err: any) {
      showError(err?.message || 'Network error placing bid', 'Bidding Error');
    } finally {
      setBiddingLoading(false);
    }
  };

  const handleCustomBidSubmit = async () => {
    if (isViewer) {
      showError('You are currently viewing in spectator mode. Bidding is reserved exclusively for registered franchise managers.', 'Spectator Mode');
      return;
    }
    const parsed = parseFloat(customBidAmount.replace(/,/g, ''));
    if (isNaN(parsed) || parsed < nextMinBid) {
      showError(`Minimum bid must be at least ${formatCurrency(nextMinBid)}`, 'Invalid Amount');
      return;
    }
    await handleQuickBid(parsed);
    setCustomBidAmount('');
  };

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      {/* Top Header with Auction Switcher Pill & Live Indicator */}
      <AppHeader
        title={auctionTitle}
        subtitle={
          isAuctionLive
            ? '🔴 LIVE AUCTION ARENA'
            : isAuctionPaused
            ? '⏸ AUCTION PAUSED'
            : isAuctionCompleted
            ? '✅ AUCTION COMPLETED'
            : '📅 AUCTION STANDBY'
        }
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <View style={styles.headerRight}>
            <View style={[styles.liveDot, { backgroundColor: isConnected ? colors.success : colors.danger }]} />
            <TouchableOpacity
              onPress={() => setAuctionSelectorVisible(true)}
              style={[styles.switcherHeaderBtn, { backgroundColor: colors.surface, borderColor: colors.gold }]}
              activeOpacity={0.8}
            >
              <AppText variant="caption" weight="800" color={colors.gold} style={{ fontSize: 11 }}>
                Switch ▾
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleManualRefresh(false)}
              style={[
                styles.refreshHeaderBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              activeOpacity={0.8}
            >
              <AppIcon
                name="refresh-cw"
                size={13}
                color={colors.gold || colors.textPrimary}
              />
              <AppText
                variant="caption"
                weight="800"
                color={colors.gold || colors.textPrimary}
                style={{ fontSize: 11 }}
              >
                {refreshing ? 'Updating...' : 'Refresh'}
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setQueueModalVisible(true)}
              style={[styles.queueBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              activeOpacity={0.8}
            >
              <AppIcon name="users" size={17} color={colors.textPrimary} />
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
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleManualRefresh}
              colors={[colors.gold, '#2563EB']}
              tintColor={colors.gold}
            />
          }
        >
          {/* Integrated Auctioneer Action Strip (Admins, SuperAdmin, Auctioneers) */}
          {(isAdmin || isSuperAdmin || isAuctioneer) && (
            <View style={[styles.auctioneerBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.auctioneerBarHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <AppIcon name="shield" size={15} color={colors.gold} />
                  <AppText variant="caption" weight="900" color={colors.textPrimary}>
                    AUCTIONEER DESK CONTROLS
                  </AppText>
                </View>
                <TouchableOpacity
                  onPress={() => navigation.navigate('AuctioneerConsole', { auctionId: currentAuctionId, title: auctionTitle })}
                  activeOpacity={0.8}
                  style={styles.fullDeskLink}
                >
                  <AppText variant="caption" weight="800" color="#2563EB" style={{ fontSize: 11 }}>
                    Full Console ↗
                  </AppText>
                </TouchableOpacity>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.controlPillScroll}>
                {!isAuctionLive ? (
                  <TouchableOpacity
                    style={[styles.controlPill, { backgroundColor: colors.success }]}
                    onPress={() => handleAuctioneerAction('Start Auction', () => startAuction(currentAuctionId))}
                    disabled={!!auctioneerActionLoading}
                  >
                    <AppIcon name="play" size={13} color="#FFFFFF" />
                    <AppText variant="caption" weight="900" color="#FFFFFF">
                      START AUCTION
                    </AppText>
                  </TouchableOpacity>
                ) : isAuctionPaused ? (
                  <TouchableOpacity
                    style={[styles.controlPill, { backgroundColor: colors.success }]}
                    onPress={() => handleAuctioneerAction('Resume Auction', () => resumeAuction(currentAuctionId))}
                    disabled={!!auctioneerActionLoading}
                  >
                    <AppIcon name="play" size={13} color="#FFFFFF" />
                    <AppText variant="caption" weight="900" color="#FFFFFF">
                      RESUME
                    </AppText>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.controlPill, { backgroundColor: colors.warning }]}
                    onPress={() => handleAuctioneerAction('Pause Auction', () => pauseAuction(currentAuctionId))}
                    disabled={!!auctioneerActionLoading}
                  >
                    <AppIcon name="pause" size={13} color="#070C18" />
                    <AppText variant="caption" weight="900" color="#070C18">
                      PAUSE
                    </AppText>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.controlPill, { backgroundColor: '#2563EB' }]}
                  onPress={() => handleAuctioneerAction('Next Player', () => nextPlayer(currentAuctionId))}
                  disabled={!!auctioneerActionLoading}
                >
                  <AppIcon name="chevron-right" size={14} color="#FFFFFF" />
                  <AppText variant="caption" weight="900" color="#FFFFFF">
                    NEXT PLAYER
                  </AppText>
                </TouchableOpacity>

                {currentPlayer && (
                  <>
                    <TouchableOpacity
                      style={[
                        styles.controlPill,
                        {
                          backgroundColor: liveState?.currentWinningTeamId ? colors.gold : colors.backgroundSecondary,
                          opacity: liveState?.currentWinningTeamId ? 1 : 0.6,
                        },
                      ]}
                      onPress={() => handleAuctioneerAction('Hammer Sold', () => hammerSold(currentAuctionId))}
                      disabled={!!auctioneerActionLoading || !liveState?.currentWinningTeamId}
                    >
                      <AppIcon name="award" size={13} color={liveState?.currentWinningTeamId ? '#070C18' : colors.textSecondary} />
                      <AppText variant="caption" weight="900" color={liveState?.currentWinningTeamId ? '#070C18' : colors.textSecondary}>
                        HAMMER SOLD
                      </AppText>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.controlPill, { backgroundColor: colors.danger }]}
                      onPress={() => handleAuctioneerAction('Hammer Unsold', () => hammerUnsold(currentAuctionId))}
                      disabled={!!auctioneerActionLoading}
                    >
                      <AppIcon name="x-circle" size={13} color="#FFFFFF" />
                      <AppText variant="caption" weight="900" color="#FFFFFF">
                        UNSOLD
                      </AppText>
                    </TouchableOpacity>
                  </>
                )}
              </ScrollView>
            </View>
          )}

          {/* Main Stage: Player Spotlight Card OR Idle Standby */}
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
                  <AppText variant="subtitle1" weight="800" color={colors.gold}>
                    {currentPlayer.careerStats?.runs ?? 0}
                  </AppText>
                </View>
                <View style={styles.statCol}>
                  <AppText variant="caption" color={colors.textSecondary} weight="700">WICKETS</AppText>
                  <AppText variant="subtitle1" weight="800" color={colors.accent}>
                    {currentPlayer.careerStats?.wickets ?? 0}
                  </AppText>
                </View>
                <View style={styles.statCol}>
                  <AppText variant="caption" color={colors.textSecondary} weight="700">STRIKE RATE</AppText>
                  <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                    {currentPlayer.careerStats?.strikeRate ? Number(currentPlayer.careerStats.strikeRate).toFixed(1) : (currentPlayer.careerStats as any)?.battingStrikeRate ? Number((currentPlayer.careerStats as any).battingStrikeRate).toFixed(1) : '—'}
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
                  colors={isAuctionCompleted ? ['#059669', '#10B981'] : colors.gradientGold}
                  borderRadius={borderRadius.round}
                  style={styles.waitingIconCircle}
                >
                  <AppIcon name={isAuctionCompleted ? 'award' : 'gavel'} size={36} color="#070C18" />
                </AppGradient>

                <AppText variant="h3" weight="800" color={colors.textPrimary} align="center">
                  {isAuctionCompleted ? 'AUCTION CONCLUDED' : isAuctionLive ? 'Stage Standing By — Call Next Player' : 'Auction Floor Standing By'}
                </AppText>
                <AppText variant="body2" color={colors.textSecondary} align="center" style={styles.waitingDesc}>
                  {isAuctionCompleted
                    ? 'All scheduled players for this auction have been auctioned to franchise rosters!'
                    : isAuctionLive
                    ? 'The auction floor is active and awaiting the next queued lot. Call next player to resume bidding.'
                    : 'The official bidding session is scheduled. The auctioneer will bring the first lot to stage shortly.'}
                </AppText>

                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: spacing.md }}>
                  <Badge
                    label={upcomingQueue.length > 0 ? `${upcomingQueue.length} Players in Queue` : 'Queue Empty'}
                    color={colors.accent}
                    bgColor={colors.accentMuted}
                    size="md"
                  />
                  <TouchableOpacity
                    onPress={() => setAuctionSelectorVisible(true)}
                    style={[styles.switchArenaBadge, { borderColor: colors.gold }]}
                  >
                    <AppText variant="caption" weight="800" color={colors.gold}>
                      Switch Tournament ▾
                    </AppText>
                  </TouchableOpacity>
                </View>

                {/* Prominent Call to Action for Admin / Auctioneer when floor is idle */}
                {(isAdmin || isSuperAdmin || isAuctioneer) && (
                  <View style={{ width: '100%', gap: 10, marginTop: spacing.xs }}>
                    {!isAuctionLive ? (
                      <AppButton
                        title="START AUCTION SESSION ▶"
                        variant="primary"
                        size="md"
                        loading={!!auctioneerActionLoading}
                        onPress={() => handleAuctioneerAction('Start Auction', () => startAuction(currentAuctionId))}
                        leftIcon="play"
                      />
                    ) : (
                      <AppButton
                        title="CALL NEXT PLAYER TO STAGE ⚡"
                        variant="primary"
                        size="md"
                        loading={!!auctioneerActionLoading}
                        onPress={() => handleAuctioneerAction('Next Player', () => nextPlayer(currentAuctionId))}
                        leftIcon="chevron-right"
                      />
                    )}
                  </View>
                )}
              </View>
            </AppCard>
          )}

          {/* Bidding Desk / Franchise Bidding Actions */}
          <View style={styles.bidActionsSection}>
            {isViewer ? (
              /* Player / Spectator Live Stream Banner: Players can see live bidding stream but cannot bid */
              <View style={[styles.infoBanner, { backgroundColor: colors.surface, borderColor: '#2563EB', borderWidth: 1.5, padding: spacing.md, borderRadius: 16 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' }}>
                    <AppIcon name="eye" size={18} color="#2563EB" />
                  </View>
                  <AppText variant="subtitle1" color={colors.textPrimary} weight="900">
                    Live Spectator Mode
                  </AppText>
                </View>
                <AppText variant="caption" color={colors.textSecondary} align="center" style={{ marginTop: 8, lineHeight: 18 }}>
                  You are watching the live auction for <AppText weight="900" color="#2563EB">{auctionTitle}</AppText> in real-time. Player lots, hammer countdown, and franchise bid increments update live below. Only registered franchise team managers can place bids.
                </AppText>
              </View>
            ) : canBid && currentTeamSummary ? (
              <View style={[styles.biddingConsoleCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {/* 1. Franchise Hero Banner */}
                <View style={[styles.franchiseConsoleHeader, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                  <View style={styles.franchiseHeaderLeft}>
                    <View style={styles.franchiseBadgeRow}>
                      <View style={[styles.franchiseDot, { backgroundColor: colors.success }]} />
                      <AppText variant="caption" color={colors.textSecondary} weight="800" style={styles.franchiseLabel}>
                        YOUR FRANCHISE DESK
                      </AppText>
                      <TouchableOpacity
                        onPress={() => setFranchisePickerVisible(true)}
                        activeOpacity={0.7}
                        style={[styles.switchFranchisePill, { backgroundColor: colors.gold + '20', borderColor: colors.gold }]}
                      >
                        <AppIcon name="refresh-cw" size={10} color={colors.gold} />
                        <AppText variant="caption" color={colors.gold} weight="900" style={{ fontSize: 10, marginLeft: 3 }}>
                          Switch
                        </AppText>
                      </TouchableOpacity>
                    </View>
                    <AppText variant="h4" color={colors.textPrimary} weight="900" numberOfLines={1} style={{ marginTop: 2 }}>
                      {currentTeamSummary.teamName} {currentTeamSummary.shortCode ? `(${currentTeamSummary.shortCode})` : ''}
                    </AppText>
                  </View>

                  <View style={styles.franchiseHeaderRight}>
                    <AppText variant="caption" color={colors.textSecondary} weight="700">
                      PURSE AVAILABLE
                    </AppText>
                    <AppText variant="subtitle1" color={colors.success} weight="900">
                      {formatCurrency(currentTeamSummary.currentPurse)}
                    </AppText>
                  </View>
                </View>

                {/* 2. Winning Status or Active Floor Controls */}
                {isWinning ? (
                  <View style={[styles.winningBannerModern, { backgroundColor: colors.success + '15', borderColor: colors.success }]}>
                    <View style={styles.winningBadgeCircle}>
                      <AppIcon name="award" size={24} color={colors.success} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <AppText variant="subtitle2" color={colors.success} weight="900">
                        YOU HOLD THE HIGHEST BID! 🏆
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                        Current offer of {formatCurrency(currentPrice)} is currently in the lead. Waiting for rival franchises or auction hammer down.
                      </AppText>
                    </View>
                  </View>
                ) : (
                  <View style={styles.bidControlsBody}>
                    {/* Ladder Step Indicator */}
                    <View style={styles.incrementRowHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <AppIcon name="trending-up" size={14} color={colors.gold} />
                        <AppText variant="caption" color={colors.textPrimary} weight="800">
                          BIDDING FLOOR INCREMENTS
                        </AppText>
                      </View>
                      <View style={[styles.stepPill, { backgroundColor: colors.surfaceHighlight || colors.backgroundSecondary, borderColor: colors.border }]}>
                        <AppText variant="caption" color={colors.gold} weight="800">
                          Step: +{formatCurrency(increment)}
                        </AppText>
                      </View>
                    </View>

                    {/* Insufficient Purse Warning */}
                    {currentTeamSummary.currentPurse < nextMinBid && (
                      <View style={[styles.insufficientBannerModern, { backgroundColor: colors.danger + '15', borderColor: colors.danger }]}>
                        <AppIcon name="alert-triangle" size={18} color={colors.danger} />
                        <AppText variant="caption" color={colors.danger} weight="800" style={{ flex: 1, marginLeft: 8 }}>
                          Your remaining purse ({formatCurrency(currentTeamSummary.currentPurse)}) is below the minimum required bid of {formatCurrency(nextMinBid)}.
                        </AppText>
                      </View>
                    )}

                    {/* Quick Bid Chips Grid */}
                    <View style={styles.modernBidGrid}>
                      {quickBidOptions.map((opt, i) => {
                        const isAffordable = currentTeamSummary.currentPurse >= opt;
                        const isNextMin = opt === nextMinBid;
                        return (
                          <TouchableOpacity
                            key={opt}
                            onPress={() => handleQuickBid(opt)}
                            disabled={biddingLoading || !isAffordable || !isBiddingOpen}
                            activeOpacity={0.8}
                            style={[
                              styles.modernBidChip,
                              {
                                backgroundColor: isNextMin ? colors.gold + '15' : colors.backgroundSecondary,
                                borderColor: isNextMin ? colors.gold : colors.border,
                                opacity: (!isAffordable || !isBiddingOpen) ? 0.45 : 1,
                              },
                            ]}
                          >
                            <AppText variant="caption" weight="800" color={isNextMin ? colors.gold : colors.textSecondary} style={{ fontSize: 10 }}>
                              {i === 0 ? 'NEXT MIN' : `+${formatCurrency(opt - currentPrice, { compact: true })}`}
                            </AppText>
                            <AppText variant="subtitle2" weight="900" color={isAffordable ? colors.textPrimary : colors.textSecondary} style={{ marginTop: 2 }}>
                              {formatCurrency(opt, { compact: true, symbol: true })}
                            </AppText>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Hero Place Next Bid Button */}
                    <TouchableOpacity
                      activeOpacity={0.85}
                      disabled={biddingLoading || currentTeamSummary.currentPurse < nextMinBid || !isBiddingOpen}
                      onPress={() => handleQuickBid(nextMinBid)}
                      style={[
                        styles.heroBidButton,
                        (!isBiddingOpen || currentTeamSummary.currentPurse < nextMinBid) && { opacity: 0.6 },
                      ]}
                    >
                      <AppGradient
                        colors={
                          currentTeamSummary.currentPurse < nextMinBid || !isBiddingOpen
                            ? ['#334155', '#1e293b']
                            : colors.gradientGold
                        }
                        borderRadius={borderRadius.lg}
                        style={styles.heroBidGradient}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                          <AppIcon
                            name="gavel"
                            size={22}
                            color={currentTeamSummary.currentPurse < nextMinBid || !isBiddingOpen ? '#94a3b8' : '#070C18'}
                          />
                          <View style={{ alignItems: 'flex-start' }}>
                            <AppText
                              variant="caption"
                              weight="800"
                              color={currentTeamSummary.currentPurse < nextMinBid || !isBiddingOpen ? '#94a3b8' : '#070C18'}
                              style={{ letterSpacing: 0.5, fontSize: 11 }}
                            >
                              {biddingLoading
                                ? 'SUBMITTING TO FLOOR...'
                                : !isBiddingOpen
                                ? 'AUCTION FLOOR STANDBY'
                                : 'TAP TO PLACE WINNING BID'}
                            </AppText>
                            <AppText
                              variant="h3"
                              weight="900"
                              color={currentTeamSummary.currentPurse < nextMinBid || !isBiddingOpen ? '#94a3b8' : '#070C18'}
                              style={{ marginTop: -2 }}
                            >
                              {formatCurrency(nextMinBid)}
                            </AppText>
                          </View>
                        </View>
                      </AppGradient>
                    </TouchableOpacity>

                    {/* Modern Custom Bid Entry */}
                    <View style={styles.customBidModernRow}>
                      <View style={[styles.customBidModernInputWrap, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                        <AppText variant="subtitle2" weight="900" color={colors.gold} style={{ marginRight: 6 }}>
                          ₹
                        </AppText>
                        <TextInput
                          style={[styles.customBidModernInput, { color: colors.textPrimary }]}
                          placeholder={`Enter custom bid (min ${formatCurrency(nextMinBid)})`}
                          placeholderTextColor={colors.textSecondary}
                          keyboardType="numeric"
                          value={customBidAmount}
                          onChangeText={setCustomBidAmount}
                          editable={!biddingLoading && isBiddingOpen}
                        />
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.customBidModernSubmitBtn,
                          {
                            backgroundColor:
                              !customBidAmount || parseFloat(customBidAmount.replace(/,/g, '')) < nextMinBid || biddingLoading
                                ? colors.backgroundSecondary
                                : colors.gold,
                            borderColor:
                              !customBidAmount || parseFloat(customBidAmount.replace(/,/g, '')) < nextMinBid || biddingLoading
                                ? colors.border
                                : colors.gold,
                          },
                        ]}
                        disabled={!customBidAmount || parseFloat(customBidAmount.replace(/,/g, '')) < nextMinBid || biddingLoading}
                        onPress={handleCustomBidSubmit}
                        activeOpacity={0.8}
                      >
                        <AppIcon
                          name="arrow-right"
                          size={18}
                          color={
                            !customBidAmount || parseFloat(customBidAmount.replace(/,/g, '')) < nextMinBid
                              ? colors.textSecondary
                              : '#070C18'
                          }
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            ) : (isAdmin || isSuperAdmin || isAuctioneer) ? (
              /* Auction Official / Admin Desk (SuperAdmin/Admin/Auctioneer do NOT bid on behalf of franchises) */
              <View style={[styles.infoBanner, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <AppIcon name="shield" size={16} color={colors.gold} />
                  <AppText variant="subtitle2" color={colors.textPrimary} weight="800">
                    Auction Conductor & Floor Adjudication Desk
                  </AppText>
                </View>
                <AppText variant="caption" color={colors.textSecondary} align="center" style={{ marginTop: 6, lineHeight: 18 }}>
                  You are adjudicating the live auction as <AppText weight="900" color={colors.textPrimary}>{user?.fullName || user?.username || 'SuperAdmin'}</AppText>. Real-time bids are submitted exclusively by registered franchise managers. Use the floor controls above to pause/resume clock, hammer lots Sold/Unsold, or advance to the next player.
                </AppText>
              </View>
            ) : teamsList.length === 0 ? (
              <View style={[styles.infoBanner, { backgroundColor: colors.warning + '15', borderColor: colors.warning }]}>
                <AppIcon name="alert-triangle" size={20} color={colors.warning} />
                <AppText variant="subtitle2" color={colors.warning} weight="800" align="center" style={{ marginTop: 4 }}>
                  No Approved Franchises Enrolled
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} align="center" style={{ marginTop: 4 }}>
                  There are no approved franchises enrolled in {auctionTitle} yet. Enroll and approve franchises in the Tournament Console to place live bids.
                </AppText>
              </View>
            ) : (
              <View style={[styles.infoBanner, { backgroundColor: colors.surface, borderColor: colors.gold, borderWidth: 1.5, padding: spacing.md, borderRadius: 14 }]}>
                <View style={{ alignItems: 'center', marginBottom: 8 }}>
                  <AppIcon name="shield" size={24} color={colors.gold} />
                  <AppText variant="subtitle1" color={colors.textPrimary} weight="800" align="center" style={{ marginTop: 4 }}>
                    Select Your Approved Franchise
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary} align="center" style={{ marginTop: 2 }}>
                    You are signed in as {user?.fullName || user?.username || 'Franchise Manager'}. Choose your franchise in {auctionTitle} to place live bids:
                  </AppText>
                </View>

                <TouchableOpacity
                  onPress={() => setFranchisePickerVisible(true)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: colors.backgroundSecondary,
                    borderWidth: 1,
                    borderColor: colors.border,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    borderRadius: 12,
                    marginTop: 6,
                  }}
                  activeOpacity={0.8}
                >
                  <AppText variant="subtitle2" color={colors.textPrimary} weight="700">
                    -- Choose Your Franchise ({teamsList.length} Available) --
                  </AppText>
                  <AppIcon name="chevron-down" size={16} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            )}
          </View>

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
                        {bid.teamName || 'Franchise'}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary} style={{ fontSize: 10 }}>
                        {new Date(bid.bidTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </AppText>
                    </View>

                    <View style={styles.bidAmountBox}>
                      <AppText variant="subtitle1" weight="800" color={colors.gold}>
                        {formatCurrency(bid.bidAmount)}
                      </AppText>
                    </View>
                  </View>
                </AppCard>
              ))
            ) : (
              <AppCard variant="outlined" padding={spacing.md} style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                <AppText variant="caption" color={colors.textSecondary} align="center">
                  No bids recorded for current lot. Bids will update live automatically.
                </AppText>
              </AppCard>
            )}
          </View>
        </ScrollView>
      )}

      {/* Switch Auction Arena Modal (Exact web parity switcher) */}
      <AppModal
        visible={auctionSelectorVisible}
        onClose={() => setAuctionSelectorVisible(false)}
        title="Select Auction Arena"
      >
        <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
          <AppText variant="caption" color={colors.textSecondary} style={{ marginBottom: spacing.md }}>
            Select an active or upcoming auction room to monitor real-time bidding:
          </AppText>
          {loadingAuctions ? (
            <AppLoader message="Loading available auctions..." />
          ) : auctions.length === 0 ? (
            <EmptyState title="No Auctions Found" description="There are currently no active auctions scheduled." />
          ) : (
            auctions.map((item) => {
              const isSelected = item.id === currentAuctionId;
              const isItemLive = (item.status as any) === 6 || (item.status as any) === 'Live' || item.status === AuctionStatus.Live;
              const isItemPaused = (item.status as any) === 7 || (item.status as any) === 'Paused' || item.status === AuctionStatus.Paused;
              const isItemCompleted = (item.status as any) === 8 || (item.status as any) === 'Completed' || item.status === AuctionStatus.Completed;

              const badgeColor = isItemLive ? colors.danger : isItemPaused ? colors.warning : isItemCompleted ? colors.success : colors.gold;
              const badgeLabel = isItemLive ? '🔴 LIVE' : isItemPaused ? '⏸ PAUSED' : isItemCompleted ? '✅ COMPLETED' : '📅 SCHEDULED';

              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.auctionSelectItem,
                    {
                      backgroundColor: isSelected ? (colors.goldMuted || colors.surface) : colors.backgroundSecondary,
                      borderColor: isSelected ? colors.gold : colors.border,
                      borderWidth: isSelected ? 1.5 : 1,
                    },
                  ]}
                  onPress={() => {
                    if (item.id !== currentAuctionId) {
                      setCurrentAuctionId(item.id);
                    }
                    setAuctionSelectorVisible(false);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1, marginRight: spacing.sm }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <AppText variant="subtitle1" weight="800" color={isSelected ? colors.gold : colors.textPrimary}>
                        {item.name}
                      </AppText>
                      <Badge label={badgeLabel} color={badgeColor} size="sm" />
                    </View>
                    <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                      {item.seasonName || `Season #${item.seasonId || 1}`} • {(item as any).registeredPlayersCount || 0} Players
                    </AppText>
                  </View>
                  {isSelected && (
                    <AppIcon name="check-circle" size={20} color={colors.gold} />
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </AppModal>


      {/* Franchise Picker Modal (Web Parity) */}
      <AppModal
        visible={franchisePickerVisible}
        onClose={() => setFranchisePickerVisible(false)}
        title="Select Your Franchise"
      >
        <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
          <AppText variant="caption" color={colors.textSecondary} style={{ marginBottom: spacing.md }}>
            Select which registered franchise in {auctionTitle} you are placing bids for:
          </AppText>
          {teamsList.map((t: any) => {
            const tid = Number(t.teamId || t.id);
            const isSelected = currentTeamId === tid;
            return (
              <TouchableOpacity
                key={tid}
                style={[
                  styles.auctionSelectItem,
                  {
                    backgroundColor: isSelected ? (colors.goldMuted || colors.surface) : colors.backgroundSecondary,
                    borderColor: isSelected ? colors.gold : colors.border,
                    borderWidth: isSelected ? 1.5 : 1,
                  },
                ]}
                onPress={() => {
                  handleSelectFranchise(tid);
                }}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <AppText variant="subtitle2" weight="800" color={isSelected ? colors.gold : colors.textPrimary}>
                      {t.teamName}
                    </AppText>
                    {t.shortCode && (
                      <Badge label={t.shortCode} color="#2563EB" bgColor="#EFF6FF" size="sm" />
                    )}
                  </View>
                  <AppText variant="caption" color={colors.success} weight="700" style={{ marginTop: 2 }}>
                    Purse: {formatCurrency(t.currentPurse ?? 0)}
                    {t.ownerName ? ` • Owner: ${t.ownerName}` : ''}
                  </AppText>
                </View>
                {isSelected && <AppIcon name="check-circle" size={18} color={colors.gold} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </AppModal>

            {/* Queue Modal */}
      <AppModal
        visible={queueModalVisible}
        onClose={() => setQueueModalVisible(false)}
        title={`Upcoming Lots Queue (${upcomingQueue.length})`}
      >
        <ScrollView style={styles.queueModalList} showsVerticalScrollIndicator={false}>
          {upcomingQueue.map((item, idx) => {
            const role = PLAYER_TYPE_CONFIG[item.playerType ?? PlayerType.Batsman];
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

      {/* Sold / Unsold Celebration Modal (Web Parity) */}
      <Modal
        visible={Boolean(soldResult || unsoldResult)}
        transparent
        animationType="fade"
        onRequestClose={clearResults}
      >
        <View style={styles.celebrationOverlay}>
          <View style={[styles.celebrationCard, { backgroundColor: colors.surface, borderColor: soldResult ? colors.gold : colors.danger }]}>
            <View style={[styles.celebrationIconCircle, { backgroundColor: soldResult ? colors.goldMuted : colors.danger + '20' }]}>
              <AppIcon
                name={soldResult ? 'award' : 'x-circle'}
                size={38}
                color={soldResult ? colors.gold : colors.danger}
              />
            </View>

            <AppText variant="h2" weight="800" color={soldResult ? colors.gold : colors.danger} align="center">
              {soldResult ? '🎉 PLAYER SOLD!' : '❌ PLAYER UNSOLD'}
            </AppText>

            <View style={styles.celebrationPlayerBox}>
              <AppText variant="h3" weight="800" color={colors.textPrimary} align="center">
                {soldResult?.playerName || unsoldResult?.playerName || currentPlayer?.displayName || 'Player'}
              </AppText>
              {((soldResult as any)?.winningTeamName || (soldResult as any)?.teamName) && (
                <View style={[styles.soldToBadge, { backgroundColor: colors.success + '20' }]}>
                  <AppText variant="caption" weight="800" color={colors.success}>
                    ACQUIRED BY: {((soldResult as any)?.winningTeamName || (soldResult as any)?.teamName).toUpperCase()}
                  </AppText>
                </View>
              )}
              {((soldResult as any)?.finalPrice || (soldResult as any)?.soldPrice) && (
                <AppText variant="h1" weight="900" color={colors.gold} align="center" style={{ marginTop: 8 }}>
                  {formatCurrency((soldResult as any)?.finalPrice || (soldResult as any)?.soldPrice)}
                </AppText>
              )}
            </View>

            <AppButton
              title="Next Player In Queue"
              variant="primary"
              size="md"
              onPress={() => {
                clearResults();
                if (isAdmin || isSuperAdmin || isAuctioneer) {
                  nextPlayer(currentAuctionId);
                }
              }}
              style={{ width: '100%', marginTop: spacing.md }}
            />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  switcherSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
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
  switcherHeaderBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginRight: spacing.xs,
  },
  refreshHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginRight: spacing.xs,
  },
  queueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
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
  auctioneerBar: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  auctioneerBarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  fullDeskLink: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  controlPillScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  controlPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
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
    maxWidth: 290,
  },
  switchArenaBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },

  biddingConsoleCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    overflow: 'hidden',
    ...shadows.md,
  },
  franchiseConsoleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
  },
  franchiseHeaderLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },
  franchiseBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  franchiseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  franchiseLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  switchFranchisePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    marginLeft: 8,
  },
  franchiseHeaderRight: {
    alignItems: 'flex-end',
  },
  winningBannerModern: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderWidth: 1.5,
    margin: spacing.md,
    borderRadius: borderRadius.md,
  },
  winningBadgeCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bidControlsBody: {
    padding: spacing.md,
  },
  incrementRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  stepPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  insufficientBannerModern: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  modernBidGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  modernBidChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBidButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
    ...shadows.md,
  },
  heroBidGradient: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customBidModernRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  customBidModernInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    height: 46,
  },
  customBidModernInput: {
    flex: 1,
    height: 46,
    fontSize: 13,
    fontWeight: '700',
    padding: 0,
  },
  customBidModernSubmitBtn: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  insufficientBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  changeTeamPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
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
  customBidContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  customBidInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    height: 44,
  },
  currencyPrefix: {
    marginRight: 4,
    fontSize: 14,
  },
  customBidInput: {
    flex: 1,
    height: 44,
    fontSize: 13,
    fontWeight: '700',
    padding: 0,
  },
  customBidSubmitBtn: {
    paddingHorizontal: spacing.md,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  auctionSelectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
  },
  celebrationOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  celebrationCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: borderRadius.xl,
    borderWidth: 2,
    padding: spacing.xl,
    alignItems: 'center',
  },
  celebrationIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  celebrationPlayerBox: {
    marginVertical: spacing.md,
    alignItems: 'center',
    width: '100%',
  },
  soldToBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    marginTop: spacing.xs,
  },
});
