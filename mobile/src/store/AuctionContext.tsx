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
  joinAuctionRoom: (auctionId: number) => Promise<void>;
  leaveAuctionRoom: () => Promise<void>;
  placeBid: (auctionId: number, teamId: number, amount: number) => Promise<boolean>;
  placeQuickBid: (auctionId: number, teamId: number, increment?: number) => Promise<boolean>;
  startAuction: (auctionId: number) => Promise<boolean>;
  pauseAuction: (auctionId: number) => Promise<boolean>;
  resumeAuction: (auctionId: number) => Promise<boolean>;
  hammerSold: (auctionId: number) => Promise<boolean>;
  hammerUnsold: (auctionId: number) => Promise<boolean>;
  nextPlayer: (auctionId: number) => Promise<boolean>;
  resetTimer: (auctionId: number, seconds?: number) => Promise<boolean>;
}

const AuctionContext = createContext<AuctionContextType | undefined>(undefined);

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
    if (remainingSeconds > 0 && liveState && !liveState.isTimerPaused) {
      interval = setInterval(() => {
        setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [liveState?.isTimerPaused, liveState !== null, remainingSeconds > 0]);

  const clearResults = useCallback(() => {
    setSoldResult(null);
    setUnsoldResult(null);
  }, []);

  const joinAuctionRoom = useCallback(async (auctionId: number) => {
    setIsLoading(true);
    try {
      // 1. Initial State via REST API
      const res = await auctionService.getLiveAuctionState(auctionId);
      if (res.success && res.data) {
        setLiveState(res.data);
        setRemainingSeconds(res.data.remainingTimerSeconds || 0);
        if (res.data.recentBids) setRecentBids(res.data.recentBids);
        if (res.data.upcomingQueue) setUpcomingQueue(res.data.upcomingQueue);
      }

      // 2. Setup SignalR Realtime Listeners
      auctionSignalRService.setListeners({
        onLiveStateUpdate: (state) => {
          setLiveState(state);
          setRemainingSeconds(state.remainingTimerSeconds || 0);
          if (state.recentBids) setRecentBids(state.recentBids);
          if (state.upcomingQueue) setUpcomingQueue(state.upcomingQueue);
        },
        onBidUpdate: (bid, state) => {
          if (state) {
            setLiveState(state);
            setRemainingSeconds(state.remainingTimerSeconds || 0);
          }
          setRecentBids((prev) => [bid, ...prev.slice(0, 19)]);
        },
        onTimerTick: (seconds) => {
          setRemainingSeconds(seconds);
        },
        onPlayerSold: (result) => {
          setSoldResult(result);
        },
        onPlayerUnsold: (result) => {
          setUnsoldResult(result);
        },
        onConnectionChange: (connected) => {
          setIsConnected(connected);
        },
      });

      // 3. Connect to SignalR Room
      await auctionSignalRService.connect(auctionId);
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
  const placeBid = useCallback(async (auctionId: number, teamId: number, amount: number): Promise<boolean> => {
    const res = await auctionService.placeBid({ auctionId, teamId, bidAmount: amount });
    return res.success;
  }, []);

  const placeQuickBid = useCallback(async (
    auctionId: number,
    teamId: number,
    increment?: number
  ): Promise<boolean> => {
    const res = await auctionService.placeQuickBid({
      auctionId,
      teamId,
      incrementAmount: increment,
    });
    return res.success;
  }, []);

  // Auctioneer Hammer Controls
  const startAuction = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.startAuction(auctionId);
    return res.success;
  }, []);

  const pauseAuction = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.pauseAuction(auctionId);
    return res.success;
  }, []);

  const resumeAuction = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.resumeAuction(auctionId);
    return res.success;
  }, []);

  const hammerSold = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.hammerSold(auctionId);
    return res.success;
  }, []);

  const hammerUnsold = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.hammerUnsold(auctionId);
    return res.success;
  }, []);

  const nextPlayer = useCallback(async (auctionId: number): Promise<boolean> => {
    const res = await auctionService.nextPlayer(auctionId);
    return res.success;
  }, []);

  const resetTimer = useCallback(async (auctionId: number, seconds?: number): Promise<boolean> => {
    const res = await auctionService.resetTimer(auctionId, seconds);
    return res.success;
  }, []);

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
