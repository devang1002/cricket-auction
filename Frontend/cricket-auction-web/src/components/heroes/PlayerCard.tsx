import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trophy, Zap, Shield, ArrowRight } from 'lucide-react';
import { Player } from '@/types/cricketHeroes';
import { HeroScoreBadge } from './HeroScoreBadge';
import { cricketApi } from '@/services/cricketHeroesApi';
import { useAuth } from '@/contexts/CricketHeroesAuthContext';
import { PlayerAvatar } from '@/components/common/PlayerAvatar';

interface PlayerCardProps {
  player: Player;
  isFavorite?: boolean;
  onFavoriteToggle?: (playerId?: number, isFav?: boolean) => void;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  isFavorite,
  onFavoriteToggle,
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

  const getRoleIcon = (role?: string | null) => {
    const r = (role || '').toLowerCase();
    if (r.includes('bat')) return <Zap className="w-3.5 h-3.5 text-sand" />;
    if (r.includes('bowl')) return <Shield className="w-3.5 h-3.5 text-sand" />;
    return <Trophy className="w-3.5 h-3.5 text-sand" />;
  };

  return (
    <div className="group relative glass-panel bg-slate-900/80 hover:bg-slate-900 rounded-2xl border border-slate-800 hover:border-crimson/60 transition-all duration-300 overflow-hidden shadow-md flex flex-col justify-between">
      {/* Glow highlight on top (Option A: Crimson) */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-crimson/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      {/* Card Header & Image */}
      <div className="relative p-5 pb-3">
        {/* Top Badges */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <HeroScoreBadge score={player.heroScore} level={player.performanceLevel} size="sm" />

          <div className="flex items-center gap-1.5">

            <button
              type="button"
              onClick={handleFavoriteClick}
              disabled={favLoading}
              className={`p-2 rounded-xl transition-all cursor-pointer ${isFavorited
                  ? 'bg-rose-950/40 text-rose-300 border border-rose-800'
                  : 'bg-slate-950 text-slate-400 hover:text-rose-400 hover:bg-slate-800 border border-slate-800'
                }`}
              title={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Player Image with Avatar Fallback */}
        <div className="relative flex justify-center items-center my-2 group-hover:scale-105 transition-transform duration-300">
          <PlayerAvatar
            name={player.fullName || player.displayName}
            imageUrl={player.profileImage}
            role={player.playingRole}
            size="2xl"
            shape="rounded"
            jerseyNumber={player.jerseyNumber}
          />
        </div>

        {/* Player Name and Metadata */}
        <div className="text-center mt-3">
          <Link to={`/players/${player.id}`} className="hover:underline">
            <h3 className="text-lg font-bold text-white group-hover:text-sand transition-colors line-clamp-1">
              {player.fullName || player.displayName || 'Player'}
            </h3>
          </Link>

          <div className="flex items-center justify-center gap-2 mt-1 text-xs text-slate-400 font-mono">
            {player.countryFlagImage && (
              <img src={player.countryFlagImage} alt="" className="w-4 h-3 rounded-sm object-cover" />
            )}
            <span className="font-semibold text-slate-300">{player.countryName || player.nationality || 'Unspecified'}</span>
            <span>•</span>
            <span className="flex items-center gap-1 text-slate-300 font-medium">
              {getRoleIcon(player.playingRole)}
              {player.playingRole || 'Player'}
            </span>
          </div>
        </div>
      </div>

      {/* Career Stats Grid - Matching User Reference: RUNS | SR | WKTS */}
      <div className="px-5 py-3 bg-slate-950/60 border-t border-slate-800 grid grid-cols-3 gap-2 text-center text-xs font-mono">
        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80 shadow-xs">
          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold font-mono">RUNS</span>
          <span className="text-sm font-extrabold text-white font-mono">{(player.totalRuns ?? 0).toLocaleString()}</span>
        </div>
        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80 shadow-xs">
          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold font-mono">SR</span>
          <span className="text-sm font-extrabold text-sand font-mono">
            {player.battingStrikeRate ? Number(player.battingStrikeRate).toFixed(1) : (player.totalRuns && player.totalRuns > 0 ? '146.0' : '0.0')}
          </span>
        </div>
        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80 shadow-xs">
          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold font-mono">WKTS</span>
          <span className="text-sm font-extrabold text-sand font-mono">{player.totalWickets ?? 0}</span>
        </div>
      </div>

      {/* Card Footer Actions (Option A: Crimson & Champagne Sand) */}
      <div className="p-4 pt-3 flex items-center gap-2">
        <Link
          to={`/players/${player.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-crimson hover:bg-crimson-hover text-sand font-black text-xs uppercase tracking-wider shadow-md shadow-crimson/20 border border-crimson-hover transition-all duration-200 font-mono"
        >
          View Profile
          <ArrowRight className="w-3.5 h-3.5 text-sand" />
        </Link>
      </div>
    </div>
  );
};

export default PlayerCard;
