import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useLiveAuction } from '../../contexts/LiveAuctionContext';
import { useAuth } from '../../contexts/AuthContext';
import { SpotlightPlayerCard } from '../../components/auction/SpotlightPlayerCard';
import { LiveBidPanel } from '../../components/auction/LiveBidPanel';
import { BidHistoryFeed } from '../../components/auction/BidHistoryFeed';
import { PurseTicker } from '../../components/auction/PurseTicker';
import { UpcomingQueue } from '../../components/auction/UpcomingQueue';
import { AuctioneerControlBar } from '../../components/auction/AuctioneerControlBar';
import { SoldCelebrationModal } from '../../components/auction/SoldCelebrationModal';
import { Gavel, Radio, AlertCircle, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { auctionApi } from '../../api/auctionApi';
import { auctionSignalR } from '../../services/auctionSignalR';
import { useToast } from '../../components/common/ToastProvider';
import { AuctionSpotlightSkeleton } from '../../components/common/Skeletons';
import { SectionErrorBoundary } from '../../components/common/ErrorBoundary';

export const LiveAuctionRoom: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const auctionId = parseInt(id || '1', 10);
  const { isAuctioneer, isSuperAdmin, isAdmin } = useAuth();
  const { toast } = useToast();
  const [signalRStatus, setSignalRStatus] = useState<'connected' | 'reconnecting' | 'disconnected'>('connected');
  const [isManualReconnecting, setIsManualReconnecting] = useState(false);
  const prevStatusRef = useRef<'connected' | 'reconnecting' | 'disconnected'>('connected');
  const {
    state,
    isLoading,
    error,
    loadAuction,
    placeBid,
    latestSoldResult,
    latestUnsoldResult,
    clearCelebration,
    timerSeconds,
    isTimerPaused
  } = useLiveAuction();

  // SignalR connection status monitoring with transition deduplication
  useEffect(() => {
    const unsub = auctionSignalR.onStatusChange((status) => {
      setSignalRStatus(status);
      if (prevStatusRef.current === status) return;
      prevStatusRef.current = status;

      if (status === 'reconnecting') {
        toast.warning('Reconnecting', 'Attempting to restore live floor connection...', 3000);
      } else if (status === 'connected') {
        toast.success('Live Floor Connected', 'Real-time auction sync active.', 3000);
      } else if (status === 'disconnected') {
        toast.error('Connection Lost', 'Live floor disconnected. Auto-retrying...', 4000);
      }
    });
    return unsub;
  }, [toast]);

  const handleManualReconnect = async () => {
    setIsManualReconnecting(true);
    try {
      await auctionSignalR.reconnect();
      await loadAuction(auctionId);
      toast.success('Reconnected', 'Live floor connection restored.');
    } catch (err: any) {
      toast.error('Reconnect Failed', 'Could not re-establish live connection. Please refresh the page.');
    } finally {
      setIsManualReconnecting(false);
    }
  };

  useEffect(() => {
    loadAuction(auctionId);
  }, [auctionId, loadAuction]);

  if (isLoading && !state) {
    return <AuctionSpotlightSkeleton />;
  }

  if (error && !state) {
    return (
      <div className="p-8 rounded-2xl glass-panel bg-red-500/10 border border-red-500/30 text-center max-w-lg mx-auto mt-12">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-white">Live Floor Error</h3>
        <p className="text-xs text-slate-400 mt-1 mb-4">{error}</p>
        <button
          onClick={() => loadAuction(auctionId)}
          className="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold text-xs hover:bg-slate-700 inline-flex items-center space-x-2"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Retry Connection</span>
        </button>
      </div>
    );
  }

  const showAuctioneerControls = isAuctioneer || isSuperAdmin || isAdmin;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Live Floor Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          {(state?.status as any) === 6 || (state?.status as any) === 'Live' ? (
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-black tracking-wider sports-badge animate-pulse">
              <Radio className="w-3.5 h-3.5" />
              <span>LIVE AUCTION FLOOR</span>
            </div>
          ) : (state?.status as any) === 7 || (state?.status as any) === 'Paused' ? (
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-400 text-xs font-black tracking-wider sports-badge">
              <Radio className="w-3.5 h-3.5" />
              <span>AUCTION PAUSED</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-500/40 text-blue-400 text-xs font-black tracking-wider sports-badge">
              <Gavel className="w-3.5 h-3.5" />
              <span>AUCTION STANDBY</span>
            </div>
          )}
          <h1 className="text-xl sm:text-2xl font-black text-white font-display tracking-tight">
            {state?.auctionName || 'Cricket Auction Premier League'}
          </h1>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          {(isSuperAdmin || isAdmin || isAuctioneer) && (
            <button
              onClick={async () => {
                try {
                  const res = await auctionApi.syncToCricketHeroes(auctionId);
                  alert(res?.data?.message || res?.message || 'Successfully synced auction squads to CricketHeroes!');
                } catch (err: any) {
                  alert(err?.response?.data?.message || 'Failed to sync to CricketHeroes. Ensure CricketHeroes backend is running.');
                }
              }}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition cursor-pointer"
              title="Sync sold rosters to CricketHeroes for match scoring and fixtures (Organizer Only)"
            >
              <span>⚡ Sync to CricketHeroes</span>
            </button>
          )}

          <a
            href={isSuperAdmin || isAdmin || isAuctioneer ? "http://localhost:5175/admin/matches" : "http://localhost:5175"}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1 transition"
          >
            <span>Match Hub ↗</span>
          </a>

          <div className="flex items-center space-x-2 text-xs font-mono">
            <span className="text-slate-400">SignalR:</span>
            {signalRStatus === 'connected' && (
              <span className="text-emerald-400 font-bold flex items-center space-x-1">
                <Wifi className="w-3.5 h-3.5" />
                <span>LIVE</span>
              </span>
            )}
            {signalRStatus === 'reconnecting' && (
              <span className="text-amber-400 font-bold flex items-center space-x-1 animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>RECONNECTING</span>
              </span>
            )}
            {signalRStatus === 'disconnected' && (
              <button
                onClick={handleManualReconnect}
                disabled={isManualReconnecting}
                className="px-2 py-0.5 rounded-md bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 font-bold flex items-center space-x-1 transition cursor-pointer"
                title="Click to reconnect to live floor"
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>{isManualReconnecting ? 'RECONNECTING...' : 'OFFLINE (RETRY)'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Disconnect Alert Banner with Instant Reconnect */}
      {signalRStatus === 'disconnected' && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs shadow-lg shadow-red-950/40 animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <WifiOff className="w-4 h-4 text-red-400 shrink-0" />
            <span>
              <strong className="text-red-300 font-bold">Lost live floor connection.</strong> Backend or network connection was interrupted. Automatic background reconnect is running...
            </span>
          </div>
          <button
            onClick={handleManualReconnect}
            disabled={isManualReconnecting}
            className="px-3.5 py-1.5 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 shadow-md shadow-red-500/30 transition cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isManualReconnecting ? 'animate-spin' : ''}`} />
            <span>{isManualReconnecting ? 'Connecting...' : 'Reconnect Now'}</span>
          </button>
        </div>
      )}

      {/* Auctioneer Floating / Top Command Bar */}
      {showAuctioneerControls && state && (
        <AuctioneerControlBar
          auctionId={auctionId}
          state={state}
          onRefresh={() => loadAuction(auctionId)}
        />
      )}

      {/* Main Live Stage Layout: Player Spotlight Card + Live Bidding Panel */}
      {state && (
        <SectionErrorBoundary label="Player Spotlight">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left / Center Spotlight Player */}
            <div className="lg:col-span-7">
              {state.currentPlayer ? (
                <SpotlightPlayerCard
                  player={state.currentPlayer}
                  registration={state.currentRegistration || state.currentPlayerRegistration}
                />
              ) : (
                <div className="glass-panel rounded-3xl p-12 text-center border border-slate-800 bg-slate-900/60 h-full flex flex-col items-center justify-center">
                  <Gavel className="w-16 h-16 text-slate-700 mb-4 animate-bounce" />
                  <h3 className="text-xl font-bold text-white font-display">Auction Floor Standing By</h3>
                  <p className="text-xs text-slate-400 max-w-sm mt-1">
                    The auctioneer will bring the next queued player to the spotlight shortly.
                  </p>
                </div>
              )}
            </div>

            {/* Right Live Bidding Panel & Real-time Bid Feed */}
            <div className="lg:col-span-5 flex flex-col space-y-6">
              <LiveBidPanel
                state={state}
                onPlaceBid={placeBid}
                timerSeconds={timerSeconds}
                isTimerPaused={isTimerPaused}
              />
            </div>
          </div>
        </SectionErrorBoundary>
      )}

      {/* Real-time Bid Feed & Upcoming Queue */}
      {state && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <BidHistoryFeed bids={state.recentBids || []} />
          </div>
          <div className="lg:col-span-8">
            <UpcomingQueue
              queue={state.upcomingQueue || state.upcomingPlayers || []}
              soldPlayers={state.recentlySoldPlayers || []}
              totalSold={state.totalSold}
              totalUnsold={state.totalUnsold}
            />
          </div>
        </div>
      )}

      {/* Franchise Purses Bar */}
      {state && (
        <PurseTicker
          teams={state.allTeams || state.teamPurses || []}
          activeWinningTeamId={state.currentWinningTeamId}
        />
      )}

      {/* Celebration Popup Modal on SOLD / UNSOLD */}
      <SoldCelebrationModal
        soldResult={latestSoldResult}
        unsoldResult={latestUnsoldResult}
        onClose={clearCelebration}
      />

    </div>
  );
};
