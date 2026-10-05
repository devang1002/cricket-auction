import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { useAuth } from '../../contexts/AuthContext';
import { teamApi } from '../../api/teamApi';
import { Team, TeamSquadMember, TeamPurseTransaction } from '../../types';
import { formatCurrency, formatPlayerType, formatDate } from '../../utils/formatters';
import { Coins, Users, Shield, Award, TrendingUp, DollarSign, Globe, Star } from 'lucide-react';

export const TeamDashboard: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTeamId = searchParams.get('teamId') ? parseInt(searchParams.get('teamId')!) : null;

  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(queryTeamId || user?.teamId || null);
  const [team, setTeam] = useState<Team | null>(null);
  const [squad, setSquad] = useState<TeamSquadMember[]>([]);
  const [transactions, setTransactions] = useState<TeamPurseTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Sync with searchParams
  useEffect(() => {
    if (queryTeamId && queryTeamId !== selectedTeamId) {
      setSelectedTeamId(queryTeamId);
    }
  }, [queryTeamId]);

  const handleSelectTeam = (id: number) => {
    setSelectedTeamId(id);
    setSearchParams({ teamId: String(id) });
  };

  // Fetch all active teams
  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const data = await teamApi.getTeams();
        const list = Array.isArray(data) ? data : [];
        setTeams(list);
        if (!selectedTeamId && list.length > 0) {
          const defaultId = queryTeamId || (user?.teamId && list.some(t => t.id === user.teamId) ? user.teamId : list[0].id);
          setSelectedTeamId(defaultId);
        }
      } catch (e) {
        console.error('Failed fetching teams for dashboard', e);
      }
    };
    fetchTeams();
  }, [user?.teamId]);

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

  return (
    <div className="space-y-6 animate-in fade-in">
      
      {/* Franchise Switcher Bar */}
      {teams.length > 1 && (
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

      {/* Franchise Spotlight Header */}
      <div className="relative rounded-3xl p-6 sm:p-8 glass-panel border border-amber-500/30 bg-slate-900/80 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-5">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center font-black text-2xl text-black font-mono shadow-2xl shrink-0"
            style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
          >
            {team.shortCode || team.teamName.slice(0, 3)}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
                OFFICIAL FRANCHISE
              </span>
              <span className="text-xs text-slate-400">{team.homeCity || 'India'}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white font-display mt-1">
              {team.teamName}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Manager: <strong className="text-slate-200">{team.managerName || user?.fullName}</strong> • Owner: <strong className="text-slate-200">{team.ownerName || 'Franchise Board'}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/auction/1"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20"
          >
            Enter Live Bidding Floor
          </Link>
          <Link
            to="/team/squad"
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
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
          value={`${team.playersBoughtCount} / ${team.maxSquadSize}`}
          subtitle={`Min: ${team.minSquadSize} required`}
          icon={Users}
          color="cyan"
        />
        <StatCard
          title="Overseas Ceiling"
          value={`${team.foreignPlayersCount} / ${team.maxForeignPlayers}`}
          subtitle={`${team.maxForeignPlayers - team.foreignPlayersCount} slots open`}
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
                {squad.map((player) => (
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
                ))}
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
              {transactions.slice(0, 3).map((tx) => (
                <div key={tx.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between font-mono">
                  <div className="truncate mr-2">
                    <div className="font-bold text-white truncate">{tx.description}</div>
                    <div className="text-[10px] text-slate-500">{formatDate(tx.createdAt)}</div>
                  </div>
                  <div className="font-bold text-rose-400 shrink-0">
                    -{formatCurrency(tx.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
