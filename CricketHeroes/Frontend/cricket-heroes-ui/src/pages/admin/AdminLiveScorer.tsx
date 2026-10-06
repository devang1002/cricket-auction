import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { cricketApi } from '../../services/api';
import { Match, LiveMatchState, Player, MatchReport } from '../../types';
import {
  Radio,
  Play,
  RotateCcw,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Shield,
  Activity,
  PlusCircle,
  Volume2,
  ArrowLeftRight,
  UserCheck,
  Undo2,
  Award,
  Trophy,
  Lock,
  Sparkles,
  BarChart2,
  Calendar,
  X
} from 'lucide-react';
import { StartMatchModal } from '../../components/StartMatchModal';
import { MatchReportModal } from '../../components/MatchReportModal';

export default function AdminLiveScorer() {
  const [searchParams] = useSearchParams();
  const initialMatchId = searchParams.get('matchId') ? Number(searchParams.get('matchId')) : null;

  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(initialMatchId);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Modals & Popups
  const [showStartMatchModal, setShowStartMatchModal] = useState(false);
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [showExtrasModal, setShowExtrasModal] = useState(false);
  const [extrasModalType, setExtrasModalType] = useState<'WIDE' | 'NOBALL' | 'LEGBYE' | 'BYE'>('WIDE');
  const [showChangeBowlerModal, setShowChangeBowlerModal] = useState(false);
  const [showChangeBatsmanModal, setShowChangeBatsmanModal] = useState(false);
  const [batsmanReplacingPosition, setBatsmanReplacingPosition] = useState<'Striker' | 'NonStriker'>('Striker');
  const [selectedNewBatsmanId, setSelectedNewBatsmanId] = useState<number | null>(null);
  const [batsmanTeamFilter, setBatsmanTeamFilter] = useState<'Batting' | 'All'>('Batting');
  const [bowlerTeamFilter, setBowlerTeamFilter] = useState<'Bowling' | 'All'>('Bowling');
  const [wicketBatsmanTeamFilter, setWicketBatsmanTeamFilter] = useState<'Batting' | 'All'>('Batting');
  const [fielderTeamFilter, setFielderTeamFilter] = useState<'Bowling' | 'All'>('Bowling');
  const [showEndInningsModal, setShowEndInningsModal] = useState(false);
  const [showCompleteMatchModal, setShowCompleteMatchModal] = useState(false);

  // Match Report & Awards Modal State
  const [matchReport, setMatchReport] = useState<MatchReport | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);

  // Wicket Form
  const [wicketType, setWicketType] = useState<string>('Caught');
  const [wicketFielderId, setWicketFielderId] = useState<number | null>(null);
  const [newBatsmanId, setNewBatsmanId] = useState<number | null>(null);

  // Bowler Form
  const [selectedNewBowlerId, setSelectedNewBowlerId] = useState<number | null>(null);

  // End Innings Form
  const [inn2StrikerId, setInn2StrikerId] = useState<number | null>(null);
  const [inn2NonStrikerId, setInn2NonStrikerId] = useState<number | null>(null);
  const [inn2BowlerId, setInn2BowlerId] = useState<number | null>(null);

  // Complete Match Form
  const [winnerTeamId, setWinnerTeamId] = useState<number | null>(null);
  const [resultSummary, setResultSummary] = useState<string>('');
  const [playerOfMatchId, setPlayerOfMatchId] = useState<number | null>(null);

  const [commentary, setCommentary] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchMatches = async () => {
    try {
      setLoading(true);
      const [matchesRes, playersRes, teamsRes] = await Promise.all([
        cricketApi.getMatches({ pageSize: 100 }).catch(() => ({ data: { success: false, data: { items: [] } } })),
        cricketApi.getPlayers({ pageSize: 250, isActive: true }).catch(() => ({ data: { success: false, data: { items: [] } } })),
        cricketApi.getTeams({ pageSize: 100 }).catch(() => ({ data: { success: false, data: { items: [] } } }))
      ]);

      if (matchesRes?.data?.success && matchesRes.data.data) {
        const items = matchesRes.data.data.items || [];
        setMatches(items);
        
        const qMatchId = searchParams.get('matchId') ? Number(searchParams.get('matchId')) : null;
        if (qMatchId && items.some(m => m.id === qMatchId)) {
          setSelectedMatchId(qMatchId);
        } else if (items.length > 0 && (!selectedMatchId || !items.some(m => m.id === selectedMatchId))) {
          const live = items.find((m) => m.status === 'Live');
          setSelectedMatchId(live ? live.id : items[0].id);
        }
      }

      if (playersRes?.data?.success && playersRes.data.data) {
        setAllPlayers((playersRes.data.data.items || []).filter((p: any) => p.isActive !== false));
      }

      if (teamsRes?.data?.success && teamsRes.data.data) {
        setTeams(teamsRes.data.data.items || []);
      }
    } catch (err) {
      console.error('Error fetching data in AdminLiveScorer:', err);
    } finally {
      setLoading(false);
    }
  };

  const getBatsmanStatus = (playerId: number) => {
    if (!liveState) return { status: 'AVAILABLE', label: 'Yet to Bat', isOut: false, disabled: false };
    
    // Check if player is already dismissed in this innings (Wicket)
    const dismissed = liveState.inningsBatsmen?.find(b => b.playerId === playerId && !b.isNotOut);
    if (dismissed) {
      return {
        status: 'OUT',
        label: `OUT - ${dismissed.dismissal || 'Wicket'} (${dismissed.runs}r, ${dismissed.balls}b)`,
        isOut: true,
        disabled: true
      };
    }

    // Check if currently on pitch as Striker
    if (liveState.striker?.playerId === playerId) {
      return {
        status: 'STRIKER',
        label: 'ON PITCH (Striker)',
        isOut: false,
        disabled: batsmanReplacingPosition !== 'Striker'
      };
    }

    // Check if currently on pitch as Non-Striker
    if (liveState.nonStriker?.playerId === playerId) {
      return {
        status: 'NON_STRIKER',
        label: 'ON PITCH (Non-Striker)',
        isOut: false,
        disabled: batsmanReplacingPosition !== 'NonStriker'
      };
    }

    return {
      status: 'AVAILABLE',
      label: 'Yet to Bat',
      isOut: false,
      disabled: false
    };
  };

  const filterPlayersByTeam = (teamId?: number | null, teamName?: string) => {
    if (!teamId && !teamName) return [];
    const teamObj = teams.find(t => t.id === teamId);
    const targetName = (teamName || teamObj?.teamName || '').trim().toLowerCase();

    const matched = allPlayers.filter(p => {
      if (teamId && p.currentTeamId === teamId) return true;
      if (teamId && p.teamIds && p.teamIds.includes(teamId)) return true;
      if (targetName && p.currentTeamName && p.currentTeamName.trim().toLowerCase() === targetName) return true;
      if (targetName && p.teamNames && p.teamNames.some(tn => tn.trim().toLowerCase() === targetName)) return true;
      return false;
    });

    return matched;
  };

  const fetchLiveState = async (matchId: number) => {
    try {
      const res = await cricketApi.getLiveState(matchId);
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching live state:', err);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  useEffect(() => {
    const qMatchId = searchParams.get('matchId') ? Number(searchParams.get('matchId')) : null;
    if (qMatchId && qMatchId !== selectedMatchId) {
      setSelectedMatchId(qMatchId);
    }
  }, [searchParams]);

  useEffect(() => {
    if (selectedMatchId) {
      fetchLiveState(selectedMatchId);
      const interval = setInterval(() => {
        fetchLiveState(selectedMatchId);
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [selectedMatchId]);

  const handleScoreBall = async (
    runsScored: number,
    extraType?: string,
    isWicket = false,
    customExtras?: number
  ) => {
    if (!selectedMatchId || !liveState) return;

    if (!liveState.striker) {
      setBatsmanReplacingPosition('Striker');
      setShowChangeBatsmanModal(true);
      setSuccessMessage('Please select a Striker to begin scoring.');
      return;
    }

    if (!liveState.currentBowler) {
      setShowChangeBowlerModal(true);
      setSuccessMessage('Please select a Bowler to begin scoring.');
      return;
    }

    if (isWicket) {
      setShowWicketModal(true);
      return;
    }

    setSubmitting(true);
    setSuccessMessage(null);

    let extrasVal = 0;
    if (customExtras !== undefined) {
      extrasVal = customExtras;
    } else if (extraType) {
      extrasVal = 1;
    }

    try {
      const payload = {
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber,
        runsScored: runsScored,
        extras: extrasVal,
        extraType: extraType || null,
        isWicket: false,
        batsmanId: liveState.striker.playerId,
        bowlerId: liveState.currentBowler.playerId,
        commentary: commentary.trim() || undefined
      };

      const res = await cricketApi.updateLiveBall(payload);
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        const totalThisBall = runsScored + extrasVal;
        setSuccessMessage(`Delivery registered: ${totalThisBall} run(s) ${extraType ? `(${extraType})` : ''}`);
        setCommentary('');
        setShowExtrasModal(false);
      }
    } catch (err: any) {
      console.error('Error recording ball:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmWicket = async () => {
    if (!selectedMatchId || !liveState) return;

    setSubmitting(true);
    try {
      const payload = {
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber,
        runsScored: 0,
        extras: 0,
        isWicket: true,
        dismissalType: wicketType,
        batsmanId: liveState.striker?.playerId || 1,
        bowlerId: liveState.currentBowler?.playerId || 2,
        dismissedBatsmanId: liveState.striker?.playerId,
        fielderId: wicketFielderId,
        newBatsmanId: newBatsmanId,
        commentary: commentary.trim() || `WICKET! ${liveState.striker?.playerName} dismissed (${wicketType}).`
      };

      const res = await cricketApi.updateLiveBall(payload);
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setShowWicketModal(false);
        setNewBatsmanId(null);
        setWicketFielderId(null);
        setCommentary('');
        setSuccessMessage(`Wicket registered! ${wicketType}.`);
      }
    } catch (err) {
      console.error('Error recording wicket:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwapStrike = async () => {
    if (!selectedMatchId || !liveState) return;
    
    if (!liveState.striker || !liveState.nonStriker) {
      setBatsmanReplacingPosition(!liveState.striker ? 'Striker' : 'NonStriker');
      setShowChangeBatsmanModal(true);
      setSuccessMessage('Please assign both Striker and Non-Striker on pitch first.');
      return;
    }

    try {
      const res = await cricketApi.swapStrike(selectedMatchId);
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setSuccessMessage(`Strike rotated: ${res.data.data.striker?.playerName} is now on strike.`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUndo = async () => {
    if (!selectedMatchId) return;
    try {
      const res = await cricketApi.undoLastBall(selectedMatchId);
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setSuccessMessage('Last ball rolled back successfully.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleChangeBowler = async () => {
    if (!selectedMatchId || !liveState || !selectedNewBowlerId) return;
    try {
      const res = await cricketApi.changeBowler({
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber,
        bowlerId: selectedNewBowlerId
      });
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setShowChangeBowlerModal(false);
        setSuccessMessage('Bowler updated.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleChangeBatsman = async () => {
    if (!selectedMatchId || !liveState || !selectedNewBatsmanId) return;
    try {
      const res = await cricketApi.changeBatsman({
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber,
        incomingPlayerId: selectedNewBatsmanId,
        replacingPosition: batsmanReplacingPosition
      });
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setShowChangeBatsmanModal(false);
        setSelectedNewBatsmanId(null);
        setSuccessMessage(`${batsmanReplacingPosition} set successfully.`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEndInnings = async () => {
    if (!selectedMatchId || !liveState) return;
    try {
      const res = await cricketApi.endInnings({
        matchId: selectedMatchId,
        inningsNumber: liveState.currentInningsNumber,
        nextStrikerId: inn2StrikerId,
        nextNonStrikerId: inn2NonStrikerId,
        nextOpeningBowlerId: inn2BowlerId
      });
      if (res.data.success && res.data.data) {
        setLiveState(res.data.data);
        setShowEndInningsModal(false);
        setSuccessMessage('Innings switched. 2nd Innings Target set!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMatchReport = async (matchId: number) => {
    try {
      setLoadingReport(true);
      const res = await cricketApi.getMatchReport(matchId);
      if (res.data.success && res.data.data) {
        setMatchReport(res.data.data);
      }
    } catch (err) {
      console.error('Error loading match report:', err);
    } finally {
      setLoadingReport(false);
    }
  };

  const handleCompleteMatch = async () => {
    if (!selectedMatchId) return;
    try {
      const res = await cricketApi.completeMatch({
        matchId: selectedMatchId,
        winnerTeamId: winnerTeamId,
        resultSummary: resultSummary.trim() || 'Match completed',
        playerOfMatchId: playerOfMatchId
      });
      if (res.data.success) {
        setShowCompleteMatchModal(false);
        setSuccessMessage('Match finalized and awards calculated!');
        await fetchMatches();
        await fetchMatchReport(selectedMatchId);
        setShowReportModal(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const selectedMatch = matches.find((m) => m.id === selectedMatchId);
  const isMatchCompleted = selectedMatch?.status === 'Completed';

  return (
    <div className="w-full space-y-6 animate-fadeIn pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Radio className="w-6 h-6 text-emerald-400 animate-pulse" /> CricHeroes Live Scorer
          </h1>
          <p className="text-xs text-slate-400">
            Real-time ball-by-ball console for grassroots, box cricket, and tournament matches.
          </p>
        </div>

        {/* Top Actions: Match Selector + Report + Start Match Button */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 font-mono">Active Match:</span>
            <select
              value={selectedMatchId || ''}
              onChange={(e) => setSelectedMatchId(Number(e.target.value))}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold focus:border-emerald-500 outline-none max-w-xs sm:max-w-md truncate cursor-pointer shadow-md"
            >
              {matches.length === 0 ? (
                <option value="" disabled>No Matches Scheduled (Click 'Start New Match')</option>
              ) : (
                matches.map((m) => (
                  <option key={m.id} value={m.id}>
                    🏏 {m.team1ShortName || m.team1Name || 'Team 1'} vs {m.team2ShortName || m.team2Name || 'Team 2'} • {m.tournamentName || m.matchType || ''} [{m.status}]
                  </option>
                ))
              )}
            </select>
          </div>

          {selectedMatchId && (
            <button
              onClick={() => {
                fetchMatchReport(selectedMatchId);
                setShowReportModal(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-md cursor-pointer"
            >
              <Trophy className="w-4 h-4" /> Match Awards Report
            </button>
          )}

          <button
            onClick={() => setShowStartMatchModal(true)}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 active:scale-95 transition cursor-pointer"
          >
            <Zap className="w-4 h-4" /> Start New Match
          </button>
        </div>
      </div>

      {/* Locked Match Banner if match is completed */}
      {isMatchCompleted && (
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-500/20 via-slate-900 to-emerald-500/20 border-2 border-amber-500/40 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-center gap-3.5 text-center sm:text-left">
            <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 shadow-inner">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                  Match Completed
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-400" /> Scorecard Locked
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-white mt-1">
                {selectedMatch?.resultSummary || 'Final match result confirmed.'}
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                Scores and statistics cannot be modified. Full awards and performance ratings have been computed.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              if (selectedMatchId) {
                fetchMatchReport(selectedMatchId);
                setShowReportModal(true);
              }
            }}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-emerald-400 hover:from-amber-400 hover:to-emerald-300 text-slate-950 font-black text-xs flex items-center gap-2 shadow-xl shadow-amber-500/20 transition active:scale-95 shrink-0"
          >
            <Trophy className="w-4 h-4" /> View Match Awards & Full Report
          </button>
        </div>
      )}

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center justify-between shadow-lg animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Scoring Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: LIVE SCORECARD DISPLAY */}
        <div className="lg:col-span-5 space-y-6">
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 p-6 shadow-2xl space-y-5">
            {/* Status Header */}
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <Radio className="w-3 h-3 animate-pulse" /> {selectedMatch?.status || 'Live'}
              </span>
              <span className="text-xs font-bold text-slate-400">
                Innings {liveState?.currentInningsNumber || 1}
              </span>
            </div>

            {/* Big Score Display */}
            <div className="text-center space-y-1">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                {liveState?.battingTeamName || selectedMatch?.team1Name} Batting
              </div>
              <div className="text-5xl font-black text-white tracking-tight font-mono">
                {liveState?.totalRuns ?? 0}
                <span className="text-emerald-400">/{liveState?.wickets ?? 0}</span>
              </div>
              <div className="text-xs font-semibold text-slate-400">
                ({liveState?.overs.toFixed(1) ?? '0.0'} Overs) • CRR: {liveState?.currentRunRate.toFixed(2) ?? '0.00'}
                {liveState?.requiredRunRate ? ` • RRR: ${liveState.requiredRunRate.toFixed(2)}` : ''}
              </div>
            </div>

            {/* Status & Target Summary */}
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-center text-xs font-bold text-emerald-400 shadow-inner">
              {liveState?.statusSummary || 'First innings in progress'}
            </div>

            {/* Batsmen Pair on Pitch */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Batsmen on Pitch</span>
                <button
                  onClick={handleSwapStrike}
                  className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 transition active:scale-95 shadow-sm"
                  title="Swap Striker & Non-Striker"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" /> Swap Strike
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {/* Striker Card */}
                {liveState?.striker ? (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-emerald-500/40 space-y-1.5 relative shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white flex items-center gap-1.5 truncate">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400 animate-pulse" />
                        <span className="truncate">{liveState.striker.playerName} *</span>
                      </span>
                      <button
                        onClick={() => {
                          setBatsmanReplacingPosition('Striker');
                          setShowChangeBatsmanModal(true);
                        }}
                        className="text-[9px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-slate-800"
                      >
                        Change
                      </button>
                    </div>
                    <div className="text-slate-400 font-mono text-[11px] flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <span className="text-emerald-400 font-bold text-sm">{liveState.striker.runs ?? 0}</span>
                        <span className="text-xs">({liveState.striker.balls ?? 0}b)</span>
                      </div>
                      <span className="text-[10px] text-slate-500">4s:{liveState.striker.fours ?? 0} 6s:{liveState.striker.sixes ?? 0}</span>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setBatsmanReplacingPosition('Striker');
                      setShowChangeBatsmanModal(true);
                    }}
                    className="p-3 rounded-xl bg-slate-950/80 border border-dashed border-emerald-500/40 hover:bg-slate-900 text-emerald-400 text-center font-bold flex flex-col items-center justify-center gap-1 transition"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>+ Select Striker</span>
                  </button>
                )}

                {/* Non-Striker Card */}
                {liveState?.nonStriker ? (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5 relative shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-300 truncate">
                        {liveState.nonStriker.playerName}
                      </span>
                      <button
                        onClick={() => {
                          setBatsmanReplacingPosition('NonStriker');
                          setShowChangeBatsmanModal(true);
                        }}
                        className="text-[9px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-slate-800"
                      >
                        Change
                      </button>
                    </div>
                    <div className="text-slate-400 font-mono text-[11px] flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <span className="text-slate-300 font-bold text-sm">{liveState.nonStriker.runs ?? 0}</span>
                        <span className="text-xs">({liveState.nonStriker.balls ?? 0}b)</span>
                      </div>
                      <span className="text-[10px] text-slate-500">4s:{liveState.nonStriker.fours ?? 0} 6s:{liveState.nonStriker.sixes ?? 0}</span>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setBatsmanReplacingPosition('NonStriker');
                      setShowChangeBatsmanModal(true);
                    }}
                    className="p-3 rounded-xl bg-slate-950/80 border border-dashed border-slate-700 hover:bg-slate-900 text-slate-300 text-center font-bold flex flex-col items-center justify-center gap-1 transition"
                  >
                    <PlusCircle className="w-4 h-4 text-emerald-400" />
                    <span>+ Select Non-Striker</span>
                  </button>
                )}
              </div>

              {/* Bowler Figures Card */}
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs shadow-md">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-teal-400" />
                  <div>
                    <span className="font-bold text-white block">
                      {liveState?.currentBowler?.playerName || 'Current Bowler'}
                    </span>
                    <span className="text-[10px] text-slate-500">Bowling figures</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-emerald-400 font-bold text-sm">
                    {liveState?.currentBowler?.wickets ?? 0}-{liveState?.currentBowler?.runsConceded ?? 0}
                    <span className="text-xs text-slate-400 font-normal"> ({liveState?.currentBowler?.overs.toFixed(1) ?? '0.0'})</span>
                  </span>
                  <button
                    disabled={isMatchCompleted}
                    onClick={() => setShowChangeBowlerModal(true)}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold disabled:opacity-40"
                  >
                    Change
                  </button>
                </div>
              </div>
            </div>

            {/* Recent Deliveries */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">This Over</span>
                <button
                  disabled={isMatchCompleted}
                  onClick={handleUndo}
                  className="text-[11px] font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 transition disabled:opacity-40"
                  title="Undo Last Ball"
                >
                  <Undo2 className="w-3.5 h-3.5" /> Undo Last Ball
                </button>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {liveState?.recentOverBalls && liveState.recentOverBalls.length > 0 ? (
                  liveState.recentOverBalls.map((b, idx) => (
                    <span
                      key={idx}
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 shadow-md ${
                        b.isWicket
                          ? 'bg-rose-500 text-white'
                          : b.runsScored === 4
                          ? 'bg-indigo-600 text-white'
                          : b.runsScored === 6
                          ? 'bg-emerald-500 text-slate-950 font-extrabold'
                          : b.extras > 0
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                          : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {b.ballDisplay || (b.isWicket ? 'W' : b.runsScored)}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 italic">No balls bowled in this over yet</span>
                )}
              </div>
            </div>

            {/* Quick Match Control Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-800">
              <button
                disabled={isMatchCompleted}
                onClick={() => setShowEndInningsModal(true)}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> End / Switch Innings
              </button>
              <button
                disabled={isMatchCompleted}
                onClick={() => setShowCompleteMatchModal(true)}
                className="py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30 text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <Trophy className="w-3.5 h-3.5" /> Finalize Match
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: CRICHEROES INSTANT KEYPAD */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900/95 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-2xl relative overflow-hidden">
            {/* Lock Overlay Banner if Match is Completed */}
            {isMatchCompleted && (
              <div className="p-4 rounded-2xl bg-slate-950/90 border border-amber-500/40 flex items-center justify-between gap-3 shadow-xl mb-4">
                <div className="flex items-center gap-2.5">
                  <Lock className="w-5 h-5 text-amber-400" />
                  <div>
                    <span className="text-xs font-black text-amber-300 block">
                      Scorecard is Finalized & Locked
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Keypad is disabled. You can view all match awards and player impact ratings.
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (selectedMatchId) {
                      fetchMatchReport(selectedMatchId);
                      setShowReportModal(true);
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs hover:bg-amber-400 transition"
                >
                  View Report
                </button>
              </div>
            )}

            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Zap className="w-5 h-5 text-emerald-400 fill-emerald-400" /> CricHeroes Keypad
              </h3>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                isMatchCompleted 
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}>
                {isMatchCompleted ? '🔒 Locked (Match Completed)' : '1-Touch Instant Scoring'}
              </span>
            </div>

            {/* Standard Runs Scoring Buttons */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-300">Run Scoring Buttons:</div>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
                {[0, 1, 2, 3, 4, 5, 6].map((num) => (
                  <button
                    key={num}
                    disabled={isMatchCompleted || submitting}
                    onClick={() => handleScoreBall(num)}
                    className={`h-16 rounded-2xl font-black text-lg transition-all flex flex-col items-center justify-center shadow-lg active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed ${
                      num === 4
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30'
                        : num === 6
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-500/30 font-extrabold'
                        : 'bg-slate-950 hover:bg-slate-800 text-white border border-slate-800'
                    }`}
                  >
                    <span>{num}</span>
                    <span className="text-[10px] font-normal opacity-70">
                      {num === 0 ? 'Dot' : num === 4 ? 'Boundary' : num === 6 ? 'Sixer' : 'Runs'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Extras & Wicket Triggers */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">Extras & Event Triggers:</span>
                <span className="text-[11px] text-amber-400 font-semibold">Tap to select runs (e.g. 1 Wide + 4 Runs)</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <button
                  type="button"
                  disabled={isMatchCompleted || submitting}
                  onClick={() => {
                    setExtrasModalType('WIDE');
                    setShowExtrasModal(true);
                  }}
                  className="p-3.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition disabled:opacity-30 disabled:cursor-not-allowed shadow"
                >
                  <span className="text-base font-black">WD</span>
                  <span>Wide Ball ▾</span>
                </button>

                <button
                  type="button"
                  disabled={isMatchCompleted || submitting}
                  onClick={() => {
                    setExtrasModalType('NOBALL');
                    setShowExtrasModal(true);
                  }}
                  className="p-3.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition disabled:opacity-30 disabled:cursor-not-allowed shadow"
                >
                  <span className="text-base font-black">NB</span>
                  <span>No Ball ▾</span>
                </button>

                <button
                  type="button"
                  disabled={isMatchCompleted || submitting}
                  onClick={() => {
                    setExtrasModalType('LEGBYE');
                    setShowExtrasModal(true);
                  }}
                  className="p-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <span className="text-base font-black">LB</span>
                  <span>Leg Bye ▾</span>
                </button>

                <button
                  type="button"
                  disabled={isMatchCompleted || submitting}
                  onClick={() => {
                    setExtrasModalType('BYE');
                    setShowExtrasModal(true);
                  }}
                  className="p-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <span className="text-base font-black">BYE</span>
                  <span>Bye ▾</span>
                </button>

                <button
                  type="button"
                  disabled={isMatchCompleted || submitting}
                  onClick={() => setShowWicketModal(true)}
                  className="p-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex flex-col items-center justify-center gap-1 shadow-lg shadow-rose-600/30 active:scale-95 transition disabled:opacity-30 disabled:cursor-not-allowed sm:col-span-1 col-span-2"
                >
                  <span className="text-base font-black">WICKET</span>
                  <span>Dismissal (Out)</span>
                </button>
              </div>

              {/* Quick 1-Touch Boundary Extras Combos */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-bold text-slate-400">Quick Combos:</span>
                <button
                  type="button"
                  disabled={isMatchCompleted || submitting}
                  onClick={() => handleScoreBall(0, 'WIDE', false, 5)}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-black text-xs flex items-center gap-1.5 transition active:scale-95"
                >
                  <span>⚡ 1 WD + 4 (5 Wides)</span>
                </button>
                <button
                  type="button"
                  disabled={isMatchCompleted || submitting}
                  onClick={() => handleScoreBall(4, 'NOBALL', false, 1)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-300 font-black text-xs flex items-center gap-1.5 transition active:scale-95"
                >
                  <span>⚡ NB + 4 (5 Runs)</span>
                </button>
                <button
                  type="button"
                  disabled={isMatchCompleted || submitting}
                  onClick={() => handleScoreBall(0, 'LEGBYE', false, 4)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition active:scale-95"
                >
                  <span>4 Leg Byes</span>
                </button>
                <button
                  type="button"
                  disabled={isMatchCompleted || submitting}
                  onClick={() => handleScoreBall(0, 'BYE', false, 4)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition active:scale-95"
                >
                  <span>4 Byes</span>
                </button>
              </div>
            </div>

            {/* Custom Ball Commentary Field */}
            <div className="space-y-2 pt-3 border-t border-slate-800">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-emerald-400" /> Optional Custom Commentary:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. In the air and taken brilliantly at deep mid-wicket!"
                  value={commentary}
                  onChange={(e) => setCommentary(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 focus:border-emerald-500 outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL 1: START MATCH MODAL */}
      <StartMatchModal
        isOpen={showStartMatchModal}
        onClose={() => setShowStartMatchModal(false)}
        onMatchStarted={(newMatchId) => {
          setSelectedMatchId(newMatchId);
          fetchMatches();
          fetchLiveState(newMatchId);
        }}
      />

      {/* MODAL 2: CHANGE / ASSIGN BATSMAN MODAL */}
      {showChangeBatsmanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-emerald-500/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                  <span>🏏 Select / Change {batsmanReplacingPosition}</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Batting Team: <strong className="text-white">{liveState?.battingTeamName || 'Batting Team'}</strong>
                </p>
              </div>
              <button onClick={() => setShowChangeBatsmanModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Position Selector */}
            <div className="flex gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setBatsmanReplacingPosition('Striker')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                  batsmanReplacingPosition === 'Striker' ? 'bg-emerald-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Striker
              </button>
              <button
                type="button"
                onClick={() => setBatsmanReplacingPosition('NonStriker')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                  batsmanReplacingPosition === 'NonStriker' ? 'bg-emerald-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Non-Striker
              </button>
            </div>

            {/* Team Filter Tabs */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBatsmanTeamFilter('Batting')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  batsmanTeamFilter === 'Batting'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                {liveState?.battingTeamName || 'Batting Team'} Squad
              </button>
              <button
                type="button"
                onClick={() => setBatsmanTeamFilter('All')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  batsmanTeamFilter === 'All'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                👥 All Players
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Choose Batsman
              </label>
              <select
                value={selectedNewBatsmanId || ''}
                onChange={(e) => setSelectedNewBatsmanId(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm outline-none font-bold"
              >
                <option value="">-- Select Batsman --</option>
                {(batsmanTeamFilter === 'Batting' 
                  ? filterPlayersByTeam(liveState?.battingTeamId, liveState?.battingTeamName) 
                  : allPlayers
                ).map((p) => {
                  const status = getBatsmanStatus(p.id);
                  return (
                    <option key={p.id} value={p.id} disabled={status.disabled}>
                      {p.displayName} ({p.playingRole}) — [{status.label}]
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Visual Quick-Select Squad Cards */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Quick Squad Pick ({batsmanTeamFilter === 'Batting' ? liveState?.battingTeamName : 'All Players'}):
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {(() => {
                  const playersToShow = batsmanTeamFilter === 'Batting'
                    ? filterPlayersByTeam(liveState?.battingTeamId, liveState?.battingTeamName)
                    : allPlayers;

                  if (playersToShow.length === 0) {
                    return (
                      <div className="p-4 text-center rounded-xl bg-slate-800/50 border border-slate-700/50 text-xs text-slate-400">
                        No players found for {liveState?.battingTeamName || 'this squad'}.{' '}
                        <button
                          type="button"
                          onClick={() => setBatsmanTeamFilter('All')}
                          className="text-emerald-400 font-bold underline hover:text-emerald-300 ml-1"
                        >
                          Switch to All Players
                        </button>
                      </div>
                    );
                  }

                  return playersToShow.map((p) => {
                    const status = getBatsmanStatus(p.id);
                    const isSelected = selectedNewBatsmanId === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          if (!status.disabled) setSelectedNewBatsmanId(p.id);
                        }}
                        className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition cursor-pointer ${
                          status.isOut
                            ? 'bg-rose-950/20 border-rose-900/40 opacity-60 cursor-not-allowed'
                            : status.status === 'STRIKER' || status.status === 'NON_STRIKER'
                            ? 'bg-amber-950/20 border-amber-900/40 opacity-70 cursor-not-allowed'
                            : isSelected
                            ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-md'
                            : 'bg-slate-800/80 border-slate-700 hover:border-slate-500 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center font-bold text-[10px] text-white">
                            {p.displayName.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-white block">{p.displayName}</span>
                            <span className="text-[10px] text-slate-400">{p.playingRole} • {p.battingStyle || 'Right Hand'}</span>
                          </div>
                        </div>

                        <div>
                          {status.isOut ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                              🔴 OUT / WICKET
                            </span>
                          ) : status.status === 'STRIKER' || status.status === 'NON_STRIKER' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                              🟢 ON PITCH ({status.status === 'STRIKER' ? 'Striker' : 'Non-Striker'})
                            </span>
                          ) : (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isSelected ? 'bg-emerald-500 text-black' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            }`}>
                              {isSelected ? '✓ Selected' : '🏏 Yet to Bat'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            <button
              onClick={handleChangeBatsman}
              disabled={!selectedNewBatsmanId}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs shadow-lg shadow-emerald-500/25 transition disabled:opacity-50"
            >
              Confirm {batsmanReplacingPosition}
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: DISMISSAL / WICKET MODAL */}
      {showWicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-rose-500/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-rose-400 uppercase tracking-wider flex items-center gap-2">
                  <span>🏏 Dismissal Details</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Dismissed Batsman: <strong className="text-white">{liveState?.striker?.playerName || 'Striker'}</strong>
                </p>
              </div>
              <button onClick={() => setShowWicketModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Dismissal Type</label>
                <select
                  value={wicketType}
                  onChange={(e) => setWicketType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs outline-none"
                >
                  <option value="Bowled">Bowled</option>
                  <option value="Caught">Caught</option>
                  <option value="LBW">LBW</option>
                  <option value="Run Out">Run Out</option>
                  <option value="Stumped">Stumped</option>
                  <option value="Hit Wicket">Hit Wicket</option>
                  <option value="Retired">Retired Hurt</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Fielder ({liveState?.bowlingTeamName || 'Fielding Team'})
                </label>
                <select
                  value={wicketFielderId || ''}
                  onChange={(e) => setWicketFielderId(e.target.value ? Number(e.target.value) : null)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs outline-none"
                >
                  <option value="">None / Keeper / Direct Hit</option>
                  {filterPlayersByTeam(liveState?.bowlingTeamId, liveState?.bowlingTeamName).map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Next Incoming Batsman Selector */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  Next Incoming Batsman ({liveState?.battingTeamName || 'Batting Team'})
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWicketBatsmanTeamFilter('Batting')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      wicketBatsmanTeamFilter === 'Batting' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'text-slate-400'
                    }`}
                  >
                    Batting Squad
                  </button>
                  <button
                    type="button"
                    onClick={() => setWicketBatsmanTeamFilter('All')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      wicketBatsmanTeamFilter === 'All' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'text-slate-400'
                    }`}
                  >
                    All
                  </button>
                </div>
              </div>

              <select
                value={newBatsmanId || ''}
                onChange={(e) => setNewBatsmanId(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs outline-none font-bold"
              >
                <option value="">-- Select Next Incoming Batsman --</option>
                {(wicketBatsmanTeamFilter === 'Batting'
                  ? filterPlayersByTeam(liveState?.battingTeamId, liveState?.battingTeamName)
                  : allPlayers
                ).map((p) => {
                  const status = getBatsmanStatus(p.id);
                  return (
                    <option key={p.id} value={p.id} disabled={status.disabled}>
                      {p.displayName} ({p.playingRole}) — [{status.label}]
                    </option>
                  );
                })}
              </select>
            </div>

            <button
              onClick={handleConfirmWicket}
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/25 transition"
            >
              Confirm Wicket & Bring Next Batsman
            </button>
          </div>
        </div>
      )}

      {/* MODAL 3: CHANGE BOWLER MODAL */}
      {showChangeBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-teal-500/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-teal-400 uppercase tracking-wider">
                  Select Bowler for Next Over
                </h3>
                <p className="text-[11px] text-slate-400">
                  Bowling Team: <strong className="text-white">{liveState?.bowlingTeamName || 'Bowling Team'}</strong>
                </p>
              </div>
              <button onClick={() => setShowChangeBowlerModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Team Filter Tabs */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBowlerTeamFilter('Bowling')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  bowlerTeamFilter === 'Bowling'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                {liveState?.bowlingTeamName || 'Bowling Team'} Squad
              </button>
              <button
                type="button"
                onClick={() => setBowlerTeamFilter('All')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  bowlerTeamFilter === 'All'
                    ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                👥 All Players
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Choose Bowler</label>
              <select
                value={selectedNewBowlerId || ''}
                onChange={(e) => setSelectedNewBowlerId(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm outline-none font-bold"
              >
                <option value="">Select Bowler from Squad</option>
                {(bowlerTeamFilter === 'Bowling'
                  ? filterPlayersByTeam(liveState?.bowlingTeamId, liveState?.bowlingTeamName)
                  : allPlayers
                ).map((p) => {
                  const bowlerStats = liveState?.inningsBowlers?.find(b => b.playerId === p.id);
                  const statText = bowlerStats ? `(${bowlerStats.wickets}-${bowlerStats.runsConceded} in ${bowlerStats.overs} ov)` : '';
                  return (
                    <option key={p.id} value={p.id}>
                      {p.displayName} ({p.bowlingStyle || p.playingRole}) {statText}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Visual Quick-Select Bowler Squad Cards */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Quick Bowler Pick ({bowlerTeamFilter === 'Bowling' ? liveState?.bowlingTeamName : 'All Players'}):
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {(() => {
                  const bowlersToShow = bowlerTeamFilter === 'Bowling'
                    ? filterPlayersByTeam(liveState?.bowlingTeamId, liveState?.bowlingTeamName)
                    : allPlayers;

                  if (bowlersToShow.length === 0) {
                    return (
                      <div className="p-4 text-center rounded-xl bg-slate-800/50 border border-slate-700/50 text-xs text-slate-400">
                        No bowlers found for {liveState?.bowlingTeamName || 'this squad'}.{' '}
                        <button
                          type="button"
                          onClick={() => setBowlerTeamFilter('All')}
                          className="text-teal-400 font-bold underline hover:text-teal-300 ml-1"
                        >
                          Switch to All Players
                        </button>
                      </div>
                    );
                  }

                  return bowlersToShow.map((p) => {
                    const bowlerStats = liveState?.inningsBowlers?.find(b => b.playerId === p.id);
                    const isSelected = selectedNewBowlerId === p.id;
                    const isCurrentBowler = liveState?.currentBowler?.playerId === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => setSelectedNewBowlerId(p.id)}
                        className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition cursor-pointer ${
                          isSelected
                            ? 'bg-teal-500/20 border-teal-500 text-white shadow-md'
                            : isCurrentBowler
                            ? 'bg-amber-950/20 border-amber-900/40 text-amber-200'
                            : 'bg-slate-800/80 border-slate-700 hover:border-slate-500 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center font-bold text-[10px] text-white">
                            {p.displayName.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-white block">{p.displayName}</span>
                            <span className="text-[10px] text-slate-400">{p.bowlingStyle || p.playingRole}</span>
                          </div>
                        </div>

                        <div>
                          {isCurrentBowler ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                              ⚡ Current Bowler
                            </span>
                          ) : bowlerStats ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                              {bowlerStats.wickets}w / {bowlerStats.runsConceded}r ({bowlerStats.overs} ov)
                            </span>
                          ) : (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isSelected ? 'bg-teal-500 text-black' : 'bg-slate-700 text-slate-300'
                            }`}>
                              {isSelected ? '✓ Selected' : 'Ready'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            <button
              onClick={handleChangeBowler}
              disabled={!selectedNewBowlerId}
              className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-black font-bold text-xs shadow-lg shadow-teal-500/25 transition disabled:opacity-50"
            >
              Set Active Bowler
            </button>
          </div>
        </div>
      )}

      {/* MODAL 4: END INNINGS MODAL */}
      {showEndInningsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider">
                  Switch Innings & Set Target
                </h3>
                <p className="text-[11px] text-slate-400">
                  2nd Innings Batting: <strong className="text-white">{liveState?.bowlingTeamName || 'Team 2'}</strong>
                </p>
              </div>
              <button onClick={() => setShowEndInningsModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              1st Innings Total: <strong>{liveState?.totalRuns} runs</strong>. Target for 2nd Innings:{' '}
              <strong className="text-emerald-400">{(liveState?.totalRuns ?? 0) + 1} runs</strong>.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  2nd Innings Striker ({liveState?.bowlingTeamName || 'Batting Team'})
                </label>
                <select
                  value={inn2StrikerId || ''}
                  onChange={(e) => setInn2StrikerId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs outline-none font-bold"
                >
                  <option value="">Select Striker</option>
                  {filterPlayersByTeam(liveState?.bowlingTeamId, liveState?.bowlingTeamName).map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName} ({p.playingRole})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  2nd Innings Non-Striker ({liveState?.bowlingTeamName || 'Batting Team'})
                </label>
                <select
                  value={inn2NonStrikerId || ''}
                  onChange={(e) => setInn2NonStrikerId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs outline-none font-bold"
                >
                  <option value="">Select Non-Striker</option>
                  {filterPlayersByTeam(liveState?.bowlingTeamId, liveState?.bowlingTeamName).map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName} ({p.playingRole})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  2nd Innings Opening Bowler ({liveState?.battingTeamName || 'Bowling Team'})
                </label>
                <select
                  value={inn2BowlerId || ''}
                  onChange={(e) => setInn2BowlerId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs outline-none font-bold"
                >
                  <option value="">Select Opening Bowler</option>
                  {filterPlayersByTeam(liveState?.battingTeamId, liveState?.battingTeamName).map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName} ({p.bowlingStyle || p.playingRole})</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={handleEndInnings}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs shadow-lg shadow-emerald-500/25 transition"
            >
              Start 2nd Innings
            </button>
          </div>
        </div>
      )}

      {/* MODAL 5: COMPLETE MATCH MODAL */}
      {showCompleteMatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider">
                Finalize Match & Declare Winner
              </h3>
              <button onClick={() => setShowCompleteMatchModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Winner Team</label>
              <select
                value={winnerTeamId || ''}
                onChange={(e) => setWinnerTeamId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs outline-none font-bold"
              >
                <option value="">Select Winner Team</option>
                {selectedMatch && (
                  <>
                    <option value={selectedMatch.team1Id}>{selectedMatch.team1Name}</option>
                    <option value={selectedMatch.team2Id}>{selectedMatch.team2Name}</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Result Summary</label>
              <input
                type="text"
                placeholder="e.g. Royal Strikers won by 18 runs"
                value={resultSummary}
                onChange={(e) => setResultSummary(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Player of the Match</label>
              <select
                value={playerOfMatchId || ''}
                onChange={(e) => setPlayerOfMatchId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs outline-none"
              >
                <option value="">Select Player of the Match</option>
                {allPlayers.map((p) => (
                  <option key={p.id} value={p.id}>{p.displayName}</option>
                ))}
              </select>
            </div>

            <button
              onClick={handleCompleteMatch}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-bold text-xs shadow-lg shadow-amber-500/25 transition"
            >
              Confirm Match Result & Update Points Table
            </button>
          </div>
        </div>
      )}

      {/* MODAL 6: EXTRAS & COMBOS MODAL (WIDE + RUNS, NO BALL + RUNS, BYES, LEGBYES) */}
      {showExtrasModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-3xl shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 font-black text-sm">
                  {extrasModalType === 'WIDE' ? 'WD' : extrasModalType === 'NOBALL' ? 'NB' : extrasModalType === 'LEGBYE' ? 'LB' : 'BYE'}
                </span>
                <div>
                  <h3 className="text-base font-black text-white">
                    {extrasModalType === 'WIDE' && 'Wide Ball Delivery (+1 Penalty)'}
                    {extrasModalType === 'NOBALL' && 'No Ball Delivery (+1 Penalty)'}
                    {extrasModalType === 'LEGBYE' && 'Leg Bye Delivery'}
                    {extrasModalType === 'BYE' && 'Bye Delivery'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {extrasModalType === 'WIDE' && 'Select additional runs (overthrows/boundary) scored on wide:'}
                    {extrasModalType === 'NOBALL' && 'Select runs scored off bat or extras on this No Ball:'}
                    {(extrasModalType === 'LEGBYE' || extrasModalType === 'BYE') && 'Select number of runs taken:'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExtrasModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Options for WIDE */}
            {extrasModalType === 'WIDE' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 1)}
                    className="p-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 text-left transition flex items-center justify-between group active:scale-95"
                  >
                    <div>
                      <div className="text-sm font-bold text-white group-hover:text-amber-400">1 Wide (WD)</div>
                      <div className="text-[11px] text-slate-400">Standard wide (+1 extra)</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-black font-mono">+1</span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 2)}
                    className="p-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 text-left transition flex items-center justify-between group active:scale-95"
                  >
                    <div>
                      <div className="text-sm font-bold text-white group-hover:text-amber-400">Wide + 1 Run</div>
                      <div className="text-[11px] text-slate-400">1 wide + 1 bye taken</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-black font-mono">+2</span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 3)}
                    className="p-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 text-left transition flex items-center justify-between group active:scale-95"
                  >
                    <div>
                      <div className="text-sm font-bold text-white group-hover:text-amber-400">Wide + 2 Runs</div>
                      <div className="text-[11px] text-slate-400">1 wide + 2 byes taken</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-black font-mono">+3</span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 4)}
                    className="p-3.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 text-left transition flex items-center justify-between group active:scale-95"
                  >
                    <div>
                      <div className="text-sm font-bold text-white group-hover:text-amber-400">Wide + 3 Runs</div>
                      <div className="text-[11px] text-slate-400">1 wide + 3 byes taken</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-black font-mono">+4</span>
                  </button>

                  {/* Highlighted Wide + 4 Boundary */}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'WIDE', false, 5)}
                    className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 to-emerald-500/20 hover:from-amber-500/30 hover:to-emerald-500/30 border-2 border-amber-500/60 text-left transition flex items-center justify-between group sm:col-span-2 shadow-lg shadow-amber-500/10 active:scale-95"
                  >
                    <div>
                      <div className="text-base font-black text-amber-300 group-hover:text-amber-200 flex items-center gap-2">
                        <span>⚡ 1 Wide + 4 Runs (5 Wides)</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase">Boundary</span>
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5">Wide ball beat keeper and went to boundary for FOUR (5 runs total)</div>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-sm font-mono shadow">5 WD</span>
                  </button>
                </div>
              </div>
            )}

            {/* Options for NOBALL */}
            {extrasModalType === 'NOBALL' && (
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-300">Runs Scored off Bat (+1 NB penalty):</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-center transition group active:scale-95"
                  >
                    <div className="text-sm font-bold text-white group-hover:text-amber-400">NB + 0</div>
                    <div className="text-[10px] text-slate-400">Total: 1 run</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(1, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-center transition group active:scale-95"
                  >
                    <div className="text-sm font-bold text-white group-hover:text-amber-400">NB + 1 Run</div>
                    <div className="text-[10px] text-slate-400">Total: 2 runs</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(2, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-center transition group active:scale-95"
                  >
                    <div className="text-sm font-bold text-white group-hover:text-amber-400">NB + 2 Runs</div>
                    <div className="text-[10px] text-slate-400">Total: 3 runs</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(3, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-center transition group active:scale-95"
                  >
                    <div className="text-sm font-bold text-white group-hover:text-amber-400">NB + 3 Runs</div>
                    <div className="text-[10px] text-slate-400">Total: 4 runs</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(4, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-indigo-950/60 hover:bg-indigo-900/80 border border-indigo-500/40 text-center transition group shadow-md active:scale-95"
                  >
                    <div className="text-sm font-black text-indigo-300 group-hover:text-white">NB + 4 (Four!)</div>
                    <div className="text-[10px] text-slate-400">Total: 5 runs</div>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(6, 'NOBALL', false, 1)}
                    className="p-3 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/40 text-center transition group shadow-md active:scale-95"
                  >
                    <div className="text-sm font-black text-emerald-300 group-hover:text-white">NB + 6 (Sixer!)</div>
                    <div className="text-[10px] text-slate-400">Total: 7 runs</div>
                  </button>
                </div>
              </div>
            )}

            {/* Options for LEGBYE / BYE */}
            {(extrasModalType === 'LEGBYE' || extrasModalType === 'BYE') && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[1, 2, 3, 4].map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleScoreBall(0, extrasModalType, false, r)}
                    className={`p-3.5 rounded-2xl text-center font-bold text-sm border transition active:scale-95 ${
                      r === 4
                        ? 'bg-indigo-600 hover:bg-indigo-500 border-indigo-500 text-white font-black shadow-lg shadow-indigo-600/30'
                        : 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-white'
                    }`}
                  >
                    <div className="text-base font-black">+{r}</div>
                    <div className="text-[10px] text-slate-300 opacity-80">
                      {r === 4 ? 'Boundary' : `${r} ${extrasModalType === 'LEGBYE' ? 'Leg Bye' : 'Bye'}`}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 7: FULL MATCH AWARDS & PERFORMANCE REPORT MODAL */}
      <MatchReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        report={matchReport}
        loading={loadingReport}
      />

      {/* MODAL 8: START NEW MATCH & QUICK WIZARD MODAL */}
      <StartMatchModal
        isOpen={showStartMatchModal}
        onClose={() => setShowStartMatchModal(false)}
        onMatchStarted={async (newId) => {
          setShowStartMatchModal(false);
          await fetchMatches();
          setSelectedMatchId(newId);
          await fetchLiveState(newId);
          setSuccessMessage('Match initialized! You can now start live ball-by-ball scoring.');
        }}
      />
    </div>
  );
}
