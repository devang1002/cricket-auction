import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Calendar,
  Radio,
  Zap,
  CheckCircle2,
  ExternalLink,
  X,
  Plus,
  Clock,
  MapPin,
  Layers,
  Filter,
  BarChart3,
  Award
} from 'lucide-react';
import { Match, Tournament } from '@/types/cricketHeroes';

interface TournamentMatchesModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournament: Tournament | null;
  matches: Match[];
  activeMatchId?: number;
  onSelectMatch: (matchIndex: number) => void;
  onOpenStartMatch: () => void;
  onOpenPointsTable?: () => void;
  onOpenReport?: () => void;
}

export const TournamentMatchesModal: React.FC<TournamentMatchesModalProps> = ({
  isOpen,
  onClose,
  tournament,
  matches,
  activeMatchId,
  onSelectMatch,
  onOpenStartMatch,
  onOpenPointsTable,
  onOpenReport
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Live' | 'Completed' | 'Upcoming'>('ALL');

  if (!isOpen) return null;

  const liveMatches = matches.filter(m => m.status === 'Live');
  const completedMatches = matches.filter(m => m.status === 'Completed');
  const upcomingMatches = matches.filter(m => m.status === 'Upcoming');

  const filteredMatches = matches.filter(m => {
    if (statusFilter === 'ALL') return true;
    return m.status === statusFilter;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800/90 bg-slate-900/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  {tournament?.format || 'T20'} • {tournament?.season || 'Season 2026'}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {matches.length} {matches.length === 1 ? 'Match' : 'Matches'} Total
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white font-display tracking-tight mt-0.5">
                {tournament?.tournamentName || 'Tournament Fixtures & Matches'}
              </h2>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2 self-end sm:self-center">
            {onOpenPointsTable && (
              <button
                type="button"
                onClick={onOpenPointsTable}
                className="px-3 py-1.5 rounded-xl bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 text-xs font-bold font-mono flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                title="View Points Table"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Points Table</span>
              </button>
            )}

            {onOpenReport && (
              <button
                type="button"
                onClick={onOpenReport}
                className="px-3 py-1.5 rounded-xl bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 text-xs font-bold font-mono flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                title="View Full Series Report"
              >
                <BarChart3 className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden sm:inline">Series Report</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenStartMatch}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold font-mono flex items-center gap-1.5 transition cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Match</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Bar & Summary Counter */}
        <div className="px-5 sm:px-6 py-3 border-b border-slate-800/80 bg-slate-950/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                statusFilter === 'ALL'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All ({matches.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Live')}
              className={`px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 transition cursor-pointer ${
                statusFilter === 'Live'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-rose-400'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusFilter === 'Live' ? 'bg-white' : 'bg-rose-500 animate-pulse'}`} />
              Live ({liveMatches.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Completed')}
              className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                statusFilter === 'Completed'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-400 hover:text-amber-400'
              }`}
            >
              Completed ({completedMatches.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Upcoming')}
              className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                statusFilter === 'Upcoming'
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Upcoming ({upcomingMatches.length})
            </button>
          </div>

          <p className="text-xs font-mono text-slate-400 hidden md:block">
            Click <strong className="text-white">Feature on Dashboard</strong> to view live broadcast scorecard
          </p>
        </div>

        {/* Matches List Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5 no-scrollbar">
          {filteredMatches.length === 0 ? (
            <div className="py-16 text-center space-y-3 rounded-2xl border border-slate-800/80 bg-slate-900/30">
              <Calendar className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-white">No matches found in this view</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                {statusFilter === 'ALL'
                  ? 'This tournament has no matches scheduled yet. Click "+ Add Match" to schedule the first match!'
                  : `There are no ${statusFilter.toLowerCase()} matches for this tournament.`}
              </p>
              <button
                type="button"
                onClick={onOpenStartMatch}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" /> Start Match in This Tournament
              </button>
            </div>
          ) : (
            filteredMatches.map((m, originalIndex) => {
              const matchIdxInAll = matches.findIndex(match => match.id === m.id);
              const isCurrentlyFeatured = activeMatchId === m.id;

              return (
                <div
                  key={m.id}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                    isCurrentlyFeatured
                      ? 'bg-slate-900/90 border-blue-500/80 shadow-md ring-1 ring-blue-500/30'
                      : 'bg-slate-900/50 hover:bg-slate-900 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    
                    {/* Left: Match Info & Teams */}
                    <div className="flex-1 min-w-0 space-y-3">
                      
                      {/* Meta Pill Line */}
                      <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono">
                        <span className="font-bold text-blue-400 uppercase tracking-wider">
                          {m.matchNumber || m.matchType || `Match ${matchIdxInAll + 1}`}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          m.status === 'Live'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                            : m.status === 'Completed'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}>
                          {m.status === 'Live' ? '🔴 LIVE' : m.status}
                        </span>

                        {isCurrentlyFeatured && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-600/20 text-blue-300 border border-blue-500/40 text-[10px] font-bold">
                            ★ Active on Dashboard
                          </span>
                        )}

                        {m.venue && (
                          <>
                            <span className="text-slate-600 hidden sm:inline">•</span>
                            <span className="text-slate-400 hidden sm:inline flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-500" />
                              {m.venue}{m.city ? `, ${m.city}` : ''}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Scoreboard Face-off Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        
                        {/* Team 1 Box */}
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {m.team1Logo ? (
                              <img src={m.team1Logo} alt={m.team1Name} className="w-7 h-7 rounded-lg object-contain bg-slate-900 border border-slate-800" />
                            ) : (
                              <div className="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-400 border border-blue-600/30 flex items-center justify-center font-mono font-bold text-xs">
                                {m.team1ShortName || m.team1Name?.slice(0, 3)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <span className="font-bold text-white text-sm block truncate">{m.team1Name}</span>
                              <span className="text-[10px] font-mono text-slate-400 uppercase">{m.team1ShortName}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-black text-white text-base block">
                              {m.team1Score || (m.status === 'Upcoming' ? '-' : '0/0')}
                            </span>
                          </div>
                        </div>

                        {/* Team 2 Box */}
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {m.team2Logo ? (
                              <img src={m.team2Logo} alt={m.team2Name} className="w-7 h-7 rounded-lg object-contain bg-slate-900 border border-slate-800" />
                            ) : (
                              <div className="w-7 h-7 rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-600/30 flex items-center justify-center font-mono font-bold text-xs">
                                {m.team2ShortName || m.team2Name?.slice(0, 3)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <span className="font-bold text-white text-sm block truncate">{m.team2Name}</span>
                              <span className="text-[10px] font-mono text-slate-400 uppercase">{m.team2ShortName}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-black text-white text-base block">
                              {m.team2Score || (m.status === 'Upcoming' ? '-' : '0/0')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Result / Status Text */}
                      {m.resultSummary ? (
                        <div className="text-xs font-mono font-bold text-amber-400 flex items-center gap-1.5 pt-0.5">
                          <Trophy className="w-3.5 h-3.5 shrink-0" />
                          <span>{m.resultSummary}</span>
                        </div>
                      ) : m.status === 'Live' ? (
                        <div className="text-xs font-mono font-semibold text-blue-400 flex items-center gap-1.5 pt-0.5">
                          <Radio className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
                          <span>Match currently underway • Live ball-by-ball updates active</span>
                        </div>
                      ) : (
                        <div className="text-xs font-mono text-slate-400 flex items-center gap-1.5 pt-0.5">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          <span>Scheduled for {m.matchDate ? new Date(m.matchDate).toLocaleDateString() : 'Upcoming'}</span>
                        </div>
                      )}
                    </div>

                    {/* Right: Actions */}
                    <div className="flex md:flex-col items-center justify-end gap-2 border-t md:border-t-0 md:border-l border-slate-800/80 pt-3 md:pt-0 md:pl-5 shrink-0">
                      
                      {/* Feature on Dashboard button */}
                      <button
                        type="button"
                        onClick={() => {
                          onSelectMatch(matchIdxInAll);
                          onClose();
                        }}
                        className={`w-full sm:w-auto md:w-36 px-3 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
                          isCurrentlyFeatured
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isCurrentlyFeatured ? 'Viewing' : 'Feature Match'}</span>
                      </button>

                      {/* Live Scorer Button */}
                      <Link
                        to={`/heroes/admin/scorer?matchId=${m.id}`}
                        className="w-full sm:w-auto md:w-36 px-3 py-2 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 text-blue-300 hover:text-white text-xs font-mono font-bold transition flex items-center justify-center gap-1.5"
                      >
                        <Radio className="w-3.5 h-3.5 text-blue-400" />
                        <span>Score Live</span>
                      </Link>

                      {/* Full Scorecard Link */}
                      <Link
                        to={`/heroes/matches/${m.id}`}
                        className="w-full sm:w-auto md:w-36 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white text-xs font-mono font-medium transition flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Scorecard</span>
                      </Link>
                    </div>

                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-800/90 bg-slate-900/60 flex items-center justify-between text-xs font-mono text-slate-400">
          <span>Showing {filteredMatches.length} of {matches.length} matches</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};

