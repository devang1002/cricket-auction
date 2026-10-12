import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Shield, Trophy, MapPin, Users, Calendar, ArrowLeft } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Team, Player, Match } from '@/types/cricketHeroes';
import { PlayerCard } from '@/components/heroes/PlayerCard';

export const TeamDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'squad' | 'recent' | 'upcoming'>('squad');

  useEffect(() => {
    if (id) {
      setLoading(true);
      cricketApi.getTeamById(Number(id))
        .then((res) => {
          if (res.data.success) {
            setTeam(res.data.data);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-3" />
        <p className="text-xs text-slate-400">Loading team profile...</p>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="max-w-md mx-auto py-24 text-center space-y-4">
        <Shield className="w-12 h-12 text-slate-600 mx-auto" />
        <h2 className="text-xl font-bold text-white">Team Not Found</h2>
        <Link to="/teams" className="inline-block px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs">
          Back to Teams
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-20">
      {/* Team Header */}
      <section className="bg-gradient-to-b from-[#0e172e] via-[#090e1a] to-[#070b14] border-b border-slate-800 pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to="/teams" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Teams
          </Link>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="w-28 h-28 rounded-3xl bg-slate-900 border-2 border-emerald-500/40 p-3 flex items-center justify-center shrink-0 shadow-2xl">
              <img src={team.teamLogo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200'} alt="" className="w-full h-full object-cover rounded-2xl" />
            </div>

            <div className="text-center sm:text-left space-y-2 flex-1">
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                {team.teamType} Team
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-white">{team.teamName}</h1>
              <p className="text-sm text-slate-300 font-semibold">{team.countryName} • Founded: {team.foundedYear || 'N/A'}</p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-400 pt-2">
                {team.captain && <span>Captain: <strong className="text-white">{team.captain}</strong></span>}
                {team.coach && <span>Coach: <strong className="text-white">{team.coach}</strong></span>}
                {team.homeGround && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" /> {team.homeGround}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex gap-2 border-b border-slate-800 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('squad')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'squad' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            Squad ({team.squad?.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('recent')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'recent' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            Recent Results ({team.recentMatches?.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('upcoming')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'upcoming' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            Upcoming Fixtures ({team.upcomingMatches?.length ?? 0})
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {activeTab === 'squad' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {team.squad && team.squad.length > 0 ? (
              team.squad.map((p) => <PlayerCard key={p.id} player={p} />)
            ) : (
              <p className="col-span-full text-center py-12 text-slate-500 text-xs">No squad members assigned yet.</p>
            )}
          </div>
        )}

        {activeTab === 'recent' && (
          <div className="space-y-4">
            {team.recentMatches && team.recentMatches.length > 0 ? (
              team.recentMatches.map((m) => (
                <Link key={m.id} to={`/matches/${m.id}`} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between block hover:border-slate-700">
                  <div>
                    <span className="text-[10px] text-emerald-400 font-bold uppercase">{m.tournamentName || m.matchType}</span>
                    <h4 className="text-sm font-bold text-white mt-0.5">{m.team1Name} vs {m.team2Name}</h4>
                    <p className="text-xs text-amber-400 mt-1">{m.resultSummary}</p>
                  </div>
                  <span className="text-xs font-bold text-emerald-400">Scorecard →</span>
                </Link>
              ))
            ) : (
              <p className="text-center py-12 text-slate-500 text-xs">No recent completed matches.</p>
            )}
          </div>
        )}

        {activeTab === 'upcoming' && (
          <div className="space-y-4">
            {team.upcomingMatches && team.upcomingMatches.length > 0 ? (
              team.upcomingMatches.map((m) => (
                <div key={m.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-blue-400 font-bold uppercase">{m.tournamentName || m.matchType}</span>
                    <h4 className="text-sm font-bold text-white mt-0.5">{m.team1Name} vs {m.team2Name}</h4>
                    <p className="text-xs text-slate-400 mt-1">Venue: {m.venue} • Date: {new Date(m.matchDate).toLocaleDateString()}</p>
                  </div>
                  <span className="text-xs font-bold text-slate-400">Upcoming</span>
                </div>
              ))
            ) : (
              <p className="text-center py-12 text-slate-500 text-xs">No scheduled matches.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeamDetailPage;
