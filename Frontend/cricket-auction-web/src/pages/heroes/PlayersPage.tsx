import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, SlidersHorizontal, ArrowUpDown, Zap, RefreshCw, X, Shield, Trophy } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Player, Country, PagedResponse } from '@/types/cricketHeroes';
import { PlayerCard } from '@/components/heroes/PlayerCard';

export const PlayersPage: React.FC = () => {
  const navigate = useNavigate();

  const [players, setPlayers] = useState<Player[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters & Pagination
  const [search, setSearch] = useState<string>('');
  const [role, setRole] = useState<string>('ALL');
  const [countryId, setCountryId] = useState<number | undefined>(undefined);
  const [isRetired, setIsRetired] = useState<boolean | undefined>(undefined);
  const [sortBy, setSortBy] = useState<string>('heroscore');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalRecords, setTotalRecords] = useState<number>(0);

  // Comparison selection basket (up to 4 players)
  const [selectedForCompare, setSelectedForCompare] = useState<number[]>([]);

  useEffect(() => {
    cricketApi.getCountries().then((res) => {
      if (res.data.success) {
        setCountries(res.data.data);
      }
    }).catch(console.error);
  }, []);

  const fetchPlayers = async () => {
    setLoading(true);
    try {
      const res = await cricketApi.getPlayers({
        pageNumber: page,
        pageSize: 12,
        search,
        role: role === 'ALL' ? undefined : role,
        countryId,
        isRetired,
        isActive: true,
        sortBy,
      });

      if (res.data.success && res.data.data) {
        setPlayers(res.data.data.items);
        setTotalPages(res.data.data.totalPages);
        setTotalRecords(res.data.data.totalRecords);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, [page, role, countryId, isRetired, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchPlayers();
  };

  const toggleComparePlayer = (playerId: number) => {
    if (selectedForCompare.includes(playerId)) {
      setSelectedForCompare(selectedForCompare.filter((id) => id !== playerId));
    } else {
      if (selectedForCompare.length >= 4) {
        alert('You can compare a maximum of 4 players at once.');
        return;
      }
      setSelectedForCompare([...selectedForCompare, playerId]);
    }
  };

  const handleLaunchCompare = () => {
    if (selectedForCompare.length < 2) {
      alert('Please select at least 2 players to compare.');
      return;
    }
    navigate(`/compare?ids=${selectedForCompare.join(',')}`);
  };

  const roles = [
    { label: 'All Roles', value: 'ALL' },
    { label: 'Batsmen', value: 'Batsman' },
    { label: 'Bowlers', value: 'Bowler' },
    { label: 'All-Rounders', value: 'All-Rounder' },
    { label: 'Wicket Keepers', value: 'Wicket Keeper' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Cricket <span className="emerald-gradient-text">Heroes Directory</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Explore {totalRecords} legendary cricket icons with real-time stats & rankings
          </p>
        </div>

        {/* Sort dropdown */}
        <div className="flex items-center gap-2">
          <ArrowUpDown className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
          <span className="text-xs text-slate-600 dark:text-slate-400 font-semibold">Sort By:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 cursor-pointer shadow-xs"
          >
            <option value="heroscore">Hero Score (Highest)</option>
            <option value="runs">Career Runs (Most)</option>
            <option value="wickets">Career Wickets (Most)</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hero name..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
          </form>

          {/* Role Filter */}
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            {roles.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>

          {/* Country Filter */}
          <select
            value={countryId ?? ''}
            onChange={(e) => {
              setCountryId(e.target.value ? Number(e.target.value) : undefined);
              setPage(1);
            }}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="">All Countries</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {/* Retired / Active Filter */}
          <select
            value={isRetired === undefined ? '' : isRetired ? 'retired' : 'active'}
            onChange={(e) => {
              const val = e.target.value;
              setIsRetired(val === '' ? undefined : val === 'retired');
              setPage(1);
            }}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="">All Players (Active & Retired)</option>
            <option value="active">Active Players Only</option>
            <option value="retired">Legendary Icons (Retired)</option>
          </select>
        </div>
      </div>

      {/* Players Grid */}
      {loading ? (
        <div className="py-24 text-center space-y-4">
          <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500 dark:text-slate-400">Loading players from database...</p>
        </div>
      ) : players.length === 0 ? (
        <div className="py-20 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <Trophy className="w-10 h-10 text-slate-400 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No players found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Try relaxing your search or filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {players.map((player) => (
            <PlayerCard
              key={player.id}
              player={player}
              isCompareSelected={selectedForCompare.includes(player.id)}
              onCompareToggle={toggleComparePlayer}
            />
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-300 disabled:opacity-40 transition shadow-xs cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs text-slate-600 dark:text-slate-400 font-semibold px-3">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-300 disabled:opacity-40 transition shadow-xs cursor-pointer"
          >
            Next
          </button>
        </div>
      )}

      {/* Floating Compare Basket Bar */}
      {selectedForCompare.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 border border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.3)] rounded-2xl p-4 flex items-center gap-4 animate-in slide-in-from-bottom duration-300 max-w-lg w-full">
          <div className="flex-1 truncate">
            <span className="text-xs font-bold text-emerald-400 block">
              {selectedForCompare.length} of 4 Players Selected
            </span>
            <span className="text-[11px] text-slate-400">Ready for head-to-head comparison</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedForCompare([])}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
              title="Clear selection"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleLaunchCompare}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg"
            >
              <Zap className="w-3.5 h-3.5" /> Compare Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlayersPage;
