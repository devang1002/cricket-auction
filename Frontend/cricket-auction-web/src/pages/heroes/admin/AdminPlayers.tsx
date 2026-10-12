import React, { useEffect, useState } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Player, Country, Team } from '@/types/cricketHeroes';
import HeroScoreBadge from '@/components/heroes/HeroScoreBadge';
import {
  Users,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Sparkles,
  ExternalLink,
  Shield,
  Filter
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AdminPlayers() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [allTeams, setAllTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [teamFilter, setTeamFilter] = useState<number | ''>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'RETIRED'>('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [selectedTeamIds, setSelectedTeamIds] = useState<number[]>([]);
  const [formData, setFormData] = useState({
    fullName: '',
    shortName: '',
    displayName: '',
    dateOfBirth: '',
    nationality: 'India',
    countryId: 1,
    profileImage: '',
    bannerImage: '',
    playingRole: 'Batsman',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm medium',
    jerseyNumber: 18,
    isRetired: false,
    isActive: true,
  });

  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchPlayers = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getPlayers({
        pageNumber: page,
        pageSize: 12,
        search: search || undefined,
        role: roleFilter || undefined,
        teamId: teamFilter ? Number(teamFilter) : undefined,
        isActive: statusFilter === 'ACTIVE' ? true : statusFilter === 'INACTIVE' ? false : undefined,
        isRetired: statusFilter === 'RETIRED' ? true : undefined,
      });

      if (res.data.success && res.data.data) {
        setPlayers(res.data.data.items || []);
        setTotalPages(res.data.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error fetching players:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePlayerStatus = async (player: Player) => {
    try {
      setTogglingId(player.id);
      const res = await cricketApi.togglePlayerStatus(player.id);
      if (res.data.success) {
        const nextState = !player.isActive;
        setMessage({
          type: 'success',
          text: `Player "${player.displayName || player.fullName}" is now ${nextState ? 'ACTIVE' : 'INACTIVE'}!`
        });
        // Update state in place
        setPlayers((prev) =>
          prev.map((p) => (p.id === player.id ? { ...p, isActive: nextState } : p))
        );
      }
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to toggle player status'
      });
    } finally {
      setTogglingId(null);
    }
  };

  const fetchCountries = async () => {
    try {
      const res = await cricketApi.getCountries();
      if (res.data.success && res.data.data) {
        setCountries(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching countries:', err);
    }
  };

  const fetchTeams = async () => {
    try {
      const res = await cricketApi.getTeams({ pageSize: 100 });
      if (res.data.success && res.data.data) {
        setAllTeams(res.data.data.items || []);
      }
    } catch (err) {
      console.error('Error fetching teams:', err);
    }
  };

  useEffect(() => {
    fetchCountries();
    fetchTeams();
  }, []);

  useEffect(() => {
    fetchPlayers();
  }, [page, roleFilter, teamFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchPlayers();
  };

  const handleOpenAdd = () => {
    setEditingPlayer(null);
    setSelectedTeamIds(teamFilter ? [Number(teamFilter)] : []);
    setFormData({
      fullName: '',
      shortName: '',
      displayName: '',
      dateOfBirth: '1995-01-01',
      nationality: 'India',
      countryId: countries[0]?.id || 1,
      profileImage: '',
      bannerImage: '',
      playingRole: 'Batsman',
      battingStyle: 'Right-hand bat',
      bowlingStyle: 'Right-arm off break',
      jerseyNumber: 10,
      isRetired: false,
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (player: Player) => {
    setEditingPlayer(player);
    setSelectedTeamIds(player.teamIds || (player.currentTeamId ? [player.currentTeamId] : []));
    setFormData({
      fullName: player.fullName,
      shortName: player.shortName || '',
      displayName: player.displayName,
      dateOfBirth: player.dateOfBirth ? player.dateOfBirth.split('T')[0] : '',
      nationality: player.nationality,
      countryId: player.countryId || 1,
      profileImage: player.profileImage || '',
      bannerImage: player.bannerImage || '',
      playingRole: player.playingRole,
      battingStyle: player.battingStyle,
      bowlingStyle: player.bowlingStyle,
      jerseyNumber: player.jerseyNumber || 0,
      isRetired: player.isRetired,
      isActive: player.isActive,
    });
    setIsModalOpen(true);
  };

  const toggleTeamSelection = (tId: number) => {
    setSelectedTeamIds((prev) =>
      prev.includes(tId) ? prev.filter((id) => id !== tId) : [...prev, tId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const payload = {
        ...formData,
        teamIds: selectedTeamIds
      };

      if (editingPlayer) {
        const res = await cricketApi.updatePlayer(editingPlayer.id, payload);
        if (res.data.success) {
          setMessage({ type: 'success', text: `Player ${formData.displayName} updated successfully!` });
          setIsModalOpen(false);
          fetchPlayers();
        }
      } else {
        const res = await cricketApi.createPlayer(payload);
        if (res.data.success) {
          setMessage({ type: 'success', text: `New player ${formData.displayName} added to catalog!` });
          setIsModalOpen(false);
          fetchPlayers();
        }
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Operation failed' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await cricketApi.deletePlayer(id);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Player removed successfully' });
        setDeleteConfirmId(null);
        fetchPlayers();
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to delete player' });
    }
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-emerald-500" /> Player Master Directory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Manage cricket profiles, team-wise rosters, stats metadata, and dynamic Hero Score tags</p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add New Player
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between gap-2 ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <AlertTriangle className="w-4 h-4 text-rose-500" />}
            {message.text}
          </div>
          <button type="button" onClick={() => setMessage(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800/80 shadow-xs transition-colors">
        <form onSubmit={handleSearchSubmit} className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Search by name, role, country..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter (All, Active, Inactive, Retired) */}
          <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            {(
              [
                { label: 'All Status', value: 'ALL' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Inactive', value: 'INACTIVE' },
                { label: 'Retired', value: 'RETIRED' },
              ] as const
            ).map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => {
                  setStatusFilter(s.value);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === s.value
                    ? s.value === 'INACTIVE'
                      ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40'
                      : s.value === 'ACTIVE'
                      ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40'
                      : 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Team Filter Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <Shield className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
            <select
              value={teamFilter}
              onChange={(e) => {
                setTeamFilter(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
              className="bg-transparent text-xs text-slate-800 dark:text-slate-300 font-bold focus:outline-none cursor-pointer"
            >
              <option value="" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">All Teams (Any)</option>
              {allTeams.map((t) => (
                <option key={t.id} value={t.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                  {t.teamName} ({t.shortName})
                </option>
              ))}
            </select>
          </div>

          {/* Role Filter Buttons */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {['', 'Batsman', 'Bowler', 'All-Rounder', 'Wicket Keeper'].map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => {
                  setRoleFilter(r);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  roleFilter === r
                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border border-emerald-500/40 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
              >
                {r || 'All Roles'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Players Table */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xl transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-4 px-5">Player Profile</th>
                <th className="py-4 px-4">Role & Nationality</th>
                <th className="py-4 px-4">Assigned Team(s)</th>
                <th className="py-4 px-4">Batting / Bowling</th>
                <th className="py-4 px-4">Hero Score</th>
                <th className="py-4 px-4">Status & Action</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading players database...
                  </td>
                </tr>
              ) : players.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No players found matching current filters.
                  </td>
                </tr>
              ) : (
                players.map((player) => (
                  <tr key={player.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={player.profileImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80'}
                          alt={player.displayName}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0 shadow-xs"
                        />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                            {player.displayName || player.fullName}
                            {player.jerseyNumber && (
                              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">#{player.jerseyNumber}</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{player.fullName}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">{player.playingRole}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">{player.nationality}</div>
                    </td>

                    <td className="py-3 px-4">
                      {player.teamNames && player.teamNames.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {player.teamNames.map((tName, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold"
                            >
                              {tName}
                            </span>
                          ))}
                        </div>
                      ) : player.currentTeamName ? (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                          {player.currentTeamName}
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500 text-[11px] italic">Free Agent</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="text-slate-800 dark:text-slate-200">{player.battingStyle || 'Right-hand bat'}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">{player.bowlingStyle || 'None'}</div>
                    </td>

                    <td className="py-3 px-4">
                      <HeroScoreBadge score={player.heroScore || 0} size="sm" />
                    </td>

                    <td className="py-3 px-4">
                      {/* Interactive 1-Click Toggle Badge */}
                      {player.isActive ? (
                        <button
                          type="button"
                          onClick={() => handleTogglePlayerStatus(player)}
                          disabled={togglingId === player.id}
                          className="group inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 hover:bg-rose-500/15 hover:border-rose-500/40 text-emerald-700 dark:text-emerald-400 hover:text-rose-600 dark:hover:text-rose-300 transition-all cursor-pointer shadow-xs"
                          title="Player is currently ACTIVE. Click to deactivate."
                        >
                          <span className={`w-2 h-2 rounded-full ${togglingId === player.id ? 'bg-amber-400 animate-ping' : 'bg-emerald-500 group-hover:bg-rose-500'}`} />
                          <span className="text-[11px] font-bold group-hover:hidden">
                            {player.isRetired ? 'Retired' : 'Active'}
                          </span>
                          <span className="text-[11px] font-bold hidden group-hover:inline">
                            Deactivate
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTogglePlayerStatus(player)}
                          disabled={togglingId === player.id}
                          className="group inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 hover:bg-emerald-500/20 hover:border-emerald-500/50 text-amber-800 dark:text-amber-300 hover:text-emerald-700 dark:hover:text-emerald-300 transition-all cursor-pointer shadow-xs"
                          title="Player is INACTIVE. Click to REACTIVATE this player!"
                        >
                          <span className={`w-2 h-2 rounded-full ${togglingId === player.id ? 'bg-amber-400 animate-ping' : 'bg-amber-400 group-hover:bg-emerald-400'}`} />
                          <span className="text-[11px] font-bold group-hover:hidden flex items-center gap-1">
                            Inactive <span className="text-[9px] opacity-75 font-normal">(Click)</span>
                          </span>
                          <span className="text-[11px] font-black hidden group-hover:inline">
                            ⚡ Reactivate
                          </span>
                        </button>
                      )}
                    </td>

                    <td className="py-3 px-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/players/${player.id}`}
                          target="_blank"
                          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                          title="View Public Profile"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(player)}
                          className="p-2 rounded-lg bg-slate-100 hover:bg-indigo-600 hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-600 dark:hover:text-white text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                          title="Edit Profile"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(player.id)}
                          className="p-2 rounded-lg bg-slate-100 hover:bg-rose-600 hover:text-white dark:bg-slate-800 dark:hover:bg-rose-600 dark:hover:text-white text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                          title="Delete"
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-200 dark:border-slate-800 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl transition-colors">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete Player Profile?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                This action is irreversible and will remove all linked stats and hero scores.
              </p>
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

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl my-6 transition-colors">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                {editingPlayer ? <Edit2 className="w-5 h-5 text-indigo-500" /> : <Plus className="w-5 h-5 text-emerald-500" />}
                {editingPlayer ? `Edit Player: ${editingPlayer.displayName}` : 'Add New Cricket Legend'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Full Official Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Virat Kohli"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Display Name / Nickname *</label>
                  <input
                    type="text"
                    required
                    placeholder="King Kohli"
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Playing Role *</label>
                  <select
                    value={formData.playingRole}
                    onChange={(e) => setFormData({ ...formData, playingRole: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-medium"
                  >
                    <option value="Batsman">Batsman</option>
                    <option value="Bowler">Bowler</option>
                    <option value="All-Rounder">All-Rounder</option>
                    <option value="Wicket Keeper">Wicket Keeper</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Nationality *</label>
                  <input
                    type="text"
                    required
                    value={formData.nationality}
                    onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Jersey Number</label>
                  <input
                    type="number"
                    value={formData.jerseyNumber}
                    onChange={(e) => setFormData({ ...formData, jerseyNumber: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Batting Style</label>
                  <select
                    value={formData.battingStyle}
                    onChange={(e) => setFormData({ ...formData, battingStyle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-medium"
                  >
                    <option value="Right-hand bat">Right-hand bat</option>
                    <option value="Left-hand bat">Left-hand bat</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Bowling Style</label>
                  <select
                    value={formData.bowlingStyle}
                    onChange={(e) => setFormData({ ...formData, bowlingStyle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-medium"
                  >
                    <option value="Right-arm fast">Right-arm fast</option>
                    <option value="Right-arm medium">Right-arm medium</option>
                    <option value="Right-arm off break">Right-arm off break</option>
                    <option value="Right-arm leg break">Right-arm leg break</option>
                    <option value="Left-arm fast">Left-arm fast</option>
                    <option value="Left-arm orthodox">Left-arm orthodox</option>
                    <option value="None">None</option>
                  </select>
                </div>
              </div>

              {/* Team Assignment Checklist */}
              <div className="space-y-2 bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <label className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> Assign to Teams (Team-wise Squad Selection)
                </label>
                <div className="max-h-32 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 pr-1">
                  {allTeams.map((t) => {
                    const isSelected = selectedTeamIds.includes(t.id);
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => toggleTeamSelection(t.id)}
                        className={`p-2 rounded-xl text-left text-xs font-bold transition-all border flex items-center gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50 dark:bg-indigo-600/20 border-indigo-400 dark:border-indigo-500 text-indigo-800 dark:text-indigo-300'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-md flex items-center justify-center border text-[9px] ${
                          isSelected ? 'bg-indigo-500 border-indigo-400 text-white' : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950'
                        }`}>
                          {isSelected && '✓'}
                        </span>
                        <span className="truncate">{t.shortName} - {t.teamName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Profile Image URL</label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={formData.profileImage}
                  onChange={(e) => setFormData({ ...formData, profileImage: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Active / Inactive and Retired Switch Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div
                  onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                    formData.isActive
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                      : 'bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${formData.isActive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      Status: {formData.isActive ? 'Active Player' : 'Inactive Player'}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {formData.isActive ? 'Visible in matches & team rosters' : 'Hidden from active lineups'}
                    </div>
                  </div>
                  <div
                    className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all ${
                      formData.isActive
                        ? 'bg-emerald-500 text-slate-950 shadow-xs'
                        : 'bg-amber-500 text-slate-950 shadow-xs'
                    }`}
                  >
                    {formData.isActive ? 'ACTIVE' : 'INACTIVE'}
                  </div>
                </div>

                <div
                  onClick={() => setFormData({ ...formData, isRetired: !formData.isRetired })}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                    formData.isRetired
                      ? 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-300 dark:border-indigo-500/40 text-indigo-800 dark:text-indigo-300'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                      {formData.isRetired ? 'Retired Legend' : 'Current Active Pro'}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {formData.isRetired ? 'Special legend icon badge' : 'Standard active pro cricketer'}
                    </div>
                  </div>
                  <div
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      formData.isRetired
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {formData.isRetired ? 'RETIRED' : 'PLAYING'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingPlayer ? 'Update Player' : 'Create Player'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
