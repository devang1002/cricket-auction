import { useState, useEffect } from 'react';
import { auctionApi } from '../api/auctionApi';
import { AuctionStatus, Auction } from '../types';
import auctionSignalR from '../services/auctionSignalR';

export interface AuctionStatusState {
  isLive: boolean;
  status: AuctionStatus;
  auctionName: string;
  activeAuctionId: number;
}

// Global shared state & subscriber pool so all components share the same single instance
let globalState: AuctionStatusState = {
  isLive: false,
  status: AuctionStatus.Scheduled,
  auctionName: 'Cricket Premier League',
  activeAuctionId: 2,
};

let lastFetchTime = 0;
let inFlightPromise: Promise<void> | null = null;
const listeners = new Set<(state: AuctionStatusState) => void>();
let timerId: ReturnType<typeof setInterval> | null = null;
let signalRUnsub: (() => void) | null = null;

const notifyListeners = () => {
  listeners.forEach((listener) => listener(globalState));
};

const checkStatusShared = async (force: boolean = false): Promise<void> => {
  const now = Date.now();
  // Throttle: don't re-fetch if fetched within last 30 seconds unless forced
  if (!force && now - lastFetchTime < 30000) {
    return;
  }

  // Prevent multiple concurrent in-flight requests
  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    try {
      const auctions = await auctionApi.getAuctions();
      lastFetchTime = Date.now();

      if (Array.isArray(auctions) && auctions.length > 0) {
        // Find active or live auction
        const activeAuction =
          auctions.find(
            (a: Auction) =>
              (a as any).isDeleted !== true &&
              (a.status === AuctionStatus.Live || (a.status as any) === 6 || (a.status as any) === 'Live')
          ) ||
          auctions.find(
            (a: Auction) =>
              (a as any).isDeleted !== true &&
              a.status !== AuctionStatus.Completed &&
              (a.status as any) !== 8 &&
              (a.status as any) !== 'Completed'
          ) ||
          auctions[0];

        if (activeAuction) {
          const st: any = activeAuction.status;
          const live =
            st === AuctionStatus.Live ||
            st === 6 ||
            st === 'Live' ||
            (typeof st === 'string' && st.toLowerCase() === 'live');

          const numStatus =
            typeof st === 'string' ? ((AuctionStatus as any)[st] ?? AuctionStatus.Scheduled) : st;

          globalState = {
            isLive: Boolean(live),
            status: numStatus,
            auctionName: activeAuction.name || globalState.auctionName,
            activeAuctionId: activeAuction.id || globalState.activeAuctionId,
          };
          notifyListeners();
        }
      }
    } catch {
      // silently handle network error, do not break UI
    } finally {
      inFlightPromise = null;
    }
  })();

  return inFlightPromise;
};

// Global subscription manager for polling & SignalR
const subscribeGlobal = () => {
  if (listeners.size === 1) {
    // Initial fetch when first component mounts
    checkStatusShared();

    // Listen to real-time SignalR status updates
    signalRUnsub = auctionSignalR.onAuctionStatusChanged((newStatus: any) => {
      const s: any = typeof newStatus === 'object' ? newStatus.status : newStatus;
      const numStatus = typeof s === 'string' ? ((AuctionStatus as any)[s] ?? s) : s;
      const live =
        numStatus === AuctionStatus.Live ||
        numStatus === 6 ||
        s === 'Live' ||
        (typeof s === 'string' && s.toLowerCase() === 'live');

      globalState = {
        ...globalState,
        status: numStatus,
        isLive: Boolean(live),
      };
      notifyListeners();
      // Re-fetch full auction metadata on status changes
      checkStatusShared(true);
    });

    // Relaxed fallback sync every 30 seconds (single timer for the entire application)
    timerId = setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        checkStatusShared();
      }
    }, 30000);
  }
};

const unsubscribeGlobal = () => {
  if (listeners.size === 0) {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (signalRUnsub) {
      signalRUnsub();
      signalRUnsub = null;
    }
  }
};

export const useAuctionStatus = () => {
  const [state, setState] = useState<AuctionStatusState>(globalState);

  useEffect(() => {
    const listener = (newState: AuctionStatusState) => {
      setState(newState);
    };

    listeners.add(listener);
    subscribeGlobal();

    return () => {
      listeners.delete(listener);
      unsubscribeGlobal();
    };
  }, []);

  return state;
};
