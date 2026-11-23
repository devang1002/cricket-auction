import React, { useEffect, useState } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Match, Team, Tournament } from '@/types/cricketHeroes';
import {
  Calendar,
  Plus,
  Radio,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  MapPin,
  Clock,
  ShieldCheck,
  Lock,
  Trophy,
  Filter,
  Coins,
  RefreshCw,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCricketHeroesAuth } from '@/contexts/CricketHeroesAuthContext';
import { useAuth } from '@/contexts/AuthContext';
import { TournamentReportModal } from '@/components/heroes/TournamentReportModal';
import { BulkMatchImportModal } from '@/components/heroes/BulkMatchImportModal';

export default function AdminMatches() {
  const [searchParams, setSearchParams] = useSearchParams();
  const auctionAuth = useAuth();
  const heroesAuth = useCricketHeroesAuth();
  const user = auctionAuth.user || heroesAuth.user;
  const currentUserId = auctionAuth.user?.id ?? heroesAuth.user?.id;
  const currentUserName = auctionAuth.user?.fullName || auctionAuth.user?.username || heroesAuth.user?.name || 'Member';
  const isSuperAdmin = auctionAuth.isSuperAdmin || heroesAuth.isSuperAdmin;
  const isAdmin = auctionAuth.isAdmin || heroesAuth.isAdmin || isSuperAdmin;
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);

  const [selectedTournamentFilter, setSelectedTournamentFilter] = useState<number | 'ALL'>(() => {
    const tId = searchParams.get('tournamentId');
    return tId ? Number(tId) : 'ALL';
  });
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [isBulkMatchModalOpen, setIsBulkMatchModalOpen] = useState<boolean>(false);

  const [formData, setFormData] = useState({
    tournamentId: 1,
    matchType: 'ODI',
    team1Id: 1,
    team2Id: 2,
    venue: 'Wankhede Stadium',
    city: 'Mumbai',
    matchDate: '2026-10-05',
    startTime: '14:00',
    status: 'Scheduled', // Scheduled, Live, Completed, Abandoned
    tossWinnerId: 1,
    tossDecision: 'Bat',
    winnerTeamId: 0,
    resultSummary: '',
  });

  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchMatchesList = async (isBackground = false) => {
    try {
      if (!isBackground) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }
      const mRes = await cricketApi.getMatches({
        tournamentId: selectedTournamentFilter === 'ALL' ? undefined : selectedTournamentFilter,
        pageSize: 50,
      });

      if (mRes.data?.success && mRes.data?.data) {
        setMatches(mRes.data.data.items || []);
      }
    } catch (err) {
      console.error('Error fetching matches data:', err);
    } finally {
      if (!isBackground) setLoading(false);
      setIsRefreshing(false);
    }
  };

  const fetchStaticMetadata = async () => {
    try {
      const [tRes, tournRes] = await Promise.all([
        cricketApi.getTeams({ pageSize: 50 }),
        cricketApi.getTournaments({ pageSize: 50 }),
      ]);

      if (tRes.data?.success && tRes.data?.data) setTeams(tRes.data.data.items || []);
      if (tournRes.data?.success && tournRes.data?.data) setTournaments(tournRes.data.data.items || []);
    } catch (err) {
      console.error('Error fetching metadata:', err);
    }
  };

  // 1. Fetch static metadata once on mount
  useEffect(() => {
    fetchStaticMetadata();
  }, []);

  // 2. Fetch matches on filter change, poll silently in background, and auto-sync on tab focus
  useEffect(() => {
    fetchMatchesList(false);
    const interval = setInterval(() => {
      fetchMatchesList(true);
    }, 12000);

    const handleFocus = () => {
      fetchMatchesList(true);
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [selectedTournamentFilter]);

  const getTournamentTeams = (tourneyId: number) => {
    const tourney = tournaments.find((t) => t.id === tourneyId);
    if (tourney && tourney.teamIds && tourney.teamIds.length > 0) {
      return teams.filter((t) => tourney.teamIds!.includes(t.id));
    }
    return teams;
  };

  const handleOpenAdd = () => {
    setEditingMatch(null);
    const defaultTourneyId = tournaments[0]?.id || 1;
    const tourneyTeams = getTournamentTeams(defaultTourneyId);
    const tourney = tournaments.find(t => t.id === defaultTourneyId);
    const now = new Date();
    const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    setFormData({
      tournamentId: defaultTourneyId,
      matchType: tourney?.format || 'T20',
      team1Id: tourneyTeams[0]?.id || teams[0]?.id || 1,
      team2Id: tourneyTeams[1]?.id || tourneyTeams[0]?.id || teams[1]?.id || 2,
      venue: 'Local Cricket Ground',
      city: 'Mumbai',
      matchDate: localDate,
      startTime: '14:00',
      status: 'Scheduled',
      tossWinnerId: tourneyTeams[0]?.id || teams[0]?.id || 1,
      tossDecision: 'Bat',
      winnerTeamId: 0,
      resultSummary: '',
    });
    setIsModalOpen(true);
  };

  const handleTournamentChange = (tId: number) => {
    const tourney = tournaments.find((t) => t.id === tId);
    const tourneyTeams = getTournamentTeams(tId);

    setFormData((prev) => ({
      ...prev,
      tournamentId: tId,
      matchType: tourney?.format || prev.matchType,
      team1Id: tourneyTeams[0]?.id || prev.team1Id,
      team2Id: tourneyTeams[1]?.id || tourneyTeams[0]?.id || prev.team2Id,
      tossWinnerId: tourneyTeams[0]?.id || prev.tossWinnerId,
    }));
  };

  const handleOpenEdit = (m: Match) => {
    setEditingMatch(m);
    setFormData({
      tournamentId: m.tournamentId || 1,
      matchType: m.matchType,
      team1Id: m.team1Id,
      team2Id: m.team2Id,
      venue: m.venue,
      city: m.city || '',
      matchDate: m.matchDate ? m.matchDate.split('T')[0] : '',
      startTime: m.startTime || '',
      status: m.status,
      tossWinnerId: m.tossWinnerId || m.team1Id,
      tossDecision: m.tossDecision || 'Bat',
      winnerTeamId: m.winnerTeamId || 0,
      resultSummary: m.resultSummary || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      if (editingMatch) {
        const res = await cricketApi.updateMatch(editingMatch.id, formData);
        if (res.data.success) {
          setMessage({ type: 'success', text: 'Match updated!' });
          setIsModalOpen(false);
          fetchMatchesList(false);
        }
      } else {
        const payload = {
          ...formData,
          createdByUserId: currentUserId,
          createdByUserName: currentUserName
        };
        const res = await cricketApi.createMatch(payload);
        if (res.data.success) {
          setMessage({ type: 'success', text: 'New match scheduled!' });
          setIsModalOpen(false);
          fetchMatchesList(false);
        }
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to save match' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await cricketApi.deleteMatch(id);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Match deleted' });
        setDeleteConfirmId(null);
        fetchMatchesList(false);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to delete match' });
    }
  };

  const handleExportMatchesCSV = () => {
    if (!matches || matches.length === 0) {
      setMessage({ type: 'error', text: 'No match fixtures available to export.' });
      return;
    }

    const headers = [
      'MatchID',
      'Tournament',
      'Format',
      'Team1',
      'Team2',
      'Venue',
      'City',
      'MatchDate',
      'StartTime',
      'Status',
      'TossWinner',
      'TossDecision',
      'Winner',
      'ResultSummary'
    ];

    const escapeCSV = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = matches.map((m) => [
      m.id,
      escapeCSV(m.tournamentName || m.tournamentId),
      escapeCSV(m.matchType || 'T20'),
      escapeCSV(m.team1Name || m.team1ShortName || m.team1Id),
      escapeCSV(m.team2Name || m.team2ShortName || m.team2Id),
      escapeCSV(m.venue || ''),
      escapeCSV(m.city || ''),
      escapeCSV(m.matchDate ? new Date(m.matchDate).toISOString().split('T')[0] : ''),
      escapeCSV(m.startTime || ''),
      escapeCSV(m.status || 'Scheduled'),
      escapeCSV(m.tossWinnerName || m.tossWinnerId || ''),
      escapeCSV(m.tossDecision || ''),
      escapeCSV(m.winnerTeamName || m.winnerTeamId || ''),
      escapeCSV(m.resultSummary || '')
    ].join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cricheroes_fixtures_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setMessage({ type: 'success', text: `Exported ${matches.length} match fixtures to CSV successfully!` });
  };

  const handleSingleMatchCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length === 0) return;

        const dataLine =
          lines.length > 1 && (lines[0].toLowerCase().includes('team') || lines[0].toLowerCase().includes('tournament'))
            ? lines[1]
            : lines[0];

        const delimiter = dataLine.includes('\t') ? '\t' : ',';
        const cols = dataLine.split(delimiter).map((c) => c.trim().replace(/^["']|["']$/g, ''));

        if (cols.length >= 2) {
          let matchedTourn = tournaments.find(
            (t) => t.tournamentName.toLowerCase() === cols[0].toLowerCase() || t.id.toString() === cols[0]
          );
          let t1Str = cols[1];
          let t2Str = cols[2];

          if (!matchedTourn && (cols.length < 3 || !tournaments.some((t) => t.tournamentName.toLowerCase().includes(cols[0].toLowerCase())))) {
            t1Str = cols[0];
            t2Str = cols[1];
          }

          const matchedT1 = teams.find(
            (t) =>
              t.shortName?.toLowerCase() === t1Str?.toLowerCase() ||
              t.teamName?.toLowerCase() === t1Str?.toLowerCase() ||
              t.teamName?.toLowerCase().includes(t1Str?.toLowerCase()) ||
              t.id.toString() === t1Str
          );
          const matchedT2 = teams.find(
            (t) =>
              t.shortName?.toLowerCase() === t2Str?.toLowerCase() ||
              t.teamName?.toLowerCase() === t2Str?.toLowerCase() ||
              t.teamName?.toLowerCase().includes(t2Str?.toLowerCase()) ||
              t.id.toString() === t2Str
          );

          setFormData((prev) => ({
            ...prev,
            tournamentId: matchedTourn?.id || prev.tournamentId,
            team1Id: matchedT1?.id || prev.team1Id,
            team2Id: matchedT2?.id || prev.team2Id,
            matchType: cols[3] || prev.matchType,
            venue: cols[4] || prev.venue,
            city: cols[5] || prev.city,
            matchDate: cols[6] || prev.matchDate,
            startTime: cols[7] || prev.startTime,
            status: cols[8] || prev.status,
            tossWinnerId: (cols[9] ? teams.find((t) => t.shortName?.toLowerCase() === cols[9].toLowerCase())?.id : matchedT1?.id) || prev.tossWinnerId,
            tossDecision: cols[10] || prev.tossDecision,
          }));

          setMessage({
            type: 'success',
            text: `Match fields populated from CSV: ${matchedT1?.shortName || t1Str} vs ${matchedT2?.shortName || t2Str}!`,
          });
        }
      } catch (err) {
        setMessage({ type: 'error', text: 'Failed to parse CSV file for match pre-fill.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportCurrentMatchDraft = () => {
    const t1Obj = teams.find((t) => t.id === formData.team1Id);
    const t2Obj = teams.find((t) => t.id === formData.team2Id);
    const tournObj = tournaments.find((t) => t.id === formData.tournamentId);

    const headers = 'Tournament,Team1,Team2,Format,Venue,City,MatchDate,StartTime,Status,TossWinner,TossDecision\n';
    const row = `"${tournObj?.tournamentName || formData.tournamentId}","${t1Obj?.shortName || t1Obj?.teamName || formData.team1Id}","${t2Obj?.shortName || t2Obj?.teamName || formData.team2Id}","${formData.matchType}","${formData.venue}","${formData.city}","${formData.matchDate}","${formData.startTime}","${formData.status}","${formData.tossWinnerId}","${formData.tossDecision}"\n`;

    const blob = new Blob([headers + row], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `match_fixture_draft_${formData.matchDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setMessage({ type: 'success', text: 'Match fixture draft exported to CSV successfully!' });
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Header */}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-6">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl sm:text-3xl font-black text-white font-display flex items-center gap-2">
              <Calendar className="w-7 h-7 text-blue-400" /> Match Fixture Master
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-blue-600/15 text-blue-300 border border-blue-500/30 sports-badge">
              CRICHEROES
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">Schedule encounters, update match outcomes, and trigger live ball scorer</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportMatchesCSV}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-slate-600 font-bold text-xs flex items-center gap-2 shadow-xs transition cursor-pointer"
            title="Export fixtures list to CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setIsBulkMatchModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-slate-600 font-bold text-xs flex items-center gap-2 shadow-xs transition cursor-pointer"
            title="Bulk import match fixtures from CSV / Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">Bulk Import CSV</span>
          </button>

          <button
            type="button"
            onClick={() => fetchMatchesList(false)}
            disabled={loading || isRefreshing}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-slate-600 font-bold text-xs flex items-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-50"
            title="Refresh Fixtures"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-400' : 'text-slate-400'}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <Link
            to="/heroes/admin/scorer"
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-400 font-bold text-xs flex items-center gap-2 border border-slate-700 shadow-xs transition"
          >
            <Radio className="w-4 h-4 animate-pulse" /> Live Scorer Console
          </Link>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs flex items-center gap-2 shadow-sm transition cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" /> Schedule Match
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-lg ${message.type === 'success'
            ? 'bg-blue-600/10 border border-blue-600/30 text-blue-400'
            : 'bg-red-500/10 border border-red-500/30 text-red-400'
            }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-blue-400" /> : <AlertTriangle className="w-4 h-4 text-red-400" />}
            <span>{message.text}</span>
          </div>
          <button type="button" onClick={() => setMessage(null)} className="text-slate-400 hover:text-white p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Tournament Filter & Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-md">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Trophy className="w-4 h-4 text-blue-400" />
            <span>Filter Tournament:</span>
          </div>
          <select
            value={selectedTournamentFilter}
            onChange={(e) => {
              const val = e.target.value === 'ALL' ? 'ALL' : Number(e.target.value);
              setSelectedTournamentFilter(val);
              if (val === 'ALL') {
                searchParams.delete('tournamentId');
              } else {
                searchParams.set('tournamentId', val.toString());
              }
              setSearchParams(searchParams);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="ALL">All Tournaments & Series</option>
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.tournamentName} ({t.format} • {t.season || '2026'})
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-400 font-mono">
            {matches.length} {matches.length === 1 ? 'match' : 'matches'} found
          </span>
        </div>

        {selectedTournamentFilter !== 'ALL' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" /> Full Tournament Report
            </button>
            <Link
              to={`/heroes/tournaments/${selectedTournamentFilter}`}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-300 hover:text-white font-bold text-xs transition flex items-center gap-1"
            >
              Standings & Points Table →
            </Link>
          </div>
        )}
      </div>

      {/* Matches Table */}
      <div className="glass-panel bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider font-mono">
              <tr>
                <th className="py-4 px-5">Matchup</th>
                <th className="py-4 px-4">Tournament / Format</th>
                <th className="py-4 px-4">Venue & City</th>
                <th className="py-4 px-4">Date & Time</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading fixtures...
                  </td>
                </tr>
              ) : matches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No matches found.
                  </td>
                </tr>
              ) : (
                matches.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-5">
                      <div className="font-bold text-white text-sm">
                        {m.team1ShortName || m.team1Name} vs {m.team2ShortName || m.team2Name}
                      </div>
                      {m.resultSummary && <div className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">{m.resultSummary}</div>}
                      {m.createdByUserName ? (
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-1">
                          <span>Creator:</span>
                          <span className={currentUserId && (m.createdByUserId == currentUserId || Number(m.createdByUserId) === Number(currentUserId)) ? 'text-blue-400 font-bold' : 'text-slate-300'}>
                            {m.createdByUserName}
                          </span>
                          {currentUserId && (m.createdByUserId == currentUserId || Number(m.createdByUserId) === Number(currentUserId)) && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300 font-bold">You</span>
                          )}
                        </div>
                      ) : null}
                    </td>

                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">{m.tournamentName}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">{m.matchType} Format</div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="text-slate-800 dark:text-slate-200">{m.venue}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">{m.city}</div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="text-slate-800 dark:text-slate-200">{new Date(m.matchDate).toLocaleDateString()}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">{m.startTime || '14:00 UTC'}</div>
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${m.status === 'Live'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse'
                          : m.status === 'Completed'
                            ? 'bg-blue-600/15 text-blue-400 border border-blue-600/30'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}
                      >
                        {m.status}
                      </span>
                    </td>

                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {m.status === 'Completed' ? (
                          <Link
                            to={`/heroes/matches/${m.id}`}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition shadow-xs bg-slate-800 hover:bg-slate-700 text-blue-400 border border-slate-700 hover:border-slate-600"
                            title="View Completed Scorecard & Result"
                          >
                            <Trophy className="w-3 h-3 text-blue-400" />
                            <span>Scorecard</span>
                          </Link>
                        ) : (currentUserId && (m.createdByUserId == currentUserId || Number(m.createdByUserId) === Number(currentUserId))) || isAdmin || isSuperAdmin ? (
                          <Link
                            to={`/heroes/admin/scorer?matchId=${m.id}`}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition shadow-xs ${m.status === 'Live'
                              ? 'bg-red-500/15 hover:bg-red-500 hover:text-white text-red-400 border border-red-500/30'
                              : 'bg-blue-600/15 hover:bg-blue-600 hover:text-white text-blue-400 border border-blue-600/30'
                              }`}
                            title={m.status === 'Live' ? 'Score Live Match' : 'Start Scoring Match'}
                          >
                            <Radio className={`w-3 h-3 ${m.status === 'Live' ? 'animate-pulse text-red-500' : ''}`} />
                            <span>{m.status === 'Live' ? 'Score Live' : 'Start Match'}</span>
                          </Link>
                        ) : (
                          <Link
                            to={`/heroes/matches/${m.id}`}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition shadow-xs bg-blue-500/15 hover:bg-blue-500 hover:text-white text-blue-300 border border-blue-500/30"
                            title="View Real-Time Scorecard (Viewer Mode)"
                          >
                            <ExternalLink className="w-3 h-3 text-blue-400" />
                            <span>View Score</span>
                          </Link>
                        )}
                        <Link
                          to={`/heroes/matches/${m.id}`}
                          target="_blank"
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                          title="Open Scorecard in New Tab"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(m)}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 transition cursor-pointer"
                          title="Edit Match Info"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(m.id)}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-red-600 hover:text-white text-slate-300 transition cursor-pointer"
                          title="Delete Match"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-sm glass-panel bg-slate-900/95 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center mx-auto border border-red-500/20">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-white font-display">Delete Match?</h3>
              <p className="text-xs text-slate-400">All scorecards and stats recorded will be removed.</p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmId)}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white shadow-sm transition cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="w-full max-w-lg glass-panel bg-slate-900/95 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-black text-white font-display flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-400" />
                {editingMatch ? 'Edit Match Encounter' : 'Schedule New Match'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Match Add Time: Quick Import / Export Tools */}
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs text-slate-300 font-bold">
                <FileSpreadsheet className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Match Add Tools:</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-300 hover:text-white font-bold text-[11px] flex items-center gap-1.5 transition cursor-pointer border border-slate-700 shadow-xs">
                  <Upload className="w-3.5 h-3.5 text-blue-400" />
                  <span>Import CSV</span>
                  <input
                    type="file"
                    accept=".csv, .txt, .tsv"
                    onChange={handleSingleMatchCSVUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleExportCurrentMatchDraft}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 font-bold text-[11px] flex items-center gap-1.5 transition cursor-pointer border border-slate-700 shadow-xs"
                  title="Export this match setup to CSV draft"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setIsBulkMatchModalOpen(true);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 hover:text-blue-300 font-bold text-[11px] flex items-center gap-1 transition cursor-pointer border border-blue-500/30"
                  title="Switch to bulk fixtures import modal"
                >
                  <span>Bulk Fixtures</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Tournament *</label>
                  <select
                    value={formData.tournamentId}
                    onChange={(e) => handleTournamentChange(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-semibold cursor-pointer"
                  >
                    {tournaments.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.tournamentName} ({tr.format})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Format</label>
                  <select
                    value={formData.matchType}
                    onChange={(e) => setFormData({ ...formData, matchType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-medium cursor-pointer"
                  >
                    <option value="T20">T20</option>
                    <option value="ODI">ODI</option>
                    <option value="TEST">TEST</option>
                    <option value="10 Overs">10 Overs</option>
                    <option value="6 Overs">6 Overs</option>
                  </select>
                </div>
              </div>

              {/* Tournament Teams Status */}
              {(() => {
                const tourneyTeams = getTournamentTeams(formData.tournamentId);
                const tourneyObj = tournaments.find((t) => t.id === formData.tournamentId);
                return (
                  <div className="p-2.5 rounded-xl bg-blue-600/10 border border-blue-500/30 text-[11px] text-blue-300 flex items-center justify-between font-mono">
                    <span>
                      Registered Teams in <strong>{tourneyObj?.tournamentName || 'Tournament'}</strong>: <strong>{tourneyTeams.length}</strong>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600/20 text-blue-300 font-bold uppercase">
                      Tournament Filter Active
                    </span>
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Team 1 *</label>
                  <select
                    value={formData.team1Id}
                    onChange={(e) => setFormData({ ...formData, team1Id: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-semibold cursor-pointer"
                  >
                    {getTournamentTeams(formData.tournamentId).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName} ({t.shortName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Team 2 *</label>
                  <select
                    value={formData.team2Id}
                    onChange={(e) => setFormData({ ...formData, team2Id: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-semibold cursor-pointer"
                  >
                    {getTournamentTeams(formData.tournamentId).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName} ({t.shortName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Venue</label>
                  <input
                    type="text"
                    required
                    value={formData.venue}
                    onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    placeholder="Eden Gardens"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Kolkata"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Date</label>
                  <input
                    type="date"
                    required
                    value={formData.matchDate}
                    onChange={(e) => setFormData({ ...formData, matchDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Start Time</label>
                  <input
                    type="text"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    placeholder="14:00"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-medium cursor-pointer"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Live">Live</option>
                    <option value="Completed">Completed</option>
                    <option value="Abandoned">Abandoned</option>
                  </select>
                </div>
              </div>

              {/* Toss & Batting/Bowling Decision */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-red-400" />
                  <span className="text-xs font-bold text-red-400 uppercase tracking-wider font-mono">
                    Match Toss & Decision
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">Toss Winner</label>
                    <select
                      value={formData.tossWinnerId || formData.team1Id}
                      onChange={(e) => setFormData({ ...formData, tossWinnerId: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-semibold cursor-pointer"
                    >
                      <option value={formData.team1Id}>
                        {teams.find((t) => t.id === formData.team1Id)?.teamName || 'Team 1'}
                      </option>
                      <option value={formData.team2Id}>
                        {teams.find((t) => t.id === formData.team2Id)?.teamName || 'Team 2'}
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">Elected To</label>
                    <select
                      value={formData.tossDecision || 'Bat'}
                      onChange={(e) => setFormData({ ...formData, tossDecision: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-semibold cursor-pointer"
                    >
                      <option value="Bat">Bat (Batting First)</option>
                      <option value="Bowl">Bowl (Fielding First)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Result Summary (Optional)</label>
                <input
                  type="text"
                  value={formData.resultSummary}
                  onChange={(e) => setFormData({ ...formData, resultSummary: e.target.value })}
                  placeholder="e.g. India won by 6 wickets (with 14 balls remaining)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-sm transition cursor-pointer active:scale-95"
                >
                  {saving ? 'Saving...' : editingMatch ? 'Update Match' : 'Schedule Match'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Tournament Championship Report Modal */}
      <TournamentReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        tournamentId={selectedTournamentFilter !== 'ALL' ? selectedTournamentFilter : null}
        tournamentName={
          selectedTournamentFilter !== 'ALL'
            ? tournaments.find((t) => t.id === selectedTournamentFilter)?.tournamentName
            : undefined
        }
      />

      {/* Bulk Match Import Modal */}
      <BulkMatchImportModal
        isOpen={isBulkMatchModalOpen}
        onClose={() => setIsBulkMatchModalOpen(false)}
        onSuccess={() => {
          setIsBulkMatchModalOpen(false);
          setMessage({ type: 'success', text: 'Match fixtures imported successfully!' });
          fetchMatchesList(false);
        }}
        allTournaments={tournaments}
        allTeams={teams}
        preselectedTournamentId={selectedTournamentFilter !== 'ALL' ? selectedTournamentFilter : null}
        currentUserId={currentUserId}
        currentUserName={currentUserName}
      />
    </div>
  );
}
