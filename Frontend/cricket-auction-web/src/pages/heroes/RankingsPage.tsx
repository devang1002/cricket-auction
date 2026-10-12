import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Award, Trophy, TrendingUp, TrendingDown, Minus, ArrowRight } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { PlayerRanking } from '@/types/cricketHeroes';

export const RankingsPage: React.FC = () => {
  const [category, setCategory] = useState<string>('Batting');
  const [format, setFormat] = useState<string>('ODI');
  const [rankings, setRankings] = useState<PlayerRanking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchRankings = async () => {
    setLoading(true);
    try {
      const res = await cricketApi.getRankings(category, format);
      if (res.data.success && res.data.data) {
        setRankings(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRankings();
  }, [category, format]);

  const categories = ['Batting', 'Bowling', 'AllRounder'];
  const formats = ['TEST', 'ODI', 'T20'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Award className="w-4 h-4" /> Global Standings
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Official ICC <span className="emerald-gradient-text">World Player Rankings</span>
          </h1>
        </div>

        {/* Category & Format Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Format Tabs */}
          <div className="flex p-1 rounded-xl bg-slate-900 border border-slate-800">
            {formats.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  format === fmt ? 'bg-emerald-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          {/* Category Tabs */}
          <div className="flex p-1 rounded-xl bg-slate-900 border border-slate-800">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  category === cat ? 'bg-emerald-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Rankings Table */}
      {loading ? (
        <div className="py-24 text-center">
          <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400">Loading ranking standings...</p>
        </div>
      ) : rankings.length === 0 ? (
        <div className="py-20 text-center rounded-2xl bg-slate-900 border border-slate-800">
          <Award className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No rankings found for {category} ({format})</h3>
        </div>
      ) : (
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="p-4">Rank</th>
                  <th className="p-4">Player</th>
                  <th className="p-4">Country</th>
                  <th className="p-4 text-right">Rating</th>
                  <th className="p-4 text-right">Matches</th>
                  <th className="p-4 text-right">{category === 'Bowling' ? 'Wickets' : 'Runs'}</th>
                  <th className="p-4 text-right">{category === 'Bowling' ? 'Economy' : 'Average'}</th>
                  <th className="p-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                {rankings.map((r) => {
                  const rankDiff = r.previousRank ? r.previousRank - r.rank : 0;
                  return (
                    <tr key={r.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs ${
                              r.rank === 1
                                ? 'bg-amber-500 text-slate-950 shadow-md'
                                : r.rank === 2
                                ? 'bg-slate-300 text-slate-950'
                                : r.rank === 3
                                ? 'bg-amber-700 text-white'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {r.rank}
                          </span>
                          {rankDiff > 0 && <span title={`Up ${rankDiff}`}><TrendingUp className="w-3.5 h-3.5 text-emerald-400" /></span>}
                          {rankDiff < 0 && <span title={`Down ${Math.abs(rankDiff)}`}><TrendingDown className="w-3.5 h-3.5 text-red-400" /></span>}
                          {rankDiff === 0 && <Minus className="w-3.5 h-3.5 text-slate-600" />}
                        </div>
                      </td>

                      <td className="p-4">
                        <Link to={`/players/${r.playerId}`} className="flex items-center gap-3 hover:text-emerald-400">
                          <img
                            src={r.playerImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                            alt=""
                            className="w-10 h-10 rounded-xl object-cover"
                          />
                          <div>
                            <span className="font-bold text-white text-sm block">{r.playerName}</span>
                            <span className="text-[10px] text-slate-400">{format} Standings</span>
                          </div>
                        </Link>
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          {r.countryFlagImage && <img src={r.countryFlagImage} alt="" className="w-4 h-3 rounded-sm" />}
                          <span>{r.countryName}</span>
                        </div>
                      </td>

                      <td className="p-4 text-right font-black text-emerald-400 text-sm">{r.rating}</td>
                      <td className="p-4 text-right text-slate-300">{r.matches}</td>
                      <td className="p-4 text-right font-bold text-white">{category === 'Bowling' ? r.wickets : r.runs.toLocaleString()}</td>
                      <td className="p-4 text-right font-bold text-amber-400">{r.average.toFixed(2)}</td>
                      <td className="p-4 text-center">
                        <Link
                          to={`/players/${r.playerId}`}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 font-bold text-xs"
                        >
                          Profile
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default RankingsPage;
