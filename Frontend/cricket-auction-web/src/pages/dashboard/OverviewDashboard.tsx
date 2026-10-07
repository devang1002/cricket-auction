import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  Coins,
  Sparkles,
  TrendingUp,
  Shield,
  Clock,
  ArrowRight,
  Search,
  ExternalLink,
  Flame,
  Zap,
  Globe,
  Award,
  Filter
} from 'lucide-react';
import { auctionApi } from '../../api/auctionApi';
import { teamApi } from '../../api/teamApi';
import { playerApi } from '../../api/playerApi';
import { reportApi } from '../../api/reportApi';
import { biddingApi } from '../../api/biddingApi';
import { 
  Team, 
  AuctionResult, 
  AuctionAnalytics, 
  LeaderboardSummary, 
  AuctionStatus, 
  Season, 
  Auction, 
  Player,
  PlayerType,
  LiveAuctionState
} from '../../types';
import { formatCurrency, formatPlayerType, formatDate } from '../../utils/formatters';
import { useAuctionStatus } from '../../hooks/useAuctionStatus';
import { useAuth } from '../../contexts/AuthContext';

export const OverviewDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, hasAdminPrivileges, isSuperAdmin, isAdmin, isAuctioneer } = useAuth();
  const isOrganizer = hasAdminPrivileges || isAuctioneer;
  const { isLive: hookIsLive, status: hookStatus, auctionName: hookAuctionName, activeAuctionId: hookAuctionId } = useAuctionStatus();
  
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | 'all'>('all');
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(hookAuctionId || 2);
  const [hideCompleted, setHideCompleted] = useState<boolean>(true);
  
  const [teams, setTeams] = useState<Team[]>([]);
  const [results, setResults] = useState<AuctionResult[]>([]);
  const [analytics, setAnalytics] = useState<AuctionAnalytics | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardSummary | null>(null);
  const [liveState, setLiveState] = useState<LiveAuctionState | null>(null);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [resultsTab, setResultsTab] = useState<'sold' | 'all' | 'top'>('sold');

  const isAuctionCompleted = (status: any) => {
    return status === AuctionStatus.Completed || status === 8 || status === 'Completed';
  };

  // Load Seasons and Auctions initially
  useEffect(() => {
    const initLeagues = async () => {
      try {
        const [seasonsData, auctionsData] = await Promise.all([
          auctionApi.getSeasons().catch(() => []),
          auctionApi.getAuctions().catch(() => [])
        ]);

        const sList = Array.isArray(seasonsData) ? seasonsData : [];
        const aList = Array.isArray(auctionsData) ? auctionsData : [];
        setSeasons(sList);
        setAuctions(aList);

        if (aList.length > 0) {
          const activeOnly = aList.filter(a => !isAuctionCompleted(a.status));
          const defaultList = activeOnly.length > 0 ? activeOnly : aList;
          const liveOrActive = defaultList.find(a => (a.status as any) === AuctionStatus.Live || (a.status as any) === 6 || (a.status as any) === 'Live') || defaultList[0];
          if (liveOrActive) {
            setSelectedAuctionId(liveOrActive.id);
            setSelectedSeasonId(liveOrActive.seasonId || 'all');
          }
        }
      } catch (err) {
        console.error('Failed to init seasons/auctions:', err);
      }
    };
    initLeagues();
  }, []);

  // Fetch all dashboard metrics when selected auction or season changes
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const seasonParam = selectedSeasonId === 'all' ? undefined : Number(selectedSeasonId);
        const [teamsData, resultsData, analyticsData, leaderboardData, liveData, playersData] = await Promise.all([
          teamApi.getTeams(seasonParam).catch(() => []),
          biddingApi.getAuctionResults(selectedAuctionId).catch(() => []),
          reportApi.getAuctionAnalytics(selectedAuctionId).catch(() => null),
          reportApi.getLeaderboard(selectedAuctionId).catch(() => null),
          biddingApi.getLiveState(selectedAuctionId).catch(() => null),
          playerApi.getPlayers({ pageSize: 100 }).catch(() => null)
        ]);

        setTeams(Array.isArray(teamsData) ? teamsData : []);
        setResults(Array.isArray(resultsData) ? resultsData : []);
        setAnalytics(analyticsData);
        setLeaderboard(leaderboardData);
        setLiveState(liveData);
        setAllPlayers(playersData?.items || []);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    if (selectedAuctionId) {
      fetchDashboardData();
    }
  }, [selectedAuctionId, selectedSeasonId]);

  // Completed auction helpers
  const completedAuctionsCount = auctions.filter(a => isAuctionCompleted(a.status)).length;
  const visibleAuctions = hideCompleted 
    ? auctions.filter(a => !isAuctionCompleted(a.status)) 
    : auctions;

  // Current auction object
  const currentAuction = auctions.find(a => a.id === selectedAuctionId) || visibleAuctions[0] || auctions[0];
  const currentSeason = seasons.find(s => s.id === (currentAuction?.seasonId || selectedSeasonId));
  const isCurrentAuctionCompleted = currentAuction ? isAuctionCompleted(currentAuction.status) : false;

  const isAuctionLive = Boolean(
    liveState?.status === AuctionStatus.Live || 
    (liveState?.status as any) === 6 || 
    (liveState?.status as any) === 'Live' ||
    (currentAuction?.status as any) === AuctionStatus.Live ||
    (currentAuction?.status as any) === 6 ||
    (currentAuction?.status as any) === 'Live' ||
    hookIsLive
  );

  // Filtered recent results
  const soldResults = results.filter(r => (r.resultType as any) === 2 || (r.resultType as any) === 'Sold' || (r.winningTeamName));
  const topDeals = [...soldResults].sort((a, b) => (b.finalPrice || b.basePrice || 0) - (a.finalPrice || a.basePrice || 0));
  const displayResults = resultsTab === 'top' ? topDeals.slice(0, 5) : resultsTab === 'sold' ? soldResults.slice(0, 5) : results.slice(0, 5);

  // Player pool role distribution
  const batsmenCount = allPlayers.filter(p => p.playerType === PlayerType.Batsman).length;
  const bowlersCount = allPlayers.filter(p => p.playerType === PlayerType.Bowler).length;
  const allRoundersCount = allPlayers.filter(p => p.playerType === PlayerType.AllRounder).length;
  const wkCount = allPlayers.filter(p => p.playerType === PlayerType.WicketKeeper || p.isWicketKeeper).length;
  const overseasCount = allPlayers.filter(p => p.isOverseas).length;
  const domesticCount = allPlayers.filter(p => !p.isOverseas).length;

  // Calculate total spent & total purse
  const totalPurseAllTeams = teams.reduce((acc, t) => acc + (t.initialPurse || 1000000000), 0);
  const totalSpentAllTeams = teams.reduce((acc, t) => acc + (t.spentAmount || 0), 0);
  const purseSpentPercent = totalPurseAllTeams > 0 ? Math.round((totalSpentAllTeams / totalPurseAllTeams) * 100) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* 1. TOP CONTROL & LEAGUE SWITCHER BAR */}
      <div className="glass-panel p-4 rounded-3xl border border-slate-800 bg-slate-900/80 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        
        {/* Left: Tournament Badge & Active League Selector */}
        <div className="flex items-center space-x-3 flex-wrap gap-2">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-600 p-0.5 shadow-lg shadow-amber-500/20 flex items-center justify-center text-black font-black">
            <Trophy className="w-5 h-5" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                ACTIVE TOURNAMENT ECOSYSTEM
              </span>
              {completedAuctionsCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const nextHide = !hideCompleted;
                    setHideCompleted(nextHide);
                    if (nextHide && isAuctionCompleted(currentAuction?.status)) {
                      const firstActive = auctions.find(a => !isAuctionCompleted(a.status));
                      if (firstActive) {
                        setSelectedAuctionId(firstActive.id);
                        setSelectedSeasonId(firstActive.seasonId || 'all');
                      }
                    }
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold font-mono transition flex items-center gap-1 border cursor-pointer ${
                    hideCompleted
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                  title={hideCompleted ? "Currently hiding completed auctions from dashboard" : "Showing all auctions including completed"}
                >
                  <Filter className="w-2.5 h-2.5" />
                  <span>{hideCompleted ? 'Active Only' : `All (${completedAuctionsCount} Done)`}</span>
                </button>
              )}
            </div>
            <div className="flex items-center space-x-2 mt-0.5">
              <select
                value={selectedAuctionId}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setSelectedAuctionId(id);
                  const matchedAuction = auctions.find(a => a.id === id);
                  if (matchedAuction) {
                    setSelectedSeasonId(matchedAuction.seasonId || 'all');
                  }
                }}
                className="bg-slate-950 text-white font-extrabold text-sm sm:text-base px-3 py-1.5 rounded-xl border border-slate-700 hover:border-amber-400 focus:outline-none focus:border-amber-500 font-display cursor-pointer"
              >
                {visibleAuctions.length > 0 ? (
                  visibleAuctions.map((a) => (
                    <option key={a.id} value={a.id}>
                      {isAuctionCompleted(a.status) ? '🏁 [Concluded] ' : '🏏 '}
                      {a.name} ({a.seasonName || 'Premier League'})
                    </option>
                  ))
                ) : (
                  <option value={selectedAuctionId}>🏁 All Auctions Completed ({auctions[0]?.name || 'Tournament'})</option>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Right: Broadcast Status & Match Hub Integration */}
        <div className="flex items-center space-x-3 flex-wrap gap-2 font-mono text-xs">
          {isAuctionLive ? (
            <div className="flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-red-500/20 border border-red-500/50 text-red-400 font-extrabold animate-pulse shadow-lg shadow-red-500/20">
              <Radio className="w-4 h-4" />
              <span>LIVE AUCTION FLOOR ACTIVE</span>
            </div>
          ) : isCurrentAuctionCompleted ? (
            <div className="flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{currentAuction?.name || 'Tournament'} • COMPLETED / FINALIZED</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-bold">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>{currentAuction?.name || 'Tournament'} • STANDBY / READY</span>
            </div>
          )}

          {isOrganizer && (
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await auctionApi.syncToCricketHeroes(selectedAuctionId);
                  alert(res?.data?.message || res?.message || 'Successfully synced auction squads to CricketHeroes!');
                } catch (err: any) {
                  alert(err?.response?.data?.message || 'Failed to sync to CricketHeroes. Ensure CricketHeroes backend is running.');
                }
              }}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition cursor-pointer"
              title="Sync squads to CricketHeroes Match Engine (Organizer Only)"
            >
              <Zap className="w-3.5 h-3.5 fill-black" />
              <span>Sync to CricketHeroes</span>
            </button>
          )}

          <a
            href={isOrganizer ? "http://localhost:5175/admin/matches" : "http://localhost:5175/matches"}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-bold flex items-center gap-1.5 transition"
            title={isOrganizer ? "Open CricketHeroes Organizer Admin Console" : "Open CricketHeroes Match Center"}
          >
            <span>{isOrganizer ? 'Match Hub (Admin) ↗' : 'Match Hub ↗'}</span>
          </a>
        </div>
      </div>

      {/* 2. ULTRA-PREMIUM HERO STAGE (BROADCAST DECK) */}
      <div className="relative rounded-3xl p-6 sm:p-10 overflow-hidden glass-panel border border-amber-500/30 bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/30 shadow-2xl">
        
        {/* Glow Spheres */}
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-80 h-80 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          
          {/* Left Column: Grand Title, Description & Action Buttons */}
          <div className="lg:col-span-7 space-y-5">
            {isCurrentAuctionCompleted ? (
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-bold border border-emerald-500/30 font-mono">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>AUCTION CONCLUDED • SQUADS LOCKED & READY FOR MATCHES</span>
              </div>
            ) : (
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold border border-amber-500/30 font-mono">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>OFFICIAL TOURNAMENT AUCTION ENGINE</span>
              </div>
            )}

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white font-display tracking-tight leading-tight">
              {currentAuction?.name || 'Premier Cricket League'} <br />
              <span className="gold-gradient-text">Command Center</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed font-sans">
              {isCurrentAuctionCompleted
                ? 'All franchise budgets have been deployed and player squads are officially locked. Rosters are ready to be synced with CricketHeroes for match fixtures and live scoring.'
                : 'Real-time gavel adjudication, live bidding warroom, franchise purse transactions, automated squad rule enforcement, and match sync.'}
            </p>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {isCurrentAuctionCompleted ? (
                <>
                  {isOrganizer ? (
                    <a
                      href="http://localhost:5175/admin/matches"
                      target="_blank"
                      rel="noreferrer"
                      className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black font-black text-sm uppercase tracking-wide transition shadow-xl shadow-emerald-500/25 flex items-center space-x-2 font-display hover:scale-[1.02]"
                      title="Organizer Match Scheduling Panel"
                    >
                      <Zap className="w-4 h-4 fill-black" />
                      <span>Schedule Matches in CricketHeroes ↗</span>
                    </a>
                  ) : (
                    <a
                      href="http://localhost:5175/matches"
                      target="_blank"
                      rel="noreferrer"
                      className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm uppercase tracking-wide transition shadow-xl shadow-blue-500/25 flex items-center space-x-2 font-display hover:scale-[1.02]"
                      title="Explore Fixtures & Live Match Scorecards"
                    >
                      <Activity className="w-4 h-4 text-white" />
                      <span>View Match Fixtures & Scores ↗</span>
                    </a>
                  )}

                  <Link
                    to="/gallery/teams"
                    className="px-5 py-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider border border-slate-700 hover:border-slate-500 transition flex items-center space-x-2 font-display"
                  >
                    <Users className="w-4 h-4 text-blue-400" />
                    <span>View Final Rosters</span>
                  </Link>

                  <Link
                    to="/leaderboard"
                    className="px-5 py-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-amber-300 hover:text-white font-bold text-xs uppercase tracking-wider border border-amber-500/30 hover:border-amber-400 transition flex items-center space-x-2 font-display"
                  >
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>Leaderboard & Purses</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to={`/auction/${selectedAuctionId}`}
                    className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 hover:from-amber-400 hover:to-yellow-200 text-black font-black text-sm uppercase tracking-wide transition shadow-xl shadow-amber-500/25 flex items-center space-x-2 font-display hover:scale-[1.02]"
                  >
                    <Gavel className="w-4 h-4" />
                    <span>{isAuctionLive ? 'Enter Live Warroom (Active)' : 'Open Auction Floor'}</span>
                  </Link>

                  <Link
                    to="/gallery/teams"
                    className="px-5 py-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider border border-slate-700 hover:border-slate-500 transition flex items-center space-x-2 font-display"
                  >
                    <Users className="w-4 h-4 text-blue-400" />
                    <span>Franchises & Rosters</span>
                  </Link>

                  <Link
                    to="/leaderboard"
                    className="px-5 py-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-amber-300 hover:text-white font-bold text-xs uppercase tracking-wider border border-amber-500/30 hover:border-amber-400 transition flex items-center space-x-2 font-display"
                  >
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>Leaderboard</span>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Right Column: Live Stage Radar Widget */}
          <div className="lg:col-span-5">
            <div className="p-6 rounded-3xl bg-slate-950/90 border border-slate-800 shadow-2xl space-y-4 relative overflow-hidden backdrop-blur-xl">
              
              {/* Top Card Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${
                    isAuctionLive 
                      ? 'bg-red-500 animate-ping' 
                      : isCurrentAuctionCompleted 
                      ? 'bg-emerald-400' 
                      : 'bg-amber-400'
                  }`} />
                  <span className="text-xs font-bold text-slate-300 font-mono uppercase">
                    {isAuctionLive 
                      ? 'Live Floor Spotlight' 
                      : isCurrentAuctionCompleted 
                      ? 'Concluded Summary' 
                      : 'Floor Summary'}
                  </span>
                </div>
                <span className="text-[11px] text-amber-400 font-mono font-bold bg-amber-500/10 px-2.5 py-0.5 rounded-lg border border-amber-500/20">
                  {teams.length} Franchises Enrolled
                </span>
              </div>

              {/* Spotlight Content */}
              {isAuctionLive && liveState?.currentPlayer ? (
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <img
                      src={liveState.currentPlayer.profileImage || 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150'}
                      alt={liveState.currentPlayer.displayName}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500/40 shadow-lg"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150';
                      }}
                    />
                    <div>
                      <div className="text-xs font-bold text-amber-400 font-mono uppercase">CURRENT SPOTLIGHT</div>
                      <h4 className="text-lg font-black text-white font-display leading-tight">
                        {liveState.currentPlayer.displayName}
                      </h4>
                      <p className="text-xs text-slate-400">
                        {formatPlayerType(liveState.currentPlayer.playerType)} • {liveState.currentPlayer.country}
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Current Bid</div>
                      <div className="text-xl font-black text-amber-400">
                        {formatCurrency(liveState.currentBid || liveState.basePrice || 0)}
                      </div>
                    </div>
                    {liveState.currentWinningTeamName && (
                      <div className="text-right">
                        <div className="text-[10px] text-slate-500 uppercase">Leading Franchise</div>
                        <div className="text-xs font-bold text-emerald-400 truncate max-w-[140px]">
                          {liveState.currentWinningTeamName}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                    <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                      <div className="text-[10px] text-slate-500 uppercase">Total League Purse</div>
                      <div className="text-base font-black text-emerald-400 mt-0.5">
                        {formatCurrency(totalPurseAllTeams)}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                      <div className="text-[10px] text-slate-500 uppercase">Purse Deployed</div>
                      <div className="text-base font-black text-amber-400 mt-0.5">
                        {formatCurrency(totalSpentAllTeams)}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Deals Hammered:</span>
                    <strong className="text-white">{results.length} Players ({soldResults.length} Sold)</strong>
                  </div>
                </div>
              )}

              {/* Quick Jump Action */}
              {isCurrentAuctionCompleted ? (
                isOrganizer ? (
                  <a
                    href="http://localhost:5175/admin/matches"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold font-mono transition flex items-center justify-center space-x-1.5"
                    title="Launch Match Scorer in CricketHeroes (Organizer Only)"
                  >
                    <span>Launch CricketHeroes Match Scorer</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <a
                    href="http://localhost:5175/matches"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 text-xs font-bold font-mono transition flex items-center justify-center space-x-1.5"
                    title="View Tournament Matches & Scorecards"
                  >
                    <span>View Tournament Match Fixtures</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )
              ) : (
                <Link
                  to={`/auction/${selectedAuctionId}`}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-400 text-slate-200 hover:text-white text-xs font-bold font-mono transition flex items-center justify-center space-x-1.5"
                >
                  <span>Jump to Live Auction Screen</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* 3. HIGH-IMPACT KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Active Franchises */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/70 hover:border-amber-500/40 transition shadow-xl group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
              ACTIVE FRANCHISES
            </span>
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-110 transition">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-white font-display mt-2">
            {teams.length}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            {formatCurrency(totalPurseAllTeams)} Total Purse Allocated
          </p>
        </div>

        {/* Card 2: Player Pool */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/70 hover:border-cyan-500/40 transition shadow-xl group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
              TALENT POOL
            </span>
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-cyan-400 font-display mt-2">
            {allPlayers.length || '100+'}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            {domesticCount} Domestic • {overseasCount} Overseas Cr.
          </p>
        </div>

        {/* Card 3: Total Spending */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/70 hover:border-emerald-500/40 transition shadow-xl group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
              PURSE DEPLOYED
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-emerald-400 font-display mt-2">
            {formatCurrency(totalSpentAllTeams)}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            {purseSpentPercent}% of total league budget spent
          </p>
        </div>

        {/* Card 4: Hammered Deals */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/70 hover:border-purple-500/40 transition shadow-xl group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
              HAMMERED DEALS
            </span>
            <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-110 transition">
              <Gavel className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-purple-400 font-display mt-2">
            {soldResults.length}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            {results.filter(r => (r.resultType as any) === 3 || (r.resultType as any) === 'Unsold').length} currently unsold in pool
          </p>
        </div>

      </div>

      {/* 4. MAIN ANALYTICS & STANDINGS SECTION (TWO-COLUMN LAYOUT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left (7 cols): Franchise Financials & Squad Standings with Visual Progress Bars */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800 bg-slate-900/70 shadow-2xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-lg font-bold text-white font-display">Franchise Purse & Squad Roster</h3>
              <p className="text-xs text-slate-400">Live budget deduction, remaining balance & squad capacity</p>
            </div>
            <Link
              to="/gallery/teams"
              className="text-xs text-amber-400 font-bold flex items-center hover:underline font-mono"
            >
              <span>View All Franchises</span>
              <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>

          <div className="space-y-4">
            {teams.length > 0 ? (
              teams.map((team) => {
                const initial = team.initialPurse || 1000000000;
                const remaining = team.currentPurse ?? initial;
                const percentLeft = initial > 0 ? Math.round((remaining / initial) * 100) : 100;

                return (
                  <div
                    key={team.id}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800/80 hover:border-slate-700 transition space-y-3"
                  >
                    {/* Team Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs text-black font-mono shadow-md"
                          style={{ backgroundColor: team.primaryColor || '#f59e0b' }}
                        >
                          {team.shortCode || team.teamName.slice(0, 3)}
                        </div>
                        <div>
                          <div className="font-bold text-white text-sm flex items-center space-x-2">
                            <span>{team.teamName}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            Owner: {team.ownerName || 'Board'}
                          </div>
                        </div>
                      </div>

                      <div className="text-right font-mono">
                        <div className="text-sm font-extrabold text-emerald-400">
                          {formatCurrency(remaining)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Spent: {formatCurrency(team.spentAmount || (initial - remaining))}
                        </div>
                      </div>
                    </div>

                    {/* Purse Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span>Purse Remaining: <strong className="text-slate-200">{percentLeft}%</strong></span>
                        <span>Squad: <strong className="text-white">{team.playersBoughtCount || 0}/{team.maxSquadSize || 25}</strong></span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-amber-500 to-emerald-400"
                          style={{ width: `${Math.max(5, Math.min(100, percentLeft))}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 text-center text-slate-500 text-xs font-mono">
                No franchises registered for this tournament yet.
              </div>
            )}
          </div>
        </div>

        {/* Right (5 cols): Marquee Signings & Recent Hammered Buys */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800 bg-slate-900/70 shadow-2xl flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white font-display">Auction Hammer Activity</h3>
                <p className="text-xs text-slate-400">Latest signings & top value acquisitions</p>
              </div>

              {/* Tabs */}
              <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setResultsTab('sold')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    resultsTab === 'sold' ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Recent Sold
                </button>
                <button
                  type="button"
                  onClick={() => setResultsTab('top')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    resultsTab === 'top' ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Top Deals
                </button>
              </div>
            </div>

            {/* Results Stream */}
            <div className="space-y-3 mt-4">
              {displayResults.length > 0 ? (
                displayResults.map((res) => (
                  <div
                    key={res.id}
                    className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between hover:border-slate-700 transition"
                  >
                    <div className="flex items-center space-x-3 overflow-hidden">
                      <img
                        src={res.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'}
                        alt={res.playerName}
                        className="w-11 h-11 rounded-xl object-cover border border-slate-700 shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100';
                        }}
                      />
                      <div className="overflow-hidden">
                        <div className="font-bold text-white text-xs truncate">
                          {res.playerName}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {res.winningTeamName ? (
                            <span className="text-emerald-400 font-semibold flex items-center space-x-1">
                              <span>✓ Bought by {res.winningTeamName}</span>
                            </span>
                          ) : (
                            <span className="text-rose-400 font-semibold">✕ Unsold</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-mono shrink-0 ml-3">
                      <div className="text-sm font-black text-amber-400">
                        {formatCurrency(res.finalPrice || res.basePrice || 0)}
                      </div>
                      <div className="text-[9px] text-slate-500">
                        {formatDate(res.soldAt)}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-slate-500 text-xs font-mono">
                  No auction hammer activity recorded yet.
                </div>
              )}
            </div>
          </div>

          <Link
            to="/analytics"
            className="w-full py-3 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-bold font-mono transition flex items-center justify-center space-x-2"
          >
            <span>View Complete Financial Ledger & Analytics</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>

      {/* 5. PLAYER TALENT POOL CATEGORY DISTRIBUTION & QUICK ACTION TILES */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Tile 1: Player Pool Breakdown */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 font-mono">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>PLAYER POOL ROLE DISTRIBUTION</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Batsmen</span>
              <div className="text-base font-bold text-white mt-0.5">{batsmenCount}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Bowlers</span>
              <div className="text-base font-bold text-cyan-400 mt-0.5">{bowlersCount}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-500">All-Rounders</span>
              <div className="text-base font-bold text-amber-400 mt-0.5">{allRoundersCount}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Wicket-Keepers</span>
              <div className="text-base font-bold text-emerald-400 mt-0.5">{wkCount}</div>
            </div>
          </div>
        </div>

        {/* Tile 2: Player Self-Nomination Gateway */}
        <div className="glass-panel p-6 rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-slate-950 to-emerald-950/20 shadow-xl flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold text-emerald-400 font-mono">
              <CheckCircle2 className="w-4 h-4" />
              <span>CRICKETER REGISTRATION</span>
            </div>
            <h4 className="text-lg font-black text-white font-display mt-2">
              Nominate for Upcoming League
            </h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Submit your batting, bowling, career stats, and preferred base price to enter the live auction pool.
            </p>
          </div>

          <Link
            to="/league-register"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs transition flex items-center justify-center space-x-1.5"
          >
            <span>+ Apply as a Player</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Tile 3: Franchise Entry Portal */}
        <div className="glass-panel p-6 rounded-3xl border border-blue-500/30 bg-gradient-to-br from-slate-950 to-blue-950/20 shadow-xl flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold text-blue-400 font-mono">
              <Shield className="w-4 h-4" />
              <span>FRANCHISE PORTAL</span>
            </div>
            <h4 className="text-lg font-black text-white font-display mt-2">
              Register New Franchise
            </h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Enter a new franchise team into the league with custom team branding, purse allocation, and manager access.
            </p>
          </div>

          <Link
            to="/register-franchise"
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs transition flex items-center justify-center space-x-1.5"
          >
            <span>+ Register Franchise</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>

    </div>
  );
};
