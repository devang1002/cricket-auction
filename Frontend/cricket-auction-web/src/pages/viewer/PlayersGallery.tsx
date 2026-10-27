import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Player, PlayerType, BattingStyle, BowlingStyle, PagedResponse } from '../../types';
import { playerApi } from '../../api/playerApi';
import { useAuth } from '../../contexts/AuthContext';
import { formatPlayerType, formatBattingStyle, formatBowlingStyle } from '../../utils/formatters';
import { Search, Globe, Activity, Eye, Plus, UserPlus, CheckCircle2, AlertCircle } from 'lucide-react';
import { Modal } from '../../components/common/Modal';

export const PlayersGallery: React.FC = () => {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const [playersData, setPlayersData] = useState<PagedResponse<Player> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<number | undefined>(undefined);
  const [isOverseasFilter, setIsOverseasFilter] = useState<boolean | undefined>(undefined);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);

  // Add Player Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const initialFormData = {
    firstName: '',
    lastName: '',
    displayName: '',
    nationality: 'India',
    country: 'India',
    isOverseas: false,
    playerType: PlayerType.Batsman,
    battingStyle: BattingStyle.RightHand,
    bowlingStyle: BowlingStyle.None,
    bowlingType: '',
    wicketKeeper: false,
    profileImage: '',
    biography: '',
    matches: 0,
    runs: 0,
    strikeRate: 120,
    wickets: 0,
    bowlingEconomy: 7.5
  };

  const [formData, setFormData] = useState(initialFormData);

  const fetchPlayers = async () => {
    try {
      const data = await playerApi.getPlayers({
        pageNumber: page,
        pageSize: 16,
        search: search.trim() || undefined,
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

  const handleCreatePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setFormError('First Name and Last Name are required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      
      const payload: Partial<Player> = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        displayName: formData.displayName.trim() || `${formData.firstName.trim()} ${formData.lastName.trim()}`,
        nationality: formData.country.trim() || 'India',
        country: formData.country.trim() || 'India',
        isOverseas: formData.isOverseas,
        playerType: formData.playerType,
        battingStyle: formData.battingStyle,
        bowlingStyle: formData.bowlingStyle,
        bowlingType: formData.bowlingType.trim() || undefined,
        isWicketKeeper: formData.wicketKeeper,
        profileImage: formData.profileImage.trim() || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80',
        biography: formData.biography.trim() || undefined,
        isActive: true,
        careerStats: {
          matches: Number(formData.matches) || 0,
          runs: Number(formData.runs) || 0,
          battingAverage: Number(formData.runs) > 0 ? Number(formData.runs) / (Math.max(1, Number(formData.matches))) : 0,
          strikeRate: Number(formData.strikeRate) || 0,
          hundreds: 0,
          fifties: 0,
          wickets: Number(formData.wickets) || 0,
          bowlingAverage: 0,
          bowlingEconomy: Number(formData.bowlingEconomy) || 0,
          catches: 0,
          stumpings: 0
        }
      };

      await playerApi.createPlayer(payload);
      setFormSuccess(`Player "${payload.displayName}" added successfully!`);
      setTimeout(() => {
        setIsAddModalOpen(false);
        setFormSuccess(null);
        setFormData(initialFormData);
        fetchPlayers();
      }, 1200);
    } catch (err: any) {
      console.error('Failed to create player:', err);
      setFormError(err.response?.data?.message || err.message || 'Failed to add player. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Cricket Player Pool Gallery"
        subtitle="Explore international and domestic players registered for the auction with verified stats"
        badge="TALENT POOL"
      >
        <button
          type="button"
          onClick={() => {
            setFormData(initialFormData);
            setFormError(null);
            setFormSuccess(null);
            setIsAddModalOpen(true);
          }}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Player</span>
        </button>
      </PageHeader>

      {/* Filter and Search Bar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2 flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search player name or country..."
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
            <option value="false">Domestic</option>
            <option value="true">Overseas</option>
          </select>
        </div>
      </div>

      {/* Players Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {playersData?.items.map((player) => (
          <div
            key={player.id}
            onClick={() => setSelectedPlayer(player)}
            className="glass-panel rounded-2xl p-4 border border-slate-800 bg-slate-900/60 hover:border-amber-500/40 cursor-pointer transition flex flex-col justify-between group shadow-lg"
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

            <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>{formatBattingStyle(player.battingStyle)}</span>
              <span className="text-amber-400 font-bold flex items-center space-x-1 group-hover:translate-x-0.5 transition">
                <span>Inspect Profile</span>
                <Eye className="w-3 h-3" />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Bar */}
      {playersData && playersData.totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400 font-mono">
          <span>
            Page {playersData.pageNumber} of {playersData.totalPages} ({playersData.totalRecords} registered)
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

      {/* Player Details Modal */}
      <Modal
        isOpen={!!selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
        title={selectedPlayer?.displayName || 'Player Profile'}
        maxWidth="lg"
      >
        {selectedPlayer && (
          <div className="space-y-4">
            <div className="flex items-center space-x-4 pb-4 border-b border-slate-800">
              <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-amber-500/40 bg-slate-950 p-0.5 shrink-0">
                <img
                  src={selectedPlayer.profileImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80'}
                  alt={selectedPlayer.displayName}
                  className="w-full h-full object-cover rounded-xl"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80';
                  }}
                />
              </div>

              <div>
                <h3 className="text-xl font-bold text-white">{selectedPlayer.displayName}</h3>
                <div className="text-xs text-amber-400 font-semibold mt-0.5">
                  {formatPlayerType(selectedPlayer.playerType)} • {selectedPlayer.country}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Batting: <strong className="text-slate-200">{formatBattingStyle(selectedPlayer.battingStyle)}</strong> • Bowling: <strong className="text-slate-200">{formatBowlingStyle(selectedPlayer.bowlingStyle)}</strong>
                </div>
              </div>
            </div>

            {selectedPlayer.biography && (
              <p className="text-xs text-slate-300 italic bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                "{selectedPlayer.biography}"
              </p>
            )}

            {selectedPlayer.careerStats && (
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="text-xs font-mono font-bold text-amber-400 uppercase mb-2">Verified Career Stats</div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center font-mono text-xs">
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">MATCHES</div>
                    <div className="font-bold text-white mt-0.5">{selectedPlayer.careerStats.matches}</div>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">RUNS</div>
                    <div className="font-bold text-amber-400 mt-0.5">{selectedPlayer.careerStats.runs}</div>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">BAT AVG</div>
                    <div className="font-bold text-emerald-400 mt-0.5">{selectedPlayer.careerStats.battingAverage.toFixed(1)}</div>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">SR</div>
                    <div className="font-bold text-cyan-400 mt-0.5">{selectedPlayer.careerStats.strikeRate.toFixed(1)}</div>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">WKTS</div>
                    <div className="font-bold text-purple-400 mt-0.5">{selectedPlayer.careerStats.wickets}</div>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg">
                    <div className="text-[10px] text-slate-500">ECONOMY</div>
                    <div className="font-bold text-rose-400 mt-0.5">{selectedPlayer.careerStats.bowlingEconomy > 0 ? selectedPlayer.careerStats.bowlingEconomy.toFixed(2) : '-'}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add Player Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => {
          if (!isSubmitting) setIsAddModalOpen(false);
        }}
        title="Add Player to Auction Pool"
        subtitle="Create a new player profile and register them in the master talent pool"
        maxWidth="lg"
      >
        <form onSubmit={handleCreatePlayer} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{formSuccess}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">First Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Devang"
                value={formData.firstName}
                onChange={(e) => {
                  const val = e.target.value;
                  const newDisplay = val && formData.lastName ? `${val} ${formData.lastName}` : (val || formData.lastName);
                  setFormData({ ...formData, firstName: val, displayName: newDisplay });
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Last Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Prajapati"
                value={formData.lastName}
                onChange={(e) => {
                  const val = e.target.value;
                  const newDisplay = formData.firstName && val ? `${formData.firstName} ${val}` : (formData.firstName || val);
                  setFormData({ ...formData, lastName: val, displayName: newDisplay });
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Display Name</label>
              <input
                type="text"
                placeholder="Auto-generated or custom display name"
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Country *</label>
              <input
                type="text"
                required
                placeholder="e.g. India, Australia"
                value={formData.country}
                onChange={(e) => {
                  const country = e.target.value;
                  const isOverseas = country.trim().toLowerCase() !== 'india' && country.trim().length > 0;
                  setFormData({ ...formData, country, nationality: country, isOverseas });
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className={`grid grid-cols-1 ${formData.playerType === PlayerType.AllRounder ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Primary Role *</label>
                <select
                  value={formData.playerType}
                  onChange={(e) => {
                    const newType = Number(e.target.value);
                    setFormData({
                      ...formData,
                      playerType: newType,
                      bowlingStyle: newType === PlayerType.Bowler || newType === PlayerType.AllRounder
                        ? (formData.bowlingStyle === BowlingStyle.None ? BowlingStyle.RightArmMedium : formData.bowlingStyle)
                        : BowlingStyle.None
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-emerald-500 text-xs font-semibold"
                >
                  <option value={PlayerType.Batsman}>🏏 Batsman</option>
                  <option value={PlayerType.Bowler}>🎯 Bowler</option>
                  <option value={PlayerType.AllRounder}>⚡ All-Rounder</option>
                  <option value={PlayerType.WicketKeeper}>🧤 Wicket-Keeper</option>
                </select>
              </div>

              {/* Batsman, WicketKeeper, or AllRounder: Batting Style */}
              {(formData.playerType === PlayerType.Batsman || formData.playerType === PlayerType.WicketKeeper || formData.playerType === PlayerType.AllRounder) && (
                <div className="animate-in fade-in">
                  <label className="block text-slate-300 font-semibold mb-1">🏏 Batting Style *</label>
                  <select
                    value={formData.battingStyle}
                    onChange={(e) => setFormData({ ...formData, battingStyle: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-emerald-500 text-xs"
                  >
                    <option value={BattingStyle.RightHand}>Right Hand</option>
                    <option value={BattingStyle.LeftHand}>Left Hand</option>
                  </select>
                </div>
              )}

              {/* Bowler or AllRounder: Bowling Style */}
              {(formData.playerType === PlayerType.Bowler || formData.playerType === PlayerType.AllRounder) && (
                <div className="animate-in fade-in">
                  <label className="block text-amber-400 font-semibold mb-1">🎯 Bowling Style *</label>
                  <select
                    value={formData.bowlingStyle === BowlingStyle.None ? BowlingStyle.RightArmMedium : formData.bowlingStyle}
                    onChange={(e) => setFormData({ ...formData, bowlingStyle: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-emerald-500 text-xs font-semibold"
                  >
                    <option value={BowlingStyle.RightArmFast}>Right Arm Fast</option>
                    <option value={BowlingStyle.LeftArmFast}>Left Arm Fast</option>
                    <option value={BowlingStyle.RightArmMedium}>Right Arm Medium</option>
                    <option value={BowlingStyle.LeftArmMedium}>Left Arm Medium</option>
                    <option value={BowlingStyle.RightArmSpin}>Right Arm Spin</option>
                    <option value={BowlingStyle.LeftArmSpin}>Left Arm Spin</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Profile Photo URL</label>
              <input
                type="url"
                placeholder="https://... image link"
                value={formData.profileImage}
                onChange={(e) => setFormData({ ...formData, profileImage: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 text-xs"
              />
            </div>

            <div className="flex items-center gap-4 pt-4">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={formData.isOverseas}
                  onChange={(e) => setFormData({ ...formData, isOverseas: e.target.checked })}
                  className="rounded border-slate-700 text-amber-500 focus:ring-amber-500"
                />
                <span>Overseas Player</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={formData.wicketKeeper}
                  onChange={(e) => setFormData({ ...formData, wicketKeeper: e.target.checked })}
                  className="rounded border-slate-700 text-amber-500 focus:ring-amber-500"
                />
                <span>Wicket Keeper</span>
              </label>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
            <span className="block text-[11px] font-bold text-amber-400 mb-2 font-mono uppercase">
              Career Statistics (Optional)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div>
                <label className="block text-[10px] text-slate-400 mb-0.5">Matches</label>
                <input
                  type="number"
                  min="0"
                  value={formData.matches}
                  onChange={(e) => setFormData({ ...formData, matches: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-center text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-0.5">Total Runs</label>
                <input
                  type="number"
                  min="0"
                  value={formData.runs}
                  onChange={(e) => setFormData({ ...formData, runs: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-center text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-0.5">Strike Rate</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.strikeRate}
                  onChange={(e) => setFormData({ ...formData, strikeRate: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-center text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-0.5">Wickets</label>
                <input
                  type="number"
                  min="0"
                  value={formData.wickets}
                  onChange={(e) => setFormData({ ...formData, wickets: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-center text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-0.5">Economy</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.bowlingEconomy}
                  onChange={(e) => setFormData({ ...formData, bowlingEconomy: Number(e.target.value) })}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-center text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-bold transition flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Adding...' : 'Add Player to Pool'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
