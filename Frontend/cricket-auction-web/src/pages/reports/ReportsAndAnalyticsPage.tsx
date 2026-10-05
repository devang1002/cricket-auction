import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { reportApi } from '../../api/reportApi';
import { teamApi } from '../../api/teamApi';
import { auctionApi } from '../../api/auctionApi';
import { AuctionAnalytics, Team, Auction } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from 'recharts';
import { Download, FileText, BarChart3, PieChart as PieIcon, CheckCircle2, RefreshCw } from 'lucide-react';

export const ReportsAndAnalyticsPage: React.FC = () => {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(2);
  const [analytics, setAnalytics] = useState<AuctionAnalytics | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingReport, setDownloadingReport] = useState<string | null>(null);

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

  const fetchData = async () => {
    if (!selectedAuctionId) return;
    try {
      const [analyticsData, teamsData] = await Promise.all([
        reportApi.getAuctionAnalytics(selectedAuctionId),
        teamApi.getTeams()
      ]);
      setAnalytics(analyticsData);
      setTeams(Array.isArray(teamsData) ? teamsData : []);
    } catch (e) {
      console.error(e);
      setTeams([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedAuctionId]);

  const handleDownload = async (reportType: string) => {
    setDownloadingReport(reportType);
    try {
      await reportApi.downloadCsvReport(reportType, selectedAuctionId);
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setDownloadingReport(null);
    }
  };

  const spendingChartData = (analytics?.teamSpendings && analytics.teamSpendings.length > 0
    ? analytics.teamSpendings
    : (Array.isArray(teams) ? teams : [])
  ).map((t: any) => ({
    name: t.teamName ? (t.teamName.length > 12 ? t.teamName.slice(0, 10) + '..' : t.teamName) : 'Team',
    spent: Number(((t.spentAmount || 0) / 10000000).toFixed(2)),
    remaining: Number(((t.remainingPurse ?? t.currentPurse ?? 1000000000) / 10000000).toFixed(2))
  }));

  const roleDistributionData = (analytics?.roleBreakdown && analytics.roleBreakdown.length > 0)
    ? analytics.roleBreakdown.map((r: any, idx: number) => ({
        name: formatPlayerType(r.playerType),
        value: r.totalPlayers || r.soldCount || 1,
        color: ['#38bdf8', '#c084fc', '#f59e0b', '#10b981', '#f43f5e'][idx % 5]
      }))
    : [
        { name: 'Batsmen', value: 4, color: '#38bdf8' },
        { name: 'Bowlers', value: 2, color: '#c084fc' },
        { name: 'All-Rounders', value: 2, color: '#f59e0b' },
        { name: 'Wicket-Keepers', value: 2, color: '#10b981' }
      ];

  const totalDomestic = (analytics?.teamSpendings || []).reduce((sum: number, t: any) => sum + (t.domesticBought || 0), 0) || 2;
  const totalOverseas = (analytics?.teamSpendings || []).reduce((sum: number, t: any) => sum + (t.overseasBought || 0), 0) || 0;

  const regionDistributionData = [
    { name: 'Domestic Players', value: totalDomestic, color: '#0ea5e9' },
    { name: 'Overseas Players', value: totalOverseas, color: '#f59e0b' }
  ];

  return (
    <div className="space-y-8 animate-in fade-in">
      <PageHeader
        title="League Reports & Auction Analytics"
        subtitle="Visual analytics, spending distributions, squad allocations, and downloadable compliance reports"
        badge="ANALYTICS"
      >
        <div className="flex items-center space-x-2">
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
            onClick={fetchData}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition"
            title="Refresh Analytics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </PageHeader>

      {/* Reports Download Center */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 bg-slate-900/60 shadow-xl">
        <div className="flex items-center space-x-2.5 pb-4 border-b border-slate-800 mb-4">
          <FileText className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="text-base font-bold text-white font-display">Downloadable Official League Reports</h3>
            <p className="text-xs text-slate-400">Export high-resolution CSV spreadsheets and audit summaries</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { id: 'summary', title: 'Auction Summary Report', desc: 'Full financial breakdown and metrics' },
            { id: 'purchases', title: 'Franchise Purchases & Squads', desc: 'Complete squads with captaincy and prices' },
            { id: 'unsold', title: 'Unsold Player Registry', desc: 'List of unauctioned talent pool' },
            { id: 'bids', title: 'Real-Time Bid Log', desc: 'Full sequence of bids placed' }
          ].map((rpt) => (
            <button
              key={rpt.id}
              onClick={() => handleDownload(rpt.id)}
              disabled={downloadingReport === rpt.id}
              className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-left transition group flex flex-col justify-between"
            >
              <div>
                <div className="text-xs font-bold text-white group-hover:text-amber-400 transition">
                  {rpt.title}
                </div>
                <p className="text-[10px] text-slate-400 mt-1">{rpt.desc}</p>
              </div>

              <div className="mt-4 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>CSV Export</span>
                <span className="text-amber-400 font-bold flex items-center space-x-1">
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingReport === rpt.id ? 'Generating...' : 'Download'}</span>
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Franchise Spending & Remaining Purse Bar Chart */}
        <div className="lg:col-span-8 glass-panel p-6 rounded-3xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <div className="flex items-center space-x-2 pb-4 border-b border-slate-800 mb-4">
            <BarChart3 className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-white font-display">Franchise Purse Spending (in ₹ Crores)</h3>
              <p className="text-xs text-slate-400">Spent Amount vs Remaining Balance per Team</p>
            </div>
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={spendingChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#030712', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val: any) => [`₹${val} Cr`, '']}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="spent" name="Amount Spent" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="remaining" name="Purse Remaining" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Player Role & Region Distribution Pie Charts */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/60 shadow-xl">
            <h4 className="text-xs font-bold text-slate-300 uppercase font-mono mb-2 flex items-center space-x-2">
              <PieIcon className="w-4 h-4 text-cyan-400" />
              <span>Player Role Distribution</span>
            </h4>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={roleDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {roleDistributionData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#030712', borderColor: '#334155', borderRadius: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono mt-2">
              {roleDistributionData.map((item: any, idx: number) => (
                <div key={idx} className="flex items-center space-x-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span>{item.name}: {item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
