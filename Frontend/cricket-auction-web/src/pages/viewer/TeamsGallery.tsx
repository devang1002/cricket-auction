import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { teamApi } from '../../api/teamApi';
import { auctionApi } from '../../api/auctionApi';
import { Team, TeamSquadMember, Season, SeasonStatus } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { 
  Users, 
  Coins, 
  Globe, 
  ArrowRight, 
  Shield, 
  Search, 
  LayoutGrid, 
  ListFilter, 
  Award, 
  Eye, 
  Trophy, 
  UserPlus, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  Trash2, 
  Sparkles, 
  Plus, 
  Check 
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../contexts/AuthContext';

export const TeamsGallery: React.FC = () => {
  const { user, isSuperAdmin, isAdmin, isTeamManager } = useAuth();
  const hasAdminPrivileges = isSuperAdmin || isAdmin;

  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | 'all'>('all');
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [squad, setSquad] = useState<TeamSquadMember[]>([]);
  const [allSquads, setAllSquads] = useState<{ [teamId: number]: TeamSquadMember[] }>({});
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'cards' | 'rosters'>('cards');
  const [playerSearch, setPlayerSearch] = useState('');
  const [activeTabTeamId, setActiveTabTeamId] = useState<number | 'all'>('all');

  // Direct Player Addition (Without Auction) State
  const [isDirectAddModalOpen, setIsDirectAddModalOpen] = useState(false);
  const [targetTeamForDirectAdd, setTargetTeamForDirectAdd] = useState<Team | null>(null);
  const [availablePlayers, setAvailablePlayers] = useState<any[]>([]);
  const [isLoadingAvailablePlayers, setIsLoadingAvailablePlayers] = useState(false);
  const [searchPlayerQuery, setSearchPlayerQuery] = useState('');
  const [selectedPlayerForDirectAdd, setSelectedPlayerForDirectAdd] = useState<any | null>(null);
  const [directPrice, setDirectPrice] = useState<number>(20000000);
  const [deductFromPurse, setDeductFromPurse] = useState<boolean>(true);
  const [isSubmittingDirectAdd, setIsSubmittingDirectAdd] = useState(false);
  const [directAddError, setDirectAddError] = useState<string | null>(null);
  const [directAddSuccess, setDirectAddSuccess] = useState<string | null>(null);

  const filteredAvailablePlayers = useMemo(() => {
    if (!searchPlayerQuery.trim()) return availablePlayers;
    const q = searchPlayerQuery.toLowerCase();
    return availablePlayers.filter((p: any) =>
      (p.displayName && p.displayName.toLowerCase().includes(q)) ||
      (p.firstName && p.firstName.toLowerCase().includes(q)) ||
      (p.lastName && p.lastName.toLowerCase().includes(q)) ||
      (p.country && p.country.toLowerCase().includes(q))
    );
  }, [availablePlayers, searchPlayerQuery]);

  // Permission check: Admins or the franchise manager of this specific team
  const canManageTeam = (team?: Team | null) => {
    if (!team) return false;
    if (hasAdminPrivileges) return true;
    if (isTeamManager && (user?.teamId === team.id || user?.teamName?.toLowerCase() === team.teamName?.toLowerCase())) return true;
    return false;
  };

  // Load Seasons list
  useEffect(() => {
    const loadSeasons = async () => {
      try {
        const data = await auctionApi.getSeasons();
        const list = Array.isArray(data) ? data : [];
        setSeasons(list);
        if (list.length > 0) {
          const activeSeason = list.find((s) => s.status === SeasonStatus.Active || Number(s.status) === 3);
          if (activeSeason) {
            setSelectedSeasonId(activeSeason.id);
          }
        }
      } catch (e) {
        console.error('Failed to load seasons', e);
      }
    };
    loadSeasons();
  }, []);

  // Fetch Teams and their squads based on selected season
  useEffect(() => {
    const fetchTeamsAndSquads = async () => {
      setLoading(true);
      try {
        const seasonParam = selectedSeasonId === 'all' ? undefined : Number(selectedSeasonId);
        const data = await teamApi.getTeams(seasonParam);
        const list = Array.isArray(data) ? data : [];
        setTeams(list);

        // Pre-fetch squads for all teams
        const squadMap: { [teamId: number]: TeamSquadMember[] } = {};
        await Promise.all(
          list.map(async (t) => {
            try {
              const sq = await teamApi.getTeamSquad(t.id);
              squadMap[t.id] = Array.isArray(sq) ? sq : [];
            } catch {
              squadMap[t.id] = [];
            }
          })
        );
        setAllSquads(squadMap);
      } catch (e) {
        console.error('Failed to fetch teams', e);
        setTeams([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTeamsAndSquads();
  }, [selectedSeasonId]);

  const handleViewSquad = async (team: Team) => {
    setSelectedTeam(team);
    const existing = allSquads[team.id];
    if (existing) {
      setSquad(existing);
      setIsSquadModalOpen(true);
    } else {
      try {
        const data = await teamApi.getTeamSquad(team.id);
        setSquad(Array.isArray(data) ? data : []);
        setIsSquadModalOpen(true);
      } catch (e) {
        console.error(e);
        setSquad([]);
      }
    }
  };

  // Open Direct Add Player Modal
  const openDirectAddModal = (team: Team) => {
    setTargetTeamForDirectAdd(team);
    setSelectedPlayerForDirectAdd(null);
    setSearchPlayerQuery('');
    setDirectAddError(null);
    setDirectAddSuccess(null);
    setDirectPrice(20000000);
    setDeductFromPurse(true);
    setIsDirectAddModalOpen(true);
    loadAvailablePlayers(team.id);
  };

  // Load available players for direct signing (excluding players already signed in this tournament/season)
  const loadAvailablePlayers = async (teamId: number, search?: string) => {
    setIsLoadingAvailablePlayers(true);
    try {
      const data = await teamApi.getAvailablePlayers(teamId, search);
      setAvailablePlayers(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed loading available players', err);
      setAvailablePlayers([]);
    } finally {
      setIsLoadingAvailablePlayers(false);
    }
  };

  const handleSelectPlayerForDirectAdd = (player: any) => {
    setSelectedPlayerForDirectAdd(player);
    setDirectPrice(player.basePrice || 20000000);
    setDirectAddError(null);
  };

  const handleDirectAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetTeamForDirectAdd || !selectedPlayerForDirectAdd) return;

    setIsSubmittingDirectAdd(true);
    setDirectAddError(null);
    setDirectAddSuccess(null);

    try {
      await teamApi.directAddSquadPlayer(targetTeamForDirectAdd.id, {
        playerId: selectedPlayerForDirectAdd.id,
        boughtPrice: Number(directPrice) || 0,
        deductFromPurse: deductFromPurse,
        reason: 'Direct tournament franchise signing without auction floor'
      });

      setDirectAddSuccess(`Signed ${selectedPlayerForDirectAdd.displayName || selectedPlayerForDirectAdd.firstName} directly to ${targetTeamForDirectAdd.teamName}!`);

      // Refresh squad for target team
      const updatedSquad = await teamApi.getTeamSquad(targetTeamForDirectAdd.id);
      const sqList = Array.isArray(updatedSquad) ? updatedSquad : [];
      setAllSquads(prev => ({ ...prev, [targetTeamForDirectAdd.id]: sqList }));
      if (selectedTeam?.id === targetTeamForDirectAdd.id) {
        setSquad(sqList);
      }

      // Refresh teams list to update purse and counts
      const seasonParam = selectedSeasonId === 'all' ? undefined : Number(selectedSeasonId);
      const updatedTeams = await teamApi.getTeams(seasonParam);
      setTeams(Array.isArray(updatedTeams) ? updatedTeams : []);

      // Reload available pool
      await loadAvailablePlayers(targetTeamForDirectAdd.id, searchPlayerQuery);
      setSelectedPlayerForDirectAdd(null);

      setTimeout(() => {
        setIsDirectAddModalOpen(false);
        setDirectAddSuccess(null);
      }, 1400);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to directly sign player.';
      setDirectAddError(msg);
    } finally {
      setIsSubmittingDirectAdd(false);
    }
  };

  const handleRemoveSquadMember = async (squadMemberId: number, memberName: string) => {
    if (!selectedTeam) return;
    if (!window.confirm(`Are you sure you want to release ${memberName} from the squad?`)) return;
    try {
      await teamApi.removeSquadMember(squadMemberId);
      const updatedSquad = await teamApi.getTeamSquad(selectedTeam.id);
      const sqList = Array.isArray(updatedSquad) ? updatedSquad : [];
      setSquad(sqList);
      setAllSquads(prev => ({ ...prev, [selectedTeam.id]: sqList }));

      const seasonParam = selectedSeasonId === 'all' ? undefined : Number(selectedSeasonId);
      const updatedTeams = await teamApi.getTeams(seasonParam);
      setTeams(Array.isArray(updatedTeams) ? updatedTeams : []);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to release squad member');
    }
  };

  const filteredTeams = activeTabTeamId === 'all' 
    ? teams 
    : teams.filter(t => t.id === activeTabTeamId);

  const currentSeasonObj = seasons.find(s => s.id === selectedSeasonId);

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Franchise Hub & Squad Gallery"
        subtitle="Explore all league franchises, active rosters, purse balances, and manage team signings"
        badge={hasAdminPrivileges ? "ADMIN & FRANCHISE HUB" : (isTeamManager ? "MY FRANCHISE & ROSTERS" : "LEAGUE FRANCHISES")}
      >
        <div className="flex items-center space-x-3">
          {hasAdminPrivileges ? (
            <Link
              to="/admin/teams"
              className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 transition flex items-center space-x-1.5 shadow-lg shadow-amber-500/20 active:scale-95 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Franchise</span>
            </Link>
          ) : (
            <Link
              to="/register-franchise"
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/40 transition flex items-center space-x-1.5 shadow-sm"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Apply for Franchise</span>
            </Link>
          )}
          <div className="flex items-center space-x-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
                viewMode === 'cards'
                  ? 'bg-amber-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Franchise Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('rosters')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
                viewMode === 'rosters'
                  ? 'bg-amber-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>All Teams Roster</span>
            </button>
          </div>
        </div>
      </PageHeader>

      {/* View-Only or Admin/Franchise Management Bar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/70 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              SELECT LEAGUE / TOURNAMENT
            </div>
            <div className="text-sm font-extrabold text-white">
              {currentSeasonObj ? `${currentSeasonObj.name} (${currentSeasonObj.code || (currentSeasonObj.startDate ? new Date(currentSeasonObj.startDate).getFullYear() : '')})` : 'All Registered Tournaments'}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3 flex-wrap gap-2">
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-400 font-mono">League:</span>
            <select
              value={selectedSeasonId}
              onChange={(e) => {
                const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
                setSelectedSeasonId(val);
                setActiveTabTeamId('all');
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-amber-300 font-bold font-mono focus:outline-none focus:border-amber-500"
            >
              <option value="all">🌐 All Leagues & Tournaments</option>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  🏆 {s.name} ({s.code || (s.startDate ? new Date(s.startDate).getFullYear() : '')})
                </option>
              ))}
            </select>
          </div>

          <div className={`flex items-center space-x-1.5 px-3 py-1 rounded-xl text-xs font-mono border ${
            hasAdminPrivileges 
              ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' 
              : isTeamManager 
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
          }`}>
            {hasAdminPrivileges ? (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>ADMIN SQUAD CONTROLS</span>
              </>
            ) : isTeamManager ? (
              <>
                <Shield className="w-3.5 h-3.5" />
                <span>FRANCHISE MANAGER MODE</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>SPECTATOR / VIEW ONLY</span>
              </>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-400 font-mono text-xs flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
          <span>Loading League Franchises & Rosters...</span>
        </div>
      ) : teams.length === 0 ? (
        <div className="glass-panel p-12 rounded-3xl border border-slate-800 bg-slate-900/60 text-center max-w-md mx-auto space-y-4">
          <Users className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white font-display">No Franchises Found</h3>
          <p className="text-xs text-slate-400">
            There are no registered franchises in this league yet.
          </p>
          {hasAdminPrivileges && (
            <Link
              to="/admin/teams"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-xs shadow-lg shadow-amber-500/25 transition active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Franchise</span>
            </Link>
          )}
        </div>
      ) : viewMode === 'cards' ? (
        /* View Mode: Cards Overview */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {teams.map((team) => {
            const teamSquad = allSquads[team.id] || [];
            const isMyTeam = user?.teamId === team.id || (Boolean(user?.teamName && team.teamName) && (user!.teamName || '').toLowerCase() === (team.teamName || '').toLowerCase());
            const userCanManage = canManageTeam(team);

            return (
              <div
                key={team.id}
                className={`glass-panel rounded-3xl p-6 border bg-slate-900/60 flex flex-col justify-between hover:border-amber-500/40 transition group shadow-xl relative overflow-hidden ${
                  isMyTeam ? 'border-emerald-500/50 shadow-emerald-500/10 ring-1 ring-emerald-500/30' : 'border-slate-800'
                }`}
              >
                {/* Team accent border top */}
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                />

                <div>
                  {/* Header Badge */}
                  <div className="flex items-center justify-between mb-4 mt-1">
                    <span
                      className="px-3 py-1 rounded-xl text-xs font-black text-black font-mono shadow-lg"
                      style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                    >
                      {team.shortCode || (team.teamName || 'TM').slice(0, 3)}
                    </span>
                    {isMyTeam ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono text-[10px] font-bold">
                        ⭐ YOUR TEAM
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 font-mono">
                        {team.homeCity || 'India'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-3 mb-2">
                    {team.logo ? (
                      <img
                        src={team.logo}
                        alt=""
                        className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : null}
                    <div>
                      <h3 className="text-lg font-black text-white font-display leading-tight">{team.teamName}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Owner: <strong className="text-slate-200">{team.ownerName || 'Board'}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Stats Box */}
                  <div className="mt-4 p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-mono">Remaining Purse:</span>
                      <span className="font-extrabold text-emerald-400 font-mono text-sm">
                        {formatCurrency(team.currentPurse)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-mono">Spent Amount:</span>
                      <span className="text-slate-300 font-mono">{formatCurrency(team.spentAmount)}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>Squad: <strong className="text-white">{teamSquad.length ?? team.playersBoughtCount ?? 0}/{team.maxSquadSize}</strong></span>
                      <span>✈️ Overseas: <strong className="text-amber-400">{teamSquad.filter(s => s.isOverseas).length}/{team.maxForeignPlayers}</strong></span>
                    </div>
                  </div>

                  {/* Quick Player Badges Preview */}
                  {teamSquad.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-800/60">
                      <div className="text-[10px] text-slate-400 font-mono mb-2 uppercase">Signed Players ({teamSquad.length}):</div>
                      <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                        {teamSquad.map((p) => (
                          <div key={p.id} className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-slate-950/80 border border-slate-800">
                            <span className="font-bold text-white truncate flex items-center space-x-1">
                              <span>{p.playerName}</span>
                              {p.isCaptain && <span className="text-[9px] px-1 bg-amber-500 text-black font-black rounded">C</span>}
                            </span>
                            <span className="text-amber-400 font-mono text-[11px] shrink-0 ml-2 font-bold">{formatCurrency(p.boughtPrice)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-6 space-y-2">
                  {/* DIRECT ADD PLAYER (WITHOUT AUCTION) BUTTON */}
                  {userCanManage && (
                    <button
                      type="button"
                      onClick={() => openDirectAddModal(team)}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-500/20 cursor-pointer active:scale-95"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>+ Add Player (Without Auction)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleViewSquad(team)}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider transition flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <span>Inspect Full Squad ({teamSquad.length ?? team.playersBoughtCount ?? 0})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* View Mode: All Teams Full Squad Rosters */
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-2 flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Filter player across all teams in this league..."
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            {/* Team Filter Pills */}
            <div className="flex items-center space-x-1.5 flex-wrap gap-1.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setActiveTabTeamId('all')}
                className={`px-3 py-1.5 rounded-xl font-bold transition border ${
                  activeTabTeamId === 'all'
                    ? 'bg-amber-500 text-black border-amber-400 font-extrabold'
                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                All Franchises ({teams.length})
              </button>
              {teams.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTabTeamId(t.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition border ${
                    activeTabTeamId === t.id
                      ? 'bg-amber-500 text-black border-amber-400 font-extrabold'
                      : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {t.teamName} ({(allSquads[t.id] || []).length})
                </button>
              ))}
            </div>
          </div>

          {/* Team Squad Sections */}
          <div className="space-y-6">
            {filteredTeams.map((team) => {
              const fullSquad = allSquads[team.id] || [];
              const filteredSquad = playerSearch
                ? fullSquad.filter(p => (p.playerName || '').toLowerCase().includes(playerSearch.toLowerCase()) || (p.country || '').toLowerCase().includes(playerSearch.toLowerCase()))
                : fullSquad;
              const userCanManage = canManageTeam(team);

              return (
                <div key={team.id} className="glass-panel rounded-3xl p-6 border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
                  {/* Franchise Banner */}
                  <div className="flex flex-wrap items-center justify-between pb-4 border-b border-slate-800 gap-4">
                    <div className="flex items-center space-x-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs text-black font-mono shadow-md"
                        style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                      >
                        {team.shortCode || (team.teamName || 'TM').slice(0, 3)}
                      </div>
                      <div>
                        <h3 className="text-lg font-black text-white font-display">{team.teamName}</h3>
                        <p className="text-xs text-slate-400 font-mono">Owner: {team.ownerName || 'Board'}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 flex-wrap gap-2">
                      <div className="flex items-center space-x-4 text-xs font-mono">
                        <div>
                          <span className="text-slate-400">Purse Left: </span>
                          <strong className="text-emerald-400 text-sm">{formatCurrency(team.currentPurse)}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Spent: </span>
                          <strong className="text-slate-200">{formatCurrency(team.spentAmount)}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Squad: </span>
                          <strong className="text-white">{fullSquad.length ?? team.playersBoughtCount ?? 0}/{team.maxSquadSize}</strong>
                        </div>
                      </div>

                      {userCanManage && (
                        <button
                          type="button"
                          onClick={() => openDirectAddModal(team)}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center space-x-1.5 shadow-md shadow-emerald-500/20 cursor-pointer active:scale-95"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>+ Add Player (Without Auction)</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Players Grid */}
                  {filteredSquad.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {filteredSquad.map((player) => (
                        <div
                          key={player.id}
                          className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 hover:border-amber-500/40 transition flex items-center justify-between"
                        >
                          <div className="flex items-center space-x-3 overflow-hidden">
                            <img
                              src={player.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80'}
                              alt={player.playerName}
                              className="w-11 h-11 rounded-xl object-cover border border-slate-700 shrink-0"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80';
                              }}
                            />
                            <div className="overflow-hidden">
                              <div className="font-bold text-white text-xs flex items-center space-x-1.5 truncate">
                                <span>{player.playerName}</span>
                                {player.isCaptain && <span className="px-1.5 py-0.2 rounded bg-amber-500 text-black font-black text-[9px]">C</span>}
                                {player.isViceCaptain && <span className="px-1.5 py-0.2 rounded bg-slate-700 text-white font-black text-[9px]">VC</span>}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {formatPlayerType(player.playerType)} • {player.country} {player.isOverseas && <span className="text-amber-400 font-bold">• (O)</span>}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <div className="text-right font-mono shrink-0 ml-2">
                              <div className="text-xs font-bold text-amber-400">{formatCurrency(player.boughtPrice)}</div>
                              <div className="text-[9px] text-slate-500">
                                {player.isRetained ? 'Retained' : (player.auctionId ? 'Auction Buy' : 'Direct Signed')}
                              </div>
                            </div>
                            {userCanManage && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSquadMember(player.id, player.playerName)}
                                className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-rose-500/20 hover:border-rose-500/40 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                                title={`Release ${player.playerName}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-slate-500 text-xs text-center font-mono">
                      {playerSearch ? 'No matching players found for this franchise.' : 'No players signed to this franchise squad yet.'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Squad Inspection Modal */}
      <Modal
        isOpen={isSquadModalOpen}
        onClose={() => setIsSquadModalOpen(false)}
        title={`${selectedTeam?.teamName} Official Squad (${squad.length})`}
        subtitle="Complete roster of acquired, retained, and direct signed cricketers"
        maxWidth="2xl"
      >
        <div className="space-y-4">
          {selectedTeam && canManageTeam(selectedTeam) && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-slate-900 border border-emerald-500/30 flex items-center justify-between shadow-md">
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-emerald-400" />
                  <span>Direct Squad Additions (Without Auction)</span>
                </span>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                  Sign available talent directly to this squad without waiting for auction floor
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsSquadModalOpen(false);
                  openDirectAddModal(selectedTeam);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-emerald-500/20 cursor-pointer active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Direct Add</span>
              </button>
            </div>
          )}

          <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
            {squad.length > 0 ? (
              squad.map((player) => (
                <div
                  key={player.id}
                  className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center space-x-3">
                    <img
                      src={player.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80'}
                      alt={player.playerName}
                      className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80';
                      }}
                    />
                    <div>
                      <div className="font-bold text-white flex items-center space-x-1.5">
                        <span>{player.playerName}</span>
                        {player.isCaptain && <span className="px-1.5 py-0.2 rounded bg-amber-500 text-black font-black text-[9px]">C</span>}
                        {player.isViceCaptain && <span className="px-1.5 py-0.2 rounded bg-slate-700 text-white font-black text-[9px]">VC</span>}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {formatPlayerType(player.playerType)} • {player.country} {player.isOverseas && <span className="text-amber-400 font-bold">• (O)</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="text-right font-mono">
                      <div className="text-sm font-bold text-amber-400">{formatCurrency(player.boughtPrice)}</div>
                      <div className="text-[9px] text-slate-500 font-bold">
                        {player.isRetained ? 'Retained' : (player.auctionId ? 'Auction Buy' : 'Direct Signed')}
                      </div>
                    </div>
                    {selectedTeam && canManageTeam(selectedTeam) && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSquadMember(player.id, player.playerName)}
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-rose-500/20 hover:border-rose-500/40 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                        title={`Release ${player.playerName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-xs text-slate-500 font-mono">
                No players added to this squad yet.
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* DIRECT ADD PLAYER (WITHOUT AUCTION) MODAL                                */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isDirectAddModalOpen}
        onClose={() => setIsDirectAddModalOpen(false)}
        title={`Direct Sign Player: ${targetTeamForDirectAdd?.teamName || 'Franchise'}`}
        subtitle={`Add an available player directly to this squad without waiting for auction floor`}
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs">
          {directAddError && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{directAddError}</span>
            </div>
          )}

          {directAddSuccess && (
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{directAddSuccess}</span>
            </div>
          )}

          {/* Search Available Unsigned Players */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Search Available Pool (Unsigned Players)</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by player name or country..."
                value={searchPlayerQuery}
                onChange={(e) => setSearchPlayerQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              Note: Players already signed to any franchise in this tournament/season cannot be selected a second time.
            </p>
          </div>

          {/* Available Players List Container */}
          <div className="max-h-[220px] overflow-y-auto space-y-1.5 pr-1 border border-slate-800 rounded-xl p-2 bg-slate-950/50">
            {isLoadingAvailablePlayers ? (
              <div className="text-center py-6 text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Checking available players...</span>
              </div>
            ) : filteredAvailablePlayers.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs">
                No eligible unassigned players found matching your query.
              </div>
            ) : (
              filteredAvailablePlayers.map((p) => {
                const isSelected = selectedPlayerForDirectAdd?.id === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => handleSelectPlayerForDirectAdd(p)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-md'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-950 border border-slate-700 shrink-0">
                        <img
                          src={p.profileImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80'}
                          alt={p.displayName || p.firstName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <div className="font-bold text-xs text-white flex items-center gap-1.5">
                          <span>{p.displayName || `${p.firstName} ${p.lastName}`}</span>
                          {p.isOverseas && <span className="text-[9px] px-1 py-0.2 bg-amber-500/20 text-amber-300 rounded font-mono font-bold">OS</span>}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {formatPlayerType(p.playerType)} • {p.country || 'India'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-amber-400">
                        {formatCurrency(p.basePrice || 20000000)}
                      </div>
                      <span className={`text-[10px] font-bold ${isSelected ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {isSelected ? '✓ SELECTED' : 'Click to select'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Form when a player is selected */}
          {selectedPlayerForDirectAdd && (
            <form onSubmit={handleDirectAddSubmit} className="space-y-3 pt-2 border-t border-slate-800">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between">
                <div>
                  <div className="text-slate-400 text-[10px] uppercase font-mono">Signing Target:</div>
                  <div className="text-sm font-bold text-white">{selectedPlayerForDirectAdd.displayName || selectedPlayerForDirectAdd.firstName}</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-400 text-[10px] uppercase font-mono">Role:</div>
                  <div className="text-xs font-bold text-emerald-400">{formatPlayerType(selectedPlayerForDirectAdd.playerType)}</div>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Contract / Acquisition Price (₹)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-mono">₹</span>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={directPrice}
                    onChange={(e) => setDirectPrice(Number(e.target.value))}
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
                <div className="text-[10px] text-slate-400 mt-1 font-mono">
                  Equivalent: {formatCurrency(directPrice)} • Available Purse: {formatCurrency(targetTeamForDirectAdd?.currentPurse || 0)}
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="deductPurseCheck"
                  checked={deductFromPurse}
                  onChange={(e) => setDeductFromPurse(e.target.checked)}
                  className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-400 h-4 w-4"
                />
                <label htmlFor="deductPurseCheck" className="text-slate-300 font-medium cursor-pointer">
                  Deduct signing fee from Franchise Purse
                </label>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsDirectAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDirectAdd}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold uppercase tracking-wider shadow-lg shadow-emerald-500/20 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {isSubmittingDirectAdd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmittingDirectAdd ? 'Signing to Squad...' : 'Confirm Direct Signing'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
};
