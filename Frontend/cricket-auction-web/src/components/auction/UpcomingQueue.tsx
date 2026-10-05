import React, { useState } from 'react';
import { AuctionQueueItem, AuctionResult } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { ListOrdered, CheckCircle2, XCircle, Trophy, UserCheck } from 'lucide-react';

interface UpcomingQueueProps {
  queue?: AuctionQueueItem[];
  soldPlayers?: AuctionResult[];
  totalSold?: number;
  totalUnsold?: number;
}

export const UpcomingQueue: React.FC<UpcomingQueueProps> = ({ 
  queue = [],
  soldPlayers = [],
  totalSold,
  totalUnsold
}) => {
  const [activeTab, setActiveTab] = useState<'UPCOMING' | 'SOLD' | 'UNSOLD'>('UPCOMING');
  const queueList = queue || [];
  const soldList = soldPlayers || [];

  return (
    <div className="glass-panel rounded-2xl p-4 border border-slate-800 bg-slate-950/80">
      
      {/* Header with Switchable Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 mb-3 gap-2">
        <div className="flex items-center space-x-2">
          <ListOrdered className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
            Live Player Roster & Pool Status
          </h3>
        </div>

        {/* Tab Switcher Pills */}
        <div className="flex items-center space-x-1 text-xs font-mono">
          <button
            type="button"
            onClick={() => setActiveTab('UPCOMING')}
            className={`px-3 py-1 rounded-xl font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'UPCOMING'
                ? 'bg-amber-400 text-black shadow-md shadow-amber-400/20'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <span>🟡 In Queue ({queueList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('SOLD')}
            className={`px-3 py-1 rounded-xl font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'SOLD'
                ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                : 'bg-slate-900 border border-slate-800 text-emerald-400 hover:text-emerald-300'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>🟢 Sold ({soldList.length > 0 ? soldList.length : totalSold || 0})</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Upcoming Queue */}
      {activeTab === 'UPCOMING' && (
        <div className="flex items-center space-x-3 overflow-x-auto pb-2 scrollbar-thin">
          {queueList.length > 0 ? (
            queueList.map((item, index) => (
              <div
                key={item.id}
                className="min-w-[210px] p-3 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition shrink-0 flex items-center space-x-3"
              >
                <div className="relative">
                  <img
                    src={item.playerImage || item.profileImage || `https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80`}
                    alt={item.playerName}
                    className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80';
                    }}
                  />
                  <span className="absolute -bottom-1 -right-1 px-1 text-[8px] font-mono bg-slate-950 border border-slate-700 rounded text-cyan-400 font-bold">
                    #{index + 1}
                  </span>
                </div>

                <div className="overflow-hidden">
                  <div className="text-xs font-bold text-white truncate flex items-center space-x-1">
                    <span>{item.playerName}</span>
                    {item.isOverseas && (
                      <span className="text-[8px] px-1 py-0.2 rounded bg-purple-500/20 text-purple-300 font-bold">
                        OS
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center space-x-1">
                    <span className="text-amber-400">{formatPlayerType(item.playerType)}</span>
                    <span>•</span>
                    <span>{item.country}</span>
                  </div>
                  <div className="text-[11px] font-bold text-amber-400 font-mono mt-0.5">
                    {formatCurrency(item.basePrice)}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-xs text-slate-500 py-4 text-center w-full font-mono">
              No upcoming players currently in queue.
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Sold Players */}
      {activeTab === 'SOLD' && (
        <div className="flex items-center space-x-3 overflow-x-auto pb-2 scrollbar-thin">
          {soldList.length > 0 ? (
            soldList.map((item) => (
              <div
                key={item.id}
                className="min-w-[240px] p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 hover:border-emerald-500/50 transition shrink-0 flex items-center space-x-3 shadow-lg shadow-emerald-950/10"
              >
                <div className="relative">
                  <img
                    src={item.playerImage || `https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80`}
                    alt={item.playerName}
                    className="w-11 h-11 rounded-xl object-cover border border-emerald-500/40"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80';
                    }}
                  />
                  <span className="absolute -bottom-1 -right-1 px-1 py-0.2 text-[8px] font-mono bg-emerald-500 text-black font-black rounded uppercase">
                    SOLD
                  </span>
                </div>

                <div className="overflow-hidden flex-1">
                  <div className="text-xs font-bold text-white truncate flex items-center space-x-1">
                    <span>{item.playerName}</span>
                    {item.isOverseas && (
                      <span className="text-[8px] px-1 py-0.2 rounded bg-purple-500/20 text-purple-300 font-bold">
                        OS
                      </span>
                    )}
                  </div>
                  
                  {/* Winning Team & Price */}
                  <div className="text-[10px] text-emerald-400 font-bold flex items-center space-x-1 mt-0.5 truncate">
                    <Trophy className="w-3 h-3 text-amber-400 shrink-0" />
                    <span className="truncate">{item.winningTeamName || 'Franchise'}</span>
                  </div>

                  <div className="text-xs font-black text-amber-400 font-mono mt-0.5">
                    {formatCurrency(item.finalPrice || item.basePrice)}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-xs text-slate-500 py-4 text-center w-full font-mono">
              No players sold yet in this auction session.
            </div>
          )}
        </div>
      )}

    </div>
  );
};
