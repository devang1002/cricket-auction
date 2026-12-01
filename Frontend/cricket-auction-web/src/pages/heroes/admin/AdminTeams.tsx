import React, { useEffect, useState } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Team, Country } from '@/types/cricketHeroes';
import {
  Shield,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Users,
  Crown,
  MapPin,
  Sparkles,
  Trophy,
  Filter
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { TeamSquadModal } from '@/components/heroes/TeamSquadModal';

export default function AdminTeams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Squad Management Modal State
  const [selectedSquadTeamId, setSelectedSquadTeamId] = useState<number | null>(null);
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);

  // Add / Edit Team Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [formData, setFormData] = useState({
    teamName: '',
    shortName: '',
    teamType: 'International', // International, Franchise, Domestic
    countryId: 1,
    teamLogo: '',
    bannerImage: '',
    homeGround: 'Wankhede Stadium, Mumbai',
    coach: 'Head Coach',
    captain: '',
    description: '',
    foundedYear: 2026,
    isActive: true,
  });

  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchTeams = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getTeams({
        pageSize: 60,
        search: search || undefined,
        teamType: typeFilter !== 'ALL' ? typeFilter : undefined
      });
      if (res.data.success && res.data.data) {
        setTeams(res.data.data.items || []);
      }
    } catch (err) {
      console.error('Error fetching teams:', err);
    } finally {
      setLoading(false);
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

  useEffect(() => {
    fetchCountries();
  }, []);

  useEffect(() => {
    fetchTeams();
  }, [typeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTeams();
  };

  const handleOpenAdd = () => {
    setEditingTeam(null);
    setFormData({
      teamName: '',
      shortName: '',
      teamType: 'International',
      countryId: countries[0]?.id || 1,
      teamLogo: '',
      bannerImage: '',
      homeGround: 'National Cricket Stadium',
      coach: '',
      captain: '',
      description: '',
      foundedYear: 2026,
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (team: Team) => {
    setEditingTeam(team);
    setFormData({
      teamName: team.teamName,
      shortName: team.shortName,
      teamType: team.teamType || 'International',
      countryId: team.countryId || 1,
      teamLogo: team.teamLogo || '',
      bannerImage: team.bannerImage || '',
      homeGround: team.homeGround || '',
      coach: team.coach || '',
      captain: team.captain || '',
      description: team.description || '',
      foundedYear: team.foundedYear || 2026,
      isActive: team.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const handleOpenSquad = (teamId: number) => {
    setSelectedSquadTeamId(teamId);
    setIsSquadModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.teamName.trim() || !formData.shortName.trim()) {
      setMessage({ type: 'error', text: 'Team Name and Short Code are required.' });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const payload = {
        teamName: formData.teamName.trim(),
        shortName: formData.shortName.trim().toUpperCase(),
        teamType: formData.teamType,
        countryId: formData.countryId,
        teamLogo: formData.teamLogo.trim() || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=120&q=80',
        bannerImage: formData.bannerImage.trim() || null,
        homeGround: formData.homeGround.trim(),
        coach: formData.coach.trim(),
        captain: formData.captain.trim(),
        description: formData.description.trim(),
        foundedYear: Number(formData.foundedYear) || 2026,
        isActive: formData.isActive,
      };

      if (editingTeam) {
        const res = await cricketApi.updateTeam(editingTeam.id, payload);
        if (res.data.success) {
          setMessage({ type: 'success', text: `Team ${formData.teamName} updated successfully!` });
          setIsModalOpen(false);
          fetchTeams();
        } else {
          setMessage({ type: 'error', text: res.data.message || 'Failed to update team' });
        }
      } else {
        const res = await cricketApi.createTeam(payload);
        if (res.data.success) {
          setMessage({ type: 'success', text: `New team ${formData.teamName} created successfully!` });
          setIsModalOpen(false);
          fetchTeams();
          // Optionally open squad manager directly for the newly created team
          if (res.data.data?.id) {
            handleOpenSquad(res.data.data.id);
          }
        } else {
          setMessage({ type: 'error', text: res.data.message || 'Failed to create team' });
        }
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to save team' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await cricketApi.deleteTeam(id);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Team deleted successfully' });
        setDeleteConfirmId(null);
        fetchTeams();
      } else {
        setMessage({ type: 'error', text: res.data.message || 'Failed to delete team' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to delete team' });
    }
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2 font-display">
            <Shield className="w-6 h-6 text-blue-400" /> Team & Franchise Management
          </h1>
          <p className="text-xs text-slate-400 font-mono">
            Manage teams, franchises, custom squads, and team-wise players dynamically
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add New Team
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between gap-2 shadow-lg ${
            message.type === 'success'
              ? 'bg-blue-600/10 border border-blue-600/30 text-blue-400'
              : 'bg-red-500/10 border border-red-500/30 text-red-400'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-blue-600" /> : <AlertTriangle className="w-4 h-4 text-red-500" />}
            {message.text}
          </div>
          <button type="button" onClick={() => setMessage(null)} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 glass-panel bg-slate-900/80 p-3 rounded-2xl border border-slate-800 shadow-xl transition-colors">
        <form onSubmit={handleSearchSubmit} className="relative min-w-[260px] flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search teams by name or shortcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </form>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'International', 'Franchise', 'Domestic'].map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                typeFilter === t
                  ? 'bg-blue-600 text-white shadow-md shadow-indigo-600/30 border border-indigo-500'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {t === 'ALL' ? 'All Types' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Teams */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          [...Array(6)].map((_, i) => (
            <div key={i} className="h-56 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 animate-pulse"></div>
          ))
        ) : teams.length === 0 ? (
          <div className="col-span-full text-center py-16 space-y-3 glass-panel bg-slate-900/40 border border-slate-800 rounded-2xl">
            <Shield className="w-12 h-12 text-slate-600 mx-auto" />
            <div className="text-base font-bold text-white">No teams found</div>
            <p className="text-xs text-slate-400 font-mono">Click "Add New Team" to register your first cricket team or franchise.</p>
          </div>
        ) : (
          teams.map((team) => (
            <div
              key={team.id}
              className="glass-panel bg-slate-900/80 border border-slate-800 hover:border-blue-500/50 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4 flex flex-col justify-between transition-all group hover:shadow-2xl hover:shadow-indigo-500/5"
            >
              {/* Team Top Card Info */}
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {team.teamLogo && !team.teamLogo.includes('unsplash') ? (
                      <img
                        src={team.teamLogo}
                        alt={team.teamName}
                        className="w-13 h-13 rounded-2xl object-cover border border-slate-800 bg-slate-950 p-1 shadow-md shrink-0"
                      />
                    ) : (
                      <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-700 to-slate-950 border border-slate-800 p-1 shadow-md shrink-0 flex items-center justify-center text-white">
                        <span className="font-mono font-black text-xs">{team.shortName || team.teamName?.substring(0, 2).toUpperCase()}</span>
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-white text-base leading-tight group-hover:text-blue-300 transition-colors">
                        {team.teamName}
                      </h3>
                      <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span className="font-bold text-slate-300">{team.shortName}</span>
                        <span>•</span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-950 text-[10px] font-bold text-blue-300 border border-slate-800">
                          {team.teamType}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2.5 py-1 rounded-full bg-blue-600/10 border border-blue-500/30 text-blue-300 text-[11px] font-black flex items-center gap-1 font-mono" title="Total squad size">
                      <Users className="w-3 h-3" /> {team.playersCount || 0}
                    </span>
                    {(() => {
                      const squadCount = team.playersCount || 0;
                      const p11Count = squadCount > 0 ? (team.playing11Ids?.length || 0) : 0;
                      return (
                        <span
                          className={`px-2 py-1 rounded-full text-[10px] font-black flex items-center gap-1 font-mono border ${
                            p11Count === 11
                              ? 'bg-blue-600/15 border-blue-600/30 text-blue-400'
                              : p11Count > 0
                              ? 'bg-blue-600/15 border-blue-500/40 text-blue-300'
                              : 'bg-slate-800/60 border-slate-700 text-slate-400'
                          }`}
                          title="Playing 11 Selected"
                        >
                          ⭐ {p11Count}/11
                        </span>
                      );
                    })()}
                  </div>
                </div>

                {/* Team Details */}
                <div className="space-y-1.5 text-xs text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  {team.homeGround && (
                    <div className="flex items-center gap-1.5 text-slate-400 truncate">
                      <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span className="truncate">{team.homeGround}</span>
                    </div>
                  )}
                  {team.coach && (
                    <div className="text-slate-400 truncate">
                      <strong className="text-slate-300">Coach:</strong> {team.coach}
                    </div>
                  )}
                  {team.captain && (team.playersCount || 0) > 0 && (
                    <div className="text-blue-400 font-semibold flex items-center gap-1.5 truncate">
                      <Crown className="w-3.5 h-3.5 shrink-0" />
                      <span>Captain: <strong className="text-white">{team.captain}</strong></span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleOpenSquad(team.id)}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30 hover:border-transparent font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs group/btn cursor-pointer"
                >
                  <Users className="w-4 h-4 text-blue-400 group-hover/btn:text-white" />
                  Manage Squad & Playing 11 ({team.playersCount || 0})
                </button>

                <div className="flex items-center justify-between">
                  <Link
                    to={`/teams/${team.id}`}
                    target="_blank"
                    className="text-xs font-bold text-slate-400 hover:text-blue-400 flex items-center gap-1 transition-colors"
                  >
                    Public Profile <ExternalLink className="w-3 h-3" />
                  </Link>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(team)}
                      title="Edit Team Details"
                      className="p-2 rounded-xl bg-slate-800/80 hover:bg-blue-600 hover:text-white text-slate-300 transition-colors cursor-pointer border border-slate-700/60"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(team.id)}
                      title="Delete Team"
                      className="p-2 rounded-xl bg-slate-800/80 hover:bg-red-600 hover:text-white text-slate-300 transition-colors cursor-pointer border border-slate-700/60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-sm glass-panel bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl transition-colors">
            <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 border border-red-500/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-white">Delete Team?</h3>
              <p className="text-xs text-slate-400 font-mono">
                This will delete the team and its associated roster assignments.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 border border-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmId)}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-600 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Team Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="w-full max-w-lg glass-panel bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl my-8 transition-colors">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-black text-white flex items-center gap-2 font-display">
                <Shield className="w-5 h-5 text-blue-400" />
                {editingTeam ? `Edit Team: ${editingTeam.teamName}` : 'Add New Cricket Team'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 font-mono">Team Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="India National Cricket Team"
                    value={formData.teamName}
                    onChange={(e) => setFormData({ ...formData, teamName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 font-mono">Short Name / Code *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="IND"
                    value={formData.shortName}
                    onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 font-mono">Team Type</label>
                  <select
                    value={formData.teamType}
                    onChange={(e) => setFormData({ ...formData, teamType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500 font-medium cursor-pointer"
                  >
                    <option value="International">International</option>
                    <option value="Franchise">Franchise (League)</option>
                    <option value="Domestic">Domestic / Club</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 font-mono">Country</label>
                  <select
                    value={formData.countryId}
                    onChange={(e) => setFormData({ ...formData, countryId: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500 font-medium cursor-pointer"
                  >
                    {countries.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 font-mono">Home Ground / Stadium</label>
                  <input
                    type="text"
                    value={formData.homeGround}
                    onChange={(e) => setFormData({ ...formData, homeGround: e.target.value })}
                    placeholder="Wankhede Stadium, Mumbai"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 font-mono">Head Coach</label>
                  <input
                    type="text"
                    value={formData.coach}
                    onChange={(e) => setFormData({ ...formData, coach: e.target.value })}
                    placeholder="Gautam Gambhir"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 font-mono">Team Captain</label>
                  <input
                    type="text"
                    value={formData.captain}
                    onChange={(e) => setFormData({ ...formData, captain: e.target.value })}
                    placeholder="Enter captain name"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 font-mono">Founded Year</label>
                  <input
                    type="number"
                    value={formData.foundedYear}
                    onChange={(e) => setFormData({ ...formData, foundedYear: Number(e.target.value) })}
                    placeholder="1932"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300 font-mono">Team Logo URL</label>
                <input
                  type="text"
                  value={formData.teamLogo}
                  onChange={(e) => setFormData({ ...formData, teamLogo: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300 font-mono">Description / Biography</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Details about the team franchise..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 border border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-extrabold text-xs shadow-lg shadow-indigo-600/20 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingTeam ? 'Update Team' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Team Squad Manager Modal */}
      {isSquadModalOpen && selectedSquadTeamId && (
        <TeamSquadModal
          isOpen={isSquadModalOpen}
          teamId={selectedSquadTeamId}
          onClose={() => {
            setIsSquadModalOpen(false);
            setSelectedSquadTeamId(null);
            fetchTeams();
          }}
          onSquadUpdated={fetchTeams}
        />
      )}
    </div>
  );
}
