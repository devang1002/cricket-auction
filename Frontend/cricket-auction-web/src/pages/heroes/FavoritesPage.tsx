import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Player } from '@/types/cricketHeroes';
import PlayerCard from '@/components/heroes/PlayerCard';
import { Heart, Star, UserPlus, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/CricketHeroesAuthContext';

export default function FavoritesPage() {
  const { isAuthenticated, user } = useAuth();
  const [favorites, setFavorites] = useState<Player[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'all' | 'batsmen' | 'bowlers' | 'allrounders'>('all');

  const fetchFavorites = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getFavorites();
      if (res.data.success && res.data.data) {
        setFavorites(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching favorites:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchFavorites();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="w-full min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
        <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6">
          <Heart className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight mb-3">Sign in to save your Cricket Heroes</h1>
        <p className="text-slate-400 max-w-md mb-8">
          Build your custom dream list, monitor live form changes, and receive instant alerts when your favorite legends take the pitch.
        </p>
        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold hover:brightness-110 shadow-lg shadow-emerald-500/25 transition-all flex items-center gap-2"
          >
            Sign In Now <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/register"
            className="px-6 py-3 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 font-semibold hover:bg-slate-800 transition-all"
          >
            Create Free Account
          </Link>
        </div>
      </div>
    );
  }

  const filtered = favorites.filter((player) => {
    if (activeTab === 'batsmen') return player.playingRole.toLowerCase().includes('bat');
    if (activeTab === 'bowlers') return player.playingRole.toLowerCase().includes('bowl');
    if (activeTab === 'allrounders') return player.playingRole.toLowerCase().includes('all');
    return true;
  });

  return (
    <div className="w-full py-6 space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 p-8 md:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <Heart className="w-3.5 h-3.5 fill-emerald-400" />
              My Custom Collection
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              Favorite Players & Follows
            </h1>
            <p className="text-slate-400 text-sm max-w-xl">
              Personalized watchdeck for {user?.name || 'User'}. Stay ahead with live Hero Scores, milestone tracking, and dynamic form analysis.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="bg-slate-950/60 backdrop-blur border border-slate-800 px-5 py-3 rounded-2xl flex items-center gap-3">
              <Star className="w-6 h-6 text-amber-400 fill-amber-400" />
              <div>
                <div className="text-2xl font-black text-white">{favorites.length}</div>
                <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Saved Legends</div>
              </div>
            </div>
            <Link
              to="/players"
              className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20 text-sm"
            >
              <UserPlus className="w-4 h-4" /> Explore More
            </Link>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          {(['all', 'batsmen', 'bowlers', 'allrounders'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                activeTab === tab
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {tab === 'allrounders' ? 'All-Rounders' : tab}
            </button>
          ))}
        </div>

        {favorites.length >= 2 && (
          <Link
            to={`/compare?p1=${favorites[0]?.id}&p2=${favorites[1]?.id}`}
            className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 transition-colors"
          >
            Quick Compare Top 2 <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Grid Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-96 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse"></div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/30 rounded-3xl border border-slate-800">
          <Heart className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No players found in this view</h3>
          <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
            Click the heart icon on any player card across the app to pin your favorite cricket heroes here.
          </p>
          <Link
            to="/players"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-all"
          >
            Browse Cricket Directory <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map((player) => (
            <PlayerCard
              key={player.id}
              player={player}
              isFavorite={true}
              onFavoriteToggle={() => fetchFavorites()}
            />
          ))}
        </div>
      )}
    </div>
  );
}
