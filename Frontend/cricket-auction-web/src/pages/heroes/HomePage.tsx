import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Radio,
  Star,
  ChevronRight,
  TrendingUp,
  ArrowRight
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { cricketApi } from '@/services/cricketHeroesApi';
import { useAuth } from '@/contexts/CricketHeroesAuthContext';
import { DashboardSummary, Tournament } from '@/types/cricketHeroes';
import { PlayerCard } from '@/components/heroes/PlayerCard';

export const HomePage: React.FC = () => {
  const { isContentManager } = useAuth();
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
        <div className="w-12 h-12 rounded-full border-4 border-blue-500/20 border-t-blue-400 animate-spin" />
        <p className="text-sm font-semibold text-slate-400 font-mono">Loading CricHeroes Hub...</p>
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
            <h2 className="text-xl font-black text-white uppercase tracking-tight font-display">Live Matches & Fixtures</h2>
          </div>
          <div className="flex items-center gap-3">
            {isContentManager && (
              <Link
                to="/admin/live-scorer"
                className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-blue-400 text-xs font-bold flex items-center gap-1.5 transition shadow-sm font-mono"
              >
                <Radio className="w-3.5 h-3.5" /> Scorer Console
              </Link>
            )}
            <Link to="/matches" className="text-xs font-bold text-blue-400 hover:underline flex items-center gap-1 font-mono">
              All Matches <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {data?.liveMatches && data.liveMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.liveMatches.map((m) => {
              const isTeam1Active = m.currentBattingTeamId === m.team1Id || (!m.currentBattingTeamId && Boolean(m.team1ScoreSummary && !m.team2ScoreSummary));
              const isTeam2Active = m.currentBattingTeamId === m.team2Id || (!m.currentBattingTeamId && Boolean(m.team2ScoreSummary && !m.team1ScoreSummary));

              return (
                <div
                  key={m.id}
                  className="p-5 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 hover:border-blue-500/50 shadow-xl transition-all space-y-4"
                >
                    <div className="flex items-center justify-between text-xs text-slate-400 pb-3 border-b border-slate-800">
                      <span className="font-bold text-white font-mono">{m.tournamentName || m.matchType}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-400 font-bold uppercase tracking-wider text-[10px] flex items-center gap-1 border border-red-500/30 font-mono">
                        <Radio className="w-3 h-3 animate-pulse" /> LIVE NOW
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {m.team1Logo && !m.team1Logo.includes('unsplash') ? (
                            <img src={m.team1Logo} alt="" className="w-8 h-8 rounded-lg object-cover border border-slate-800" />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 via-indigo-700 to-slate-950 flex items-center justify-center text-white font-mono font-bold text-[10px] border border-slate-800">
                              {m.team1Name?.substring(0, 2).toUpperCase() || 'T1'}
                            </div>
                          )}
                          <span className={`font-bold text-sm ${isTeam1Active ? 'text-white' : 'text-slate-300'}`}>{m.team1Name}</span>
                          {isTeam1Active && <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />}
                        </div>
                        <span className={`text-sm font-mono ${isTeam1Active ? 'font-black text-blue-400' : 'font-bold text-slate-300'}`}>{m.team1ScoreSummary || 'Yet to bat'}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {m.team2Logo && !m.team2Logo.includes('unsplash') ? (
                            <img src={m.team2Logo} alt="" className="w-8 h-8 rounded-lg object-cover border border-slate-800" />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 via-indigo-700 to-slate-950 flex items-center justify-center text-white font-mono font-bold text-[10px] border border-slate-800">
                              {m.team2Name?.substring(0, 2).toUpperCase() || 'T2'}
                            </div>
                          )}
                          <span className={`font-bold text-sm ${isTeam2Active ? 'text-white' : 'text-slate-300'}`}>{m.team2Name}</span>
                          {isTeam2Active && <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />}
                        </div>
                        <span className={`text-sm font-mono ${isTeam2Active ? 'font-black text-blue-400' : 'font-bold text-slate-300'}`}>{m.team2ScoreSummary || 'Yet to bat'}</span>
                      </div>
                    </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-blue-400 font-semibold truncate max-w-[50%] font-mono">
                    {m.liveMatchStatusText || m.resultSummary || 'Match in progress'}
                  </span>
                  <div className="flex items-center gap-2">
                    {isContentManager && (
                      <Link
                        to={`/admin/live-scorer?matchId=${m.id}`}
                        className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-400 text-slate-950 font-black text-[11px] uppercase tracking-wider transition shadow-sm cursor-pointer font-mono"
                      >
                        Score Live
                      </Link>
                    )}
                    <Link
                      to={`/matches/${m.id}`}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-white font-bold text-[11px] transition font-mono"
                    >
                      Scorecard
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        ) : (
          <div className="p-8 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 text-center space-y-3 shadow-xl">
            <Radio className="w-8 h-8 text-slate-600 mx-auto" />
            <h4 className="text-sm font-bold text-white font-mono">No live matches in progress right now</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto font-mono">
              Check out completed matches, tournament brackets, and player hero ratings!
            </p>
            {isContentManager ? (
              <Link
                to="/admin/live-scorer"
                className="inline-block px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-sm transition cursor-pointer font-mono"
              >
                Launch Scorer Console
              </Link>
            ) : (
              <Link
                to="/matches"
                className="inline-block px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-bold text-xs transition font-mono"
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
            <div className="flex items-center gap-2 text-blue-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
              <Trophy className="w-4 h-4" /> Local Championships
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight font-display">
              Tournaments & <span className="bg-gradient-to-r from-blue-400 to-blue-400 bg-clip-text text-transparent">Leagues</span>
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {isContentManager && (
              <Link
                to="/tournaments"
                className="px-3.5 py-1.5 rounded-xl bg-blue-600/10 border border-slate-800 text-blue-400 text-xs font-mono font-bold hover:bg-blue-600/20 transition"
              >
                + Manage Tournaments
              </Link>
            )}
            <Link to="/tournaments" className="text-xs font-bold text-blue-400 hover:underline flex items-center gap-1 font-mono">
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tournaments.map((t) => (
            <Link
              key={t.id}
              to={`/tournaments/${t.id}`}
              className="group p-5 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 hover:border-blue-500/50 shadow-xl transition-all block space-y-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-slate-950 p-2 border border-slate-800 flex items-center justify-center shrink-0 shadow-inner">
                  {t.logo && !t.logo.includes('unsplash') ? (
                    <img
                      src={t.logo}
                      alt=""
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-full h-full rounded-lg bg-gradient-to-br from-crimson via-crimson-dark to-slate-950 flex items-center justify-center text-sand font-mono font-bold text-xs border border-crimson/40">
                      {t.tournamentName?.substring(0, 2).toUpperCase() || 'TN'}
                    </div>
                  )}
                </div>
                <div>
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider font-mono">
                    {t.tournamentType} • {t.format}
                  </span>
                  <h3 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-1">
                    {t.tournamentName}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">Season: {t.season || '2026'}</p>
                </div>
              </div>

              {t.description && (
                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed font-mono">{t.description}</p>
              )}

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs font-bold text-blue-400 font-mono">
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
            <div className="flex items-center gap-2 text-blue-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
              <Star className="w-4 h-4 fill-blue-400 text-blue-400" /> Rated by Dynamic 0–100 Engine
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-display">
              Top Ranked <span className="text-sand">Cricket Heroes</span>
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/heroes"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/50 text-slate-200 hover:text-white text-xs font-mono font-bold transition-all shadow-sm"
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
        <div className="p-6 sm:p-8 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 shadow-xl space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2 text-blue-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
                <TrendingUp className="w-4 h-4" /> Dynamic Analytics
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white font-display">
                All-Time Legend Performance Charts
              </h3>
            </div>

            <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveChartTab('runs')}
                className={`px-4 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                  activeChartTab === 'runs'
                    ? 'bg-crimson text-sand border border-crimson-hover shadow-md font-black uppercase tracking-wider'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Top Run Scorers
              </button>
              <button
                type="button"
                onClick={() => setActiveChartTab('wickets')}
                className={`px-4 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                  activeChartTab === 'wickets'
                    ? 'bg-crimson text-sand border border-crimson-hover shadow-md font-black uppercase tracking-wider'
                    : 'text-slate-400 hover:text-white'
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
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#090d16', borderColor: 'var(--color-crimson)', borderRadius: '12px', color: '#fff' }}
                  cursor={{ fill: 'color-mix(in srgb, var(--color-crimson) 15%, transparent)' }}
                />
                <Bar dataKey="value1" fill="var(--color-crimson)" radius={[8, 8, 0, 0]} name={activeChartTab === 'runs' ? 'Total Runs' : 'Total Wickets'} />
                {activeChartTab === 'runs' && (
                  <Bar dataKey="value2" fill="var(--color-sand)" radius={[8, 8, 0, 0]} name="100s" />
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
