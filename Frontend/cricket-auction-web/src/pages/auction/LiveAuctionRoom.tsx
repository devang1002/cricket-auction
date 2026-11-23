import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveAuction } from '../../contexts/LiveAuctionContext';
import { useAuth } from '../../contexts/AuthContext';
import { SpotlightPlayerCard } from '../../components/auction/SpotlightPlayerCard';
import { LiveBidPanel } from '../../components/auction/LiveBidPanel';
import { BidHistoryFeed } from '../../components/auction/BidHistoryFeed';
import { PurseTicker } from '../../components/auction/PurseTicker';
import { UpcomingQueue } from '../../components/auction/UpcomingQueue';
import { AuctioneerControlBar } from '../../components/auction/AuctioneerControlBar';
import { SoldCelebrationModal } from '../../components/auction/SoldCelebrationModal';
import { Gavel, Radio, AlertCircle, RefreshCw, ChevronDown, CheckCircle, Wifi, WifiOff, X, Trophy, RotateCcw } from 'lucide-react';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { auctionApi } from '../../api/auctionApi';
import { biddingApi } from '../../api/biddingApi';
import { auctionSignalR } from '../../services/auctionSignalR';
import { useToast } from '../../components/common/ToastProvider';
import { AuctionSpotlightSkeleton } from '../../components/common/Skeletons';
import { SectionErrorBoundary } from '../../components/common/ErrorBoundary';
import { Auction, AuctionStatus } from '../../types';

