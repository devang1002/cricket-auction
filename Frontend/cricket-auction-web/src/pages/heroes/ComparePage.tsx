import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Zap,
  Search,
  Plus,
  X,
  Trophy,
  Shield,
  ArrowRight,
  TrendingUp,
  BarChart3,
  Radar as RadarIcon
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Player, PlayerComparison } from '@/types/cricketHeroes';
import { HeroScoreBadge } from '@/components/heroes/HeroScoreBadge';

export const ComparePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const idsParam = searchParams.get('ids');

  const [comparison, setComparison] = useState<PlayerComparison | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<string>('ODI');
  const [loading, setLoading] = useState<boolean>(false);

  // Search autocomplete for adding players
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<Player[]>([]);
  const [showSearchModal, setShowSearchModal] = useState<boolean>(false);

  const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899'];

  const loadComparison = async (playerIds: number[]) => {
    if (playerIds.length < 2) return;
    setLoading(true);
    try {
      const res = await cricketApi.comparePlayers(playerIds);
      if (res.data.success && res.data.data) {
        setComparison(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (idsParam) {
      const ids = idsParam.split(',').map(Number).filter((n) => !isNaN(n) && n > 0);
      if (ids.length >= 2) {
        loadComparison(ids);
      }
    } else {
      // Default to compare player 1 & 2 (e.g. Virat Kohli vs Rohit Sharma)
      cricketApi.getPlayers({ pageSize: 2, isActive: true }).then((res) => {
        if (res.data.success && res.data.data?.items.length >= 2) {
          const defaultIds = res.data.data.items.slice(0, 2).map((p) => p.id);
          setSearchParams({ ids: defaultIds.join(',') });
        }
      });
    }
  }, [idsParam]);

  // Autocomplete search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await cricketApi.getPlayers({ search: searchQuery, pageSize: 6, isActive: true });
        if (res.data.success && res.data.data) {
          setSearchResults((res.data.data.items || []).filter((p) => p.isActive !== false));
        }
      } catch (err) {
        console.error(err);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleAddPlayer = (playerId: number) => {
    const currentIds = comparison ? comparison.players.map((p) => p.player.id) : [];
    if (currentIds.includes(playerId)) {
      setShowSearchModal(false);
      return;
    }
    if (currentIds.length >= 4) {
      alert('You can compare a maximum of 4 players.');
      return;
    }
    const updatedIds = [...currentIds, playerId];
    setSearchParams({ ids: updatedIds.join(',') });
    setShowSearchModal(false);
    setSearchQuery('');
  };

  const handleRemovePlayer = (playerId: number) => {
    if (!comparison) return;
    const updated = comparison.players.filter((p) => p.player.id !== playerId).map((p) => p.player.id);
    if (updated.length < 2) {
      alert('At least 2 players are required for comparison.');
      return;
    }
    setSearchParams({ ids: updated.join(',') });
  };

  // Prepare radar data
  const getRadarData = () => {
    if (!comparison) return [];
    const metricKeys = ['Hero Score', 'Batting Impact', 'Bowling Impact', 'Consistency', 'Match Winner', 'Longevity'];
    return metricKeys.map((key) => {
      const row: any = { metric: key };
      comparison.players.forEach((p, idx) => {
        row[`player_${idx}`] = p.radarMetrics[key] ?? 50;
      });
      return row;
    });
  };

  // Prepare bar comparison data for selected format
  const getBarComparisonData = () => {
    if (!comparison) return [];
    return comparison.players.map((item) => {
      const stat = item.statsByFormat[selectedFormat];
      return {
        name: item.player.displayName,
        runs: stat?.runs ?? 0,
        average: stat?.battingAverage ?? 0,
        strikeRate: stat?.battingStrikeRate ?? 0,
        wickets: stat?.wickets ?? 0,
      };
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Zap className="w-4 h-4" /> Multi-Player Head-to-Head
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Player <span className="emerald-gradient-text">Comparison Engine</span>
          </h1>
        </div>

        {/* Add Player Button */}
        {comparison && comparison.players.length < 4 && (
          <button
            type="button"
            onClick={() => setShowSearchModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg transition-all"
          >
            <Plus className="w-4 h-4" /> Add Player to Compare ({comparison.players.length}/4)
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-24 text-center space-y-4">
          <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-400">Computing comparative metrics and statistical algorithms...</p>
        </div>
      ) : !comparison ? (
        <div className="text-center py-20 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
          <Trophy className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">Select at least 2 players to compare</h3>
          <button
            type="button"
            onClick={() => setShowSearchModal(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
          >
            Search Players
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {/* 1. Player Comparison Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {comparison.players.map((item, idx) => (
              <div
                key={item.player.id}
                className="relative p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col justify-between"
                style={{ borderTopColor: colors[idx], borderTopWidth: '4px' }}
              >
                {/* Remove player */}
                {comparison.players.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemovePlayer(item.player.id)}
                    className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                <div className="flex items-center gap-3">
                  <img
                    src={item.player.profileImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                    alt=""
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-700 shrink-0"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-white line-clamp-1">{item.player.fullName}</h3>
                    <p className="text-[11px] text-slate-400">{item.player.countryName} • {item.player.playingRole}</p>
                    <div className="mt-1">
                      <HeroScoreBadge score={item.player.heroScore} level={item.player.performanceLevel} size="sm" />
                    </div>
                  </div>
                </div>

                {/* Quick stats mini strip */}
                <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase">Runs</span>
                    <span className="block font-bold text-white">{item.player.totalRuns.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase">100s</span>
                    <span className="block font-bold text-amber-400">{item.player.totalHundreds}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase">Wkts</span>
                    <span className="block font-bold text-blue-400">{item.player.totalWickets}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 2. Radar Chart (Hero Attributes) */}
          <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/80 border border-slate-800 shadow-2xl space-y-6">
            <div className="flex items-center gap-2">
              <RadarIcon className="w-5 h-5 text-emerald-400" />
              <h3 className="text-lg font-black text-white">Comparative Radar Analysis (0–100 Scale)</h3>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={getRadarData()}>
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis dataKey="metric" stroke="#94a3b8" fontSize={11} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }} />
                  <Legend />
                  {comparison.players.map((item, idx) => (
                    <Radar
                      key={item.player.id}
                      name={item.player.displayName}
                      dataKey={`player_${idx}`}
                      stroke={colors[idx]}
                      fill={colors[idx]}
                      fillOpacity={0.25}
                    />
                  ))}
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Format Switcher & Statistical Bar Chart */}
          <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/80 border border-slate-800 shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-amber-400" />
                <h3 className="text-lg font-black text-white">Format Breakdown Chart</h3>
              </div>

              {/* Formats Tabs */}
              <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
                {comparison.formatsAvailable.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setSelectedFormat(fmt)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      selectedFormat === fmt
                        ? 'bg-emerald-500 text-slate-950 shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={getBarComparisonData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }} />
                  <Legend />
                  <Bar dataKey="runs" fill="#10b981" name="Runs" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="average" fill="#f59e0b" name="Batting Avg" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="strikeRate" fill="#3b82f6" name="Strike Rate" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="wickets" fill="#ec4899" name="Wickets" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Complete Side-by-Side Comparison Table */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white">Detailed Head-to-Head Statistics ({selectedFormat})</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3">Statistical Metric</th>
                    {comparison.players.map((item, idx) => (
                      <th key={item.player.id} className="p-3 font-black" style={{ color: colors[idx] }}>
                        {item.player.displayName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                  <tr>
                    <td className="p-3 text-slate-400">Hero Score</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3 text-emerald-400 font-extrabold text-sm">
                        {item.player.heroScore.toFixed(1)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Matches Played</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3 font-bold text-white">
                        {item.statsByFormat[selectedFormat]?.matches ?? 0}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Total Runs</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3 font-black text-white text-sm">
                        {(item.statsByFormat[selectedFormat]?.runs ?? 0).toLocaleString()}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Highest Score</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3 font-bold">
                        {item.statsByFormat[selectedFormat]?.highestScore ?? 0}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Batting Average</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3 text-amber-400 font-bold">
                        {(item.statsByFormat[selectedFormat]?.battingAverage ?? 0).toFixed(2)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Batting Strike Rate</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3 text-emerald-400 font-bold">
                        {(item.statsByFormat[selectedFormat]?.battingStrikeRate ?? 0).toFixed(2)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Centuries (100s)</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3 text-amber-400 font-black">
                        {item.statsByFormat[selectedFormat]?.hundreds ?? 0}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Fifties (50s)</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3">
                        {item.statsByFormat[selectedFormat]?.fifties ?? 0}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Wickets</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3 text-blue-400 font-bold">
                        {item.statsByFormat[selectedFormat]?.wickets ?? 0}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Bowling Economy</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3 text-purple-400">
                        {(item.statsByFormat[selectedFormat]?.economyRate ?? 0).toFixed(2)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Best Bowling</td>
                    {comparison.players.map((item) => (
                      <td key={item.player.id} className="p-3">
                        {item.statsByFormat[selectedFormat]?.bestBowlingMatch ?? '-'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Search Add Player Modal */}
      {showSearchModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">Add Player to Comparison</h3>
              <button
                type="button"
                onClick={() => setShowSearchModal(false)}
                className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search player name..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {searchResults.map((p) => (
                <div
                  key={p.id}
                  onClick={() => handleAddPlayer(p.id)}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 cursor-pointer border border-slate-700/50"
                >
                  <div className="flex items-center gap-3">
                    <img src={p.profileImage} alt="" className="w-10 h-10 rounded-lg object-cover" />
                    <div>
                      <h4 className="text-xs font-bold text-white">{p.fullName}</h4>
                      <p className="text-[10px] text-slate-400">{p.countryName} • {p.playingRole}</p>
                    </div>
                  </div>
                  <HeroScoreBadge score={p.heroScore} size="sm" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ComparePage;
