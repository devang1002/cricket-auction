import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Radio, Calendar, Trophy, ArrowLeft, RefreshCw, Activity, Shield, Zap, Sparkles, Award, Lock } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { ScorecardDetail, LiveMatchState, MatchReport } from '@/types/cricketHeroes';
import { MatchReportModal } from '@/components/heroes/MatchReportModal';
import { ScoreSideShotAnimation, ScoreSideShotEvent } from '@/components/heroes/ScoreSideShotAnimation';
import { useAuth } from '@/contexts/AuthContext';

export const MatchDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const [scorecard, setScorecard] = useState<ScorecardDetail | null>(null);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeInningsTab, setActiveInningsTab] = useState<number>(1);
  const [matchReport, setMatchReport] = useState<MatchReport | null>(null);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [loadingReport, setLoadingReport] = useState<boolean>(false);
  const [shotCelebration, setShotCelebration] = useState<ScoreSideShotEvent | null>(null);
  const lastKnownBallIdRef = useRef<number | null>(null);

  // Auto-watch deliveries for live broadcast celebration (FOUR, SIX, WICKET)
  useEffect(() => {
    if (!liveState?.recentOverBalls || liveState.recentOverBalls.length === 0) return;
    const sorted = [...liveState.recentOverBalls].sort((a, b) => a.id - b.id);
    const latest = sorted[sorted.length - 1];

    if (lastKnownBallIdRef.current !== null && latest.id !== lastKnownBallIdRef.current) {
      if (latest.isWicket) {
        setShotCelebration({
          type: 'WICKET',
          batsmanName: latest.batsmanName || liveState.striker?.playerName || 'Batsman',
          bowlerName: latest.bowlerName || liveState.currentBowler?.playerName,
          id: latest.id
        });
      } else if (latest.runsScored === 4) {
        setShotCelebration({
          type: 'FOUR',
          batsmanName: latest.batsmanName || liveState.striker?.playerName || 'Striker',
          bowlerName: latest.bowlerName || liveState.currentBowler?.playerName,
          id: latest.id
        });
      } else if (latest.runsScored === 6) {
        setShotCelebration({
          type: 'SIX',
          batsmanName: latest.batsmanName || liveState.striker?.playerName || 'Striker',
          bowlerName: latest.bowlerName || liveState.currentBowler?.playerName,
          id: latest.id,
          distanceMeters: Math.floor(Math.random() * 25) + 88
        });
      }
    }
    lastKnownBallIdRef.current = latest.id;
  }, [liveState?.recentOverBalls]);

  const fetchMatchReport = async () => {
    if (!id) return;
    try {
      setLoadingReport(true);
      const res = await cricketApi.getMatchReport(Number(id));
      if (res.data.success && res.data.data) {
        setMatchReport(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingReport(false);
    }
  };

  const fetchScorecard = async () => {
    if (!id) return;
    try {
      const res = await cricketApi.getMatchScorecard(Number(id));
      if (res.data.success && res.data.data) {
        setScorecard(res.data.data);
      }

      // If live, also fetch live state
      const liveRes = await cricketApi.getLiveState(Number(id));
      if (liveRes.data.success && liveRes.data.data) {
        setLiveState(liveRes.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScorecard();

    // Auto-polling interval for live match
    const interval = setInterval(() => {
      if (scorecard?.match.status === 'Live') {
        fetchScorecard();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [id, scorecard?.match.status]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading scorecard & live telemetry...</p>
      </div>
    );
  }

  if (!scorecard) {
    return (
      <div className="max-w-md mx-auto py-24 text-center space-y-4">
        <Calendar className="w-12 h-12 text-slate-600 mx-auto" />
        <h2 className="text-xl font-bold text-white">Scorecard Not Found</h2>
        <Link to="/heroes/matches" className="inline-block px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs">
          Back to Matches
        </Link>
      </div>
    );
  }

  const { match, innings } = scorecard;
  const isLive = match.status === 'Live';
  const canScore = Boolean(
    ((user && (match.createdByUserId == user.id || Number(match.createdByUserId) === Number(user.id))) || isAdmin || isSuperAdmin) &&
    match.status !== 'Completed'
  );
  const selectedInnings = innings.find((i) => i.inningsNumber === activeInningsTab) || innings[0];

  const getBallBadgeStyle = (ball: string) => {
    if (ball === 'W') return 'bg-red-500 text-white font-black shadow-[0_0_10px_rgba(239,68,68,0.5)]';
    if (ball === '6') return 'bg-purple-600 text-white font-black shadow-[0_0_10px_rgba(147,51,234,0.5)]';
    if (ball === '4') return 'bg-blue-600 text-white font-black shadow-[0_0_10px_rgba(37,99,235,0.5)]';
    if (ball.includes('Wd') || ball.includes('Nb')) return 'bg-amber-500 text-slate-950 font-black';
    if (ball === '0') return 'bg-slate-800 text-slate-400 font-bold';
    return 'bg-emerald-500 text-slate-950 font-extrabold';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 pb-24">
      {/* Back Button & Header */}
      <div className="flex items-center justify-between">
        <Link to="/heroes/matches" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white">
          <ArrowLeft className="w-4 h-4" /> Back to Matches
        </Link>
        {isLive && (
          <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            Auto-refreshing Live Telemetry
          </div>
        )}
      </div>

      {/* 1. Grand Live Scorecard Header Banner */}
      <section className={`relative p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#0e172e] via-[#0b1120] to-[#070b14] border shadow-2xl space-y-6 transition-all duration-500 overflow-hidden ${
        shotCelebration?.type === 'WICKET'
          ? 'border-2 border-rose-500 ring-2 ring-rose-500/80 shadow-[0_0_40px_rgba(244,63,94,0.6)]'
          : shotCelebration?.type === 'SIX'
          ? 'border-2 border-cyan-400 ring-2 ring-cyan-400/80 shadow-[0_0_40px_rgba(6,182,212,0.6)]'
          : shotCelebration?.type === 'FOUR'
          ? 'border-2 border-emerald-400 ring-2 ring-emerald-400/80 shadow-[0_0_40px_rgba(16,185,129,0.6)]'
          : 'border-slate-800'
      }`}>
        {shotCelebration && (
          <ScoreSideShotAnimation
            event={shotCelebration}
            autoCloseMs={2300}
            onClose={() => setShotCelebration(null)}
          />
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white uppercase tracking-wider">{match.tournamentName || 'Bilateral Series'}</span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-bold text-emerald-400">{match.matchNumber || match.matchType}</span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                isLive ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {isLive ? '● LIVE' : match.status}
            </span>
          </div>
        </div>

        {/* Teams and Big Scores */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center py-2">
          {/* Team 1 */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
            <div className="flex items-center gap-4">
              <img src={match.team1Logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-14 h-14 rounded-2xl object-cover" />
              <div>
                <h2 className="text-xl font-black text-white">{match.team1Name}</h2>
                <span className="text-xs font-bold text-emerald-400">{match.team1ShortName}</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl sm:text-3xl font-black text-emerald-400 block">
                {match.team1ScoreSummary || 'Yet to bat'}
              </span>
            </div>
          </div>

          {/* Team 2 */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
            <div className="flex items-center gap-4">
              <img src={match.team2Logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-14 h-14 rounded-2xl object-cover" />
              <div>
                <h2 className="text-xl font-black text-white">{match.team2Name}</h2>
                <span className="text-xs font-bold text-blue-400">{match.team2ShortName}</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl sm:text-3xl font-black text-white block">
                {match.team2ScoreSummary || 'Yet to bat'}
              </span>
            </div>
          </div>
        </div>

        {/* Result summary and Awards CTA */}
        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs gap-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <span className="font-bold text-amber-300 block">{match.resultSummary || 'Match in progress'}</span>
              <span className="text-[11px] text-slate-400">Venue: <strong className="text-slate-200">{match.venue}</strong></span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {canScore && (
              <Link
                to={`/heroes/admin/scorer?matchId=${match.id}`}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 active:scale-95 transition"
              >
                <Radio className="w-4 h-4 animate-pulse" /> Score Live Console
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                fetchMatchReport();
                setShowReportModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 active:scale-95 transition"
            >
              <Trophy className="w-4 h-4" /> Match Awards & Report
            </button>
          </div>
        </div>
      </section>

      {/* 2. Live Ball-by-Ball Telemetry & Current Batter/Bowler (if liveState present) */}
      {liveState && (
        <section className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <Activity className="w-4 h-4" /> Live Action Telemetry
            </div>
            {liveState.target && (
              <span className="text-xs font-black text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
                Target: {liveState.target} | Need {liveState.runsNeeded} from {liveState.ballsRemaining} balls
              </span>
            )}
          </div>

          {/* Current Batsmen & Bowler Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Striker */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-1">
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Striker *</span>
              <h4 className="text-sm font-bold text-white">{liveState.striker?.playerName || 'Batsman'}</h4>
              <p className="text-xs text-slate-300 font-bold">
                <span className="text-emerald-400 text-base font-black">{liveState.striker?.runs ?? 0}</span> ({liveState.striker?.balls ?? 0}b) • 4s: {liveState.striker?.fours ?? 0} | 6s: {liveState.striker?.sixes ?? 0}
              </p>
            </div>

            {/* Non-Striker */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Non-Striker</span>
              <h4 className="text-sm font-bold text-white">{liveState.nonStriker?.playerName || 'Partner'}</h4>
              <p className="text-xs text-slate-300 font-bold">
                <span className="text-white text-base font-black">{liveState.nonStriker?.runs ?? 0}</span> ({liveState.nonStriker?.balls ?? 0}b)
              </p>
            </div>

            {/* Current Bowler */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-blue-500/30 space-y-1">
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">Current Bowler</span>
              <h4 className="text-sm font-bold text-white">{liveState.currentBowler?.playerName || 'Bowler'}</h4>
              <p className="text-xs text-slate-300 font-bold">
                {liveState.currentBowler?.overs ?? 0} ov • {liveState.currentBowler?.runsConceded ?? 0} runs • <span className="text-blue-400 font-black text-base">{liveState.currentBowler?.wickets ?? 0} wkts</span>
              </p>
            </div>
          </div>

          {/* Recent Balls Timeline */}
          {liveState.recentOverBalls && liveState.recentOverBalls.length > 0 && (
            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Recent Deliveries:</span>
              <div className="flex flex-wrap items-center gap-2">
                {liveState.recentOverBalls.slice(0, 12).map((b) => (
                  <div
                    key={b.id}
                    onClick={() => {
                      if (b.ballDisplay === 'W' || b.isWicket) {
                        setShotCelebration({
                          type: 'WICKET',
                          batsmanName: liveState.striker?.playerName,
                          bowlerName: liveState.currentBowler?.playerName,
                          id: b.id || Date.now()
                        });
                      } else if (b.ballDisplay === '4' || b.ballDisplay.includes('4')) {
                        setShotCelebration({
                          type: 'FOUR',
                          batsmanName: liveState.striker?.playerName,
                          id: b.id || Date.now()
                        });
                      } else if (b.ballDisplay === '6' || b.ballDisplay.includes('6')) {
                        setShotCelebration({
                          type: 'SIX',
                          batsmanName: liveState.striker?.playerName,
                          id: b.id || Date.now(),
                          distanceMeters: Math.floor(Math.random() * 25) + 88
                        });
                      }
                    }}
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-transform hover:scale-125 ${getBallBadgeStyle(b.ballDisplay)} ${
                      b.ballDisplay === 'W' || b.isWicket
                        ? 'cursor-pointer active:scale-90 ring-2 ring-rose-400 animate-pulse'
                        : b.ballDisplay === '4'
                        ? 'cursor-pointer active:scale-90 ring-2 ring-emerald-300 animate-badge-four'
                        : b.ballDisplay === '6'
                        ? 'cursor-pointer active:scale-90 ring-2 ring-amber-300 animate-badge-six'
                        : ''
                    }`}
                    title={b.commentary || `${b.ballDisplay} runs${b.ballDisplay === '4' || b.ballDisplay === '6' || b.ballDisplay === 'W' ? ' (Click to replay cricket animation)' : ''}`}
                  >
                    {b.ballDisplay}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. Innings Tab Switcher */}
      <div className="flex gap-3 border-b border-slate-800 pb-2">
        {innings.map((inn) => (
          <button
            key={inn.inningsNumber}
            type="button"
            onClick={() => setActiveInningsTab(inn.inningsNumber)}
            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all ${
              activeInningsTab === inn.inningsNumber
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            {inn.battingTeamName} Innings ({inn.totalRuns}/{inn.wickets})
          </button>
        ))}
      </div>

      {/* 4. Complete Scorecard for Selected Innings */}
      {selectedInnings && (
        <div className="space-y-8">
          {/* Batting Table */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white">{selectedInnings.battingTeamName} Batting Scorecard</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3">Batter</th>
                    <th className="p-3">Dismissal</th>
                    <th className="p-3 text-right">R</th>
                    <th className="p-3 text-right">B</th>
                    <th className="p-3 text-right">4s</th>
                    <th className="p-3 text-right">6s</th>
                    <th className="p-3 text-right">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                  {selectedInnings.battingPerformances.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-800/40">
                      <td className="p-3">
                        <Link to={`/players/${b.playerId}`} className="font-bold text-white hover:text-emerald-400">
                          {b.playerName}
                        </Link>
                      </td>
                      <td className="p-3 text-slate-400">
                        {b.isNotOut ? <span className="text-emerald-400 font-bold">not out</span> : b.dismissal}
                      </td>
                      <td className="p-3 text-right font-black text-white text-sm">{b.runs}</td>
                      <td className="p-3 text-right text-slate-400">{b.balls}</td>
                      <td className="p-3 text-right">
                        {b.fours > 0 ? (
                          <button
                            type="button"
                            onClick={() => setShotCelebration({
                              type: 'FOUR',
                              batsmanName: b.playerName,
                              id: Date.now()
                            })}
                            className="px-2 py-0.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-300 font-bold hover:scale-110 active:scale-95 transition cursor-pointer border border-emerald-500/30"
                            title={`Replay ${b.playerName}'s FOUR celebration`}
                          >
                            {b.fours}
                          </button>
                        ) : (
                          b.fours
                        )}
                      </td>
                      <td className="p-3 text-right">
                        {b.sixes > 0 ? (
                          <button
                            type="button"
                            onClick={() => setShotCelebration({
                              type: 'SIX',
                              batsmanName: b.playerName,
                              id: Date.now(),
                              distanceMeters: Math.floor(Math.random() * 25) + 88
                            })}
                            className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 font-black hover:scale-110 active:scale-95 transition cursor-pointer border border-amber-500/30"
                            title={`Replay ${b.playerName}'s SIX celebration`}
                          >
                            {b.sixes}
                          </button>
                        ) : (
                          <span className="text-slate-400">{b.sixes}</span>
                        )}
                      </td>
                      <td className="p-3 text-right font-bold text-emerald-400">{b.strikeRate.toFixed(1)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-950/60 font-bold">
                    <td colSpan={2} className="p-3 text-slate-400">
                      Extras (w {selectedInnings.wides}, nb {selectedInnings.noBalls}, b {selectedInnings.byes}, lb {selectedInnings.legByes})
                    </td>
                    <td colSpan={5} className="p-3 text-right text-amber-400 font-black">{selectedInnings.extras}</td>
                  </tr>
                  <tr className="bg-slate-950 font-black text-sm">
                    <td colSpan={2} className="p-3 text-white">TOTAL ({selectedInnings.overs} Overs, RR {selectedInnings.runRate})</td>
                    <td colSpan={5} className="p-3 text-right text-emerald-400 text-lg">
                      {selectedInnings.totalRuns}/{selectedInnings.wickets}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Bowling Table */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white">{selectedInnings.bowlingTeamName} Bowling Figures</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3">Bowler</th>
                    <th className="p-3 text-right">O</th>
                    <th className="p-3 text-right">M</th>
                    <th className="p-3 text-right">R</th>
                    <th className="p-3 text-right font-bold text-blue-400">W</th>
                    <th className="p-3 text-right font-bold text-emerald-400">ECON</th>
                    <th className="p-3 text-right">WD</th>
                    <th className="p-3 text-right">NB</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                  {selectedInnings.bowlingPerformances.map((bowl) => (
                    <tr key={bowl.id} className="hover:bg-slate-800/40">
                      <td className="p-3">
                        <Link to={`/players/${bowl.playerId}`} className="font-bold text-white hover:text-emerald-400">
                          {bowl.playerName}
                        </Link>
                      </td>
                      <td className="p-3 text-right">{bowl.overs}</td>
                      <td className="p-3 text-right">{bowl.maidens}</td>
                      <td className="p-3 text-right">{bowl.runsConceded}</td>
                      <td className="p-3 text-right">
                        {bowl.wickets > 0 ? (
                          <button
                            type="button"
                            onClick={() => setShotCelebration({
                              type: 'WICKET',
                              bowlerName: bowl.playerName,
                              id: Date.now()
                            })}
                            className="px-2 py-0.5 rounded-md bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 font-black hover:scale-110 active:scale-95 transition cursor-pointer border border-rose-500/30"
                            title={`Replay ${bowl.playerName}'s WICKET celebration`}
                          >
                            {bowl.wickets}
                          </button>
                        ) : (
                          <span className="font-black text-blue-400 text-sm">{bowl.wickets}</span>
                        )}
                      </td>
                      <td className="p-3 text-right font-bold text-emerald-400">{bowl.economyRate.toFixed(2)}</td>
                      <td className="p-3 text-right text-slate-400">{bowl.wides}</td>
                      <td className="p-3 text-right text-slate-400">{bowl.noBalls}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Match Report Modal */}
      <MatchReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        report={matchReport}
        loading={loadingReport}
      />
    </div>
  );
};

export default MatchDetailPage;