export const LiveAuctionRoom: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const auctionId = parseInt(id || '1', 10);
  const { isAuctioneer, isSuperAdmin, isAdmin } = useAuth();
  const { toast } = useToast();
  const [signalRStatus, setSignalRStatus] = useState<'connected' | 'reconnecting' | 'disconnected'>(() => auctionSignalR.getStatus());
  const [isManualReconnecting, setIsManualReconnecting] = useState(false);
  const [isBannerDismissed, setIsBannerDismissed] = useState(false);
  const prevStatusRef = useRef<'connected' | 'reconnecting' | 'disconnected'>(auctionSignalR.getStatus());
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

  // All Auctions State for Dropdown Selector
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loadingAuctions, setLoadingAuctions] = useState<boolean>(true);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const handleResetAuction = async () => {
    try {
      setIsResetting(true);
      await biddingApi.resetAuction(auctionId);
      await loadAuction(auctionId);
      setConfirmResetOpen(false);
      toast.success('Auction Reset', 'Auction state has been reset to Ready with queue restored.');
    } catch (err: any) {
      toast.error('Reset Failed', err.message || 'Could not reset auction.');
    } finally {
      setIsResetting(false);
    }
  };

  // Fetch all available auctions for switcher dropdown
  useEffect(() => {
    let isMounted = true;
    const fetchAuctions = async () => {
      try {
        const list = await auctionApi.getAuctions();
        if (isMounted) {
          setAuctions(list);
          // If no specific auction id in route, navigate to live or first auction
          if (!id && list.length > 0) {
            const activeOrFirst = list.find(a => (a.status as any) === 6 || (a.status as any) === 'Live' || a.status === AuctionStatus.Live) || list[0];
            navigate(`/auction/${activeOrFirst.id}`, { replace: true });
          }
        }
      } catch (err) {
        console.error('Failed to load auction list for dropdown:', err);
      } finally {
        if (isMounted) {
          setLoadingAuctions(false);
        }
      }
    };
    fetchAuctions();
    return () => { isMounted = false; };
  }, [id, navigate]);

  // SignalR connection status monitoring with transition deduplication
  useEffect(() => {
    const unsub = auctionSignalR.onStatusChange((status) => {
      setSignalRStatus(status);
      if (status === 'connected') {
        setIsBannerDismissed(false);
      }
      if (prevStatusRef.current === status) return;
      prevStatusRef.current = status;
    });
    return unsub;
  }, []);

  const handleManualReconnect = async () => {
    setIsManualReconnecting(true);
    setSignalRStatus('reconnecting');
    try {
      await auctionSignalR.reconnect();
      setSignalRStatus('connected');
      setIsBannerDismissed(false);
      await loadAuction(auctionId);
      toast.success('Live Floor Connected', 'Real-time auction sync restored.');
    } catch (err: any) {
      setSignalRStatus('disconnected');
      toast.error('Reconnect Failed', 'Could not re-establish live connection. Please refresh the page.');
    } finally {
      setIsManualReconnecting(false);
    }
  };

  useEffect(() => {
    loadAuction(auctionId);
  }, [auctionId, loadAuction]);

  const showAuctioneerControls = isAuctioneer || isSuperAdmin || isAdmin;
  const currentAuctionStatus = state?.status;

  const getAuctionStatusBadge = (status: any) => {
    if (status === 6 || status === 'Live' || status === AuctionStatus.Live) return '🔴 Live';
    if (status === 7 || status === 'Paused' || status === AuctionStatus.Paused) return '⏸️ Paused';
    if (status === 8 || status === 'Completed' || status === AuctionStatus.Completed) return '✅ Completed';
    if (status === 5 || status === 'Ready' || status === AuctionStatus.Ready) return '⚡ Ready';
    if (status === 2 || status === 'Scheduled' || status === AuctionStatus.Scheduled) return '📅 Scheduled';
    return '⏳ Standby';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">

      {/* Live Floor Header Bar with All Auctions Dropdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3 flex-wrap gap-y-2">
          {/* Dynamic Auction Status Pill */}
          {(currentAuctionStatus as any) === 6 || (currentAuctionStatus as any) === 'Live' || currentAuctionStatus === AuctionStatus.Live ? (
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-bold tracking-wider shrink-0">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              <span>LIVE FLOOR</span>
            </div>
          ) : (currentAuctionStatus as any) === 7 || (currentAuctionStatus as any) === 'Paused' || currentAuctionStatus === AuctionStatus.Paused ? (
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold tracking-wider shrink-0">
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              <span>AUCTION PAUSED</span>
            </div>
          ) : (currentAuctionStatus as any) === 8 || (currentAuctionStatus as any) === 'Completed' || currentAuctionStatus === AuctionStatus.Completed ? (
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-bold tracking-wider shrink-0">
              <CheckCircle className="w-3.5 h-3.5" />
              <span>AUCTION COMPLETED</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold tracking-wider shrink-0">
              <Gavel className="w-3.5 h-3.5 text-slate-400" />
              <span>AUCTION STANDBY</span>
            </div>
          )}

          {/* All Auctions Dropdown Selector */}
          <div className="relative inline-flex items-center group">
            <select
              id="auction-room-selector"
              value={auctionId}
              onChange={(e) => {
                const newId = Number(e.target.value);
                if (newId && newId !== auctionId) {
                  navigate(`/auction/${newId}`);
                }
              }}
              className="appearance-none bg-slate-900/95 hover:bg-slate-800/90 text-white font-black text-lg sm:text-2xl pl-4 pr-10 py-1.5 rounded-xl border border-slate-700/80 hover:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/30 font-display cursor-pointer shadow-sm transition max-w-[280px] sm:max-w-md lg:max-w-xl truncate"
              title="Select an auction from all available tournaments to switch the live floor"
            >
              {loadingAuctions ? (
                <option value={auctionId} className="bg-slate-950 text-white py-1">
                  {state?.auctionName || 'Loading Auctions...'}
                </option>
              ) : auctions.length > 0 ? (
                auctions.map((a) => (
                  <option key={a.id} value={a.id} className="bg-slate-950 text-white py-1.5 font-bold">
                    {a.name} ({getAuctionStatusBadge(a.status)})
                  </option>
                ))
              ) : (
                <option value={auctionId} className="bg-slate-950 text-white py-1.5">
                  {state?.auctionName || `Auction #${auctionId}`}
                </option>
              )}
              {auctions.length > 0 && !auctions.some(a => a.id === auctionId) && (
                <option value={auctionId} className="bg-slate-950 text-white py-1.5">
                  {state?.auctionName || `Auction #${auctionId}`} (Active)
                </option>
              )}
            </select>
            <ChevronDown className="w-5 h-5 text-slate-400 group-hover:text-blue-400 absolute right-3 pointer-events-none transition" />
          </div>

          {isLoading && (
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-300 text-xs font-mono shrink-0">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
              <span className="hidden sm:inline">Connecting...</span>
            </div>
          )}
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
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-blue-500/40 text-slate-200 hover:text-white font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
              title="Sync sold rosters to CricketHeroes for match scoring and fixtures (Organizer Only)"
            >
              <span className="text-blue-400">⚡</span>
              <span>Sync to CricketHeroes</span>
            </button>
          )}

          <a
            href={isSuperAdmin || isAdmin || isAuctioneer ? "http://localhost:5175/admin/matches" : "http://localhost:5175"}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1 transition"
          >
            <span>Match Hub ↗</span>
          </a>

          <div className="flex items-center space-x-2 text-xs font-mono">
            <span className="text-slate-400">SignalR:</span>
            {signalRStatus === 'connected' && (
              <span className="text-blue-400 font-bold flex items-center space-x-1">
                <Wifi className="w-3.5 h-3.5" />
                <span>LIVE</span>
              </span>
            )}
            {signalRStatus === 'reconnecting' && (
              <span className="text-slate-400 font-bold flex items-center space-x-1 animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
                <span>RECONNECTING</span>
              </span>
            )}
            {signalRStatus === 'disconnected' && (
              <button
                onClick={handleManualReconnect}
                disabled={isManualReconnecting}
                className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold flex items-center space-x-1 transition cursor-pointer"
                title="Click to reconnect to live floor"
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>{isManualReconnecting ? 'RECONNECTING...' : 'OFFLINE (RETRY)'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Disconnect Alert Banner with Instant Reconnect & Dismiss */}
      {signalRStatus === 'disconnected' && !isBannerDismissed && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs shadow-lg shadow-red-950/40 animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <WifiOff className="w-4 h-4 text-red-400 shrink-0" />
            <span>
              <strong className="text-red-300 font-bold">Lost live floor connection.</strong> Backend or network connection was interrupted. Automatic background reconnect is running...
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleManualReconnect}
              disabled={isManualReconnecting}
              className="px-3.5 py-1.5 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 shadow-md shadow-red-500/30 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isManualReconnecting ? 'animate-spin' : ''}`} />
              <span>{isManualReconnecting ? 'Connecting...' : 'Reconnect Now'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsBannerDismissed(true)}
              className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
              title="Dismiss banner"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Error View with Retainable Dropdown */}
      {error && !state ? (
        <div className="p-8 rounded-2xl glass-panel bg-red-500/10 border border-red-500/30 text-center max-w-lg mx-auto mt-8">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">Live Floor Error</h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">{error}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => loadAuction(auctionId)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold text-xs hover:bg-slate-700 inline-flex items-center space-x-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry Connection</span>
            </button>
            {auctions.length > 1 && (
              <span className="text-xs text-slate-400 font-medium">
                or choose another auction from the dropdown above
              </span>
            )}
          </div>
        </div>
      ) : isLoading && !state ? (
        <AuctionSpotlightSkeleton />
      ) : (
        <>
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
                  ) : (currentAuctionStatus as any) === 8 || (currentAuctionStatus as any) === 'Completed' || currentAuctionStatus === AuctionStatus.Completed ? (
                    <div className="glass-panel rounded-2xl p-10 text-center border border-slate-800 bg-slate-900/60 h-full flex flex-col items-center justify-center space-y-4 shadow-xl">
                      <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-md">
                        <Trophy className="w-8 h-8" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-black text-white font-display tracking-tight">AUCTION CONCLUDED</h3>
                        <p className="text-sm text-blue-400 font-semibold mt-1">
                          All queued players have been auctioned!
                        </p>
                        <p className="text-xs text-slate-400 max-w-md mt-2 leading-relaxed">
                          The official bidding session has concluded. All sold players have been allocated to their franchise squads.
                        </p>
                      </div>
                        <div className="flex items-center flex-wrap justify-center gap-3 pt-2">
                          <button
                            onClick={() => navigate('/dashboard')}
                            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm"
                          >
                            View Overview Dashboard
                          </button>
                          {showAuctioneerControls && (
                            <button
                              onClick={() => setConfirmResetOpen(true)}
                              className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs uppercase tracking-wider transition shadow-sm flex items-center space-x-2"
                            >
                              <RotateCcw className="w-4 h-4 text-blue-400" />
                              <span>Restart / Reset Auction</span>
                            </button>
                          )}
                        </div>
                      </div>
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
            onAdvanceNext={showAuctioneerControls ? () => biddingApi.nextPlayer(auctionId) : undefined}
            autoAdvanceDelay={3}
          />
        </>
      )}

      {/* Confirmation Modal for Resetting Auction */}
      <ConfirmModal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={handleResetAuction}
        title="Reset & Restart Auction?"
        message="This will reset the auction back to Ready status, restore all players back to the queue (Round 1), refund player purchase costs back to franchise purse balances, and remove auction squad assignments. Are you sure you want to proceed?"
        confirmText="Yes, Reset Auction"
        confirmVariant="warning"
        isLoading={isResetting}
      />
    </div>
  );
};
