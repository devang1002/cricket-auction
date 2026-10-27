import React, { useEffect, useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { useLiveAuction } from '../../contexts/LiveAuctionContext';
import { SpotlightPlayerCard } from '../../components/auction/SpotlightPlayerCard';
import { LiveBidPanel } from '../../components/auction/LiveBidPanel';
import { AuctioneerControlBar } from '../../components/auction/AuctioneerControlBar';
import { BidHistoryFeed } from '../../components/auction/BidHistoryFeed';
import { UpcomingQueue } from '../../components/auction/UpcomingQueue';
import { SoldCelebrationModal } from '../../components/auction/SoldCelebrationModal';
import { biddingApi } from '../../api/biddingApi';
import { Gavel, FastForward, Play, Pause, AlertCircle, RotateCcw, Trophy } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { formatCurrency } from '../../utils/formatters';
import { useNavigate } from 'react-router-dom';
import { AuctionStatus } from '../../types';

export const AuctioneerConsole: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    loadAuction,
    placeBid,
    latestSoldResult,
    latestUnsoldResult,
    clearCelebration,
    timerSeconds,
    isTimerPaused
  } = useLiveAuction();

  const [reauctionModalOpen, setReauctionModalOpen] = useState(false);
  const [selectedUnsoldPlayerId, setSelectedUnsoldPlayerId] = useState<number | null>(null);
  const [discountedBasePrice, setDiscountedBasePrice] = useState<number>(10000000);

  useEffect(() => {
    loadAuction(1);
  }, [loadAuction]);

  const handleTriggerReauction = async () => {
    if (!selectedUnsoldPlayerId) return;
    try {
      await biddingApi.reAuctionPlayer(1, selectedUnsoldPlayerId, discountedBasePrice);
      setReauctionModalOpen(false);
      await loadAuction(1);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Official Auctioneer Gavel Console"
        subtitle="Live floor adjudication, hammer controls, timer resets, and unsold player re-auction workflows"
        badge="GAVEL DESK"
      >
        <button
          onClick={() => setReauctionModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 text-xs font-bold flex items-center space-x-2 transition"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Queue Re-Auction Round</span>
        </button>
      </PageHeader>

      {/* Auctioneer Control Bar */}
      {state && (
        <AuctioneerControlBar
          auctionId={1}
          state={state}
          onRefresh={() => loadAuction(1)}
        />
      )}

      {/* Main Floor Stage */}
      {state && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            {state.currentPlayer ? (
              <SpotlightPlayerCard
                player={state.currentPlayer}
                registration={state.currentRegistration}
              />
            ) : (state.status as any) === 8 || (state.status as any) === 'Completed' || state.status === AuctionStatus.Completed ? (
              <div className="glass-panel rounded-3xl p-10 text-center border border-emerald-500/40 bg-gradient-to-b from-slate-900/90 to-emerald-950/30 h-full flex flex-col items-center justify-center space-y-4 shadow-2xl">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-400 shadow-xl shadow-emerald-500/20 animate-bounce">
                  <Trophy className="w-10 h-10" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-white font-display tracking-tight">AUCTION CONCLUDED</h3>
                  <p className="text-sm text-emerald-300 font-semibold mt-1">
                    All queued players have been auctioned!
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mt-2">
                    The official bidding session has concluded. All sold players have been allocated to their franchise squads.
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={() => navigate('/dashboard')}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition shadow-lg shadow-emerald-500/20"
                  >
                    View Overview Dashboard
                  </button>
                </div>
              </div>
            ) : (
              <div className="glass-panel rounded-3xl p-12 text-center border border-slate-800 bg-slate-900/60 h-full flex flex-col items-center justify-center">
                <Gavel className="w-16 h-16 text-slate-700 mb-4" />
                <h3 className="text-xl font-bold text-white font-display">Auction Floor Standing By</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Click 'NEXT IN QUEUE' on the control bar above to bring a player to the spotlight.
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <LiveBidPanel
              state={state}
              onPlaceBid={placeBid}
              timerSeconds={timerSeconds}
              isTimerPaused={isTimerPaused}
            />
          </div>
        </div>
      )}

      {/* Real-time Bid Stream and Queue */}
      {state && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <BidHistoryFeed bids={state.recentBids} />
          </div>
          <div className="lg:col-span-7">
            <UpcomingQueue queue={state.upcomingQueue} />
          </div>
        </div>
      )}

      {/* Re-Auction Modal */}
      <Modal
        isOpen={reauctionModalOpen}
        onClose={() => setReauctionModalOpen(false)}
        title="Re-Auction Unsold Player"
        subtitle="Bring an unsold player back to the bidding floor with an optional discounted base price"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Player ID</label>
            <input
              type="number"
              placeholder="Enter Player ID..."
              onChange={(e) => setSelectedUnsoldPlayerId(parseInt(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Revised Base Price (₹)</label>
            <input
              type="number"
              value={discountedBasePrice}
              onChange={(e) => setDiscountedBasePrice(parseFloat(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
            />
          </div>

          <div className="pt-3 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setReauctionModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleTriggerReauction}
              className="px-5 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-bold uppercase tracking-wider shadow-lg shadow-purple-500/20"
            >
              Queue For Re-Auction
            </button>
          </div>
        </div>
      </Modal>

      {/* Sold Celebration */}
      <SoldCelebrationModal
        soldResult={latestSoldResult}
        unsoldResult={latestUnsoldResult}
        onClose={clearCelebration}
        onAdvanceNext={() => biddingApi.nextPlayer(1)}
        autoAdvanceDelay={3}
      />
    </div>
  );
};
