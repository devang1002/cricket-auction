import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Radio, Calendar, Trophy, Shield, ArrowRight, Clock, Plus, Zap } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { useAuth } from '@/contexts/AuthContext';
import { Match } from '@/types/cricketHeroes';
import { StartMatchModal } from '@/components/heroes/StartMatchModal';

export const MatchesPage: React.FC = () => {
  const canCreateMatch = true; // All roles can create and score matches
  const navigate = useNavigate();
  const [matches, setMatches] = useState<Match[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState<boolean>(true);
  const [showStartMatch, setShowStartMatch] = useState<boolean>(false);

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const res = await cricketApi.getMatches({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        pageSize: 50,
      });
      if (res.data.success && res.data.data) {
        setMatches(res.data.data.items);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, [statusFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight flex items-center gap-3">
            <Radio className="w-8 h-8 text-red-500 animate-pulse" />
            <span>Match <span className="emerald-gradient-text">Center</span></span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Live ball-by-ball scorecards, grassroots match scoring, upcoming fixtures, and results.
          </p>
        </div>

        {/* Top Actions: Start Match + Status Filter */}
        <div className="flex flex-wrap items-center gap-3">
          {canCreateMatch && (
            <button
              onClick={() => setShowStartMatch(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              <Zap className="w-4 h-4 fill-current" /> Start New Match
            </button>
          )}

          {/* Status Tab Filters */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'ALL' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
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
                statusFilter === 'Completed' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Completed
            </button>
          </div>
        </div>
      </div>

      {/* Matches Grid */}
      {loading ? (
        <div className="py-24 text-center">
          <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400">Loading matches from database...</p>
        </div>
      ) : matches.length === 0 ? (
        <div className="py-20 text-center rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4">
          <Calendar className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No matches found</h3>
          <p className="text-xs text-slate-400">Start a match using our CricHeroes match setup wizard!</p>
          <button
            onClick={() => setShowStartMatch(true)}
            className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
          >
            Start Match Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {matches.map((m) => {
            const isLive = m.status === 'Live';
            return (
              <div
                key={m.id}
                className={`p-6 rounded-3xl bg-slate-900 border transition-all block space-y-4 ${
                  isLive
                    ? 'border-red-500/40 shadow-[0_0_30px_rgba(239,68,68,0.15)]'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{m.tournamentName || 'Bilateral Series'}</span>
                    <span className="text-slate-500">•</span>
                    <span className="text-emerald-400 font-semibold">{m.matchNumber || m.matchType}</span>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      isLive
                        ? 'bg-red-500/20 text-red-400 animate-pulse'
                        : m.status === 'Upcoming'
                        ? 'bg-blue-500/20 text-blue-400'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {isLive ? '● Live Now' : m.status}
                  </span>
                </div>

                {/* Teams & Scores */}
                <div className="space-y-3 py-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={m.team1Logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-9 h-9 rounded-xl object-cover" />
                      <span className="font-bold text-white text-base">{m.team1Name}</span>
                    </div>
                    <span className="font-black text-base text-emerald-400">{m.team1ScoreSummary || 'Yet to bat'}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={m.team2Logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-9 h-9 rounded-xl object-cover" />
                      <span className="font-bold text-white text-base">{m.team2Name}</span>
                    </div>
                    <span className="font-black text-base text-slate-300">{m.team2ScoreSummary || 'Yet to bat'}</span>
                  </div>
                </div>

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
                    <Link
                      to={`/heroes/admin/scorer?matchId=${m.id}`}
                      className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
                    >
                      Score Live
                    </Link>
                    <Link
                      to={`/heroes/matches/${m.id}`}
                      className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
                    >
                      Scorecard →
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
        onMatchStarted={(newMatchId) => {
          setShowStartMatch(false);
          navigate(`/heroes/admin/scorer?matchId=${newMatchId}`);
        }}
      />
    </div>
  );
};

export default MatchesPage;

