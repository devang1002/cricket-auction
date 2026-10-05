import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { Team, Player } from '../../types';
import { teamApi } from '../../api/teamApi';
import { playerApi } from '../../api/playerApi';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { UserCheck, UserMinus, Plus, Shield, CheckCircle } from 'lucide-react';

export const RetentionReleaseManager: React.FC = () => {
  const [retentions, setRetentions] = useState<any[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    seasonId: 1,
    teamId: 1,
    playerId: 1,
    retentionPrice: 180000000
  });

  const fetchData = async () => {
    try {
      const [retData, teamsData, playersData] = await Promise.all([
        playerApi.getRetentions(1),
        teamApi.getTeams(),
        playerApi.getPlayers({ pageSize: 100 })
      ]);
      setRetentions(Array.isArray(retData) ? retData : []);
      const validTeams = Array.isArray(teamsData) ? teamsData : [];
      const validPlayers = playersData && Array.isArray(playersData.items) ? playersData.items : [];
      setTeams(validTeams);
      setPlayers(validPlayers);
      if (validTeams.length > 0) {
        setFormData((prev) => ({ ...prev, teamId: validTeams[0].id }));
      }
      if (validPlayers.length > 0) {
        setFormData((prev) => ({ ...prev, playerId: validPlayers[0].id }));
      }
    } catch (e) {
      console.error(e);
      setRetentions([]);
      setTeams([]);
      setPlayers([]);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRetain = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await playerApi.retainPlayer(formData);
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Pre-Auction Retention & Release Management"
        subtitle="Manage official franchise player retentions and squad release declarations"
        badge="ADMIN"
      >
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center space-x-2 transition shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Retain Player</span>
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {retentions.map((item) => (
          <div
            key={item.id}
            className="glass-panel p-5 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  RETAINED
                </span>
                <span className="text-xs font-bold text-slate-300 font-display">
                  {item.teamName}
                </span>
              </div>

              <div className="flex items-center space-x-3 my-2">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-950 border border-slate-700 shrink-0">
                  <img
                    src={item.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80'}
                    alt={item.playerName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80';
                    }}
                  />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white">{item.playerName}</h4>
                  <div className="text-[10px] text-slate-400">
                    {formatPlayerType(item.playerType)} • {item.country}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">Retention Deducted:</span>
                <span className="font-bold text-amber-400 text-sm">{formatCurrency(item.retentionPrice)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Retain Player Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Retain Star Player"
        subtitle="Deduct from team initial purse and reserve player before auction"
      >
        <form onSubmit={handleRetain} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Select Franchise</label>
            <select
              value={formData.teamId}
              onChange={(e) => setFormData({ ...formData, teamId: parseInt(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.teamName} (Purse: {formatCurrency(t.currentPurse)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Select Player</label>
            <select
              value={formData.playerId}
              onChange={(e) => setFormData({ ...formData, playerId: parseInt(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            >
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayName} ({p.country} - {formatPlayerType(p.playerType)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Retention Slot Fee (₹)</label>
            <input
              type="number"
              required
              value={formData.retentionPrice}
              onChange={(e) => setFormData({ ...formData, retentionPrice: parseFloat(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm"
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
              Confirm Retention
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
