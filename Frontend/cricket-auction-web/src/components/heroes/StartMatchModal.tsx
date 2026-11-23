import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  Trophy,
  Users,
  Calendar,
  MapPin,
  Flame,
  Shield,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  ChevronRight,
  ChevronLeft,
  X,
  Target,
  Download,
  Upload,
  FileSpreadsheet
} from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Team, Tournament, Player } from '@/types/cricketHeroes';
import { useAuth } from '@/contexts/AuthContext';

interface StartMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMatchStarted?: (matchId: number) => void;
  preselectedTournamentId?: number;
}

export const StartMatchModal: React.FC<StartMatchModalProps> = ({
  isOpen,
  onClose,
  onMatchStarted,
  preselectedTournamentId
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Wizard Steps: 1: Match Info, 2: Teams, 3: Toss & Settings, 4: Squads & Openers
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lists
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);

  // Form State
  const [tournamentId, setTournamentId] = useState<number | null>(preselectedTournamentId || null);
  const [matchType, setMatchType] = useState<string>('T20');
  const [totalOvers, setTotalOvers] = useState<number>(20);
  const [ballType, setBallType] = useState<string>('Tennis');
  const [venue, setVenue] = useState<string>('Local Cricket Ground');
  const [city, setCity] = useState<string>('Mumbai');
  const [matchDate, setMatchDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Teams
  const [team1Id, setTeam1Id] = useState<number | null>(null);
  const [team2Id, setTeam2Id] = useState<number | null>(null);

  // Quick Team Creation Modal state
  const [quickTeamName, setQuickTeamName] = useState('');
  const [quickTeamShort, setQuickTeamShort] = useState('');
  const [quickTeamCity, setQuickTeamCity] = useState('');
  const [showQuickTeamModal, setShowQuickTeamModal] = useState<'team1' | 'team2' | null>(null);

  // Toss
  const [tossWinnerId, setTossWinnerId] = useState<number | null>(null);
  const [tossDecision, setTossDecision] = useState<'Batting' | 'Bowling'>('Batting');

  // Openers & Bowler
  const [strikerId, setStrikerId] = useState<number | null>(null);
  const [nonStrikerId, setNonStrikerId] = useState<number | null>(null);
  const [openingBowlerId, setOpeningBowlerId] = useState<number | null>(null);

  // Load initial lists
  useEffect(() => {
    if (isOpen) {
      if (preselectedTournamentId) {
        setTournamentId(preselectedTournamentId);
      }
      loadData();
    }
  }, [isOpen, preselectedTournamentId]);

  const loadData = async () => {
    try {
      const [tournRes, teamsRes, playersRes] = await Promise.all([
        cricketApi.getTournaments({ pageSize: 50 }),
        cricketApi.getTeams({ pageSize: 50 }),
        cricketApi.getPlayers({ pageSize: 100, isActive: true })
      ]);

      let loadedTournaments: Tournament[] = [];
      let loadedTeams: Team[] = [];

      if (tournRes.data.success) {
        loadedTournaments = tournRes.data.data.items || [];
        setTournaments(loadedTournaments);
      }
      if (teamsRes.data.success) {
        loadedTeams = teamsRes.data.data.items || [];
        setTeams(loadedTeams);
      }
      if (playersRes.data.success) {
        const activeOnly = (playersRes.data.data.items || []).filter((p) => p.isActive !== false);
        setAllPlayers(activeOnly);
        // Do not default select any batsmen or bowler - user or pitch selection will choose
        setStrikerId(null);
        setNonStrikerId(null);
        setOpeningBowlerId(null);
      }

      // Pre-select tournament teams if preselected or initial tournament
      const targetTourneyId = preselectedTournamentId || tournamentId;
      if (targetTourneyId) {
        const tourney = loadedTournaments.find(t => t.id === targetTourneyId);
        const tourneyTeamIds = tourney?.teamIds || [];
        const validTeams = loadedTeams.filter(t => tourneyTeamIds.includes(t.id));
        if (validTeams.length >= 2) {
          setTeam1Id(validTeams[0].id);
          setTeam2Id(validTeams[1].id);
          setTossWinnerId(validTeams[0].id);
        } else if (validTeams.length === 1) {
          setTeam1Id(validTeams[0].id);
          setTeam2Id(null);
          setTossWinnerId(validTeams[0].id);
        }
      } else if (loadedTeams.length >= 2) {
        setTeam1Id(loadedTeams[0].id);
        setTeam2Id(loadedTeams[1].id);
        setTossWinnerId(loadedTeams[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTournamentChange = (selectedId: number | null) => {
    setTournamentId(selectedId);
    setError(null);

    if (selectedId) {
      const tourney = tournaments.find(t => t.id === selectedId);
      const tourneyTeamIds = tourney?.teamIds || [];
      const validTeams = teams.filter(t => tourneyTeamIds.includes(t.id));

      if (validTeams.length >= 2) {
        setTeam1Id(validTeams[0].id);
        setTeam2Id(validTeams[1].id);
        setTossWinnerId(validTeams[0].id);
      } else if (validTeams.length === 1) {
        setTeam1Id(validTeams[0].id);
        setTeam2Id(null);
        setTossWinnerId(validTeams[0].id);
      } else {
        setTeam1Id(null);
        setTeam2Id(null);
        setTossWinnerId(null);
      }
    } else {
      // No tournament / Friendly
      if (teams.length >= 2) {
        setTeam1Id(teams[0].id);
        setTeam2Id(teams[1].id);
        setTossWinnerId(teams[0].id);
      }
    }
  };

  const handleQuickCreateTeam = async (target: 'team1' | 'team2') => {
    if (!quickTeamName.trim() || !quickTeamShort.trim()) {
      setError('Please provide Team Name and Short Name.');
      return;
    }

    try {
      const res = await cricketApi.createTeam({
        teamName: quickTeamName.trim(),
        shortName: quickTeamShort.trim().toUpperCase(),
        homeGround: quickTeamCity.trim() || 'City Ground',
        teamType: tournamentId ? 'Franchise' : 'Grassroots'
      });

      if (res.data.success && res.data.data) {
        const newTeam = res.data.data;
        setTeams((prev) => [newTeam, ...prev]);

        if (tournamentId) {
          try {
            await cricketApi.addTeamToTournament(tournamentId, newTeam.id);
          } catch (e) {
            console.error('Failed to link team to tournament', e);
          }
          setTournaments(prev => prev.map(tr => tr.id === tournamentId ? {
            ...tr,
            teamIds: [...(tr.teamIds || []), newTeam.id],
            teamsCount: (tr.teamsCount || 0) + 1
          } : tr));
        }

        if (target === 'team1') setTeam1Id(newTeam.id);
        if (target === 'team2') setTeam2Id(newTeam.id);
        setShowQuickTeamModal(null);
        setQuickTeamName('');
        setQuickTeamShort('');
        setQuickTeamCity('');
        setError(null);
      } else {
        setError(res.data.message || 'Failed to create quick team.');
      }
    } catch (err: any) {
      const serverMsg = err.response?.data?.message || err.response?.data?.title || (typeof err.response?.data === 'string' ? err.response.data : null);
      setError(serverMsg || (err.response?.status === 403 ? 'Access Denied: You do not have permission to create teams.' : 'Failed to create quick team.'));
    }
  };

  // Determine batting team based on toss
  const selectedTournament = tournaments.find((t) => t.id === tournamentId);
  const tournamentTeamIds = selectedTournament?.teamIds || [];
  const availableTeams = tournamentId
    ? teams.filter((t) => tournamentTeamIds.includes(t.id))
    : teams;

  const selectedTeam1 = teams.find((t) => t.id === team1Id);
  const selectedTeam2 = teams.find((t) => t.id === team2Id);

  const battingTeam =
    tossWinnerId === team1Id
      ? tossDecision === 'Batting'
        ? selectedTeam1
        : selectedTeam2
      : tossDecision === 'Batting'
        ? selectedTeam2
        : selectedTeam1;

  const bowlingTeam = battingTeam?.id === team1Id ? selectedTeam2 : selectedTeam1;

  const handleStartMatch = async () => {
    if (!team1Id || !team2Id || team1Id === team2Id) {
      setError('Please select two distinct teams.');
      return;
    }
    if (strikerId && nonStrikerId && strikerId === nonStrikerId) {
      setError('Striker and Non-Striker must be two different players.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        tournamentId: tournamentId || null,
        matchType: `${totalOvers} Overs`,
        totalOvers: totalOvers,
        team1Id: team1Id,
        team2Id: team2Id,
        venue: venue,
        city: city,
        matchDate: new Date(matchDate).toISOString(),
        tossWinnerTeamId: tossWinnerId || team1Id,
        tossDecision: tossDecision,
        strikerPlayerId: strikerId || null,
        nonStrikerPlayerId: nonStrikerId || null,
        openingBowlerPlayerId: openingBowlerId || null,
        createdByUserId: user?.id,
        createdByUserName: (user as any)?.fullName || (user as any)?.name || (user as any)?.username || 'Member'
      };

      const res = await cricketApi.startMatch(payload);
      if (res.data.success && res.data.data) {
        const newMatch = res.data.data;
        onClose();
        if (onMatchStarted) {
          onMatchStarted(newMatch.id);
        } else {
          navigate(`/heroes/admin/scorer?matchId=${newMatch.id}`);
        }
      } else {
        setError(res.data.message || 'Failed to start match.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error initializing match.');
    } finally {
      setLoading(false);
    }
  };

  const filterPlayersByTeam = (teamId?: number | null, teamName?: string) => {
    if (!teamId && !teamName) return [];
    const teamObj = (teams || []).find(t => (teamId && t?.id === teamId) || (teamName && t?.teamName?.toLowerCase() === teamName?.toLowerCase()));
    const effTeamId = teamId || teamObj?.id;
    const targetName = (teamName || teamObj?.teamName || '').trim().toLowerCase();
    const targetShort = (teamObj?.shortName || '').trim().toLowerCase();

    const matched = (allPlayers || []).filter(p => {
      if (!p) return false;
      // 1. Direct teamId match
      if (effTeamId && (p.currentTeamId === effTeamId || (Array.isArray(p.teamIds) && p.teamIds.includes(effTeamId)))) {
        return true;
      }

      // 2. Exact or substring match on player's currentTeamName
      const pCurrentTeam = (p.currentTeamName || '').trim().toLowerCase();
      if (targetName && pCurrentTeam && (pCurrentTeam === targetName || (targetName.length > 2 && pCurrentTeam.includes(targetName)))) return true;
      if (targetShort && pCurrentTeam && targetShort.length > 1 && (pCurrentTeam === targetShort || pCurrentTeam.includes(targetShort))) return true;

      // 3. Player's teamNames array
      if (targetName && Array.isArray(p.teamNames)) {
        if (p.teamNames.some(tn => Boolean(tn && typeof tn === 'string' && (tn.trim().toLowerCase() === targetName || (targetName.length > 2 && tn.trim().toLowerCase().includes(targetName)))))) {
          return true;
        }
      }

      return false;
    });

    // Priority: If team has designated Playing 11, use ONLY those players
    if (teamObj?.playing11Ids && Array.isArray(teamObj.playing11Ids) && teamObj.playing11Ids.length > 0) {
      const p11Players = matched.filter(p => teamObj.playing11Ids!.includes(p.id));
      if (p11Players.length > 0) {
        return p11Players;
      }
    }

    const p11ByFlag = matched.filter(p => p.isPlaying11);
    if (p11ByFlag.length > 0) {
      return p11ByFlag;
    }

    return matched; // Fallback to full squad from database if Playing 11 not yet set
  };

  const handleExportCSV = () => {
    const t1Obj = teams.find((t) => t.id === team1Id);
    const t2Obj = teams.find((t) => t.id === team2Id);
    const tournObj = tournaments.find((t) => t.id === tournamentId);

    const headers = 'Tournament,Team1,Team2,Format,Overs,BallType,Venue,City,Date,TossWinner,TossDecision\n';
    const row = `"${tournObj?.tournamentName || ''}","${t1Obj?.shortName || t1Obj?.teamName || ''}","${t2Obj?.shortName || t2Obj?.teamName || ''}","${matchType}",${totalOvers},"${ballType}","${venue}","${city}","${matchDate}","${tossWinnerId ? teams.find((t) => t.id === tossWinnerId)?.shortName : ''}","${tossDecision}"\n`;

    const blob = new Blob([headers + row], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `start_match_config_${matchDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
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
          lines.length > 1 &&
          (lines[0].toLowerCase().includes('team') ||
            lines[0].toLowerCase().includes('format') ||
            lines[0].toLowerCase().includes('tournament'))
            ? lines[1]
            : lines[0];

        const delimiter = dataLine.includes('\t') ? '\t' : ',';
        const cols = dataLine.split(delimiter).map((c) => c.trim().replace(/^["']|["']$/g, ''));

        if (cols.length >= 2) {
          const tournStr = cols[0];
          const t1Str = cols[1];
          const t2Str = cols[2];

          const matchedTourn = tournaments.find(
            (t) => t.tournamentName.toLowerCase().includes(tournStr.toLowerCase()) || t.id.toString() === tournStr
          );
          if (matchedTourn) setTournamentId(matchedTourn.id);

          const matchedT1 = teams.find(
            (t) =>
              t.shortName?.toLowerCase() === t1Str?.toLowerCase() ||
              t.teamName?.toLowerCase() === t1Str?.toLowerCase() ||
              t.teamName?.toLowerCase().includes(t1Str?.toLowerCase())
          );
          if (matchedT1) setTeam1Id(matchedT1.id);

          const matchedT2 = teams.find(
            (t) =>
              t.shortName?.toLowerCase() === t2Str?.toLowerCase() ||
              t.teamName?.toLowerCase() === t2Str?.toLowerCase() ||
              t.teamName?.toLowerCase().includes(t2Str?.toLowerCase())
          );
          if (matchedT2) setTeam2Id(matchedT2.id);

          if (cols[3]) setMatchType(cols[3]);
          if (cols[4] && !isNaN(Number(cols[4]))) setTotalOvers(Number(cols[4]));
          if (cols[5]) setBallType(cols[5]);
          if (cols[6]) setVenue(cols[6]);
          if (cols[7]) setCity(cols[7]);
          if (cols[8]) setMatchDate(cols[8]);
        }
      } catch (err) {
        console.error('Failed to parse match CSV', err);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl glass-panel bg-slate-900 border border-slate-800 text-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/15 border border-blue-600/30 flex items-center justify-center text-blue-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Start a Match <span className="text-xs px-2 py-0.5 rounded-full bg-blue-600/15 text-blue-400 border border-blue-600/30 font-semibold">CricHeroes Engine</span>
              </h2>
              <p className="text-xs text-slate-400">Quickly set up grassroots, box, or tournament matches and score live</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress */}
        <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-950/60 text-xs">
          {[
            { num: 1, label: 'Match Info' },
            { num: 2, label: 'Teams' },
            { num: 3, label: 'Toss' },
            { num: 4, label: 'Openers' }
          ].map((s) => (
            <button
              key={s.num}
              onClick={() => setStep(s.num)}
              className={`py-2.5 px-2 text-center font-medium border-b-2 transition flex items-center justify-center gap-1.5 cursor-pointer ${step === s.num
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-600/10 font-bold'
                : step > s.num
                  ? 'border-blue-600/50 text-slate-700 dark:text-slate-300'
                  : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400'
                }`}
            >
              <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${step >= s.num ? 'bg-blue-600 text-slate-950 font-bold' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                {s.num}
              </span>
              <span className="hidden sm:inline">{s.label}</span>
            </button>
          ))}
        </div>

        {/* Match Add Quick Import / Export Tools */}
        <div className="mx-6 mt-3 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-300 flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-400" />
            Quick Setup:
          </span>
          <div className="flex items-center gap-2">
            <label className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-300 font-bold text-[11px] flex items-center gap-1 transition cursor-pointer border border-slate-700">
              <Upload className="w-3 h-3 text-blue-400" />
              <span>Import CSV</span>
              <input type="file" accept=".csv, .txt, .tsv" onChange={handleImportCSV} className="hidden" />
            </label>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold text-[11px] flex items-center gap-1 transition cursor-pointer border border-slate-700"
              title="Export match setup to CSV"
            >
              <Download className="w-3 h-3 text-emerald-400" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-300 dark:border-red-500/30 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
          {/* STEP 1: MATCH INFO */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Select Tournament / League (Optional)
                </label>
                <select
                  value={tournamentId || ''}
                  onChange={(e) => handleTournamentChange(e.target.value ? Number(e.target.value) : null)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none font-semibold cursor-pointer"
                >
                  <option value="">⚡ Friendly / Individual Match (No Tournament)</option>
                  {tournaments.map((t) => (
                    <option key={t.id} value={t.id}>
                      🏆 {t.tournamentName} ({t.format}) - {t.teamIds?.length ?? t.teamsCount ?? 0} Teams
                    </option>
                  ))}
                </select>
                {selectedTournament && (
                  <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-1.5 flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Filtered to <strong>{availableTeams.length} teams</strong> registered in {selectedTournament.tournamentName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Match Overs</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[6, 10, 15, 20].map((ov) => (
                      <button
                        key={ov}
                        type="button"
                        onClick={() => {
                          setTotalOvers(ov);
                          setMatchType(`${ov} Overs`);
                        }}
                        className={`py-2 text-xs font-bold rounded-lg border transition cursor-pointer ${totalOvers === ov
                          ? 'bg-blue-600 text-slate-950 border-blue-500 shadow-md shadow-sm font-black'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700'
                          }`}
                      >
                        {ov} Ov
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Ball Type</label>
                  <select
                    value={ballType}
                    onChange={(e) => setBallType(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:border-blue-600 outline-none cursor-pointer"
                  >
                    <option value="Tennis">🎾 Tennis Ball (Light/Heavy)</option>
                    <option value="Leather">🔴 Leather Ball (Red/White)</option>
                    <option value="Tape">🟡 Tape Ball</option>
                    <option value="Box">📦 Box Cricket Ball</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Ground / Venue</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      placeholder="e.g. Shivaji Park Ground"
                      className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:border-blue-600 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Mumbai, Delhi, Surat"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Match Date</label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="date"
                    value={matchDate}
                    onChange={(e) => setMatchDate(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:border-blue-600 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: TEAMS SELECTION */}
          {step === 2 && (
            <div className="space-y-4">
              {selectedTournament ? (
                <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-600/10 border border-blue-300 dark:border-blue-600/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="text-xs text-blue-800 dark:text-blue-300 font-medium">
                      Tournament: <strong className="text-slate-900 dark:text-white">{selectedTournament.tournamentName}</strong> ({availableTeams.length} registered {availableTeams.length === 1 ? 'team' : 'teams'})
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600/15 text-blue-700 dark:text-blue-400 font-bold border border-blue-600/30 uppercase tracking-wider">
                    Registered Only
                  </span>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Zap className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>Friendly / Open Match: Selecting from all available teams ({teams.length})</span>
                </div>
              )}

              {tournamentId && availableTeams.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-3 shadow-xs">
                  <AlertCircle className="w-8 h-8 text-blue-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white">No Teams Registered Yet</h4>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    '{selectedTournament?.tournamentName}' does not have any teams enrolled yet. Click "+ Quick Add" on Team A or Team B below to create and register teams for this tournament.
                  </p>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Team 1 */}
                <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">Team A</span>
                    <button
                      type="button"
                      onClick={() => setShowQuickTeamModal('team1')}
                      className="text-[11px] text-blue-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Quick Add
                    </button>
                  </div>
                  <select
                    value={team1Id || ''}
                    onChange={(e) => setTeam1Id(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm focus:border-blue-600 outline-none font-semibold cursor-pointer"
                  >
                    <option value="">Select Team A</option>
                    {availableTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName} ({t.shortName})
                      </option>
                    ))}
                  </select>
                  {selectedTeam1 && (
                    <div className="text-xs text-slate-400 flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-blue-600" />
                      <span>{selectedTeam1.homeGround || selectedTeam1.teamType || 'Local Club'}</span>
                    </div>
                  )}
                </div>

                {/* Team 2 */}
                <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">Team B</span>
                    <button
                      type="button"
                      onClick={() => setShowQuickTeamModal('team2')}
                      className="text-[11px] text-blue-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Quick Add
                    </button>
                  </div>
                  <select
                    value={team2Id || ''}
                    onChange={(e) => setTeam2Id(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm focus:border-blue-500 outline-none font-semibold cursor-pointer"
                  >
                    <option value="">Select Team B</option>
                    {availableTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName} ({t.shortName})
                      </option>
                    ))}
                  </select>
                  {selectedTeam2 && (
                    <div className="text-xs text-slate-400 flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-blue-500" />
                      <span>{selectedTeam2.homeGround || selectedTeam2.teamType || 'Local Club'}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Team Modal Inline */}
              {showQuickTeamModal && (
                <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-blue-600/30 space-y-3 animate-in fade-in shadow-md">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                      Create New Team for {showQuickTeamModal === 'team1' ? 'Team A' : 'Team B'}
                    </h4>
                    <button
                      onClick={() => setShowQuickTeamModal(null)}
                      className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Team Name (e.g. Mumbai Kings)"
                      value={quickTeamName}
                      onChange={(e) => setQuickTeamName(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Short Code (e.g. MK)"
                      value={quickTeamShort}
                      onChange={(e) => setQuickTeamShort(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickCreateTeam(showQuickTeamModal)}
                    className="w-full py-1.5 rounded-lg bg-blue-600 text-slate-950 font-bold text-xs hover:bg-blue-400 transition cursor-pointer"
                  >
                    Save & Select Team
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: TOSS & INNINGS CONFIG */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700 space-y-3">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Who Won The Toss?
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTossWinnerId(team1Id)}
                    className={`p-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${tossWinnerId === team1Id
                      ? 'bg-blue-600/15 border-blue-600 text-blue-300 font-black shadow-xs'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                  >
                    <Trophy className="w-4 h-4 text-blue-400" />
                    {selectedTeam1?.teamName || 'Team A'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTossWinnerId(team2Id)}
                    className={`p-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${tossWinnerId === team2Id
                      ? 'bg-blue-600/15 border-blue-600 text-blue-300 font-black shadow-xs'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                  >
                    <Trophy className="w-4 h-4 text-blue-400" />
                    {selectedTeam2?.teamName || 'Team B'}
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700 space-y-3">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Elected To?
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTossDecision('Batting')}
                    className={`p-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${tossDecision === 'Batting'
                      ? 'bg-blue-600/15 border-blue-600 text-blue-300 font-black shadow-xs'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                  >
                    🏏 Bat First
                  </button>
                  <button
                    type="button"
                    onClick={() => setTossDecision('Bowling')}
                    className={`p-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${tossDecision === 'Bowling'
                      ? 'bg-blue-600/15 border-blue-600 text-blue-300 font-black shadow-xs'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                  >
                    🎯 Bowl First
                  </button>
                </div>
              </div>

              {/* Toss Outcome preview banner */}
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-600/10 border border-blue-300 dark:border-slate-800 text-xs text-blue-800 dark:text-blue-400 flex items-center justify-between font-medium">
                <span>
                  <strong>{battingTeam?.teamName || 'Batting Team'}</strong> will bat in 1st Innings
                </span>
                <span>
                  <strong>{bowlingTeam?.teamName || 'Bowling Team'}</strong> will bowl
                </span>
              </div>
            </div>
          )}

          {/* STEP 4: OPENING BATSMEN & BOWLER */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-300 dark:border-blue-500/20 text-xs text-blue-800 dark:text-blue-300">
                💡 <strong>Optional:</strong> You can select openers now or leave blank and select them directly on the pitch in Live Scorer.
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  <span>🏏 1st Innings Openers ({battingTeam?.teamName || 'Batting Team'} Squad Only)</span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {filterPlayersByTeam(battingTeam?.id, battingTeam?.teamName).length} players in squad
                  </span>
                </div>
                {filterPlayersByTeam(battingTeam?.id, battingTeam?.teamName).length === 0 && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                    ⚠️ No registered players found in <strong>{battingTeam?.teamName || 'batting team'}</strong> squad. Please add players to this team in Teams & Squads before selecting openers.
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-700 dark:text-slate-300 mb-1">Striker (Facing 1st Ball)</label>
                    <select
                      value={strikerId || ''}
                      onChange={(e) => setStrikerId(e.target.value ? Number(e.target.value) : null)}
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:border-blue-600 outline-none font-bold cursor-pointer"
                    >
                      <option value="">-- Select Striker from Squad --</option>
                      {filterPlayersByTeam(battingTeam?.id, battingTeam?.teamName).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.displayName} ({p.playingRole})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-700 dark:text-slate-300 mb-1">Non-Striker (Runner End)</label>
                    <select
                      value={nonStrikerId || ''}
                      onChange={(e) => setNonStrikerId(e.target.value ? Number(e.target.value) : null)}
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:border-blue-600 outline-none font-bold cursor-pointer"
                    >
                      <option value="">-- Select Non-Striker from Squad --</option>
                      {filterPlayersByTeam(battingTeam?.id, battingTeam?.teamName).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.displayName} ({p.playingRole})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  <span>🎯 Opening Bowler ({bowlingTeam?.teamName || 'Bowling Team'} Squad Only)</span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {filterPlayersByTeam(bowlingTeam?.id, bowlingTeam?.teamName).length} players in squad
                  </span>
                </div>
                {filterPlayersByTeam(bowlingTeam?.id, bowlingTeam?.teamName).length === 0 && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                    ⚠️ No registered players found in <strong>{bowlingTeam?.teamName || 'bowling team'}</strong> squad. Please add players to this team in Teams & Squads before selecting bowler.
                  </div>
                )}
                <div>
                  <select
                    value={openingBowlerId || ''}
                    onChange={(e) => setOpeningBowlerId(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:border-blue-500 outline-none font-semibold cursor-pointer"
                  >
                    <option value="">-- Select Opening Bowler from Squad --</option>
                    {filterPlayersByTeam(bowlingTeam?.id, bowlingTeam?.teamName).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName} ({p.bowlingStyle || p.playingRole})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-900/90">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 2 && (!team1Id || !team2Id || team1Id === team2Id)) {
                  setError('Please select two different teams.');
                  return;
                }
                setError(null);
                setStep((s) => s + 1);
              }}
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-slate-950 hover:bg-blue-400 font-bold text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={handleStartMatch}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-400 to-blue-600 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-sm hover:brightness-110 active:scale-95 transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span>Starting Live Scorer...</span>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Start Live Match Scorer</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
