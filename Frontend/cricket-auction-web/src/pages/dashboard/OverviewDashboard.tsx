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
  Coins, 
  Sparkles, 
  TrendingUp, 
  Shield, 
  Clock, 
  ArrowRight, 
  Zap, 
  Award, 
  Filter,
  BarChart3,
  Calendar,
  ChevronRight,
  Flame,
  Target
} from 'lucide-react';
import { auctionApi } from '../../api/auctionApi';
import { teamApi } from '../../api/teamApi';
import { playerApi } from '../../api/playerApi';
import { reportApi } from '../../api/reportApi';
import { biddingApi } from '../../api/biddingApi';
import { cricketApi } from '../../services/cricketHeroesApi';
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
import { 
  Match, 
  LiveMatchState, 
  Tournament, 
  PointsTableItem, 
  TournamentReport, 
  ScorecardDetail 
} from '../../types/cricketHeroes';
import { formatCurrency, formatPlayerType, formatDate } from '../../utils/formatters';
import { useAuth } from '../../contexts/AuthContext';
import { StartMatchModal } from '../../components/heroes/StartMatchModal';
import { TournamentReportModal } from '../../components/heroes/TournamentReportModal';
import { TournamentPointsTableModal } from '../../components/heroes/TournamentPointsTableModal';

