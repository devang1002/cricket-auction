import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatCard } from '../../components/common/StatCard';
import { PageHeader } from '../../components/common/PageHeader';
import { 
  Trophy, 
  Gavel, 
  Users, 
  DollarSign, 
  Layers, 
  Activity, 
  Radio, 
  ArrowUpRight, 
  CheckCircle2, 
  XCircle,
  Coins
} from 'lucide-react';
import { auctionApi } from '../../api/auctionApi';
import { teamApi } from '../../api/teamApi';
import { playerApi } from '../../api/playerApi';
import { reportApi } from '../../api/reportApi';
import { biddingApi } from '../../api/biddingApi';
import { Team, AuctionResult, AuctionAnalytics, LeaderboardSummary, AuctionStatus } from '../../types';
import { formatCurrency, formatPlayerType, formatDate } from '../../utils/formatters';
import { useAuctionStatus } from '../../hooks/useAuctionStatus';

export const OverviewDashboard: React.FC = () => {
  const { isLive, status, auctionName, activeAuctionId } = useAuctionStatus();
  const [teams, setTeams] = useState<Team[]>([]);
  const [results, setResults] = useState<AuctionResult[]>([]);
  const [analytics, setAnalytics] = useState<AuctionAnalytics | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [teamsData, resultsData, analyticsData, leaderboardData] = await Promise.all([
          teamApi.getTeams().catch(() => []),
          biddingApi.getAuctionResults(activeAuctionId).catch(() => []),
          reportApi.getAuctionAnalytics(activeAuctionId).catch(() => null),
          reportApi.getLeaderboard(activeAuctionId).catch(() => null)
        ]);
        setTeams(Array.isArray(teamsData) ? teamsData : []);
        setResults(Array.isArray(resultsData) ? resultsData : []);
        setAnalytics(analyticsData);
        setLeaderboard(leaderboardData);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
        setTeams([]);
        setResults([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [activeAuctionId]);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Hero Welcome Banner */}
      <div className="relative rounded-3xl p-6 sm:p-10 overflow-hidden glass-panel border border-amber-500/30 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/40 shadow-2xl">
        <div className="absolute right-0 top-0 -mt-10 -mr-10 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30 mb-4 sports-badge">
            {isLive ? (
              <>
                <Radio className="w-3 h-3 text-red-500 animate-ping" />
                <span className="text-red-400 font-extrabold">{auctionName.toUpperCase()} • LIVE BIDDING</span>
              </>
            ) : (
              <>
                <Gavel className="w-3 h-3 text-amber-400" />
                <span>{auctionName} • {status === AuctionStatus.Completed ? 'CONCLUDED' : 'SCHEDULED'}</span>
              </>
            )}
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white font-display tracking-tight leading-tight">
            Premier Cricket League <span className="gold-gradient-text">Auction Engine</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
            Real-time bidding floor, franchise purse transactions, squad composition rule enforcement, and live gavel control.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/auction/${activeAuctionId}`}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-wider transition shadow-lg shadow-amber-500/20 flex items-center space-x-2 font-display"
            >
              <Gavel className="w-4 h-4" />
              <span>{isLive ? 'Enter Live Floor (Active)' : 'Open Auction Floor'}</span>
            </Link>
            <Link
              to="/leaderboard"
              className="px-5 py-3 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider border border-slate-700 transition flex items-center space-x-2 font-display"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Leaderboard Standings</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Franchises"
          value={teams.length || 8}
          subtitle="All franchise budgets assigned"
          icon={Users}
          color="amber"
        />
        <StatCard
          title="Players in Pool"
          value={analytics?.totalPlayers || '100+'}
          subtitle="Marquee, Platinum, Gold sets"
          icon={Layers}
          color="cyan"
        />
        <StatCard
          title="Total Spending"
          value={formatCurrency(analytics?.totalSpending || 0)}
          subtitle="Spent across franchises"
          icon={DollarSign}
          color="emerald"
        />
        <StatCard
          title="Players Hammered Sold"
          value={analytics?.soldPlayers || results.length}
          subtitle={`${analytics?.unsoldPlayers || 0} currently unsold`}
          icon={Gavel}
          color="purple"
        />
      </div>

      {/* Franchise Purses Table & Top Purchases Standings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Franchise Purse Standings */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 border border-slate-800 bg-slate-900/60 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
            <div>
              <h3 className="text-lg font-bold text-white font-display">Franchise Purse & Squad Table</h3>
              <p className="text-xs text-slate-400">Live budget deduction and slots remaining</p>
            </div>
            <Link to="/gallery/teams" className="text-xs text-amber-400 font-bold flex items-center hover:underline">
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800 font-mono uppercase">
                  <th className="py-2.5 px-3">Franchise</th>
                  <th className="py-2.5 px-3 text-right">Initial Purse</th>
                  <th className="py-2.5 px-3 text-right">Remaining</th>
                  <th className="py-2.5 px-3 text-center">Squad</th>
                  <th className="py-2.5 px-3 text-center">Overseas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {(Array.isArray(teams) ? teams : []).map((team) => (
                  <tr key={team.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-3">
                      <div className="flex items-center space-x-2.5">
                        <span
                          className="w-6 h-6 rounded-md flex items-center justify-center font-bold text-[10px] text-black shrink-0"
                          style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                        >
                          {team.shortCode || team.teamName.slice(0, 2)}
                        </span>
                        <span className="font-bold text-white font-sans truncate">{team.teamName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right text-slate-400">
                      {formatCurrency(team.initialPurse)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-400">
                      {formatCurrency(team.currentPurse)}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-300">
                      {team.playersBoughtCount}/{team.maxSquadSize}
                    </td>
                    <td className="py-3 px-3 text-center text-amber-400">
                      {team.foreignPlayersCount}/{team.maxForeignPlayers}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Hammered Sales / Top Purchases */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 border border-slate-800 bg-slate-900/60 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <div>
                <h3 className="text-lg font-bold text-white font-display">Recent Auction Results</h3>
                <p className="text-xs text-slate-400">Latest hammer decisions</p>
              </div>
              <Link to="/analytics" className="text-xs text-cyan-400 font-bold flex items-center hover:underline">
                <span>Reports</span>
                <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>

            <div className="space-y-3">
              {results.length > 0 ? (
                results.slice(0, 5).map((res) => (
                  <div
                    key={res.id}
                    className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 shrink-0">
                        <img
                          src={res.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80'}
                          alt={res.playerName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100&auto=format&fit=crop&q=80';
                          }}
                        />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">{res.playerName}</div>
                        <div className="text-[10px] text-slate-400">
                          {res.winningTeamName ? (
                            <span className="text-emerald-400 font-semibold">Sold to {res.winningTeamName}</span>
                          ) : (
                            <span className="text-rose-400 font-semibold">UNSOLD</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-mono">
                      <div className="text-sm font-black text-amber-400">
                        {formatCurrency(res.finalPrice || res.basePrice)}
                      </div>
                      <div className="text-[9px] text-slate-500">
                        {formatDate(res.soldAt)}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-xs text-slate-500">
                  No auction results recorded yet. Go to Live Floor to start bidding!
                </div>
              )}
            </div>
          </div>

          <Link
            to="/auction/1"
            className="mt-6 w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold text-center block transition"
          >
            Watch Real-Time Auction
          </Link>
        </div>

      </div>

    </div>
  );
};
