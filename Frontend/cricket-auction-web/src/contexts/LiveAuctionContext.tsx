import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { LiveAuctionState, AuctionResult, AuctionStatus, BidHistory } from '../types';
import { biddingApi } from '../api/biddingApi';
import auctionSignalR from '../services/auctionSignalR';
import { useAuth } from './AuthContext';

interface LiveAuctionContextType {
  auctionId: number | null;
  state: LiveAuctionState | null;
  isLoading: boolean;
  error: string | null;
  latestSoldResult: AuctionResult | null;
  latestUnsoldResult: AuctionResult | null;
  loadAuction: (id: number) => Promise<void>;
  placeBid: (bidAmount: number, teamId?: number) => Promise<void>;
  clearCelebration: () => void;
  timerSeconds: number;
  isTimerPaused: boolean;
  isTimerDisabled: boolean;
  autoAdvanceOnExpire: boolean;
  updateTimerDuration: (seconds: number) => Promise<void>;
  toggleTimerDisabled: (disabled?: boolean) => Promise<void>;
  toggleTimerPaused: (paused?: boolean) => Promise<void>;
  toggleAutoAdvance: (enabled?: boolean) => void;
}

const LiveAuctionContext = createContext<LiveAuctionContextType | undefined>(undefined);

export const LiveAuctionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [auctionId, setAuctionId] = useState<number | null>(null);
  const [state, setState] = useState<LiveAuctionState | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = useState<number>(20);
  const [isTimerPaused, setIsTimerPaused] = useState<boolean>(false);
  const [isTimerDisabled, setIsTimerDisabled] = useState<boolean>(() => {
    return localStorage.getItem('cricket_auction_timer_disabled') === 'true';
  });
  const [autoAdvanceOnExpire, setAutoAdvanceOnExpire] = useState<boolean>(() => {
    return localStorage.getItem('cricket_auction_auto_advance') === 'true';
  });
  const [latestSoldResult, setLatestSoldResult] = useState<AuctionResult | null>(null);
  const [latestUnsoldResult, setLatestUnsoldResult] = useState<AuctionResult | null>(null);
  const handlingTimeoutPlayerIdRef = useRef<number | null>(null);

  const normalizeLiveState = (data: any): LiveAuctionState => {
    if (!data) return data;
    const teamPurses = data.teamPurses || data.allTeams || [];
    const normalizedTeams = teamPurses.map((t: any) => ({
      teamId: t.teamId ?? t.id ?? 0,
      id: t.id ?? t.teamId ?? 0,
      teamName: t.teamName || '',
      shortCode: t.shortCode || '',
      logo: t.logo,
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
      ownerName: t.ownerName || '',
      managerName: t.managerName || '',
      status: t.status !== undefined ? t.status : true,
      isPurseLow: (t.currentPurse ?? 0) < 50000000
    }));

    const nextBid = data.nextValidBid ?? data.nextMinimumBid ?? (data.currentBid > 0 ? data.currentBid : (data.currentRegistration?.basePrice ?? data.currentPlayerRegistration?.basePrice ?? 0));

    const quickBidOptions = (data.quickBidOptions && data.quickBidOptions.length > 0)
      ? data.quickBidOptions
      : [nextBid, nextBid + 2500000, nextBid + 5000000, nextBid + 10000000];

    const upcoming = data.upcomingPlayers || data.upcomingQueue || [];

    const isTimerDis = Boolean(
      data.isTimerDisabled !== undefined
        ? data.isTimerDisabled
        : (data.remainingTimerSeconds === 0 && data.isTimerPaused)
    );

    return {
      ...data,
      currentPlayer: data.currentPlayer,
      currentRegistration: data.currentRegistration || data.currentPlayerRegistration,
      currentPlayerRegistration: data.currentPlayerRegistration || data.currentRegistration,
      nextMinimumBid: nextBid,
      nextValidBid: nextBid,
      quickBidOptions,
      recentBids: data.recentBids || [],
      upcomingQueue: upcoming,
      upcomingPlayers: upcoming,
      allTeams: normalizedTeams,
      teamPurses: normalizedTeams,
      remainingTimerSeconds: data.remainingTimerSeconds ?? data.timerSeconds ?? 30,
      isTimerPaused: !!data.isTimerPaused,
      isTimerDisabled: isTimerDis
    };
  };

  const loadAuction = useCallback(async (id: number) => {
    setIsLoading(true);
    setError(null);
    setAuctionId(id);

    try {
      const data = await biddingApi.getLiveState(id);
      const normalized = normalizeLiveState(data);
      setState(normalized);
      setTimerSeconds(normalized.remainingTimerSeconds);
      setIsTimerPaused(normalized.isTimerPaused);
      if (normalized.isTimerDisabled !== undefined) {
        setIsTimerDisabled(normalized.isTimerDisabled);
        localStorage.setItem('cricket_auction_timer_disabled', String(normalized.isTimerDisabled));
      }

      // Connect SignalR and join rooms
      await auctionSignalR.connect();
      await auctionSignalR.joinAuction(id);
      if (user?.teamId) {
        await auctionSignalR.joinTeam(user.teamId);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load live auction state');
    } finally {
      setIsLoading(false);
    }
  }, [user?.teamId]);

  // SignalR Event Listeners
  useEffect(() => {
    if (!auctionId) return;

    const unsubBid = auctionSignalR.onBidUpdated((bidData: any) => {
      setState((prev) => {
        if (!prev) return prev;
        const currentBids = prev.recentBids || [];
        const nextMin = bidData.nextMinimumBid || bidData.nextValidBid || (bidData.bidAmount ? bidData.bidAmount + 2500000 : prev.nextValidBid);
        const bidObj: BidHistory = {
          id: bidData.bidId || Date.now(),
          auctionId: bidData.auctionId || prev.auctionId,
          playerId: bidData.playerId || prev.currentPlayer?.id || 0,
          playerName: bidData.playerName || prev.currentPlayer?.displayName || 'Player',
          teamId: bidData.teamId,
          teamName: bidData.teamName,
          teamLogo: bidData.teamLogo,
          teamColor: bidData.teamPrimaryColor || bidData.teamColor,
          bidAmount: bidData.bidAmount,
          bidTime: bidData.bidTime || new Date().toISOString(),
          isValid: true,
          bidSequence: bidData.bidSequence || (currentBids.length + 1)
        };
        
        return {
          ...prev,
          currentBid: bidData.bidAmount,
          nextMinimumBid: nextMin,
          nextValidBid: nextMin,
          currentWinningTeamId: bidData.teamId,
          currentWinningTeamName: bidData.teamName,
          currentWinningTeamLogo: bidData.teamLogo,
          currentWinningTeamColor: bidData.teamPrimaryColor || bidData.teamColor,
          recentBids: [bidObj, ...currentBids.filter(b => b.id !== bidObj.id).slice(0, 19)],
          quickBidOptions: [nextMin, nextMin + 2500000, nextMin + 5000000, nextMin + 10000000]
        };
      });
      const timerSec = Number(bidData.remainingTimerSeconds ?? bidData.RemainingTimerSeconds ?? 20);
      setTimerSeconds(timerSec > 0 ? timerSec : 20);
      setIsTimerPaused(false);
    });

    const unsubPlayer = auctionSignalR.onPlayerChanged((newState: LiveAuctionState) => {
      const normalized = normalizeLiveState(newState);
      setState(normalized);
      setTimerSeconds(normalized.remainingTimerSeconds);
      setIsTimerPaused(normalized.isTimerPaused);
      if (normalized.isTimerDisabled !== undefined) {
        setIsTimerDisabled(normalized.isTimerDisabled);
        localStorage.setItem('cricket_auction_timer_disabled', String(normalized.isTimerDisabled));
      }
      setLatestSoldResult(null);
      setLatestUnsoldResult(null);
    });

    const unsubTimer = auctionSignalR.onTimerTick((timerData: any) => {
      if (typeof timerData === 'number') {
        setTimerSeconds(timerData);
      } else if (timerData && timerData.remainingSeconds !== undefined) {
        setTimerSeconds(timerData.remainingSeconds);
        setIsTimerPaused(!!timerData.isPaused);
        if (timerData.isDisabled !== undefined) {
          const dis = Boolean(timerData.isDisabled);
          setIsTimerDisabled(dis);
          localStorage.setItem('cricket_auction_timer_disabled', String(dis));
        } else if (timerData.isTimerDisabled !== undefined) {
          const dis = Boolean(timerData.isTimerDisabled);
          setIsTimerDisabled(dis);
          localStorage.setItem('cricket_auction_timer_disabled', String(dis));
        } else if (timerData.remainingSeconds === 0 && timerData.isPaused) {
          setIsTimerDisabled(true);
          localStorage.setItem('cricket_auction_timer_disabled', 'true');
        } else if (timerData.remainingSeconds > 0) {
          setIsTimerDisabled(false);
          localStorage.setItem('cricket_auction_timer_disabled', 'false');
        }
      }
    });

    const unsubSold = auctionSignalR.onPlayerSold((result: AuctionResult) => {
      setLatestSoldResult(result);
      // Trigger golden confetti celebration
      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#f59e0b', '#2563eb', '#2563eb', '#fbbf24', '#ffffff']
        });
      } catch (e) {
        console.warn('Confetti animation error:', e);
      }
    });

    const unsubUnsold = auctionSignalR.onPlayerUnsold((result: AuctionResult) => {
      setLatestUnsoldResult(result);
    });

    const unsubStatus = auctionSignalR.onAuctionStatusChanged((statusData: any) => {
      const statusVal = typeof statusData === 'object' ? statusData.status : statusData;
      const isCompleted = statusVal === 8 || statusVal === 'Completed' || statusVal === AuctionStatus.Completed;
      setState((prev) => (prev ? { 
        ...prev, 
        status: statusVal, 
        currentPlayer: isCompleted ? undefined : prev.currentPlayer 
      } : prev));
      if (isCompleted) {
        setLatestSoldResult(null);
        setLatestUnsoldResult(null);
      }
    });

    const unsubPurse = auctionSignalR.onPurseUpdated((team: any) => {
      const tm = team as any;
      setState((prev) => {
        if (!prev) return prev;
        const allTeams = (prev.allTeams || []).map((t) =>
          (t.teamId === tm.id || t.id === tm.id)
            ? {
                ...t,
                currentPurse: tm.currentPurse,
                squadCount: tm.playersBoughtCount ?? tm.totalSquadCount ?? t.squadCount,
                foreignCount: tm.foreignPlayersCount ?? tm.overseasCount ?? t.foreignCount
              }
            : t
        );
        return {
          ...prev,
          allTeams,
          teamPurses: allTeams
        };
      });
    });

    return () => {
      unsubBid();
      unsubPlayer();
      unsubTimer();
      unsubSold();
      unsubUnsold();
      unsubStatus();
      unsubPurse();
    };
  }, [auctionId]);

  // Reset timeout ref when current spotlight player changes
  useEffect(() => {
    handlingTimeoutPlayerIdRef.current = null;
  }, [state?.currentPlayer?.id]);

  // Local Timer countdown fallback when live with active player on floor
  useEffect(() => {
    const st: any = state?.status;
    const isLive = Boolean(
      state &&
      (
        st === AuctionStatus.Live ||
        st === 6 ||
        st === 'Live' ||
        (typeof st === 'string' && st.toLowerCase() === 'live')
      )
    );

    if (!isLive || isTimerPaused || isTimerDisabled || !state?.currentPlayer) return;

    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev > 1) {
          return prev - 1;
        }
        return 0;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [state?.status, state?.currentPlayer?.id, isTimerPaused, isTimerDisabled]);

  // Auto-advance to next player in queue when timer hits 0 (Only if enabled and timer is active)
  useEffect(() => {
    if (!auctionId || timerSeconds > 0 || !state?.currentPlayer || isTimerDisabled || !autoAdvanceOnExpire) return;

    const st: any = state.status;
    const isLive = Boolean(
      st === AuctionStatus.Live ||
      st === 6 ||
      st === 'Live' ||
      (typeof st === 'string' && st.toLowerCase() === 'live')
    );

    if (!isLive || isTimerPaused) return;

    const currentPlayerId = state.currentPlayer.id;
    if (handlingTimeoutPlayerIdRef.current === currentPlayerId) return;

    handlingTimeoutPlayerIdRef.current = currentPlayerId;

    const triggerTimeout = async () => {
      try {
        const nextState = await biddingApi.handleTimeout(auctionId, currentPlayerId);
        if (nextState) {
          const normalized = normalizeLiveState(nextState);
          setState(normalized);
          setTimerSeconds(normalized.remainingTimerSeconds || 20);
          setIsTimerPaused(normalized.isTimerPaused);
        }
      } catch (err) {
        console.error('Failed auto-advancing after timer expired', err);
        // Fallback: manually mark unsold/sold and bring next player
        try {
          if (!state.currentWinningTeamId) {
            await biddingApi.markUnsold(auctionId);
          } else {
            await biddingApi.markSold(auctionId);
          }
          const nextState = await biddingApi.nextPlayer(auctionId);
          if (nextState) {
            const normalized = normalizeLiveState(nextState);
            setState(normalized);
            setTimerSeconds(normalized.remainingTimerSeconds || 20);
          }
        } catch (fallbackErr) {
          console.error('Fallback auto-advance error', fallbackErr);
        }
      }
    };

    // Short 400ms delay so 00:00 timer is visible before smooth transition
    const timeoutTimer = setTimeout(() => {
      triggerTimeout();
    }, 400);

    return () => clearTimeout(timeoutTimer);
  }, [timerSeconds, auctionId, state?.currentPlayer?.id, state?.status, isTimerPaused, isTimerDisabled, autoAdvanceOnExpire, state?.currentWinningTeamId]);

  // Periodic background state heartbeat fallback (10s)
  const isSyncingRef = useRef<boolean>(false);
  useEffect(() => {
    if (!auctionId || !state || state.status !== AuctionStatus.Live) return;

    const syncInterval = setInterval(async () => {
      if (document.hidden || isSyncingRef.current) return;
      isSyncingRef.current = true;
      try {
        const data = await biddingApi.getLiveState(auctionId);
        setState((prev) => {
          if (!prev) return normalizeLiveState(data);
          if (
            prev.currentBid !== data.currentBid ||
            prev.currentWinningTeamId !== data.currentWinningTeamId ||
            prev.currentPlayer?.id !== data.currentPlayer?.id ||
            prev.status !== data.status
          ) {
            return normalizeLiveState(data);
          }
          return prev;
        });
      } catch (e) {
        // Silently catch background poll error
      } finally {
        isSyncingRef.current = false;
      }
    }, 10000);

    return () => clearInterval(syncInterval);
  }, [auctionId, state?.status]);

  const updateTimerDuration = async (seconds: number) => {
    if (!auctionId) return;
    try {
      setIsTimerDisabled(false);
      localStorage.setItem('cricket_auction_timer_disabled', 'false');
      await biddingApi.updateTimer(auctionId, seconds, isTimerPaused, false);
      setTimerSeconds(seconds);
    } catch (err: any) {
      console.error('Failed to update timer duration', err);
    }
  };

  const toggleTimerDisabled = async (disabled?: boolean) => {
    const nextVal = disabled !== undefined ? disabled : !isTimerDisabled;
    setIsTimerDisabled(nextVal);
    localStorage.setItem('cricket_auction_timer_disabled', String(nextVal));
    if (auctionId) {
      try {
        await biddingApi.updateTimer(auctionId, nextVal ? 0 : 20, nextVal, nextVal);
      } catch (err) {
        console.error('Failed syncing timer disable state', err);
      }
    }
  };

  const toggleTimerPaused = async (paused?: boolean) => {
    const nextVal = paused !== undefined ? paused : !isTimerPaused;
    setIsTimerPaused(nextVal);
    if (auctionId) {
      try {
        await biddingApi.updateTimer(auctionId, timerSeconds, nextVal, isTimerDisabled);
      } catch (err) {
        console.error('Failed syncing timer pause state', err);
      }
    }
  };

  const toggleAutoAdvance = (enabled?: boolean) => {
    const nextVal = enabled !== undefined ? enabled : !autoAdvanceOnExpire;
    setAutoAdvanceOnExpire(nextVal);
    localStorage.setItem('cricket_auction_auto_advance', String(nextVal));
  };

  const placeBid = async (bidAmount: number, teamId?: number) => {
    if (!auctionId || !state?.currentPlayer) return;

    try {
      const res = await biddingApi.placeBid({
        auctionId,
        playerId: state.currentPlayer.id,
        bidAmount,
        teamId
      });
      setTimerSeconds(20);
      setIsTimerPaused(false);
      return res;
    } catch (err: any) {
      throw new Error(err.message || 'Bid submission failed');
    }
  };

  const clearCelebration = useCallback(() => {
    setLatestSoldResult(null);
    setLatestUnsoldResult(null);
  }, []);

  const contextValue = useMemo(() => ({
    auctionId,
    state,
    isLoading,
    error,
    latestSoldResult,
    latestUnsoldResult,
    loadAuction,
    placeBid,
    clearCelebration,
    timerSeconds,
    isTimerPaused,
    isTimerDisabled,
    autoAdvanceOnExpire,
    updateTimerDuration,
    toggleTimerDisabled,
    toggleTimerPaused,
    toggleAutoAdvance
  }), [
    auctionId,
    state,
    isLoading,
    error,
    latestSoldResult,
    latestUnsoldResult,
    loadAuction,
    placeBid,
    clearCelebration,
    timerSeconds,
    isTimerPaused,
    isTimerDisabled,
    autoAdvanceOnExpire,
    updateTimerDuration,
    toggleTimerDisabled,
    toggleTimerPaused,
    toggleAutoAdvance
  ]);

  return (
    <LiveAuctionContext.Provider value={contextValue}>
      {children}
    </LiveAuctionContext.Provider>
  );
};

export const useLiveAuction = (): LiveAuctionContextType => {
  const context = useContext(LiveAuctionContext);
  if (!context) {
    throw new Error('useLiveAuction must be used within a LiveAuctionProvider');
  }
  return context;
};
