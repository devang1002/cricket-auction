import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cricketApi } from '@/services/cricketHeroesApi';
import { useAuth } from '@/contexts/CricketHeroesAuthContext';
import { DashboardSummary } from '@/types/cricketHeroes';
import {
  Users,
  Shield,
  Trophy,
  Calendar,
  Radio,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Activity,
  PlusCircle,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  FileText,
  Sliders,
  PlayCircle,
  Clock,
  UserCheck,
} from 'lucide-react';

export default function AdminDashboard() {
  const { user, isAdmin, isSuperAdmin, isContentManager } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [recalcSuccess, setRecalcSuccess] = useState(false);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getDashboardSummary();
      if (res.data.success && res.data.data) {
        setSummary(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching admin summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  const handleRecalculateScores = async () => {
    try {
      setRecalculating(true);
      setRecalcSuccess(false);
      const res = await cricketApi.recalculateHeroScores();
      if (res.data.success) {
        setRecalcSuccess(true);
        setTimeout(() => setRecalcSuccess(false), 4000);
        fetchSummary();
      }
    } catch (err) {
      console.error('Error recalculating scores:', err);
    } finally {
      setRecalculating(false);
    }
  };

  // Define quick shortcuts based on current user role
  const isOnlyScorer = !isAdmin && !isSuperAdmin;

  return (
    <div className="w-full space-y-8 animate-fadeIn">
      {/* Top Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 border border-slate-800 p-8 shadow-2xl text-white">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <Activity className="w-3.5 h-3.5" />
              {isOnlyScorer ? 'Scorer Live Operations Hub' : 'Executive Command Center'}
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight">
              {isOnlyScorer ? 'Scorer & Match Command Center' : 'Admin Executive Command Center'}
            </h1>
            <p className="text-slate-300 text-sm max-w-xl">
              {isOnlyScorer
                ? 'Live ball-by-ball score tracking, match fixture management, squad rosters, and real-time tournament operations.'
                : 'Real-time cricket intelligence management, ball-by-ball scoring operations, hero score weight tuning, and master catalog maintenance.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={handleRecalculateScores}
                disabled={recalculating}
                className="px-5 py-3 rounded-2xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs flex items-center gap-2 shadow-lg transition-all disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className={`w-4 h-4 text-emerald-400 ${recalculating ? 'animate-spin' : ''}`} />
                {recalculating ? 'Recalculating All Heroes...' : 'Recalculate Hero Scores'}
              </button>
            )}
            <Link
              to="/admin/live-scorer"
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:brightness-110 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/25 transition-all"
            >
              <Radio className="w-4 h-4 animate-pulse" /> Launch Live Scorer
            </Link>
          </div>
        </div>
      </div>

      {recalcSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-sm font-bold flex items-center gap-2 shadow-lg animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          Successfully recalculated Hero Scores across all active players in database!
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 flex items-center justify-between shadow-xl transition-all">
          <div className="space-y-1">
            <div className="text-xs text-slate-400 uppercase font-bold tracking-wider font-mono">Matches Logged</div>
            <div className="text-3xl font-black text-white font-mono">{loading ? '...' : summary?.totalMatches ?? 0}</div>
            <Link to="/admin/matches" className="text-xs text-amber-400 font-bold hover:underline inline-flex items-center gap-1 font-mono">
              View Fixtures <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Calendar className="w-7 h-7" />
          </div>
        </div>

        <div className="p-6 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 flex items-center justify-between shadow-xl transition-all">
          <div className="space-y-1">
            <div className="text-xs text-slate-400 uppercase font-bold tracking-wider font-mono">Active Teams</div>
            <div className="text-3xl font-black text-white font-mono">{loading ? '...' : summary?.totalTeams ?? 0}</div>
            <Link to="/admin/teams" className="text-xs text-indigo-400 font-bold hover:underline inline-flex items-center gap-1 font-mono">
              Manage Teams <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Shield className="w-7 h-7" />
          </div>
        </div>

        <div className="p-6 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 flex items-center justify-between shadow-xl transition-all">
          <div className="space-y-1">
            <div className="text-xs text-slate-400 uppercase font-bold tracking-wider font-mono">Tournaments</div>
            <div className="text-3xl font-black text-white font-mono">{loading ? '...' : summary?.totalTournaments ?? 0}</div>
            <Link to="/admin/tournaments" className="text-xs text-teal-400 font-bold hover:underline inline-flex items-center gap-1 font-mono">
              Manage Leagues <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
            <Trophy className="w-7 h-7" />
          </div>
        </div>

        <div className="p-6 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 flex items-center justify-between shadow-xl transition-all">
          <div className="space-y-1">
            <div className="text-xs text-slate-400 uppercase font-bold tracking-wider font-mono">Total Players</div>
            <div className="text-3xl font-black text-white font-mono">{loading ? '...' : summary?.totalPlayers ?? 0}</div>
            <Link to="/admin/players" className="text-xs text-emerald-400 font-bold hover:underline inline-flex items-center gap-1 font-mono">
              Player Roster <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Users className="w-7 h-7" />
          </div>
        </div>
      </div>

      {/* Content Area: Admin Grid vs Scorer Dedicated Live Scoring Hub */}
      {isAdmin ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Administrative Operations */}
          <div className="lg:col-span-2 glass-panel bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl transition-colors">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-black text-white flex items-center gap-2 font-display">
                <Sliders className="w-5 h-5 text-teal-400" /> Administrative Operations
              </h3>
              <span className="text-xs font-semibold text-slate-400 font-mono">Quick Shortcuts</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link
                to="/admin/players"
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-teal-500 transition-all flex items-center gap-4 group shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white group-hover:text-teal-400 transition-colors font-mono">Player Catalog CRUD</div>
                  <div className="text-xs text-slate-400 font-mono">Add, edit stats, update hero factors</div>
                </div>
              </Link>

              <Link
                to="/admin/matches"
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500 transition-all flex items-center gap-4 group shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors font-mono">Match Fixtures & Results</div>
                  <div className="text-xs text-slate-400 font-mono">Schedule fixtures, set toss & match status</div>
                </div>
              </Link>

              <Link
                to="/admin/teams"
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500 transition-all flex items-center gap-4 group shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors font-mono">Teams & Squad Rosters</div>
                  <div className="text-xs text-slate-400 font-mono">Assign playing 11, captain and team details</div>
                </div>
              </Link>

              <Link
                to="/admin/tournaments"
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-teal-500 transition-all flex items-center gap-4 group shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white group-hover:text-teal-400 transition-colors font-mono">Tournaments & Leagues</div>
                  <div className="text-xs text-slate-400 font-mono">Manage tournament brackets & points table</div>
                </div>
              </Link>

              <Link
                to="/admin/settings"
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-teal-500 transition-all flex items-center gap-4 group shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white group-hover:text-teal-400 transition-colors font-mono">Platform Settings</div>
                  <div className="text-xs text-slate-400 font-mono">Configure branding, polling rates & algorithms</div>
                </div>
              </Link>

              <Link
                to="/admin/users"
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-sky-500 transition-all flex items-center gap-4 group shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white group-hover:text-sky-400 transition-colors font-mono">User Management</div>
                  <div className="text-xs text-slate-400 font-mono">Manage user accounts, roles & status</div>
                </div>
              </Link>

              {isSuperAdmin && (
                <Link
                  to="/heroes/admin/audit-logs"
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-rose-500 transition-all flex items-center gap-4 group sm:col-span-2 shadow-xs"
                >
                  <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white group-hover:text-rose-400 transition-colors font-mono">Security Audit Trail</div>
                    <div className="text-xs text-slate-400 font-mono">View mutations, user logins & audit logs</div>
                  </div>
                </Link>
              )}
            </div>
          </div>

          {/* Right 1 Col: Live & Active Scoring Console Widget */}
          <div className="glass-panel bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <h3 className="text-sm font-black text-white font-display">Live Match Scoring Queue</h3>
                </div>
                <Link to="/admin/matches" className="text-[11px] text-teal-400 font-bold hover:underline font-mono">
                  View All
                </Link>
              </div>

              <div className="space-y-3">
                {summary?.liveMatches && summary.liveMatches.length > 0 ? (
                  summary.liveMatches.slice(0, 3).map((m) => (
                    <div key={m.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 shadow-md">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span> LIVE
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{m.matchType}</span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                          <span>{m.team1Name}</span>
                          <span className="text-teal-400 font-mono">{m.team1ScoreSummary || '0/0'}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                          <span>{m.team2Name}</span>
                          <span className="text-teal-400 font-mono">{m.team2ScoreSummary || '0/0'}</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 truncate max-w-[120px] font-mono">{m.venue || 'Cricket Ground'}</span>
                        <Link
                          to={`/admin/live-scorer?matchId=${m.id}`}
                          className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 text-[11px] font-black flex items-center gap-1 transition shadow-md shadow-teal-500/20 font-mono uppercase tracking-wider"
                        >
                          <Radio className="w-3 h-3" /> Score Match
                        </Link>
                      </div>
                    </div>
                  ))
                ) : summary?.recentMatches && summary.recentMatches.length > 0 ? (
                  summary.recentMatches.slice(0, 3).map((m) => (
                    <div key={m.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 shadow-md">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold uppercase font-mono">
                          {m.status}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{m.matchType}</span>
                      </div>

                      <div className="text-xs font-bold text-white">
                        {m.team1Name} vs {m.team2Name}
                      </div>

                      {m.resultSummary && (
                        <p className="text-[11px] text-teal-400 font-mono line-clamp-1">{m.resultSummary}</p>
                      )}

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 truncate max-w-[120px] font-mono">{m.venue || 'Stadium'}</span>
                        <Link
                          to={`/matches/${m.id}`}
                          className="text-[11px] text-teal-400 hover:underline font-bold inline-flex items-center gap-1 font-mono"
                        >
                          Scorecard <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 space-y-2 text-slate-400">
                    <Clock className="w-8 h-8 mx-auto text-slate-600" />
                    <p className="text-xs font-mono">No active matches in progress</p>
                  </div>
                )}
              </div>
            </div>

            <Link
              to="/admin/live-scorer"
              className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 hover:text-white font-mono font-bold text-xs flex items-center justify-center gap-2 transition"
            >
              <PlayCircle className="w-4 h-4 text-teal-400" /> Open Live Scorer Keypad
            </Link>
          </div>
        </div>
      ) : (
        /* Scorer Dedicated Workspace: Full-width live scoring queue with instant match launch */
        <div className="space-y-6">
          <div className="glass-panel bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
                  <Radio className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white font-display">Live Match Scoring Center</h3>
                  <p className="text-xs text-slate-400 font-mono">Select any match below to start live ball-by-ball scoring or launch the keypad.</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  to="/admin/matches"
                  className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-mono font-bold text-xs flex items-center gap-1.5 transition"
                >
                  <Calendar className="w-4 h-4 text-amber-400" /> Match Fixtures
                </Link>
                <Link
                  to="/admin/live-scorer"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-teal-500/20 transition font-mono"
                >
                  <PlayCircle className="w-4 h-4 fill-current" /> Open Scorer Keypad
                </Link>
              </div>
            </div>

            {/* Grid of Matches for Scorer */}
            {summary?.liveMatches && summary.liveMatches.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {summary.liveMatches.map((m) => (
                  <div key={m.id} className="p-5 rounded-xl bg-slate-950 border border-teal-500/30 space-y-4 shadow-lg hover:border-teal-500 transition-all">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 font-mono">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span> LIVE
                      </span>
                      <span className="text-xs text-slate-400 font-mono">{m.matchType} • {m.tournamentName || 'Friendly'}</span>
                    </div>

                    <div className="space-y-2 py-2">
                      <div className="flex items-center justify-between text-sm font-bold text-white">
                        <span>{m.team1Name}</span>
                        <span className="text-teal-400 font-mono text-base">{m.team1ScoreSummary || '0/0'}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm font-bold text-white">
                        <span>{m.team2Name}</span>
                        <span className="text-teal-400 font-mono text-base">{m.team2ScoreSummary || '0/0'}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-xs text-slate-400 truncate max-w-[140px] font-mono">{m.venue || 'Cricket Ground'}</span>
                      <Link
                        to={`/admin/live-scorer?matchId=${m.id}`}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg shadow-teal-500/20 transition font-mono uppercase tracking-wider"
                      >
                        <Radio className="w-3.5 h-3.5" /> Score Match
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : summary?.recentMatches && summary.recentMatches.length > 0 ? (
              <div className="space-y-4">
                <div className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">Recent Match Fixtures</div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {summary.recentMatches.slice(0, 6).map((m) => (
                    <div key={m.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 space-y-3 transition-all shadow-md">
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono ${
                          m.status === 'Live' ? 'bg-red-500/15 border border-red-500/30 text-red-400' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {m.status}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{m.matchType}</span>
                      </div>

                      <div className="text-sm font-bold text-white">
                        {m.team1Name} vs {m.team2Name}
                      </div>

                      {m.resultSummary && (
                        <p className="text-xs text-teal-400 font-mono line-clamp-1">{m.resultSummary}</p>
                      )}

                      <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400 truncate max-w-[130px] font-mono">{m.venue || 'Stadium'}</span>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/admin/live-scorer?matchId=${m.id}`}
                            className="text-xs text-teal-400 font-bold hover:underline font-mono"
                          >
                            Score
                          </Link>
                          <span className="text-slate-600 font-mono">•</span>
                          <Link
                            to={`/matches/${m.id}`}
                            className="text-xs text-teal-400 font-bold hover:underline font-mono"
                          >
                            Card
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 space-y-3 text-slate-400">
                <Clock className="w-10 h-10 mx-auto text-slate-600" />
                <h4 className="text-sm font-bold text-white font-mono">No matches scheduled or active right now</h4>
                <p className="text-xs max-w-sm mx-auto font-mono">Click below to open the scoring keypad and start scoring a match.</p>
                <div className="pt-2">
                  <Link
                    to="/admin/live-scorer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-teal-500/20 transition font-mono"
                  >
                    <PlayCircle className="w-4 h-4 fill-current" /> Open Scorer Keypad
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
