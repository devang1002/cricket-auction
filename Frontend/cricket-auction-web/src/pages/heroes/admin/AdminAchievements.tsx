import React, { useEffect, useState } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { PlayerAchievement, Player } from '@/types/cricketHeroes';
import { Award, Plus, Trash2, X, CheckCircle2, AlertTriangle, Star } from 'lucide-react';

export default function AdminAchievements() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [achievements, setAchievements] = useState<PlayerAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    category: 'Trophy', // Trophy, Milestone, Award, Record
    year: 2024,
    description: '',
    iconName: 'Award',
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchPlayers = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getPlayers({ pageSize: 50 });
      if (res.data.success && res.data.data) {
        const items = res.data.data.items || [];
        setPlayers(items);
        if (items.length > 0 && !selectedPlayerId) {
          setSelectedPlayerId(items[0].id);
        }
      }
    } catch (err) {
      console.error('Error fetching players:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAchievements = async (pId: number) => {
    try {
      const res = await cricketApi.getPlayerAchievements(pId);
      if (res.data.success && res.data.data) {
        setAchievements(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching achievements:', err);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, []);

  useEffect(() => {
    if (selectedPlayerId) {
      fetchAchievements(selectedPlayerId);
    }
  }, [selectedPlayerId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayerId) return;
    setSaving(true);
    setMessage(null);

    try {
      const res = await cricketApi.createAchievement({
        playerId: selectedPlayerId,
        ...formData,
      });
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Achievement pinned to player profile!' });
        setIsModalOpen(false);
        fetchAchievements(selectedPlayerId);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to add achievement' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!selectedPlayerId) return;
    try {
      const res = await cricketApi.deleteAchievement(id);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Achievement removed' });
        fetchAchievements(selectedPlayerId);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to delete achievement' });
    }
  };

  const selectedPlayer = players.find((p) => p.id === selectedPlayerId);

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-400" /> Player Hall of Fame & Achievements
          </h1>
          <p className="text-xs text-slate-400">Award milestone badges, tournament trophies, and honors to cricket legends</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-4 h-4" /> Grant Achievement
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      {/* Player Selector Bar */}
      <div className="flex items-center gap-3 bg-slate-900/90 p-4 rounded-3xl border border-slate-800">
        <span className="text-xs font-bold text-slate-400">Select Legend:</span>
        <select
          value={selectedPlayerId || ''}
          onChange={(e) => setSelectedPlayerId(Number(e.target.value))}
          className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-bold focus:border-amber-500 focus:outline-none"
        >
          {players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.displayName} ({p.nationality} • {p.playingRole})
            </option>
          ))}
        </select>
      </div>

      {/* Grid of Achievements */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {achievements.length === 0 ? (
          <div className="col-span-full text-center py-16 text-slate-500 text-sm bg-slate-900/40 rounded-3xl border border-slate-800">
            No achievements logged for {selectedPlayer?.displayName || 'selected player'}.
          </div>
        ) : (
          achievements.map((a) => (
            <div
              key={a.id}
              className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-3 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                    <Star className="w-6 h-6 fill-amber-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                      {a.category || 'Milestone'} • {a.achievementDate ? new Date(a.achievementDate).getFullYear() : 'Honor'}
                    </span>
                    <h3 className="font-bold text-white text-base leading-snug">{a.title}</h3>
                  </div>
                </div>
              </div>

              {a.description && <p className="text-xs text-slate-400 leading-relaxed">{a.description}</p>}

              <div className="pt-3 border-t border-slate-800 flex justify-end">
                <button
                  onClick={() => handleDelete(a.id)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-rose-600 hover:text-white text-slate-300 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                Add Player Honor
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Achievement Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ICC ODI Player of the Decade"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="Trophy">Trophy</option>
                    <option value="Award">Award</option>
                    <option value="Milestone">Milestone</option>
                    <option value="Record">World Record</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Year Achieved</label>
                  <input
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Description</label>
                <textarea
                  rows={3}
                  placeholder="Details of the feat..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20"
                >
                  {saving ? 'Saving...' : 'Pin Achievement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
