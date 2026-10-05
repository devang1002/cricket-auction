import React from 'react';
import { Player, PlayerRegistration, BowlingStyle } from '../../types';
import { formatCurrency, formatPlayerType, formatBattingStyle, formatBowlingStyle } from '../../utils/formatters';
import { Globe, Shield, Award, Activity, Zap } from 'lucide-react';

interface SpotlightPlayerCardProps {
  player: Player;
  registration?: PlayerRegistration;
}

export const SpotlightPlayerCard: React.FC<SpotlightPlayerCardProps> = ({ player, registration }) => {
  const stats = player.careerStats;

  return (
    <div className="glass-panel rounded-3xl p-6 border border-slate-800 bg-gradient-to-b from-slate-900/90 to-slate-950/95 shadow-2xl relative overflow-hidden">
      {/* Background ambient gradient */}
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

      {/* Top Banner: Category & Nationality */}
      <div className="flex items-center justify-between gap-2 mb-6">
        <div className="flex items-center space-x-2">
          {registration?.categoryName && (
            <span className="px-3 py-1 text-xs font-bold rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-md shadow-amber-500/20 sports-badge">
              ⭐ {registration.categoryName}
            </span>
          )}
          <span className="px-3 py-1 text-xs font-semibold rounded-lg bg-slate-800 text-slate-200 border border-slate-700 flex items-center space-x-1.5">
            <Globe className="w-3.5 h-3.5 text-cyan-400" />
            <span>{player.country}</span>
            {player.isOverseas && <span className="text-[10px] text-amber-400 font-bold uppercase ml-1">(Overseas)</span>}
          </span>
        </div>

        {registration?.basePrice && (
          <div className="text-right">
            <div className="text-[11px] text-slate-400 uppercase tracking-wider font-mono">Base Price</div>
            <div className="text-sm sm:text-base font-bold text-amber-400 font-mono">
              {formatCurrency(registration.basePrice)}
            </div>
          </div>
        )}
      </div>

      {/* Main Profile Info */}
      <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-800/80">
        <div className="relative group">
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border-2 border-amber-500/40 p-1 bg-slate-950 shadow-xl shadow-amber-500/10 group-hover:border-amber-400 transition-all">
            <img
              src={player.profileImage || `https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=400&auto=format&fit=crop&q=80`}
              alt={player.displayName}
              className="w-full h-full object-cover rounded-xl"
              onError={(e) => {
                // Fallback image
                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=400&auto=format&fit=crop&q=80';
              }}
            />
          </div>
          <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-slate-900 border border-amber-500/40 text-[10px] font-bold text-amber-400 shadow-md font-mono whitespace-nowrap">
            #{player.id.toString().padStart(3, '0')}
          </div>
        </div>

        <div className="flex-1 text-center sm:text-left">
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight font-display mb-1">
            {player.displayName}
          </h2>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2">
            <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-blue-500/15 text-blue-400 border border-blue-500/30">
              🏏 {formatPlayerType(player.playerType)}
            </span>
            <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-slate-800 text-slate-300">
              {formatBattingStyle(player.battingStyle)}
            </span>
            {player.bowlingStyle !== BowlingStyle.None && (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-slate-800 text-slate-300">
                {formatBowlingStyle(player.bowlingStyle)}
              </span>
            )}
          </div>
          {player.biography && (
            <p className="text-xs text-slate-400 mt-3 line-clamp-2 italic">
              "{player.biography}"
            </p>
          )}
        </div>
      </div>

      {/* Career Statistics Grid */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono flex items-center space-x-1.5">
            <Activity className="w-3.5 h-3.5 text-amber-400" />
            <span>T20 / League Career Profile</span>
          </span>
          <span className="text-[11px] text-slate-500 font-mono">Official Stats</span>
        </div>

        {stats ? (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-3">
            <div className="glass-panel rounded-xl p-2.5 text-center border border-slate-800/80">
              <div className="text-[10px] text-slate-400 font-mono">MATCHES</div>
              <div className="text-base font-bold text-white font-mono mt-0.5">{stats.matches}</div>
            </div>
            <div className="glass-panel rounded-xl p-2.5 text-center border border-slate-800/80">
              <div className="text-[10px] text-slate-400 font-mono">RUNS</div>
              <div className="text-base font-bold text-amber-400 font-mono mt-0.5">{stats.runs}</div>
            </div>
            <div className="glass-panel rounded-xl p-2.5 text-center border border-slate-800/80">
              <div className="text-[10px] text-slate-400 font-mono">BAT AVG</div>
              <div className="text-base font-bold text-emerald-400 font-mono mt-0.5">{stats.battingAverage.toFixed(1)}</div>
            </div>
            <div className="glass-panel rounded-xl p-2.5 text-center border border-slate-800/80">
              <div className="text-[10px] text-slate-400 font-mono">STRIKE RATE</div>
              <div className="text-base font-bold text-cyan-400 font-mono mt-0.5">{stats.strikeRate.toFixed(1)}</div>
            </div>
            <div className="glass-panel rounded-xl p-2.5 text-center border border-slate-800/80">
              <div className="text-[10px] text-slate-400 font-mono">WICKETS</div>
              <div className="text-base font-bold text-purple-400 font-mono mt-0.5">{stats.wickets}</div>
            </div>
            <div className="glass-panel rounded-xl p-2.5 text-center border border-slate-800/80">
              <div className="text-[10px] text-slate-400 font-mono">ECONOMY</div>
              <div className="text-base font-bold text-rose-400 font-mono mt-0.5">{stats.bowlingEconomy > 0 ? stats.bowlingEconomy.toFixed(2) : '-'}</div>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 text-xs text-slate-500 bg-slate-950/40 rounded-xl border border-dashed border-slate-800">
            No verified league stats recorded.
          </div>
        )}
      </div>
    </div>
  );
};
