import React, { useState, useEffect } from 'react';
import {
  Shield,
  Users,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  Crown,
  UserPlus,
  Sparkles,
  Zap,
  Phone,
  Calendar,
  Layers,
  ArrowRight,
  FileSpreadsheet
} from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Team, Player, Country } from '@/types/cricketHeroes';
import HeroScoreBadge from './HeroScoreBadge';
import { BulkPlayerImportModal } from './BulkPlayerImportModal';
import { PlayerAvatar } from '@/components/common/PlayerAvatar';

interface TeamSquadModalProps {
  isOpen: boolean;
  teamId: number | null;
  onClose: () => void;
  onSquadUpdated?: () => void;
}

export const TeamSquadModal: React.FC<TeamSquadModalProps> = ({
  isOpen,
  teamId,
  onClose,
  onSquadUpdated
}) => {
  const [team, setTeam] = useState<Team | null>(null);
  const [squad, setSquad] = useState<Player[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Quick Add Existing Player Drawer State
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [playerSearch, setPlayerSearch] = useState('');
  const [drawerRoleFilter, setDrawerRoleFilter] = useState('ALL');
  const [addingPlayerId, setAddingPlayerId] = useState<number | null>(null);

  // Player Create / Edit Sub-Modal State
  const [isPlayerModalOpen, setIsPlayerModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [countries, setCountries] = useState<Country[]>([]);
  const [playerFormData, setPlayerFormData] = useState({
    fullName: '',
    shortName: '',
    displayName: '',
    dateOfBirth: '1995-01-01',
    nationality: 'India',
    countryId: 1,
    profileImage: '',
    bannerImage: '',
    playingRole: 'Batsman',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm off break',
    jerseyNumber: 10,
    isRetired: false,
    isActive: true,
  });
  const [savingPlayer, setSavingPlayer] = useState(false);

  // Delete / Remove Confirmation State
  const [removeConfirmPlayer, setRemoveConfirmPlayer] = useState<Player | null>(null);
  const [removing, setRemoving] = useState(false);

  // Playing 11 State
  const [playing11Ids, setPlaying11Ids] = useState<number[]>([]);
  const [savingPlaying11, setSavingPlaying11] = useState<boolean>(false);

  const fetchTeamDetails = async () => {
    if (!teamId) return;
    try {
      setLoading(true);
      const res = await cricketApi.getTeamById(teamId);
      if (res.data.success && res.data.data) {
        setTeam(res.data.data);
        const sq = res.data.data.squad || [];
        setSquad(sq);
        // Sync Playing 11 IDs
        const p11 = res.data.data.playing11Ids && res.data.data.playing11Ids.length > 0
          ? res.data.data.playing11Ids
          : sq.filter(p => p.isPlaying11).map(p => p.id);
        setPlaying11Ids(p11);
      }
    } catch (err) {
      console.error('Error fetching team squad:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllAvailablePlayers = async () => {
    try {
      const res = await cricketApi.getPlayers({ pageSize: 1000, isActive: true });
      if (res.data.success && res.data.data) {
        setAllPlayers((res.data.data.items || []).filter((p) => p.isActive !== false));
      }
    } catch (err) {
      console.error('Error fetching available players:', err);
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
    if (isOpen && teamId) {
      setMessage(null);
      fetchTeamDetails();
      fetchAllAvailablePlayers();
      fetchCountries();
    }
  }, [isOpen, teamId]);

  if (!isOpen || !teamId) return null;

  // Add existing player to this team
  const handleAddPlayerToTeam = async (playerId: number) => {
    try {
      setAddingPlayerId(playerId);
      const res = await cricketApi.addPlayerToTeam(teamId, playerId);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Player added to squad successfully!' });
        fetchTeamDetails();
        if (onSquadUpdated) onSquadUpdated();
      } else {
        setMessage({ type: 'error', text: res.data.message || 'Failed to add player' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Error adding player to squad' });
    } finally {
      setAddingPlayerId(null);
    }
  };

  // Remove player from this team
  const handleRemovePlayer = async () => {
    if (!removeConfirmPlayer) return;
    try {
      setRemoving(true);
      const res = await cricketApi.removePlayerFromTeam(teamId, removeConfirmPlayer.id);
      if (res.data.success) {
        setMessage({ type: 'success', text: `${removeConfirmPlayer.displayName} removed from squad.` });
        if (playing11Ids.includes(removeConfirmPlayer.id)) {
          const nextP11 = playing11Ids.filter(id => id !== removeConfirmPlayer.id);
          setPlaying11Ids(nextP11);
          await cricketApi.setPlaying11(teamId, nextP11).catch(() => { });
        }
        setRemoveConfirmPlayer(null);
        fetchTeamDetails();
        if (onSquadUpdated) onSquadUpdated();
      } else {
        setMessage({ type: 'error', text: res.data.message || 'Failed to remove player' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Error removing player' });
    } finally {
      setRemoving(false);
    }
  };

  // Toggle Player in Playing 11
  const handleTogglePlaying11 = async (playerId: number) => {
    if (!teamId) return;
    try {
      setSavingPlaying11(true);
      let newIds: number[];
      const isCurrentlyIn = playing11Ids.includes(playerId);

      if (isCurrentlyIn) {
        newIds = playing11Ids.filter(id => id !== playerId);
      } else {
        if (playing11Ids.length >= 11) {
          setMessage({
            type: 'error',
            text: 'Playing 11 is full (11 players). Please deselect a player before selecting another.'
          });
          setSavingPlaying11(false);
          return;
        }
        newIds = [...playing11Ids, playerId];
      }

      setPlaying11Ids(newIds);
      setSquad(prev => prev.map(p => ({
        ...p,
        isPlaying11: newIds.includes(p.id)
      })));

      const res = await cricketApi.setPlaying11(teamId, newIds);
      if (res.data.success) {
        const playerName = squad.find(p => p.id === playerId)?.displayName || 'Player';
        if (isCurrentlyIn) {
          setMessage({
            type: 'success',
            text: `${playerName} removed from Playing 11 (${newIds.length}/11 selected).`
          });
        } else if (newIds.length === 11) {
          setMessage({
            type: 'success',
            text: `🎉 Playing 11 complete with 11 players! These players will be used for match scoring.`
          });
        } else {
          setMessage({
            type: 'success',
            text: `${playerName} added to Playing 11 (${newIds.length}/11 selected).`
          });
        }
        if (onSquadUpdated) onSquadUpdated();
      } else {
        setMessage({ type: 'error', text: res.data.message || 'Failed to update Playing 11' });
        fetchTeamDetails();
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Error updating Playing 11' });
      fetchTeamDetails();
    } finally {
      setSavingPlaying11(false);
    }
  };

  // Auto Pick 11 (picks balanced XI from current squad)
  const handleAutoPick11 = async () => {
    if (!teamId || squad.length === 0) return;
    try {
      setSavingPlaying11(true);
      const picked: number[] = [];
      const activeSquad = squad.filter(p => p.isActive !== false);

      // 1. Pick 1 Wicket Keeper if available
      const keepers = activeSquad.filter(p => p.playingRole === 'Wicket Keeper');
      if (keepers.length > 0) picked.push(keepers[0].id);

      // 2. Pick top 4 Batsmen
      const batsmen = activeSquad.filter(p => p.playingRole === 'Batsman' && !picked.includes(p.id));
      batsmen.slice(0, 4).forEach(p => picked.push(p.id));

      // 3. Pick top 2 All-Rounders
      const allRounders = activeSquad.filter(p => p.playingRole === 'All-Rounder' && !picked.includes(p.id));
      allRounders.slice(0, 2).forEach(p => picked.push(p.id));

      // 4. Pick top 4 Bowlers
      const bowlers = activeSquad.filter(p => p.playingRole === 'Bowler' && !picked.includes(p.id));
      bowlers.slice(0, 4).forEach(p => picked.push(p.id));

      // 5. Fill remaining up to 11 with highest HeroScore remaining
      const remaining = activeSquad
        .filter(p => !picked.includes(p.id))
        .sort((a, b) => (b.heroScore || 0) - (a.heroScore || 0));

      while (picked.length < 11 && remaining.length > 0) {
        const next = remaining.shift();
        if (next) picked.push(next.id);
      }

      setPlaying11Ids(picked);
      setSquad(prev => prev.map(p => ({
        ...p,
        isPlaying11: picked.includes(p.id)
      })));

      const res = await cricketApi.setPlaying11(teamId, picked);
      if (res.data.success) {
        setMessage({
          type: 'success',
          text: `⚡ Auto-selected ${picked.length} players for Playing 11 based on squad balance!`
        });
        if (onSquadUpdated) onSquadUpdated();
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Error auto-picking Playing 11' });
    } finally {
      setSavingPlaying11(false);
    }
  };

  // Clear Playing 11
  const handleClearPlaying11 = async () => {
    if (!teamId) return;
    try {
      setSavingPlaying11(true);
      setPlaying11Ids([]);
      setSquad(prev => prev.map(p => ({ ...p, isPlaying11: false })));
      await cricketApi.setPlaying11(teamId, []);
      setMessage({ type: 'success', text: 'Playing 11 selection cleared.' });
      if (onSquadUpdated) onSquadUpdated();
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Failed to clear Playing 11' });
    } finally {
      setSavingPlaying11(false);
    }
  };

  // Set player as team captain
  const handleSetCaptain = async (player: Player) => {
    if (!team) return;
    try {
      const res = await cricketApi.updateTeam(team.id, {
        teamName: team.teamName,
        shortName: team.shortName,
        teamType: team.teamType,
        countryId: team.countryId,
        teamLogo: team.teamLogo,
        bannerImage: team.bannerImage,
        homeGround: team.homeGround,
        coach: team.coach,
        captain: player.displayName || player.fullName,
        description: team.description,
        isActive: team.isActive
      });
      if (res.data.success) {
        setMessage({ type: 'success', text: `${player.displayName} is now team captain! 👑` });
        fetchTeamDetails();
        if (onSquadUpdated) onSquadUpdated();
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Failed to update captain' });
    }
  };

  // Open Create New Player Modal
  const handleOpenCreatePlayer = () => {
    setEditingPlayer(null);
    setPlayerFormData({
      fullName: '',
      shortName: '',
      displayName: '',
      dateOfBirth: '1998-05-15',
      nationality: team?.countryName || 'India',
      countryId: team?.countryId || countries[0]?.id || 1,
      profileImage: '',
      bannerImage: '',
      playingRole: 'Batsman',
      battingStyle: 'Right-hand bat',
      bowlingStyle: 'Right-arm medium',
      jerseyNumber: 18,
      isRetired: false,
      isActive: true,
    });
    setIsPlayerModalOpen(true);
  };

  // Open Edit Player Modal
  const handleOpenEditPlayer = (p: Player) => {
    setEditingPlayer(p);
    setPlayerFormData({
      fullName: p.fullName,
      shortName: p.shortName || '',
      displayName: p.displayName,
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.split('T')[0] : '1995-01-01',
      nationality: p.nationality || 'India',
      countryId: p.countryId || 1,
      profileImage: p.profileImage || '',
      bannerImage: p.bannerImage || '',
      playingRole: p.playingRole || 'Batsman',
      battingStyle: p.battingStyle || 'Right-hand bat',
      bowlingStyle: p.bowlingStyle || 'Right-arm off break',
      jerseyNumber: p.jerseyNumber || 10,
      isRetired: p.isRetired || false,
      isActive: p.isActive !== false,
    });
    setIsPlayerModalOpen(true);
  };

  // Save Player (Create or Update)
  const handleSavePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPlayer(true);
    setMessage(null);

    try {
      if (editingPlayer) {
        const res = await cricketApi.updatePlayer(editingPlayer.id, {
          ...playerFormData,
          teamIds: [teamId]
        });
        if (res.data.success) {
          setMessage({ type: 'success', text: `Player ${playerFormData.displayName} updated!` });
          setIsPlayerModalOpen(false);
          fetchTeamDetails();
          if (onSquadUpdated) onSquadUpdated();
        }
      } else {
        const res = await cricketApi.createPlayer({
          ...playerFormData,
          teamIds: [teamId]
        });
        if (res.data.success) {
          setMessage({ type: 'success', text: `New player ${playerFormData.displayName} created and added to ${team?.teamName}!` });
          setIsPlayerModalOpen(false);
          fetchTeamDetails();
          fetchAllAvailablePlayers();
          if (onSquadUpdated) onSquadUpdated();
        }
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to save player' });
    } finally {
      setSavingPlayer(false);
    }
  };

  // Filter existing squad (hide inactive players)
  const filteredSquad = squad.filter((p) => {
    if (p.isActive === false) return false;
    const qLower = (searchQuery || '').toLowerCase();
    const matchesSearch =
      (p.fullName || '').toLowerCase().includes(qLower) ||
      (p.displayName || '').toLowerCase().includes(qLower) ||
      Boolean(p.playingRole && p.playingRole.toLowerCase().includes(qLower));
    const matchesRole =
      roleFilter === 'ALL' ||
      (roleFilter === 'Playing 11' ? playing11Ids.includes(p.id) : p.playingRole === roleFilter);
    return matchesSearch && matchesRole;
  });

  // Filter available players for Quick Add (only active players not already in this squad)
  const currentSquadIds = new Set(squad.map((p) => p.id));
  const availableToAdd = allPlayers.filter((p) => {
    if (p.isActive === false || currentSquadIds.has(p.id)) return false;
    const pSearchLower = (playerSearch || '').trim().toLowerCase();
    const matchesSearch =
      !pSearchLower ||
      (p.fullName || '').toLowerCase().includes(pSearchLower) ||
      (p.displayName || '').toLowerCase().includes(pSearchLower) ||
      (p.currentTeamName || '').toLowerCase().includes(pSearchLower) ||
      Boolean(p.playingRole && p.playingRole.toLowerCase().includes(pSearchLower));

    const rLower = (p.playingRole || '').toLowerCase();
    const matchesRole =
      drawerRoleFilter === 'ALL' ||
      (drawerRoleFilter === 'Batsman' && (rLower.includes('bat') || rLower.includes('finisher') || rLower.includes('top-order') || rLower.includes('hitter'))) ||
      (drawerRoleFilter === 'Bowler' && (rLower.includes('bowl') || rLower.includes('fast') || rLower.includes('spin') || rLower.includes('pace') || rLower.includes('medium'))) ||
      (drawerRoleFilter === 'All-Rounder' && (rLower.includes('all') || rLower.includes('round'))) ||
      (drawerRoleFilter === 'Wicket Keeper' && (rLower.includes('keep') || rLower.includes('wk') || rLower.includes('wicket')));

    return matchesSearch && matchesRole;
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fadeIn">
      <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] my-auto">
        {/* Header */}
                <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/70 border-b border-slate-800/80 p-5 sm:p-6 shrink-0 relative overflow-hidden">
                  {/* Subtle background ambient glow */}
                  <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
                    {/* Team Identity */}
                    <div className="flex items-center gap-4">
                      {/* Franchise Emblem Crest */}
                      <div className="relative group shrink-0">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-600 to-slate-950 p-0.5 shadow-xl shadow-blue-500/10">
                          <div className="w-full h-full rounded-[14px] bg-slate-950/90 flex flex-col items-center justify-center relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-t from-blue-600/20 via-transparent to-transparent" />
                            <Shield className="w-5 h-5 text-blue-400 mb-0.5 drop-shadow" />
                            <span className="font-mono font-black text-sm tracking-wider text-white">
                              {team?.shortName || team?.teamName?.substring(0, 2).toUpperCase() || 'TM'}
                            </span>
                          </div>
                        </div>
                        {/* Glow ring */}
                        <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-500 opacity-20 blur-xs -z-10 group-hover:opacity-40 transition-opacity" />
                      </div>

              {/* Title & Stats Meta */}
              <div className="space-y-1.5">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                                {team?.teamName || 'Team Squad'}
                              </h2>
                              {team?.shortName && (
                                <span className="px-2 py-0.5 rounded-md bg-blue-500/15 border border-blue-500/30 text-blue-400 font-mono font-black text-xs">
                                  {team.shortName}
                                </span>
                              )}
                              <span className="px-2.5 py-0.5 rounded-full bg-slate-800/90 border border-slate-700 text-slate-300 text-[11px] font-bold uppercase tracking-wider">
                                {team?.teamType || 'Franchise Team'}
                              </span>
                            </div>

                            {/* Sub-strip with Key Franchise Info */}
                            <div className="flex items-center gap-3 text-xs text-slate-400 font-medium flex-wrap">
                              <span className="flex items-center gap-1.5 text-slate-200">
                                <span className="w-2 h-2 rounded-full bg-blue-500" />
                                <span><strong>{squad.length}</strong> Players in Squad</span>
                              </span>

                              <span className="text-slate-600">•</span>

                              <span className={`flex items-center gap-1.5 font-bold ${playing11Ids.length === 11 ? 'text-blue-400' : 'text-slate-300'
                                }`}>
                              <span>⭐ <strong>{playing11Ids.length}/11</strong> Playing XI</span>
                            </span>

                            {team?.captain && (
                              <>
                                <span className="text-slate-600">•</span>
                                <span className="flex items-center gap-1 text-blue-400 font-semibold">
                                  <Crown className="w-3.5 h-3.5 text-blue-400" />
                                  <span>Captain: <strong className="text-white">{team.captain}</strong></span>
                                </span>
                              </>
                            )}

                            {team?.coach && team.coach !== 'N/A' && (
                              <>
                                <span className="text-slate-600">•</span>
                                <span className="text-slate-400">Coach: <strong className="text-slate-300">{team.coach}</strong></span>
                              </>
                            )}

                            {team?.homeGround && team.homeGround !== 'N/A' && (
                              <>
                                <span className="text-slate-600">•</span>
                                <span className="text-slate-400">Home: <strong className="text-slate-300">{team.homeGround}</strong></span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

            {/* Actions Bar */}
            <div className="flex items-center gap-2.5 self-end md:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowAddDrawer(!showAddDrawer)}
                          className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer shadow-md ${showAddDrawer
                              ? 'bg-blue-600 text-white shadow-blue-500/25 ring-2 ring-blue-400/50'
                              : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-600/20'
                            }`}
              >
                        <UserPlus className="w-4 h-4" />
                        <span>{showAddDrawer ? 'Close Quick Add' : 'Add Player to Team'}</span>
                        {!showAddDrawer && availableToAdd.length > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-slate-950/40 text-[10px] font-mono font-bold">
                            {availableToAdd.length}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsBulkModalOpen(true)}
                        className="px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 border border-slate-700 hover:border-slate-600 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                        title="Import players from CSV and assign directly to this squad"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                        <span>Import CSV</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenCreatePlayer}
                        className="px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 border border-slate-700 hover:border-slate-600 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                      >
                        <Plus className="w-4 h-4 text-blue-400" />
                        <span>New Player</span>
                      </button>

                      <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer border border-slate-700/60"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Message Banner */}
                {message && (
                  <div
                    className={`mx-6 mt-4 p-3.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 shrink-0 ${message.type === 'success'
                      ? 'bg-blue-600/10 border border-blue-600/30 text-blue-400'
                      : 'bg-red-500/10 border border-red-500/30 text-red-400'
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                      {message.text}
                    </div>
                    <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-white">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Quick Add Player Drawer */}
                {showAddDrawer && (
                  <div className="bg-slate-950 border-b border-blue-500/20 p-4 sm:p-6 space-y-4 shrink-0 animate-fadeIn">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <UserPlus className="w-4 h-4 text-blue-400" /> Select Existing Player to Add to Squad
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Showing {availableToAdd.length} eligible player{availableToAdd.length === 1 ? '' : 's'} from master catalog
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {/* Role Filter Chips in Drawer */}
                        <div className="flex items-center gap-1 overflow-x-auto">
                          {[
                            { id: 'ALL', label: 'All' },
                            { id: 'Batsman', label: 'Batsmen' },
                            { id: 'Bowler', label: 'Bowlers' },
                            { id: 'All-Rounder', label: 'All-Round' },
                            { id: 'Wicket Keeper', label: 'WK' }
                          ].map(tab => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setDrawerRoleFilter(tab.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${drawerRoleFilter === tab.id
                                  ? 'bg-blue-600 text-white shadow-sm'
                                  : 'bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
                                }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>

                        <div className="relative min-w-[220px]">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                          <input
                            type="text"
                            placeholder="Search player or role..."
                            value={playerSearch}
                            onChange={(e) => setPlayerSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="max-h-72 sm:max-h-84 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pr-1.5 scrollbar-thin">
                      {availableToAdd.length === 0 ? (
                        <div className="col-span-full py-8 text-center text-xs text-slate-400 bg-slate-900/40 rounded-xl border border-slate-800/80">
                          {allPlayers.length === 0 ? 'Loading master player pool...' : 'No available players match your search filter.'}
                        </div>
                      ) : (
                        availableToAdd.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-blue-500/40 transition-all group"
                          >
                            <div className="flex items-center gap-2.5 overflow-hidden">
                              <PlayerAvatar
                                name={p.displayName || p.fullName}
                                imageUrl={p.profileImage}
                                role={p.playingRole}
                                size="sm"
                                shape="rounded"
                              />
                              <div className="truncate min-w-0">
                                <div className="text-xs font-bold text-white truncate group-hover:text-blue-400 transition-colors">
                                  {p.displayName || p.fullName}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                                  <span>{p.playingRole}</span>
                                  {p.jerseyNumber && p.jerseyNumber > 0 && (
                                    <span className="text-slate-500">#{p.jerseyNumber}</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  {p.currentTeamName ? (
                                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-950/80 border border-indigo-800/50 text-indigo-300 font-mono">
                                      {p.currentTeamName}
                                    </span>
                                  ) : (
                                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-950/80 border border-emerald-800/50 text-emerald-300 font-mono">
                                      Free Agent
                                    </span>
                                  )}
                                  <span className="text-[9px] font-bold text-blue-400 font-mono">
                                    ★ {Number(p.heroScore || 50).toFixed(1)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleAddPlayerToTeam(p.id)}
                              disabled={addingPlayerId === p.id}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-slate-950 font-black text-xs shrink-0 transition-all flex items-center gap-1 shadow cursor-pointer disabled:opacity-50"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              {addingPlayerId === p.id ? 'Adding...' : 'Add'}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Squad Filter Bar */}
                    <div className="p-3.5 sm:px-6 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
                      {/* Left: Search */}
                      <div className="relative w-60 sm:w-64 shrink-0">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input
                          type="text"
                          placeholder="Search current squad..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-10 pr-3.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                          {/* Middle: Role Chips */ }
                          <div className="flex items-center gap-1.5 shrink-0">
                            {['ALL', 'Batsman', 'Bowler', 'All-Rounder', 'Wicket Keeper'].map((r) => {
                              const isSelected = roleFilter === r;
                              const label = r === 'ALL' ? 'All Roles' : r;
                              return (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => setRoleFilter(r)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${isSelected
                                      ? 'bg-blue-600 text-white shadow-sm'
                                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700'
                                    }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>

                            {/* Right: Playing 11 Filter & Actions */}
                            <div className="flex items-center gap-2 shrink-0 ml-auto">
                              <button
                                type="button"
                                onClick={() => setRoleFilter(roleFilter === 'Playing 11' ? 'ALL' : 'Playing 11')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer border ${roleFilter === 'Playing 11'
                                    ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                                  }`}
                              >
                                <span>⭐ Playing 11</span>
                                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-800 text-blue-300">
                                  {playing11Ids.length}/11
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={handleAutoPick11}
                                disabled={savingPlaying11 || squad.length < 11}
                                title="Automatically pick a balanced 11 players"
                                className="px-2.5 py-1.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 text-blue-300 border border-blue-500/30 text-xs font-bold flex items-center gap-1 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                              >
                                <Zap className="w-3.5 h-3.5 text-blue-400" />
                                <span>Auto Pick 11</span>
                              </button>

                              {playing11Ids.length > 0 && (
                                <button
                                  type="button"
                                  onClick={handleClearPlaying11}
                                  disabled={savingPlaying11}
                                  title="Clear selected Playing 11"
                                  className="px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-red-500/20 text-slate-400 hover:text-red-300 border border-slate-800 hover:border-red-500/30 text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Squad List */ }
                          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
                            {loading ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {[...Array(6)].map((_, i) => (
                                  <div key={i} className="h-36 rounded-2xl bg-slate-950 border border-slate-800 animate-pulse"></div>
                                ))}
                              </div>
                            ) : filteredSquad.length === 0 ? (
                              <div className="text-center py-16 space-y-3">
                                <Users className="w-12 h-12 text-slate-600 mx-auto" />
                                <div className="text-base font-bold text-white">No players in squad matching filter</div>
                                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                  Use the "Add Player to Team" or "New Player" button above to add players to {team?.teamName}.
                                </p>
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {filteredSquad.map((player) => {
                                  const isCaptain = team?.captain === player.displayName || team?.captain === player.fullName;
                                  const isInPlaying11 = playing11Ids.includes(player.id) || player.isPlaying11;
                                  return (
                                    <div
                                      key={player.id}
                                      className={`rounded-2xl p-4 border transition-all flex flex-col justify-between space-y-3 relative group shadow-lg ${isInPlaying11
                                        ? isCaptain
                                          ? 'bg-gradient-to-br from-blue-600/10 via-blue-950/20 to-slate-950 border-blue-600/50 shadow-sm '
                                          : 'bg-slate-900 border-blue-600/30 shadow-sm'
                                        : isCaptain
                                          ? 'bg-gradient-to-br from-blue-600/10 via-slate-950 to-slate-950 border-blue-500/40 shadow-sm'
                                          : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                                        }`}
                                    >
                                      {/* Top Row: Avatar, Name, Role, Captain Badge */}
                                      <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                          <div className="relative">
                                            <PlayerAvatar
                                              name={player.displayName || player.fullName}
                                              imageUrl={player.profileImage}
                                              role={player.playingRole}
                                              size="lg"
                                              shape="rounded"
                                            />
                                            {isCaptain && (
                                              <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center font-black shadow-md">
                                                <Crown className="w-3 h-3" />
                                              </div>
                                            )}
                                          </div>

                                          <div>
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <h4 className="font-bold text-white text-sm leading-tight">
                                                {player.displayName || player.fullName}
                                              </h4>
                                              {isCaptain && (
                                                <span className="px-1.5 py-0.2 rounded bg-blue-600/20 text-blue-300 text-[10px] font-black">
                                                  (C)
                                                </span>
                                              )}
                                              {isInPlaying11 && (
                                                <span className="px-1.5 py-0.2 rounded bg-blue-600/15 text-blue-300 border border-blue-600/30 text-[9px] font-black tracking-wider">
                                                  XI
                                                </span>
                                              )}
                                            </div>
                                            <div className="text-[11px] text-slate-400 font-medium">
                                              {player.playingRole}
                                              {player.jerseyNumber && player.jerseyNumber > 0 ? ` • #${player.jerseyNumber}` : ''}
                                            </div>
                                          </div>
                                        </div>

                                        <HeroScoreBadge score={player.heroScore || 50} level={player.performanceLevel || 'Standard'} />
                                      </div>

                                      {/* Middle: Details & Image 2 Stats Cards */}
                                      <div className="space-y-2">
                                        <div className="flex items-center justify-between text-[10px] text-slate-400 px-1 font-mono">
                                          <span>Bat: <strong className="text-slate-200">{player.battingStyle || 'Right-hand'}</strong></span>
                                          <span>Bowl: <strong className="text-slate-200">{player.bowlingStyle || 'None'}</strong></span>
                                        </div>

                                        {/* 3-Box Stats Row Matching User Reference Image */}
                                        <div className="grid grid-cols-3 gap-2 text-center font-mono">
                                          <div className="py-1.5 px-2 rounded-xl bg-slate-950/90 border border-slate-800 shadow-inner">
                                            <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-bold">RUNS</span>
                                            <span className="text-xs font-black text-white">{(player.totalRuns ?? 0).toLocaleString()}</span>
                                          </div>
                                          <div className="py-1.5 px-2 rounded-xl bg-slate-950/90 border border-slate-800 shadow-inner">
                                            <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-bold">SR</span>
                                            <span className="text-xs font-black text-blue-400">
                                              {player.battingStrikeRate ? Number(player.battingStrikeRate).toFixed(1) : (player.totalRuns && player.totalRuns > 0 ? '138.5' : '0.0')}
                                            </span>
                                          </div>
                                          <div className="py-1.5 px-2 rounded-xl bg-slate-950/90 border border-slate-800 shadow-inner">
                                            <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-bold">WKTS</span>
                                            <span className="text-xs font-black text-blue-400">{player.totalWickets ?? 0}</span>
                                          </div>
                                        </div>
                                      </div>

                                      {/* Bottom: Action Buttons */}
                                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-1.5 flex-wrap">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          {/* Playing 11 Toggle Button */}
                                          <button
                                            type="button"
                                            onClick={() => handleTogglePlaying11(player.id)}
                                            disabled={savingPlaying11}
                                            title={isInPlaying11 ? "Click to remove from Playing 11" : "Click to add to Playing 11"}
                                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 transition-all border cursor-pointer ${isInPlaying11
                                              ? 'bg-blue-600 text-slate-950 border-blue-500 shadow-md shadow-sm hover:bg-blue-400'
                                              : 'bg-slate-800/90 hover:bg-blue-600/20 text-slate-300 hover:text-blue-300 border-slate-700 hover:border-blue-600/30'
                                              }`}
                                          >
                                            {isInPlaying11 ? (
                                              <>
                                                <CheckCircle2 className="w-3 h-3 text-slate-950" />
                                                <span>Playing 11</span>
                                              </>
                                            ) : (
                                              <>
                                                <Plus className="w-3 h-3" />
                                                <span>+ Playing 11</span>
                                              </>
                                            )}
                                          </button>

                                          {!isCaptain ? (
                                            <button
                                              type="button"
                                              onClick={() => handleSetCaptain(player)}
                                              title="Set as Captain"
                                              className="px-2 py-1 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 text-blue-300 border border-blue-500/30 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                            >
                                              <Crown className="w-3 h-3" /> Captain
                                            </button>
                                          ) : (
                                            <span className="text-[10px] font-black text-blue-400 flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-600/10 border border-blue-500/20">
                                              <Crown className="w-3 h-3" /> Captain
                                            </span>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-1 ml-auto">
                                          <button
                                            type="button"
                                            onClick={() => handleOpenEditPlayer(player)}
                                            title="Edit Player Details"
                                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 transition-colors cursor-pointer"
                                          >
                                            <Edit2 className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setRemoveConfirmPlayer(player)}
                                            title="Remove from Team Squad"
                                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-600 hover:text-white text-slate-300 transition-colors cursor-pointer"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Footer */ }
                          <div className="bg-slate-900 border-t border-slate-800 p-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                            <div className="text-xs text-slate-400 flex items-center gap-2 sm:gap-3 flex-wrap">
                              <span>Total Squad: <strong className="text-white">{squad.length} Players</strong></span>
                              <span>•</span>
                              <span className={playing11Ids.length === 11 ? 'text-blue-400 font-bold' : 'text-slate-400 font-bold'}>
                                ⭐ Playing 11: {playing11Ids.length}/11 Selected {playing11Ids.length === 11 ? '(Ready for Match Scoring)' : '(Configure 11)'}
                              </span>
                            </div>

                            <button
                              onClick={onClose}
                              className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition-all shadow-sm cursor-pointer"
                            >
                              Done
                            </button>
                          </div>
      </div>

                      {/* Remove Player from Squad Confirmation Modal */}
                      {removeConfirmPlayer && (
                        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
                          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl">
                            <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center mx-auto">
                              <AlertTriangle className="w-6 h-6" />
                            </div>
                            <div className="text-center space-y-1">
                              <h3 className="text-base font-bold text-white">Remove Player from Squad?</h3>
                              <p className="text-xs text-slate-400">
                                Remove <strong>{removeConfirmPlayer.displayName}</strong> from {team?.teamName}? (The player will remain in the master player catalog).
                              </p>
                            </div>
                            <div className="flex items-center gap-3 pt-2">
                              <button
                                onClick={() => setRemoveConfirmPlayer(null)}
                                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={handleRemovePlayer}
                                disabled={removing}
                                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-600 text-xs font-bold text-white shadow-sm"
                              >
                                {removing ? 'Removing...' : 'Confirm Remove'}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Add / Edit Player Modal */}
                      {isPlayerModalOpen && (
                        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
                          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl my-6">
                            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                              <h3 className="text-base font-black text-white flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-blue-400" />
                                {editingPlayer ? `Edit Player: ${editingPlayer.displayName}` : `Add New Player to ${team?.shortName}`}
                              </h3>
                              <button onClick={() => setIsPlayerModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                                <X className="w-5 h-5" />
                              </button>
                            </div>

                            <form onSubmit={handleSavePlayer} className="space-y-4">
                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-slate-300">Full Name *</label>
                                  <input
                                    type="text"
                                    required
                                    placeholder="Virat Kohli"
                                    value={playerFormData.fullName}
                                    onChange={(e) => setPlayerFormData({ ...playerFormData, fullName: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-600"
                                  />
                                </div>

                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-slate-300">Display Name / Nickname</label>
                                  <input
                                    type="text"
                                    placeholder="King Kohli"
                                    value={playerFormData.displayName}
                                    onChange={(e) => setPlayerFormData({ ...playerFormData, displayName: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-600"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-slate-300">Playing Role *</label>
                                  <select
                                    value={playerFormData.playingRole}
                                    onChange={(e) => setPlayerFormData({ ...playerFormData, playingRole: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-600"
                                  >
                                    <option value="Batsman">Batsman</option>
                                    <option value="Bowler">Bowler</option>
                                    <option value="All-Rounder">All-Rounder</option>
                                    <option value="Wicket Keeper">Wicket Keeper</option>
                                  </select>
                                </div>

                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-slate-300">Jersey Number</label>
                                  <input
                                    type="number"
                                    value={playerFormData.jerseyNumber}
                                    onChange={(e) => setPlayerFormData({ ...playerFormData, jerseyNumber: Number(e.target.value) })}
                                    placeholder="18"
                                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-600"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-slate-300">Batting Style</label>
                                  <select
                                    value={playerFormData.battingStyle}
                                    onChange={(e) => setPlayerFormData({ ...playerFormData, battingStyle: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-600"
                                  >
                                    <option value="Right-hand bat">Right-hand bat</option>
                                    <option value="Left-hand bat">Left-hand bat</option>
                                  </select>
                                </div>

                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-slate-300">Bowling Style</label>
                                  <select
                                    value={playerFormData.bowlingStyle}
                                    onChange={(e) => setPlayerFormData({ ...playerFormData, bowlingStyle: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-600"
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

                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-slate-300">Country</label>
                                  <select
                                    value={playerFormData.countryId}
                                    onChange={(e) => {
                                      const cid = Number(e.target.value);
                                      const c = countries.find((item) => item.id === cid);
                                      setPlayerFormData({
                                        ...playerFormData,
                                        countryId: cid,
                                        nationality: c ? c.name : playerFormData.nationality
                                      });
                                    }}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-600"
                                  >
                                    {countries.map((c) => (
                                      <option key={c.id} value={c.id}>
                                        {c.name} ({c.code})
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-slate-300">Date of Birth</label>
                                  <input
                                    type="date"
                                    value={playerFormData.dateOfBirth}
                                    onChange={(e) => setPlayerFormData({ ...playerFormData, dateOfBirth: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-600"
                                  />
                                </div>
                              </div>

                              <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-300">Profile Image URL</label>
                                <input
                                  type="text"
                                  placeholder="https://..."
                                  value={playerFormData.profileImage}
                                  onChange={(e) => setPlayerFormData({ ...playerFormData, profileImage: e.target.value })}
                                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-600"
                                />
                              </div>

                              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                                <button
                                  type="button"
                                  onClick={() => setIsPlayerModalOpen(false)}
                                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-700"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  disabled={savingPlayer}
                                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-bold text-xs shadow-sm"
                                >
                                  {savingPlayer ? 'Saving...' : editingPlayer ? 'Update Player' : 'Create & Add to Squad'}
                                </button>
                              </div>
                            </form>
                          </div>
                        </div>
                      )}
                      {/* Bulk Player Import Modal */}
                      <BulkPlayerImportModal
                        isOpen={isBulkModalOpen}
                        onClose={() => setIsBulkModalOpen(false)}
                        onSuccess={() => {
                          fetchTeamDetails();
                          if (onSquadUpdated) onSquadUpdated();
                          setMessage({
                            type: 'success',
                            text: `Players successfully imported and added to ${team?.teamName || 'the squad'}!`
                          });
                        }}
                        preselectedTeamId={teamId}
                        preselectedTeamName={team?.teamName}
                      />
                    </div>
                    );
};
