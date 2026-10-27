import React, { useState, useEffect } from 'react';
import { MatchReport, MatchAwardWinner, InningsSummaryReport, ScorecardDetail } from '@/types/cricketHeroes';
import { cricketApi } from '@/services/cricketHeroesApi';
import {
  Trophy,
  Award,
  Zap,
  Target,
  Shield,
  Star,
  Flame,
  Activity,
  CheckCircle2,
  X,
  Layers,
  BarChart3,
  Users,
  Sparkles,
  Lock,
  ArrowRight,
  TrendingUp,
  Download,
  Coins,
  FileText,
  Clock,
  MapPin,
  Calendar,
  ChevronRight,
  Printer
} from 'lucide-react';

interface MatchReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: MatchReport | null;
  loading?: boolean;
}

export const MatchReportModal: React.FC<MatchReportModalProps> = ({
  isOpen,
  onClose,
  report,
  loading = false
}) => {
  const [activeTab, setActiveTab] = useState<'awards' | 'scorecard' | 'summary' | 'leaderboard'>('scorecard');
  const [activeScorecardInnings, setActiveScorecardInnings] = useState<number>(1);
  const [scorecard, setScorecard] = useState<ScorecardDetail | null>(null);
  const [loadingScorecard, setLoadingScorecard] = useState<boolean>(false);

  // Fetch full scorecard detail on open to guarantee every batter, bowler, and ball is loaded
  useEffect(() => {
    if (isOpen && report?.matchId) {
      setLoadingScorecard(true);
      cricketApi.getMatchScorecard(report.matchId)
        .then((res) => {
          if (res.data?.success && res.data?.data) {
            setScorecard(res.data.data);
          }
        })
        .catch((err) => {
          console.error("Error fetching match scorecard:", err);
        })
        .finally(() => {
          setLoadingScorecard(false);
        });
    }
  }, [isOpen, report?.matchId]);

  if (!isOpen) return null;

  // Helpers to safely extract and calculate match details
  const innings1 = report?.inningsSummaries?.find((i) => i.inningsNumber === 1);
  const innings2 = report?.inningsSummaries?.find((i) => i.inningsNumber === 2);

  const team1Name = report?.team1Name || innings1?.battingTeamName || scorecard?.match?.team1Name || 'Team 1';
  const team1Short = report?.team1ShortName || innings1?.battingTeamShortName || scorecard?.match?.team1ShortName || team1Name.substring(0, 4).toUpperCase();
  const team1Logo = report?.team1Logo || innings1?.battingTeamLogo || scorecard?.match?.team1Logo;
  
  const team2Name = report?.team2Name || (innings1 ? innings1.bowlingTeamName : (innings2 ? innings2.battingTeamName : scorecard?.match?.team2Name || 'Team 2'));
  const team2Short = report?.team2ShortName || (innings1 ? innings1.bowlingTeamShortName : (innings2 ? innings2.battingTeamShortName : scorecard?.match?.team2ShortName || team2Name.substring(0, 4).toUpperCase()));
  const team2Logo = report?.team2Logo || innings1?.bowlingTeamLogo || innings2?.battingTeamLogo || scorecard?.match?.team2Logo;

  // Innings for each team
  const t1Innings = report?.inningsSummaries?.find(i => 
    (i.battingTeamName || '').toLowerCase() === (team1Name || '').toLowerCase() || 
    Boolean(i.battingTeamShortName && team1Short && i.battingTeamShortName.toLowerCase() === team1Short.toLowerCase())
  ) || innings1;
  const t2Innings = report?.inningsSummaries?.find(i => 
    (i.battingTeamName || '').toLowerCase() === (team2Name || '').toLowerCase() || 
    Boolean(i.battingTeamShortName && team2Short && i.battingTeamShortName.toLowerCase() === team2Short.toLowerCase())
  ) || innings2;

  const t1Runs = t1Innings?.totalRuns ?? (report?.team1Runs ?? 0);
  const t1Wkts = t1Innings?.wickets ?? (report?.team1Wickets ?? 0);
  const t1OversFormatted = t1Innings?.formattedOvers || (t1Innings ? `${t1Innings.overs}` : (report?.team1Overs || '0.0'));
  const t1ScoreStr = t1Innings ? `${t1Runs}/${t1Wkts}` : (report?.team1ScoreSummary || 'Yet to bat');

  const t2Runs = t2Innings?.totalRuns ?? (report?.team2Runs ?? 0);
  const t2Wkts = t2Innings?.wickets ?? (report?.team2Wickets ?? 0);
  const t2OversFormatted = t2Innings?.formattedOvers || (t2Innings ? `${t2Innings.overs}` : (report?.team2Overs || '0.0'));
  const t2ScoreStr = t2Innings ? `${t2Runs}/${t2Wkts}` : (report?.team2ScoreSummary || 'Yet to bat');

  // Smart winner resolution
  let winnerTeamName = report?.winnerTeamName || scorecard?.match?.winnerTeamName;
  let computedResult = report?.resultSummary || scorecard?.match?.resultSummary || '';

  if (innings1 && innings2) {
    if (innings2.totalRuns > innings1.totalRuns) {
      winnerTeamName = innings2.battingTeamName;
      const wktsLeft = Math.max(1, 10 - innings2.wickets);
      if (!computedResult || computedResult.trim().toUpperCase() === 'WIN' || computedResult.toLowerCase().includes('completed')) {
        computedResult = `${innings2.battingTeamName} won by ${wktsLeft} wickets`;
      }
    } else if (innings1.totalRuns > innings2.totalRuns) {
      winnerTeamName = innings1.battingTeamName;
      const runDiff = innings1.totalRuns - innings2.totalRuns;
      if (!computedResult || computedResult.trim().toUpperCase() === 'WIN' || computedResult.toLowerCase().includes('completed')) {
        computedResult = `${innings1.battingTeamName} won by ${runDiff} runs`;
      }
    } else if (innings1.totalRuns === innings2.totalRuns && innings1.totalRuns > 0) {
      if (!computedResult || computedResult.trim().toUpperCase() === 'WIN') {
        computedResult = 'Match Tied (Scores Level)';
      }
    }
  }

  if (!computedResult || computedResult.trim().toUpperCase() === 'WIN') {
    computedResult = winnerTeamName ? `${winnerTeamName} won the match` : 'Match Completed';
  }

  const isTeam1Winner = Boolean(
    winnerTeamName &&
    ((winnerTeamName || '').toLowerCase() === (team1Name || '').toLowerCase() ||
     Boolean(team1Short && (winnerTeamName || '').toLowerCase() === team1Short.toLowerCase()))
  );

  const isTeam2Winner = Boolean(
    winnerTeamName &&
    ((winnerTeamName || '').toLowerCase() === (team2Name || '').toLowerCase() ||
     Boolean(team2Short && (winnerTeamName || '').toLowerCase() === team2Short.toLowerCase()))
  );

  // Format overs cleanly (e.g. 21 -> 2.1 ov)
  const cleanOversText = (str?: string) => {
    if (!str) return '-';
    return str.replace(/(\d{1,2})(\d) ov/, '$1.$2 ov');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-5xl rounded-3xl bg-slate-950 border border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col text-slate-100">
        
        {/* ============================================================ */}
        {/* CRICBUZZ HEADER & METADATA BAR */}
        {/* ============================================================ */}
        <div className="px-6 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 font-black uppercase tracking-wider flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" /> Match Awards & Scorecard
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Lock className="w-3 h-3" /> Scorecard Locked
            </span>
            {report?.tournamentName && (
              <span className="font-semibold text-slate-400 hidden sm:inline">
                • {report.tournamentName}
              </span>
            )}
            {report?.matchType && (
              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-bold text-[10px]">
                {report.matchType}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700 transition shadow-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title="Print or Save as PDF"
            >
              <Printer className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Print / PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-2xl bg-slate-800/80 border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700 transition shadow-lg cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* CRICBUZZ HERO SCORECARD BANNER */}
        {/* ============================================================ */}
        <div className="p-5 sm:p-7 bg-gradient-to-br from-slate-900 via-[#0c1427] to-[#080d1a] border-b border-slate-800 shrink-0 space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            
            {/* Team 1 Score Box */}
            <div
              className={`flex-1 p-4 sm:p-5 rounded-2xl border transition-all ${
                isTeam1Winner
                  ? 'bg-emerald-950/30 border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/40'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="relative">
                    {team1Logo ? (
                      <img
                        src={team1Logo}
                        alt={team1Name}
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-slate-700 shadow-md"
                      />
                    ) : (
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-800 flex items-center justify-center font-black text-white text-base shadow-md border border-emerald-400/30">
                        {team1Short.substring(0, 3)}
                      </div>
                    )}
                    {isTeam1Winner && (
                      <div className="absolute -top-2 -right-2 bg-amber-500 text-slate-950 p-1 rounded-full shadow-lg" title="Winner">
                        <Trophy className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-black text-white">{team1Name}</h3>
                      {isTeam1Winner && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-wider border border-emerald-500/30">
                          Winner
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-slate-400">{team1Short}</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-400 tracking-tight">
                    {t1ScoreStr}
                  </div>
                  {t1Innings && (
                    <div className="text-[11px] font-semibold text-slate-400">
                      ({t1OversFormatted} ov • RR {t1Innings.runRate})
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* VS Badge */}
            <div className="flex md:flex-col items-center justify-center shrink-0 px-2 py-1">
              <span className="px-3 py-1 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 font-black text-xs uppercase tracking-widest shadow-inner">
                VS
              </span>
            </div>

            {/* Team 2 Score Box */}
            <div
              className={`flex-1 p-4 sm:p-5 rounded-2xl border transition-all ${
                isTeam2Winner
                  ? 'bg-emerald-950/30 border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/40'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="relative">
                    {team2Logo ? (
                      <img
                        src={team2Logo}
                        alt={team2Name}
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-slate-700 shadow-md"
                      />
                    ) : (
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-800 flex items-center justify-center font-black text-white text-base shadow-md border border-blue-400/30">
                        {team2Short.substring(0, 3)}
                      </div>
                    )}
                    {isTeam2Winner && (
                      <div className="absolute -top-2 -right-2 bg-amber-500 text-slate-950 p-1 rounded-full shadow-lg" title="Winner">
                        <Trophy className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-black text-white">{team2Name}</h3>
                      {isTeam2Winner && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-wider border border-emerald-500/30">
                          Winner
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-slate-400">{team2Short}</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-400 tracking-tight">
                    {t2ScoreStr}
                  </div>
                  {t2Innings && (
                    <div className="text-[11px] font-semibold text-slate-400">
                      ({t2OversFormatted} ov • RR {t2Innings.runRate})
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Cricbuzz Match Result Statement & Toss info */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-slate-900 to-amber-500/15 border border-emerald-500/30 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-inner">
            <div className="flex items-center gap-2.5 text-center sm:text-left">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span className="text-sm font-black text-white tracking-tight">
                {computedResult}
              </span>
            </div>

            {report?.tossSummary ? (
              <div className="flex items-center gap-1.5 text-xs text-slate-300 font-semibold bg-slate-950/60 px-3 py-1 rounded-xl border border-slate-800">
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span>{report.tossSummary}</span>
              </div>
            ) : (
              <div className="text-xs text-slate-400 font-medium">
                Venue: {report?.venue || 'Local Cricket Ground'}
              </div>
            )}
          </div>
        </div>

        {/* ============================================================ */}
        {/* CRICBUZZ APP NAVIGATION TABS */}
        {/* ============================================================ */}
        <div className="flex border-b border-slate-800 bg-slate-900/80 px-4 sm:px-6 shrink-0 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('awards')}
            className={`py-3.5 px-4 text-xs font-black transition border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'awards'
                ? 'border-amber-500 text-amber-400 bg-amber-500/10'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4" /> Match Awards & Superlatives
          </button>
          
          <button
            type="button"
            onClick={() => setActiveTab('scorecard')}
            className={`py-3.5 px-4 text-xs font-black transition border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'scorecard'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" /> Full Scorecard
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`py-3.5 px-4 text-xs font-black transition border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'summary'
                ? 'border-blue-500 text-blue-400 bg-blue-500/10'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4" /> Team & Innings Comparison
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`py-3.5 px-4 text-xs font-black transition border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'leaderboard'
                ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" /> Player Impact Leaderboard
          </button>
        </div>

        {/* ============================================================ */}
        {/* MODAL SCROLLABLE BODY */}
        {/* ============================================================ */}
        <div className="p-5 sm:p-8 overflow-y-auto space-y-8 flex-1">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-3">
              <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
              <p className="text-xs text-slate-400 font-bold">Calculating Cricbuzz awards & impact ratings...</p>
            </div>
          ) : !report ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              No report available for this match yet.
            </div>
          ) : (
            <>
              {/* ============================================================ */}
              {/* TAB 1: AWARDS & SUPERLATIVES */}
              {/* ============================================================ */}
              {activeTab === 'awards' && (
                <div className="space-y-6 animate-fadeIn">
                  
                  {/* 1. PLAYER OF THE MATCH HERO BANNER */}
                  {report.playerOfTheMatch && (
                    <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-amber-500/20 via-slate-900 to-amber-950/40 border-2 border-amber-500/50 p-6 sm:p-8 shadow-2xl space-y-4">
                      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
                        <span className="px-4 py-1.5 rounded-full bg-amber-500 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-amber-500/30">
                          <CrownIcon className="w-4 h-4" /> Player of the Match
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                        <div className="relative">
                          <img
                            src={
                              report.playerOfTheMatch.playerImage ||
                              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300'
                            }
                            alt={report.playerOfTheMatch.playerName}
                            className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-2 border-amber-400 shadow-2xl shadow-amber-500/20"
                          />
                          <div className="absolute -bottom-2 -right-2 bg-amber-500 text-slate-950 p-1.5 rounded-xl shadow-lg font-black text-xs">
                            ★ MVP
                          </div>
                        </div>

                        <div className="space-y-2 text-center sm:text-left flex-1">
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                            <h3 className="text-2xl sm:text-3xl font-black text-white">
                              {report.playerOfTheMatch.playerName}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300">
                              {report.playerOfTheMatch.teamName}
                            </span>
                          </div>

                          <p className="text-sm font-extrabold text-amber-300">
                            {cleanOversText(report.playerOfTheMatch.primaryStat)}
                          </p>
                          <p className="text-xs text-slate-300 font-medium">
                            {report.playerOfTheMatch.secondaryStat}
                          </p>

                          {/* Impact Points Breakdown Pills */}
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2">
                            {Object.entries(report.playerOfTheMatch.metricBreakdown || {}).map(([k, v]) => (
                              <span
                                key={k}
                                className="px-3 py-1 rounded-xl bg-slate-900/90 border border-amber-500/30 text-[11px] font-bold text-slate-200"
                              >
                                <strong className="text-amber-400">{k}:</strong> {v}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 2. CORE AWARDS 3-COLUMN GRID: Best Batsman, Best Bowler, Best Fielder */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {/* Best Batsman Card */}
                    <div className="p-6 rounded-3xl bg-slate-900/90 border border-emerald-500/30 space-y-4 shadow-xl relative overflow-hidden group hover:border-emerald-500/60 transition">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5" /> Best Batsman
                        </span>
                        <span className="text-xs font-mono font-bold text-emerald-400">
                          {report.bestBatsman?.points} pts
                        </span>
                      </div>

                      {report.bestBatsman ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                report.bestBatsman.playerImage ||
                                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'
                              }
                              alt=""
                              className="w-12 h-12 rounded-2xl object-cover border border-emerald-500/30"
                            />
                            <div>
                              <h4 className="text-base font-black text-white">
                                {report.bestBatsman.playerName}
                              </h4>
                              <span className="text-xs text-slate-400 font-semibold">
                                {report.bestBatsman.teamShortName || report.bestBatsman.teamName}
                              </span>
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
                            <div className="font-extrabold text-emerald-400 text-sm">
                              {report.bestBatsman.primaryStat}
                            </div>
                            <div className="text-slate-400 text-[11px]">
                              {report.bestBatsman.secondaryStat}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 italic py-4 text-center">
                          No batting data
                        </div>
                      )}
                    </div>

                    {/* Best Bowler Card */}
                    <div className="p-6 rounded-3xl bg-slate-900/90 border border-blue-500/30 space-y-4 shadow-xl relative overflow-hidden group hover:border-blue-500/60 transition">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                          <Target className="w-3.5 h-3.5" /> Best Bowler
                        </span>
                        <span className="text-xs font-mono font-bold text-blue-400">
                          {report.bestBowler?.points} pts
                        </span>
                      </div>

                      {report.bestBowler ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                report.bestBowler.playerImage ||
                                'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150'
                              }
                              alt=""
                              className="w-12 h-12 rounded-2xl object-cover border border-blue-500/30"
                            />
                            <div>
                              <h4 className="text-base font-black text-white">
                                {report.bestBowler.playerName}
                              </h4>
                              <span className="text-xs text-slate-400 font-semibold">
                                {report.bestBowler.teamShortName || report.bestBowler.teamName}
                              </span>
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
                            <div className="font-extrabold text-blue-400 text-sm">
                              {cleanOversText(report.bestBowler.primaryStat)}
                            </div>
                            <div className="text-slate-400 text-[11px]">
                              {cleanOversText(report.bestBowler.secondaryStat)}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 italic py-4 text-center">
                          No bowling data
                        </div>
                      )}
                    </div>

                    {/* Best Fielder Card */}
                    <div className="p-6 rounded-3xl bg-slate-900/90 border border-purple-500/30 space-y-4 shadow-xl relative overflow-hidden group hover:border-purple-500/60 transition">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5" /> Best Fielder
                        </span>
                        <span className="text-xs font-mono font-bold text-purple-400">
                          {report.bestFielder?.points || 0} pts
                        </span>
                      </div>

                      {report.bestFielder ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                report.bestFielder.playerImage ||
                                'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150'
                              }
                              alt=""
                              className="w-12 h-12 rounded-2xl object-cover border border-purple-500/30"
                            />
                            <div>
                              <h4 className="text-base font-black text-white">
                                {report.bestFielder.playerName}
                              </h4>
                              <span className="text-xs text-slate-400 font-semibold">
                                {report.bestFielder.teamShortName || report.bestFielder.teamName}
                              </span>
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
                            <div className="font-extrabold text-purple-400 text-sm">
                              {report.bestFielder.primaryStat}
                            </div>
                            <div className="text-slate-400 text-[11px]">
                              {report.bestFielder.secondaryStat}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 italic py-4 text-center">
                          No fielding dismissals recorded
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. ADDITIONAL SUPERLATIVES: Super Striker & Maximum Sixes */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Super Striker */}
                    {report.superStriker && (
                      <div className="p-5 rounded-2xl bg-slate-900 border border-amber-500/30 flex items-center justify-between gap-4 shadow-lg">
                        <div className="flex items-center gap-3">
                          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <Flame className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 block">
                              Super Striker Award
                            </span>
                            <h5 className="font-bold text-white text-sm">
                              {report.superStriker.playerName} ({report.superStriker.teamShortName})
                            </h5>
                            <p className="text-xs text-slate-400">{report.superStriker.secondaryStat}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-black text-amber-400 block font-mono">
                            {report.superStriker.primaryStat}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Maximum Sixes */}
                    {report.maximumSixes && (
                      <div className="p-5 rounded-2xl bg-slate-900 border border-indigo-500/30 flex items-center justify-between gap-4 shadow-lg">
                        <div className="flex items-center gap-3">
                          <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-400 block">
                              Maximum Sixes Award
                            </span>
                            <h5 className="font-bold text-white text-sm">
                              {report.maximumSixes.playerName} ({report.maximumSixes.teamShortName})
                            </h5>
                            <p className="text-xs text-slate-400">{report.maximumSixes.secondaryStat}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-black text-indigo-400 block font-mono">
                            {report.maximumSixes.primaryStat}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* TAB 2: FULL CRICBUZZ SCORECARD */}
              {/* ============================================================ */}
              {activeTab === 'scorecard' && (() => {
                // Dynamically build available innings list merging report and scorecard
                const allInningsList = (report?.inningsSummaries && report.inningsSummaries.length > 0)
                  ? report.inningsSummaries
                  : (scorecard?.innings?.map(inn => ({
                      inningsNumber: inn.inningsNumber,
                      battingTeamId: inn.battingTeamId,
                      battingTeamName: inn.battingTeamName,
                      battingTeamShortName: inn.battingTeamName.substring(0, 4).toUpperCase(),
                      bowlingTeamId: inn.bowlingTeamId,
                      bowlingTeamName: inn.bowlingTeamName,
                      bowlingTeamShortName: inn.bowlingTeamName.substring(0, 4).toUpperCase(),
                      totalRuns: inn.totalRuns,
                      wickets: inn.wickets,
                      overs: inn.overs,
                      formattedOvers: `${inn.overs}`,
                      runRate: inn.runRate,
                      extras: inn.extras,
                      byes: inn.byes,
                      legByes: inn.legByes,
                      wides: inn.wides,
                      noBalls: inn.noBalls,
                      penaltyRuns: 0,
                      fours: inn.battingPerformances?.reduce((a, b) => a + (b.fours || 0), 0) || 0,
                      sixes: inn.battingPerformances?.reduce((a, b) => a + (b.sixes || 0), 0) || 0,
                      topBatsmanName: '-',
                      topBatsmanScore: '-',
                      topBowlerName: '-',
                      topBowlerFigures: '-',
                      battingPerformances: inn.battingPerformances,
                      bowlingPerformances: inn.bowlingPerformances
                    })) || []);

                const currentSummaryInn = allInningsList.find(i => i.inningsNumber === activeScorecardInnings) || allInningsList[0];
                const currentScorecardInn = scorecard?.innings?.find(i => i.inningsNumber === activeScorecardInnings);

                // Merged batting list
                const currentBatters = (currentScorecardInn?.battingPerformances && currentScorecardInn.battingPerformances.length > 0)
                  ? currentScorecardInn.battingPerformances
                  : (currentSummaryInn?.battingPerformances || []);

                // Merged bowling list
                const currentBowlers = (currentScorecardInn?.bowlingPerformances && currentScorecardInn.bowlingPerformances.length > 0)
                  ? currentScorecardInn.bowlingPerformances
                  : (currentSummaryInn?.bowlingPerformances || []);

                const totalInnRuns = currentSummaryInn?.totalRuns ?? currentScorecardInn?.totalRuns ?? 0;
                const totalInnWkts = currentSummaryInn?.wickets ?? currentScorecardInn?.wickets ?? 0;
                const innOversStr = currentSummaryInn?.formattedOvers || (currentSummaryInn ? `${currentSummaryInn.overs}` : (currentScorecardInn ? `${currentScorecardInn.overs}` : '0.0'));
                const innRunRate = currentSummaryInn?.runRate ?? currentScorecardInn?.runRate ?? (Number(innOversStr) > 0 ? (totalInnRuns / Number(innOversStr)).toFixed(2) : '0.00');

                const innFours = currentSummaryInn?.fours ?? currentBatters.reduce((acc, b) => acc + (b.fours || 0), 0);
                const innSixes = currentSummaryInn?.sixes ?? currentBatters.reduce((acc, b) => acc + (b.sixes || 0), 0);

                const innExtras = currentSummaryInn?.extras ?? currentScorecardInn?.extras ?? 0;
                const innByes = currentSummaryInn?.byes ?? currentScorecardInn?.byes ?? 0;
                const innLegByes = currentSummaryInn?.legByes ?? currentScorecardInn?.legByes ?? 0;
                const innWides = currentSummaryInn?.wides ?? currentScorecardInn?.wides ?? 0;
                const innNoBalls = currentSummaryInn?.noBalls ?? currentScorecardInn?.noBalls ?? 0;

                const battingTeam = currentSummaryInn?.battingTeamName || currentScorecardInn?.battingTeamName || 'Team';
                const bowlingTeam = currentSummaryInn?.bowlingTeamName || currentScorecardInn?.bowlingTeamName || 'Opponent';

                return (
                  <div className="space-y-6 animate-fadeIn">
                    {/* Innings Selector Tabs */}
                    <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-800 pb-3">
                      {allInningsList.map((inn) => {
                        const isActive = activeScorecardInnings === inn.inningsNumber;
                        return (
                          <button
                            key={inn.inningsNumber}
                            type="button"
                            onClick={() => setActiveScorecardInnings(inn.inningsNumber)}
                            className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2.5 cursor-pointer shadow-md ${
                              isActive
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-emerald-500/20 scale-[1.02]'
                                : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
                            }`}
                          >
                            <span className="opacity-80">Innings {inn.inningsNumber}:</span>
                            <span className="font-extrabold">{inn.battingTeamShortName} {inn.totalRuns}/{inn.wickets}</span>
                            <span className="text-[11px] opacity-75">({inn.formattedOvers || inn.overs} ov)</span>
                          </button>
                        );
                      })}
                    </div>

                    {currentSummaryInn && (
                      <div className="space-y-6">
                        {/* Cricbuzz Innings Header Strip */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-[#0d1629] to-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center font-black text-emerald-400 text-sm">
                              {currentSummaryInn.battingTeamShortName || battingTeam.substring(0, 3).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="text-base sm:text-lg font-black text-white">
                                {battingTeam} Innings
                              </h4>
                              <span className="text-xs text-slate-400 font-semibold">
                                vs {bowlingTeam} • Run Rate: <span className="text-emerald-400 font-mono font-bold">{innRunRate}</span>
                              </span>
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono tracking-tight">
                              {totalInnRuns} / {totalInnWkts}
                            </div>
                            <div className="text-xs text-slate-400 font-semibold">
                              ({innOversStr} Overs)
                            </div>
                          </div>
                        </div>

                        {/* ============================================================ */}
                        {/* BATTING SCORECARD TABLE */}
                        {/* ============================================================ */}
                        <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/70 shadow-2xl backdrop-blur-sm">
                          <div className="px-4 py-3.5 bg-slate-900 border-b border-slate-800 text-xs font-black uppercase tracking-wider text-slate-300 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Zap className="w-4 h-4 text-amber-400" />
                              <span>Batting Scorecard</span>
                            </div>
                            <div className="text-slate-400 font-mono text-[11px] font-semibold flex items-center gap-3">
                              <span>Boundaries:</span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200">{innFours} × 4s</span>
                              <span className="px-2 py-0.5 rounded-md bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 font-bold">{innSixes} × 6s</span>
                            </div>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                                <tr>
                                  <th className="p-3.5 sm:px-4">Batter</th>
                                  <th className="p-3.5 sm:px-4">Dismissal</th>
                                  <th className="p-3.5 text-right font-bold text-white">R</th>
                                  <th className="p-3.5 text-right">B</th>
                                  <th className="p-3.5 text-right">4s</th>
                                  <th className="p-3.5 text-right">6s</th>
                                  <th className="p-3.5 text-right text-emerald-400">SR</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                                {currentBatters && currentBatters.length > 0 ? (
                                  currentBatters.map((b) => {
                                    const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : (b.strikeRate ? b.strikeRate.toFixed(1) : '0.0');
                                    return (
                                      <tr key={b.id || b.playerId} className="hover:bg-slate-800/50 transition">
                                        <td className="p-3.5 sm:px-4">
                                          <div className="flex items-center gap-2.5">
                                            <span className="font-bold text-white text-sm">{b.playerName}</span>
                                            {b.isNotOut && (
                                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-black border border-emerald-500/30">
                                                *
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        <td className="p-3.5 sm:px-4 text-slate-400 text-xs font-normal">
                                          {b.isNotOut ? (
                                            <span className="text-emerald-400 font-bold">not out</span>
                                          ) : (
                                            <span>
                                              {b.fielderName && <span className="text-slate-300">c {b.fielderName} </span>}
                                              {b.bowlerName && <span className="text-slate-400">b {b.bowlerName}</span>}
                                              {!b.fielderName && !b.bowlerName && <span>{b.dismissal || 'out'}</span>}
                                            </span>
                                          )}
                                        </td>
                                        <td className="p-3.5 text-right font-black text-white font-mono text-sm sm:text-base">
                                          {b.runs}
                                        </td>
                                        <td className="p-3.5 text-right font-mono text-slate-400">{b.balls}</td>
                                        <td className="p-3.5 text-right font-mono text-slate-300">{b.fours}</td>
                                        <td className="p-3.5 text-right font-mono font-bold text-indigo-400">{b.sixes}</td>
                                        <td className="p-3.5 text-right font-mono font-bold text-emerald-400">{sr}</td>
                                      </tr>
                                    );
                                  })
                                ) : (
                                  <tr>
                                    <td colSpan={7} className="p-6 text-center text-slate-500 italic">
                                      {loadingScorecard ? 'Loading detailed scorecard...' : 'No detailed batting scorecard recorded for this innings.'}
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>

                          {/* Fall of Wickets (Cricbuzz signature) */}
                          {currentScorecardInn?.partnerships && currentScorecardInn.partnerships.length > 0 && (
                            <div className="p-3.5 sm:px-4 bg-slate-950/80 border-t border-slate-800 text-xs">
                              <span className="font-extrabold text-slate-400 uppercase tracking-wider text-[10px] block mb-1">
                                Fall of Wickets (FOW):
                              </span>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-300">
                                {currentScorecardInn.partnerships.map((p, idx) => (
                                  <span key={idx} className="inline-flex items-center gap-1.5 font-medium">
                                    <span className="font-bold text-emerald-400 font-mono">{p.partnershipRuns}-{p.wicketNumber || (idx + 1)}</span>
                                    <span className="text-slate-400 text-[11px]">({p.player1Name}, {p.balls}b)</span>
                                    {idx < (currentScorecardInn.partnerships.length - 1) && <span className="text-slate-600 font-bold">•</span>}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Extras & Totals Bar */}
                          <div className="p-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between text-xs gap-3">
                            <div className="text-slate-400">
                              <strong className="text-slate-300 font-bold">Extras:</strong>{' '}
                              <span className="text-amber-400 font-black font-mono text-sm">{innExtras}</span>
                              <span className="text-[11px] text-slate-400 ml-2 font-medium">
                                (b {innByes}, lb {innLegByes}, w {innWides}, nb {innNoBalls})
                              </span>
                            </div>
                            <div className="text-slate-300 font-bold flex items-center gap-2">
                              <span>Total:</span>
                              <span className="text-emerald-400 text-base font-black font-mono">
                                {totalInnRuns}/{totalInnWkts}
                              </span>
                              <span className="text-slate-400 text-xs font-semibold">
                                ({innOversStr} ov, RR {innRunRate})
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* ============================================================ */}
                        {/* BOWLING SCORECARD TABLE */}
                        {/* ============================================================ */}
                        <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/70 shadow-2xl backdrop-blur-sm">
                          <div className="px-4 py-3.5 bg-slate-900 border-b border-slate-800 text-xs font-black uppercase tracking-wider text-slate-300 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Target className="w-4 h-4 text-blue-400" />
                              <span>Bowling Figures ({bowlingTeam})</span>
                            </div>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                                <tr>
                                  <th className="p-3.5 sm:px-4">Bowler</th>
                                  <th className="p-3.5 text-right">O</th>
                                  <th className="p-3.5 text-right">M</th>
                                  <th className="p-3.5 text-right">R</th>
                                  <th className="p-3.5 text-right font-black text-blue-400">W</th>
                                  <th className="p-3.5 text-right text-emerald-400">Econ</th>
                                  <th className="p-3.5 text-right">WD</th>
                                  <th className="p-3.5 text-right">NB</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                                {currentBowlers && currentBowlers.length > 0 ? (
                                  currentBowlers.map((bw) => {
                                    const ovStr = `${bw.overs}`;
                                    const econ = bw.overs > 0 ? (bw.runsConceded / Math.max(0.1, Number(bw.overs))).toFixed(2) : '0.00';
                                    return (
                                      <tr key={bw.id || bw.playerId} className="hover:bg-slate-800/50 transition">
                                        <td className="p-3.5 sm:px-4 font-bold text-white text-sm">{bw.playerName}</td>
                                        <td className="p-3.5 text-right font-mono text-slate-300">{cleanOversText(ovStr)}</td>
                                        <td className="p-3.5 text-right font-mono text-slate-400">{bw.maidens}</td>
                                        <td className="p-3.5 text-right font-mono text-slate-300">{bw.runsConceded}</td>
                                        <td className="p-3.5 text-right font-mono font-black text-blue-400 text-sm sm:text-base">
                                          {bw.wickets}
                                        </td>
                                        <td className="p-3.5 text-right font-mono font-bold text-emerald-400">
                                          {bw.economyRate ? bw.economyRate.toFixed(2) : econ}
                                        </td>
                                        <td className="p-3.5 text-right font-mono text-amber-400">{bw.wides}</td>
                                        <td className="p-3.5 text-right font-mono text-amber-400">{bw.noBalls}</td>
                                      </tr>
                                    );
                                  })
                                ) : (
                                  <tr>
                                    <td colSpan={8} className="p-6 text-center text-slate-500 italic">
                                      {loadingScorecard ? 'Loading bowling figures...' : 'No detailed bowling figures recorded for this innings.'}
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ============================================================ */}
              {/* TAB 3: TEAM & INNINGS COMPARISON */}
              {/* ============================================================ */}
              {activeTab === 'summary' && (
                <div className="space-y-6 animate-fadeIn">
                  {/* Head to head innings comparison */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {report.inningsSummaries.map((inn) => (
                      <div
                        key={inn.inningsNumber}
                        className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-black text-white text-xs border border-slate-700">
                              {inn.battingTeamShortName}
                            </div>
                            <div>
                              <h4 className="text-base font-black text-white">{inn.battingTeamName}</h4>
                              <span className="text-xs text-slate-400">Innings {inn.inningsNumber}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-2xl font-black text-emerald-400 font-mono block">
                              {inn.totalRuns}/{inn.wickets}
                            </span>
                            <span className="text-xs text-slate-400">
                              {inn.formattedOvers || inn.overs} ov (RR: {inn.runRate})
                            </span>
                          </div>
                        </div>

                        {/* Innings Highlights */}
                        <div className="grid grid-cols-3 gap-2 text-center text-xs">
                          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                            <span className="text-[10px] text-slate-500 block uppercase font-bold">4s / 6s</span>
                            <span className="font-extrabold text-white">
                              {inn.fours} / {inn.sixes}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                            <span className="text-[10px] text-slate-500 block uppercase font-bold">Extras</span>
                            <span className="font-extrabold text-amber-400">{inn.extras}</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                            <span className="text-[10px] text-slate-500 block uppercase font-bold">Run Rate</span>
                            <span className="font-extrabold text-emerald-400">{inn.runRate}</span>
                          </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-slate-800/60 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 font-medium">Top Batter:</span>
                            <span className="font-bold text-white">
                              {inn.topBatsmanName} ({inn.topBatsmanScore})
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 font-medium">Top Bowler:</span>
                            <span className="font-bold text-blue-400">
                              {inn.topBowlerName} ({cleanOversText(inn.topBowlerFigures)})
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Top Partnerships Card */}
                  {report.topPartnerships && report.topPartnerships.length > 0 && (
                    <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
                      <h4 className="text-sm font-black text-white flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-emerald-400" /> Notable Partnerships
                      </h4>
                      <div className="space-y-2.5">
                        {report.topPartnerships.map((p, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 font-black flex items-center justify-center text-[10px]">
                                #{p.wicketNumber || idx + 1}
                              </span>
                              <div className="font-bold text-white">
                                {p.player1Name} ({p.player1Runs}) & {p.player2Name} ({p.player2Runs})
                                <span className="text-[11px] text-slate-400 font-normal block sm:inline sm:ml-2">
                                  ({p.battingTeamName})
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-black text-emerald-400 font-mono text-sm">
                                {p.partnershipRuns} runs
                              </span>
                              <span className="text-slate-400 ml-1 text-[11px]">
                                ({p.balls}b, RR {p.runRate})
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ============================================================ */}
              {/* TAB 4: PLAYER IMPACT LEADERBOARD */}
              {/* ============================================================ */}
              {activeTab === 'leaderboard' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      Cricbuzz calculated MVP metrics (Batting, Bowling, Fielding & Bonus points):
                    </span>
                    <span className="text-emerald-400 font-bold">
                      {report.playerImpactRankings.length} Players Evaluated
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="p-3 text-center">Rank</th>
                          <th className="p-3">Player</th>
                          <th className="p-3">Team</th>
                          <th className="p-3">Batting</th>
                          <th className="p-3">Bowling</th>
                          <th className="p-3">Fielding</th>
                          <th className="p-3 text-right">Bat Pts</th>
                          <th className="p-3 text-right">Bowl Pts</th>
                          <th className="p-3 text-right">Fld Pts</th>
                          <th className="p-3 text-right font-black text-amber-400">Total MVP</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                        {report.playerImpactRankings.map((p) => (
                          <tr
                            key={p.playerId}
                            className={`hover:bg-slate-800/40 transition ${
                              p.rank === 1 ? 'bg-amber-500/10' : ''
                            }`}
                          >
                            <td className="p-3 text-center">
                              {p.rank === 1 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-black text-xs shadow-md">
                                  🥇
                                </span>
                              ) : p.rank === 2 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-300 text-slate-950 font-black text-xs">
                                  🥈
                                </span>
                              ) : p.rank === 3 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-700 text-white font-black text-xs">
                                  🥉
                                </span>
                              ) : (
                                <span className="text-slate-500 font-bold">#{p.rank}</span>
                              )}
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={
                                    p.playerImage ||
                                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80'
                                  }
                                  alt=""
                                  className="w-7 h-7 rounded-xl object-cover border border-slate-700"
                                />
                                <span className="font-bold text-white">{p.playerName}</span>
                              </div>
                            </td>
                            <td className="p-3 text-slate-400">{p.teamShortName || p.teamName}</td>
                            <td className="p-3 text-slate-300 font-normal">{p.battingSummary}</td>
                            <td className="p-3 text-slate-300 font-normal">{cleanOversText(p.bowlingSummary)}</td>
                            <td className="p-3 text-slate-300 font-normal">{p.fieldingSummary}</td>
                            <td className="p-3 text-right font-mono text-emerald-400">
                              {p.battingPoints}
                            </td>
                            <td className="p-3 text-right font-mono text-blue-400">
                              {p.bowlingPoints}
                            </td>
                            <td className="p-3 text-right font-mono text-purple-400">
                              {p.fieldingPoints}
                            </td>
                            <td className="p-3 text-right font-mono font-black text-amber-400 text-sm">
                              {p.totalPoints}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ============================================================ */}
        {/* MODAL FOOTER */}
        {/* ============================================================ */}
        <div className="p-4 sm:p-6 bg-slate-900 border-t border-slate-800 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-400 font-medium">
            Match #{report?.matchNumber || report?.matchId} • Venue: {report?.venue || 'Local Cricket Ground'}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Print / Save Report
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition active:scale-95 shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function CrownIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
    >
      <path d="M2 19h20v2H2v-2zM2 5l5 3.5L12 2l5 6.5L22 5v12H2V5z" />
    </svg>
  );
}
