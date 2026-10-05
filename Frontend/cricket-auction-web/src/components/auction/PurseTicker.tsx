import React from 'react';
import { TeamSummary } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { Coins, Users, AlertCircle } from 'lucide-react';

interface PurseTickerProps {
  teams?: any[];
  activeWinningTeamId?: number;
}

export const PurseTicker: React.FC<PurseTickerProps> = ({ teams = [], activeWinningTeamId }) => {
  const teamList = teams || [];

  return (
    <div className="glass-panel rounded-2xl p-4 border border-slate-800 bg-slate-950/80">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
        <div className="flex items-center space-x-2">
          <Coins className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
            Franchise Purses & Squad Status
          </h3>
        </div>
        <span className="text-[10px] font-mono text-slate-500">Live Balance</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {teamList.map((team) => {
          const tId = team.teamId ?? team.id;
          const isWinning = tId === activeWinningTeamId;
          const squadCount = team.squadCount ?? team.totalSquadCount ?? team.playersBoughtCount ?? 0;
          const maxSquad = team.maxSquadSize ?? 25;
          const foreignCount = team.foreignCount ?? team.overseasCount ?? team.foreignPlayersCount ?? 0;
          const maxForeign = team.maxForeign ?? team.maxForeignPlayers ?? 8;
          const isLow = team.isPurseLow ?? (team.currentPurse < 50000000);

          return (
            <div
              key={tId}
              className={`p-3 rounded-xl border transition-all ${
                isWinning
                  ? 'bg-amber-500/15 border-amber-500/50 shadow-lg shadow-amber-500/10 scale-[1.02]'
                  : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              {/* Team Short Code & Indicator */}
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-extrabold text-black uppercase font-mono shadow-sm"
                  style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                >
                  {team.shortCode || team.teamName?.slice(0, 3) || 'T'}
                </span>
                {isLow && (
                  <span title="Low Purse Warning">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                  </span>
                )}
              </div>

              {/* Franchise Name */}
              <div className="text-xs font-bold text-white truncate mb-1">
                {team.teamName}
              </div>

              {/* Remaining Purse */}
              <div className="text-sm font-black text-emerald-400 font-mono tracking-tight">
                {formatCurrency(team.currentPurse || 0)}
              </div>

              {/* Squad & Overseas Indicators */}
              <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                <span title="Total Squad Count">
                  Squad: {squadCount}/{maxSquad}
                </span>
                <span title="Overseas Players Count" className="text-amber-400">
                  ✈️ {foreignCount}/{maxForeign}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
