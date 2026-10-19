import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trophy, Zap, Shield, ArrowRight } from 'lucide-react';
import { Player } from '@/types/cricketHeroes';
import { HeroScoreBadge } from './HeroScoreBadge';
import { cricketApi } from '@/services/cricketHeroesApi';
import { useAuth } from '@/contexts/CricketHeroesAuthContext';

interface PlayerCardProps {
  player: Player;
  isFavorite?: boolean;
  onFavoriteToggle?: (playerId?: number, isFav?: boolean) => void;
  isCompareSelected?: boolean;
  onCompareToggle?: (playerId: number) => void;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  isFavorite,
  onFavoriteToggle,
  isCompareSelected,
  onCompareToggle,
}) => {
  const { isAuthenticated } = useAuth();
  const [isFavorited, setIsFavorited] = useState<boolean>(isFavorite ?? player.isFavorited ?? false);
  const [favLoading, setFavLoading] = useState<boolean>(false);

  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      alert('Please log in to save favorite players.');
      return;
    }

    setFavLoading(true);
    try {
      if (isFavorited) {
        await cricketApi.removeFavorite(player.id);
        setIsFavorited(false);
        onFavoriteToggle?.(player.id, false);
      } else {
        await cricketApi.addFavorite(player.id);
        setIsFavorited(true);
        onFavoriteToggle?.(player.id, true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFavLoading(false);
    }
  };

  const getRoleIcon = (role: string) => {
    if (role.toLowerCase().includes('bat')) return <Zap className="w-3.5 h-3.5 text-amber-400" />;
    if (role.toLowerCase().includes('bowl')) return <Shield className="w-3.5 h-3.5 text-teal-400" />;
    return <Trophy className="w-3.5 h-3.5 text-emerald-400" />;
  };

  return (
    <div className="group relative glass-panel bg-white/95 dark:bg-slate-900/80 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-teal-500/50 transition-all duration-300 overflow-hidden shadow-md hover:shadow-[0_0_30px_rgba(20,184,166,0.15)] flex flex-col justify-between">
      {/* Glow highlight on top */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500/0 via-teal-500/50 to-teal-500/0 opacity-0 group-hover:opacity-100 transition-opacity" />

      {/* Card Header & Image */}
      <div className="relative p-5 pb-3">
        {/* Top Badges */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <HeroScoreBadge score={player.heroScore} level={player.performanceLevel} size="sm" />
          
          <div className="flex items-center gap-1.5">
            {onCompareToggle && (
              <button
                type="button"
                onClick={() => onCompareToggle(player.id)}
                className={`text-xs px-2.5 py-1 rounded-lg font-mono font-bold transition-colors cursor-pointer ${
                  isCompareSelected
                    ? 'bg-teal-500 text-slate-950 font-black'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-950 dark:hover:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-800'
                }`}
                title="Select for comparison"
              >
                {isCompareSelected ? 'Comparing' : '+ Compare'}
              </button>
            )}

            <button
              type="button"
              onClick={handleFavoriteClick}
              disabled={favLoading}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                isFavorited
                  ? 'bg-red-500/10 text-red-600 dark:bg-red-500/20 dark:text-red-400 border border-red-500/30'
                  : 'bg-slate-100 text-slate-500 hover:text-red-500 hover:bg-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
              }`}
              title={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? 'fill-red-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Player Image with Stadium Backdrop */}
        <div className="relative flex justify-center items-center my-2">
          <div className="w-32 h-32 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800 shadow-inner group-hover:scale-105 transition-transform duration-300">
            <img
              src={player.profileImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300'}
              alt={player.fullName}
              className="w-full h-full object-cover rounded-xl"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300';
              }}
            />
          </div>
          {player.jerseyNumber && (
            <span className="absolute bottom-0 right-8 bg-white/95 dark:bg-slate-950/95 border border-slate-200 dark:border-slate-800 text-teal-600 dark:text-teal-400 font-mono text-xs font-black px-2 py-0.5 rounded-md shadow-md">
              #{player.jerseyNumber}
            </span>
          )}
        </div>

        {/* Player Name and Metadata */}
        <div className="text-center mt-3">
          <Link to={`/players/${player.id}`} className="hover:underline">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-teal-500 transition-colors line-clamp-1">
              {player.fullName}
            </h3>
          </Link>

          <div className="flex items-center justify-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
            {player.countryFlagImage && (
              <img src={player.countryFlagImage} alt="" className="w-4 h-3 rounded-sm object-cover" />
            )}
            <span className="font-semibold text-slate-700 dark:text-slate-300">{player.countryName || player.nationality}</span>
            <span>•</span>
            <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
              {getRoleIcon(player.playingRole)}
              {player.playingRole}
            </span>
          </div>
        </div>
      </div>

      {/* Career Stats Grid */}
      <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-center text-xs font-mono">
        <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 shadow-xs">
          <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold font-mono">Runs</span>
          <span className="text-sm font-extrabold text-slate-900 dark:text-white font-mono">{player.totalRuns.toLocaleString()}</span>
        </div>
        <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 shadow-xs">
          <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold font-mono">100s / 50s</span>
          <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400 font-mono">{player.totalHundreds} / {player.totalFifties}</span>
        </div>
        <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 shadow-xs">
          <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold font-mono">Wickets</span>
          <span className="text-sm font-extrabold text-teal-600 dark:text-teal-400 font-mono">{player.totalWickets}</span>
        </div>
      </div>

      {/* Card Footer Actions */}
      <div className="p-4 pt-3 flex items-center gap-2">
        <Link
          to={`/players/${player.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-teal-500/20 transition-all duration-200 font-mono"
        >
          View Profile
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

export default PlayerCard;
