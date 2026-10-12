import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trophy,
  Flame,
  Zap,
  Shield,
  ArrowRight,
  Radio,
  Star,
  Users,
  Calendar,
  Sparkles,
  ChevronRight,
  TrendingUp,
  Activity,
  PlusCircle,
  Award,
  PlayCircle
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { cricketApi } from '@/services/cricketHeroesApi';
import { useAuth } from '@/contexts/CricketHeroesAuthContext';
import { DashboardSummary, Player, Match, Tournament } from '@/types/cricketHeroes';
import { PlayerCard } from '@/components/heroes/PlayerCard';
import { HeroScoreBadge } from '@/components/heroes/HeroScoreBadge';

export const HomePage: React.FC = () => {
  const { isContentManager } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeChartTab, setActiveChartTab] = useState<'runs' | 'wickets'>('runs');

  const fetchDashboardData = async () => {
    try {
      const [dashRes, tournRes] = await Promise.all([
        cricketApi.getDashboardSummary(),
        cricketApi.getTournaments({ pageSize: 6 })
      ]);
      if (dashRes.data.success) {
        setData(dashRes.data.data);
      }
      if (tournRes.data.success && tournRes.data.data) {
        setTournaments(tournRes.data.data.items || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Live refresh every 10s
    const timer = setInterval(() => {
      cricketApi.getDashboardSummary().then((res) => {
        if (res.data.success) setData(res.data.data);
      }).catch(console.error);
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <p className="text-sm font-semibold text-slate-400">Loading CricHeroes Hub...</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 pt-6 pb-20 animate-fadeIn">
      {/* 1. Live Grassroots Matches Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </span>
            <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Live Matches & Fixtures</h2>
          </div>
          <div className="flex items-center gap-3">
            {isContentManager && (
              <Link
                to="/admin/live-scorer"
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition shadow-sm"
              >
                <Radio className="w-3.5 h-3.5" /> Scorer Console
              </Link>
            )}
            <Link to="/matches" className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1">
              All Matches <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {data?.liveMatches && data.liveMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.liveMatches.map((m) => (
              <div
                key={m.id}
                className="p-5 rounded-3xl bg-white dark:bg-gradient-to-br dark:from-slate-900 dark:to-slate-950 border border-red-200 dark:border-red-500/30 hover:border-red-500/60 shadow-lg hover:shadow-[0_0_25px_rgba(239,68,68,0.15)] transition-all space-y-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-bold text-slate-900 dark:text-white">{m.tournamentName || m.matchType}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-50 dark:bg-red-500/20 text-red-600 dark:text-red-400 font-bold uppercase tracking-wider text-[10px] flex items-center gap-1 border border-red-200 dark:border-red-500/30">
                    <Radio className="w-3 h-3 animate-pulse" /> LIVE NOW
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={m.team1Logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-8 h-8 rounded-lg object-cover border border-slate-100 dark:border-slate-800" />
                      <span className="font-bold text-slate-900 dark:text-white text-sm">{m.team1Name}</span>
                    </div>
                    <span className="font-black text-sm text-emerald-600 dark:text-emerald-400">{m.team1ScoreSummary || 'Yet to bat'}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={m.team2Logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-8 h-8 rounded-lg object-cover border border-slate-100 dark:border-slate-800" />
                      <span className="font-bold text-slate-900 dark:text-white text-sm">{m.team2Name}</span>
                    </div>
                    <span className="font-black text-sm text-slate-700 dark:text-slate-300">{m.team2ScoreSummary || 'Yet to bat'}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-amber-600 dark:text-amber-400 font-semibold truncate max-w-[50%]">
                    {m.liveMatchStatusText || m.resultSummary || 'Match in progress'}
                  </span>
                  <div className="flex items-center gap-2">
                    {isContentManager && (
                      <Link
                        to={`/admin/live-scorer?matchId=${m.id}`}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] transition shadow-sm cursor-pointer"
                      >
                        Score Live
                      </Link>
                    )}
                    <Link
                      to={`/matches/${m.id}`}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-[11px] transition"
                    >
                      Scorecard
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-center space-y-3 shadow-sm dark:shadow-none">
            <Radio className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">No live matches in progress right now</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Check out completed matches, tournament brackets, and player hero ratings!
            </p>
            {isContentManager ? (
              <Link
                to="/admin/live-scorer"
                className="inline-block px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer"
              >
                Launch Scorer Console
              </Link>
            ) : (
              <Link
                to="/matches"
                className="inline-block px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition"
              >
                View Match Schedule
              </Link>
            )}
          </div>
        )}
      </section>

      {/* 4. CricHeroes Community Tournaments & Leagues */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
              <Trophy className="w-4 h-4" /> Local Championships
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Tournaments & <span className="emerald-gradient-text">Leagues</span>
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {isContentManager && (
              <Link
                to="/tournaments"
                className="px-3.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs font-bold hover:bg-amber-100 dark:hover:bg-amber-500/25 transition"
              >
                + Manage Tournaments
              </Link>
            )}
            <Link to="/tournaments" className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1">
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tournaments.map((t) => (
            <Link
              key={t.id}
              to={`/tournaments/${t.id}`}
              className="group p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 shadow-md dark:shadow-xl transition-all block space-y-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-950 p-2 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 shadow-inner">
                  <img
                    src={t.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200'}
                    alt=""
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                    {t.tournamentType} • {t.format}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
                    {t.tournamentName}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Season: {t.season || '2026'}</p>
                </div>
              </div>

              {t.description && (
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">{t.description}</p>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <span>View Points Table & Matches</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Top Ranked Cricket Heroes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
              <Star className="w-4 h-4 fill-emerald-500 dark:fill-emerald-400 text-emerald-500 dark:text-emerald-400" /> Rated by Dynamic 0–100 Engine
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Top Ranked <span className="emerald-gradient-text">Cricket Heroes</span>
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/heroes"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:border-emerald-500 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white text-xs font-bold transition-all shadow-sm"
            >
              Full Leaderboard <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.popularHeroes.slice(0, 6).map((player) => (
            <PlayerCard key={player.id} player={player} />
          ))}
        </div>
      </section>

      {/* 6. Dynamic Analytics & Career Comparison Charts */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-2xl space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
                <TrendingUp className="w-4 h-4" /> Dynamic Analytics
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                All-Time Legend Performance Charts
              </h3>
            </div>

            <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveChartTab('runs')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeChartTab === 'runs'
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Top Run Scorers
              </button>
              <button
                type="button"
                onClick={() => setActiveChartTab('wickets')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeChartTab === 'wickets'
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Top Wicket Takers
              </button>
            </div>
          </div>

          {/* Chart Display */}
          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeChartTab === 'runs' ? data?.runsComparisonChart : data?.wicketsComparisonChart}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:stroke-slate-800" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                  cursor={{ fill: 'rgba(16, 185, 129, 0.08)' }}
                />
                <Bar dataKey="value1" fill="#10b981" radius={[8, 8, 0, 0]} name={activeChartTab === 'runs' ? 'Total Runs' : 'Total Wickets'} />
                {activeChartTab === 'runs' && (
                  <Bar dataKey="value2" fill="#f59e0b" radius={[8, 8, 0, 0]} name="100s" />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;

