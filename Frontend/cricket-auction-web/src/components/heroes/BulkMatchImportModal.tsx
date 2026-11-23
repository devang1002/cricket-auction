import React, { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  X,
  Calendar,
  Trophy,
  Shield,
  Trash2,
  FileText,
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Team, Tournament } from '@/types/cricketHeroes';

export interface ParsedMatchRow {
  tournamentIdentifier: string; // name or id
  tournamentId?: number;
  tournamentName?: string;
  team1Identifier: string; // name, shortName or id
  team1Id?: number;
  team1Name?: string;
  team2Identifier: string; // name, shortName or id
  team2Id?: number;
  team2Name?: string;
  matchType: string;
  venue: string;
  city: string;
  matchDate: string;
  startTime: string;
  status: string;
  tossWinnerIdentifier?: string;
  tossWinnerId?: number;
  tossDecision?: string;
  isValid: boolean;
  validationError?: string;
}

interface BulkMatchImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  allTournaments?: Tournament[];
  allTeams?: Team[];
  preselectedTournamentId?: number | null;
  currentUserId?: number;
  currentUserName?: string;
}

export const BulkMatchImportModal: React.FC<BulkMatchImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  allTournaments = [],
  allTeams = [],
  preselectedTournamentId = null,
  currentUserId,
  currentUserName = 'Organizer'
}) => {
  const [selectedTournamentId, setSelectedTournamentId] = useState<number | null>(preselectedTournamentId);
  const [parsedRows, setParsedRows] = useState<ParsedMatchRow[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [showPasteTab, setShowPasteTab] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [resultSummary, setResultSummary] = useState<{
    successful: number;
    failed: number;
    errors: string[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Download Sample CSV
  const handleDownloadTemplate = () => {
    const defaultTournName = allTournaments.find(t => t.id === selectedTournamentId)?.tournamentName || 'IND vs NZ Series 2026';
    const team1Example = allTeams[0]?.shortName || 'IND';
    const team2Example = allTeams[1]?.shortName || 'NZ';

    const csvContent =
      'Tournament,Team1,Team2,Format,Venue,City,MatchDate,StartTime,Status,TossWinner,TossDecision\n' +
      `${defaultTournName},${team1Example},${team2Example},ODI,Wankhede Stadium,Mumbai,2026-10-05,14:00,Scheduled,${team1Example},Bat\n` +
      `${defaultTournName},${team2Example},${team1Example},T20,Eden Gardens,Kolkata,2026-10-08,19:00,Scheduled,${team2Example},Bowl\n` +
      `${defaultTournName},${team1Example},${team2Example},T20,M. Chinnaswamy Stadium,Bengaluru,2026-10-12,19:30,Scheduled,${team1Example},Bat\n`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'cricheroes_matches_schedule_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Helper to match team by name, shortName or id
  const resolveTeam = (identifier: string): Team | undefined => {
    if (!identifier) return undefined;
    const clean = identifier.trim().toLowerCase();
    const asNum = Number(clean);
    if (!isNaN(asNum) && asNum > 0) {
      const byId = allTeams.find(t => t.id === asNum);
      if (byId) return byId;
    }
    return allTeams.find(
      t =>
        t.shortName?.toLowerCase() === clean ||
        t.teamName?.toLowerCase() === clean ||
        t.teamName?.toLowerCase().includes(clean)
    );
  };

  // Helper to match tournament by name or id
  const resolveTournament = (identifier: string): Tournament | undefined => {
    if (selectedTournamentId) {
      const bySelected = allTournaments.find(t => t.id === selectedTournamentId);
      if (bySelected) return bySelected;
    }
    if (!identifier) return allTournaments[0];
    const clean = identifier.trim().toLowerCase();
    const asNum = Number(clean);
    if (!isNaN(asNum) && asNum > 0) {
      const byId = allTournaments.find(t => t.id === asNum);
      if (byId) return byId;
    }
    return allTournaments.find(
      t =>
        t.tournamentName?.toLowerCase() === clean ||
        t.tournamentName?.toLowerCase().includes(clean)
    ) || allTournaments[0];
  };

  // Parse CSV / TSV text content
  const parseCSVContent = (content: string) => {
    if (!content.trim()) {
      setParsedRows([]);
      return;
    }

    const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 1) {
      setParsedRows([]);
      return;
    }

    // Determine separator
    const headerLine = lines[0];
    const delimiter = headerLine.includes('\t') ? '\t' : ',';
    const rawHeaders = headerLine.split(delimiter).map((h) => h.trim().replace(/^["']|["']$/g, '').toLowerCase());

    const colIndex = {
      tournament: rawHeaders.findIndex((h) => h.includes('tournament') || h.includes('series') || h.includes('tourn')),
      team1: rawHeaders.findIndex((h) => h.includes('team1') || h.includes('team_1') || h.includes('home_team') || h === 'team a'),
      team2: rawHeaders.findIndex((h) => h.includes('team2') || h.includes('team_2') || h.includes('away_team') || h === 'team b'),
      format: rawHeaders.findIndex((h) => h.includes('format') || h.includes('matchtype') || h.includes('type')),
      venue: rawHeaders.findIndex((h) => h.includes('venue') || h.includes('ground') || h.includes('stadium')),
      city: rawHeaders.findIndex((h) => h.includes('city') || h.includes('location')),
      matchDate: rawHeaders.findIndex((h) => h.includes('date') || h.includes('matchdate')),
      startTime: rawHeaders.findIndex((h) => h.includes('time') || h.includes('starttime')),
      status: rawHeaders.findIndex((h) => h.includes('status')),
      tossWinner: rawHeaders.findIndex((h) => h.includes('tosswinner') || h.includes('toss_winner')),
      tossDecision: rawHeaders.findIndex((h) => h.includes('tossdecision') || h.includes('decision') || h.includes('elected')),
    };

    // If header doesn't contain team1/team2, treat row 0 as data if it has commas
    const hasHeader = colIndex.team1 !== -1 || colIndex.team2 !== -1 || colIndex.venue !== -1;
    const startIndex = hasHeader ? 1 : 0;

    const rows: ParsedMatchRow[] = [];

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      let cols: string[] = [];
      if (delimiter === ',') {
        const regex = /(?:,|\n|^)("(?:(?:"")*[^"]*)*"|[^",\n]*|(?:\n|$))/g;
        let match;
        cols = [];
        while ((match = regex.exec(line)) !== null) {
          let val = match[1] ?? '';
          if (val.startsWith('"') && val.endsWith('"')) {
            val = val.substring(1, val.length - 1).replace(/""/g, '"');
          }
          cols.push(val.trim());
          if (regex.lastIndex >= line.length) break;
        }
      } else {
        cols = line.split('\t').map((c) => c.trim().replace(/^["']|["']$/g, ''));
      }

      if (cols.length < 2) continue;

      const getCol = (idx: number, fallbackIdx: number, defaultVal = ''): string => {
        if (idx !== -1 && cols[idx] !== undefined) return cols[idx].trim();
        if (cols[fallbackIdx] !== undefined) return cols[fallbackIdx].trim();
        return defaultVal;
      };

      const tournamentStr = getCol(colIndex.tournament, 0, '');
      const team1Str = getCol(colIndex.team1, 1, '');
      const team2Str = getCol(colIndex.team2, 2, '');
      const formatStr = getCol(colIndex.format, 3, 'T20');
      const venueStr = getCol(colIndex.venue, 4, 'Cricket Ground');
      const cityStr = getCol(colIndex.city, 5, 'Local');
      const matchDateStr = getCol(colIndex.matchDate, 6, new Date().toISOString().split('T')[0]);
      const startTimeStr = getCol(colIndex.startTime, 7, '14:00');
      const statusStr = getCol(colIndex.status, 8, 'Scheduled');
      const tossWinnerStr = getCol(colIndex.tossWinner, 9, '');
      const tossDecisionStr = getCol(colIndex.tossDecision, 10, 'Bat');

      // Resolve entities
      const resolvedTourn = resolveTournament(tournamentStr);
      const resolvedT1 = resolveTeam(team1Str);
      const resolvedT2 = resolveTeam(team2Str);

      let isValid = true;
      let error = '';

      if (!team1Str || !team2Str) {
        isValid = false;
        error = 'Team 1 and Team 2 are required';
      } else if (!resolvedT1) {
        isValid = false;
        error = `Team 1 '${team1Str}' not found in team master`;
      } else if (!resolvedT2) {
        isValid = false;
        error = `Team 2 '${team2Str}' not found in team master`;
      } else if (resolvedT1.id === resolvedT2.id) {
        isValid = false;
        error = 'Team 1 and Team 2 must be different teams';
      }

      const resolvedTossWinner = tossWinnerStr ? resolveTeam(tossWinnerStr) : resolvedT1;

      // Clean date
      let parsedDate = matchDateStr;
      if (matchDateStr && !isNaN(Date.parse(matchDateStr))) {
        parsedDate = new Date(matchDateStr).toISOString().split('T')[0];
      }

      rows.push({
        tournamentIdentifier: tournamentStr || resolvedTourn?.tournamentName || '',
        tournamentId: resolvedTourn?.id || 1,
        tournamentName: resolvedTourn?.tournamentName || 'Main Tournament',
        team1Identifier: team1Str,
        team1Id: resolvedT1?.id,
        team1Name: resolvedT1?.teamName,
        team2Identifier: team2Str,
        team2Id: resolvedT2?.id,
        team2Name: resolvedT2?.teamName,
        matchType: formatStr || 'T20',
        venue: venueStr || 'Cricket Stadium',
        city: cityStr || 'Mumbai',
        matchDate: parsedDate,
        startTime: startTimeStr || '14:00',
        status: ['Scheduled', 'Live', 'Completed', 'Abandoned'].includes(statusStr) ? statusStr : 'Scheduled',
        tossWinnerIdentifier: tossWinnerStr,
        tossWinnerId: resolvedTossWinner?.id || resolvedT1?.id,
        tossDecision: tossDecisionStr.toLowerCase().includes('bowl') ? 'Bowl' : 'Bat',
        isValid,
        validationError: error,
      });
    }

    setParsedRows(rows);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setResultSummary(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setRawText(content);
      parseCSVContent(content);
    };
    reader.readAsText(file);
  };

  const handlePasteChange = (val: string) => {
    setRawText(val);
    setFileName('pasted_matches.csv');
    setResultSummary(null);
    parseCSVContent(val);
  };

  const handleRemoveRow = (idx: number) => {
    setParsedRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleTournamentSelectChange = (tournId: number | null) => {
    setSelectedTournamentId(tournId);
    if (rawText) {
      parseCSVContent(rawText);
    }
  };

  // Submit all valid matches to backend
  const handleBulkSubmit = async () => {
    const validRows = parsedRows.filter((r) => r.isValid && r.team1Id && r.team2Id);
    if (validRows.length === 0) return;

    setIsSubmitting(true);
    setResultSummary(null);

    let successCount = 0;
    let failCount = 0;
    const errors: string[] = [];

    for (const row of validRows) {
      try {
        const payload = {
          tournamentId: row.tournamentId || selectedTournamentId || 1,
          matchType: row.matchType || 'T20',
          team1Id: row.team1Id,
          team2Id: row.team2Id,
          venue: row.venue || 'Cricket Stadium',
          city: row.city || 'Mumbai',
          matchDate: row.matchDate || new Date().toISOString().split('T')[0],
          startTime: row.startTime || '14:00',
          status: row.status || 'Scheduled',
          tossWinnerId: row.tossWinnerId || row.team1Id,
          tossDecision: row.tossDecision || 'Bat',
          winnerTeamId: 0,
          resultSummary: '',
          createdByUserId: currentUserId,
          createdByUserName: currentUserName,
        };

        const res = await cricketApi.createMatch(payload);
        if (res.data?.success) {
          successCount++;
        } else {
          failCount++;
          errors.push(`Match ${row.team1Name} vs ${row.team2Name}: ${res.data?.message || 'Failed to create'}`);
        }
      } catch (err: any) {
        failCount++;
        errors.push(`Match ${row.team1Name} vs ${row.team2Name}: ${err?.response?.data?.message || err?.message || 'Server error'}`);
      }
    }

    setIsSubmitting(false);
    setResultSummary({
      successful: successCount,
      failed: failCount,
      errors,
    });

    if (successCount > 0 && onSuccess) {
      onSuccess();
    }
  };

  const validCount = parsedRows.filter((r) => r.isValid).length;
  const invalidCount = parsedRows.length - validCount;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
      <div className="w-full max-w-4xl glass-panel bg-slate-900/95 border border-slate-800 rounded-3xl p-5 sm:p-7 space-y-6 shadow-2xl my-6 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white font-display flex items-center gap-2">
                Bulk Import Matches & Fixtures
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Upload CSV or Excel schedule to create multiple matches in seconds
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tournament Selection & Template Helper Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
          <div className="flex items-center gap-2.5 flex-1">
            <Trophy className="w-4 h-4 text-blue-400 shrink-0" />
            <div className="flex-1">
              <span className="text-[11px] font-bold text-slate-400 block mb-0.5">Assign To Tournament (Optional):</span>
              <select
                value={selectedTournamentId || ''}
                onChange={(e) => handleTournamentSelectChange(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="">Auto-Detect from CSV Tournament Column</option>
                {allTournaments.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.tournamentName} ({tr.format})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-blue-400 font-bold text-xs shadow-xs transition cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5" /> Download CSV Template
          </button>
        </div>

        {/* Input Methods: File Upload or Paste Text */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
            <button
              type="button"
              onClick={() => setShowPasteTab(false)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                !showPasteTab ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Upload className="w-3.5 h-3.5" /> Upload File (.csv, .txt)
            </button>
            <button
              type="button"
              onClick={() => setShowPasteTab(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                showPasteTab ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Paste Text (CSV / TSV)
            </button>
          </div>

          {!showPasteTab ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700 hover:border-blue-500/70 rounded-2xl p-6 text-center cursor-pointer transition bg-slate-950/60 hover:bg-slate-950/90 group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv, .txt, .tsv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-blue-600/15 text-blue-400 flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-white mb-1">
                {fileName ? fileName : 'Click or Drag & Drop match schedule CSV here'}
              </p>
              <p className="text-xs text-slate-400 font-mono">
                Supports columns: Tournament, Team1, Team2, Format, Venue, City, MatchDate, StartTime
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <textarea
                rows={5}
                value={rawText}
                onChange={(e) => handlePasteChange(e.target.value)}
                placeholder="Paste CSV rows here:&#10;Tournament,Team1,Team2,Format,Venue,City,MatchDate,StartTime&#10;IND vs NZ Series 2026,IND,NZ,ODI,Wankhede Stadium,Mumbai,2026-10-05,14:00"
                className="w-full p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500"
              />
            </div>
          )}
        </div>

        {/* Result Summary Banner */}
        {resultSummary && (
          <div
            className={`p-4 rounded-2xl text-xs font-bold space-y-2 border ${
              resultSummary.failed === 0
                ? 'bg-blue-600/10 border-blue-500/30 text-blue-400'
                : 'bg-red-500/10 border-red-500/30 text-red-400'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                {resultSummary.failed === 0 ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                Import Complete: <strong>{resultSummary.successful}</strong> scheduled successfully, <strong>{resultSummary.failed}</strong> failed.
              </span>
              <button
                type="button"
                onClick={() => setResultSummary(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {resultSummary.errors.length > 0 && (
              <ul className="list-disc pl-5 font-mono text-[11px] text-red-300 space-y-0.5 max-h-24 overflow-y-auto">
                {resultSummary.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Parsed Preview Table */}
        {parsedRows.length > 0 && (
          <div className="flex-1 min-h-[160px] overflow-hidden flex flex-col rounded-2xl border border-slate-800 bg-slate-950/80">
            <div className="p-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-300 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                Parsed Fixtures ({parsedRows.length} total)
              </span>
              <div className="flex items-center gap-3 font-mono text-[11px]">
                <span className="text-blue-400 font-bold">{validCount} Ready</span>
                {invalidCount > 0 && <span className="text-red-400 font-bold">{invalidCount} Need Attention</span>}
              </div>
            </div>

            <div className="overflow-x-auto overflow-y-auto flex-1">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 text-slate-400 font-bold uppercase text-[10px] tracking-wider sticky top-0 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Tournament</th>
                    <th className="py-2.5 px-3">Matchup</th>
                    <th className="py-2.5 px-3">Format</th>
                    <th className="py-2.5 px-3">Venue & City</th>
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-2 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-300">
                  {parsedRows.map((row, idx) => (
                    <tr
                      key={idx}
                      className={row.isValid ? 'hover:bg-slate-800/40 transition' : 'bg-red-500/5 hover:bg-red-500/10 transition'}
                    >
                      <td className="py-2 px-3 font-mono text-slate-500 text-[11px]">{idx + 1}</td>
                      <td className="py-2 px-3 text-white max-w-[130px] truncate" title={row.tournamentName}>
                        {row.tournamentName}
                      </td>
                      <td className="py-2 px-3">
                        <span className="text-white font-bold">{row.team1Name || row.team1Identifier}</span>
                        <span className="text-slate-500 mx-1">vs</span>
                        <span className="text-white font-bold">{row.team2Name || row.team2Identifier}</span>
                      </td>
                      <td className="py-2 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-blue-600/15 text-blue-400 font-mono text-[10px]">
                          {row.matchType}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-400 max-w-[140px] truncate" title={`${row.venue}, ${row.city}`}>
                        {row.venue}, {row.city}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-300">
                        {row.matchDate} {row.startTime}
                      </td>
                      <td className="py-2 px-3">
                        {row.isValid ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-400 bg-blue-600/15 border border-blue-500/30 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" /> Valid
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-red-400 bg-red-500/15 border border-red-500/30 px-2 py-0.5 rounded-full"
                            title={row.validationError}
                          >
                            <AlertCircle className="w-3 h-3" /> {row.validationError}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          className="p-1 rounded-md text-slate-500 hover:text-red-400 hover:bg-slate-800 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-800">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <Info className="w-4 h-4 text-slate-500 shrink-0" />
            <span>Teams will be automatically resolved by name or short code against existing teams.</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkSubmit}
              disabled={isSubmitting || validCount === 0}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Scheduling Matches...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Import {validCount} Match Fixtures</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
