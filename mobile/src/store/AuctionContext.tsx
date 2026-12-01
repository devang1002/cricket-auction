import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  LiveAuctionState,
  BidHistory,
  AuctionQueueItem,
  AuctionResult,
  NotificationItem,
} from '../types';
import { auctionService } from '../services/api/auctionService';
import { auctionSignalRService } from '../services/realtime/auctionSignalRService';

export interface AuctionContextType {
  liveState: LiveAuctionState | null;
  isConnected: boolean;
  isLoading: boolean;
  remainingSeconds: number;
  recentBids: BidHistory[];
  upcomingQueue: AuctionQueueItem[];
  soldResult: AuctionResult | null;
  unsoldResult: AuctionResult | null;
  clearResults: () => void;
  joinAuctionRoom: (auctionId: number, teamId?: number) => Promise<void>;
  leaveAuctionRoom: () => Promise<void>;
  placeBid: (auctionId: number, playerId: number, amount: number, teamId?: number) => Promise<{ success: boolean; message?: string; errors?: string[] }>;
  placeQuickBid: (auctionId: number, playerId: number, amount: number, teamId?: number) => Promise<{ success: boolean; message?: string; errors?: string[] }>;
  startAuction: (auctionId: number) => Promise<boolean>;
  pauseAuction: (auctionId: number) => Promise<boolean>;
  resumeAuction: (auctionId: number) => Promise<boolean>;
  hammerSold: (auctionId: number) => Promise<boolean>;
  hammerUnsold: (auctionId: number) => Promise<boolean>;
  nextPlayer: (auctionId: number, playerId?: number) => Promise<boolean>;
  resetTimer: (auctionId: number, seconds?: number) => Promise<boolean>;
  refreshLiveState: (auctionId: number) => Promise<void>;
}

const AuctionContext = createContext<AuctionContextType | undefined>(undefined);

