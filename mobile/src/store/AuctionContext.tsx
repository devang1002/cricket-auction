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

export const getDynamicIncrement = (val: number): number => {
  if (val < 100000) return 10000;          // < 1 Lakh => +10k
  if (val < 1000000) return 50000;         // 1 - 10 Lakh => +50k
  if (val < 5000000) return 200000;        // 10 - 50 Lakh => +2 Lakh
  if (val < 10000000) return 500000;       // 50 Lakh - 1 Cr => +5 Lakh
  if (val < 50000000) return 2500000;      // 1-5 Cr => +25 Lakh
  if (val < 100000000) return 5000000;     // 5-10 Cr => +50 Lakh
  return 10000000;                         // 10+ Cr => +1 Cr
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

  const increment = getDynamicIncrement(currentPrice);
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
      cur += getDynamicIncrement(cur);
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
      // 1. Initial State via REST API
      const res = await auctionService.getLiveAuctionState(auctionId);
      if (res.success && res.data) {
        const normalized = normalizeLiveState(res.data);
        setLiveState(normalized);
        setRemainingSeconds(normalized.remainingTimerSeconds || 0);
        if (normalized.recentBids) setRecentBids(normalized.recentBids);
        if (normalized.upcomingQueue) setUpcomingQueue(normalized.upcomingQueue);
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
        onBidUpdate: (bid, state) => {
          if (state) {
            const normalized = normalizeLiveState(state);
            setLiveState(normalized);
            setRemainingSeconds(normalized.remainingTimerSeconds || 0);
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

      // 3. Connect to SignalR Room
      await auctionSignalRService.connect(auctionId);
      if (teamId) {
        await auctionSignalRService.joinTeam(teamId);
      }
    } catch (err) {
      console.warn('Failed to join auction room:', err);
    } finally {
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

  // Bidding Actions
  const placeBid = useCallback(async (
    auctionId: number,
    playerId: number,
    amount: number,
    teamId?: number
  ): Promise<{ success: boolean; message?: string; errors?: string[] }> => {
    const res = await auctionService.placeBid({ auctionId, playerId, bidAmount: amount, teamId });
    if (res.success) {
      setRemainingSeconds(20);
    }
    return { success: res.success, message: res.message, errors: res.errors };
  }, []);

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
    if (res.success) {
      setRemainingSeconds(20);
    }
    return { success: res.success, message: res.message, errors: res.errors };
  }, []);

  // Auctioneer Hammer Controls
  const refreshLiveState = useCallback(async (auctionId: number) => {
    try {
      const res = await auctionService.getLiveAuctionState(auctionId);
      if (res.success && res.data) {
        setLiveState(res.data);
        setRemainingSeconds(res.data.remainingTimerSeconds || 0);
        if (res.data.recentBids) setRecentBids(res.data.recentBids);
        if (res.data.upcomingQueue) setUpcomingQueue(res.data.upcomingQueue);
      }
    } catch {}
  }, []);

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
