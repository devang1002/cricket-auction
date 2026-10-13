import React, { useEffect, useState } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { CricketRecord } from '@/types/cricketHeroes';
import { BookOpen, Plus, Trash2, X, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function AdminRecords() {
  const [records, setRecords] = useState<CricketRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    category: 'Batting', // Batting, Bowling, Team, Wicketkeeping
    title: '',
    format: 'ODI', // TEST, ODI, T20, ALL
    recordHolder: '',
    recordValue: '',
    description: '',
    achievedDate: '2023-11-15',
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getRecords();
      if (res.data.success && res.data.data) {
        setRecords(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await cricketApi.createRecord(formData);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'World record recorded!' });
        setIsModalOpen(false);
        fetchRecords();
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save record' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await cricketApi.deleteRecord(id);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Record deleted' });
        fetchRecords();
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to delete record' });
    }
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2 font-display">
            <BookOpen className="w-6 h-6 text-teal-400" /> World Cricket Records Registry
          </h1>
          <p className="text-xs text-slate-400 font-mono">Maintain historic statistical benchmarks, all-time records, and world honors</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-teal-500/20 cursor-pointer transition-all font-mono"
        >
          <Plus className="w-4 h-4" /> Add Record Entry
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-mono font-bold flex items-center gap-2 shadow-lg ${
            message.type === 'success'
              ? 'bg-teal-500/10 border border-teal-500/30 text-teal-400'
              : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      {/* Records Table */}
      <div className="glass-panel bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-mono uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-4 px-5">Record Title</th>
                <th className="py-4 px-4">Category / Format</th>
                <th className="py-4 px-4">Record Holder</th>
                <th className="py-4 px-4">Record Benchmark</th>
                <th className="py-4 px-4">Date Logged</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 font-mono">
                    Loading records archive...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 font-mono">
                    No records stored in archive.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-white text-sm">{r.title}</td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-950 text-teal-400 font-mono font-bold text-[11px] border border-teal-500/30">
                        {r.category} ({r.format})
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-white">{r.recordHolder}</td>

                    <td className="py-3.5 px-4 font-mono font-bold text-amber-400 text-sm">{r.recordValue}</td>

                    <td className="py-3.5 px-4 text-slate-400">
                      {r.achievedDate ? new Date(r.achievedDate).toLocaleDateString() : 'Historical'}
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="p-2 rounded-lg bg-slate-950 hover:bg-rose-500/20 hover:text-rose-400 border border-slate-800 text-slate-400 transition-colors cursor-pointer"
                        title="Delete Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl text-white">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-black text-white flex items-center gap-2 font-display">
                <BookOpen className="w-5 h-5 text-teal-400" />
                Register World Record
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-mono font-bold text-slate-300">Record Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Most Centuries in ODI Cricket"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold text-slate-300">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-teal-500 transition-colors"
                  >
                    <option value="Batting">Batting</option>
                    <option value="Bowling">Bowling</option>
                    <option value="Team">Team</option>
                    <option value="Fielding">Fielding</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold text-slate-300">Format</label>
                  <select
                    value={formData.format}
                    onChange={(e) => setFormData({ ...formData, format: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-teal-500 transition-colors"
                  >
                    <option value="ODI">ODI</option>
                    <option value="T20">T20</option>
                    <option value="TEST">TEST</option>
                    <option value="ALL">All Formats</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold text-slate-300">Record Holder *</label>
                  <input
                    type="text"
                    required
                    placeholder="Virat Kohli"
                    value={formData.recordHolder}
                    onChange={(e) => setFormData({ ...formData, recordHolder: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold text-slate-300">Benchmark Value *</label>
                  <input
                    type="text"
                    required
                    placeholder="50 Centuries"
                    value={formData.recordValue}
                    onChange={(e) => setFormData({ ...formData, recordValue: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-mono font-bold text-slate-300">Description</label>
                <textarea
                  rows={2}
                  placeholder="Context or opposition..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-teal-500 transition-colors"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-mono font-bold text-slate-300 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-teal-500/20 cursor-pointer transition-all disabled:opacity-50 font-mono"
                >
                  {saving ? 'Saving...' : 'Add Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
