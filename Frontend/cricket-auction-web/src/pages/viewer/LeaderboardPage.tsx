import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { reportApi } from '../../api/reportApi';
import { auctionApi } from '../../api/auctionApi';
import { Auction } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { Trophy, Coins, Users, Flame, Award, Crown, RefreshCw, Radio } from 'lucide-react';

interface FormattedEntry {
  rank: number;
  title: string;
  subtitle: string;
  value: string;
  badge?: string;
}

export const LeaderboardPage: React.FC = () => {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(2);
  const [leaderboardData, setLeaderboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // 1. Initial auctions fetch
  useEffect(() => {
    const fetchAuctions = async () => {
      try {
        const data = await auctionApi.getAuctions();
        const list = Array.isArray(data) ? data : [];
        setAuctions(list);
        if (list.length > 0) {
          const active = list.find(a => (a as any).status === 6 || (a as any).status === 7) || list[0];
          setSelectedAuctionId(active.id);
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchAuctions();
  }, []);

  // 2. Fetch Leaderboard for selected auction
  const fetchLeaderboard = async (showSpinner = false) => {
    if (!selectedAuctionId) return;
    if (showSpinner) setIsRefreshing(true);
    try {
      const data = await reportApi.getLeaderboard(selectedAuctionId);
      setLeaderboardData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      if (showSpinner) setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard(true);
    // Real-time polling every 3s to stay dynamically updated with live auction
    const interval = setInterval(() => {
      fetchLeaderboard(false);
    }, 3000);
    return () => clearInterval(interval);
  }, [selectedAuctionId]);

  const topPurchasesEntries: FormattedEntry[] = (leaderboardData?.topPurchases || []).map((p: any, idx: number) => ({
    rank: idx + 1,
    title: p.playerName || p.title || 'Player',
    subtitle: p.winningTeamName || p.subtitle || 'Franchise Signee',
    value: formatCurrency(p.finalPrice || p.value || 0),
    badge: p.country ? (p.isOverseas ? 'Overseas' : 'Domestic') : undefined
  }));

  const spendingTeamsList = leaderboardData?.mostSpentTeams || leaderboardData?.topSpendingTeams || [];
  const topSpendersEntries: FormattedEntry[] = spendingTeamsList.map((t: any, idx: number) => ({
    rank: idx + 1,
    title: t.teamName || t.title || 'Team',
    subtitle: `${t.totalPlayersBought || 0} players bought`,
    value: formatCurrency(t.spentAmount ?? t.value ?? 0),
    badge: (t.spentAmount ?? 0) > 0 ? 'Active' : undefined
  }));

  const mostBoughtList = leaderboardData?.mostPlayersBoughtTeams || leaderboardData?.mostPlayersBought || [];
  const mostBoughtEntries: FormattedEntry[] = mostBoughtList.map((t: any, idx: number) => ({
    rank: idx + 1,
    title: t.teamName || t.title || 'Team',
    subtitle: `${formatCurrency(t.spentAmount || 0)} invested`,
    value: `${t.totalPlayersBought ?? t.value ?? 0} Players`,
    badge: (t.totalPlayersBought ?? 0) >= 18 ? 'Min Squad Met' : undefined
  }));

  const remainingPurseList = leaderboardData?.topRemainingPurseTeams || leaderboardData?.remainingPurseStandings || [];
  const remainingPurseEntries: FormattedEntry[] = remainingPurseList.map((t: any, idx: number) => ({
    rank: idx + 1,
    title: t.teamName || t.title || 'Team',
    subtitle: `Initial: ${formatCurrency(t.initialPurse || 1000000000)}`,
    value: formatCurrency(t.remainingPurse ?? t.value ?? 0),
    badge: (t.remainingPurse ?? 0) < 100000000 ? 'Low Purse' : 'Healthy'
  }));

  const renderLeaderboardCard = (title: string, icon: any, entries: FormattedEntry[] = [], color: string) => (
    <div className="glass-panel rounded-3xl p-6 border border-slate-800 bg-slate-900/70 shadow-2xl flex flex-col justify-between">
      <div>
        <div className="flex items-center space-x-2.5 pb-4 border-b border-slate-800 mb-4">
          <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
            {icon}
          </div>
          <div>
            <h3 className="text-base font-black text-white font-display">{title}</h3>
            <p className="text-[11px] text-slate-400 font-mono">Live dynamic ranking</p>
          </div>
        </div>

        <div className="space-y-2.5">
          {entries.length > 0 ? (
            entries.map((entry, index) => (
              <div
                key={index}
                className={`p-3 rounded-2xl border transition-all flex items-center justify-between ${
                  index === 0
                    ? 'bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent border-amber-500/40 shadow-md'
                    : 'bg-slate-950/80 border-slate-800/80'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-7 h-7 rounded-xl font-mono font-black text-xs flex items-center justify-center ${
                      index === 0
                        ? 'bg-amber-400 text-black shadow-lg shadow-amber-500/30'
                        : index === 1
                        ? 'bg-slate-300 text-black'
                        : index === 2
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {entry.rank}
                  </div>

                  <div>
                    <div className="text-xs font-bold text-white flex items-center space-x-1.5">
                      <span>{entry.title}</span>
                      {index === 0 && <Crown className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                    </div>
                    <div className="text-[10px] text-slate-400">{entry.subtitle}</div>
                  </div>
                </div>

                <div className="text-right font-mono">
                  <div className="text-sm font-black text-amber-400">{entry.value}</div>
                  {entry.badge && (
                    <span className="text-[9px] font-bold text-emerald-400 uppercase">
                      {entry.badge}
                    </span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-xs text-slate-500">
              No standings computed yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Live Auction Leaderboards"
        subtitle="Real-time rankings for most expensive signings, top franchise spenders, and remaining purse standings"
        badge="STANDINGS"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold font-mono">
            <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
            <span>LIVE DYNAMIC SYNC</span>
          </div>

          <select
            value={selectedAuctionId}
            onChange={(e) => setSelectedAuctionId(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-amber-500/40 text-xs font-bold text-amber-300 focus:outline-none"
          >
            {auctions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.seasonName || 'Season'})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => fetchLeaderboard(true)}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition"
            title="Refresh Leaderboard Standings"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-amber-400' : ''}`} />
          </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {renderLeaderboardCard(
          'Top Player Signings (Most Expensive)',
          <Flame className="w-5 h-5 text-red-400" />,
          topPurchasesEntries,
          'amber'
        )}

        {renderLeaderboardCard(
          'Franchise Spending Leaderboard',
          <Coins className="w-5 h-5 text-emerald-400" />,
          topSpendersEntries,
          'emerald'
        )}

        {renderLeaderboardCard(
          'Most Players Acquired',
          <Users className="w-5 h-5 text-cyan-400" />,
          mostBoughtEntries,
          'cyan'
        )}

        {renderLeaderboardCard(
          'Remaining Franchise Purse Standings',
          <Trophy className="w-5 h-5 text-yellow-400" />,
          remainingPurseEntries,
          'yellow'
        )}
      </div>
    </div>
  );
};