export const getDynamicIncrement = (val: number, customTiers?: any[]): number => {
  if (Array.isArray(customTiers) && customTiers.length > 0) {
    const match = customTiers.find((t: any) => val >= Number(t.minPrice) && val < Number(t.maxPrice));
    if (match && Number(match.incrementAmount) > 0) return Number(match.incrementAmount);
    const sorted = [...customTiers].sort((a: any, b: any) => Number(b.minPrice) - Number(a.minPrice));
    if (sorted[0] && val >= Number(sorted[0].minPrice) && Number(sorted[0].incrementAmount) > 0) {
      return Number(sorted[0].incrementAmount);
    }
  }

  // Exact Web & Backend Parity Increments
  if (val < 5000) return 500;              // < ₹5,000 => +₹500 (e.g. ₹200 -> ₹700, ₹1,000 -> ₹1,500)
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

export const normalizeLiveState = (data: any): LiveAuctionState => {
  if (!data) return data;
  const teamPurses = data.teamPurses || data.allTeams || [];
  const normalizedTeams = teamPurses.map((t: any) => ({
    teamId: t.teamId ?? t.id ?? 0,
    id: t.id ?? t.teamId ?? 0,
    teamName: t.teamName || '',
    shortCode: t.shortCode || '',
    logo: t.logo || t.teamLogo,
    primaryColor: t.primaryColor || '#1E40AF',
    secondaryColor: t.secondaryColor || '#F59E0B',
    currentPurse: t.currentPurse ?? 0,
    initialPurse: t.initialPurse ?? 0,
    spentAmount: t.spentAmount ?? 0,
    squadCount: t.totalSquadCount ?? t.playersBoughtCount ?? t.squadCount ?? 0,
    totalSquadCount: t.totalSquadCount ?? t.playersBoughtCount ?? t.squadCount ?? 0,
    maxSquadSize: t.maxSquadSize ?? 25,
    minSquadSize: t.minSquadSize ?? 18,
    foreignCount: t.overseasCount ?? t.foreignPlayersCount ?? t.foreignCount ?? 0,
    overseasCount: t.overseasCount ?? t.foreignPlayersCount ?? t.foreignCount ?? 0,
    maxForeign: t.maxForeignPlayers ?? t.maxForeign ?? 8,
    maxForeignPlayers: t.maxForeignPlayers ?? t.maxForeign ?? 8,
    isPurseLow: (t.currentPurse ?? 0) < 50000000,
    ownerName: t.ownerName || '',
    managerName: t.managerName || '',
    ownerEmail: t.ownerEmail || '',
    status: t.status,
    seasonId: t.seasonId ?? 0,
  }));

  const basePrice = Number(data.currentRegistration?.basePrice || data.currentPlayerRegistration?.basePrice || data.basePrice || 0);
  const currentPrice = data.currentWinningTeamId
    ? Number(data.currentBid || 0)
    : (basePrice > 0 ? basePrice : Number(data.currentBid || 0));

  const customTiers = (data as any)?.auctionRule?.bidIncrementRules || (data as any)?.bidIncrementRules;
  const increment = getDynamicIncrement(currentPrice, customTiers);
  const calculatedNext = data.currentWinningTeamId ? (currentPrice + increment) : currentPrice;
  const nextMinBid = (data.currentWinningTeamId && data.nextValidBid && data.nextValidBid >= calculatedNext)
    ? data.nextValidBid
    : calculatedNext;

  const quickBidOptions = (() => {
    if (data.quickBidOptions && data.quickBidOptions.length > 0) {
      return data.quickBidOptions;
    }
    const opts = [nextMinBid];
    let cur = nextMinBid;
    for (let i = 0; i < 3; i++) {
      cur += getDynamicIncrement(cur, customTiers);
      opts.push(cur);
    }
    return opts;
  })();

  const upcoming = data.upcomingPlayers || data.upcomingQueue || [];

  return {
    ...data,
    currentPlayer: data.currentPlayer,
    currentRegistration: data.currentRegistration || data.currentPlayerRegistration,
    currentPlayerRegistration: data.currentPlayerRegistration || data.currentRegistration,
    nextMinimumBid: nextMinBid,
    nextValidBid: nextMinBid,
    quickBidOptions,
    recentBids: data.recentBids || [],
    upcomingQueue: upcoming,
    upcomingPlayers: upcoming,
    allTeams: normalizedTeams,
    teamPurses: normalizedTeams,
    remainingTimerSeconds: data.remainingTimerSeconds ?? data.timerSeconds ?? 20,
    isTimerPaused: !!data.isTimerPaused,
    isTimerDisabled: !!data.isTimerDisabled,
  };
};

export const AuctionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [liveState, setLiveState] = useState<LiveAuctionState | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [recentBids, setRecentBids] = useState<BidHistory[]>([]);
  const [upcomingQueue, setUpcomingQueue] = useState<AuctionQueueItem[]>([]);
  const [soldResult, setSoldResult] = useState<AuctionResult | null>(null);
  const [unsoldResult, setUnsoldResult] = useState<AuctionResult | null>(null);

  // Local tick countdown for smooth UI without thrashing intervals
  useEffect(() => {
    let interval: any = null;
    if (remainingSeconds > 0 && liveState && !liveState.isTimerPaused && !liveState.isTimerDisabled) {
      interval = setInterval(() => {
        setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [liveState?.isTimerPaused, liveState?.isTimerDisabled, liveState !== null, remainingSeconds > 0]);

  const clearResults = useCallback(() => {
    setSoldResult(null);
    setUnsoldResult(null);
  }, []);

  const joinAuctionRoom = useCallback(async (auctionId: number, teamId?: number) => {
    setIsLoading(true);
    try {
      // 1. Initial State via REST API with fast parallel load
      try {
        const [liveRes, historyRes, queueRes] = await Promise.all([
          auctionService.getLiveAuctionState(auctionId),
          auctionService.getBidHistory(auctionId).catch(() => ({ success: false, data: [] })),
          auctionService.getUpcomingQueue(auctionId).catch(() => ({ success: false, data: [] })),
        ]);

        if (liveRes.success && liveRes.data) {
          const normalized = normalizeLiveState(liveRes.data);
          if (historyRes && historyRes.success && Array.isArray(historyRes.data) && historyRes.data.length > 0) {
            normalized.recentBids = historyRes.data;
            setRecentBids(historyRes.data);
          } else if (normalized.recentBids) {
            setRecentBids(normalized.recentBids);
          }

          if (queueRes && queueRes.success && Array.isArray(queueRes.data) && queueRes.data.length > 0) {
            normalized.upcomingQueue = queueRes.data;
            normalized.upcomingPlayers = queueRes.data;
            setUpcomingQueue(queueRes.data);
          } else if (normalized.upcomingQueue) {
            setUpcomingQueue(normalized.upcomingQueue);
          }

          setLiveState(normalized);
          setRemainingSeconds(normalized.remainingTimerSeconds || 0);
        }
      } catch (e) {
        console.warn('Initial REST load error:', e);
      } finally {
        // Release loader immediately so user never gets stuck on continuous loading
        setIsLoading(false);
      }

      // 2. Setup SignalR Realtime Listeners
      auctionSignalRService.setListeners({
        onLiveStateUpdate: (state) => {
          const normalized = normalizeLiveState(state);
          setLiveState(normalized);
          setRemainingSeconds(normalized.remainingTimerSeconds || 0);
          if (normalized.recentBids) setRecentBids(normalized.recentBids);
          if (normalized.upcomingQueue) setUpcomingQueue(normalized.upcomingQueue);
        },
        onBidUpdate: (bid: any, state?: LiveAuctionState) => {
          if (state) {
            const normalized = normalizeLiveState(state);
            setLiveState(normalized);
            setRemainingSeconds(normalized.remainingTimerSeconds || 0);
          } else if (bid) {
            // When backend broadcasts BidPlaced (BidResponseDto), update liveState dynamically
            setLiveState((prev) => {
              if (!prev) return prev;
              const currentBids = prev.recentBids || [];
              const customTiers = (prev as any)?.auctionRule?.bidIncrementRules || (prev as any)?.bidIncrementRules;
              const inc = getDynamicIncrement(bid.bidAmount || 0, customTiers);
              const nextMin = bid.nextMinimumBid || bid.nextValidBid || (bid.bidAmount ? bid.bidAmount + inc : prev.nextValidBid);

              const opts = [nextMin];
              let cur = nextMin;
              for (let i = 0; i < 3; i++) {
                cur += getDynamicIncrement(cur, customTiers);
                opts.push(cur);
              }

              const winningTeamIdNum = Number(bid.teamId ?? bid.TeamId ?? 0);

              return {
                ...prev,
                currentBid: bid.bidAmount,
                nextMinimumBid: nextMin,
                nextValidBid: nextMin,
                currentWinningTeamId: winningTeamIdNum,
                currentWinningTeamName: bid.teamName,
                currentWinningTeamLogo: bid.teamLogo,
                currentWinningTeamColor: bid.teamPrimaryColor || bid.teamColor,
                recentBids: [bid, ...currentBids.filter((b) => b.id !== bid.id).slice(0, 19)],
                quickBidOptions: opts,
              };
            });
            const timerSec = Number(bid.remainingTimerSeconds ?? bid.RemainingTimerSeconds ?? 20);
            setRemainingSeconds(timerSec > 0 ? timerSec : 20);
          }
          setRecentBids((prev) => [bid, ...prev.filter(b => b.id !== bid.id).slice(0, 19)]);
        },
        onTimerTick: (seconds) => {
          setRemainingSeconds(seconds);
        },
        onPlayerChanged: (data) => {
          if (data && (data.currentPlayer || data.auctionId)) {
            const normalized = normalizeLiveState(data);
            setLiveState(normalized);
            setRemainingSeconds(normalized.remainingTimerSeconds || 0);
            setRecentBids(normalized.recentBids || []);
            if (normalized.upcomingQueue) setUpcomingQueue(normalized.upcomingQueue);
          }
        },
        onPlayerSold: (result) => {
          setSoldResult(result);
        },
        onPlayerUnsold: (result) => {
          setUnsoldResult(result);
        },
        onAuctionStatusChanged: (statusData) => {
          const statusVal = typeof statusData === 'object' ? statusData.status : statusData;
          setLiveState((prev) => (prev ? { ...prev, status: statusVal } : prev));
        },
        onPurseUpdated: (team: any) => {
          const tm = team as any;
          setLiveState((prev) => {
            if (!prev) return prev;
            const allTeams = (prev.allTeams || []).map((t) =>
              (t.teamId === tm.id || t.id === tm.id)
                ? {
                  ...t,
                  currentPurse: tm.currentPurse,
                  squadCount: tm.playersBoughtCount ?? tm.totalSquadCount ?? t.squadCount,
                  foreignCount: tm.foreignPlayersCount ?? tm.overseasCount ?? t.foreignCount,
                }
                : t
            );
            return {
              ...prev,
              allTeams,
              teamPurses: allTeams,
            };
          });
        },
        onConnectionChange: (connected) => {
          setIsConnected(connected);
        },
      });

      // 3. Connect to SignalR Room in background (non-blocking)
      auctionSignalRService.connect(auctionId).then(async (ok) => {
        if (ok && teamId) {
          await auctionSignalRService.joinTeam(teamId);
        }
      }).catch((err) => {
        console.warn('SignalR background connect error:', err);
      });
    } catch (err) {
      console.warn('Failed to join auction room:', err);
      setIsLoading(false);
    }
  }, []);

  const leaveAuctionRoom = useCallback(async () => {
    await auctionSignalRService.disconnect();
    setLiveState(null);
    setIsConnected(false);
    setRecentBids([]);
    setUpcomingQueue([]);
    setSoldResult(null);
    setUnsoldResult(null);
  }, []);

  // Complete Auction Refresh: Fetches Live State, Bid History, Queue, and Rules simultaneously
  const refreshLiveState = useCallback(async (auctionId: number) => {
    try {
      const [liveRes, historyRes, queueRes] = await Promise.all([
        auctionService.getLiveAuctionState(auctionId),
        auctionService.getBidHistory(auctionId).catch(() => ({ success: false, data: [] })),
        auctionService.getUpcomingQueue(auctionId).catch(() => ({ success: false, data: [] })),
      ]);

      if (liveRes.success && liveRes.data) {
        const normalized = normalizeLiveState(liveRes.data);
        if (historyRes && historyRes.success && Array.isArray(historyRes.data) && historyRes.data.length > 0) {
          normalized.recentBids = historyRes.data;
          setRecentBids(historyRes.data);
        } else if (normalized.recentBids) {
          setRecentBids(normalized.recentBids);
        }

        if (queueRes && queueRes.success && Array.isArray(queueRes.data) && queueRes.data.length > 0) {
          normalized.upcomingQueue = queueRes.data;
          normalized.upcomingPlayers = queueRes.data;
          setUpcomingQueue(queueRes.data);
        } else if (normalized.upcomingQueue) {
          setUpcomingQueue(normalized.upcomingQueue);
        }

        setLiveState((prev) => {
          if (!prev) return normalized;
          // If player changed, do not carry over previous player's bid state
          if (prev.currentPlayer?.id !== normalized.currentPlayer?.id) {
            return normalized;
          }
          // Guard against overwriting newer real-time bid for the same player with stale polling response
          // Only guard if the incoming poll does not have a winner while local state already does,
          // or if local bid is strictly higher than polled bid
          if (prev.currentWinningTeamId && !normalized.currentWinningTeamId && prev.currentBid > 0) {
            return {
              ...normalized,
              currentBid: prev.currentBid,
              currentWinningTeamId: prev.currentWinningTeamId,
              currentWinningTeamName: prev.currentWinningTeamName,
              currentWinningTeamLogo: prev.currentWinningTeamLogo,
              currentWinningTeamColor: prev.currentWinningTeamColor,
              nextMinimumBid: prev.nextMinimumBid,
              nextValidBid: prev.nextValidBid,
              quickBidOptions: prev.quickBidOptions,
              recentBids: prev.recentBids || normalized.recentBids,
            };
          }
          if (prev.currentBid > normalized.currentBid && prev.currentWinningTeamId) {
            return {
              ...normalized,
              currentBid: prev.currentBid,
              currentWinningTeamId: prev.currentWinningTeamId,
              currentWinningTeamName: prev.currentWinningTeamName,
              currentWinningTeamLogo: prev.currentWinningTeamLogo,
              currentWinningTeamColor: prev.currentWinningTeamColor,
              nextMinimumBid: prev.nextMinimumBid,
              nextValidBid: prev.nextValidBid,
              quickBidOptions: prev.quickBidOptions,
              recentBids: prev.recentBids || normalized.recentBids,
            };
          }
          return normalized;
        });
        setRemainingSeconds(normalized.remainingTimerSeconds || 0);
      }
    } catch (err) {
      console.warn('Error refreshing live auction data:', err);
    }
  }, []);

  // Bidding Actions
  const placeBid = useCallback(async (
    auctionId: number,
    playerId: number,
    amount: number,
    teamId?: number
  ): Promise<{ success: boolean; message?: string; errors?: string[] }> => {
    const res = await auctionService.placeBid({ auctionId, playerId, bidAmount: amount, teamId });
    const errorStr = (
      (res.message || '') + ' ' + (Array.isArray(res.errors) ? res.errors.join(' ') : String(res.errors || ''))
    ).toLowerCase();

    const isNotificationDupKeyError = !res.success && (
      errorStr.includes('notification') ||
      errorStr.includes('11000') ||
      errorStr.includes('duplicatekey') ||
      errorStr.includes('_id_')
    );

    const isAlreadyHighestError = !res.success && (
      errorStr.includes('already holds the highest bid') ||
      errorStr.includes('highest bid')
    );

    if (res.success || isNotificationDupKeyError || isAlreadyHighestError) {
      setRemainingSeconds(20);
      // Immediately refresh live state to get new bid and prices from server
      refreshLiveState(auctionId).catch(() => { });
      return { success: true, message: `Bid of ₹${amount.toLocaleString('en-IN')} placed successfully!` };
    }
    return { success: res.success, message: res.message, errors: res.errors };
  }, [refreshLiveState]);

  const placeQuickBid = useCallback(async (
    auctionId: number,
    playerId: number,
    amount: number,
    teamId?: number
  ): Promise<{ success: boolean; message?: string; errors?: string[] }> => {
    const res = await auctionService.placeQuickBid({
      auctionId,
      playerId,
      bidAmount: amount,
      teamId,
    });
    const errorStr = (
      (res.message || '') + ' ' + (Array.isArray(res.errors) ? res.errors.join(' ') : String(res.errors || ''))
    ).toLowerCase();

    const isNotificationDupKeyError = !res.success && (
      errorStr.includes('notification') ||
      errorStr.includes('11000') ||
      errorStr.includes('duplicatekey') ||
      errorStr.includes('_id_')
    );

    const isAlreadyHighestError = !res.success && (
      errorStr.includes('already holds the highest bid') ||
      errorStr.includes('highest bid')
    );

    if (res.success || isNotificationDupKeyError || isAlreadyHighestError) {
      setRemainingSeconds(20);
      // Immediately refresh live state to get new bid and prices from server
      refreshLiveState(auctionId).catch(() => { });
      return { success: true, message: `Bid of ₹${amount.toLocaleString('en-IN')} placed successfully!` };
    }
    return { success: res.success, message: res.message, errors: res.errors };
  }, [refreshLiveState]);

  const startAuction = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.startAuction(auctionId);
    if (res.success) {
      await refreshLiveState(auctionId);
    }
    return res.success;
  }, [refreshLiveState]);

  const pauseAuction = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.pauseAuction(auctionId);
    if (res.success) {
      await refreshLiveState(auctionId);
    }
    return res.success;
  }, [refreshLiveState]);

  const resumeAuction = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.resumeAuction(auctionId);
    if (res.success) {
      await refreshLiveState(auctionId);
    }
    return res.success;
  }, [refreshLiveState]);

  const hammerSold = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.hammerSold(auctionId);
    if (res.success) {
      await refreshLiveState(auctionId);
    }
    return res.success;
  }, [refreshLiveState]);

  const hammerUnsold = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.hammerUnsold(auctionId);
    if (res.success) {
      await refreshLiveState(auctionId);
    }
    return res.success;
  }, [refreshLiveState]);

  const nextPlayer = useCallback(async (auctionId: number, playerId?: number): Promise<boolean> => {
    const res = await auctionService.nextPlayer(auctionId, playerId);
    if (res.success) {
      await refreshLiveState(auctionId);
    }
    return res.success;
  }, [refreshLiveState]);

  const resetTimer = useCallback(async (auctionId: number, seconds?: number): Promise<boolean> => {
    const res = await auctionService.resetTimer(auctionId, seconds);
    if (res.success) {
      await refreshLiveState(auctionId);
    }
    return res.success;
  }, [refreshLiveState]);

  // Background state synchronization (auto-refresh every 5s matching user request & web fallback)
  const isSyncingRef = React.useRef(false);
  useEffect(() => {
    if (!liveState?.auctionId) return;
    const aId = liveState.auctionId;
    const interval = setInterval(async () => {
      if (isSyncingRef.current) return;
      isSyncingRef.current = true;
      try {
        await refreshLiveState(aId);
      } catch { } finally {
        isSyncingRef.current = false;
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [liveState?.auctionId, refreshLiveState]);

  const contextValue = useMemo(
    () => ({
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
      placeBid,
      placeQuickBid,
      startAuction,
      pauseAuction,
      resumeAuction,
      hammerSold,
      hammerUnsold,
      nextPlayer,
      resetTimer,
      refreshLiveState,
    }),
    [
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
      placeBid,
      placeQuickBid,
      startAuction,
      pauseAuction,
      resumeAuction,
      hammerSold,
      hammerUnsold,
      nextPlayer,
      resetTimer,
      refreshLiveState,
    ]
  );

  return (
    <AuctionContext.Provider value={contextValue}>
      {children}
    </AuctionContext.Provider>
  );
};

export const useAuction = (): AuctionContextType => {
  const context = useContext(AuctionContext);
  if (!context) {
    throw new Error('useAuction must be used within an AuctionProvider');
  }
  return context;
};
