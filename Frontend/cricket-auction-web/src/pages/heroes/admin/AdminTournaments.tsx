import React, { useEffect, useState } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Tournament } from '@/types/cricketHeroes';
import { Trophy, Plus, Search, Edit2, Trash2, X, CheckCircle2, AlertTriangle, ExternalLink, Calendar, Zap, BarChart3, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { TournamentPointsTableModal } from '@/components/heroes/TournamentPointsTableModal';
import { TournamentReportModal } from '@/components/heroes/TournamentReportModal';
import { StartMatchModal } from '@/components/heroes/StartMatchModal';

export default function AdminTournaments() {
  const navigate = useNavigate();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTournament, setEditingTournament] = useState<Tournament | null>(null);

  // Tournament Popups
  const [selectedPointsTableTournament, setSelectedPointsTableTournament] = useState<Tournament | null>(null);
  const [selectedReportTournament, setSelectedReportTournament] = useState<Tournament | null>(null);
  const [addMatchTournamentId, setAddMatchTournamentId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    shortName: '',
    type: 'International', // International, League, Domestic
    format: 'ODI', // Test, ODI, T20
    season: '2026/27',
    hostCountry: 'India',
    startDate: '2026-10-01',
    endDate: '2026-11-15',
    logoImage: '',
    bannerImage: '',
    description: '',
    isActive: true,
  });

  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchTournaments = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getTournaments({ pageSize: 50 });
      if (res.data.success && res.data.data) {
        setTournaments(res.data.data.items || []);
      }
    } catch (err) {
      console.error('Error fetching tournaments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTournaments();
  }, []);

  const handleOpenAdd = () => {
    setEditingTournament(null);
    setFormData({
      name: '',
      shortName: '',
      type: 'International',
      format: 'ODI',
      season: '2026/27',
      hostCountry: 'India',
      startDate: '2026-10-01',
      endDate: '2026-11-15',
      logoImage: '',
      bannerImage: '',
      description: '',
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (t: Tournament) => {
    setEditingTournament(t);
    setFormData({
      name: t.tournamentName,
      shortName: t.shortName,
      type: t.tournamentType,
      format: t.format,
      season: t.season || '',
      hostCountry: t.countryName || 'India',
      startDate: t.startDate ? t.startDate.split('T')[0] : '',
      endDate: t.endDate ? t.endDate.split('T')[0] : '',
      logoImage: t.logo || '',
      bannerImage: '',
      description: t.description || '',
      isActive: t.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      if (editingTournament) {
        const res = await cricketApi.updateTournament(editingTournament.id, formData);
        if (res.data.success) {
          setMessage({ type: 'success', text: 'Tournament updated successfully!' });
          setIsModalOpen(false);
          fetchTournaments();
        }
      } else {
        const res = await cricketApi.createTournament(formData);
        if (res.data.success) {
          setMessage({ type: 'success', text: 'New tournament created!' });
          setIsModalOpen(false);
          fetchTournaments();
        }
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to save tournament' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await cricketApi.deleteTournament(id);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Tournament deleted successfully' });
        setDeleteConfirmId(null);
        fetchTournaments();
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to delete tournament' });
    }
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-6">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl sm:text-3xl font-black text-white font-display flex items-center gap-2">
              <Trophy className="w-7 h-7 text-teal-400" /> Tournaments & Championship Series
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 sports-badge">
              CRICHEROES
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">Manage ICC trophies, franchise leagues, standings tables, and fixtures</p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all self-start sm:self-auto cursor-pointer active:scale-95"
        >
          <Plus className="w-4 h-4" /> Add Tournament
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-lg ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-400" />}
            <span>{message.text}</span>
          </div>
          <button type="button" onClick={() => setMessage(null)} className="text-slate-400 hover:text-white p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Grid of Tournaments */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          [...Array(6)].map((_, i) => (
            <div key={i} className="h-52 rounded-2xl glass-panel bg-slate-900/60 border border-slate-800 animate-pulse"></div>
          ))
        ) : tournaments.length === 0 ? (
          <div className="col-span-full text-center py-16 text-slate-400 text-sm glass-panel rounded-2xl border border-slate-800">
            No tournaments found. Click "Add Tournament" to create your first series.
          </div>
        ) : (
          tournaments.map((t) => (
            <div
              key={t.id}
              className="glass-panel rounded-2xl p-6 border border-slate-800 bg-slate-900/80 hover:border-teal-500/40 transition group shadow-xl space-y-4 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 shadow-md">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-white text-base leading-tight font-display">{t.tournamentName}</h3>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {t.format} • {t.tournamentType} • {t.season}
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-teal-500/10 text-teal-300 border border-teal-500/30 text-[10px] font-bold font-mono uppercase">
                  {t.countryName || 'Global'}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-300 bg-slate-950/80 p-3 rounded-xl border border-slate-800 font-mono">
                <span>{t.teamsCount || 8} Contending Teams</span>
                <span className="text-teal-400 font-bold">{t.matchesCount || 0} Total Matches</span>
              </div>

              {/* Tournament Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedPointsTableTournament(t)}
                  className="px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-teal-500/20 hover:text-teal-300 hover:border-teal-500/40 border border-slate-700/80 text-teal-400 font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  title="View In-Page Points Table"
                >
                  <BarChart3 className="w-3.5 h-3.5" /> Points Table
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedReportTournament(t)}
                  className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-yellow-500/10 hover:from-amber-500/30 hover:to-yellow-500/20 border border-amber-500/40 text-amber-300 font-black text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  title="View Full Series Championship Report"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-400" /> Full Report
                </button>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAddMatchTournamentId(t.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-[11px] transition flex items-center gap-1 cursor-pointer"
                    title="Schedule Match in Tournament"
                  >
                    <Plus className="w-3 h-3" /> Add Match
                  </button>

                  <Link
                    to={`/heroes/tournaments/${t.id}?tab=matches`}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-[11px] transition flex items-center gap-1"
                    title="View All Matches for this Tournament"
                  >
                    Matches ({t.matchesCount || 0})
                  </Link>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(t)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-teal-500 hover:text-slate-950 text-slate-300 transition-colors cursor-pointer"
                    title="Edit Tournament"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmId(t.id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 hover:text-white text-slate-300 transition-colors cursor-pointer"
                    title="Delete Tournament"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Delete Confirmation */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-sm glass-panel bg-slate-900/95 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto border border-rose-500/20">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-white font-display">Delete Tournament?</h3>
              <p className="text-xs text-slate-400">All linked standings and matches will be affected.</p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmId)}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white shadow-lg shadow-rose-600/20 transition cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tournament Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="w-full max-w-lg glass-panel bg-slate-900/95 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-black text-white font-display flex items-center gap-2">
                <Trophy className="w-5 h-5 text-teal-400" />
                {editingTournament ? 'Edit Tournament' : 'Create Tournament'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Tournament Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="ICC Men's Cricket World Cup"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Short Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="CWC26"
                    value={formData.shortName}
                    onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 font-medium uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Format</label>
                  <select
                    value={formData.format}
                    onChange={(e) => setFormData({ ...formData, format: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-teal-500 font-medium cursor-pointer"
                  >
                    <option value="ODI">ODI</option>
                    <option value="T20">T20</option>
                    <option value="TEST">TEST</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-teal-500 font-medium cursor-pointer"
                  >
                    <option value="International">International</option>
                    <option value="League">League / Franchise</option>
                    <option value="Domestic">Domestic</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Host Country</label>
                  <input
                    type="text"
                    value={formData.hostCountry}
                    onChange={(e) => setFormData({ ...formData, hostCountry: e.target.value })}
                    placeholder="India"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Start Date</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">End Date</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer active:scale-95"
                >
                  {saving ? 'Saving...' : editingTournament ? 'Update Tournament' : 'Create Tournament'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-Page Points Table Modal */}
      <TournamentPointsTableModal
        isOpen={!!selectedPointsTableTournament}
        onClose={() => setSelectedPointsTableTournament(null)}
        tournamentId={selectedPointsTableTournament?.id ?? null}
        tournamentName={selectedPointsTableTournament?.tournamentName}
        onOpenReport={(tId) => {
          const t = tournaments.find((x) => x.id === tId) || selectedPointsTableTournament;
          setSelectedPointsTableTournament(null);
          setSelectedReportTournament(t || null);
        }}
        onOpenAddMatch={(tId) => {
          setSelectedPointsTableTournament(null);
          setAddMatchTournamentId(tId);
        }}
        onOpenMatches={(tId) => {
          setSelectedPointsTableTournament(null);
          navigate(`/heroes/tournaments/${tId}?tab=matches`);
        }}
      />

      {/* Full Tournament Championship Report Modal */}
      <TournamentReportModal
        isOpen={!!selectedReportTournament}
        onClose={() => setSelectedReportTournament(null)}
        tournamentId={selectedReportTournament?.id ?? null}
        tournamentName={selectedReportTournament?.tournamentName}
      />

      {/* Schedule / Start Match in Tournament Modal */}
      <StartMatchModal
        isOpen={!!addMatchTournamentId}
        onClose={() => setAddMatchTournamentId(null)}
        preselectedTournamentId={addMatchTournamentId || undefined}
        onMatchStarted={(newMatchId) => {
          setAddMatchTournamentId(null);
          fetchTournaments();
          navigate(`/heroes/admin/scorer?matchId=${newMatchId}`);
        }}
      />
    </div>
  );
}
