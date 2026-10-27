import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { Team, Season, TeamSquadMember } from '../../types';
import { teamApi } from '../../api/teamApi';
import { auctionApi } from '../../api/auctionApi';
import { formatCurrency, formatPlayerType, formatBattingStyle, formatBowlingStyle } from '../../utils/formatters';
import { 
  Plus, Users, Edit2, Trash2, Coins, Shield, CheckCircle2, 
  Clock, AlertTriangle, XCircle, Check, Search, Filter, Sparkles, UserCheck,
  Upload, Image as ImageIcon, ExternalLink, Eye, Award, DollarSign
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { cricketApi } from '../../services/cricketHeroesApi';

export const TeamManagement: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [teams, setTeams] = useState<Team[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeasonFilter, setSelectedSeasonFilter] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  
  // Squad Viewer Modal State
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [squadTeam, setSquadTeam] = useState<Team | null>(null);
  const [squadMembers, setSquadMembers] = useState<TeamSquadMember[]>([]);
  const [loadingSquad, setLoadingSquad] = useState(false);
  const [squadSearchQuery, setSquadSearchQuery] = useState('');
  const [squadRoleFilter, setSquadRoleFilter] = useState<'all' | 'batsman' | 'bowler' | 'allrounder' | 'wk'>('all');
  const [syncedHeroTeamId, setSyncedHeroTeamId] = useState<number | null>(null);

  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [teamToApprove, setTeamToApprove] = useState<Team | null>(null);
  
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

  const [approveData, setApproveData] = useState({
    approvedPurse: 1000000000,
    maxSquadSize: 25,
    minSquadSize: 18,
    maxForeignPlayers: 8,
    isApproved: true
  });

  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [teamsData, seasonsData] = await Promise.all([
        teamApi.getTeams(),
        auctionApi.getSeasons()
      ]);
      setTeams(Array.isArray(teamsData) ? teamsData : []);
      setSeasons(Array.isArray(seasonsData) ? seasonsData : []);
      
      const querySeasonId = searchParams.get('seasonId');
      if (querySeasonId && querySeasonId !== 'all') {
        setSelectedSeasonFilter(Number(querySeasonId));
      }
    } catch (e) {
      console.error(e);
      setTeams([]);
      setSeasons([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const querySeasonId = searchParams.get('seasonId');
    if (querySeasonId && querySeasonId !== 'all') {
      setSelectedSeasonFilter(Number(querySeasonId));
    }
  }, [searchParams]);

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

  const handleOpenApprove = (team: Team) => {
    setTeamToApprove(team);
    setApproveData({
      approvedPurse: team.initialPurse > 0 ? team.initialPurse : 1000000000,
      maxSquadSize: team.maxSquadSize || 25,
      minSquadSize: team.minSquadSize || 18,
      maxForeignPlayers: team.maxForeignPlayers || 8,
      isApproved: true
    });
    setIsApproveModalOpen(true);
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('File size exceeds 2MB limit. Please choose a smaller image.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, logo: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTeam) {
        await teamApi.updateTeam(editingTeam.id, formData);
        setActionSuccess(`Franchise '${formData.teamName}' updated successfully.`);
      } else {
        await teamApi.createTeam(formData);
        setActionSuccess(`New franchise '${formData.teamName}' created successfully.`);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      console.error(err);
      setActionError(err.message || 'Failed to save franchise.');
    }
  };

  const handlePurseAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam) return;
    try {
      await teamApi.adjustPurse(selectedTeam.id, adjustData);
      setIsAdjustModalOpen(false);
      setActionSuccess(`Purse adjusted successfully for ${selectedTeam.teamName}.`);
      fetchData();
    } catch (err: any) {
      console.error(err);
      setActionError(err.message || 'Failed to adjust purse.');
    }
  };

  const handleConfirmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamToApprove) return;
    try {
      await teamApi.approveFranchise(teamToApprove.id, approveData);
      setIsApproveModalOpen(false);
      setActionSuccess(`✅ Franchise '${teamToApprove.teamName}' has been APPROVED and activated for the season!`);
      setTeamToApprove(null);
      fetchData();
    } catch (err: any) {
      console.error(err);
      setActionError(err.message || 'Failed to approve franchise.');
    }
  };

  const handleRejectFranchise = async (team: Team) => {
    if (window.confirm(`Are you sure you want to reject and delete the application for '${team.teamName}'?`)) {
      try {
        await teamApi.deleteTeam(team.id);
        setActionSuccess(`Franchise application for '${team.teamName}' was rejected and removed.`);
        fetchData();
      } catch (err: any) {
        console.error(err);
        setActionError(err.message || 'Failed to reject franchise.');
      }
    }
  };

  const handleOpenSquad = async (team: Team) => {
    setSquadTeam(team);
    setIsSquadModalOpen(true);
    setLoadingSquad(true);
    setSquadSearchQuery('');
    setSquadRoleFilter('all');
    setSyncedHeroTeamId(null);

    try {
      const data = await teamApi.getTeamSquad(team.id);
      setSquadMembers(Array.isArray(data) ? data : []);

      // Check if team is synced to CricketHeroes
      try {
        const heroRes = await cricketApi.getTeams({ search: team.teamName });
        const heroMatch = heroRes.data?.data?.items?.find(
          (t: any) => t.teamName.toLowerCase() === team.teamName.toLowerCase()
        );
        if (heroMatch) {
          setSyncedHeroTeamId(heroMatch.id);
        }
      } catch {
        // Non-critical
      }
    } catch (err) {
      console.error('Failed to load team squad', err);
      setSquadMembers([]);
    } finally {
      setLoadingSquad(false);
    }
  };

  const filteredSquadMembers = squadMembers.filter((m) => {
    const matchesSearch = !squadSearchQuery.trim() || 
      m.playerName.toLowerCase().includes(squadSearchQuery.toLowerCase()) ||
      (m.country && m.country.toLowerCase().includes(squadSearchQuery.toLowerCase()));

    let matchesRole = true;
    if (squadRoleFilter === 'batsman') matchesRole = m.playerType === 1;
    else if (squadRoleFilter === 'bowler') matchesRole = m.playerType === 2;
    else if (squadRoleFilter === 'allrounder') matchesRole = m.playerType === 3;
    else if (squadRoleFilter === 'wk') matchesRole = m.playerType === 4;

    return matchesSearch && matchesRole;
  });

  // Group teams into Pending vs Approved (filtered by selected season)
  const pendingTeams = teams.filter((t) => !t.status && (selectedSeasonFilter === 'all' || t.seasonId === selectedSeasonFilter));
  const activeTeams = teams.filter((t) => t.status);

  // Filtered active teams
  const filteredActiveTeams = activeTeams.filter((t) => {
    const matchesSeason = selectedSeasonFilter === 'all' || t.seasonId === selectedSeasonFilter;
    const matchesQuery = !searchQuery || 
      t.teamName.toLowerCase().includes(searchQuery.toLowerCase()) || 
      t.shortCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.ownerName && t.ownerName.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSeason && matchesQuery;
  });

  const getSeasonName = (seasonId: number) => {
    const s = seasons.find((item) => item.id === seasonId);
    return s ? `${s.name} (${s.code})` : `Season #${seasonId}`;
  };

  return (
    <div className="space-y-8 animate-in fade-in pb-12">
      <PageHeader
        title="Franchise & Team Management"
        subtitle="Review franchise applications, approve team entries, configure purse budgets and manage squad rosters"
        badge="ADMIN"
      >
        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-extrabold text-xs flex items-center space-x-2 transition shadow-lg shadow-amber-500/20 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Franchise</span>
        </button>
      </PageHeader>

      {/* Season Filter Active Notification */}
      {selectedSeasonFilter !== 'all' && (
        <div className="p-3.5 bg-blue-500/10 border border-blue-500/30 rounded-2xl flex items-center justify-between text-xs text-blue-300 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <Filter className="w-4 h-4 text-blue-400" />
            <span>Viewing Franchises for Tournament: <strong>{getSeasonName(Number(selectedSeasonFilter))}</strong></span>
          </div>
          <button 
            onClick={() => { setSelectedSeasonFilter('all'); setSearchParams({}); }}
            className="px-3 py-1 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
          >
            <span>Show All Tournaments</span>
          </button>
        </div>
      )}

      {/* Action Toast Notifications */}
      {actionSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-between animate-in slide-in-from-top-2">
          <div className="flex items-center space-x-3 text-xs font-semibold">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-400/60 hover:text-emerald-300 text-xs">✕</button>
        </div>
      )}

      {actionError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-between animate-in slide-in-from-top-2">
          <div className="flex items-center space-x-3 text-xs font-semibold">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="text-rose-400/60 hover:text-rose-300 text-xs">✕</button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. PENDING FRANCHISE APPLICATIONS / REQUESTS (ADMIN REVIEW QUEUE) */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white font-display flex items-center gap-2">
                <span>Franchise Requests & Applications</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {pendingTeams.length} Pending
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Franchises registered publicly or requesting entry into league seasons. Review and approve to unlock live bidding.
              </p>
            </div>
          </div>
        </div>

        {pendingTeams.length === 0 ? (
          <div className="glass-panel rounded-2xl p-6 border border-dashed border-slate-800 text-center space-y-2 bg-slate-900/30">
            <CheckCircle2 className="w-8 h-8 text-emerald-400/60 mx-auto" />
            <p className="text-xs text-slate-400 font-medium">All franchise registration requests have been reviewed and approved!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {pendingTeams.map((team) => (
              <div
                key={team.id}
                className="relative glass-panel rounded-2xl p-5 border-2 border-amber-500/40 bg-gradient-to-b from-amber-500/5 via-slate-900/80 to-slate-950 shadow-xl shadow-amber-500/5 flex flex-col justify-between"
              >
                <div>
                  {/* Status & Season Badges */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center border border-white/20 shadow-md shrink-0"
                        style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                      >
                        {team.logo ? (
                          <img src={team.logo} alt={team.teamName} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs font-mono font-black text-black">
                            {team.shortCode || team.teamName.slice(0, 3)}
                          </span>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white/10 text-white border border-white/20">
                        {team.shortCode}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> PENDING REVIEW
                    </span>
                  </div>

                  <h3 className="text-lg font-black text-white font-display">{team.teamName}</h3>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-300">
                    <span className="text-amber-400 font-mono text-[11px] font-bold">🏆 {getSeasonName(team.seasonId)}</span>
                  </div>

                  {/* Owner & Application Summary */}
                  <div className="mt-4 p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Owner / Manager:</span>
                      <span className="text-slate-200 font-bold">{team.ownerName || team.managerName || 'Owner'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Requested Purse:</span>
                      <span className="text-emerald-400 font-bold">{formatCurrency(team.initialPurse || 1000000000)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Squad Limit:</span>
                      <span className="text-slate-300">Max {team.maxSquadSize || 25} (✈️ {team.maxForeignPlayers || 8} Foreign)</span>
                    </div>
                  </div>
                </div>

                {/* Review & Approve Actions */}
                <div className="mt-5 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleRejectFranchise(team)}
                    className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold transition flex items-center space-x-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>

                  <button
                    onClick={() => handleOpenApprove(team)}
                    className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black font-extrabold text-xs transition shadow-lg shadow-emerald-500/20 flex items-center justify-center space-x-1.5 active:scale-95"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Review & Approve</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. APPROVED & ACTIVE FRANCHISES SECTION */}
      {/* ========================================================================= */}
      <div className="space-y-4 pt-4 border-t border-slate-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-white font-display flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-400" />
              <span>Official Active Franchises ({filteredActiveTeams.length})</span>
            </h2>
            <p className="text-xs text-slate-400">
              Teams approved to participate and place live bids in season auctions.
            </p>
          </div>

          {/* Filters & Search */}
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search team or code..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <select
              value={selectedSeasonFilter}
              onChange={(e) => setSelectedSeasonFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
            >
              <option value="all">All Seasons</option>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} - {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredActiveTeams.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 border border-dashed border-slate-800 text-center space-y-2 bg-slate-900/30">
            <p className="text-xs text-slate-400 font-medium">No active franchises found matching the filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredActiveTeams.map((team) => (
              <div
                key={team.id}
                className="glass-panel rounded-2xl p-5 border border-slate-800 bg-slate-900/60 flex flex-col justify-between hover:border-amber-500/40 transition group"
              >
                <div>
                  {/* Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center border border-white/20 shadow-md shrink-0 cursor-pointer hover:scale-105 transition"
                        style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                        onClick={() => handleOpenSquad(team)}
                        title="Click to view squad roster"
                      >
                        {team.logo ? (
                          <img src={team.logo} alt={team.teamName} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs font-mono font-black text-black">
                            {team.shortCode || team.teamName.slice(0, 3)}
                          </span>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white/10 text-white border border-white/20">
                        {team.shortCode}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      ACTIVE
                    </span>
                  </div>

                  <h3 
                    className="text-lg font-black text-white font-display leading-tight cursor-pointer hover:text-amber-400 transition"
                    onClick={() => handleOpenSquad(team)}
                    title="Click to view squad roster"
                  >
                    {team.teamName}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Owner: <strong className="text-slate-200">{team.ownerName || 'Franchise Board'}</strong>
                  </p>
                  <p className="text-[10px] text-amber-400/80 font-mono mt-0.5">
                    🏆 {getSeasonName(team.seasonId)}
                  </p>

                  {/* Purse & Squad Stats */}
                  <div className="mt-4 p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-mono">Purse Balance:</span>
                      <span className="font-bold text-emerald-400 font-mono text-sm">
                        {formatCurrency(team.currentPurse)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-mono">Initial Allocation:</span>
                      <span className="text-slate-300 font-mono">{formatCurrency(team.initialPurse)}</span>
                    </div>
                    <div 
                      className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400 cursor-pointer hover:text-amber-300 transition"
                      onClick={() => handleOpenSquad(team)}
                      title="Click to view full squad roster"
                    >
                      <span className="font-bold text-slate-200 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-amber-400" />
                        Squad: {team.totalSquadCount ?? team.playersBoughtCount ?? 0}/{team.maxSquadSize}
                      </span>
                      <span className="text-amber-400">✈️ {team.overseasCount ?? team.foreignPlayersCount ?? 0}/{team.maxForeignPlayers}</span>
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
                    <button
                      type="button"
                      onClick={() => handleOpenSquad(team)}
                      className="p-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 transition flex items-center gap-1 text-xs font-bold"
                      title={`View Squad & Players for ${team.teamName}`}
                    >
                      <Users className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="font-mono text-[10px]">
                        {team.totalSquadCount ?? team.playersBoughtCount ?? 0}
                      </span>
                    </button>
                    <button
                      onClick={() => handleRejectFranchise(team)}
                      className="p-1.5 rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-500/20 transition"
                      title={`Delete Franchise: ${team.teamName}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. REVIEW & APPROVE FRANCHISE MODAL */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isApproveModalOpen}
        onClose={() => setIsApproveModalOpen(false)}
        title={`Approve Franchise: ${teamToApprove?.teamName}`}
        subtitle="Confirm purse budget allocation and squad limits to grant live auction bidding privileges"
        maxWidth="md"
      >
        <form onSubmit={handleConfirmApprove} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5 text-xs">
            <div className="flex justify-between font-mono">
              <span className="text-slate-300">Target Season:</span>
              <span className="text-amber-400 font-bold">{teamToApprove ? getSeasonName(teamToApprove.seasonId) : ''}</span>
            </div>
            {(() => {
              const s = seasons.find(item => item.id === teamToApprove?.seasonId);
              if (!s) return null;
              return (
                <div className="flex justify-between font-mono">
                  <span className="text-slate-300">Franchise Entry Fee:</span>
                  <span className="text-amber-300 font-bold">
                    {s.franchiseRegistrationFee && s.franchiseRegistrationFee > 0
                      ? formatCurrency(s.franchiseRegistrationFee)
                      : 'Free Entry'}
                  </span>
                </div>
              );
            })()}
            <div className="flex justify-between font-mono">
              <span className="text-slate-300">Owner Name:</span>
              <span className="text-white font-bold">{teamToApprove?.ownerName || 'Franchise Owner'}</span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-slate-300">Short Code:</span>
              <span className="text-white font-bold">{teamToApprove?.shortCode}</span>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Approved Purse Budget (₹)</label>
            <input
              type="number"
              required
              value={approveData.approvedPurse}
              onChange={(e) => setApproveData({ ...approveData, approvedPurse: parseFloat(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-emerald-400 font-mono text-sm font-bold focus:border-amber-400 focus:outline-none"
            />
            <p className="text-[10px] text-slate-400 mt-1 font-mono">
              Formatted: {formatCurrency(approveData.approvedPurse)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Max Squad Size</label>
              <input
                type="number"
                required
                value={approveData.maxSquadSize}
                onChange={(e) => setApproveData({ ...approveData, maxSquadSize: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Max Overseas Players</label>
              <input
                type="number"
                required
                value={approveData.maxForeignPlayers}
                onChange={(e) => setApproveData({ ...approveData, maxForeignPlayers: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsApproveModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black font-extrabold uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-95"
            >
              Confirm & Approve Franchise
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* 4. CREATE / EDIT TEAM MODAL */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTeam ? 'Edit Franchise' : 'Create New Franchise'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Target Season / League *</label>
              <select
                value={formData.seasonId}
                onChange={(e) => {
                  const sId = Number(e.target.value);
                  const s = seasons.find(item => item.id === sId);
                  setFormData({
                    ...formData,
                    seasonId: sId,
                    initialPurse: s?.franchiseDefaultPurse || formData.initialPurse,
                    currentPurse: s?.franchiseDefaultPurse || formData.currentPurse
                  });
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none font-mono"
              >
                {seasons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} - {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Franchise Name *</label>
              <input
                type="text"
                required
                value={formData.teamName}
                onChange={(e) => setFormData({ ...formData, teamName: e.target.value })}
                placeholder="e.g. Gujarat Giants"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Short Code *</label>
              <input
                type="text"
                required
                value={formData.shortCode}
                onChange={(e) => setFormData({ ...formData, shortCode: e.target.value.toUpperCase() })}
                placeholder="GG"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Home City</label>
              <input
                type="text"
                value={formData.homeCity}
                onChange={(e) => setFormData({ ...formData, homeCity: e.target.value })}
                placeholder="Ahmedabad"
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
              <label className="block text-slate-300 font-semibold mb-1">Manager Name</label>
              <input
                type="text"
                value={formData.managerName}
                onChange={(e) => setFormData({ ...formData, managerName: e.target.value })}
                placeholder="Team Manager"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Purse Budget (₹)</label>
              <input
                type="number"
                required
                value={formData.initialPurse}
                onChange={(e) => setFormData({ ...formData, initialPurse: parseFloat(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Franchise Color</label>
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

          {/* Franchise Logo Upload Section */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-amber-400" />
                <span>Franchise Team Logo (Upload Image)</span>
              </label>
              {formData.logo && (
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, logo: '' }))}
                  className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-xl border-2 border-slate-700 overflow-hidden flex items-center justify-center shrink-0 shadow-inner"
                style={{ backgroundColor: formData.primaryColor || '#004ba0' }}
              >
                {formData.logo ? (
                  <img
                    src={formData.logo}
                    alt="Logo Preview"
                    className="w-full h-full object-cover"
                    onError={() => setFormData((prev) => ({ ...prev, logo: '' }))}
                  />
                ) : (
                  <span className="font-bold text-white text-xs">
                    {formData.shortCode || 'LOGO'}
                  </span>
                )}
              </div>

              <div className="flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 shadow-md transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Choose Image</span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp, image/svg+xml"
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />
                  </label>
                  <span className="text-[11px] text-slate-400">or enter image URL</span>
                </div>

                <input
                  type="url"
                  placeholder="https://example.com/logo.png"
                  value={formData.logo}
                  onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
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
              {editingTeam ? 'Save Franchise' : 'Create Franchise'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* 5. PURSE ADJUSTMENT MODAL */}
      {/* ========================================================================= */}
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

      {/* ========================================================================= */}
      {/* 6. FRANCHISE SQUAD & PLAYERS MODAL */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isSquadModalOpen}
        onClose={() => setIsSquadModalOpen(false)}
        title={squadTeam ? `${squadTeam.teamName} Squad` : 'Franchise Squad'}
        subtitle={squadTeam ? `Official squad roster for ${getSeasonName(squadTeam.seasonId)}` : ''}
        maxWidth="2xl"
      >
        <div className="space-y-4 text-xs">
          {/* Header Summary Banner */}
          {squadTeam && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <div
                  className="w-12 h-12 rounded-2xl overflow-hidden flex items-center justify-center border border-white/20 shadow-md shrink-0"
                  style={{ backgroundColor: squadTeam.primaryColor || '#f59e0b' }}
                >
                  {squadTeam.logo ? (
                    <img src={squadTeam.logo} alt={squadTeam.teamName} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-mono font-black text-black">
                      {squadTeam.shortCode || squadTeam.teamName.slice(0, 3)}
                    </span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-white">{squadTeam.teamName}</h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white/10 text-white border border-white/20">
                      {squadTeam.shortCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Owner: <span className="text-slate-200 font-semibold">{squadTeam.ownerName || 'Franchise Board'}</span> • City: <span className="text-slate-300">{squadTeam.homeCity || 'N/A'}</span>
                  </p>
                </div>
              </div>

              {/* Financial & Squad Stats */}
              <div className="flex items-center gap-3 bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-mono">Purse Balance</div>
                  <div className="text-xs font-mono font-bold text-emerald-400">{formatCurrency(squadTeam.currentPurse)}</div>
                </div>
                <div className="h-7 w-px bg-slate-800" />
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-mono">Squad Strength</div>
                  <div className="text-xs font-mono font-bold text-amber-400">
                    {squadMembers.length} / {squadTeam.maxSquadSize}
                  </div>
                </div>
                <div className="h-7 w-px bg-slate-800" />
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-mono">Overseas</div>
                  <div className="text-xs font-mono font-bold text-sky-400">
                    ✈️ {squadMembers.filter(m => m.isOverseas).length} / {squadTeam.maxForeignPlayers}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={squadSearchQuery}
                onChange={(e) => setSquadSearchQuery(e.target.value)}
                placeholder="Search squad players..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              {(['all', 'batsman', 'bowler', 'allrounder', 'wk'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSquadRoleFilter(role)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition ${
                    squadRoleFilter === role
                      ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                      : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {role === 'all' ? 'All Roles' : role === 'wk' ? 'Wicket Keeper' : role}
                </button>
              ))}
            </div>
          </div>

          {/* Squad Players List */}
          {loadingSquad ? (
            <div className="py-16 flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-3 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Loading franchise players...</p>
            </div>
          ) : filteredSquadMembers.length === 0 ? (
            <div className="py-12 px-6 rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 text-center space-y-2">
              <Users className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-white">
                {squadMembers.length === 0 ? 'No Players In Squad Yet' : 'No Players Match Filter'}
              </p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                {squadMembers.length === 0 
                  ? 'Players acquired in the live auction or added directly will appear here.'
                  : 'Try selecting another role or clearing the search query.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto pr-1">
              {filteredSquadMembers.map((member) => (
                <div
                  key={member.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800/90 hover:border-amber-500/30 transition flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shrink-0">
                      <img
                        src={member.profileImage || 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150'}
                        alt={member.playerName}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150';
                        }}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-white text-xs">{member.playerName}</span>
                        {member.isCaptain && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            CAPTAIN
                          </span>
                        )}
                        {member.isViceCaptain && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                            VC
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400">
                        <span className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 font-medium">
                          {formatPlayerType(member.playerType)}
                        </span>
                        <span>•</span>
                        <span>{member.battingStyle ? formatBattingStyle(member.battingStyle as any) : 'Right-Hand Bat'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 text-[10px]">
                        {member.isOverseas ? (
                          <span className="text-amber-400 font-mono">✈️ Overseas</span>
                        ) : (
                          <span className="text-emerald-400 font-mono">🇮🇳 Domestic</span>
                        )}
                        {member.isRetained && (
                          <span className="px-1 rounded bg-purple-500/20 text-purple-300 font-mono text-[9px]">
                            RETAINED
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-500 font-mono block">Bought Price</span>
                    <span className="text-xs font-mono font-bold text-amber-400">
                      {formatCurrency(member.boughtPrice)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {squadTeam && (
                <Link
                  to={`/gallery/teams?teamId=${squadTeam.id}`}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Eye className="w-3.5 h-3.5 text-amber-400" />
                  <span>Full Roster Gallery</span>
                </Link>
              )}
              {syncedHeroTeamId && (
                <Link
                  to={`/heroes/teams/${syncedHeroTeamId}`}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>View in CricketHeroes</span>
                </Link>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsSquadModalOpen(false)}
              className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
