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
    if (role.toLowerCase().includes('bowl')) return <Shield className="w-3.5 h-3.5 text-blue-400" />;
    return <Trophy className="w-3.5 h-3.5 text-emerald-400" />;
  };

  return (
    <div className="group relative bg-white dark:bg-[#0f172a]/90 hover:bg-slate-50 dark:hover:bg-[#131d36] rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 transition-all duration-300 overflow-hidden shadow-md dark:shadow-xl hover:shadow-[0_0_30px_rgba(16,185,129,0.15)] flex flex-col justify-between">
      {/* Glow highlight on top */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500/0 via-emerald-500/50 to-emerald-500/0 opacity-0 group-hover:opacity-100 transition-opacity" />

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
                className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  isCompareSelected
                    ? 'bg-emerald-500 text-white font-bold'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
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
                  ? 'bg-red-50 dark:bg-red-500/20 text-red-500 border border-red-200 dark:border-red-500/30'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-400 hover:text-red-500 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
              title={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? 'fill-red-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Player Image with Stadium Backdrop */}
        <div className="relative flex justify-center items-center my-2">
          <div className="w-32 h-32 rounded-2xl overflow-hidden bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 p-1 border border-slate-200 dark:border-slate-700/60 shadow-inner group-hover:scale-105 transition-transform duration-300">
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
            <span className="absolute bottom-0 right-8 bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 text-xs font-black px-2 py-0.5 rounded-md shadow-md">
              #{player.jerseyNumber}
            </span>
          )}
        </div>

        {/* Player Name and Metadata */}
        <div className="text-center mt-3">
          <Link to={`/players/${player.id}`} className="hover:underline">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
              {player.fullName}
            </h3>
          </Link>

          <div className="flex items-center justify-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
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
      <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="p-2 rounded-lg bg-white dark:bg-slate-800/40 border border-slate-100 dark:border-transparent">
          <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">Runs</span>
          <span className="text-sm font-extrabold text-slate-900 dark:text-white">{player.totalRuns.toLocaleString()}</span>
        </div>
        <div className="p-2 rounded-lg bg-white dark:bg-slate-800/40 border border-slate-100 dark:border-transparent">
          <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">100s / 50s</span>
          <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400">{player.totalHundreds} / {player.totalFifties}</span>
        </div>
        <div className="p-2 rounded-lg bg-white dark:bg-slate-800/40 border border-slate-100 dark:border-transparent">
          <span className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">Wickets</span>
          <span className="text-sm font-extrabold text-blue-600 dark:text-blue-400">{player.totalWickets}</span>
        </div>
      </div>

      {/* Card Footer Actions */}
      <div className="p-4 pt-3 flex items-center gap-2">
        <Link
          to={`/players/${player.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-500 text-emerald-600 dark:text-emerald-400 hover:text-white font-bold text-xs border border-emerald-200 dark:border-emerald-500/20 hover:border-emerald-500 transition-all duration-200"
        >
          View Profile
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

export default PlayerCard;
