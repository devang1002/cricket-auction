import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Star, Zap, Trophy, Shield, Filter, ArrowRight, Sparkles, Sliders } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Player, Country } from '@/types/cricketHeroes';
import { PlayerCard } from '@/components/heroes/PlayerCard';
import { HeroScoreBadge } from '@/components/heroes/HeroScoreBadge';

export const HeroesPage: React.FC = () => {
  const [heroes, setHeroes] = useState<Player[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [role, setRole] = useState<string>('ALL');
  const [countryId, setCountryId] = useState<number | undefined>(undefined);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);

  useEffect(() => {
    cricketApi.getCountries().then((res) => {
      if (res.data.success) setCountries(res.data.data);
    });
  }, []);

  const fetchHeroes = async () => {
    setLoading(true);
    try {
      const res = await cricketApi.getHeroRankings({
        pageNumber: page,
        pageSize: 12,
        role: role === 'ALL' ? undefined : role,
        countryId,
      });

      if (res.data.success && res.data.data) {
        setHeroes(res.data.data.items);
        setTotalPages(res.data.data.totalPages);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHeroes();
  }, [page, role, countryId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 pb-24">
      {/* Header Banner */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/30 shadow-2xl relative overflow-hidden">
        <div className="max-w-3xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30">
            <Flame className="w-3.5 h-3.5 fill-emerald-400" /> Proprietary 0–100 Performance Score
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Cricket <span className="emerald-gradient-text">Hero Scores</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Every cricket player receives a dynamically computed Hero Score calculated using active administrative weightings across career averages, centuries, wickets, strike rate, match impact, and historic trophies.
          </p>
        </div>
      </div>

      {/* Formula Factor Explainer Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
          <span className="text-[10px] uppercase font-bold text-emerald-400">Performance</span>
          <span className="block text-xl font-black text-white mt-0.5">30%</span>
          <span className="text-[10px] text-slate-500">Runs & Wickets</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
          <span className="text-[10px] uppercase font-bold text-blue-400">Consistency</span>
          <span className="block text-xl font-black text-white mt-0.5">20%</span>
          <span className="text-[10px] text-slate-500">Bat/Bowl Average</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
          <span className="text-[10px] uppercase font-bold text-amber-400">Recent Form</span>
          <span className="block text-xl font-black text-white mt-0.5">20%</span>
          <span className="text-[10px] text-slate-500">Last 5 Outings</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
          <span className="text-[10px] uppercase font-bold text-purple-400">Match Impact</span>
          <span className="block text-xl font-black text-white mt-0.5">15%</span>
          <span className="text-[10px] text-slate-500">Pressure Inning</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
          <span className="text-[10px] uppercase font-bold text-yellow-400">Awards & Honors</span>
          <span className="block text-xl font-black text-white mt-0.5">10%</span>
          <span className="text-[10px] text-slate-500">ICC Trophies</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
          <span className="text-[10px] uppercase font-bold text-rose-400">Big Matches</span>
          <span className="block text-xl font-black text-white mt-0.5">5%</span>
          <span className="text-[10px] text-slate-500">World Cup Knockouts</span>
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900 border border-slate-800">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Playing Roles</option>
            <option value="Batsman">Batsmen</option>
            <option value="Bowler">Bowlers</option>
            <option value="All-Rounder">All-Rounders</option>
            <option value="Wicket Keeper">Wicket Keepers</option>
          </select>

          <select
            value={countryId ?? ''}
            onChange={(e) => {
              setCountryId(e.target.value ? Number(e.target.value) : undefined);
              setPage(1);
            }}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
          >
            <option value="">All Countries</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <Link
          to="/compare"
          className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300"
        >
          <Zap className="w-4 h-4 text-amber-400" /> Compare Top Heroes →
        </Link>
      </div>

      {/* Grid of Heroes */}
      {loading ? (
        <div className="py-24 text-center">
          <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400">Computing hero rankings...</p>
        </div>
      ) : heroes.length === 0 ? (
        <div className="py-20 text-center rounded-2xl bg-slate-900 border border-slate-800">
          <Trophy className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No cricket heroes found</h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {heroes.map((player) => (
            <PlayerCard key={player.id} player={player} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-slate-400 font-semibold px-3">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default HeroesPage;