export const OverviewDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, hasAdminPrivileges, isSuperAdmin, isAdmin, isAuctioneer } = useAuth();
  const isOrganizer = hasAdminPrivileges || isAuctioneer;
  
  // Auction State
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | 'all'>('all');
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(2);
  const [hideCompleted, setHideCompleted] = useState<boolean>(true);
  
  const [teams, setTeams] = useState<Team[]>([]);
  const [results, setResults] = useState<AuctionResult[]>([]);
  const [analytics, setAnalytics] = useState<AuctionAnalytics | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardSummary | null>(null);
  const [liveState, setLiveState] = useState<LiveAuctionState | null>(null);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [resultsTab, setResultsTab] = useState<'sold' | 'all' | 'top'>('sold');

  // CricketHeroes Match Engine State
  const [matches, setMatches] = useState<Match[]>([]);
  const [activeMatchIndex, setActiveMatchIndex] = useState<number>(0);
  const [featuredScorecard, setFeaturedScorecard] = useState<ScorecardDetail | null>(null);
  const [featuredLiveState, setFeaturedLiveState] = useState<LiveMatchState | null>(null);
  const [pointsTable, setPointsTable] = useState<PointsTableItem[]>([]);
  const [tournamentReport, setTournamentReport] = useState<TournamentReport | null>(null);

  // Modals
  const [showStartMatch, setShowStartMatch] = useState<boolean>(false);
  const [showTournamentReport, setShowTournamentReport] = useState<boolean>(false);
  const [showPointsTable, setShowPointsTable] = useState<boolean>(false);

  const isAuctionCompleted = (status: any) => {
    return status === AuctionStatus.Completed || status === 8 || status === 'Completed';
  };

  // 1. Load Seasons, Auctions, and Tournaments initially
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

  // 2. Fetch Auction Metrics & CricketHeroes Matches
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const seasonParam = selectedSeasonId === 'all' ? undefined : Number(selectedSeasonId);
        const [
          teamsData, 
          resultsData, 
          analyticsData, 
          leaderboardData, 
          liveData, 
          playersData, 
          matchesRes, 
          reportRes,
          pointsRes
        ] = await Promise.all([
          teamApi.getTeams(seasonParam).catch(() => []),
          biddingApi.getAuctionResults(selectedAuctionId).catch(() => []),
          reportApi.getAuctionAnalytics(selectedAuctionId).catch(() => null),
          reportApi.getLeaderboard(selectedAuctionId).catch(() => null),
          biddingApi.getLiveState(selectedAuctionId).catch(() => null),
          playerApi.getPlayers({ pageSize: 100 }).catch(() => null),
          cricketApi.getMatches({ pageSize: 10 }).catch(() => null),
          cricketApi.getTournamentReport(1).catch(() => null),
          cricketApi.getPointsTable(1).catch(() => null),
        ]);

        setTeams(Array.isArray(teamsData) ? teamsData : []);
        setResults(Array.isArray(resultsData) ? resultsData : []);
        setAnalytics(analyticsData);
        setLeaderboard(leaderboardData);
        setLiveState(liveData);
        setAllPlayers(playersData?.items || []);

        if (matchesRes?.data?.success && matchesRes.data.data?.items) {
          const loadedMatches = matchesRes.data.data.items;
          setMatches(loadedMatches);
          // Default to live match if available, otherwise latest completed/scheduled match
          const liveIndex = loadedMatches.findIndex((m: Match) => m.status === 'Live');
          setActiveMatchIndex(liveIndex !== -1 ? liveIndex : 0);
        }

        if (reportRes?.data?.success && reportRes.data.data) {
          setTournamentReport(reportRes.data.data);
        }
        if (pointsRes?.data?.success && pointsRes.data.data) {
          setPointsTable(pointsRes.data.data);
        }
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

  // 3. Fetch detailed scorecard & live state for the featured match
  const activeMatch = matches[activeMatchIndex] || null;
  useEffect(() => {
    if (!activeMatch) {
      setFeaturedScorecard(null);
      setFeaturedLiveState(null);
      return;
    }

    // Fetch full scorecard
    cricketApi.getMatchScorecard(activeMatch.id)
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          setFeaturedScorecard(res.data.data);
        }
      })
      .catch(() => setFeaturedScorecard(null));

    // If match is Live, fetch live match state
    if (activeMatch.status === 'Live') {
      cricketApi.getLiveState(activeMatch.id)
        .then((res) => {
          if (res.data?.success && res.data?.data) {
            setFeaturedLiveState(res.data.data);
          }
        })
        .catch(() => setFeaturedLiveState(null));
    } else {
      setFeaturedLiveState(null);
    }
  }, [activeMatch?.id, activeMatch?.status]);

  // Completed auction helpers
  const completedAuctionsCount = auctions.filter(a => isAuctionCompleted(a.status)).length;
  const visibleAuctions = hideCompleted 
    ? auctions.filter(a => !isAuctionCompleted(a.status)) 
    : auctions;

  const currentAuction = auctions.find(a => a.id === selectedAuctionId) || visibleAuctions[0] || auctions[0];
  const isCurrentAuctionCompleted = currentAuction ? isAuctionCompleted(currentAuction.status) : false;

  const isAuctionLive = Boolean(
    liveState?.status === AuctionStatus.Live || 
    (liveState?.status as any) === 6 || 
    (liveState?.status as any) === 'Live' ||
    (currentAuction?.status as any) === AuctionStatus.Live ||
    (currentAuction?.status as any) === 6 ||
    (currentAuction?.status as any) === 'Live'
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

  // Extract innings score details if available from featured scorecard
  const inn1 = featuredScorecard?.innings?.find(i => i.inningsNumber === 1);
  const inn2 = featuredScorecard?.innings?.find(i => i.inningsNumber === 2);

  return (
    <div className="space-y-7 animate-in fade-in duration-300 pb-16">
      
      {/* 1. TOP COMMAND & LEAGUE ECOSYSTEM BAR */}
      <div className="glass-panel p-4 sm:p-5 rounded-3xl border border-slate-800 bg-slate-900/90 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        
        {/* Left: Tournament Identity & Switcher */}
        <div className="flex items-center space-x-3 flex-wrap gap-2">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 p-0.5 shadow-lg shadow-amber-500/20 flex items-center justify-center text-black font-black">
            <Trophy className="w-6 h-6" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                TOURNAMENT ECOSYSTEM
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
                className="bg-slate-950 text-white font-black text-sm sm:text-base px-3 py-1.5 rounded-xl border border-slate-700 hover:border-amber-400 focus:outline-none focus:border-amber-500 font-display cursor-pointer shadow-inner"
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

        {/* Right: Quick Command Actions */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowStartMatch(true)}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition active:scale-95 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 fill-current" /> Start Match
          </button>

          <button
            type="button"
            onClick={() => setShowTournamentReport(true)}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition active:scale-95 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" /> Series Report
          </button>

          <button
            type="button"
            onClick={() => setShowPointsTable(true)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-teal-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" /> Standings Table
          </button>

          {isAuctionLive ? (
            <Link
              to={`/auction/${selectedAuctionId}`}
              className="px-3.5 py-2 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 font-black text-xs flex items-center gap-1.5 animate-pulse transition"
            >
              <Radio className="w-3.5 h-3.5 text-red-400" /> Auction Warroom
            </Link>
          ) : (
            <Link
              to={`/auction/${selectedAuctionId}`}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs flex items-center gap-1.5 transition"
            >
              <Gavel className="w-3.5 h-3.5 text-amber-400" /> Auction Floor
            </Link>
          )}
        </div>
      </div>

      {/* 2. LIVE MATCH CENTER & REAL-TIME BROADCAST SCORECARD */}
      <div className="relative rounded-3xl p-6 sm:p-7 overflow-hidden glass-panel border border-teal-500/30 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950/30 shadow-2xl space-y-5">
        
        {/* Glow Spheres */}
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-80 h-80 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-12 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

        {/* Top Header Row of Match Center */}
        <div className="flex flex-wrap items-center justify-between gap-3 relative z-10 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 shadow-sm">
              <Radio className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white font-display">
                  Live Match Center & Broadcast Scorecard
                </h2>
                {activeMatch?.status === 'Live' ? (
                  <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/40 text-[10px] font-black uppercase tracking-wider animate-pulse font-mono">
                    LIVE NOW
                  </span>
                ) : activeMatch?.status === 'Completed' ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black uppercase tracking-wider font-mono">
                    COMPLETED RESULT
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-bold uppercase font-mono">
                    UPCOMING ENCOUNTER
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeMatch ? `${activeMatch.venue || 'Local Stadium'} • ${activeMatch.matchType} • ${activeMatch.tournamentName || 'Tournament Series'}` : 'Live CricketHeroes ball-by-ball scoreboard'}
              </p>
            </div>
          </div>

          {/* Match Switcher Tabs */}
          {matches.length > 1 && (
            <div className="flex items-center gap-1.5 bg-slate-950/80 p-1 rounded-2xl border border-slate-800 text-xs font-mono overflow-x-auto">
              {matches.slice(0, 4).map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMatchIndex(idx)}
                  className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer ${
                    activeMatchIndex === idx
                      ? 'bg-teal-500 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  <span>{m.team1ShortName || m.team1Name?.slice(0, 3)} vs {m.team2ShortName || m.team2Name?.slice(0, 3)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Featured Match Scoreboard Body */}
        {activeMatch ? (
          <div className="space-y-5 relative z-10">
            {/* Teams Duel Arena */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-slate-950/80 p-5 sm:p-6 rounded-3xl border border-slate-800 shadow-inner">
              
              {/* Team 1 (Batting / Host) */}
              <div className="md:col-span-5 flex items-center justify-between md:justify-start gap-4">
                <div className="flex items-center gap-3.5">
                  {activeMatch.team1Logo ? (
                    <img
                      src={activeMatch.team1Logo}
                      alt={activeMatch.team1Name}
                      className="w-14 h-14 rounded-2xl object-cover bg-slate-900 border border-slate-700 shadow-lg"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center font-black text-teal-400 text-base font-mono">
                      {activeMatch.team1ShortName || activeMatch.team1Name.slice(0, 3)}
                    </div>
                  )}
                  <div>
                    <h3 className="font-black text-white text-base sm:text-lg leading-tight">
                      {activeMatch.team1Name}
                    </h3>
                    <span className="text-[11px] text-teal-400 font-mono uppercase font-bold">
                      {activeMatch.team1ShortName}
                    </span>
                  </div>
                </div>

                {/* Team 1 Score */}
                <div className="text-right md:ml-auto font-mono">
                  <div className="text-xl sm:text-2xl font-black text-white">
                    {inn1 ? `${inn1.totalRuns}/${inn1.wickets}` : activeMatch.team1ScoreSummary || '—'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {inn1 ? `(${inn1.overs} ov)` : 'Innings 1'}
                  </div>
                </div>
              </div>

              {/* VS & Result Pillar */}
              <div className="md:col-span-2 text-center py-2 md:py-0 border-y md:border-y-0 md:border-x border-slate-800/80 px-2">
                <span className="text-xs font-black text-amber-400/80 uppercase font-mono tracking-widest block">
                  VS
                </span>
                {activeMatch.resultSummary ? (
                  <span className="inline-block px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-black uppercase mt-1">
                    {activeMatch.resultSummary}
                  </span>
                ) : activeMatch.status === 'Live' ? (
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/40 text-[10px] font-black animate-pulse mt-1">
                    LIVE BALLS
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400 font-mono mt-1 block">Scheduled</span>
                )}
              </div>

              {/* Team 2 (Bowling / Challenger) */}
              <div className="md:col-span-5 flex items-center justify-between md:justify-end gap-4">
                {/* Team 2 Score */}
                <div className="text-left md:mr-auto font-mono order-2 md:order-1">
                  <div className="text-xl sm:text-2xl font-black text-white">
                    {inn2 ? `${inn2.totalRuns}/${inn2.wickets}` : activeMatch.team2ScoreSummary || '—'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {inn2 ? `(${inn2.overs} ov)` : 'Innings 2'}
                  </div>
                </div>

                <div className="flex items-center gap-3.5 order-1 md:order-2">
                  <div className="text-right">
                    <h3 className="font-black text-white text-base sm:text-lg leading-tight">
                      {activeMatch.team2Name}
                    </h3>
                    <span className="text-[11px] text-teal-400 font-mono uppercase font-bold">
                      {activeMatch.team2ShortName}
                    </span>
                  </div>
                  {activeMatch.team2Logo ? (
                    <img
                      src={activeMatch.team2Logo}
                      alt={activeMatch.team2Name}
                      className="w-14 h-14 rounded-2xl object-cover bg-slate-900 border border-slate-700 shadow-lg"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center font-black text-amber-400 text-base font-mono">
                      {activeMatch.team2ShortName || activeMatch.team2Name.slice(0, 3)}
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Live Crease / Match Performance Sub-panel */}
            {(featuredLiveState || featuredScorecard) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                {/* Batting Crease Spotlight */}
                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between text-slate-400 pb-1.5 border-b border-slate-800/80">
                    <span className="font-bold flex items-center gap-1.5 text-white">
                      🏏 Active Batting Crease
                    </span>
                    <span className="text-[10px] text-teal-400">
                      {featuredLiveState ? `CRR: ${featuredLiveState.currentRunRate}` : 'Innings Highlights'}
                    </span>
                  </div>
                  {featuredLiveState?.striker ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-white font-bold">
                        <span>⭐ {featuredLiveState.striker.playerName || 'Striker'}*</span>
                        <span className="text-emerald-400">{featuredLiveState.striker.runs} ({featuredLiveState.striker.balls}b) • SR {featuredLiveState.striker.strikeRate}</span>
                      </div>
                      {featuredLiveState.nonStriker && (
                        <div className="flex items-center justify-between text-slate-300">
                          <span>{featuredLiveState.nonStriker.playerName || 'Non-Striker'}</span>
                          <span>{featuredLiveState.nonStriker.runs} ({featuredLiveState.nonStriker.balls}b) • SR {featuredLiveState.nonStriker.strikeRate}</span>
                        </div>
                      )}
                    </div>
                  ) : inn1?.battingPerformances && inn1.battingPerformances.length > 0 ? (
                    <div className="space-y-1.5">
                      {inn1.battingPerformances.slice(0, 2).map((b) => (
                        <div key={b.id} className="flex items-center justify-between text-slate-200">
                          <span className="font-semibold text-white">{b.playerName || 'Batsman'}</span>
                          <span className="text-teal-300 font-bold">{b.runs} runs ({b.balls}b, {b.fours}x4, {b.sixes}x6)</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-500 py-1">Batting records syncing with engine...</div>
                  )}
                </div>

                {/* Bowling Crease Spotlight */}
                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between text-slate-400 pb-1.5 border-b border-slate-800/80">
                    <span className="font-bold flex items-center gap-1.5 text-white">
                      🎯 Bowling Attack
                    </span>
                    <span className="text-[10px] text-purple-400">Wickets & Economy</span>
                  </div>
                  {featuredLiveState?.currentBowler ? (
                    <div className="flex items-center justify-between text-white font-bold">
                      <span>⚡ {featuredLiveState.currentBowler.playerName || 'Bowler'}</span>
                      <span className="text-purple-400">
                        {featuredLiveState.currentBowler.wickets} wkts ({featuredLiveState.currentBowler.overs} ov, Econ: {featuredLiveState.currentBowler.economyRate})
                      </span>
                    </div>
                  ) : inn1?.bowlingPerformances && inn1.bowlingPerformances.length > 0 ? (
                    <div className="space-y-1.5">
                      {inn1.bowlingPerformances.slice(0, 2).map((bw) => (
                        <div key={bw.id} className="flex items-center justify-between text-slate-200">
                          <span className="font-semibold text-white">{bw.playerName || 'Bowler'}</span>
                          <span className="text-purple-300 font-bold">{bw.wickets} wkts • {bw.overs} ov • Econ: {bw.economyRate}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-500 py-1">Bowling spell syncing with engine...</div>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Actions Row for Active Match */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <Link
                  to={`/heroes/matches/${activeMatch.id}`}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-sm"
                >
                  <span>Full Scorecard & Stats</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>

                <Link
                  to={`/heroes/admin/scorer?matchId=${activeMatch.id}`}
                  className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md shadow-teal-500/20 transition cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  <span>Launch Live Scorer</span>
                </Link>
              </div>

              <Link
                to="/heroes/matches"
                className="text-xs text-teal-400 hover:text-teal-300 font-bold font-mono flex items-center gap-1 transition"
              >
                <span>View All Match Fixtures ({matches.length})</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 space-y-3">
            <Calendar className="w-10 h-10 text-slate-600 mx-auto" />
            <h4 className="text-sm font-bold text-white">No Matches Scheduled Yet</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Schedule or start a tournament match to activate real-time ball-by-ball scoreboards and standings calculations!
            </p>
            <button
              type="button"
              onClick={() => setShowStartMatch(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs"
            >
              <Zap className="w-4 h-4 fill-current" /> Start First Match
            </button>
          </div>
        )}

      </div>

      {/* 3. EXECUTIVE SERIES & AUCTION KPI RADAR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: Tournament Match Encounters */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/80 hover:border-teal-500/40 transition shadow-xl group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
              MATCH PROGRESS
            </span>
            <div className="w-10 h-10 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 group-hover:scale-110 transition">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-white font-display mt-2">
            {tournamentReport?.completedMatches ?? matches.filter(m => m.status === 'Completed').length}
            <span className="text-xs font-normal text-slate-400 ml-1">/ {tournamentReport?.totalMatches ?? matches.length} Completed</span>
          </div>
          <p className="text-xs text-teal-400 mt-1 font-mono">
            {tournamentReport?.totalRunsScored ?? 0} Total Runs Scored
          </p>
        </div>

        {/* KPI 2: Orange Cap (Leading Run Scorer) */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/80 hover:border-orange-500/40 transition shadow-xl group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
              🟠 ORANGE CAP
            </span>
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400 group-hover:scale-110 transition">
              <Flame className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-orange-400 font-display mt-2 truncate">
            {tournamentReport?.leadingRunScorer?.playerName || 'Leaderboard TBD'}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            {tournamentReport?.leadingRunScorer ? `${tournamentReport.leadingRunScorer.runs} Runs (SR ${tournamentReport.leadingRunScorer.strikeRate})` : 'Awaiting tournament matches'}
          </p>
        </div>

        {/* KPI 3: Purple Cap (Leading Wicket Taker) */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/80 hover:border-purple-500/40 transition shadow-xl group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
              🟣 PURPLE CAP
            </span>
            <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-110 transition">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-400 font-display mt-2 truncate">
            {tournamentReport?.leadingWicketTaker?.playerName || 'Leaderboard TBD'}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            {tournamentReport?.leadingWicketTaker ? `${tournamentReport.leadingWicketTaker.wickets} Wkts (Econ ${tournamentReport.leadingWicketTaker.economy})` : 'Awaiting tournament matches'}
          </p>
        </div>

        {/* KPI 4: Purse Deployment */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/80 hover:border-emerald-500/40 transition shadow-xl group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
              PURSE DEPLOYED
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-400 font-display mt-2">
            {formatCurrency(totalSpentAllTeams)}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            {purseSpentPercent}% of total {formatCurrency(totalPurseAllTeams)} budget
          </p>
        </div>

      </div>

      {/* 4. MAIN ANALYTICS & STANDINGS SECTION (TWO-COLUMN DASHBOARD) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (7 cols): Standings Table & Franchise Purse Health */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-7 border border-slate-800 bg-slate-900/80 shadow-2xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base sm:text-lg font-black text-white font-display flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-400" />
                Tournament Standings & Team Purse Health
              </h3>
              <p className="text-xs text-slate-400">Live rankings, net run rate, and franchise budget utilization</p>
            </div>
            <button
              type="button"
              onClick={() => setShowPointsTable(true)}
              className="text-xs text-teal-400 hover:text-teal-300 font-bold flex items-center gap-1 font-mono cursor-pointer"
            >
              <span>Full Standings</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mini Points Table */}
          {pointsTable.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80 shadow-inner">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3 text-center w-10">Pos</th>
                    <th className="p-3">Franchise</th>
                    <th className="p-3 text-center">P</th>
                    <th className="p-3 text-center text-teal-400 font-bold">W</th>
                    <th className="p-3 text-center text-rose-400">L</th>
                    <th className="p-3 text-center font-black text-teal-300 bg-teal-950/30">PTS</th>
                    <th className="p-3 text-right">NRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                  {pointsTable.slice(0, 5).map((pt, idx) => (
                    <tr key={pt.teamId} className="hover:bg-slate-800/40 transition">
                      <td className="p-3 text-center font-bold text-slate-400">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : `#${pt.position || idx + 1}`}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {pt.teamLogo ? (
                            <img src={pt.teamLogo} alt="" className="w-6 h-6 rounded-md object-cover" />
                          ) : (
                            <div className="w-6 h-6 rounded-md bg-teal-500/10 text-teal-400 font-black text-[10px] flex items-center justify-center">
                              {pt.shortName?.slice(0, 2) || 'TM'}
                            </div>
                          )}
                          <span className="font-bold text-white">{pt.teamName}</span>
                        </div>
                      </td>
                      <td className="p-3 text-center font-mono">{pt.played}</td>
                      <td className="p-3 text-center font-mono font-bold text-teal-400">{pt.won}</td>
                      <td className="p-3 text-center font-mono text-rose-400">{pt.lost}</td>
                      <td className="p-3 text-center font-mono font-black text-teal-300 bg-teal-950/20">{pt.points}</td>
                      <td className="p-3 text-right font-mono font-bold">
                        <span className={pt.netRunRate > 0 ? 'text-teal-400' : pt.netRunRate < 0 ? 'text-rose-400' : 'text-slate-400'}>
                          {pt.netRunRate > 0 ? `+${pt.netRunRate.toFixed(3)}` : pt.netRunRate.toFixed(3)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-center text-xs text-slate-500 rounded-2xl bg-slate-950 border border-dashed border-slate-800 font-mono">
              Standings will populate after the first match is finalized.
            </div>
          )}

          {/* Franchise Budget Progress Bars */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
              Budget Utilization & Squad Capacities
            </h4>
            <div className="space-y-2.5">
              {teams.slice(0, 4).map((team) => {
                const initial = team.initialPurse || 1000000000;
                const remaining = team.currentPurse ?? initial;
                const percentLeft = initial > 0 ? Math.round((remaining / initial) * 100) : 100;

                return (
                  <div key={team.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">{team.teamName}</span>
                      <span className="font-mono text-emerald-400 font-bold">
                        {formatCurrency(remaining)} left ({percentLeft}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-amber-500 to-emerald-400"
                        style={{ width: `${Math.max(5, Math.min(100, percentLeft))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Live Auction Hammer Activity */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 sm:p-7 border border-slate-800 bg-slate-900/80 shadow-2xl flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base sm:text-lg font-black text-white font-display flex items-center gap-2">
                  <Gavel className="w-4 h-4 text-amber-400" />
                  Auction Hammer Activity
                </h3>
                <p className="text-xs text-slate-400">Latest signings & marquee deals</p>
              </div>

              {/* Tabs */}
              <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setResultsTab('sold')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                    resultsTab === 'sold' ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sold
                </button>
                <button
                  type="button"
                  onClick={() => setResultsTab('top')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                    resultsTab === 'top' ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Top Deals
                </button>
              </div>
            </div>

            {/* Results Stream */}
            <div className="space-y-2.5 mt-3">
              {displayResults.length > 0 ? (
                displayResults.map((res) => (
                  <div
                    key={res.id}
                    className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between hover:border-slate-700 transition"
                  >
                    <div className="flex items-center space-x-3 overflow-hidden">
                      <img
                        src={res.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'}
                        alt={res.playerName}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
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
                            <span className="text-emerald-400 font-semibold">
                              ✓ Bought by {res.winningTeamName}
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
                  No hammer results recorded for this auction.
                </div>
              )}
            </div>
          </div>

          <Link
            to="/analytics"
            className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-bold font-mono transition flex items-center justify-center space-x-2"
          >
            <span>View Full Financial Ledger & Analytics</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>

      {/* 5. TALENT POOL CATEGORY DISTRIBUTION */}
      <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 font-mono">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>PLAYER TALENT POOL CATEGORY DISTRIBUTION</span>
          </div>
          <Link to="/gallery/players" className="text-xs text-cyan-400 hover:underline font-mono">
            Browse All ({allPlayers.length}) →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-slate-500">Batsmen</span>
            <div className="text-lg font-black text-white mt-0.5">{batsmenCount}</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-slate-500">Bowlers</span>
            <div className="text-lg font-black text-cyan-400 mt-0.5">{bowlersCount}</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-slate-500">All-Rounders</span>
            <div className="text-lg font-black text-amber-400 mt-0.5">{allRoundersCount}</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-slate-500">Wicket-Keepers</span>
            <div className="text-lg font-black text-emerald-400 mt-0.5">{wkCount}</div>
          </div>
        </div>
      </div>

      {/* MODALS */}
      {/* 1. Start Match Wizard */}
      <StartMatchModal
        isOpen={showStartMatch}
        onClose={() => setShowStartMatch(false)}
        preselectedTournamentId={1}
        onMatchStarted={(newMatchId) => {
          setShowStartMatch(false);
          navigate(`/heroes/admin/scorer?matchId=${newMatchId}`);
        }}
      />

      {/* 2. Full Series Championship Report Modal */}
      <TournamentReportModal
        isOpen={showTournamentReport}
        onClose={() => setShowTournamentReport(false)}
        tournamentId={1}
        tournamentName={currentAuction?.name || 'Tournament Series'}
      />

      {/* 3. In-Page Points Table Modal */}
      <TournamentPointsTableModal
        isOpen={showPointsTable}
        onClose={() => setShowPointsTable(false)}
        tournamentId={1}
        tournamentName={currentAuction?.name || 'Tournament Series'}
        onOpenReport={() => {
          setShowPointsTable(false);
          setShowTournamentReport(true);
        }}
        onOpenAddMatch={() => {
          setShowPointsTable(false);
          setShowStartMatch(true);
        }}
        onOpenMatches={() => {
          setShowPointsTable(false);
          navigate('/heroes/matches');
        }}
      />

    </div>
  );
};

export default OverviewDashboard;
