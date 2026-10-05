import React, { useState } from 'react';
import { MatchReport, MatchAwardWinner } from '../types';
import {
  Trophy,
  Award,
  Zap,
  Target,
  Shield,
  Star,
  Flame,
  Activity,
  CheckCircle2,
  X,
  Layers,
  BarChart3,
  Users,
  Sparkles,
  Lock,
  ArrowRight,
  TrendingUp,
  Download
} from 'lucide-react';

interface MatchReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: MatchReport | null;
  loading?: boolean;
}

export const MatchReportModal: React.FC<MatchReportModalProps> = ({
  isOpen,
  onClose,
  report,
  loading = false
}) => {
  const [activeTab, setActiveTab] = useState<'awards' | 'summary' | 'leaderboard'>('awards');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-5xl rounded-3xl bg-slate-950 border border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="p-6 sm:p-8 bg-gradient-to-r from-slate-900 via-emerald-950/40 to-slate-900 border-b border-slate-800 flex items-start justify-between shrink-0">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5" /> Match Awards & Performance Report
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <Lock className="w-3 h-3" /> Scorecard Locked
              </span>
              {report?.tournamentName && (
                <span className="text-xs font-semibold text-slate-400">
                  • {report.tournamentName}
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {report?.matchTitle || 'Match Summary & Awards'}
            </h2>
            <p className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {report?.resultSummary || 'Match completed successfully'}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-900/60 px-6 shrink-0 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('awards')}
            className={`py-3.5 px-4 text-xs font-black transition border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'awards'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4" /> Match Awards & Superlatives
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`py-3.5 px-4 text-xs font-black transition border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'summary'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4" /> Team & Innings Comparison
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`py-3.5 px-4 text-xs font-black transition border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'leaderboard'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" /> Player Impact Leaderboard
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-8 flex-1">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-3">
              <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
              <p className="text-xs text-slate-400 font-bold">Calculating awards & impact ratings...</p>
            </div>
          ) : !report ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              No report available for this match yet.
            </div>
          ) : (
            <>
              {/* TAB 1: AWARDS & SUPERLATIVES */}
              {activeTab === 'awards' && (
                <div className="space-y-6 animate-fadeIn">
                  {/* 1. PLAYER OF THE MATCH HERO BANNER */}
                  {report.playerOfTheMatch && (
                    <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-amber-500/20 via-slate-900 to-amber-950/40 border-2 border-amber-500/40 p-6 sm:p-8 shadow-2xl space-y-4">
                      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
                        <span className="px-4 py-1.5 rounded-full bg-amber-500 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-amber-500/30">
                          <CrownIcon className="w-4 h-4" /> Player of the Match
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                        <div className="relative">
                          <img
                            src={
                              report.playerOfTheMatch.playerImage ||
                              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300'
                            }
                            alt={report.playerOfTheMatch.playerName}
                            className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-2 border-amber-400 shadow-2xl shadow-amber-500/20"
                          />
                          <div className="absolute -bottom-2 -right-2 bg-amber-500 text-slate-950 p-1.5 rounded-xl shadow-lg font-black text-xs">
                            ★ MVP
                          </div>
                        </div>

                        <div className="space-y-2 text-center sm:text-left flex-1">
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                            <h3 className="text-2xl sm:text-3xl font-black text-white">
                              {report.playerOfTheMatch.playerName}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300">
                              {report.playerOfTheMatch.teamName}
                            </span>
                          </div>

                          <p className="text-sm font-extrabold text-amber-300">
                            {report.playerOfTheMatch.primaryStat}
                          </p>
                          <p className="text-xs text-slate-300 font-medium">
                            {report.playerOfTheMatch.secondaryStat}
                          </p>

                          {/* Impact Points Breakdown Pills */}
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2">
                            {Object.entries(report.playerOfTheMatch.metricBreakdown || {}).map(([k, v]) => (
                              <span
                                key={k}
                                className="px-3 py-1 rounded-xl bg-slate-900/90 border border-amber-500/30 text-[11px] font-bold text-slate-200"
                              >
                                <strong className="text-amber-400">{k}:</strong> {v}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 2. CORE AWARDS 3-COLUMN GRID: Best Batsman, Best Bowler, Best Fielder */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {/* Best Batsman Card */}
                    <div className="p-6 rounded-3xl bg-slate-900/90 border border-emerald-500/30 space-y-4 shadow-xl relative overflow-hidden group hover:border-emerald-500/60 transition">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                          <Zap className="w-3 h-3" /> Best Batsman
                        </span>
                        <span className="text-xs font-mono font-bold text-emerald-400">
                          {report.bestBatsman?.points} pts
                        </span>
                      </div>

                      {report.bestBatsman ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                report.bestBatsman.playerImage ||
                                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'
                              }
                              alt=""
                              className="w-12 h-12 rounded-2xl object-cover border border-emerald-500/30"
                            />
                            <div>
                              <h4 className="text-base font-black text-white">
                                {report.bestBatsman.playerName}
                              </h4>
                              <span className="text-xs text-slate-400 font-semibold">
                                {report.bestBatsman.teamShortName || report.bestBatsman.teamName}
                              </span>
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
                            <div className="font-extrabold text-emerald-400 text-sm">
                              {report.bestBatsman.primaryStat}
                            </div>
                            <div className="text-slate-400 text-[11px]">
                              {report.bestBatsman.secondaryStat}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 italic py-4 text-center">
                          No batting data
                        </div>
                      )}
                    </div>

                    {/* Best Bowler Card */}
                    <div className="p-6 rounded-3xl bg-slate-900/90 border border-blue-500/30 space-y-4 shadow-xl relative overflow-hidden group hover:border-blue-500/60 transition">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                          <Target className="w-3 h-3" /> Best Bowler
                        </span>
                        <span className="text-xs font-mono font-bold text-blue-400">
                          {report.bestBowler?.points} pts
                        </span>
                      </div>

                      {report.bestBowler ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                report.bestBowler.playerImage ||
                                'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150'
                              }
                              alt=""
                              className="w-12 h-12 rounded-2xl object-cover border border-blue-500/30"
                            />
                            <div>
                              <h4 className="text-base font-black text-white">
                                {report.bestBowler.playerName}
                              </h4>
                              <span className="text-xs text-slate-400 font-semibold">
                                {report.bestBowler.teamShortName || report.bestBowler.teamName}
                              </span>
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
                            <div className="font-extrabold text-blue-400 text-sm">
                              {report.bestBowler.primaryStat}
                            </div>
                            <div className="text-slate-400 text-[11px]">
                              {report.bestBowler.secondaryStat}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 italic py-4 text-center">
                          No bowling data
                        </div>
                      )}
                    </div>

                    {/* Best Fielder Card */}
                    <div className="p-6 rounded-3xl bg-slate-900/90 border border-purple-500/30 space-y-4 shadow-xl relative overflow-hidden group hover:border-purple-500/60 transition">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                          <Shield className="w-3 h-3" /> Best Fielder
                        </span>
                        <span className="text-xs font-mono font-bold text-purple-400">
                          {report.bestFielder?.points || 0} pts
                        </span>
                      </div>

                      {report.bestFielder ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                report.bestFielder.playerImage ||
                                'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150'
                              }
                              alt=""
                              className="w-12 h-12 rounded-2xl object-cover border border-purple-500/30"
                            />
                            <div>
                              <h4 className="text-base font-black text-white">
                                {report.bestFielder.playerName}
                              </h4>
                              <span className="text-xs text-slate-400 font-semibold">
                                {report.bestFielder.teamShortName || report.bestFielder.teamName}
                              </span>
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
                            <div className="font-extrabold text-purple-400 text-sm">
                              {report.bestFielder.primaryStat}
                            </div>
                            <div className="text-slate-400 text-[11px]">
                              {report.bestFielder.secondaryStat}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 italic py-4 text-center">
                          No fielding dismissals recorded
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. ADDITIONAL SUPERLATIVES: Super Striker & Maximum Sixes */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Super Striker */}
                    {report.superStriker && (
                      <div className="p-5 rounded-2xl bg-slate-900 border border-amber-500/30 flex items-center justify-between gap-4 shadow-lg">
                        <div className="flex items-center gap-3">
                          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <Flame className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 block">
                              Super Striker Award
                            </span>
                            <h5 className="font-bold text-white text-sm">
                              {report.superStriker.playerName} ({report.superStriker.teamShortName})
                            </h5>
                            <p className="text-xs text-slate-400">{report.superStriker.secondaryStat}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-black text-amber-400 block font-mono">
                            {report.superStriker.primaryStat}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Maximum Sixes */}
                    {report.maximumSixes && (
                      <div className="p-5 rounded-2xl bg-slate-900 border border-indigo-500/30 flex items-center justify-between gap-4 shadow-lg">
                        <div className="flex items-center gap-3">
                          <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-400 block">
                              Maximum Sixes Award
                            </span>
                            <h5 className="font-bold text-white text-sm">
                              {report.maximumSixes.playerName} ({report.maximumSixes.teamShortName})
                            </h5>
                            <p className="text-xs text-slate-400">{report.maximumSixes.secondaryStat}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-black text-indigo-400 block font-mono">
                            {report.maximumSixes.primaryStat}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: TEAM & INNINGS COMPARISON */}
              {activeTab === 'summary' && (
                <div className="space-y-6 animate-fadeIn">
                  {/* Head to head innings comparison */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {report.inningsSummaries.map((inn) => (
                      <div
                        key={inn.inningsNumber}
                        className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                inn.battingTeamLogo ||
                                'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80'
                              }
                              alt=""
                              className="w-10 h-10 rounded-xl object-cover"
                            />
                            <div>
                              <h4 className="text-base font-black text-white">{inn.battingTeamName}</h4>
                              <span className="text-xs text-slate-400">Innings {inn.inningsNumber}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-2xl font-black text-emerald-400 font-mono block">
                              {inn.totalRuns}/{inn.wickets}
                            </span>
                            <span className="text-xs text-slate-400">
                              {inn.overs.toFixed(1)} ov (RR: {inn.runRate})
                            </span>
                          </div>
                        </div>

                        {/* Innings Highlights */}
                        <div className="grid grid-cols-3 gap-2 text-center text-xs">
                          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                            <span className="text-[10px] text-slate-500 block uppercase font-bold">4s / 6s</span>
                            <span className="font-extrabold text-white">
                              {inn.fours} / {inn.sixes}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                            <span className="text-[10px] text-slate-500 block uppercase font-bold">Extras</span>
                            <span className="font-extrabold text-amber-400">{inn.extras}</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                            <span className="text-[10px] text-slate-500 block uppercase font-bold">Run Rate</span>
                            <span className="font-extrabold text-emerald-400">{inn.runRate}</span>
                          </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-slate-800/60 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 font-medium">Top Batter:</span>
                            <span className="font-bold text-white">
                              {inn.topBatsmanName} ({inn.topBatsmanScore})
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 font-medium">Top Bowler:</span>
                            <span className="font-bold text-blue-400">
                              {inn.topBowlerName} ({inn.topBowlerFigures})
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Top Partnerships Card */}
                  {report.topPartnerships && report.topPartnerships.length > 0 && (
                    <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
                      <h4 className="text-sm font-black text-white flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-emerald-400" /> Notable Partnerships
                      </h4>
                      <div className="space-y-2.5">
                        {report.topPartnerships.map((p, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 font-black flex items-center justify-center text-[10px]">
                                #{p.wicketNumber || idx + 1}
                              </span>
                              <div className="font-bold text-white">
                                {p.player1Name} ({p.player1Runs}) & {p.player2Name} ({p.player2Runs})
                                <span className="text-[11px] text-slate-400 font-normal block sm:inline sm:ml-2">
                                  ({p.battingTeamName})
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-black text-emerald-400 font-mono text-sm">
                                {p.partnershipRuns} runs
                              </span>
                              <span className="text-slate-400 ml-1 text-[11px]">
                                ({p.balls}b, RR {p.runRate})
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PLAYER IMPACT LEADERBOARD */}
              {activeTab === 'leaderboard' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      Calculated impact metrics (Batting, Bowling, Fielding & Bonus points):
                    </span>
                    <span className="text-emerald-400 font-bold">
                      {report.playerImpactRankings.length} Players Evaluated
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="p-3 text-center">Rank</th>
                          <th className="p-3">Player</th>
                          <th className="p-3">Team</th>
                          <th className="p-3">Batting</th>
                          <th className="p-3">Bowling</th>
                          <th className="p-3">Fielding</th>
                          <th className="p-3 text-right">Bat Pts</th>
                          <th className="p-3 text-right">Bowl Pts</th>
                          <th className="p-3 text-right">Fld Pts</th>
                          <th className="p-3 text-right font-black text-amber-400">Total MVP</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                        {report.playerImpactRankings.map((p) => (
                          <tr
                            key={p.playerId}
                            className={`hover:bg-slate-800/40 transition ${
                              p.rank === 1 ? 'bg-amber-500/10' : ''
                            }`}
                          >
                            <td className="p-3 text-center">
                              {p.rank === 1 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-black text-xs shadow-md">
                                  🥇
                                </span>
                              ) : p.rank === 2 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-300 text-slate-950 font-black text-xs">
                                  🥈
                                </span>
                              ) : p.rank === 3 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-700 text-white font-black text-xs">
                                  🥉
                                </span>
                              ) : (
                                <span className="text-slate-500 font-bold">#{p.rank}</span>
                              )}
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={
                                    p.playerImage ||
                                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80'
                                  }
                                  alt=""
                                  className="w-7 h-7 rounded-xl object-cover border border-slate-700"
                                />
                                <span className="font-bold text-white">{p.playerName}</span>
                              </div>
                            </td>
                            <td className="p-3 text-slate-400">{p.teamShortName || p.teamName}</td>
                            <td className="p-3 text-slate-300 font-normal">{p.battingSummary}</td>
                            <td className="p-3 text-slate-300 font-normal">{p.bowlingSummary}</td>
                            <td className="p-3 text-slate-300 font-normal">{p.fieldingSummary}</td>
                            <td className="p-3 text-right font-mono text-emerald-400">
                              {p.battingPoints}
                            </td>
                            <td className="p-3 text-right font-mono text-blue-400">
                              {p.bowlingPoints}
                            </td>
                            <td className="p-3 text-right font-mono text-purple-400">
                              {p.fieldingPoints}
                            </td>
                            <td className="p-3 text-right font-mono font-black text-amber-400 text-sm">
                              {p.totalPoints}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-6 bg-slate-900 border-t border-slate-800 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-400 font-medium">
            Match #{report?.matchNumber || report?.matchId} • Venue: {report?.venue}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" /> Print / Save Report
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition active:scale-95 shadow-lg shadow-emerald-500/20"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function CrownIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
    >
      <path d="M2 19h20v2H2v-2zM2 5l5 3.5L12 2l5 6.5L22 5v12H2V5z" />
    </svg>
  );
}
