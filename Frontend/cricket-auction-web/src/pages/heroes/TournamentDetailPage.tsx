import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Trophy, Calendar, Shield, Users, ArrowLeft, ArrowRight, Zap, Plus, Radio, Award } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Tournament, PointsTableItem, Match, Team } from '@/types/cricketHeroes';
import { StartMatchModal } from '@/components/heroes/StartMatchModal';
import { TournamentReportModal } from '@/components/heroes/TournamentReportModal';

export const TournamentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [pointsTable, setPointsTable] = useState<PointsTableItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  const initialTab = searchParams.get('tab') === 'matches' ? 'matches' : searchParams.get('tab') === 'teams' ? 'teams' : 'standings';
  const [activeTab, setActiveTab] = useState<'standings' | 'matches' | 'teams'>(initialTab);

  const [showStartMatch, setShowStartMatch] = useState(false);
  const [showTournamentReport, setShowTournamentReport] = useState(false);

  const fetchTournamentData = () => {
    if (id) {
      setLoading(true);
      Promise.all([
        cricketApi.getTournamentById(Number(id)),
        cricketApi.getPointsTable(Number(id)),
      ])
        .then(([tRes, pRes]) => {
          if (tRes.data.success) setTournament(tRes.data.data);
          if (pRes.data.success) setPointsTable(pRes.data.data);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  };

  useEffect(() => {
    fetchTournamentData();
  }, [id]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'matches' || tabParam === 'teams' || tabParam === 'standings') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-3" />
        <p className="text-xs text-slate-400">Loading tournament standings & fixtures...</p>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="max-w-md mx-auto py-24 text-center space-y-4">
        <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
        <h2 className="text-xl font-bold text-white">Tournament Not Found</h2>
        <Link to="/heroes/tournaments" className="inline-block px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs">
          Back to Tournaments
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-20 animate-fadeIn">
      {/* Tournament Header */}
      <section className="bg-gradient-to-b from-[#0e172e] via-[#090e1a] to-[#070b14] border-b border-slate-800 pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to="/heroes/tournaments" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white mb-6 transition">
            <ArrowLeft className="w-4 h-4" /> Back to Tournaments
          </Link>

          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-slate-900 border-2 border-emerald-500/40 p-3 flex items-center justify-center shrink-0 shadow-2xl">
                <img
                  src={tournament.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200'}
                  alt=""
                  className="w-full h-full object-cover rounded-2xl"
                />
              </div>

              <div className="text-center sm:text-left space-y-2 flex-1">
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                  {tournament.tournamentType} • {tournament.format}
                </span>
                <h1 className="text-2xl sm:text-4xl font-black text-white">{tournament.tournamentName}</h1>
                <p className="text-xs sm:text-sm text-slate-300 font-semibold">{tournament.description || 'Community cricket tournament'}</p>
                <div className="text-xs text-slate-400 flex items-center justify-center sm:justify-start gap-4 pt-1">
                  <span>Season: <strong className="text-white">{tournament.season || '2026'}</strong></span>
                  <span>Overs: <strong className="text-white">{tournament.oversPerInnings || 20}</strong></span>
                  <span>Teams: <strong className="text-white">{tournament.teams?.length ?? 0}</strong></span>
                </div>
              </div>
            </div>

            {/* Quick Actions in this Tournament */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setShowTournamentReport(true)}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/25 transition active:scale-95 cursor-pointer"
              >
                <Trophy className="w-4 h-4" /> Full Tournament Report
              </button>
              <button
                onClick={() => setShowStartMatch(true)}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 transition active:scale-95 cursor-pointer"
              >
                <Zap className="w-4 h-4" /> Start Match
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex gap-2 border-b border-slate-800 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('standings')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'standings' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            Points Table & Standings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matches')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'matches' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            Matches & Fixtures ({tournament.matches?.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('teams')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'teams' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            Participating Teams ({tournament.teams?.length ?? 0})
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* STANDINGS / POINTS TABLE */}
        {activeTab === 'standings' && (
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" /> Official CricHeroes Points Table
              </h3>
              <span className="text-[11px] text-slate-400">Wins: 2 pts • Tie/NR: 1 pt</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3">Pos</th>
                    <th className="p-3">Team</th>
                    <th className="p-3">P</th>
                    <th className="p-3">W</th>
                    <th className="p-3">L</th>
                    <th className="p-3">T</th>
                    <th className="p-3">NR</th>
                    <th className="p-3 font-bold text-emerald-400">PTS</th>
                    <th className="p-3">NRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                  {pointsTable.length > 0 ? (
                    pointsTable.map((pt) => (
                      <tr key={pt.teamId} className="hover:bg-slate-800/40 transition">
                        <td className="p-3 font-bold text-slate-400">#{pt.position}</td>
                        <td className="p-3">
                          <Link to={`/heroes/teams/${pt.teamId}`} className="flex items-center gap-2 hover:text-emerald-400 transition">
                            {pt.teamLogo && <img src={pt.teamLogo} alt="" className="w-6 h-6 rounded-md object-cover" />}
                            <span className="font-bold text-white">{pt.teamName}</span>
                            <span className="text-[10px] text-slate-400">({pt.shortName})</span>
                          </Link>
                        </td>
                        <td className="p-3">{pt.played}</td>
                        <td className="p-3 font-bold text-emerald-400">{pt.won}</td>
                        <td className="p-3 text-red-400">{pt.lost}</td>
                        <td className="p-3 text-slate-400">{pt.tied}</td>
                        <td className="p-3 text-slate-400">{pt.noResult}</td>
                        <td className="p-3 font-black text-emerald-400 text-sm">{pt.points}</td>
                        <td className="p-3 font-bold text-amber-400">{pt.netRunRate > 0 ? `+${pt.netRunRate}` : pt.netRunRate}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="text-center py-8 text-slate-500">
                        No matches completed in this tournament yet. Start a match to populate standings!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MATCHES */}
        {activeTab === 'matches' && (
          <div className="space-y-4">
            {tournament.matches && tournament.matches.length > 0 ? (
              tournament.matches.map((m) => (
                <div
                  key={m.id}
                  className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase text-emerald-400">{m.matchNumber || m.matchType}</span>
                      <span className="text-slate-600">•</span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        m.status === 'Live' ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-slate-800 text-slate-300'
                      }`}>
                        {m.status}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-white">{m.team1Name} vs {m.team2Name}</h4>
                    <p className="text-xs text-slate-400">Venue: {m.venue} • Format: {m.matchType}</p>
                    {m.resultSummary && <p className="text-xs text-amber-400 font-bold">{m.resultSummary}</p>}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/heroes/admin/scorer?matchId=${m.id}`}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
                    >
                      Score Live
                    </Link>
                    <Link
                      to={`/heroes/matches/${m.id}`}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
                    >
                      Scorecard →
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
                <Trophy className="w-10 h-10 text-slate-600 mx-auto" />
                <h4 className="text-sm font-bold text-white">No fixtures scheduled yet</h4>
                <p className="text-xs text-slate-400">Click below to start a match for this tournament!</p>
                <button
                  onClick={() => setShowStartMatch(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Start Match Now
                </button>
              </div>
            )}
          </div>
        )}

        {/* TEAMS */}
        {activeTab === 'teams' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tournament.teams && tournament.teams.map((t) => (
              <Link
                key={t.id}
                to={`/heroes/teams/${t.id}`}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-emerald-500/40 flex items-center gap-4 transition group"
              >
                <img
                  src={t.teamLogo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'}
                  alt=""
                  className="w-12 h-12 rounded-xl object-cover"
                />
                <div>
                  <h4 className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">{t.teamName}</h4>
                  <span className="text-xs text-emerald-400 font-semibold">{t.shortName} • {t.teamType}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Start Match Modal */}
      <StartMatchModal
        isOpen={showStartMatch}
        onClose={() => setShowStartMatch(false)}
        preselectedTournamentId={id ? Number(id) : undefined}
        onMatchStarted={(newMatchId) => {
          setShowStartMatch(false);
          fetchTournamentData();
          navigate(`/heroes/admin/scorer?matchId=${newMatchId}`);
        }}
      />

      {/* Tournament Full Championship Report Modal */}
      <TournamentReportModal
        isOpen={showTournamentReport}
        onClose={() => setShowTournamentReport(false)}
        tournamentId={id ? Number(id) : null}
        tournamentName={tournament.tournamentName}
      />
    </div>
  );
};

export default TournamentDetailPage;

