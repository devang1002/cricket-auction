import React, { useState, useEffect } from 'react';
import { Search, Trophy, Filter, ArrowUpDown, Plus, UserPlus, CheckCircle2, Download, FileSpreadsheet } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Player, Country } from '@/types/cricketHeroes';
import { PlayerCard } from '@/components/heroes/PlayerCard';
import { CreatePlayerModal } from '@/components/heroes/CreatePlayerModal';
import { BulkPlayerImportModal } from '@/components/heroes/BulkPlayerImportModal';

export const PlayersPage: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Add Player Modal & Notification
  const [showCreatePlayer, setShowCreatePlayer] = useState<boolean>(false);
  const [showBulkImport, setShowBulkImport] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleExportCSV = () => {
    if (!players || players.length === 0) {
      setToastMessage('No players available to export.');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    const headers = [
      'ID',
      'FullName',
      'DisplayName',
      'Role',
      'BattingStyle',
      'BowlingStyle',
      'JerseyNumber',
      'Nationality',
      'HeroScore',
      'Runs',
      'Wickets',
      'Hundreds',
      'Fifties',
      'Matches'
    ];

    const escapeCSV = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = players.map((p) => [
      p.id,
      escapeCSV(p.fullName),
      escapeCSV(p.displayName || p.fullName),
      escapeCSV(p.playingRole || 'Batsman'),
      escapeCSV(p.battingStyle || 'Right-hand bat'),
      escapeCSV(p.bowlingStyle || 'Right-arm medium'),
      p.jerseyNumber || 0,
      escapeCSV(p.nationality || 'India'),
      p.heroScore || 0,
      p.totalRuns || 0,
      p.totalWickets || 0,
      p.totalHundreds || 0,
      p.totalFifties || 0,
      p.totalMatches || 0
    ].join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cricheroes_players_directory_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setToastMessage(`Exported ${players.length} players to CSV successfully!`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Filters & Pagination
  const [search, setSearch] = useState<string>('');
  const [role, setRole] = useState<string>('ALL');
  const [countryId, setCountryId] = useState<number | undefined>(undefined);
  const [isRetired, setIsRetired] = useState<boolean | undefined>(undefined);
  const [sortBy, setSortBy] = useState<string>('heroscore');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalRecords, setTotalRecords] = useState<number>(0);

  const roles = [
    { label: 'All Roles', value: 'ALL' },
    { label: 'Batters', value: 'BATSMAN' },
    { label: 'Bowlers', value: 'BOWLER' },
    { label: 'All-Rounders', value: 'ALL_ROUNDER' },
    { label: 'Wicket Keepers', value: 'WICKET_KEEPER' },
  ];

  useEffect(() => {
    cricketApi.getCountries().then((res) => {
      if (res.data.success) setCountries(res.data.data);
    });
  }, []);

  const fetchPlayers = async () => {
    setLoading(true);
    try {
      const res = await cricketApi.getPlayers({
        search,
        role: role === 'ALL' ? undefined : role,
        countryId,
        isRetired,
        sortBy,
        pageNumber: page,
        pageSize: 16,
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
  }, [role, countryId, isRetired, sortBy, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchPlayers();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight flex items-center gap-3">
            <Trophy className="w-8 h-8 text-blue-400 shrink-0" />
            <span>Cricket <span className="blue-gradient-text">Heroes Directory</span></span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Explore {totalRecords} legendary cricket icons with real-time stats & rankings
          </p>
        </div>

        {/* Action Controls: Add New Player + Export/Import + Sort dropdown */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 hover:border-slate-600 font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer"
            title="Export player directory to CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBulkImport(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 hover:border-slate-600 font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer"
            title="Bulk import players from CSV / Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-400" />
            <span>Import CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreatePlayer(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" />
            <span>Add New Player</span>
          </button>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-blue-400" />
            <span className="text-xs text-slate-400 font-semibold">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-white text-xs font-bold rounded-xl px-3 py-2.5 focus:outline-none focus:border-blue-600 cursor-pointer shadow-md"
            >
              <option value="heroscore" className="bg-slate-950 text-white">Hero Score (Highest)</option>
              <option value="runs" className="bg-slate-950 text-white">Career Runs (Most)</option>
              <option value="wickets" className="bg-slate-950 text-white">Career Wickets (Most)</option>
              <option value="name" className="bg-slate-950 text-white">Name (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Success Notification */}
      {toastMessage && (
        <div className="p-3.5 rounded-xl bg-blue-600/15 border border-blue-600/30 text-blue-300 text-xs flex items-center justify-between gap-2 shadow-lg animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="font-semibold">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-blue-400 hover:text-white font-bold text-xs cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hero name..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-600 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
            />
          </form>

          {/* Role Filter */}
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            {roles.map((r) => (
              <option key={r.value} value={r.value} className="bg-slate-950 text-white">{r.label}</option>
            ))}
          </select>

          {/* Country Filter */}
          <select
            value={countryId ?? ''}
            onChange={(e) => {
              setCountryId(e.target.value ? Number(e.target.value) : undefined);
              setPage(1);
            }}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            <option value="" className="bg-slate-950 text-white">All Countries</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id} className="bg-slate-950 text-white">{c.name}</option>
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
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            <option value="" className="bg-slate-950 text-white">All Players (Active & Retired)</option>
            <option value="active" className="bg-slate-950 text-white">Active Players Only</option>
            <option value="retired" className="bg-slate-950 text-white">Legendary Icons (Retired)</option>
          </select>
        </div>
      </div>

      {/* Players Grid */}
      {loading ? (
        <div className="py-24 text-center space-y-4">
          <div className="w-10 h-10 border-4 border-slate-800 border-t-blue-600 rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-400 font-mono">Loading players from database...</p>
        </div>
      ) : players.length === 0 ? (
        <div className="py-20 text-center rounded-2xl glass-panel bg-slate-900/60 border border-slate-800 shadow-xl space-y-3">
          <Trophy className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No players found</h3>
          <p className="text-xs text-slate-400">Try relaxing your search or filters, or register a new hero.</p>
          <div>
            <button
              type="button"
              onClick={() => setShowCreatePlayer(true)}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-600 text-slate-950 font-bold text-xs rounded-xl shadow-md hover:from-blue-400 hover:to-blue-400 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Add New Player</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {players.map((player) => (
            <PlayerCard
              key={player.id}
              player={player}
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
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-300 disabled:opacity-40 transition shadow-md cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs text-slate-400 font-semibold px-3 font-mono">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-300 disabled:opacity-40 transition shadow-md cursor-pointer"
          >
            Next
          </button>
        </div>
      )}

      {/* Register New Player Modal */}
      <CreatePlayerModal
        isOpen={showCreatePlayer}
        onClose={() => setShowCreatePlayer(false)}
        onCreated={(newPlayer) => {
          setShowCreatePlayer(false);
          setToastMessage(`Player "${newPlayer.displayName || newPlayer.fullName}" was successfully registered!`);
          setTimeout(() => setToastMessage(null), 5000);
          fetchPlayers();
        }}
      />

      {/* Bulk Player Import Modal */}
      <BulkPlayerImportModal
        isOpen={showBulkImport}
        onClose={() => setShowBulkImport(false)}
        onSuccess={() => {
          setShowBulkImport(false);
          setToastMessage('Bulk players imported successfully!');
          setTimeout(() => setToastMessage(null), 5000);
          fetchPlayers();
        }}
      />
    </div>
  );
};

export default PlayersPage;
