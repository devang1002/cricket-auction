import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { Team, Season } from '../../types';
import { teamApi } from '../../api/teamApi';
import { auctionApi } from '../../api/auctionApi';
import { formatCurrency } from '../../utils/formatters';
import { Plus, Users, Edit2, Trash2, Coins, Shield, DollarSign } from 'lucide-react';
import { Link } from 'react-router-dom';

export const TeamManagement: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  
  const [formData, setFormData] = useState({
    seasonId: 1,
    teamName: '',
    shortCode: '',
    logo: '',
    primaryColor: '#004ba0',
    secondaryColor: '#f59e0b',
    ownerName: '',
    managerName: '',
    homeCity: '',
    initialPurse: 1000000000,
    currentPurse: 1000000000,
    maxSquadSize: 25,
    minSquadSize: 18,
    maxForeignPlayers: 8,
    minDomesticPlayers: 10,
    status: true
  });

  const [adjustData, setAdjustData] = useState({
    amount: 10000000,
    transactionType: 6, // Adjustment
    description: 'Administrative purse adjustment'
  });

  const fetchData = async () => {
    try {
      const [teamsData, seasonsData] = await Promise.all([
        teamApi.getTeams(),
        auctionApi.getSeasons()
      ]);
      setTeams(Array.isArray(teamsData) ? teamsData : []);
      setSeasons(Array.isArray(seasonsData) ? seasonsData : []);
    } catch (e) {
      console.error(e);
      setTeams([]);
      setSeasons([]);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenCreate = () => {
    setEditingTeam(null);
    setFormData({
      seasonId: seasons[0]?.id || 1,
      teamName: '',
      shortCode: '',
      logo: '',
      primaryColor: '#004ba0',
      secondaryColor: '#f59e0b',
      ownerName: '',
      managerName: '',
      homeCity: '',
      initialPurse: 1000000000,
      currentPurse: 1000000000,
      maxSquadSize: 25,
      minSquadSize: 18,
      maxForeignPlayers: 8,
      minDomesticPlayers: 10,
      status: true
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (team: Team) => {
    setEditingTeam(team);
    setFormData({
      seasonId: team.seasonId,
      teamName: team.teamName,
      shortCode: team.shortCode,
      logo: team.logo || '',
      primaryColor: team.primaryColor || '#004ba0',
      secondaryColor: team.secondaryColor || '#f59e0b',
      ownerName: team.ownerName || '',
      managerName: team.managerName || '',
      homeCity: team.homeCity || '',
      initialPurse: team.initialPurse,
      currentPurse: team.currentPurse,
      maxSquadSize: team.maxSquadSize,
      minSquadSize: team.minSquadSize,
      maxForeignPlayers: team.maxForeignPlayers,
      minDomesticPlayers: team.minDomesticPlayers,
      status: team.status
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTeam) {
        await teamApi.updateTeam(editingTeam.id, formData);
      } else {
        await teamApi.createTeam(formData);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handlePurseAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam) return;
    try {
      await teamApi.adjustPurse(selectedTeam.id, adjustData);
      setIsAdjustModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Franchise & Team Management"
        subtitle="Manage cricket franchises, purse allocations, squad quotas and team managers"
        badge="ADMIN"
      >
        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center space-x-2 transition shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Franchise</span>
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {(Array.isArray(teams) ? teams : []).map((team) => (
          <div
            key={team.id}
            className="glass-panel rounded-2xl p-5 border border-slate-800 bg-slate-900/60 flex flex-col justify-between hover:border-amber-500/40 transition group"
          >
            <div>
              {/* Card Header with Franchise Color Badge */}
              <div className="flex items-center justify-between mb-3">
                <span
                  className="px-2.5 py-1 rounded-lg text-xs font-black text-black font-mono shadow-md"
                  style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                >
                  {team.shortCode || team.teamName.slice(0, 3)}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {team.homeCity || 'India'}
                </span>
              </div>

              <h3 className="text-lg font-black text-white font-display leading-tight">{team.teamName}</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Owner: <strong className="text-slate-200">{team.ownerName || 'Franchise Board'}</strong>
              </p>

              {/* Purse & Squad Stats */}
              <div className="mt-4 p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono">Remaining Purse:</span>
                  <span className="font-bold text-emerald-400 font-mono text-sm">
                    {formatCurrency(team.currentPurse)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono">Initial Purse:</span>
                  <span className="text-slate-300 font-mono">{formatCurrency(team.initialPurse)}</span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Squad: {team.playersBoughtCount}/{team.maxSquadSize}</span>
                  <span className="text-amber-400">✈️ {team.foreignPlayersCount}/{team.maxForeignPlayers}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-1">
              <button
                onClick={() => {
                  setSelectedTeam(team);
                  setIsAdjustModalOpen(true);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center space-x-1 border border-emerald-500/30 transition"
                title="Adjust Purse"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Purse</span>
              </button>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => handleOpenEdit(team)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition"
                  title="Edit Team"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <Link
                  to={`/team/squad?teamId=${team.id}`}
                  className="p-1.5 rounded-lg bg-slate-800 text-cyan-400 hover:bg-cyan-500/20 transition"
                  title={`View Squad for ${team.teamName}`}
                >
                  <Users className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Team Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTeam ? 'Edit Franchise' : 'Create New Franchise'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Franchise Name</label>
              <input
                type="text"
                required
                value={formData.teamName}
                onChange={(e) => setFormData({ ...formData, teamName: e.target.value })}
                placeholder="e.g. Mumbai Titans"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Short Code</label>
              <input
                type="text"
                required
                value={formData.shortCode}
                onChange={(e) => setFormData({ ...formData, shortCode: e.target.value })}
                placeholder="MT"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Owner Name</label>
              <input
                type="text"
                value={formData.ownerName}
                onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                placeholder="Franchise Owner"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Home City</label>
              <input
                type="text"
                value={formData.homeCity}
                onChange={(e) => setFormData({ ...formData, homeCity: e.target.value })}
                placeholder="Mumbai"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Initial Purse (₹)</label>
              <input
                type="number"
                required
                value={formData.initialPurse}
                onChange={(e) => setFormData({ ...formData, initialPurse: parseFloat(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Primary Color (Hex)</label>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={formData.primaryColor}
                  onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                  className="w-10 h-10 rounded-lg bg-transparent cursor-pointer border border-slate-700"
                />
                <input
                  type="text"
                  value={formData.primaryColor}
                  onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Max Squad Size</label>
              <input
                type="number"
                value={formData.maxSquadSize}
                onChange={(e) => setFormData({ ...formData, maxSquadSize: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Max Foreign Players</label>
              <input
                type="number"
                value={formData.maxForeignPlayers}
                onChange={(e) => setFormData({ ...formData, maxForeignPlayers: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none font-mono"
              />
            </div>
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
              {editingTeam ? 'Save Franchise' : 'Create Franchise'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Purse Adjustment Modal */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title={`Adjust Purse: ${selectedTeam?.teamName}`}
        subtitle="Manually credit or debit team purse with automatic transaction audit log"
      >
        <form onSubmit={handlePurseAdjust} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Adjustment Amount (₹)</label>
            <p className="text-[10px] text-slate-400 mb-1">Use positive value to credit, negative to debit</p>
            <input
              type="number"
              required
              value={adjustData.amount}
              onChange={(e) => setAdjustData({ ...adjustData, amount: parseFloat(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Reason / Description</label>
            <input
              type="text"
              required
              value={adjustData.description}
              onChange={(e) => setAdjustData({ ...adjustData, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            />
          </div>

          <div className="pt-3 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsAdjustModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold uppercase tracking-wider shadow-lg shadow-emerald-500/20"
            >
              Apply Transaction
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
