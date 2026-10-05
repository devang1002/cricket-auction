import React from 'react';
import { BidHistory } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { History, TrendingUp } from 'lucide-react';

interface BidHistoryFeedProps {
  bids?: BidHistory[];
}

export const BidHistoryFeed: React.FC<BidHistoryFeedProps> = ({ bids = [] }) => {
  const bidsList = bids || [];

  return (
    <div className="glass-panel rounded-2xl p-5 border border-slate-800 bg-slate-950/70 h-full flex flex-col">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
        <div className="flex items-center space-x-2">
          <History className="w-4 h-4 text-amber-400" />
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
            Live Bid History Feed
          </h3>
        </div>
        <span className="text-[10px] font-mono text-slate-500">{bidsList.length} Bids</span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-72">
        {bidsList.length > 0 ? (
          bidsList.map((bid, index) => (
            <div
              key={bid.id || index}
              className={`p-2.5 rounded-xl border transition-all flex items-center justify-between ${
                index === 0
                  ? 'bg-amber-500/10 border-amber-500/30 shadow-md shadow-amber-500/5'
                  : 'bg-slate-900/40 border-slate-800/80 text-slate-300'
              }`}
            >
              <div className="flex items-center space-x-3">
                {/* Team avatar or letter */}
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shadow"
                  style={{ backgroundColor: bid.teamColor || '#f59e0b', color: '#000' }}
                >
                  {bid.teamLogo ? (
                    <img src={bid.teamLogo} alt="" className="w-full h-full rounded-lg object-cover" />
                  ) : (
                    bid.teamName.charAt(0)
                  )}
                </div>

                <div>
                  <div className="text-xs font-bold text-white leading-tight">{bid.teamName}</div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    {formatDateTime(bid.bidTime)}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div
                  className={`text-sm font-black font-mono ${
                    index === 0 ? 'text-amber-400' : 'text-slate-200'
                  }`}
                >
                  {formatCurrency(bid.bidAmount)}
                </div>
                {index === 0 && (
                  <span className="text-[9px] font-bold uppercase text-emerald-400 font-mono">
                    CURRENT HIGHEST
                  </span>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="h-40 flex flex-col items-center justify-center text-center text-xs text-slate-500">
            <TrendingUp className="w-6 h-6 text-slate-700 mb-1" />
            <span>No bids placed on this player yet.</span>
          </div>
        )}
      </div>
    </div>
  );
};
