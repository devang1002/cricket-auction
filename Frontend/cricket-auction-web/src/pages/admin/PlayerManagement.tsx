import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { Player, PlayerType, BattingStyle, BowlingStyle, PagedResponse } from '../../types';
import { playerApi } from '../../api/playerApi';
import { formatPlayerType, formatBattingStyle, formatBowlingStyle } from '../../utils/formatters';
import { Plus, Search, Filter, Edit2, Trash2, Globe, Activity } from 'lucide-react';

export const PlayerManagement: React.FC = () => {
  const [playersData, setPlayersData] = useState<PagedResponse<Player> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<number | undefined>(undefined);
  const [isOverseasFilter, setIsOverseasFilter] = useState<boolean | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    displayName: '',
    nationality: 'Indian',
    country: 'India',
    isOverseas: false,
    playerType: PlayerType.Batsman,
    battingStyle: BattingStyle.RightHand,
    bowlingStyle: BowlingStyle.None,
    isWicketKeeper: false,
    profileImage: '',
    biography: '',
    isActive: true,
    matches: 0,
    runs: 0,
    battingAverage: 0,
    strikeRate: 0,
    wickets: 0,
    bowlingEconomy: 0
  });

  const fetchPlayers = async () => {
    try {
      const data = await playerApi.getPlayers({
        pageNumber: page,
        pageSize: 12,
        search: search || undefined,
        playerType: selectedRole,
        isOverseas: isOverseasFilter
      });
      setPlayersData(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, [page, search, selectedRole, isOverseasFilter]);

  const handleOpenCreate = () => {
    setEditingPlayer(null);
    setFormData({
      firstName: '',
      lastName: '',
      displayName: '',
      nationality: 'Indian',
      country: 'India',
      isOverseas: false,
      playerType: PlayerType.Batsman,
      battingStyle: BattingStyle.RightHand,
      bowlingStyle: BowlingStyle.None,
      isWicketKeeper: false,
      profileImage: '',
      biography: '',
      isActive: true,
      matches: 50,
      runs: 1500,
      battingAverage: 35.0,
      strikeRate: 140.0,
      wickets: 0,
      bowlingEconomy: 0
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (player: Player) => {
    setEditingPlayer(player);
    setFormData({
      firstName: player.firstName,
      lastName: player.lastName,
      displayName: player.displayName,
      nationality: player.nationality,
      country: player.country,
      isOverseas: player.isOverseas,
      playerType: player.playerType,
      battingStyle: player.battingStyle,
      bowlingStyle: player.bowlingStyle,
      isWicketKeeper: player.isWicketKeeper,
      profileImage: player.profileImage || '',
      biography: player.biography || '',
      isActive: player.isActive,
      matches: player.careerStats?.matches || 0,
      runs: player.careerStats?.runs || 0,
      battingAverage: player.careerStats?.battingAverage || 0,
      strikeRate: player.careerStats?.strikeRate || 0,
      wickets: player.careerStats?.wickets || 0,
      bowlingEconomy: player.careerStats?.bowlingEconomy || 0
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        ...formData,
        careerStats: {
          matches: formData.matches,
          runs: formData.runs,
          battingAverage: formData.battingAverage,
          strikeRate: formData.strikeRate,
          wickets: formData.wickets,
          bowlingEconomy: formData.bowlingEconomy
        }
      };

      if (editingPlayer) {
        await playerApi.updatePlayer(editingPlayer.id, payload);
      } else {
        await playerApi.createPlayer(payload);
      }
      setIsModalOpen(false);
      fetchPlayers();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Player Master Pool"
        subtitle="Manage 100+ cricket players, profiles, batting/bowling styles and career statistics"
        badge="ADMIN"
      >
        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center space-x-2 transition shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Player</span>
        </button>
      </PageHeader>

      {/* Filter and Search Bar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2 flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by player name or country..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-2 flex-wrap gap-2 text-xs">
          <select
            value={selectedRole || ''}
            onChange={(e) => {
              setSelectedRole(e.target.value ? parseInt(e.target.value) : undefined);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-200"
          >
            <option value="">All Roles</option>
            <option value={PlayerType.Batsman}>Batsmen</option>
            <option value={PlayerType.Bowler}>Bowlers</option>
            <option value={PlayerType.AllRounder}>All-Rounders</option>
            <option value={PlayerType.WicketKeeper}>Wicket-Keepers</option>
          </select>

          <select
            value={isOverseasFilter === undefined ? '' : isOverseasFilter ? 'true' : 'false'}
            onChange={(e) => {
              setIsOverseasFilter(e.target.value === '' ? undefined : e.target.value === 'true');
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-200"
          >
            <option value="">All Regions</option>
            <option value="false">Domestic (India)</option>
            <option value="true">Overseas (Foreign)</option>
          </select>
        </div>
      </div>

      {/* Players Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {playersData?.items.map((player) => (
          <div
            key={player.id}
            className="glass-panel rounded-2xl p-4 border border-slate-800 bg-slate-900/60 flex flex-col justify-between hover:border-amber-500/30 transition group"
          >
            <div>
              <div className="flex items-start space-x-3">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-950 border border-slate-700 shrink-0 group-hover:border-amber-400 transition">
                  <img
                    src={player.profileImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80'}
                    alt={player.displayName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80';
                    }}
                  />
                </div>

                <div className="overflow-hidden">
                  <h4 className="text-sm font-black text-white font-display truncate">
                    {player.displayName}
                  </h4>
                  <div className="text-[11px] text-amber-400 font-semibold mt-0.5">
                    {formatPlayerType(player.playerType)}
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center space-x-1 mt-0.5">
                    <Globe className="w-3 h-3 text-cyan-400" />
                    <span>{player.country}</span>
                    {player.isOverseas && <span className="text-amber-400 font-bold">(O)</span>}
                  </div>
                </div>
              </div>

              {/* Stats Snippet */}
              {player.careerStats && (
                <div className="mt-3 pt-3 border-t border-slate-800/80 grid grid-cols-3 gap-1 text-center font-mono text-[10px]">
                  <div className="p-1.5 rounded-lg bg-slate-950">
                    <div className="text-slate-500">RUNS</div>
                    <div className="font-bold text-white mt-0.5">{player.careerStats.runs}</div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-950">
                    <div className="text-slate-500">SR</div>
                    <div className="font-bold text-cyan-400 mt-0.5">{player.careerStats.strikeRate.toFixed(1)}</div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-950">
                    <div className="text-slate-500">WKTS</div>
                    <div className="font-bold text-purple-400 mt-0.5">{player.careerStats.wickets}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-end space-x-2">
              <button
                onClick={() => handleOpenEdit(player)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition"
                title="Edit Player"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Bar */}
      {playersData && playersData.totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400 font-mono">
          <span>
            Showing Page {playersData.pageNumber} of {playersData.totalPages} ({playersData.totalRecords} players total)
          </span>
          <div className="flex items-center space-x-2">
            <button
              disabled={!playersData.hasPreviousPage}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={!playersData.hasNextPage}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Player Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingPlayer ? 'Edit Player Record' : 'Register New Player'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Display / Jersey Name</label>
              <input
                type="text"
                required
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                placeholder="e.g. Virat Kohli"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Country</label>
              <input
                type="text"
                required
                value={formData.country}
                onChange={(e) => setFormData({ 
                  ...formData, 
                  country: e.target.value,
                  nationality: e.target.value,
                  isOverseas: e.target.value.toLowerCase() !== 'india'
                })}
                placeholder="India / Australia / England"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Player Role Type</label>
              <select
                value={formData.playerType}
                onChange={(e) => setFormData({ ...formData, playerType: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              >
                <option value={PlayerType.Batsman}>Batsman</option>
                <option value={PlayerType.Bowler}>Bowler</option>
                <option value={PlayerType.AllRounder}>All-Rounder</option>
                <option value={PlayerType.WicketKeeper}>Wicket-Keeper</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Batting Style</label>
              <select
                value={formData.battingStyle}
                onChange={(e) => setFormData({ ...formData, battingStyle: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              >
                <option value={BattingStyle.RightHand}>Right-Hand Bat</option>
                <option value={BattingStyle.LeftHand}>Left-Hand Bat</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Bowling Style</label>
              <select
                value={formData.bowlingStyle}
                onChange={(e) => setFormData({ ...formData, bowlingStyle: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              >
                <option value={BowlingStyle.None}>None</option>
                <option value={BowlingStyle.RightArmFast}>Right-Arm Fast</option>
                <option value={BowlingStyle.LeftArmFast}>Left-Arm Fast</option>
                <option value={BowlingStyle.RightArmMedium}>Right-Arm Medium</option>
                <option value={BowlingStyle.LeftArmMedium}>Left-Arm Medium</option>
                <option value={BowlingStyle.RightArmSpin}>Right-Arm Spin</option>
                <option value={BowlingStyle.LeftArmSpin}>Left-Arm Spin</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Profile Photo URL</label>
              <input
                type="text"
                value={formData.profileImage}
                onChange={(e) => setFormData({ ...formData, profileImage: e.target.value })}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Stats Inputs */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider font-mono">
              Career Statistics Entry
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono">
              <div>
                <label className="block text-slate-400 text-[10px]">MATCHES</label>
                <input
                  type="number"
                  value={formData.matches}
                  onChange={(e) => setFormData({ ...formData, matches: parseInt(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[10px]">RUNS</label>
                <input
                  type="number"
                  value={formData.runs}
                  onChange={(e) => setFormData({ ...formData, runs: parseInt(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[10px]">STRIKE RATE</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.strikeRate}
                  onChange={(e) => setFormData({ ...formData, strikeRate: parseFloat(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[10px]">BAT AVG</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.battingAverage}
                  onChange={(e) => setFormData({ ...formData, battingAverage: parseFloat(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[10px]">WICKETS</label>
                <input
                  type="number"
                  value={formData.wickets}
                  onChange={(e) => setFormData({ ...formData, wickets: parseInt(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[10px]">ECONOMY</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.bowlingEconomy}
                  onChange={(e) => setFormData({ ...formData, bowlingEconomy: parseFloat(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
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
              {editingPlayer ? 'Save Player' : 'Register Player'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
