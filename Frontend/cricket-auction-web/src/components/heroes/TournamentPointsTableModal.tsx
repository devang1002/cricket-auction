import React, { useState, useEffect } from 'react';
import {
  Trophy,
  X,
  TrendingUp,
  Award,
  Calendar,
  Layers,
  ArrowRight,
  Plus,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { PointsTableItem, Tournament } from '@/types/cricketHeroes';
import { Link } from 'react-router-dom';

interface TournamentPointsTableModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournamentId: number | null;
  tournamentName?: string;
  onOpenReport?: (tournamentId: number) => void;
  onOpenAddMatch?: (tournamentId: number) => void;
  onOpenMatches?: (tournamentId: number) => void;
}

export const TournamentPointsTableModal: React.FC<TournamentPointsTableModalProps> = ({
  isOpen,
  onClose,
  tournamentId,
  tournamentName,
  onOpenReport,
  onOpenAddMatch,
  onOpenMatches
}) => {
  const [pointsTable, setPointsTable] = useState<PointsTableItem[]>([]);
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && tournamentId) {
      setLoading(true);
      Promise.all([
        cricketApi.getPointsTable(tournamentId),
        cricketApi.getTournamentById(tournamentId)
      ])
        .then(([pRes, tRes]) => {
          if (pRes.data?.success && pRes.data?.data) {
            setPointsTable(pRes.data.data);
          } else {
            setPointsTable([]);
          }
          if (tRes.data?.success && tRes.data?.data) {
            setTournament(tRes.data.data);
          }
        })
        .catch((err) => {
          console.error('Error fetching tournament points table:', err);
          setPointsTable([]);
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, tournamentId]);

  if (!isOpen || !tournamentId) return null;

  const displayName = tournament?.tournamentName || tournamentName || `Tournament #${tournamentId}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
      <div className="w-full max-w-4xl max-h-[92vh] glass-panel bg-slate-900/95 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800/80 bg-slate-950/70 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/20 to-teal-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-400 text-[10px] font-bold uppercase tracking-wider">
                  Official Standings
                </span>
                {tournament?.format && (
                  <span className="text-[10px] text-slate-400 font-mono">
                    {tournament.format} • {tournament.season || '2026'}
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white font-display mt-0.5">
                {displayName} Points Table
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (tournamentId) {
                  setLoading(true);
                  cricketApi.getPointsTable(tournamentId)
                    .then(res => res.data?.success && setPointsTable(res.data.data))
                    .finally(() => setLoading(false));
                }
              }}
              title="Refresh Standings"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-teal-400' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 transition"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Top Quick Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800/80">
            <div className="flex items-center gap-4 text-slate-400">
              <span>Points Rule: <strong className="text-emerald-400 font-semibold">Win = 2 pts</strong>, <strong className="text-amber-400 font-semibold">Tie/NR = 1 pt</strong>, <strong className="text-slate-400 font-semibold">Loss = 0 pts</strong></span>
            </div>
            <div className="flex items-center gap-2">
              {onOpenReport && (
                <button
                  type="button"
                  onClick={() => onOpenReport(tournamentId)}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-md transition flex items-center gap-1.5"
                >
                  <Trophy className="w-3.5 h-3.5" /> Full Tournament Report
                </button>
              )}
              {onOpenAddMatch && (
                <button
                  type="button"
                  onClick={() => onOpenAddMatch(tournamentId)}
                  className="px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs shadow-md transition flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Match
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-8 h-8 border-3 border-teal-500/20 border-t-teal-500 rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Loading standings...</p>
            </div>
          ) : pointsTable.length === 0 ? (
            <div className="py-12 text-center rounded-2xl bg-slate-950/40 border border-dashed border-slate-800 space-y-3">
              <Trophy className="w-10 h-10 text-slate-600 mx-auto" />
              <h4 className="text-sm font-bold text-white">No Standings Available Yet</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No completed matches recorded for this tournament. Start and complete matches to compute points, wins, and net run rates automatically!
              </p>
              {onOpenAddMatch && (
                <button
                  type="button"
                  onClick={() => onOpenAddMatch(tournamentId)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs"
                >
                  <Plus className="w-4 h-4" /> Start First Match
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80 shadow-inner">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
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
                  {pointsTable.map((pt, idx) => {
                    const isTop1 = idx === 0;
                    const isTop2 = idx === 1;
                    return (
                      <tr
                        key={pt.teamId}
                        className={`hover:bg-slate-800/40 transition ${
                          isTop1 ? 'bg-amber-500/5' : isTop2 ? 'bg-teal-500/5' : ''
                        }`}
                      >
                        <td className="p-3 text-center font-bold">
                          {isTop1 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 text-xs border border-amber-500/30">
                              🥇
                            </span>
                          ) : isTop2 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-400/20 text-slate-300 text-xs border border-slate-400/30">
                              🥈
                            </span>
                          ) : (
                            <span className="text-slate-400">#{pt.position || idx + 1}</span>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            {pt.teamLogo ? (
                              <img
                                src={pt.teamLogo}
                                alt={pt.teamName}
                                className="w-7 h-7 rounded-lg object-cover bg-slate-900 border border-slate-800"
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-[10px] font-black text-teal-400">
                                {pt.shortName?.slice(0, 3) || 'TM'}
                              </div>
                            )}
                            <div>
                              <span className="font-bold text-white block">{pt.teamName}</span>
                              <span className="text-[10px] text-slate-400 uppercase font-mono">
                                {pt.shortName}
                              </span>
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
                          <span
                            className={
                              pt.netRunRate > 0
                                ? 'text-teal-400'
                                : pt.netRunRate < 0
                                ? 'text-rose-400'
                                : 'text-slate-400'
                            }
                          >
                            {pt.netRunRate > 0 ? `+${pt.netRunRate.toFixed(3)}` : pt.netRunRate.toFixed(3)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-3 text-xs">
          <Link
            to={`/heroes/tournaments/${tournamentId}`}
            className="text-teal-400 hover:text-teal-300 font-bold flex items-center gap-1.5 transition"
          >
            Open Dedicated Tournament Page <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <div className="flex items-center gap-3">
            {onOpenMatches && (
              <button
                type="button"
                onClick={() => onOpenMatches(tournamentId)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition"
              >
                View Matches
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
