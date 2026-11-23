import React, { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  X,
  Users,
  Shield,
  Trash2,
  FileText,
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Team } from '@/types/cricketHeroes';

interface ParsedPlayerRow {
  fullName: string;
  shortName?: string;
  displayName?: string;
  playingRole: string;
  battingStyle: string;
  bowlingStyle: string;
  jerseyNumber?: number;
  nationality: string;
  dateOfBirth?: string;
  careerRuns?: number;
  careerWickets?: number;
  careerHundreds?: number;
  careerFifties?: number;
  isValid: boolean;
  validationError?: string;
}

interface BulkPlayerImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  allTeams?: Team[];
  preselectedTeamId?: number | null;
  preselectedTeamName?: string;
}

export const BulkPlayerImportModal: React.FC<BulkPlayerImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  allTeams = [],
  preselectedTeamId = null,
  preselectedTeamName = ''
}) => {
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(preselectedTeamId);
  const [parsedRows, setParsedRows] = useState<ParsedPlayerRow[]>([]);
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
    const csvContent =
      'FullName,PlayingRole,BattingStyle,BowlingStyle,JerseyNumber,Nationality,DateOfBirth,Runs,Wickets,Hundreds,Fifties\n' +
      'Virat Kohli,Batsman,Right-hand bat,Right-arm medium,18,India,1988-11-05,14500,5,50,75\n' +
      'Jasprit Bumrah,Bowler,Right-hand bat,Right-arm fast,93,India,1993-12-06,250,380,0,0\n' +
      'Hardik Pandya,All-Rounder,Right-hand bat,Right-arm medium fast,33,India,1993-10-11,4800,165,2,22\n' +
      'Rishabh Pant,Wicket-Keeper,Left-hand bat,None,17,India,1997-10-04,5200,0,6,28\n' +
      'Travis Head,Batsman,Left-hand bat,Right-arm off break,62,Australia,1993-12-29,6100,28,12,32\n' +
      'Rashid Khan,All-Rounder,Right-hand bat,Right-arm leg break,19,Afghanistan,1998-09-20,2100,420,0,8\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'cricheroes_players_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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

    // Detect delimiter: comma, semicolon, tab
    const firstLine = lines[0];
    let delimiter = ',';
    if (firstLine.includes('\t')) delimiter = '\t';
    else if (firstLine.includes(';') && !firstLine.includes(',')) delimiter = ';';

    // Helper to parse line with quote handling
    const parseLine = (line: string): string[] => {
      const tokens: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (c === delimiter && !inQuotes) {
          tokens.push(current.trim());
          current = '';
        } else {
          current += c;
        }
      }
      tokens.push(current.trim());
      return tokens;
    };

    const headerTokens = parseLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));

    // Find column indexes with intelligent fuzzy matching for CricHeroes exports
    const findIndex = (patterns: string[]): number => {
      return headerTokens.findIndex((h) => patterns.some((p) => h === p || h.includes(p)));
    };

    const idxName = findIndex(['fullname', 'playername', 'name', 'player']);
    const idxRole = findIndex(['playingrole', 'role', 'type', 'specialism', 'category']);
    const idxBat = findIndex(['battingstyle', 'batting', 'bathand', 'bat']);
    const idxBowl = findIndex(['bowlingstyle', 'bowling', 'bowltype', 'bowl']);
    const idxJersey = findIndex(['jerseynumber', 'jersey', 'number', 'no', 'kitno']);
    const idxNation = findIndex(['nationality', 'country', 'nation']);
    const idxDob = findIndex(['dateofbirth', 'dob', 'birthdate', 'birth']);
    const idxRuns = findIndex(['runs', 'totalruns', 'careerruns']);
    const idxWickets = findIndex(['wickets', 'totalwickets', 'wkts', 'careerwickets']);
    const idxHundreds = findIndex(['hundreds', '100s', 'centuries', 'hundred']);
    const idxFifties = findIndex(['fifties', '50s', 'halfcenturies', 'fifty']);

    const rows: ParsedPlayerRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const rawLine = lines[i].trim();
      if (!rawLine) continue;

      const tokens = parseLine(rawLine);
      const name = idxName !== -1 && tokens[idxName] ? tokens[idxName] : tokens[0] || '';
      
      if (!name) continue;

      const rawRole = (idxRole !== -1 && tokens[idxRole] ? tokens[idxRole] : '').trim().toLowerCase();
      let role = 'All-Rounder';
      if (rawRole.includes('bat') || rawRole === 'bt') role = 'Batsman';
      else if (rawRole.includes('bowl') || rawRole === 'bw') role = 'Bowler';
      else if (rawRole.includes('keeper') || rawRole.includes('wk')) role = 'Wicket-Keeper';
      else if (rawRole.includes('all') || rawRole === 'ar') role = 'All-Rounder';

      const rawBat = (idxBat !== -1 && tokens[idxBat] ? tokens[idxBat] : '').trim();
      const battingStyle =
        rawBat.toLowerCase().includes('left') ? 'Left-hand bat' : 'Right-hand bat';

      const rawBowl = (idxBowl !== -1 && tokens[idxBowl] ? tokens[idxBowl] : '').trim();
      const bowlingStyle = rawBowl || (role === 'Bowler' ? 'Right-arm medium' : 'None');

      const rawJersey = idxJersey !== -1 ? parseInt(tokens[idxJersey], 10) : NaN;
      const jerseyNumber = isNaN(rawJersey) ? undefined : rawJersey;

      const rawNation = idxNation !== -1 && tokens[idxNation] ? tokens[idxNation] : 'India';
      const rawDob = idxDob !== -1 && tokens[idxDob] ? tokens[idxDob] : undefined;

      const rawRuns = idxRuns !== -1 ? parseInt(tokens[idxRuns], 10) : undefined;
      const rawWkts = idxWickets !== -1 ? parseInt(tokens[idxWickets], 10) : undefined;
      const raw100s = idxHundreds !== -1 ? parseInt(tokens[idxHundreds], 10) : undefined;
      const raw50s = idxFifties !== -1 ? parseInt(tokens[idxFifties], 10) : undefined;

      const isValid = Boolean(name && name.length >= 2);
      const validationError = !name ? 'Player name is missing' : undefined;

      rows.push({
        fullName: name,
        displayName: name,
        playingRole: role,
        battingStyle,
        bowlingStyle,
        jerseyNumber,
        nationality: rawNation || 'India',
        dateOfBirth: rawDob,
        careerRuns: isNaN(rawRuns as number) ? undefined : rawRuns,
        careerWickets: isNaN(rawWkts as number) ? undefined : rawWkts,
        careerHundreds: isNaN(raw100s as number) ? undefined : raw100s,
        careerFifties: isNaN(raw50s as number) ? undefined : raw50s,
        isValid,
        validationError
      });
    }

    setParsedRows(rows);
  };

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setResultSummary(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setRawText(text);
      parseCSVContent(text);
    };
    reader.readAsText(file);
  };

  // Handle direct text change in paste tab
  const handleRawTextChange = (text: string) => {
    setRawText(text);
    setResultSummary(null);
    parseCSVContent(text);
  };

  // Remove a row from parsed preview
  const handleRemoveRow = (index: number) => {
    setParsedRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Execute Bulk Upload
  const handleExecuteImport = async () => {
    const validPlayers = parsedRows.filter((r) => r.isValid);
    if (validPlayers.length === 0) return;

    try {
      setIsSubmitting(true);
      setResultSummary(null);

      const payload = {
        targetTeamId: selectedTeamId ? Number(selectedTeamId) : undefined,
        players: validPlayers.map((p) => ({
          fullName: p.fullName,
          displayName: p.displayName || p.fullName,
          playingRole: p.playingRole,
          battingStyle: p.battingStyle,
          bowlingStyle: p.bowlingStyle,
          jerseyNumber: p.jerseyNumber,
          nationality: p.nationality,
          dateOfBirth: p.dateOfBirth,
          careerRuns: p.careerRuns,
          careerWickets: p.careerWickets,
          careerHundreds: p.careerHundreds,
          careerFifties: p.careerFifties,
          teamIds: selectedTeamId ? [Number(selectedTeamId)] : undefined,
          isActive: true
        }))
      };

      const res = await cricketApi.bulkCreatePlayers(payload);

      if (res.data.success && res.data.data) {
        setResultSummary({
          successful: res.data.data.successful,
          failed: res.data.data.failed,
          errors: res.data.data.errors || []
        });

        if (res.data.data.successful > 0 && onSuccess) {
          onSuccess();
        }
      }
    } catch (err: any) {
      console.error('Bulk import error:', err);
      setResultSummary({
        successful: 0,
        failed: validPlayers.length,
        errors: [err?.response?.data?.message || err?.message || 'Failed to complete bulk import.']
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const validCount = parsedRows.filter((r) => r.isValid).length;
  const invalidCount = parsedRows.filter((r) => !r.isValid).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white tracking-wide">
                  Bulk Import Players
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider bg-blue-500/20 text-blue-400 border border-blue-500/30 uppercase">
                  CSV / EXCEL
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Upload a player spreadsheet to auto-create and enroll players into rosters
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadTemplate}
              className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700/80 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Download standard CSV template"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>Download Template</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Target Team Assignment Banner */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Shield className="w-4 h-4 text-blue-400" />
              <div>
                <span className="text-xs font-bold text-white block">
                  Assign Imported Players To Team
                </span>
                <span className="text-[11px] text-slate-400">
                  {preselectedTeamName
                    ? `Defaulted to current squad: ${preselectedTeamName}`
                    : 'Optionally link all imported players directly to a team squad'}
                </span>
              </div>
            </div>

            <div className="min-w-[200px]">
              <select
                value={selectedTeamId || ''}
                onChange={(e) => setSelectedTeamId(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-bold text-white focus:outline-hidden focus:border-blue-500"
              >
                <option value="">No Team (Standalone Players Pool)</option>
                {allTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.teamName} ({t.shortName || 'Team'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Toggle File Upload / Paste Raw Text */}
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
            <button
              type="button"
              onClick={() => setShowPasteTab(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                !showPasteTab
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Upload className="w-3.5 h-3.5 inline mr-1.5" />
              Upload CSV File
            </button>
            <button
              type="button"
              onClick={() => setShowPasteTab(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                showPasteTab
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5 inline mr-1.5" />
              Paste CSV / TSV Text
            </button>
          </div>

          {!showPasteTab ? (
            /* Drag and Drop / File Input */
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700/80 hover:border-blue-500/60 rounded-3xl p-6 text-center cursor-pointer bg-slate-950/40 hover:bg-blue-500/5 transition-all group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv, .tsv, .txt"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                <Upload className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-white mb-1">
                {fileName ? fileName : 'Click to browse or drop your CSV file here'}
              </h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Supports CricHeroes player exports, Excel CSV, Google Sheets CSV, and TSV spreadsheets.
              </p>
            </div>
          ) : (
            /* Direct Textarea Paste */
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Paste comma-separated or tab-separated text:</span>
                <span className="text-[11px] text-blue-400 font-mono">Format: FullName, Role, Batting, Bowling, Jersey, Nationality</span>
              </div>
              <textarea
                rows={5}
                value={rawText}
                onChange={(e) => handleRawTextChange(e.target.value)}
                placeholder={'Virat Kohli,Batsman,Right-hand bat,Right-arm medium,18,India\nJasprit Bumrah,Bowler,Right-hand bat,Right-arm fast,93,India'}
                className="w-full p-3 bg-slate-950/80 border border-slate-800 rounded-2xl text-xs font-mono text-slate-200 focus:outline-hidden focus:border-blue-500"
              />
            </div>
          )}

          {/* Results Notification */}
          {resultSummary && (
            <div
              className={`p-4 rounded-2xl border ${
                resultSummary.failed === 0
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {resultSummary.failed === 0 ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-amber-400" />
                )}
                <span>
                  Import Finished: {resultSummary.successful} successfully added,{' '}
                  {resultSummary.failed} failed.
                </span>
              </div>
              {resultSummary.errors.length > 0 && (
                <ul className="mt-2 text-xs space-y-1 list-disc list-inside text-rose-300">
                  {resultSummary.errors.slice(0, 5).map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                  {resultSummary.errors.length > 5 && (
                    <li>...and {resultSummary.errors.length - 5} more errors</li>
                  )}
                </ul>
              )}
            </div>
          )}

          {/* Parsed Preview Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-black text-white tracking-wider uppercase">
                    Parsed Preview
                  </h4>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-400">
                    {validCount} Ready to Import
                  </span>
                  {invalidCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400">
                      {invalidCount} Invalid
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setParsedRows([]);
                    setFileName('');
                    setRawText('');
                  }}
                  className="text-xs text-slate-400 hover:text-rose-400 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear All
                </button>
              </div>

              <div className="border border-slate-800 rounded-2xl overflow-hidden max-h-60 overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-950/80 sticky top-0 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    <tr>
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">Player Name</th>
                      <th className="p-2.5">Role</th>
                      <th className="p-2.5">Batting</th>
                      <th className="p-2.5">Bowling</th>
                      <th className="p-2.5">No.</th>
                      <th className="p-2.5">Nation</th>
                      <th className="p-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {parsedRows.map((row, idx) => (
                      <tr
                        key={idx}
                        className={`hover:bg-slate-800/30 transition-colors ${
                          !row.isValid ? 'bg-rose-500/5' : ''
                        }`}
                      >
                        <td className="p-2.5 text-slate-400 text-[11px]">{idx + 1}</td>
                        <td className="p-2.5">
                          <span className="font-bold text-white block">{row.fullName}</span>
                          {!row.isValid && (
                            <span className="text-[10px] text-rose-400 block">
                              {row.validationError}
                            </span>
                          )}
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              row.playingRole === 'Batsman'
                                ? 'bg-blue-500/20 text-blue-300'
                                : row.playingRole === 'Bowler'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : row.playingRole === 'All-Rounder'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-purple-500/20 text-purple-300'
                            }`}
                          >
                            {row.playingRole}
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-300 text-[11px]">{row.battingStyle}</td>
                        <td className="p-2.5 text-slate-300 text-[11px]">{row.bowlingStyle}</td>
                        <td className="p-2.5 text-slate-400 font-mono text-[11px]">
                          {row.jerseyNumber ?? '-'}
                        </td>
                        <td className="p-2.5 text-slate-400 text-[11px]">{row.nationality}</td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(idx)}
                            className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                            title="Remove row"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-800/80 bg-slate-950/40 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Info className="w-3.5 h-3.5 text-blue-400" />
            <span>Players will be initialized with baseline career stats &amp; hero scores</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 border border-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExecuteImport}
              disabled={isSubmitting || validCount === 0}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-xs shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer transition-all"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Importing Players...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Import {validCount} Players</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
