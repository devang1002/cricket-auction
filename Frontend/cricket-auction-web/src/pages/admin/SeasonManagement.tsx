import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { DateInput } from '../../components/common/DateInput';
import { Season, SeasonStatus } from '../../types';
import { auctionApi } from '../../api/auctionApi';
import { formatDate } from '../../utils/formatters';
import { Plus, Calendar, Edit2, Trash2, CheckCircle, AlertCircle } from 'lucide-react';

export const SeasonManagement: React.FC = () => {
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSeason, setEditingSeason] = useState<Season | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: SeasonStatus.Upcoming
  });
  const [loading, setLoading] = useState(true);

  const fetchSeasons = async () => {
    try {
      setLoading(true);
      const data = await auctionApi.getSeasons();
      setSeasons(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setSeasons([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSeasons();
  }, []);

  const handleOpenCreate = () => {
    setEditingSeason(null);
    setFormData({
      name: '',
      code: '',
      description: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: SeasonStatus.Active
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (season: Season) => {
    setEditingSeason(season);
    setFormData({
      name: season.name,
      code: season.code,
      description: season.description || '',
      startDate: season.startDate.split('T')[0],
      endDate: season.endDate.split('T')[0],
      status: season.status
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSeason) {
        await auctionApi.updateSeason(editingSeason.id, formData);
      } else {
        await auctionApi.createSeason(formData);
      }
      setIsModalOpen(false);
      fetchSeasons();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this season?')) {
      await auctionApi.deleteSeason(id);
      fetchSeasons();
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Season Management"
        subtitle="Configure league editions, active calendar dates and season status"
        badge="ADMIN"
      >
        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center space-x-2 transition shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Season</span>
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {seasons.map((season) => (
          <div
            key={season.id}
            className="glass-panel rounded-2xl p-5 border border-slate-800 bg-slate-900/60 flex flex-col justify-between hover:border-amber-500/40 transition"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {season.code}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                  season.status === SeasonStatus.Active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                }`}>
                  {SeasonStatus[season.status]}
                </span>
              </div>

              <h3 className="text-lg font-bold text-white font-display mt-2">{season.name}</h3>
              {season.description && (
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{season.description}</p>
              )}

              <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400 space-y-1 font-mono">
                <div className="flex justify-between">
                  <span>Start:</span>
                  <span className="text-slate-200">{formatDate(season.startDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span>End:</span>
                  <span className="text-slate-200">{formatDate(season.endDate)}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-end space-x-2">
              <button
                onClick={() => handleOpenEdit(season)}
                className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition"
                title="Edit Season"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleDelete(season.id)}
                className="p-2 rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-500/20 transition"
                title="Delete Season"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Season Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSeason ? 'Edit League Season' : 'Create League Season'}
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Season Name</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. 2027 Premier Cricket League"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Short Code</label>
              <input
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="PCL-2027"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              >
                <option value={SeasonStatus.Upcoming}>Upcoming</option>
                <option value={SeasonStatus.Active}>Active</option>
                <option value={SeasonStatus.Completed}>Completed</option>
                <option value={SeasonStatus.Archived}>Archived</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <DateInput
              label="Start Date"
              required
              value={formData.startDate}
              onChange={(val) => setFormData({ ...formData, startDate: val })}
            />
            <DateInput
              label="End Date"
              required
              value={formData.endDate}
              min={formData.startDate}
              onChange={(val) => setFormData({ ...formData, endDate: val })}
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Description</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Season details and edition highlights..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="pt-3 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold uppercase tracking-wider shadow-lg shadow-amber-500/20"
            >
              {editingSeason ? 'Save Changes' : 'Create Season'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
