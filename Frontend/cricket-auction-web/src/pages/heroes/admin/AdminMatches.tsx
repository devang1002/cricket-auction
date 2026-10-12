import React, { useEffect, useState } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Match, Team, Tournament } from '@/types/cricketHeroes';
import {
  Calendar,
  Plus,
  Radio,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  MapPin,
  Clock,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AdminMatches() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);

  const [formData, setFormData] = useState({
    tournamentId: 1,
    matchType: 'ODI',
    team1Id: 1,
    team2Id: 2,
    venue: 'Wankhede Stadium',
    city: 'Mumbai',
    matchDate: '2026-10-05',
    startTime: '14:00',
    status: 'Scheduled', // Scheduled, Live, Completed, Abandoned
    tossWinnerId: 1,
    tossDecision: 'Bat',
    winnerTeamId: 0,
    resultSummary: '',
  });

  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [mRes, tRes, tournRes] = await Promise.all([
        cricketApi.getMatches({ pageSize: 50 }),
        cricketApi.getTeams({ pageSize: 50 }),
        cricketApi.getTournaments({ pageSize: 50 }),
      ]);

      if (mRes.data.success && mRes.data.data) setMatches(mRes.data.data.items || []);
      if (tRes.data.success && tRes.data.data) setTeams(tRes.data.data.items || []);
      if (tournRes.data.success && tournRes.data.data) setTournaments(tournRes.data.data.items || []);
    } catch (err) {
      console.error('Error fetching matches data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getTournamentTeams = (tourneyId: number) => {
    const tourney = tournaments.find((t) => t.id === tourneyId);
    if (tourney && tourney.teamIds && tourney.teamIds.length > 0) {
      return teams.filter((t) => tourney.teamIds!.includes(t.id));
    }
    return teams;
  };

  const handleOpenAdd = () => {
    setEditingMatch(null);
    const defaultTourneyId = tournaments[0]?.id || 1;
    const tourneyTeams = getTournamentTeams(defaultTourneyId);
    const tourney = tournaments.find(t => t.id === defaultTourneyId);

    setFormData({
      tournamentId: defaultTourneyId,
      matchType: tourney?.format || 'T20',
      team1Id: tourneyTeams[0]?.id || teams[0]?.id || 1,
      team2Id: tourneyTeams[1]?.id || tourneyTeams[0]?.id || teams[1]?.id || 2,
      venue: 'Local Cricket Ground',
      city: 'Mumbai',
      matchDate: new Date().toISOString().split('T')[0],
      startTime: '14:00',
      status: 'Scheduled',
      tossWinnerId: tourneyTeams[0]?.id || teams[0]?.id || 1,
      tossDecision: 'Bat',
      winnerTeamId: 0,
      resultSummary: '',
    });
    setIsModalOpen(true);
  };

  const handleTournamentChange = (tId: number) => {
    const tourney = tournaments.find((t) => t.id === tId);
    const tourneyTeams = getTournamentTeams(tId);

    setFormData((prev) => ({
      ...prev,
      tournamentId: tId,
      matchType: tourney?.format || prev.matchType,
      team1Id: tourneyTeams[0]?.id || prev.team1Id,
      team2Id: tourneyTeams[1]?.id || tourneyTeams[0]?.id || prev.team2Id,
      tossWinnerId: tourneyTeams[0]?.id || prev.tossWinnerId,
    }));
  };

  const handleOpenEdit = (m: Match) => {
    setEditingMatch(m);
    setFormData({
      tournamentId: m.tournamentId || 1,
      matchType: m.matchType,
      team1Id: m.team1Id,
      team2Id: m.team2Id,
      venue: m.venue,
      city: m.city || '',
      matchDate: m.matchDate ? m.matchDate.split('T')[0] : '',
      startTime: m.startTime || '',
      status: m.status,
      tossWinnerId: m.team1Id,
      tossDecision: m.tossDecision || 'Bat',
      winnerTeamId: m.winnerTeamId || 0,
      resultSummary: m.resultSummary || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      if (editingMatch) {
        const res = await cricketApi.updateMatch(editingMatch.id, formData);
        if (res.data.success) {
          setMessage({ type: 'success', text: 'Match updated!' });
          setIsModalOpen(false);
          fetchData();
        }
      } else {
        const res = await cricketApi.createMatch(formData);
        if (res.data.success) {
          setMessage({ type: 'success', text: 'New match scheduled!' });
          setIsModalOpen(false);
          fetchData();
        }
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to save match' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await cricketApi.deleteMatch(id);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Match deleted' });
        setDeleteConfirmId(null);
        fetchData();
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to delete match' });
    }
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-6 h-6 text-amber-500" /> Match Fixture Master
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Schedule encounters, update match outcomes, and trigger live ball scorer</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/live-scorer"
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center gap-2 border border-slate-200 dark:border-slate-700 shadow-xs"
          >
            <Radio className="w-4 h-4 animate-pulse" /> Live Scorer Console
          </Link>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Schedule Match
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
              : 'bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-400'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <AlertTriangle className="w-4 h-4 text-rose-500" />}
          {message.text}
        </div>
      )}

      {/* Matches Table */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xl transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-4 px-5">Matchup</th>
                <th className="py-4 px-4">Tournament / Format</th>
                <th className="py-4 px-4">Venue & City</th>
                <th className="py-4 px-4">Date & Time</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading fixtures...
                  </td>
                </tr>
              ) : matches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No matches found.
                  </td>
                </tr>
              ) : (
                matches.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-5">
                      <div className="font-bold text-slate-900 dark:text-white text-sm">
                        {m.team1ShortName || m.team1Name} vs {m.team2ShortName || m.team2Name}
                      </div>
                      {m.resultSummary && <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">{m.resultSummary}</div>}
                    </td>

                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">{m.tournamentName}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">{m.matchType} Format</div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="text-slate-800 dark:text-slate-200">{m.venue}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">{m.city}</div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="text-slate-800 dark:text-slate-200">{new Date(m.matchDate).toLocaleDateString()}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">{m.startTime || '14:00 UTC'}</div>
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          m.status === 'Live'
                            ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/40 animate-pulse'
                            : m.status === 'Completed'
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/40'
                            : 'bg-amber-500/20 text-amber-800 dark:text-amber-400 border border-amber-500/40'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>

                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/heroes/admin/scorer?matchId=${m.id}`}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1.5 transition shadow-xs"
                          title="Open Live Scorer Console"
                        >
                          <Radio className="w-3 h-3 animate-pulse" />
                          <span>Score Live</span>
                        </Link>
                        <Link
                          to={`/heroes/matches/${m.id}`}
                          target="_blank"
                          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                          title="Public Scorecard View"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(m)}
                          className="p-2 rounded-lg bg-slate-100 hover:bg-amber-500 hover:text-slate-950 dark:bg-slate-800 dark:hover:bg-amber-500 dark:hover:text-slate-950 text-slate-600 dark:text-slate-300 cursor-pointer"
                          title="Edit Match Info"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(m.id)}
                          className="p-2 rounded-lg bg-slate-100 hover:bg-rose-600 hover:text-white dark:bg-slate-800 dark:hover:bg-rose-600 dark:hover:text-white text-slate-600 dark:text-slate-300 cursor-pointer"
                          title="Delete Match"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl transition-colors">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete Match?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">All scorecards and stats recorded will be removed.</p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmId)}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white shadow-lg shadow-rose-600/20 cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl my-8 transition-colors">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-500" />
                {editingMatch ? 'Edit Match Encounter' : 'Schedule New Match'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Tournament *</label>
                  <select
                    value={formData.tournamentId}
                    onChange={(e) => handleTournamentChange(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-semibold"
                  >
                    {tournaments.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.tournamentName} ({tr.format})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Format</label>
                  <select
                    value={formData.matchType}
                    onChange={(e) => setFormData({ ...formData, matchType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-medium"
                  >
                    <option value="T20">T20</option>
                    <option value="ODI">ODI</option>
                    <option value="TEST">TEST</option>
                    <option value="10 Overs">10 Overs</option>
                    <option value="6 Overs">6 Overs</option>
                  </select>
                </div>
              </div>

              {/* Tournament Teams Status */}
              {(() => {
                const tourneyTeams = getTournamentTeams(formData.tournamentId);
                const tourneyObj = tournaments.find((t) => t.id === formData.tournamentId);
                return (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 flex items-center justify-between">
                    <span>
                      Registered Teams in <strong>{tourneyObj?.tournamentName || 'Tournament'}</strong>: <strong>{tourneyTeams.length}</strong>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold">
                      Tournament Filter Active
                    </span>
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Team 1 *</label>
                  <select
                    value={formData.team1Id}
                    onChange={(e) => setFormData({ ...formData, team1Id: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-semibold"
                  >
                    {getTournamentTeams(formData.tournamentId).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName} ({t.shortName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Team 2 *</label>
                  <select
                    value={formData.team2Id}
                    onChange={(e) => setFormData({ ...formData, team2Id: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-semibold"
                  >
                    {getTournamentTeams(formData.tournamentId).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName} ({t.shortName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Venue</label>
                  <input
                    type="text"
                    required
                    value={formData.venue}
                    onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    placeholder="Eden Gardens"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Kolkata"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Date</label>
                  <input
                    type="date"
                    required
                    value={formData.matchDate}
                    onChange={(e) => setFormData({ ...formData, matchDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Start Time</label>
                  <input
                    type="text"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    placeholder="14:00"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-medium"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Live">Live</option>
                    <option value="Completed">Completed</option>
                    <option value="Abandoned">Abandoned</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Result Summary (Optional)</label>
                <input
                  type="text"
                  value={formData.resultSummary}
                  onChange={(e) => setFormData({ ...formData, resultSummary: e.target.value })}
                  placeholder="e.g. India won by 6 wickets (with 14 balls remaining)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingMatch ? 'Update Match' : 'Schedule Match'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
