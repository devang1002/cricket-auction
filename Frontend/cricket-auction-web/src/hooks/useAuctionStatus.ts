import { useState, useEffect } from 'react';
import { biddingApi } from '../api/biddingApi';
import { auctionApi } from '../api/auctionApi';
import { AuctionStatus } from '../types';
import auctionSignalR from '../services/auctionSignalR';

export const useAuctionStatus = () => {
  const [isLive, setIsLive] = useState<boolean>(false);
  const [status, setStatus] = useState<AuctionStatus>(AuctionStatus.Scheduled);
  const [auctionName, setAuctionName] = useState<string>('Skyttus Premier League');
  const [activeAuctionId, setActiveAuctionId] = useState<number>(2);

  const checkStatus = async () => {
    try {
      const auctions = await auctionApi.getAuctions();
      const activeAuction = auctions.find(a => (a as any).isDeleted !== true && a.status !== AuctionStatus.Completed) || auctions[0];
      const targetId = activeAuction ? activeAuction.id : 2;
      setActiveAuctionId(targetId);

      const data = await biddingApi.getLiveState(targetId);
      if (data) {
        setStatus(data.status);
        const st: any = data.status;
        const live = st === AuctionStatus.Live || st === 6 || st === 'Live' || (typeof st === 'string' && st.toLowerCase() === 'live');
        setIsLive(Boolean(live));
        if (data.auctionName) setAuctionName(data.auctionName);
      }
    } catch {
      // ignore silently
    }
  };

  useEffect(() => {
    checkStatus();

    const unsub = auctionSignalR.onAuctionStatusChanged((newStatus: any) => {
      const s: any = typeof newStatus === 'object' ? newStatus.status : newStatus;
      const numStatus = typeof s === 'string' ? ((AuctionStatus as any)[s] ?? s) : s;
      setStatus(numStatus);
      const live = numStatus === AuctionStatus.Live || numStatus === 6 || s === 'Live' || (typeof s === 'string' && s.toLowerCase() === 'live');
      setIsLive(Boolean(live));
    });

    const interval = setInterval(checkStatus, 3000);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, []);

  return { isLive, status, auctionName, activeAuctionId };
};
