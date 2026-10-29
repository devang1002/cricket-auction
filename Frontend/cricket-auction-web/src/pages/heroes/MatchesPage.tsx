import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Radio, Calendar, Trophy, Zap, Search, Layers, RefreshCw } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { useAuth } from '@/contexts/AuthContext';
import { Match, Tournament } from '@/types/cricketHeroes';
import { CricbuzzMatchCard } from '@/components/heroes/CricbuzzMatchCard';
import { StartMatchModal } from '@/components/heroes/StartMatchModal';
import { TournamentReportModal } from '@/components/heroes/TournamentReportModal';
import { TournamentPointsTableModal } from '@/components/heroes/TournamentPointsTableModal';

type MatchTab = 'live' | 'all' | 'upcoming' | 'past';

export const MatchesPage: React.FC = () => {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const canCreateMatch = true;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active Tab from URL (default to 'live' if specified, else 'all' or 'live' if active)
  const activeTabParam = (searchParams.get('tab') || '').toLowerCase();
  const getInitialTab = (): MatchTab => {
    if (activeTabParam === 'live') return 'live';
    if (activeTabParam === 'upcoming') return 'upcoming';
    if (activeTabParam === 'past' || activeTabParam === 'completed') return 'past';
    return 'all';
  };

  const [activeTab, setActiveTab] = useState<MatchTab>(getInitialTab);
  const [globalLiveCount, setGlobalLiveCount] = useState<number>(0);
  const [matches, setMatches] = useState<Match[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTournamentId, setSelectedTournamentId] = useState<number | 'ALL'>(() => {
    const tourneyFromUrl = searchParams.get('tournamentId');
    return tourneyFromUrl ? Number(tourneyFromUrl) : 'ALL';
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [showStartMatch, setShowStartMatch] = useState<boolean>(false);
  const [showTournamentReport, setShowTournamentReport] = useState<boolean>(false);
  const [pointsTableTournamentId, setPointsTableTournamentId] = useState<number | null>(null);
  const isFetchingRef = useRef<boolean>(false);

  // Sync tab if URL searchParams changes externally
  useEffect(() => {
    const tabFromUrl = (searchParams.get('tab') || '').toLowerCase();
    if (tabFromUrl === 'live') setActiveTab('live');
    else if (tabFromUrl === 'upcoming') setActiveTab('upcoming');
    else if (tabFromUrl === 'past' || tabFromUrl === 'completed') setActiveTab('past');
    else if (tabFromUrl === 'all') setActiveTab('all');
  }, [searchParams]);

  // Sync tab with URL searchParams on tab click
  const handleTabChange = (tab: MatchTab) => {
    setActiveTab(tab);
    const newParams = new URLSearchParams(searchParams);
    newParams.set('tab', tab);
    setSearchParams(newParams);
  };

  // Keep global live matches count updated for the tab badge
  useEffect(() => {
    const fetchLiveCount = () => {
      cricketApi.getLiveMatches().then((res) => {
        if (res?.data?.success && Array.isArray(res.data.data)) {
          setGlobalLiveCount(res.data.data.length);
        }
      }).catch(() => {});
    };
    fetchLiveCount();
    const interval = setInterval(fetchLiveCount, 10000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Tournaments for dropdown filter
  useEffect(() => {
    cricketApi.getTournaments({ pageSize: 50 })
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          setTournaments(res.data.data.items || []);
        }
      })
      .catch(console.error);
  }, []);

  // Map active tab to API status param
  const getStatusParamForTab = (tab: MatchTab): string | undefined => {
    switch (tab) {
      case 'live':
        return 'Live';
      case 'upcoming':
        return 'Upcoming';
      case 'past':
        return 'Completed';
      case 'all':
      default:
        return undefined;
    }
  };

  const fetchMatches = async (isBackground = false) => {
    if (isBackground && document.hidden) return;
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (!isBackground) setLoading(true);

    try {
      const statusParam = getStatusParamForTab(activeTab);
      const res = await cricketApi.getMatches({
        status: statusParam,
        tournamentId: selectedTournamentId === 'ALL' ? undefined : selectedTournamentId,
        pageSize: 50,
      });

      if (res.data.success && res.data.data) {
        setMatches(res.data.data.items || []);
      }
    } catch (err) {
      console.error('Failed to fetch matches:', err);
    } finally {
      if (!isBackground) setLoading(false);
      isFetchingRef.current = false;
    }
  };

  useEffect(() => {
    fetchMatches(false);
    const interval = setInterval(() => {
      fetchMatches(true);
    }, 12000);
    return () => clearInterval(interval);
  }, [activeTab, selectedTournamentId]);

  // Client-side search filtering by team names or tournament name
  const filteredMatches = matches.filter((m) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      (m.team1Name || '').toLowerCase().includes(query) ||
      (m.team1ShortName || '').toLowerCase().includes(query) ||
      (m.team2Name || '').toLowerCase().includes(query) ||
      (m.team2ShortName || '').toLowerCase().includes(query) ||
      (m.tournamentName || '').toLowerCase().includes(query) ||
      (m.matchNumber || '').toLowerCase().includes(query) ||
      (m.venue || '').toLowerCase().includes(query)
    );
  });

  const liveMatchesCount = matches.filter(m => m.status === 'Live').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fadeIn">
      {/* 1. Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3 font-display">
            <Radio className="w-7 h-7 text-rose-500 animate-pulse" />
            <span>Cricket <span className="text-blue-400">Match Center</span></span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Live fixtures, grassroots match scores, upcoming schedules, and completed tournament results.
          </p>
        </div>

        {/* Start Match CTA */}
        <div className="flex items-center gap-2">
          {canCreateMatch && (
            <button
              onClick={() => setShowStartMatch(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 fill-current" /> Start New Match
            </button>
          )}

          <button
            onClick={() => fetchMatches(false)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition"
            title="Refresh match scores"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. Primary Four Tabs (Live Matches, All Matches, Upcoming Matches, Past Matches) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-1.5 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar w-full sm:w-auto">
          {/* Tab 1: Live Matches */}
          <button
            type="button"
            onClick={() => handleTabChange('live')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'live'
                ? 'bg-rose-500 text-white shadow-sm ring-1 ring-rose-400/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span>Live Matches</span>
            {globalLiveCount > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                activeTab === 'live' ? 'bg-white/20 text-white' : 'bg-rose-500/30 text-rose-300'
              }`}>
                {globalLiveCount}
              </span>
            )}
          </button>

          {/* Tab 2: All Matches */}
          <button
            type="button"
            onClick={() => handleTabChange('all')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'all'
                ? 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-400/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>All Matches</span>
          </button>

          {/* Tab 3: Upcoming Matches */}
          <button
            type="button"
            onClick={() => handleTabChange('upcoming')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'upcoming'
                ? 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-400/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Upcoming Matches</span>
          </button>

          {/* Tab 4: Past Matches */}
          <button
            type="button"
            onClick={() => handleTabChange('past')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'past'
                ? 'bg-amber-500 text-slate-950 shadow-sm ring-1 ring-amber-400/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Past Matches</span>
          </button>
        </div>

        {/* Quick counter */}
        <span className="text-xs text-slate-400 font-mono hidden sm:block pr-2">
          {filteredMatches.length} {filteredMatches.length === 1 ? 'match' : 'matches'} listed
        </span>
      </div>

      {/* 3. Secondary Search & Tournament Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
        <div className="flex items-center gap-2 flex-1 min-w-[220px] max-w-md bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
          <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams, tournament, venue..."
            className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-white"
            >
              ×
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Tournament:</span>
          </div>
          <select
            value={selectedTournamentId}
            onChange={(e) => {
              const val = e.target.value === 'ALL' ? 'ALL' : Number(e.target.value);
              setSelectedTournamentId(val);
              const newParams = new URLSearchParams(searchParams);
              if (val === 'ALL') {
                newParams.delete('tournamentId');
              } else {
                newParams.set('tournamentId', val.toString());
              }
              setSearchParams(newParams);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="ALL">All Tournaments & Series</option>
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.tournamentName} ({t.format})
              </option>
            ))}
          </select>

          {selectedTournamentId !== 'ALL' && (
            <button
              type="button"
              onClick={() => setShowTournamentReport(true)}
              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <Trophy className="w-3 h-3 text-amber-400" /> Report
            </button>
          )}
        </div>
      </div>

      {/* 4. Matches Grid (Cricbuzz Cards Layout) */}
      {loading ? (
        <div className="py-24 text-center">
          <div className="w-10 h-10 border-3 border-slate-800 border-t-blue-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-mono text-slate-400">Loading matches...</p>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="py-20 text-center rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-800/80 flex items-center justify-center text-slate-400">
            {activeTab === 'live' ? (
              <Radio className="w-6 h-6 text-rose-500" />
            ) : activeTab === 'upcoming' ? (
              <Calendar className="w-6 h-6 text-blue-400" />
            ) : (
              <Trophy className="w-6 h-6 text-amber-400" />
            )}
          </div>
          <h3 className="text-base font-bold text-white font-display">
            {activeTab === 'live'
              ? 'No Live Matches Ongoing'
              : activeTab === 'upcoming'
              ? 'No Upcoming Matches Scheduled'
              : activeTab === 'past'
              ? 'No Past Matches Recorded'
              : 'No Matches Found'}
          </h3>
          <p className="text-xs text-slate-400 font-mono max-w-sm mx-auto">
            {activeTab === 'live'
              ? 'There are currently no active ball-by-ball matches in progress. Check upcoming matches or start scoring a new match!'
              : 'Try selecting a different filter or launch a new match with the button below.'}
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            {activeTab === 'live' && (
              <button
                onClick={() => handleTabChange('upcoming')}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold"
              >
                View Upcoming Matches →
              </button>
            )}
            <button
              onClick={() => setShowStartMatch(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-bold"
            >
              Start New Match
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMatches.map((m) => (
            <CricbuzzMatchCard
              key={m.id}
              match={m}
              showPointsTableModal={(tId) => setPointsTableTournamentId(tId)}
            />
          ))}
        </div>
      )}

      {/* Start Match Modal */}
      <StartMatchModal
        isOpen={showStartMatch}
        onClose={() => setShowStartMatch(false)}
        preselectedTournamentId={selectedTournamentId !== 'ALL' ? selectedTournamentId : undefined}
        onMatchStarted={(newMatchId) => {
          setShowStartMatch(false);
          fetchMatches();
          navigate(`/heroes/admin/scorer?matchId=${newMatchId}`);
        }}
      />

      {/* Points Table Modal */}
      <TournamentPointsTableModal
        isOpen={Boolean(pointsTableTournamentId)}
        onClose={() => setPointsTableTournamentId(null)}
        tournamentId={pointsTableTournamentId}
        tournamentName={
          pointsTableTournamentId
            ? tournaments.find(t => t.id === pointsTableTournamentId)?.tournamentName
            : undefined
        }
      />

      {/* Tournament Report Modal */}
      <TournamentReportModal
        isOpen={showTournamentReport}
        onClose={() => setShowTournamentReport(false)}
        tournamentId={selectedTournamentId !== 'ALL' ? selectedTournamentId : null}
        tournamentName={
          selectedTournamentId !== 'ALL'
            ? tournaments.find((t) => t.id === selectedTournamentId)?.tournamentName
            : undefined
        }
      />
    </div>
  );
};

export default MatchesPage;
