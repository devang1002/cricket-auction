import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../contexts/AuthContext';
import { teamApi } from '../../api/teamApi';
import { auctionApi } from '../../api/auctionApi';
import { Team, TeamSquadMember, TeamPurseTransaction, Season } from '../../types';
import { formatCurrency, formatPlayerType, formatDate } from '../../utils/formatters';
import { 
  Coins, Users, Shield, Award, TrendingUp, DollarSign, Globe, 
  Star, Clock, CheckCircle2, AlertCircle, Plus, Sparkles, Send 
} from 'lucide-react';

export const TeamDashboard: React.FC = () => {
  const { user, hasAdminPrivileges } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTeamId = searchParams.get('teamId') ? parseInt(searchParams.get('teamId')!) : null;

  const [teams, setTeams] = useState<Team[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(
    !hasAdminPrivileges && user?.teamId ? user.teamId : (queryTeamId || user?.teamId || null)
  );
  const [team, setTeam] = useState<Team | null>(null);
  const [squad, setSquad] = useState<TeamSquadMember[]>([]);
  const [transactions, setTransactions] = useState<TeamPurseTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Apply for Season Modal
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [applySeasonId, setApplySeasonId] = useState<number>(1);
  const [requestedPurse, setRequestedPurse] = useState<number>(1000000000);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [isSubmittingApply, setIsSubmittingApply] = useState(false);

  // Sync with searchParams (Admins only, franchise is locked to their teamId)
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

  // Fetch all teams & seasons
  useEffect(() => {
    const fetchBaseData = async () => {
      try {
        const [teamsData, seasonsData] = await Promise.all([
          teamApi.getTeams(),
          auctionApi.getSeasons()
        ]);
        const allTeams = Array.isArray(teamsData) ? teamsData : [];
        const list = !hasAdminPrivileges && user?.teamId
          ? allTeams.filter(t => t.id === user.teamId)
          : allTeams;

        setTeams(list);
        setSeasons(Array.isArray(seasonsData) ? seasonsData : []);

        if (Array.isArray(seasonsData) && seasonsData.length > 0) {
          setApplySeasonId(seasonsData[0].id);
        }

        const effectiveId = !hasAdminPrivileges && user?.teamId
          ? user.teamId
          : (queryTeamId || (user?.teamId && list.some(t => t.id === user.teamId) ? user.teamId : (list[0]?.id || null)));
        setSelectedTeamId(effectiveId);
      } catch (e) {
        console.error('Failed fetching teams or seasons for dashboard', e);
      }
    };
    fetchBaseData();
  }, [user?.teamId, hasAdminPrivileges]);

  useEffect(() => {
    if (!selectedTeamId) return;
    const fetchData = async () => {
      setLoading(true);
      try {
        const [teamData, squadData, txData] = await Promise.all([
          teamApi.getTeamById(selectedTeamId),
          teamApi.getTeamSquad(selectedTeamId),
          teamApi.getTeamPurseTransactions(selectedTeamId)
        ]);
        setTeam(teamData);
        setSquad(Array.isArray(squadData) ? squadData : []);
        setTransactions(Array.isArray(txData) ? txData : []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedTeamId]);

  const handleApplyForSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;
    setIsSubmittingApply(true);
    setApplyError(null);
    setApplySuccess(null);

    try {
      await teamApi.publicRegisterFranchise({
        seasonId: applySeasonId,
        teamName: team.teamName,
        shortCode: team.shortCode,
        ownerName: team.ownerName || user?.fullName || 'Franchise Owner',
        ownerEmail: user?.email || '',
        ownerPhone: user?.phoneNumber || '',
        managerName: team.managerName || user?.fullName || 'Team Manager',
        requestedPurse: requestedPurse,
        primaryColor: team.primaryColor || '#1E40AF',
        secondaryColor: team.secondaryColor || '#F59E0B'
      });

      setApplySuccess(`Participation request for season successfully submitted! Awaiting League Admin approval.`);
      setTimeout(() => {
        setIsApplyModalOpen(false);
        setApplySuccess(null);
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      console.error(err);
      setApplyError(err.message || 'Failed to submit season application request.');
    } finally {
      setIsSubmittingApply(false);
    }
  };

  if (loading && !team) {
    return (
      <div className="p-8 text-center text-slate-500 font-mono text-xs">
        Loading franchise dashboard...
      </div>
    );
  }

  if (!team) {
    return (
      <div className="p-8 text-center text-slate-400 text-xs">
        No active franchise found. Please create or select a team in Team Management.
      </div>
    );
  }

  const captain = squad.find((s) => s.isCaptain);
  const viceCaptain = squad.find((s) => s.isViceCaptain);
  const currentSeason = seasons.find((s) => s.id === team.seasonId);

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      
      {/* Franchise Switcher Bar (Admins Only) */}
      {hasAdminPrivileges && teams.length > 1 && (
        <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-slate-300 font-mono">SELECT FRANCHISE:</span>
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

      {/* ========================================================================= */}
      {/* APPROVAL STATUS BANNER (PENDING vs ACTIVE) */}
      {/* ========================================================================= */}
      {!team.status ? (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-2 border-amber-500/40 text-amber-300 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl shadow-amber-500/5">
          <div className="flex items-start space-x-3.5">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 shrink-0 border border-amber-500/30">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white font-display flex items-center gap-2">
                <span>Franchise Application Under Review</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  PENDING LEAGUE APPROVAL
                </span>
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Your franchise application for <strong className="text-amber-400">{currentSeason ? `${currentSeason.name} (${currentSeason.code})` : 'this League Season'}</strong> is awaiting League Administrator review.
                Once approved, your full purse budget of <strong>{formatCurrency(team.initialPurse)}</strong> and live bidding access will unlock automatically.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={() => setIsApplyModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition"
            >
              Request Another Season
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center justify-between">
          <div className="flex items-center space-x-3 text-xs font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <span>
              Official Franchise Approved for <strong>{currentSeason ? currentSeason.name : 'Active Season'}</strong>. Ready for Live Auction Bidding!
            </span>
          </div>
          <button
            onClick={() => setIsApplyModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-bold border border-emerald-500/30 transition flex items-center space-x-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Join Another Season</span>
          </button>
        </div>
      )}

      {/* Franchise Spotlight Header */}
      <div className="relative rounded-3xl p-6 sm:p-8 glass-panel border border-amber-500/30 bg-slate-900/80 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-5">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center font-black text-2xl text-black font-mono shadow-2xl shrink-0 overflow-hidden border border-white/10"
            style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
          >
            {team.logo ? (
              <img
                src={team.logo}
                alt={team.teamName}
                className="w-full h-full object-cover"
                onError={(e) => { (e.target as any).style.display = 'none'; }}
              />
            ) : (
              <span>{team.shortCode || team.teamName.slice(0, 3)}</span>
            )}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono border ${
                team.status 
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}>
                {team.status ? 'APPROVED FRANCHISE' : 'PENDING APPROVAL'}
              </span>
              <span className="text-xs text-slate-400">{team.homeCity || 'India'}</span>
              {currentSeason && (
                <span className="text-xs text-amber-400 font-mono font-bold">
                  • 🏆 {currentSeason.name}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white font-display mt-1">
              {team.teamName}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Manager: <strong className="text-slate-200">{team.managerName || user?.fullName}</strong> • Owner: <strong className="text-slate-200">{team.ownerName || 'Franchise Board'}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 flex-wrap gap-2">
          <Link
            to="/auction/1"
            className={`px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-lg transition active:scale-95 flex items-center space-x-2 ${
              team.status
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black shadow-amber-500/20'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            <span>{team.status ? 'Enter Live Bidding Floor' : 'View Auction Floor'}</span>
          </Link>
          <Link
            to={`/admin/teams?teamId=${team.id}`}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs border border-amber-500/30 transition flex items-center space-x-1.5"
          >
            <span>✏️ Edit Logo & Franchise</span>
          </Link>
          <Link
            to="/team/squad"
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 transition"
          >
            Manage Squad
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Remaining Purse"
          value={formatCurrency(team.currentPurse)}
          subtitle={`From ${formatCurrency(team.initialPurse)} initial`}
          icon={Coins}
          color="emerald"
        />
        <StatCard
          title="Spent Amount"
          value={formatCurrency(team.spentAmount)}
          subtitle="Auction & Retentions total"
          icon={DollarSign}
          color="amber"
        />
        <StatCard
          title="Squad Strength"
          value={`${team.playersBoughtCount || 0} / ${team.maxSquadSize || 25}`}
          subtitle={`Min: ${team.minSquadSize || 18} required`}
          icon={Users}
          color="cyan"
        />
        <StatCard
          title="Overseas Ceiling"
          value={`${team.foreignPlayersCount || 0} / ${team.maxForeignPlayers || 8}`}
          subtitle={`${(team.maxForeignPlayers || 8) - (team.foreignPlayersCount || 0)} slots open`}
          icon={Globe}
          color="purple"
        />
      </div>

      {/* Leadership & Squad Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Squad Roster Table */}
        <div className="lg:col-span-8 glass-panel rounded-3xl p-6 border border-slate-800 bg-slate-900/60 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
            <div>
              <h3 className="text-lg font-bold text-white font-display">Acquired Squad ({squad.length})</h3>
              <p className="text-xs text-slate-400">Players purchased or retained for the season</p>
            </div>
            <Link to="/team/squad" className="text-xs font-bold text-amber-400 hover:underline">
              View Full Squad
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800 font-mono uppercase">
                  <th className="py-2.5 px-3">Player</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Acquisition Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {squad.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500 font-mono">
                      No players acquired yet. Participate in the live auction to build your squad!
                    </td>
                  </tr>
                ) : (
                  squad.map((player) => (
                    <tr key={player.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-3">
                        <div className="flex items-center space-x-2.5">
                          <img
                            src={player.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80'}
                            alt={player.playerName}
                            className="w-8 h-8 rounded-lg object-cover border border-slate-700"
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
                            <div className="text-[10px] text-slate-400">{player.country}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-300">
                        {formatPlayerType(player.playerType)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {player.isRetained ? (
                          <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-bold font-mono uppercase">
                            Retained
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold font-mono uppercase">
                            Auction Buy
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-amber-400 text-sm">
                        {formatCurrency(player.boughtPrice)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Leadership & Quick Summary */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-panel rounded-3xl p-5 border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
            <h4 className="text-sm font-bold text-white font-display flex items-center space-x-2">
              <Award className="w-4 h-4 text-amber-400" />
              <span>Franchise Leadership</span>
            </h4>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] font-mono text-amber-400 uppercase font-bold">Team Captain (C)</div>
              <div className="text-base font-bold text-white mt-0.5">
                {captain ? captain.playerName : 'Unassigned'}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
              <div className="text-[10px] font-mono text-slate-400 uppercase font-bold">Vice Captain (VC)</div>
              <div className="text-base font-bold text-white mt-0.5">
                {viceCaptain ? viceCaptain.playerName : 'Unassigned'}
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5 border border-slate-800 bg-slate-900/60 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <h4 className="text-xs font-bold text-slate-200 uppercase font-mono">Recent Purse Ledger</h4>
              <Link to="/team/transactions" className="text-[11px] text-amber-400 hover:underline">View All</Link>
            </div>
            <div className="space-y-2">
              {transactions.length === 0 ? (
                <div className="p-4 text-center text-slate-500 text-xs font-mono">
                  No purse transactions recorded yet.
                </div>
              ) : (
                transactions.slice(0, 3).map((tx) => (
                  <div key={tx.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between font-mono">
                    <div className="truncate mr-2">
                      <div className="font-bold text-white truncate">{tx.description}</div>
                      <div className="text-[10px] text-slate-500">{formatDate(tx.createdAt)}</div>
                    </div>
                    <div className="font-bold text-rose-400 shrink-0">
                      -{formatCurrency(tx.amount)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* APPLY / JOIN ANOTHER SEASON MODAL */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        title={`Apply to Join League Season / Event`}
        subtitle={`Submit participation request for '${team.teamName}' to League Administration`}
        maxWidth="md"
      >
        <form onSubmit={handleApplyForSeason} className="space-y-4 text-xs">
          {applySuccess && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold">
              {applySuccess}
            </div>
          )}
          {applyError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-semibold">
              {applyError}
            </div>
          )}

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Select League / Season Event *</label>
            <select
              value={applySeasonId}
              onChange={(e) => {
                const sId = Number(e.target.value);
                setApplySeasonId(sId);
                const s = seasons.find(item => item.id === sId);
                if (s) {
                  setRequestedPurse(s.franchiseDefaultPurse || 1000000000);
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:border-amber-400 focus:outline-none"
            >
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} - {s.name}
                </option>
              ))}
            </select>

            {/* Selected Season Financials */}
            {(() => {
              const s = seasons.find(item => item.id === applySeasonId);
              if (!s) return null;
              return (
                <div className="mt-2.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1 text-xs font-mono">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-slate-400">Franchise Entry Amount:</span>
                    <span className="text-amber-400 font-bold font-mono">
                      {s.franchiseRegistrationFee && s.franchiseRegistrationFee > 0
                        ? formatCurrency(s.franchiseRegistrationFee)
                        : 'Free Entry'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-slate-400">Default Franchise Purse:</span>
                    <span className="text-emerald-400 font-bold font-mono">
                      {formatCurrency(s.franchiseDefaultPurse || 1000000000)}
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Requested Purse Budget (₹) *</label>
            <input
              type="number"
              required
              value={requestedPurse}
              onChange={(e) => setRequestedPurse(parseFloat(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-emerald-400 font-mono text-sm font-bold focus:border-amber-400 focus:outline-none"
            />
            <p className="text-[10px] text-slate-400 mt-1 font-mono">
              Formatted: {formatCurrency(requestedPurse)}
            </p>
          </div>

          <div className="pt-3 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsApplyModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingApply}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-extrabold uppercase tracking-wider shadow-lg shadow-amber-500/20 active:scale-95 flex items-center space-x-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmittingApply ? 'Submitting...' : 'Send Participation Request'}</span>
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
};
