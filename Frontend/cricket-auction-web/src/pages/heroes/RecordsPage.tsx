import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Trophy, Sparkles, User, Shield } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { CricketRecord } from '@/types/cricketHeroes';

export const RecordsPage: React.FC = () => {
  const [records, setRecords] = useState<CricketRecord[]>([]);
  const [category, setCategory] = useState<string>('ALL');
  const [format, setFormat] = useState<string>('ALL');
  const [loading, setLoading] = useState<boolean>(true);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await cricketApi.getRecords(
        category === 'ALL' ? undefined : category,
        format === 'ALL' ? undefined : format
      );
      if (res.data.success && res.data.data) {
        setRecords(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [category, format]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4" /> Hall of Fame
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Historic Cricket <span className="emerald-gradient-text">World Records</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">Legendary milestones, highest totals, fastest hundreds, and bowling masterclasses</p>
        </div>

        {/* Filter Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 text-xs font-bold rounded-xl px-3 py-2"
          >
            <option value="ALL">All Categories</option>
            <option value="Batting">Batting Records</option>
            <option value="Bowling">Bowling Records</option>
            <option value="Team">Team Records</option>
            <option value="Match">Match Records</option>
          </select>

          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 text-xs font-bold rounded-xl px-3 py-2"
          >
            <option value="ALL">All Formats</option>
            <option value="TEST">TEST</option>
            <option value="ODI">ODI</option>
            <option value="T20">T20</option>
          </select>
        </div>
      </div>

      {/* Records Cards Grid */}
      {loading ? (
        <div className="py-24 text-center">
          <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400">Loading world records...</p>
        </div>
      ) : records.length === 0 ? (
        <div className="py-20 text-center rounded-2xl bg-slate-900 border border-slate-800">
          <Trophy className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No records found</h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {records.map((r) => (
            <div
              key={r.id}
              className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 shadow-xl space-y-4 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
                  {r.category} • {r.format}
                </span>
                <Trophy className="w-4 h-4 text-amber-400" />
              </div>

              <div>
                <h3 className="text-base font-black text-white">{r.title}</h3>
                <div className="text-2xl font-black text-emerald-400 mt-2">
                  {r.recordValue}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-500 text-[11px] block">Record Holder</span>
                  {r.playerId ? (
                    <Link to={`/players/${r.playerId}`} className="font-bold text-white hover:text-emerald-400">
                      {r.recordHolder}
                    </Link>
                  ) : (
                    <span className="font-bold text-white">{r.recordHolder}</span>
                  )}
                </div>
                {r.description && <span className="text-slate-400 text-[11px] text-right max-w-[50%] truncate">{r.description}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecordsPage;
