import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Award,
  Zap,
  Star,
  Flame,
  CheckCircle2,
  X,
  Printer,
  Calendar,
  Layers,
  Users,
  TrendingUp,
  Target,
  Shield,
  Clock,
  ExternalLink,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { TournamentReport, TournamentAwardPlayer, PointsTableItem, Match } from '@/types/cricketHeroes';
import { Link } from 'react-router-dom';

interface TournamentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournamentId: number | null;
  tournamentName?: string;
}

export const TournamentReportModal: React.FC<TournamentReportModalProps> = ({
  isOpen,
  onClose,
  tournamentId,
  tournamentName
}) => {
  const [report, setReport] = useState<TournamentReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'standings' | 'matches' | 'leaderboards'>('overview');

  useEffect(() => {
    if (isOpen && tournamentId) {
      setLoading(true);
      cricketApi.getTournamentReport(tournamentId)
        .then((res) => {
          if (res.data?.success && res.data?.data) {
            setReport(res.data.data);
          } else {
            setReport(null);
          }
        })
        .catch((err) => {
          console.error('Error fetching tournament report:', err);
          setReport(null);
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, tournamentId]);

  if (!isOpen || !tournamentId) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-fadeIn">
      <div className="w-full max-w-5xl max-h-[94vh] glass-panel bg-slate-900/95 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800/80 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 border border-amber-300/40 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/20">
              <Trophy className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-black uppercase tracking-wider">
                  Official Series Report
                </span>
                {report && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      report.isCompleted
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                    }`}
                  >
                    {report.isCompleted ? 'Tournament Concluded' : `${report.completedMatches}/${report.totalMatches} Matches Complete`}
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white font-display mt-0.5">
                {report?.tournamentName || tournamentName || `Tournament #${tournamentId}`}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              type="button"
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition flex items-center gap-1.5 text-xs font-semibold"
              title="Print or Save PDF"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print Report</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 transition"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="px-5 sm:px-6 pt-3 pb-2 border-b border-slate-800/60 bg-slate-950/40 flex gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'overview'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" /> Series Honors & Summary
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('standings')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'standings'
                ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20 font-black'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" /> Standings Table ({report?.pointsTable?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matches')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'matches'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-black'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Zap className="w-3.5 h-3.5" /> Match-by-Match Results ({report?.matches?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leaderboards')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'leaderboards'
                ? 'bg-indigo-500 text-slate-950 shadow-md shadow-indigo-500/20 font-black'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Award className="w-3.5 h-3.5" /> Top Performers
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-10 h-10 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Compiling official tournament report & statistics...</p>
            </div>
          ) : !report ? (
            <div className="py-16 text-center rounded-2xl bg-slate-950/40 border border-dashed border-slate-800 space-y-3">
              <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
              <h4 className="text-base font-bold text-white">No Report Data Available</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Unable to load report details. Make sure matches are scheduled and scores are recorded.
              </p>
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW & HONORS */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Champions Podium Banner */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Champion */}
                    <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-amber-500/20 via-amber-900/10 to-slate-950 border-2 border-amber-500/40 shadow-xl flex items-center gap-5">
                      <div className="absolute top-2 right-3 text-[10px] font-black uppercase tracking-widest text-amber-400/60 font-mono">
                        CHAMPIONS 🏆
                      </div>
                      <div className="w-20 h-20 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0 shadow-inner overflow-hidden">
                        {report.championTeam?.teamLogo ? (
                          <img
                            src={report.championTeam.teamLogo}
                            alt={report.championTeam.teamName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Trophy className="w-10 h-10 text-amber-400 animate-pulse" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black uppercase">
                          <Sparkles className="w-3 h-3" /> Winner / #1 Pos
                        </span>
                        <h3 className="text-xl sm:text-2xl font-black text-white font-display">
                          {report.championTeam?.teamName || 'TBD (Matches in Progress)'}
                        </h3>
                        <p className="text-xs text-slate-300">
                          {report.championTeam ? `${report.championTeam.shortName} • Crowned Tournament Leader` : 'Standings will finalize after matches complete'}
                        </p>
                      </div>
                    </div>

                    {/* Runner-Up */}
                    <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-slate-700/20 via-slate-800/10 to-slate-950 border-2 border-slate-700/40 shadow-xl flex items-center gap-5">
                      <div className="absolute top-2 right-3 text-[10px] font-black uppercase tracking-widest text-slate-400/60 font-mono">
                        RUNNERS-UP 🥈
                      </div>
                      <div className="w-20 h-20 rounded-2xl bg-slate-800/40 border border-slate-700/40 flex items-center justify-center shrink-0 shadow-inner overflow-hidden">
                        {report.runnerUpTeam?.teamLogo ? (
                          <img
                            src={report.runnerUpTeam.teamLogo}
                            alt={report.runnerUpTeam.teamName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Award className="w-10 h-10 text-slate-400" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-700/30 text-slate-300 text-[10px] font-black uppercase">
                          Second Place / #2 Pos
                        </span>
                        <h3 className="text-xl sm:text-2xl font-black text-white font-display">
                          {report.runnerUpTeam?.teamName || 'TBD (In Progress)'}
                        </h3>
                        <p className="text-xs text-slate-400">
                          {report.runnerUpTeam ? `${report.runnerUpTeam.shortName} • Official Tournament Finalist` : 'Second position in standings'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Individual Honors Grid (Orange Cap, Purple Cap, MVP) */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Orange Cap (Leading Run Scorer) */}
                    <div className="glass-panel p-5 rounded-3xl bg-gradient-to-b from-orange-500/10 to-slate-900 border border-orange-500/30 space-y-4 shadow-xl">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30 text-[10px] font-black uppercase flex items-center gap-1">
                          🟠 ORANGE CAP
                        </span>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">Top Batsman</span>
                      </div>
                      {report.leadingRunScorer ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 font-bold text-lg overflow-hidden shrink-0">
                              {report.leadingRunScorer.playerImage ? (
                                <img
                                  src={report.leadingRunScorer.playerImage}
                                  alt={report.leadingRunScorer.playerName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                report.leadingRunScorer.playerName.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div>
                              <h4 className="font-black text-white text-base leading-tight">
                                {report.leadingRunScorer.playerName}
                              </h4>
                              <span className="text-xs text-orange-300 font-medium">
                                {report.leadingRunScorer.teamName || 'Player'}
                              </span>
                            </div>
                          </div>
                          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-center">
                            <div className="text-2xl font-black text-orange-400 font-mono">
                              {report.leadingRunScorer.runs} <span className="text-xs font-normal text-slate-400">Runs</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1">
                              {report.leadingRunScorer.balls} balls • SR {report.leadingRunScorer.strikeRate} • {report.leadingRunScorer.fours}x4 • {report.leadingRunScorer.sixes}x6
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 py-6 text-center">No batting records yet</p>
                      )}
                    </div>

                    {/* Purple Cap (Leading Wicket Taker) */}
                    <div className="glass-panel p-5 rounded-3xl bg-gradient-to-b from-purple-500/10 to-slate-900 border border-purple-500/30 space-y-4 shadow-xl">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-black uppercase flex items-center gap-1">
                          🟣 PURPLE CAP
                        </span>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">Top Bowler</span>
                      </div>
                      {report.leadingWicketTaker ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 font-bold text-lg overflow-hidden shrink-0">
                              {report.leadingWicketTaker.playerImage ? (
                                <img
                                  src={report.leadingWicketTaker.playerImage}
                                  alt={report.leadingWicketTaker.playerName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                report.leadingWicketTaker.playerName.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div>
                              <h4 className="font-black text-white text-base leading-tight">
                                {report.leadingWicketTaker.playerName}
                              </h4>
                              <span className="text-xs text-purple-300 font-medium">
                                {report.leadingWicketTaker.teamName || 'Player'}
                              </span>
                            </div>
                          </div>
                          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-center">
                            <div className="text-2xl font-black text-purple-400 font-mono">
                              {report.leadingWicketTaker.wickets} <span className="text-xs font-normal text-slate-400">Wickets</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1">
                              {report.leadingWicketTaker.overs} overs • Econ {report.leadingWicketTaker.economy} • {report.leadingWicketTaker.runsConceded} runs
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 py-6 text-center">No bowling records yet</p>
                      )}
                    </div>

                    {/* MVP (Player of the Tournament) */}
                    <div className="glass-panel p-5 rounded-3xl bg-gradient-to-b from-teal-500/10 to-slate-900 border border-teal-500/30 space-y-4 shadow-xl">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[10px] font-black uppercase flex items-center gap-1">
                          ⭐ MVP
                        </span>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">Series Hero</span>
                      </div>
                      {report.playerOfTheTournament ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-400 font-bold text-lg overflow-hidden shrink-0">
                              {report.playerOfTheTournament.playerImage ? (
                                <img
                                  src={report.playerOfTheTournament.playerImage}
                                  alt={report.playerOfTheTournament.playerName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                report.playerOfTheTournament.playerName.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div>
                              <h4 className="font-black text-white text-base leading-tight">
                                {report.playerOfTheTournament.playerName}
                              </h4>
                              <span className="text-xs text-teal-300 font-medium">
                                {report.playerOfTheTournament.teamName || 'Player'}
                              </span>
                            </div>
                          </div>
                          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-center">
                            <div className="text-2xl font-black text-teal-300 font-mono">
                              {report.playerOfTheTournament.mvpPoints} <span className="text-xs font-normal text-slate-400">MVP Pts</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1">
                              {report.playerOfTheTournament.runs} Runs & {report.playerOfTheTournament.wickets} Wickets
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 py-6 text-center">No MVP data yet</p>
                      )}
                    </div>
                  </div>

                  {/* Tournament Aggregate Stats */}
                  <div className="glass-panel p-5 sm:p-6 rounded-3xl bg-slate-950/80 border border-slate-800 space-y-4">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Target className="w-4 h-4 text-teal-400" /> Tournament Aggregate Statistics
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800/80 text-center">
                        <div className="text-xs text-slate-400 mb-1">Matches</div>
                        <div className="text-lg font-black text-white font-mono">{report.completedMatches} / {report.totalMatches}</div>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800/80 text-center">
                        <div className="text-xs text-slate-400 mb-1">Total Runs</div>
                        <div className="text-lg font-black text-emerald-400 font-mono">{report.totalRunsScored}</div>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800/80 text-center">
                        <div className="text-xs text-slate-400 mb-1">Wickets</div>
                        <div className="text-lg font-black text-rose-400 font-mono">{report.totalWicketsTaken}</div>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800/80 text-center">
                        <div className="text-xs text-slate-400 mb-1">Total Sixes</div>
                        <div className="text-lg font-black text-amber-400 font-mono">{report.totalSixes} 💥</div>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800/80 text-center">
                        <div className="text-xs text-slate-400 mb-1">Total Fours</div>
                        <div className="text-lg font-black text-teal-300 font-mono">{report.totalFours} 🔥</div>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800/80 text-center">
                        <div className="text-xs text-slate-400 mb-1">Series Run Rate</div>
                        <div className="text-lg font-black text-indigo-400 font-mono">{report.tournamentRunRate}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: STANDINGS / POINTS TABLE */}
              {activeTab === 'standings' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Rankings based on CricHeroes Points Table system (Win: 2 pts, Tie/NR: 1 pt)</span>
                    <span className="font-mono text-teal-400">{report.pointsTable.length} Participating Teams</span>
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/90 shadow-inner">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="p-3 text-center w-12">Pos</th>
                          <th className="p-3">Team</th>
                          <th className="p-3 text-center">P</th>
                          <th className="p-3 text-center text-teal-400 font-bold">W</th>
                          <th className="p-3 text-center text-rose-400">L</th>
                          <th className="p-3 text-center text-slate-400">T</th>
                          <th className="p-3 text-center text-slate-400">NR</th>
                          <th className="p-3 text-center font-black text-teal-300 bg-teal-950/30">PTS</th>
                          <th className="p-3 text-right">NRR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                        {report.pointsTable.map((pt, idx) => (
                          <tr
                            key={pt.teamId}
                            className={`hover:bg-slate-800/40 transition ${
                              idx === 0 ? 'bg-amber-500/10' : idx === 1 ? 'bg-slate-800/20' : ''
                            }`}
                          >
                            <td className="p-3 text-center font-bold">
                              {idx === 0 ? '🥇' : idx === 1 ? '🥈' : `#${pt.position || idx + 1}`}
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                {pt.teamLogo ? (
                                  <img src={pt.teamLogo} alt="" className="w-7 h-7 rounded-lg object-cover" />
                                ) : (
                                  <div className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-300 font-black text-xs flex items-center justify-center">
                                    {pt.shortName?.slice(0, 2) || 'TM'}
                                  </div>
                                )}
                                <div>
                                  <span className="font-bold text-white block">{pt.teamName}</span>
                                  <span className="text-[10px] text-slate-400 font-mono uppercase">{pt.shortName}</span>
                                </div>
                              </div>
                            </td>
                            <td className="p-3 text-center font-mono">{pt.played}</td>
                            <td className="p-3 text-center font-mono font-bold text-teal-400">{pt.won}</td>
                            <td className="p-3 text-center font-mono text-rose-400">{pt.lost}</td>
                            <td className="p-3 text-center font-mono text-slate-400">{pt.tied}</td>
                            <td className="p-3 text-center font-mono text-slate-400">{pt.noResult}</td>
                            <td className="p-3 text-center font-mono font-black text-teal-300 text-sm bg-teal-950/20">
                              {pt.points}
                            </td>
                            <td className="p-3 text-right font-mono font-bold">
                              <span className={pt.netRunRate > 0 ? 'text-teal-400' : pt.netRunRate < 0 ? 'text-rose-400' : 'text-slate-400'}>
                                {pt.netRunRate > 0 ? `+${pt.netRunRate.toFixed(3)}` : pt.netRunRate.toFixed(3)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: MATCH-BY-MATCH RESULTS */}
              {activeTab === 'matches' && (
                <div className="space-y-3">
                  {report.matches.length === 0 ? (
                    <div className="p-10 text-center rounded-2xl bg-slate-950 border border-slate-800 text-slate-400 text-xs">
                      No matches recorded for this tournament.
                    </div>
                  ) : (
                    report.matches.map((m) => (
                      <div
                        key={m.id}
                        className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-teal-400 font-mono uppercase">
                              {m.matchNumber || m.matchType}
                            </span>
                            <span className="text-slate-600">•</span>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                m.status === 'Completed'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : m.status === 'Live'
                                  ? 'bg-rose-500/20 text-rose-300 animate-pulse'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {m.status}
                            </span>
                            {m.venue && (
                              <span className="text-[11px] text-slate-400 hidden sm:inline">
                                • {m.venue}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 font-bold text-white text-sm">
                            <div className="flex items-center gap-2">
                              <span>{m.team1Name}</span>
                              {m.team1ScoreSummary && (
                                <span className="font-mono text-teal-400 text-xs">
                                  ({m.team1ScoreSummary})
                                </span>
                              )}
                            </div>
                            <span className="text-slate-500 text-xs hidden sm:inline">vs</span>
                            <div className="flex items-center gap-2">
                              <span>{m.team2Name}</span>
                              {m.team2ScoreSummary && (
                                <span className="font-mono text-teal-400 text-xs">
                                  ({m.team2ScoreSummary})
                                </span>
                              )}
                            </div>
                          </div>

                          {m.resultSummary && (
                            <p className="text-xs text-amber-400 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> {m.resultSummary}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            to={`/heroes/matches/${m.id}`}
                            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition"
                          >
                            Full Scorecard <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 4: LEADERBOARDS (TOP BATSMEN & TOP BOWLERS) */}
              {activeTab === 'leaderboards' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Top Run Scorers */}
                  <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 space-y-3">
                    <h4 className="text-sm font-black text-orange-400 uppercase tracking-wider flex items-center gap-2">
                      🟠 Leading Run Scorers
                    </h4>
                    <div className="space-y-2">
                      {report.topBatsmen.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-6">No batting records</p>
                      ) : (
                        report.topBatsmen.map((b, idx) => (
                          <div
                            key={b.playerId}
                            className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="font-bold text-slate-400 w-5">#{idx + 1}</span>
                              <div>
                                <span className="font-bold text-white block">{b.playerName}</span>
                                <span className="text-[10px] text-slate-400">{b.teamName || 'Player'}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-black text-orange-400 text-sm font-mono block">{b.runs} Runs</span>
                              <span className="text-[10px] text-slate-400 font-mono">SR: {b.strikeRate} • {b.balls}b</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Top Wicket Takers */}
                  <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 space-y-3">
                    <h4 className="text-sm font-black text-purple-400 uppercase tracking-wider flex items-center gap-2">
                      🟣 Leading Wicket Takers
                    </h4>
                    <div className="space-y-2">
                      {report.topBowlers.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-6">No bowling records</p>
                      ) : (
                        report.topBowlers.map((w, idx) => (
                          <div
                            key={w.playerId}
                            className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="font-bold text-slate-400 w-5">#{idx + 1}</span>
                              <div>
                                <span className="font-bold text-white block">{w.playerName}</span>
                                <span className="text-[10px] text-slate-400">{w.teamName || 'Player'}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-black text-purple-400 text-sm font-mono block">{w.wickets} Wkts</span>
                              <span className="text-[10px] text-slate-400 font-mono">Econ: {w.economy} • {w.overs}ov</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-4 text-xs">
          <span className="text-slate-400">
            Powered by <strong>CricHeroes Series Engine</strong> • Live tournament analytics
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition"
          >
            Close Report
          </button>
        </div>
      </div>
    </div>
  );
};
