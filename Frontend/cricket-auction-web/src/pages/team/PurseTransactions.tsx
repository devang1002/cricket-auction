import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../contexts/AuthContext';
import { teamApi } from '../../api/teamApi';
import { Team, TeamPurseTransaction, TransactionType } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { Coins, ArrowDownRight, ArrowUpRight, FileText, Shield } from 'lucide-react';

export const PurseTransactions: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTeamId = searchParams.get('teamId') ? parseInt(searchParams.get('teamId')!) : null;

  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(queryTeamId || user?.teamId || null);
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
        console.error('Failed fetching teams for transactions', e);
      }
    };
    fetchTeams();
  }, [user?.teamId]);

  useEffect(() => {
    if (!selectedTeamId) return;
    const fetchTx = async () => {
      setLoading(true);
      try {
        const data = await teamApi.getTeamPurseTransactions(selectedTeamId);
        setTransactions(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchTx();
  }, [selectedTeamId]);

  const activeTeam = teams.find(t => t.id === selectedTeamId);

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Franchise Purse Transaction Ledger"
        subtitle="Complete audit history of all budget deductions, retentions, player purchases, and adjustments"
        badge={activeTeam ? `${activeTeam.teamName.toUpperCase()} LEDGER` : "LEDGER"}
      />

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
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800 bg-slate-950/60 font-mono uppercase">
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Transaction Type</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Balance Before</th>
                <th className="py-3 px-4 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {transactions.map((tx) => {
                const isDebit = tx.amount > 0 && tx.transactionType !== TransactionType.InitialAllocation;
                return (
                  <tr key={tx.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        tx.transactionType === TransactionType.PlayerPurchase
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : tx.transactionType === TransactionType.Retention
                          ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {TransactionType[tx.transactionType]}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-white font-sans">
                      {tx.description}
                    </td>
                    <td className={`py-3.5 px-4 text-right font-bold ${isDebit ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {isDebit ? '-' : '+'}{formatCurrency(tx.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-400">
                      {formatCurrency(tx.balanceBefore)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-200">
                      {formatCurrency(tx.balanceAfter)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
