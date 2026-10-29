import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Radio, Calendar, Trophy, Shield, ArrowRight, Clock, Plus, Zap, Filter } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { useAuth } from '@/contexts/AuthContext';
import { Match, Tournament } from '@/types/cricketHeroes';
import { StartMatchModal } from '@/components/heroes/StartMatchModal';
import { TournamentReportModal } from '@/components/heroes/TournamentReportModal';
import { MatchCountdown } from '@/components/heroes/MatchCountdown';

export const MatchesPage: React.FC = () => {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const canCreateMatch = true; // All roles can create and score matches
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [matches, setMatches] = useState<Match[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedTournamentId, setSelectedTournamentId] = useState<number | 'ALL'>(() => {
    const tourneyFromUrl = searchParams.get('tournamentId');
    return tourneyFromUrl ? Number(tourneyFromUrl) : 'ALL';
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [showStartMatch, setShowStartMatch] = useState<boolean>(false);
  const [showTournamentReport, setShowTournamentReport] = useState<boolean>(false);
  const isFetchingRef = useRef<boolean>(false);

  // Fetch Tournaments for dropdown filter
  useEffect(() => {
    cricketApi.getTournaments({ pageSize: 50 })
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          setTournaments(res.data.data.items || []);
        }
      })
      .catch(console.error);
  }, []);

  const fetchMatches = async (isBackground = false) => {
    if (isBackground && document.hidden) return;
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (!isBackground) setLoading(true);
    try {
      const res = await cricketApi.getMatches({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        tournamentId: selectedTournamentId === 'ALL' ? undefined : selectedTournamentId,
        pageSize: 50,
      });
      if (res.data.success && res.data.data) {
        setMatches(res.data.data.items);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!isBackground) setLoading(false);
      isFetchingRef.current = false;
    }
  };

  useEffect(() => {
    fetchMatches(false);
    const interval = setInterval(() => {
      fetchMatches(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [statusFilter, selectedTournamentId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
            <Radio className="w-8 h-8 text-red-500 animate-pulse" />
            <span>Match <span className="blue-gradient-text">Center</span></span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Live ball-by-ball scorecards, grassroots match scoring, upcoming fixtures, and results.
          </p>
        </div>

        {/* Top Actions: Start Match + Status Filter */}
        <div className="flex flex-wrap items-center gap-3">
          {canCreateMatch && (
            <button
              onClick={() => setShowStartMatch(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-400 text-slate-950 font-black text-xs shadow-sm transition cursor-pointer"
            >
              <Zap className="w-4 h-4 fill-current" /> Start New Match
            </button>
          )}

          {/* Status Tab Filters */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xs">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'ALL' ? 'bg-blue-600 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Live')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'Live' ? 'bg-red-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Radio className="w-3 h-3 animate-pulse" /> Live
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Upcoming')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'Upcoming' ? 'bg-blue-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Upcoming
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Completed')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'Completed' ? 'bg-blue-600 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Completed
            </button>
          </div>
        </div>
      </div>

      {/* Tournament-Wise Filter & Quick Report Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 shadow-md">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Tournament Filter:</span>
          </div>
          <select
            value={selectedTournamentId}
            onChange={(e) => {
              const val = e.target.value === 'ALL' ? 'ALL' : Number(e.target.value);
              setSelectedTournamentId(val);
              if (val === 'ALL') {
                searchParams.delete('tournamentId');
              } else {
                searchParams.set('tournamentId', val.toString());
              }
              setSearchParams(searchParams);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            <option value="ALL">All Tournaments & Series</option>
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.tournamentName} ({t.format} • {t.season || '2026'})
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-400 font-mono">
            {matches.length} {matches.length === 1 ? 'match' : 'matches'} found
          </span>
        </div>

        {selectedTournamentId !== 'ALL' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTournamentReport(true)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" /> Full Tournament Report
            </button>
            <Link
              to={`/heroes/tournaments/${selectedTournamentId}`}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-300 hover:text-white font-bold text-xs transition flex items-center gap-1 border border-slate-700"
            >
              Points Table →
            </Link>
          </div>
        )}
      </div>

      {/* Matches Grid */}
      {loading ? (
        <div className="py-24 text-center">
          <div className="w-10 h-10 border-4 border-slate-800 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400">Loading matches from database...</p>
        </div>
      ) : matches.length === 0 ? (
        <div className="py-20 text-center rounded-3xl glass-panel bg-slate-900/80 border border-slate-800 space-y-4 shadow-sm">
          <Calendar className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No matches found</h3>
          <p className="text-xs text-slate-400">Start a match using our CricHeroes match setup wizard!</p>
          <button
            onClick={() => setShowStartMatch(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 text-slate-950 font-bold text-xs"
          >
            Start Match Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {matches.map((m) => {
            const isLive = m.status === 'Live';
            const isScheduled = m.status === 'Scheduled' || m.status === 'Upcoming';
            const isCompleted = m.status === 'Completed';

            const isTeam1Active = isLive
              ? (m.currentBattingTeamId === m.team1Id || (!m.currentBattingTeamId && Boolean(m.team1ScoreSummary && !m.team2ScoreSummary)))
              : isCompleted
                ? (m.winnerTeamId === m.team1Id)
                : false;

            const isTeam2Active = isLive
              ? (m.currentBattingTeamId === m.team2Id || (!m.currentBattingTeamId && Boolean(m.team2ScoreSummary && !m.team1ScoreSummary)))
              : isCompleted
                ? (m.winnerTeamId === m.team2Id)
                : false;

            return (
              <div
                key={m.id}
                className={`p-6 rounded-3xl glass-panel bg-slate-900/80 border transition-all block space-y-4 shadow-md ${
                  isLive
                    ? 'border-red-500/50  ring-1 ring-red-500/20'
                    : isScheduled
                    ? 'border-blue-600/30 hover:border-blue-600/50 hover:bg-slate-900 '
                    : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{m.tournamentName || 'Bilateral Series'}</span>
                    <span className="text-slate-500">•</span>
                    <span className="text-blue-400 font-semibold">{m.matchNumber || m.matchType}</span>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      isLive
                        ? 'bg-red-500/20 text-red-400 animate-pulse'
                        : isScheduled
                        ? 'bg-blue-600/15 text-blue-300 border border-blue-600/30'
                        : 'bg-slate-800 text-slate-300 border border-slate-700'
                    }`}
                  >
                    {isLive ? '● Live Now' : m.status}
                  </span>
                </div>

                {/* Teams & Scores / Countdown */}
                {isScheduled ? (
                  <div className="space-y-3 py-1">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <img src={m.team1Logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-8 h-8 rounded-xl object-cover border border-slate-700 shrink-0" />
                          <span className="font-black text-white text-base font-display">{m.team1Name}</span>
                          <span className="text-[11px] font-mono text-slate-400 font-bold uppercase">{m.team1ShortName}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <img src={m.team2Logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-8 h-8 rounded-xl object-cover border border-slate-700 shrink-0" />
                          <span className="font-black text-white text-base font-display">{m.team2Name}</span>
                          <span className="text-[11px] font-mono text-slate-400 font-bold uppercase">{m.team2ShortName}</span>
                        </div>
                      </div>

                      <MatchCountdown
                        matchDate={m.matchDate}
                        startTime={m.startTime}
                        status={m.status}
                        variant="pill"
                        onCountdownComplete={() => fetchMatches()}
                      />
                    </div>

                    {(m.tossWinnerName || m.tossWinnerId) && (
                      <div className="pt-2 border-t border-slate-800/60 text-[11px] font-semibold text-amber-300 flex items-center gap-1.5 font-sans">
                        <span className="font-bold">Toss:</span>
                        <span>{m.tossWinnerName || (m.tossWinnerId === m.team1Id ? m.team1Name : m.team2Name)} elected to {m.tossDecision?.toLowerCase() || 'bat'}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 py-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img src={m.team1Logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-9 h-9 rounded-xl object-cover border border-slate-700" />
                        <span className={`font-bold text-base ${isTeam1Active ? 'text-white' : 'text-slate-300'}`}>{m.team1Name}</span>
                        {isLive && isTeam1Active && (
                          <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" title="Batting Now" />
                        )}
                      </div>
                      <span className={`font-mono text-base ${isTeam1Active ? 'font-black text-blue-400' : 'font-bold text-slate-300'}`}>
                        {m.team1ScoreSummary || 'Yet to bat'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img src={m.team2Logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-9 h-9 rounded-xl object-cover border border-slate-700" />
                        <span className={`font-bold text-base ${isTeam2Active ? 'text-white' : 'text-slate-300'}`}>{m.team2Name}</span>
                        {isLive && isTeam2Active && (
                          <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" title="Batting Now" />
                        )}
                      </div>
                      <span className={`font-mono text-base ${isTeam2Active ? 'font-black text-blue-400' : 'font-bold text-slate-300'}`}>
                        {m.team2ScoreSummary || 'Yet to bat'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Footer Details & Action Buttons */}
                <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                  <div className="truncate text-slate-400 max-w-[55%]">
                    {m.resultSummary ? (
                      <span className="text-amber-400 font-bold">{m.resultSummary}</span>
                    ) : (
                      <span>Venue: {m.venue}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {((user && (m.createdByUserId == user.id || Number(m.createdByUserId) === Number(user.id))) || isAdmin || isSuperAdmin) && m.status !== 'Completed' && (
                      <Link
                        to={`/heroes/admin/scorer?matchId=${m.id}`}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-400 text-slate-950 font-black text-xs transition flex items-center gap-1 shadow-sm cursor-pointer"
                        title="Authorized Match Scorer"
                      >
                        <Radio className="w-3 h-3 animate-pulse" />
                        <span>Score Live</span>
                      </Link>
                    )}
                    <Link
                      to={`/heroes/matches/${m.id}`}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition border border-slate-700 cursor-pointer"
                    >
                      {isLive ? 'View Live Score →' : isScheduled ? 'Match Center →' : 'Scorecard →'}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Start Match Modal */}
      <StartMatchModal
        isOpen={showStartMatch}
        onClose={() => setShowStartMatch(false)}
        preselectedTournamentId={selectedTournamentId !== 'ALL' ? selectedTournamentId : undefined}
        onMatchStarted={(newMatchId) => {
          setShowStartMatch(false);
          fetchMatches();
          navigate(`/heroes/admin/scorer?matchId=${newMatchId}`);
        }}
      />

      {/* Tournament Report Modal */}
      <TournamentReportModal
        isOpen={showTournamentReport}
        onClose={() => setShowTournamentReport(false)}
        tournamentId={selectedTournamentId !== 'ALL' ? selectedTournamentId : null}
        tournamentName={
          selectedTournamentId !== 'ALL'
            ? tournaments.find((t) => t.id === selectedTournamentId)?.tournamentName
            : undefined
        }
      />
    </div>
  );
};

export default MatchesPage;

