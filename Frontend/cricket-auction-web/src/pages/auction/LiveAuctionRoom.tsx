import React, { useEffect } from 'react';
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
import { Gavel, Radio, AlertCircle, RefreshCw } from 'lucide-react';

export const LiveAuctionRoom: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const auctionId = parseInt(id || '1', 10);
  const { isAuctioneer, isSuperAdmin, isAdmin } = useAuth();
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

  useEffect(() => {
    loadAuction(auctionId);
  }, [auctionId, loadAuction]);

  if (isLoading && !state) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 animate-spin flex items-center justify-center text-amber-400">
          <Gavel className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-slate-400 font-mono">Connecting to Live Auction Floor...</p>
      </div>
    );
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
            {state?.auctionName || 'PCL 2027 Mega Player Auction'}
          </h1>
        </div>

        <div className="flex items-center space-x-2 text-xs font-mono text-slate-400">
          <span>SignalR Status: </span>
          <span className="text-emerald-400 font-bold flex items-center space-x-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            <span>SYNCED</span>
          </span>
        </div>
      </div>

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
