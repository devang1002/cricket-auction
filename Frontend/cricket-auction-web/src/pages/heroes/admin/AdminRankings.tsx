import React, { useEffect, useState } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { PlayerRanking, Player } from '@/types/cricketHeroes';
import { TrendingUp, Plus, Save, CheckCircle2, AlertTriangle, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export default function AdminRankings() {
  const [rankings, setRankings] = useState<PlayerRanking[]>([]);
  const [category, setCategory] = useState('Batting'); // Batting, Bowling, All-Rounder
  const [format, setFormat] = useState('ODI'); // TEST, ODI, T20
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchRankings = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getRankings(category, format);
      if (res.data.success && res.data.data) {
        setRankings(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching rankings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRankings();
  }, [category, format]);

  const handleRankChange = (index: number, field: keyof PlayerRanking, value: any) => {
    const updated = [...rankings];
    updated[index] = { ...updated[index], [field]: value };
    setRankings(updated);
  };

  const handleSaveRankings = async () => {
    try {
      setSaving(true);
      setMessage(null);
      const res = await cricketApi.updateRankings(rankings);
      if (res.data.success) {
        setMessage({ type: 'success', text: `Saved ${category} (${format}) rankings table!` });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save rankings' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-purple-500 dark:text-purple-400" /> ICC & World Rankings Manager
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Maintain official player ranking positions, rating points, and rank shifts</p>
        </div>

        <button
          onClick={handleSaveRankings}
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-purple-600/20 disabled:opacity-50 cursor-pointer transition-all"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Rankings Table'}
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      {/* Format & Category Switchers */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900/80 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          {['Batting', 'Bowling', 'All-Rounder'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                category === cat
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900/80 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          {['ODI', 'T20', 'TEST'].map((fmt) => (
            <button
              key={fmt}
              onClick={() => setFormat(fmt)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                format === fmt
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/50 dark:shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-4 px-5">Rank Position</th>
                <th className="py-4 px-4">Player Name</th>
                <th className="py-4 px-4">Country / Team</th>
                <th className="py-4 px-4">Rating Points</th>
                <th className="py-4 px-4">Previous Rank</th>
                <th className="py-4 px-4">Career Best Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 dark:text-slate-500">
                    Loading rankings table...
                  </td>
                </tr>
              ) : rankings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 dark:text-slate-500">
                    No ranking entries configured for this category/format.
                  </td>
                </tr>
              ) : (
                rankings.map((item, idx) => (
                  <tr key={item.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-5">
                      <input
                        type="number"
                        value={item.rank}
                        onChange={(e) => handleRankChange(idx, 'rank', Number(e.target.value))}
                        className="w-16 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono font-bold text-slate-900 dark:text-white text-center focus:border-purple-500 focus:outline-none transition-colors"
                      />
                    </td>

                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white text-sm">{item.playerName}</td>

                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 font-semibold">{item.countryName || 'IND'}</td>

                    <td className="py-3.5 px-4">
                      <input
                        type="number"
                        value={item.rating}
                        onChange={(e) => handleRankChange(idx, 'rating', Number(e.target.value))}
                        className="w-24 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono font-bold text-emerald-600 dark:text-emerald-400 focus:border-purple-500 focus:outline-none transition-colors"
                      />
                    </td>

                    <td className="py-3.5 px-4">
                      <input
                        type="number"
                        value={item.previousRank || item.rank}
                        onChange={(e) => handleRankChange(idx, 'previousRank', Number(e.target.value))}
                        className="w-16 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-slate-700 dark:text-slate-300 text-center focus:border-purple-500 focus:outline-none transition-colors"
                      />
                    </td>

                    <td className="py-3.5 px-4">
                      <input
                        type="number"
                        value={item.average || 0}
                        onChange={(e) => handleRankChange(idx, 'average', Number(e.target.value))}
                        className="w-24 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-slate-500 dark:text-slate-400 focus:border-purple-500 focus:outline-none transition-colors"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
