import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../contexts/AuthContext';
import { teamApi } from '../../api/teamApi';
import { Team, TeamSquadMember, PlayerType } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { 
  Award, 
  Shield, 
  Users, 
  CheckCircle, 
  UserPlus, 
  Search, 
  Trash2, 
  AlertCircle, 
  CheckCircle2, 
  Coins, 
  DollarSign, 
  Sparkles,
  Loader2
} from 'lucide-react';

export const SquadManagement: React.FC = () => {
  const { user, hasAdminPrivileges } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTeamId = searchParams.get('teamId') ? parseInt(searchParams.get('teamId')!) : null;

  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(
    !hasAdminPrivileges && user?.teamId ? user.teamId : (queryTeamId || user?.teamId || null)
  );
  const [squad, setSquad] = useState<TeamSquadMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Leadership Assignment Modal State
  const [isCaptainModalOpen, setIsCaptainModalOpen] = useState(false);
  const [selectedCaptain, setSelectedCaptain] = useState<number | undefined>(undefined);
  const [selectedViceCaptain, setSelectedViceCaptain] = useState<number | undefined>(undefined);

  // Direct Player Addition (Without Auction) Modal State
  const [isDirectAddModalOpen, setIsDirectAddModalOpen] = useState(false);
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

  // Sync with searchParams (Admins only, Franchise Manager is locked strictly to their own team)
  useEffect(() => {
    if (!hasAdminPrivileges && user?.teamId) {
      if (selectedTeamId !== user.teamId) {
        setSelectedTeamId(user.teamId);
      }
      return;
    }
    if (queryTeamId && queryTeamId !== selectedTeamId) {
      setSelectedTeamId(queryTeamId);
    }
  }, [queryTeamId, hasAdminPrivileges, user?.teamId]);

  const handleSelectTeam = (id: number) => {
    if (!hasAdminPrivileges && user?.teamId && id !== user.teamId) return;
    setSelectedTeamId(id);
    setSearchParams({ teamId: String(id) });
  };

  // Fetch active teams with permission restrictions
  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const data = await teamApi.getTeams();
        const allTeams = Array.isArray(data) ? data : [];
        const list = !hasAdminPrivileges && user?.teamId
          ? allTeams.filter(t => t.id === user.teamId)
          : allTeams;

        setTeams(list);
        const defaultId = !hasAdminPrivileges && user?.teamId
          ? user.teamId
          : (queryTeamId || (user?.teamId && list.some(t => t.id === user.teamId) ? user.teamId : (list[0]?.id || null)));
        setSelectedTeamId(defaultId);
      } catch (e) {
        console.error('Failed fetching teams for squad management', e);
      }
    };
    fetchTeams();
  }, [user?.teamId, hasAdminPrivileges]);

  const fetchSquad = async () => {
    if (!selectedTeamId) return;
    setLoading(true);
    try {
      const data = await teamApi.getTeamSquad(selectedTeamId);
      setSquad(Array.isArray(data) ? data : []);
      const cap = data.find((p) => p.isCaptain);
      const vc = data.find((p) => p.isViceCaptain);
      setSelectedCaptain(cap?.playerId);
      setSelectedViceCaptain(vc?.playerId);
    } catch (e) {
      console.error(e);
      setSquad([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSquad();
  }, [selectedTeamId]);

  const activeTeam = teams.find(t => t.id === selectedTeamId);

  // Load available players for direct signing (excluding any player already signed in this season)
  const loadAvailablePlayers = async (search?: string) => {
    if (!selectedTeamId) return;
    setIsLoadingAvailablePlayers(true);
    try {
      const data = await teamApi.getAvailablePlayers(selectedTeamId, search);
      setAvailablePlayers(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed loading available players', err);
    } finally {
      setIsLoadingAvailablePlayers(false);
    }
  };

  const handleSelectPlayerForDirectAdd = (player: any) => {
    setSelectedPlayerForDirectAdd(player);
    setDirectPrice(player.basePrice || 20000000);
    setDirectAddError(null);
  };

  const handleDirectAddPlayerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId || !selectedPlayerForDirectAdd) return;

    setIsSubmittingDirectAdd(true);
    setDirectAddError(null);
    setDirectAddSuccess(null);

    try {
      await teamApi.directAddSquadPlayer(selectedTeamId, {
        playerId: selectedPlayerForDirectAdd.id,
        boughtPrice: Number(directPrice) || 0,
        deductFromPurse,
        reason: 'Direct Franchise Squad Signing'
      });

      setDirectAddSuccess(`Successfully signed ${selectedPlayerForDirectAdd.displayName || selectedPlayerForDirectAdd.firstName} directly to the squad!`);
      
      setTimeout(() => {
        setIsDirectAddModalOpen(false);
        setSelectedPlayerForDirectAdd(null);
        setDirectAddSuccess(null);
        fetchSquad();
        // Refresh team info / purse
        teamApi.getTeams().then(allTeams => {
          const list = Array.isArray(allTeams) ? allTeams : [];
          setTeams(!hasAdminPrivileges && user?.teamId ? list.filter(t => t.id === user.teamId) : list);
        });
      }, 1200);
    } catch (err: any) {
      setDirectAddError(err.response?.data?.message || err.message || 'Failed to sign player directly.');
    } finally {
      setIsSubmittingDirectAdd(false);
    }
  };

  const handleRemoveMember = async (squadMemberId: number, playerName: string) => {
    if (!window.confirm(`Are you sure you want to release ${playerName} from the squad? If this was a paid signing, the purse amount will be refunded.`)) {
      return;
    }
    try {
      await teamApi.removeSquadMember(squadMemberId);
      fetchSquad();
      teamApi.getTeams().then(allTeams => {
        const list = Array.isArray(allTeams) ? allTeams : [];
        setTeams(!hasAdminPrivileges && user?.teamId ? list.filter(t => t.id === user.teamId) : list);
      });
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Failed to release player.');
    }
  };

  const handleSaveCaptaincy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId) return;
    try {
      await teamApi.assignCaptaincy(selectedTeamId, {
        captainPlayerId: selectedCaptain,
        viceCaptainPlayerId: selectedViceCaptain
      });
      setIsCaptainModalOpen(false);
      fetchSquad();
    } catch (err) {
      console.error(err);
    }
  };

  const batsmen = squad.filter((p) => p.playerType === PlayerType.Batsman);
  const bowlers = squad.filter((p) => p.playerType === PlayerType.Bowler);
  const allRounders = squad.filter((p) => p.playerType === PlayerType.AllRounder);
  const keepers = squad.filter((p) => p.playerType === PlayerType.WicketKeeper);

  const canManageActiveTeam = hasAdminPrivileges || (user?.teamId === selectedTeamId);

  const renderSection = (title: string, list: TeamSquadMember[], emoji: string) => (
    <div className="space-y-3">
      <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 font-mono uppercase">
        <span>{emoji}</span>
        <span>{title} ({list.length})</span>
      </div>
      {list.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {list.map((member) => (
            <div
              key={member.id}
              className="p-3.5 rounded-2xl glass-panel bg-slate-900/60 border border-slate-800 flex items-center justify-between hover:border-amber-500/30 transition shadow-md group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-950 border border-slate-700 shrink-0">
                  <img
                    src={member.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80'}
                    alt={member.playerName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80';
                    }}
                  />
                </div>

                <div>
                  <div className="font-bold text-white text-xs flex items-center space-x-1.5">
                    <span>{member.playerName}</span>
                    {member.isCaptain && <span className="px-1.5 py-0.2 rounded bg-amber-500 text-black font-black text-[9px]">C</span>}
                    {member.isViceCaptain && <span className="px-1.5 py-0.2 rounded bg-slate-700 text-white font-black text-[9px]">VC</span>}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {member.country} {member.isOverseas && <span className="text-amber-400 font-bold">• (O)</span>}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <div className="text-right font-mono">
                  <div className="text-xs font-bold text-amber-400">{formatCurrency(member.boughtPrice)}</div>
                  <div className="text-[9px] text-slate-500">
                    {member.isRetained ? 'Retained' : member.boughtPrice > 0 ? 'Auction Buy' : 'Direct Add'}
                  </div>
                </div>

                {canManageActiveTeam && (
                  <button
                    type="button"
                    title={`Release ${member.playerName} from squad`}
                    onClick={() => handleRemoveMember(member.id, member.playerName)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-slate-950/40 border border-dashed border-slate-800 text-slate-500 text-xs text-center">
          No {title.toLowerCase()} in this squad yet.
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Official Squad Roster"
        subtitle="Manage assigned franchise players, direct squad additions, positional balance, and team leadership"
        badge={activeTeam ? `${activeTeam.teamName.toUpperCase()} (${squad.length})` : `SQUAD: ${squad.length}`}
      >
        <div className="flex items-center space-x-2">
          {/* 1. Direct Add Player (Without Auction) Button */}
          {canManageActiveTeam && (
            <button
              type="button"
              onClick={() => {
                setIsDirectAddModalOpen(true);
                setSelectedPlayerForDirectAdd(null);
                setDirectAddError(null);
                setDirectAddSuccess(null);
                setSearchPlayerQuery('');
                loadAvailablePlayers();
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center space-x-2 transition shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Direct Sign Player</span>
            </button>
          )}

          {/* 2. Assign Leadership Button */}
          <button
            disabled={squad.length === 0}
            onClick={() => setIsCaptainModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center space-x-2 transition shadow-lg shadow-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Award className="w-4 h-4" />
            <span>Assign Captaincy</span>
          </button>
        </div>
      </PageHeader>

      {/* Franchise Switcher Bar (Admins Only - Franchise Manager is locked strictly to their own franchise) */}
      {hasAdminPrivileges && teams.length > 1 && (
        <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-slate-300 font-mono">SELECT FRANCHISE (ADMIN VIEW):</span>
          </div>

          <div className="flex items-center space-x-2 flex-wrap gap-2">
            {teams.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTeam(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold font-mono transition flex items-center space-x-1.5 border ${
                  selectedTeamId === t.id
                    ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20 font-extrabold'
                    : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-amber-400 hover:bg-slate-800'
                }`}
              >
                <span>{t.teamName}</span>
                <span className={`px-1.5 py-0.2 rounded text-[10px] ${selectedTeamId === t.id ? 'bg-black text-amber-400' : 'bg-slate-800 text-slate-400'}`}>
                  {t.playersBoughtCount || 0}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Selected Franchise Summary Banner */}
      {activeTeam && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm text-black font-mono shadow-md"
              style={{ backgroundColor: activeTeam.primaryColor || '#f59e0b' }}
            >
              {activeTeam.shortCode || activeTeam.teamName.slice(0, 3)}
            </div>
            <div>
              <h3 className="text-base font-black text-white font-display">{activeTeam.teamName}</h3>
              <p className="text-xs text-slate-400 font-mono">Owner: {activeTeam.ownerName || 'Franchise Board'}</p>
            </div>
          </div>

          <div className="flex items-center space-x-6 text-xs font-mono">
            <div>
              <div className="text-slate-400">REMAINING PURSE</div>
              <div className="font-extrabold text-emerald-400 text-sm">{formatCurrency(activeTeam.currentPurse)}</div>
            </div>
            <div>
              <div className="text-slate-400">INVESTED</div>
              <div className="font-extrabold text-slate-200 text-sm">{formatCurrency(activeTeam.spentAmount)}</div>
            </div>
            <div>
              <div className="text-slate-400">SQUAD SIZE</div>
              <div className="font-extrabold text-white text-sm">{squad.length} / {activeTeam.maxSquadSize}</div>
            </div>
            <div>
              <div className="text-slate-400">OVERSEAS</div>
              <div className="font-extrabold text-amber-400 text-sm">{squad.filter(s => s.isOverseas).length} / {activeTeam.maxForeignPlayers}</div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500 font-mono text-xs">
          Loading franchise squad roster...
        </div>
      ) : squad.length === 0 ? (
        <div className="text-center py-12 glass-panel rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 space-y-3">
          <Users className="w-10 h-10 text-slate-600 mx-auto" />
          <h4 className="text-sm font-bold text-white">No Players in Squad Yet</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            This franchise has not signed any players yet. You can directly add players to your team or buy them on the Live Auction Floor!
          </p>
          {canManageActiveTeam && (
            <button
              type="button"
              onClick={() => {
                setIsDirectAddModalOpen(true);
                setSelectedPlayerForDirectAdd(null);
                setDirectAddError(null);
                loadAvailablePlayers();
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center space-x-2 transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Direct Sign First Player</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {renderSection('Batsmen', batsmen, '🏏')}
          {renderSection('All-Rounders', allRounders, '⚡')}
          {renderSection('Wicket-Keepers', keepers, '🧤')}
          {renderSection('Bowlers', bowlers, '🎯')}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: DIRECT ADD PLAYER (WITHOUT AUCTION)                                */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isDirectAddModalOpen}
        onClose={() => setIsDirectAddModalOpen(false)}
        title="Direct Sign Player to Franchise"
        subtitle={`Add an available player directly to ${activeTeam?.teamName || 'your franchise'} squad without waiting for auction hammer`}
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

          {/* Search Available Players */}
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
          <div className="max-h-[200px] overflow-y-auto space-y-1.5 pr-1 border border-slate-800 rounded-xl p-2 bg-slate-950/50">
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
            <form onSubmit={handleDirectAddPlayerSubmit} className="space-y-3 pt-2 border-t border-slate-800">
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
                  Equivalent: {formatCurrency(directPrice)} • Available Purse: {formatCurrency(activeTeam?.currentPurse || 0)}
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
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDirectAdd}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold uppercase tracking-wider shadow-lg shadow-emerald-500/20 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {isSubmittingDirectAdd ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Signing to Squad...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Confirm Direct Signing</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 2: LEADERSHIP ASSIGNMENT                                            */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isCaptainModalOpen}
        onClose={() => setIsCaptainModalOpen(false)}
        title="Assign Squad Leadership"
        subtitle={`Select the official captain and vice-captain for ${activeTeam?.teamName || 'this franchise'}`}
      >
        <form onSubmit={handleSaveCaptaincy} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Franchise Captain (C)</label>
            <select
              value={selectedCaptain || ''}
              onChange={(e) => setSelectedCaptain(e.target.value ? parseInt(e.target.value) : undefined)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            >
              <option value="">-- Select Captain --</option>
              {squad.map((p) => (
                <option key={p.playerId} value={p.playerId}>
                  {p.playerName} ({formatPlayerType(p.playerType)} - {p.country})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Vice Captain (VC)</label>
            <select
              value={selectedViceCaptain || ''}
              onChange={(e) => setSelectedViceCaptain(e.target.value ? parseInt(e.target.value) : undefined)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            >
              <option value="">-- Select Vice Captain --</option>
              {squad.map((p) => (
                <option key={p.playerId} value={p.playerId}>
                  {p.playerName} ({formatPlayerType(p.playerType)} - {p.country})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsCaptainModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold uppercase tracking-wider shadow-lg shadow-amber-500/20"
            >
              Save Leadership
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
