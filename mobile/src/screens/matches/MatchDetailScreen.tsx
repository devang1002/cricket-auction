import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppButton,
  AppLoader,
  AppIcon,
  Badge,
  AppGradient,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import { matchService } from '../../services/api/matchService';
import { heroesService } from '../../services/api/heroesService';
import { teamService } from '../../services/api/teamService';
import { spacing } from '../../theme/spacing';
import { shadows } from '../../theme/shadows';
import {
  MatchFixture,
  LiveMatchState,
  BattingPerformance,
  BowlingPerformance,
  BallByBall,
  MatchInnings,
  TeamSquadMember,
} from '../../types';
import { formatDate } from '../../utils/dateUtils';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Premium App Theme Palette (Midnight Navy #0F172A, Cyber Royal Blue #2563EB, Crisp Modern Cards)
const THEME = {
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  cardSubtle: '#F8FAFC',
  cardMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderLight: '#EDF2F7',
  primary: '#0F172A',
  primaryDark: '#020617',
  blue: '#2563EB',
  blueLight: '#3B82F6',
  blueDark: '#1D4ED8',
  blueMuted: '#EFF6FF',
  blueBorder: '#BFDBFE',
  gold: '#D97706',
  goldMuted: '#FEF3C7',
  goldBorder: '#FDE68A',
  green: '#16A34A',
  greenDark: '#15803D',
  greenMuted: '#DCFCE7',
  greenBorder: '#BBF7D0',
  red: '#EF4444',
  redDark: '#DC2626',
  redMuted: '#FEF2F2',
  redBorder: '#FECACA',
  purple: '#7C3AED',
  purpleMuted: '#F5F3FF',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  white: '#FFFFFF',
  gradientPrimary: ['#0F172A', '#1E293B'],
  gradientCard: ['#1E293B', '#0F172A'],
  gradientBlue: ['#2563EB', '#1D4ED8'],
  gradientLive: ['#DC2626', '#991B1B'],
};

type CricbuzzTab = 'Info' | 'Live' | 'Scorecard' | 'Squads' | 'Overs';

export const MatchDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const { canScoreMatch } = useScorerAccess();

  const matchId = Number(
    route.params?.matchId ||
    route.params?.match?.id ||
    route.params?.id ||
    0
  );
  const initialMatchParam = route.params?.match as (MatchFixture & { innings?: MatchInnings[] }) | undefined;
  const initialTabParam = route.params?.initialTab as CricbuzzTab | undefined;

  // Active Top Navigation Tab (Default intelligently based on status if provided, or 'Live')
  const defaultTab: CricbuzzTab = initialTabParam || (
    initialMatchParam?.status?.toLowerCase() === 'completed'
      ? 'Scorecard'
      : initialMatchParam?.status?.toLowerCase() === 'scheduled' || initialMatchParam?.status?.toLowerCase() === 'upcoming'
      ? 'Info'
      : 'Live'
  );
  const [activeTab, setActiveTab] = useState<CricbuzzTab>(defaultTab);

  // Track if user manually switched between 1st Inn and 2nd Inn
  const hasUserSelectedInningRef = useRef<boolean>(false);

  // Active Inning Tab inside Scorecard (1st Inning vs 2nd Inning)
  const [selectedInningNumber, setSelectedInningNumber] = useState<number>(1);

  // Sync active tab if param changes
  useEffect(() => {
    if (initialTabParam) {
      setActiveTab(initialTabParam);
    }
  }, [initialTabParam]);

  // Data states
  const [match, setMatch] = useState<(MatchFixture & { innings?: MatchInnings[] }) | null>(initialMatchParam || null);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);
  const [team1Squad, setTeam1Squad] = useState<TeamSquadMember[]>([]);
  const [team2Squad, setTeam2Squad] = useState<TeamSquadMember[]>([]);
  const [loading, setLoading] = useState(!initialMatchParam);
  const [refreshing, setRefreshing] = useState(false);

  const pollIntervalRef = useRef<any>(null);

  // Load Match Data & Live State
  const loadData = useCallback(async () => {
    if (!matchId) return;
    try {
      const [matchRes, liveRes] = await Promise.all([
        matchService.getMatchById(matchId).catch(() => ({ success: false, data: null })),
        matchService.getLiveState(matchId).catch(() => ({ success: false, data: null })),
      ]);

      if (matchRes.success && matchRes.data) {
        const raw = matchRes.data as any;
        const matchData = raw.match ? { ...raw.match, innings: raw.innings } : raw;
        setMatch(matchData);

        // Intelligently set active tab if user hasn't explicitly set initialTabParam
        if (!initialTabParam) {
          const mStatus = (matchData.status || '').toLowerCase();
          if (mStatus === 'scheduled' || mStatus === 'upcoming') {
            setActiveTab(prev => prev === 'Live' ? 'Info' : prev);
          } else if (mStatus === 'completed') {
            setActiveTab(prev => prev === 'Live' ? 'Scorecard' : prev);
          }
        }

        // If backend scorecard detail already contains liveState
        if (raw.liveState && !liveRes?.data) {
          setLiveState(raw.liveState);
        }

        // Fetch Squads if team IDs are available (Prioritize CricHeroes teams/squads)
        const t1Id = matchData.team1Id;
        const t2Id = matchData.team2Id;
        if (t1Id) {
          heroesService.getTeamById(t1Id).then((tRes: any) => {
            const teamSquad = tRes?.data?.squad || tRes?.squad;
            if (Array.isArray(teamSquad) && teamSquad.length > 0) {
              setTeam1Squad(teamSquad);
            } else {
              heroesService.getPlayers({ teamId: t1Id, pageSize: 50 }).then((pRes: any) => {
                const pItems = Array.isArray(pRes?.data) ? pRes.data : pRes?.data?.items || [];
                if (pItems.length > 0) {
                  setTeam1Squad(pItems.map((p: any) => ({
                    id: p.id,
                    teamId: t1Id,
                    playerId: p.id,
                    playerName: p.displayName || p.fullName || p.name || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Player',
                    playingRole: p.playingRole,
                    battingStyle: p.battingStyle,
                    bowlingStyle: p.bowlingStyle,
                    isCaptain: !!p.isCaptain,
                    isWicketKeeper: !!p.isWicketKeeper,
                  } as any)));
                } else {
                  teamService.getTeamSquad(t1Id).then((sRes) => {
                    if (sRes.success && sRes.data) setTeam1Squad(sRes.data);
                  }).catch(() => {});
                }
              }).catch(() => {});
            }
          }).catch(() => {
            teamService.getTeamSquad(t1Id).then((sRes) => {
              if (sRes.success && sRes.data) setTeam1Squad(sRes.data);
            }).catch(() => {});
          });
        }
        if (t2Id) {
          heroesService.getTeamById(t2Id).then((tRes: any) => {
            const teamSquad = tRes?.data?.squad || tRes?.squad;
            if (Array.isArray(teamSquad) && teamSquad.length > 0) {
              setTeam2Squad(teamSquad);
            } else {
              heroesService.getPlayers({ teamId: t2Id, pageSize: 50 }).then((pRes: any) => {
                const pItems = Array.isArray(pRes?.data) ? pRes.data : pRes?.data?.items || [];
                if (pItems.length > 0) {
                  setTeam2Squad(pItems.map((p: any) => ({
                    id: p.id,
                    teamId: t2Id,
                    playerId: p.id,
                    playerName: p.displayName || p.fullName || p.name || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Player',
                    playingRole: p.playingRole,
                    battingStyle: p.battingStyle,
                    bowlingStyle: p.bowlingStyle,
                    isCaptain: !!p.isCaptain,
                    isWicketKeeper: !!p.isWicketKeeper,
                  } as any)));
                } else {
                  teamService.getTeamSquad(t2Id).then((sRes) => {
                    if (sRes.success && sRes.data) setTeam2Squad(sRes.data);
                  }).catch(() => {});
                }
              }).catch(() => {});
            }
          }).catch(() => {
            teamService.getTeamSquad(t2Id).then((sRes) => {
              if (sRes.success && sRes.data) setTeam2Squad(sRes.data);
            }).catch(() => {});
          });
        }
      }

      if (liveRes.success && liveRes.data) {
        setLiveState(liveRes.data);
        // Only set default inning on initial load if user hasn't manually selected an inning
        if (!hasUserSelectedInningRef.current && liveRes.data.currentInningsNumber) {
          setSelectedInningNumber(liveRes.data.currentInningsNumber);
        }
      }
    } catch (err) {
      console.warn('Error loading match details:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [matchId, initialTabParam]);

  useEffect(() => {
    loadData();

    // Auto-poll every 4 seconds if live
    pollIntervalRef.current = setInterval(() => {
      if (match?.status?.toLowerCase() === 'completed') return;
      loadData();
    }, 4000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [loadData, match?.status]);

  // Team Identity
  const team1Name = match?.team1Name || liveState?.battingTeamName || 'Team 1';
  const team2Name = match?.team2Name || liveState?.bowlingTeamName || 'Team 2';
  const team1Short = (match as any)?.team1ShortName || (match as any)?.team1ShortCode || team1Name.slice(0, 4).toUpperCase();
  const team2Short = (match as any)?.team2ShortName || (match as any)?.team2ShortCode || team2Name.slice(0, 4).toUpperCase();

  // Match Series & Venue
  const seriesName = match?.tournamentName || (match as any)?.season || 'Rising Stars Challenger 2027';
  const venueText = match?.venue ? `${match.venue}${(match as any)?.city ? ', ' + (match as any).city : ''}` : 'Local Cricket Ground';

  // Innings extraction (merges match.innings and liveState properly)
  const inningsList: MatchInnings[] = useMemo(() => {
    const list: MatchInnings[] = [];
    if (match?.innings && Array.isArray(match.innings)) {
      list.push(...match.innings);
    }
    if (liveState && liveState.currentInningsNumber) {
      const liveBattingTeamName = liveState.battingTeamName || (liveState.currentInningsNumber === 1 ? team1Name : team2Name);
      const liveBowlingTeamName = liveState.bowlingTeamName || (liveState.currentInningsNumber === 1 ? team2Name : team1Name);
      const liveBattingTeamId = liveState.battingTeamId || (liveState.currentInningsNumber === 1 ? match?.team1Id : match?.team2Id) || 1;
      const liveBowlingTeamId = liveState.bowlingTeamId || (liveState.currentInningsNumber === 1 ? match?.team2Id : match?.team1Id) || 2;

      // Extract active batsmen performances from liveState
      const liveBatsmen: BattingPerformance[] = [];
      if (liveState.inningsBatsmen && liveState.inningsBatsmen.length > 0) {
        liveBatsmen.push(...liveState.inningsBatsmen);
      }
      if (liveState.striker && !liveBatsmen.some((b) => b.playerId === liveState.striker?.playerId)) {
        liveBatsmen.push(liveState.striker);
      }
      if (liveState.nonStriker && !liveBatsmen.some((b) => b.playerId === liveState.nonStriker?.playerId)) {
        liveBatsmen.push(liveState.nonStriker);
      }

      // Extract active bowler performance from liveState
      const liveBowlers: BowlingPerformance[] = [];
      if (liveState.inningsBowlers && liveState.inningsBowlers.length > 0) {
        liveBowlers.push(...liveState.inningsBowlers);
      }
      if (liveState.currentBowler && !liveBowlers.some((b) => b.playerId === liveState.currentBowler?.playerId)) {
        liveBowlers.push(liveState.currentBowler);
      }

      const idx = list.findIndex((i) => i.inningsNumber === liveState.currentInningsNumber);
      if (idx >= 0) {
        list[idx] = {
          ...list[idx],
          battingTeamId: list[idx].battingTeamId || liveBattingTeamId,
          battingTeamName: list[idx].battingTeamName || liveBattingTeamName,
          bowlingTeamId: list[idx].bowlingTeamId || liveBowlingTeamId,
          bowlingTeamName: list[idx].bowlingTeamName || liveBowlingTeamName,
          totalRuns: liveState.totalRuns ?? list[idx].totalRuns,
          wickets: liveState.wickets ?? list[idx].wickets,
          overs: liveState.overs ?? list[idx].overs,
          runRate: liveState.currentRunRate || list[idx].runRate,
          battingPerformances: liveBatsmen.length > 0 ? liveBatsmen : list[idx].battingPerformances,
          bowlingPerformances: liveBowlers.length > 0 ? liveBowlers : list[idx].bowlingPerformances,
          recentBalls: (liveState.recentOverBalls && liveState.recentOverBalls.length > 0) ? liveState.recentOverBalls : list[idx].recentBalls,
        };
      } else {
        const liveInning: MatchInnings = {
          id: liveState.matchId,
          matchId: liveState.matchId,
          inningsNumber: liveState.currentInningsNumber,
          battingTeamId: liveBattingTeamId,
          battingTeamName: liveBattingTeamName,
          bowlingTeamId: liveBowlingTeamId,
          bowlingTeamName: liveBowlingTeamName,
          totalRuns: liveState.totalRuns || 0,
          wickets: liveState.wickets || 0,
          overs: liveState.overs || 0,
          extras: 0,
          byes: 0,
          legByes: 0,
          wides: 0,
          noBalls: 0,
          runRate: liveState.currentRunRate || 0,
          isCompleted: false,
          battingPerformances: liveBatsmen,
          bowlingPerformances: liveBowlers,
          recentBalls: liveState.recentOverBalls || [],
          partnerships: [],
        };
        list.push(liveInning);
      }
    }
    return list;
  }, [match, liveState, team1Name, team2Name]);

  // Selected Active Inning (strictly returns matching inning, or null if that inning hasn't started)
  const activeInning = useMemo(() => {
    return inningsList.find((inn) => inn.inningsNumber === selectedInningNumber) || null;
  }, [inningsList, selectedInningNumber]);

  // Scores Summary
  const isMatchLive = match?.status?.toLowerCase() === 'live';
  const isMatchCompleted = match?.status?.toLowerCase() === 'completed';

  // Dynamic Bowler Over Balls (0 to 5)
  const liveBowlerOverBalls = useMemo(() => {
    if (!liveState?.currentBowler?.overs) return 0;
    return Math.round((liveState.currentBowler.overs % 1) * 10);
  }, [liveState]);

  const inning1 = inningsList.find((i) => i.inningsNumber === 1);
  const inning2 = inningsList.find((i) => i.inningsNumber === 2);

  // Toss determination
  const tossWinnerTeamName = useMemo(() => {
    if ((match as any)?.tossWinnerName) return (match as any).tossWinnerName;
    if (match?.tossWinnerId) {
      if (match.tossWinnerId === match.team1Id) return team1Name;
      if (match.tossWinnerId === match.team2Id) return team2Name;
    }
    return team1Name;
  }, [match, team1Name, team2Name]);

  const tossDecisionText = useMemo(() => {
    const dec = match?.tossDecision ? match.tossDecision.toLowerCase() : 'bat';
    return dec === 'bowl' || dec === 'field' ? 'Bowl' : 'Bat';
  }, [match?.tossDecision]);

  // Determine which team bats 1st and 2nd innings
  const inning1BattingTeamName = useMemo(() => {
    if (inning1?.battingTeamName) return inning1.battingTeamName;
    if (inning1?.battingTeamId) {
      return inning1.battingTeamId === match?.team2Id ? team2Name : team1Name;
    }
    // Fallback: If toss winner opted to bowl, other team bats 1st
    if (match?.tossWinnerId) {
      const tossWinnerIsTeam1 = match.tossWinnerId === match.team1Id;
      const optedToBat = tossDecisionText === 'Bat';
      return (tossWinnerIsTeam1 ? optedToBat : !optedToBat) ? team1Name : team2Name;
    }
    return team1Name;
  }, [inning1, match, team1Name, team2Name, tossDecisionText]);

  const inning2BattingTeamName = useMemo(() => {
    if (inning2?.battingTeamName) return inning2.battingTeamName;
    if (inning2?.battingTeamId) {
      return inning2.battingTeamId === match?.team1Id ? team1Name : team2Name;
    }
    return inning1BattingTeamName === team1Name ? team2Name : team1Name;
  }, [inning2, inning1BattingTeamName, team1Name, team2Name]);

  const inning1BattingShort = useMemo(() => {
    return inning1BattingTeamName === team2Name ? team2Short : team1Short;
  }, [inning1BattingTeamName, team1Short, team2Short, team2Name]);

  const inning2BattingShort = useMemo(() => {
    return inning2BattingTeamName === team1Name ? team1Short : team2Short;
  }, [inning2BattingTeamName, team1Short, team2Short, team1Name]);

  // Squad mapping for innings 1 and 2
  const inning1BattingSquad = useMemo(() => {
    return inning1BattingTeamName === team2Name ? team2Squad : team1Squad;
  }, [inning1BattingTeamName, team1Squad, team2Squad, team2Name]);

  const inning2BattingSquad = useMemo(() => {
    return inning2BattingTeamName === team1Name ? team1Squad : team2Squad;
  }, [inning2BattingTeamName, team1Squad, team2Squad, team1Name]);

  const team1ScoreText = useMemo(() => {
    // 1. If Team 1 is batting currently in liveState
    const isTeam1BattingLive = liveState && (
      liveState.battingTeamId === match?.team1Id ||
      (!liveState.battingTeamId && (
        (liveState.currentInningsNumber === 1 && inning1BattingTeamName === team1Name) ||
        (liveState.currentInningsNumber === 2 && inning2BattingTeamName === team1Name)
      ))
    );
    if (isTeam1BattingLive) {
      return `${liveState.totalRuns}/${liveState.wickets} (${liveState.overs})`;
    }

    // 2. Check completed / recorded innings for Team 1
    const t1Inning = inningsList.find((i) =>
      i.battingTeamId === match?.team1Id ||
      (i.inningsNumber === 1 && inning1BattingTeamName === team1Name) ||
      (i.inningsNumber === 2 && inning2BattingTeamName === team1Name)
    );
    if (t1Inning && (t1Inning.totalRuns > 0 || t1Inning.overs > 0 || t1Inning.isCompleted)) {
      return `${t1Inning.totalRuns}/${t1Inning.wickets} (${t1Inning.overs})`;
    }

    // 3. Check match fixture team1Score
    if (match?.team1Score !== undefined && match.team1Score !== null && (match.team1Score > 0 || (match.team1Overs ?? 0) > 0)) {
      return `${match.team1Score}/${match.team1Wickets ?? 0} (${match.team1Overs ?? 0})`;
    }

    // 4. If match is live and other team is batting 1st innings
    if (isMatchLive && liveState?.currentInningsNumber === 1 && inning1BattingTeamName !== team1Name) {
      return 'Yet to bat';
    }

    return '-';
  }, [liveState, match, inningsList, inning1BattingTeamName, inning2BattingTeamName, team1Name, isMatchLive]);

  const team2ScoreText = useMemo(() => {
    // 1. If Team 2 is batting currently in liveState
    const isTeam2BattingLive = liveState && (
      liveState.battingTeamId === match?.team2Id ||
      (!liveState.battingTeamId && (
        (liveState.currentInningsNumber === 1 && inning1BattingTeamName === team2Name) ||
        (liveState.currentInningsNumber === 2 && inning2BattingTeamName === team2Name)
      ))
    );
    if (isTeam2BattingLive) {
      return `${liveState.totalRuns}/${liveState.wickets} (${liveState.overs})`;
    }

    // 2. Check completed / recorded innings for Team 2
    const t2Inning = inningsList.find((i) =>
      i.battingTeamId === match?.team2Id ||
      (i.inningsNumber === 1 && inning1BattingTeamName === team2Name) ||
      (i.inningsNumber === 2 && inning2BattingTeamName === team2Name)
    );
    if (t2Inning && (t2Inning.totalRuns > 0 || t2Inning.overs > 0 || t2Inning.isCompleted)) {
      return `${t2Inning.totalRuns}/${t2Inning.wickets} (${t2Inning.overs})`;
    }

    // 3. Check match fixture team2Score
    if (match?.team2Score !== undefined && match.team2Score !== null && (match.team2Score > 0 || (match.team2Overs ?? 0) > 0)) {
      return `${match.team2Score}/${match.team2Wickets ?? 0} (${match.team2Overs ?? 0})`;
    }

    // 4. If match is live and other team is batting 1st innings
    if (isMatchLive && liveState?.currentInningsNumber === 1 && inning1BattingTeamName !== team2Name) {
      return 'Yet to bat';
    }

    return isMatchLive ? 'Yet to bat' : '-';
  }, [liveState, match, inningsList, inning1BattingTeamName, inning2BattingTeamName, team2Name, isMatchLive]);

  // Status Equation / Result line
  const matchResultLine = useMemo(() => {
    if (isMatchCompleted && match?.resultSummary) {
      return match.resultSummary;
    }
    if (isMatchLive) {
      if (liveState?.statusSummary) return liveState.statusSummary;
      if (liveState?.targetRuns && liveState.targetRuns > 0) {
        return `Target: ${liveState.targetRuns} • Need ${liveState.runsNeeded ?? 0} off ${liveState.ballsRemaining ?? 0} balls`;
      }
      return `${match?.team1Name || 'Batting team'} chose to bat • CRR: ${(liveState?.currentRunRate || 0).toFixed(2)}`;
    }
    return match?.resultSummary || 'Match Scheduled';
  }, [isMatchCompleted, isMatchLive, match, liveState]);

  // Player of the Match / Top Performer (100% Real API Data)
  const playerOfTheMatch = useMemo(() => {
    // 1. If backend specified playerOfMatchName
    const pomName = (match as any)?.playerOfMatchName;
    if (pomName) {
      // Find their stats in innings
      let statSummary = '';
      for (const inn of inningsList) {
        const bat = inn.battingPerformances?.find((b) => b.playerName.toLowerCase() === pomName.toLowerCase());
        const bowl = inn.bowlingPerformances?.find((b) => b.playerName.toLowerCase() === pomName.toLowerCase());
        if (bat) statSummary += `${bat.runs}(${bat.balls})`;
        if (bowl) statSummary += `${statSummary ? ' • ' : ''}${bowl.wickets}-${bowl.runsConceded}`;
      }
      return {
        name: pomName,
        stats: statSummary || 'Player of the Match',
        image: null,
      };
    }

    // 2. If live match or completed without tag: pick top performer from batting or bowling
    let topBatter: BattingPerformance | null = null;
    let topBowler: BowlingPerformance | null = null;

    for (const inn of inningsList) {
      for (const b of inn.battingPerformances || []) {
        if (!topBatter || b.runs > topBatter.runs) topBatter = b;
      }
      for (const bw of inn.bowlingPerformances || []) {
        if (!topBowler || bw.wickets > topBowler.wickets || (bw.wickets === topBowler.wickets && bw.runsConceded < topBowler.runsConceded)) {
          topBowler = bw;
        }
      }
    }

    if (topBatter && topBatter.runs > 0) {
      const bowlStat = topBowler && topBowler.wickets > 0 ? ` • ${topBowler.wickets}-${topBowler.runsConceded}` : '';
      return {
        name: topBatter.playerName,
        stats: `${topBatter.runs}(${topBatter.balls})${bowlStat}`,
        image: topBatter.playerImage || null,
      };
    }

    if (topBowler && topBowler.wickets > 0) {
      return {
        name: topBowler.playerName,
        stats: `${topBowler.wickets}/${topBowler.runsConceded} (${topBowler.overs} ov)`,
        image: topBowler.playerImage || null,
      };
    }

    return null;
  }, [match, inningsList]);



  // Cleanly aggregate bowler spells so each bowler appears once with their bowled figures
  const uniqueBowlers = useMemo(() => {
    if (!activeInning?.bowlingPerformances) return [];
    const map = new Map<string, BowlingPerformance>();
    activeInning.bowlingPerformances.forEach((bw) => {
      const key = `${bw.playerId || bw.playerName}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { ...bw });
      } else {
        if (bw.overs > existing.overs) {
          map.set(key, { ...bw });
        }
      }
    });
    const list = Array.from(map.values());
    const bowled = list.filter((b) => b.overs > 0);
    return bowled.length > 0 ? bowled : list;
  }, [activeInning]);

  // Fall of wickets calculation from recent balls / dismissals
  const fallOfWickets = useMemo(() => {
    if (!activeInning?.battingPerformances) return [];
    return activeInning.battingPerformances.filter((b) => !b.isNotOut && b.dismissal && b.dismissal !== 'not out');
  }, [activeInning]);

  // Striker, Non-Striker, Current Bowler resolution (Fallbacks to activeInning performers like Web)
  const currentStriker = useMemo(() => {
    if (liveState?.striker) return liveState.striker;
    const notOuts = activeInning?.battingPerformances?.filter((b) => b.isNotOut) || [];
    return notOuts[0] || null;
  }, [liveState?.striker, activeInning?.battingPerformances]);

  const currentNonStriker = useMemo(() => {
    if (liveState?.nonStriker) return liveState.nonStriker;
    const notOuts = activeInning?.battingPerformances?.filter((b) => b.isNotOut) || [];
    return notOuts[1] || null;
  }, [liveState?.nonStriker, activeInning?.battingPerformances]);

  const currentBowler = useMemo(() => {
    if (liveState?.currentBowler) return liveState.currentBowler;
    const bowlers = activeInning?.bowlingPerformances || [];
    return bowlers[bowlers.length - 1] || bowlers[0] || null;
  }, [liveState?.currentBowler, activeInning?.bowlingPerformances]);

  // Live Partnership Calculation
  const livePartnershipRuns = useMemo(() => {
    return (currentStriker?.runs || 0) + (currentNonStriker?.runs || 0);
  }, [currentStriker?.runs, currentNonStriker?.runs]);

  const livePartnershipBalls = useMemo(() => {
    return (currentStriker?.balls || 0) + (currentNonStriker?.balls || 0);
  }, [currentStriker?.balls, currentNonStriker?.balls]);

  const livePartnershipRR = useMemo(() => {
    if (livePartnershipBalls > 0) {
      return ((livePartnershipRuns / livePartnershipBalls) * 6).toFixed(2);
    }
    return '0.00';
  }, [livePartnershipRuns, livePartnershipBalls]);

  // Current Batting Team and Bowling Team for Live Billboard
  const currentLiveBattingTeamName = useMemo(() => {
    if (liveState?.battingTeamName) return liveState.battingTeamName;
    if (activeInning?.battingTeamName) return activeInning.battingTeamName;
    if (liveState?.currentInningsNumber === 2 || selectedInningNumber === 2) {
      return inning2BattingTeamName;
    }
    return inning1BattingTeamName;
  }, [liveState, activeInning, selectedInningNumber, inning1BattingTeamName, inning2BattingTeamName]);

  const currentLiveBowlingTeamName = useMemo(() => {
    if (liveState?.bowlingTeamName) return liveState.bowlingTeamName;
    if (activeInning?.bowlingTeamName) return activeInning.bowlingTeamName;
    return currentLiveBattingTeamName === team1Name ? team2Name : team1Name;
  }, [liveState, activeInning, currentLiveBattingTeamName, team1Name, team2Name]);

  const currentLiveRuns = liveState?.totalRuns ?? activeInning?.totalRuns ?? (selectedInningNumber === 1 ? match?.team1Score ?? 0 : match?.team2Score ?? 0);
  const currentLiveWickets = liveState?.wickets ?? activeInning?.wickets ?? (selectedInningNumber === 1 ? match?.team1Wickets ?? 0 : match?.team2Wickets ?? 0);
  const currentLiveOvers = liveState?.overs ?? activeInning?.overs ?? (selectedInningNumber === 1 ? match?.team1Overs ?? 0 : match?.team2Overs ?? 0);
  const currentLiveCRR = (liveState?.currentRunRate || (currentLiveOvers > 0 ? (currentLiveRuns / currentLiveOvers) : 0)).toFixed(2);

  // Group deliveries by over for the 'Overs' Tab (deduplicated & segregated by selected inning)
  const oversGrouped = useMemo(() => {
    const ballsList: BallByBall[] = [];

    // 1. Add balls from active inning
    if (activeInning?.recentBalls && Array.isArray(activeInning.recentBalls)) {
      ballsList.push(...activeInning.recentBalls);
    }

    // 2. Add balls from liveState only if liveState matches current selected inning
    if (
      liveState?.recentOverBalls &&
      Array.isArray(liveState.recentOverBalls) &&
      (!liveState.currentInningsNumber || liveState.currentInningsNumber === selectedInningNumber)
    ) {
      liveState.recentOverBalls.forEach((b) => {
        if (!ballsList.some((existing) => (existing.id && existing.id === b.id) || (existing.overNumber === b.overNumber && existing.ballNumber === b.ballNumber))) {
          ballsList.push(b);
        }
      });
    }

    const grouped: Record<number, BallByBall[]> = {};
    ballsList.forEach((b) => {
      const overNum = b.overNumber ?? 0;
      if (!grouped[overNum]) grouped[overNum] = [];
      grouped[overNum].push(b);
    });

    return Object.keys(grouped)
      .map(Number)
      .sort((a, b) => b - a)
      .map((overNum) => {
        const sortedBalls = [...grouped[overNum]].sort((a, b) => (a.ballNumber ?? 0) - (b.ballNumber ?? 0));
        return {
          overNum,
          balls: sortedBalls,
          totalRuns: sortedBalls.reduce((sum, b) => sum + (b.runsScored ?? 0) + (b.extras ?? 0), 0),
          bowlerName: sortedBalls[0]?.bowlerName || 'Bowler',
        };
      });
  }, [activeInning, liveState, selectedInningNumber]);

  if (loading && !match) {
    return <AppLoader fullScreen message="Loading Match Center..." />;
  }

  return (
    <View style={[styles.screenRoot, { backgroundColor: THEME.bg }]}>
      <StatusBar barStyle="dark-content" />

      {/* ============================================================== */}
      {/* 1. TOP APP BAR                                                 */}
      {/* ============================================================== */}
      <View style={[styles.topNavBar, { paddingTop: Math.max(insets.top, 10) + 4 }]}>
        <View style={styles.topNavRow}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.navBackBtn}
            activeOpacity={0.7}
          >
            <AppIcon name="chevron-left" size={22} color={THEME.textPrimary} />
          </TouchableOpacity>

          <View style={styles.navTitleCol}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AppText variant="h3" weight="900" color={THEME.textPrimary} numberOfLines={1} style={styles.matchTitleText}>
                {team1Short} vs {team2Short}
              </AppText>
              {isMatchLive && (
                <View style={styles.livePulsePill}>
                  <View style={styles.livePulseDot} />
                  <AppText variant="caption" weight="900" color={THEME.red} style={{ fontSize: 10 }}>
                    LIVE
                  </AppText>
                </View>
              )}
            </View>
            <AppText variant="caption" weight="600" color={THEME.textSecondary} numberOfLines={1} style={styles.seriesSubtitleText}>
              {seriesName} • {venueText}
            </AppText>
          </View>

          {isMatchLive && canScoreMatch(match) && (
            <TouchableOpacity
              onPress={() => navigation.navigate('LiveScorer', { matchId })}
              style={styles.scorerActionBtn}
              activeOpacity={0.8}
            >
              <AppIcon name="zap" size={13} color="#FFFFFF" style={{ marginRight: 4 }} />
              <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 11 }}>
                Scorer
              </AppText>
            </TouchableOpacity>
          )}
        </View>

        {/* ============================================================ */}
        {/* 2. MODERN NAVIGATION TABS STRIP                             */}
        {/* ============================================================ */}
        <View style={styles.tabsStrip}>
          {(['Info', 'Live', 'Scorecard', 'Squads', 'Overs'] as CricbuzzTab[]).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tabButton, isActive && styles.tabButtonActive]}
                activeOpacity={0.75}
              >
                <AppText
                  variant="caption"
                  weight={isActive ? '900' : '700'}
                  color={isActive ? THEME.blue : THEME.textSecondary}
                  style={styles.tabButtonText}
                >
                  {tab}
                </AppText>
                {isActive && <View style={styles.tabActiveUnderline} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ============================================================== */}
      {/* 3. SCROLLABLE FEED                                             */}
      {/* ============================================================== */}
      <ScrollView
        style={styles.scrollFeed}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            colors={[THEME.blue, THEME.gold]}
            tintColor={THEME.blue}
          />
        }
      >
        {/* ============================================================ */}
        {/* HEADER SUMMARY CARD (Modern App Theme Billboard)             */}
        {/* ============================================================ */}
        <View style={styles.summaryCard}>
          {/* Header Status & Type Pill */}
          <View style={styles.summaryTopRow}>
            <View style={styles.matchTypeBadge}>
              <AppText variant="caption" weight="800" color={THEME.blueDark} style={{ fontSize: 10.5 }}>
                {match?.matchType || 'T20'} • {seriesName}
              </AppText>
            </View>
            <View style={[
              styles.statusBadge,
              isMatchCompleted ? styles.statusBadgeCompleted : isMatchLive ? styles.statusBadgeLive : styles.statusBadgeScheduled
            ]}>
              <View style={[
                styles.statusDot,
                { backgroundColor: isMatchCompleted ? THEME.textSecondary : isMatchLive ? THEME.red : THEME.blue }
              ]} />
              <AppText
                variant="caption"
                weight="900"
                color={isMatchCompleted ? THEME.textSecondary : isMatchLive ? THEME.red : THEME.blue}
                style={{ fontSize: 10.5 }}
              >
                {match?.status?.toUpperCase() || 'SCHEDULED'}
              </AppText>
            </View>
          </View>

          {/* Teams Dual Scoring Arena */}
          <View style={styles.scoresArenaRow}>
            {/* Team 1 Block */}
            <View style={styles.teamScoreBlock}>
              <View style={[styles.teamAvatar, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
                <AppText variant="body1" weight="900" color="#1D4ED8">
                  {team1Short.slice(0, 3)}
                </AppText>
              </View>
              <AppText variant="subtitle2" weight="900" color={THEME.textPrimary} numberOfLines={1} style={{ marginTop: 6 }}>
                {team1Name}
              </AppText>
              <AppText variant="h2" weight="900" color={THEME.textPrimary} style={styles.scoreTextHighlight}>
                {team1ScoreText}
              </AppText>
            </View>

            {/* VS Divider */}
            <View style={styles.vsSeparator}>
              <View style={styles.vsCircle}>
                <AppText variant="caption" weight="900" color={THEME.blue} style={{ fontSize: 10 }}>
                  VS
                </AppText>
              </View>
            </View>

            {/* Team 2 Block */}
            <View style={[styles.teamScoreBlock, { alignItems: 'flex-end' }]}>
              <View style={[styles.teamAvatar, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
                <AppText variant="body1" weight="900" color="#B45309">
                  {team2Short.slice(0, 3)}
                </AppText>
              </View>
              <AppText variant="subtitle2" weight="900" color={THEME.textPrimary} numberOfLines={1} style={{ marginTop: 6, textAlign: 'right' }}>
                {team2Name}
              </AppText>
              <AppText
                variant="h2"
                weight="900"
                color={team2ScoreText === 'Yet to bat' ? THEME.textMuted : THEME.textPrimary}
                style={styles.scoreTextHighlight}
              >
                {team2ScoreText}
              </AppText>
            </View>
          </View>

          {/* Result / Equation Banner */}
          <View style={styles.resultEquationBanner}>
            <AppIcon name="info" size={14} color={THEME.blue} style={{ marginRight: 6 }} />
            <AppText variant="caption" weight="800" color={THEME.textPrimary} numberOfLines={2} style={{ flex: 1, fontSize: 12, lineHeight: 17 }}>
              {matchResultLine}
            </AppText>
          </View>

          {/* PLAYER OF THE MATCH (Directly matching app styling) */}
          {playerOfTheMatch && (
            <View style={styles.potmContainer}>
              <View style={styles.potmHeaderRow}>
                <AppIcon name="award" size={13} color={THEME.gold} style={{ marginRight: 5 }} />
                <AppText variant="caption" weight="800" color={THEME.gold} style={styles.potmHeading}>
                  PLAYER OF THE MATCH
                </AppText>
              </View>

              <View style={styles.potmRow}>
                {playerOfTheMatch.image ? (
                  <Image source={{ uri: playerOfTheMatch.image }} style={styles.potmAvatar} />
                ) : (
                  <View style={styles.potmAvatarFallback}>
                    <AppText variant="body1" weight="900" color={THEME.blueDark}>
                      {playerOfTheMatch.name.charAt(0).toUpperCase()}
                    </AppText>
                  </View>
                )}

                <View style={{ marginLeft: 12, flex: 1 }}>
                  <AppText variant="body2" weight="900" color={THEME.textPrimary}>
                    {playerOfTheMatch.name}
                  </AppText>
                  <AppText variant="caption" weight="700" color={THEME.textSecondary} style={{ marginTop: 2 }}>
                    {playerOfTheMatch.stats}
                  </AppText>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* ============================================================ */}
        {/* TAB 1: SCORECARD (100% REAL DATA - NO HARDCODED STATICS)     */}
        {/* ============================================================ */}
        {activeTab === 'Scorecard' && (
          <View style={styles.tabSection}>
            {/* Innings Switcher Tabs */}
            <View style={styles.inningsSwitchContainer}>
              <TouchableOpacity
                onPress={() => {
                  hasUserSelectedInningRef.current = true;
                  setSelectedInningNumber(1);
                }}
                style={[
                  styles.inningsSwitchBtn,
                  selectedInningNumber === 1 && styles.inningsSwitchBtnActive,
                ]}
                activeOpacity={0.8}
              >
                <AppText
                  variant="caption"
                  weight="900"
                  color={selectedInningNumber === 1 ? '#FFFFFF' : THEME.textSecondary}
                  style={{ fontSize: 11.5 }}
                >
                  1st Inn: {inning1BattingShort} ({inning1?.totalRuns ?? match?.team1Score ?? 0}/{inning1?.wickets ?? match?.team1Wickets ?? 0})
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  hasUserSelectedInningRef.current = true;
                  setSelectedInningNumber(2);
                }}
                style={[
                  styles.inningsSwitchBtn,
                  selectedInningNumber === 2 && styles.inningsSwitchBtnActive,
                ]}
                activeOpacity={0.8}
              >
                <AppText
                  variant="caption"
                  weight="900"
                  color={selectedInningNumber === 2 ? '#FFFFFF' : THEME.textSecondary}
                  style={{ fontSize: 11.5 }}
                >
                  2nd Inn: {inning2BattingShort} ({inning2 && (inning2.totalRuns > 0 || inning2.overs > 0) ? `${inning2.totalRuns}/${inning2.wickets}` : 'Yet to bat'})
                </AppText>
              </TouchableOpacity>
            </View>

            {/* Innings Content */}
            {activeInning && (activeInning.battingPerformances?.length > 0 || activeInning.totalRuns > 0) ? (
              <View style={styles.tableCard}>
                {/* Batting Section Header */}
                <View style={styles.tableCardHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <AppIcon name="award" size={15} color={THEME.blue} />
                    <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                      {activeInning.battingTeamName || (selectedInningNumber === 1 ? inning1BattingTeamName : inning2BattingTeamName)}
                    </AppText>
                  </View>
                  <View style={styles.headerScoreTag}>
                    <AppText variant="caption" weight="900" color={THEME.blueDark}>
                      {activeInning.totalRuns}/{activeInning.wickets} ({activeInning.overs} ov)
                    </AppText>
                  </View>
                </View>

                {/* Batting Table Header */}
                <View style={styles.battingHeaderRow}>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={{ flex: 2.3 }}>
                    BATTER
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>
                    R
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>
                    B
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>
                    4s
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>
                    6s
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colSR}>
                    SR
                  </AppText>
                </View>

                {/* Real Batting Rows */}
                {activeInning.battingPerformances && activeInning.battingPerformances.length > 0 ? (
                  activeInning.battingPerformances.map((batter, idx) => (
                    <View key={batter.id || idx} style={[styles.battingRow, idx % 2 === 1 && styles.rowAlternate]}>
                      <View style={{ flex: 2.3 }}>
                        <AppText variant="body2" weight="800" color={THEME.textPrimary} numberOfLines={1}>
                          {batter.playerName}
                          {batter.isNotOut ? '*' : ''}
                        </AppText>
                        <AppText
                          variant="caption"
                          weight="700"
                          color={batter.isNotOut ? THEME.greenDark : THEME.textMuted}
                          style={{ fontSize: 10, marginTop: 1 }}
                        >
                          {batter.dismissal || (batter.isNotOut ? 'not out' : 'out')}
                        </AppText>
                      </View>

                      <AppText variant="body2" weight="900" color={THEME.textPrimary} style={styles.colStat}>
                        {batter.runs}
                      </AppText>
                      <AppText variant="caption" weight="700" color={THEME.textSecondary} style={styles.colStat}>
                        {batter.balls}
                      </AppText>
                      <AppText variant="caption" weight="700" color={THEME.textSecondary} style={styles.colStat}>
                        {batter.fours}
                      </AppText>
                      <AppText variant="caption" weight="700" color={THEME.textSecondary} style={styles.colStat}>
                        {batter.sixes}
                      </AppText>
                      <AppText variant="caption" weight="800" color={THEME.textPrimary} style={styles.colSR}>
                        {batter.strikeRate ? batter.strikeRate.toFixed(1) : batter.balls > 0 ? ((batter.runs / batter.balls) * 100).toFixed(1) : '0.0'}
                      </AppText>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                    <AppText variant="caption" color={THEME.textSecondary}>
                      No batting records recorded for this innings yet.
                    </AppText>
                  </View>
                )}

                {/* Real Extras Row */}
                <View style={styles.extrasLine}>
                  <AppText variant="caption" weight="800" color={THEME.textSecondary} style={{ flex: 1 }}>
                    Extras
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textPrimary}>
                    {activeInning.extras || 0}{' '}
                    <AppText variant="caption" color={THEME.textMuted} weight="600">
                      (b {activeInning.byes || 0}, lb {activeInning.legByes || 0}, w {activeInning.wides || 0}, nb {activeInning.noBalls || 0})
                    </AppText>
                  </AppText>
                </View>

                {/* Real Total Row */}
                <View style={styles.totalLine}>
                  <AppText variant="body2" weight="900" color={THEME.textPrimary} style={{ flex: 1 }}>
                    Total
                  </AppText>
                  <AppText variant="body1" weight="900" color={THEME.blue}>
                    {activeInning.totalRuns}/{activeInning.wickets}{' '}
                    <AppText variant="caption" weight="700" color={THEME.textSecondary}>
                      ({activeInning.overs} ov, RR: {(activeInning.runRate || (activeInning.overs > 0 ? activeInning.totalRuns / activeInning.overs : 0)).toFixed(2)})
                    </AppText>
                  </AppText>
                </View>

                {/* Fall of Wickets */}
                {fallOfWickets.length > 0 && (
                  <View style={styles.fowSection}>
                    <AppText variant="caption" weight="900" color={THEME.textSecondary} style={{ marginBottom: 4 }}>
                      FALL OF WICKETS
                    </AppText>
                    <View style={styles.fowWrap}>
                      {fallOfWickets.map((w, idx) => (
                        <AppText key={w.id || idx} variant="caption" weight="700" color={THEME.textPrimary} style={styles.fowItem}>
                          {idx + 1}-{w.runs} ({w.playerName})
                          {idx < fallOfWickets.length - 1 ? ' • ' : ''}
                        </AppText>
                      ))}
                    </View>
                  </View>
                )}

                {/* Bowling Table Header */}
                <View style={[styles.bowlingSectionHeader, { marginTop: 14 }]}>
                  <AppText variant="body2" weight="900" color={THEME.textPrimary}>
                    Bowling
                  </AppText>
                </View>

                <View style={styles.bowlingHeaderRow}>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={{ flex: 2.3 }}>
                    BOWLER
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>
                    O
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>
                    M
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>
                    R
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>
                    W
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colSR}>
                    ECON
                  </AppText>
                </View>

                {/* Real Bowling Rows */}
                {uniqueBowlers.length > 0 ? (
                  uniqueBowlers.map((bowler, idx) => (
                    <View key={bowler.id || idx} style={[styles.bowlingRow, idx % 2 === 1 && styles.rowAlternate]}>
                      <AppText variant="body2" weight="800" color={THEME.textPrimary} numberOfLines={1} style={{ flex: 2.3 }}>
                        {bowler.playerName}
                      </AppText>
                      <AppText variant="body2" weight="800" color={THEME.textPrimary} style={styles.colStat}>
                        {bowler.overs}
                      </AppText>
                      <AppText variant="caption" weight="700" color={THEME.textSecondary} style={styles.colStat}>
                        {bowler.maidens}
                      </AppText>
                      <AppText variant="caption" weight="700" color={THEME.textSecondary} style={styles.colStat}>
                        {bowler.runsConceded}
                      </AppText>
                      <AppText variant="body2" weight="900" color={THEME.blueDark} style={styles.colStat}>
                        {bowler.wickets}
                      </AppText>
                      <AppText variant="caption" weight="800" color={THEME.textPrimary} style={styles.colSR}>
                        {bowler.economyRate ? bowler.economyRate.toFixed(1) : bowler.overs > 0 ? (bowler.runsConceded / bowler.overs).toFixed(1) : '0.0'}
                      </AppText>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                    <AppText variant="caption" color={THEME.textSecondary}>
                      No bowling records recorded for this innings yet.
                    </AppText>
                  </View>
                )}
              </View>
            ) : selectedInningNumber === 2 ? (
              /* 2nd INNINGS: YET TO BAT / COMMENCE */
              <View style={styles.tableCard}>
                <View style={styles.tableCardHeader}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                      {inning2BattingTeamName} Batting (2nd Innings)
                    </AppText>
                    <AppText variant="caption" weight="700" color={THEME.blue} style={{ marginTop: 2 }}>
                      Target: {inning1 ? inning1.totalRuns + 1 : match?.team1Score !== undefined ? match.team1Score + 1 : '-'} runs to win
                    </AppText>
                  </View>
                  <View style={[styles.statusBadge, styles.statusBadgeScheduled]}>
                    <AppText variant="caption" weight="900" color={THEME.blue} style={{ fontSize: 10 }}>
                      YET TO BAT
                    </AppText>
                  </View>
                </View>

                {/* Batting Lineup Header */}
                <View style={styles.battingHeaderRow}>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={{ flex: 2.3 }}>Batter</AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>R</AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>B</AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>4s</AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colStat}>6s</AppText>
                  <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.colSR}>SR</AppText>
                </View>

                {inning2BattingSquad.length > 0 ? (
                  inning2BattingSquad.map((player, idx) => (
                    <View key={player.id || idx} style={[styles.battingRow, idx % 2 === 1 && styles.rowAlternate]}>
                      <View style={{ flex: 2.3 }}>
                        <AppText variant="body2" weight="800" color={THEME.textPrimary} numberOfLines={1}>
                          {player.playerName}
                          {player.isCaptain ? ' (C)' : player.isViceCaptain ? ' (VC)' : ''}
                        </AppText>
                        <AppText variant="caption" weight="600" color={THEME.textMuted} style={{ fontSize: 10, marginTop: 1 }}>
                          yet to bat
                        </AppText>
                      </View>
                      <AppText variant="body2" weight="600" color={THEME.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={THEME.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={THEME.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={THEME.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={THEME.textMuted} style={styles.colSR}>-</AppText>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                    <AppText variant="body2" weight="700" color={THEME.textSecondary}>
                      {inning2BattingTeamName} has not started batting yet.
                    </AppText>
                    <AppText variant="caption" color={THEME.textMuted} style={{ marginTop: 4 }}>
                      Detailed scorecard will populate dynamically once 2nd innings begins.
                    </AppText>
                  </View>
                )}

                <View style={[styles.extrasLine, { borderTopWidth: 1, borderTopColor: THEME.borderLight }]}>
                  <AppText variant="caption" weight="800" color={THEME.textSecondary}>
                    Match Equation:
                  </AppText>
                  <AppText variant="caption" weight="900" color={THEME.blue}>
                    {inning2BattingTeamName} need {inning1 ? inning1.totalRuns + 1 : match?.team1Score !== undefined ? match.team1Score + 1 : '-'} runs to win
                  </AppText>
                </View>
              </View>
            ) : (
              /* 1st INNINGS: YET TO COMMENCE */
              <View style={styles.tableCard}>
                <View style={styles.tableCardHeader}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                      {inning1BattingTeamName} Batting (1st Innings)
                    </AppText>
                    <AppText variant="caption" weight="700" color={THEME.textSecondary} style={{ marginTop: 2 }}>
                      Match Scheduled • Play commences shortly
                    </AppText>
                  </View>
                  <View style={[styles.statusBadge, styles.statusBadgeScheduled]}>
                    <AppText variant="caption" weight="900" color={THEME.blue} style={{ fontSize: 10 }}>
                      UPCOMING
                    </AppText>
                  </View>
                </View>

                {inning1BattingSquad.length > 0 ? (
                  inning1BattingSquad.map((player, idx) => (
                    <View key={player.id || idx} style={[styles.battingRow, idx % 2 === 1 && styles.rowAlternate]}>
                      <View style={{ flex: 2.3 }}>
                        <AppText variant="body2" weight="800" color={THEME.textPrimary} numberOfLines={1}>
                          {player.playerName}
                          {player.isCaptain ? ' (C)' : player.isViceCaptain ? ' (VC)' : ''}
                        </AppText>
                        <AppText variant="caption" weight="600" color={THEME.textMuted} style={{ fontSize: 10, marginTop: 1 }}>
                          yet to bat
                        </AppText>
                      </View>
                      <AppText variant="body2" weight="600" color={THEME.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={THEME.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={THEME.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={THEME.textMuted} style={styles.colStat}>-</AppText>
                      <AppText variant="body2" weight="600" color={THEME.textMuted} style={styles.colSR}>-</AppText>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                    <AppIcon name="clock" size={28} color={THEME.textMuted} />
                    <AppText variant="body2" weight="700" color={THEME.textSecondary} style={{ marginTop: 6 }}>
                      Innings Has Not Commenced
                    </AppText>
                    <AppText variant="caption" color={THEME.textMuted} style={{ textAlign: 'center', marginTop: 4 }}>
                      Detailed ball-by-ball scorecards will populate dynamically once play begins.
                    </AppText>
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 2: LIVE CENTER                                           */}
        {/* ============================================================ */}
        {activeTab === 'Live' && (
          <View style={styles.tabSection}>
            {isMatchCompleted ? (
              /* Completed Match Summary Card in Live Tab */
              <View style={styles.tableCard}>
                <View style={styles.tableCardHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <AppIcon name="award" size={16} color={THEME.blue} />
                    <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                      Match Summary & Result
                    </AppText>
                  </View>
                  <View style={[styles.statusBadge, styles.statusBadgeCompleted]}>
                    <AppText variant="caption" weight="900" color={THEME.textSecondary} style={{ fontSize: 10 }}>
                      COMPLETED
                    </AppText>
                  </View>
                </View>

                <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                  <AppText variant="h3" weight="900" color={THEME.blueDark} style={{ textAlign: 'center' }}>
                    {matchResultLine}
                  </AppText>
                  <AppText variant="caption" color={THEME.textSecondary} style={{ textAlign: 'center', marginTop: 4 }}>
                    {venueText} • {match?.matchDate ? new Date(match.matchDate).toLocaleDateString() : 'Completed'}
                  </AppText>
                </View>

                {/* Innings Breakdown */}
                {inningsList.length > 0 && (
                  <View style={{ borderTopWidth: 1, borderTopColor: THEME.borderLight, paddingTop: 12 }}>
                    <AppText variant="caption" weight="900" color={THEME.textSecondary} style={{ marginBottom: 8, letterSpacing: 0.5 }}>
                      INNINGS BREAKDOWN
                    </AppText>
                    {inningsList.map((inn) => {
                      const innName = inn.battingTeamName || (inn.inningsNumber === 1 ? inning1BattingTeamName : inning2BattingTeamName);
                      return (
                        <View key={inn.inningsNumber} style={styles.inningsBreakdownRow}>
                          <AppText variant="body2" weight="800" color={THEME.textPrimary}>
                            {innName}
                          </AppText>
                          <AppText variant="body2" weight="900" color={THEME.textPrimary}>
                            {inn.totalRuns}/{inn.wickets}{' '}
                            <AppText variant="caption" color={THEME.textSecondary} weight="700">
                              ({inn.overs} ov)
                            </AppText>
                          </AppText>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : (
              /* Live Billboard & Crease */
              <>
                <View style={styles.tableCard}>
                  <View style={styles.tableCardHeader}>
                    <View style={{ flex: 1 }}>
                      <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                        {currentLiveBattingTeamName}
                      </AppText>
                      <AppText variant="caption" weight="600" color={THEME.textSecondary}>
                        vs {currentLiveBowlingTeamName} • Innings {liveState?.currentInningsNumber || selectedInningNumber || 1}
                      </AppText>
                    </View>
                    <View style={[styles.statusBadge, styles.statusBadgeLive]}>
                      <View style={[styles.statusDot, { backgroundColor: THEME.red }]} />
                      <AppText variant="caption" weight="900" color={THEME.red} style={{ fontSize: 10 }}>
                        LIVE
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.billboardScoreRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                      <AppText variant="display" weight="900" color={THEME.textPrimary}>
                        {currentLiveRuns}/{currentLiveWickets}
                      </AppText>
                      <AppText variant="h3" weight="700" color={THEME.textSecondary}>
                        ({currentLiveOvers} ov)
                      </AppText>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <AppText variant="caption" weight="700" color={THEME.textSecondary}>
                        CRR: <AppText weight="900" color={THEME.blue}>{currentLiveCRR}</AppText>
                      </AppText>
                      {liveState?.requiredRunRate ? (
                        <AppText variant="caption" weight="700" color={THEME.gold}>
                          RRR: <AppText weight="900" color={THEME.gold}>{liveState.requiredRunRate.toFixed(2)}</AppText>
                        </AppText>
                      ) : null}
                    </View>
                  </View>

                  {/* Partnership or Target Banner */}
                  {liveState?.targetRuns && liveState.targetRuns > 0 ? (
                    <View style={styles.targetBanner}>
                      <AppText variant="caption" weight="800" color={THEME.blueDark}>
                        Target: {liveState.targetRuns} • Need {liveState.runsNeeded ?? Math.max(0, liveState.targetRuns - currentLiveRuns)} runs off {liveState.ballsRemaining ?? 0} balls
                      </AppText>
                    </View>
                  ) : (currentStriker || currentNonStriker) ? (
                    <View style={[styles.targetBanner, { backgroundColor: THEME.blueMuted, borderColor: THEME.blueBorder }]}>
                      <AppText variant="caption" weight="800" color={THEME.blueDark}>
                        Partnership: {livePartnershipRuns}* ({livePartnershipBalls} balls) • RR: {livePartnershipRR}
                      </AppText>
                    </View>
                  ) : null}
                </View>

                {/* On Pitch Action Card */}
                <View style={styles.tableCard}>
                  <View style={styles.tableCardHeader}>
                    <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                      On Pitch Action
                    </AppText>
                    <View style={[styles.statusBadge, styles.statusBadgeScheduled]}>
                      <AppText variant="caption" weight="900" color={THEME.blue} style={{ fontSize: 10 }}>
                        ACTIVE CREASE
                      </AppText>
                    </View>
                  </View>

                  {/* Striker */}
                  {currentStriker ? (
                    <View style={styles.pitchPlayerLine}>
                      <AppText variant="body2" weight="900" color={THEME.blue} style={{ marginRight: 6 }}>
                        ▶
                      </AppText>
                      <View style={{ flex: 1 }}>
                        <AppText variant="body2" weight="900" color={THEME.textPrimary}>
                          {currentStriker.playerName}*
                        </AppText>
                        <AppText variant="caption" color={THEME.textSecondary}>
                          Striker • 4s: {currentStriker.fours} • 6s: {currentStriker.sixes}
                        </AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                          {currentStriker.runs}
                          <AppText variant="caption" color={THEME.textSecondary}> ({currentStriker.balls})</AppText>
                        </AppText>
                        <AppText variant="caption" weight="700" color={THEME.textMuted}>
                          SR: {currentStriker.strikeRate ? currentStriker.strikeRate.toFixed(1) : currentStriker.balls > 0 ? ((currentStriker.runs / currentStriker.balls) * 100).toFixed(1) : '0.0'}
                        </AppText>
                      </View>
                    </View>
                  ) : null}

                  {/* Non-Striker */}
                  {currentNonStriker ? (
                    <View style={[styles.pitchPlayerLine, { borderTopWidth: 0.5, borderTopColor: THEME.borderLight, paddingTop: 8 }]}>
                      <AppText variant="body2" weight="900" color="transparent" style={{ marginRight: 6 }}>
                        ▶
                      </AppText>
                      <View style={{ flex: 1 }}>
                        <AppText variant="body2" weight="800" color={THEME.textPrimary}>
                          {currentNonStriker.playerName}
                        </AppText>
                        <AppText variant="caption" color={THEME.textSecondary}>
                          Non-Striker • 4s: {currentNonStriker.fours} • 6s: {currentNonStriker.sixes}
                        </AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <AppText variant="body1" weight="800" color={THEME.textSecondary}>
                          {currentNonStriker.runs}
                          <AppText variant="caption" color={THEME.textSecondary}> ({currentNonStriker.balls})</AppText>
                        </AppText>
                        <AppText variant="caption" weight="700" color={THEME.textMuted}>
                          SR: {currentNonStriker.strikeRate ? currentNonStriker.strikeRate.toFixed(1) : currentNonStriker.balls > 0 ? ((currentNonStriker.runs / currentNonStriker.balls) * 100).toFixed(1) : '0.0'}
                        </AppText>
                      </View>
                    </View>
                  ) : null}

                  {/* Current Bowler */}
                  {currentBowler ? (
                    <View style={[styles.pitchPlayerLine, { borderTopWidth: 1, borderTopColor: THEME.border, paddingTop: 10, marginTop: 4 }]}>
                      <View style={{ flex: 1 }}>
                        <AppText variant="body2" weight="900" color={THEME.textPrimary}>
                          {currentBowler.playerName}
                        </AppText>
                        <AppText variant="caption" color={THEME.textSecondary}>
                          Current Bowler • Econ: {currentBowler.economyRate?.toFixed(1) || (currentBowler.overs > 0 ? (currentBowler.runsConceded / currentBowler.overs).toFixed(1) : '0.0')}
                        </AppText>
                        {/* Bowler Dots in Over */}
                        <View style={styles.bowlerDotsRow}>
                          {[0, 1, 2, 3, 4, 5].map((ballIdx) => (
                            <View
                              key={ballIdx}
                              style={[
                                styles.bowlerDot,
                                {
                                  backgroundColor:
                                    ballIdx < liveBowlerOverBalls ? THEME.blue : THEME.border,
                                },
                              ]}
                            />
                          ))}
                        </View>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <AppText variant="h3" weight="900" color={THEME.blueDark}>
                          {currentBowler.wickets}/{currentBowler.runsConceded}
                        </AppText>
                        <AppText variant="caption" weight="700" color={THEME.textSecondary}>
                          {currentBowler.overs} ov
                        </AppText>
                      </View>
                    </View>
                  ) : null}

                  {/* Graceful state if match is in break or waiting */}
                  {!currentStriker && !currentBowler && (
                    <View style={{ paddingVertical: 18, alignItems: 'center' }}>
                      <AppIcon name="activity" size={28} color={THEME.blue} />
                      <AppText variant="body2" weight="800" color={THEME.textPrimary} style={{ marginTop: 8 }}>
                        Live Match Center
                      </AppText>
                      <AppText variant="caption" color={THEME.textSecondary} style={{ textAlign: 'center', marginTop: 4 }}>
                        {matchResultLine}
                      </AppText>
                    </View>
                  )}
                </View>

                {/* Live Deliveries (This Over) */}
                {liveState?.recentOverBalls && liveState.recentOverBalls.length > 0 && (
                  <View style={styles.tableCard}>
                    <AppText variant="caption" weight="800" color={THEME.textSecondary} style={{ marginBottom: 8 }}>
                      RECENT DELIVERIES (THIS OVER)
                    </AppText>
                    <View style={styles.ballsRow}>
                      {liveState.recentOverBalls.slice(-6).map((ball, idx) => {
                        const isWicket = ball.isWicket;
                        const runs = ball.runsScored ?? 0;
                        const isSix = runs === 6;
                        const isFour = runs === 4;

                        let bg = THEME.cardMuted;
                        let textClr = THEME.textPrimary;
                        if (isWicket) {
                          bg = THEME.red;
                          textClr = '#FFFFFF';
                        } else if (isSix) {
                          bg = THEME.purple;
                          textClr = '#FFFFFF';
                        } else if (isFour) {
                          bg = THEME.blue;
                          textClr = '#FFFFFF';
                        }

                        return (
                          <View key={idx} style={[styles.ballCircle, { backgroundColor: bg }]}>
                            <AppText variant="caption" weight="900" color={textClr}>
                              {isWicket ? 'W' : ball.ballDisplay || `${runs}`}
                            </AppText>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}
              </>
            )}

            {/* Quick Switch to Full Scorecard */}
            <TouchableOpacity
              onPress={() => setActiveTab('Scorecard')}
              style={styles.viewScorecardFromLiveBtn}
              activeOpacity={0.8}
            >
              <AppIcon name="file-text" size={16} color={THEME.blue} style={{ marginRight: 6 }} />
              <AppText variant="body2" weight="900" color={THEME.blue}>
                View Full Scorecard
              </AppText>
              <AppIcon name="chevron-right" size={18} color={THEME.blue} style={{ marginLeft: 4 }} />
            </TouchableOpacity>
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 3: INFO                                                  */}
        {/* ============================================================ */}
        {activeTab === 'Info' && (
          <View style={styles.tabSection}>
            <View style={styles.tableCard}>
              <View style={styles.tableCardHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <AppIcon name="info" size={16} color={THEME.blue} />
                  <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                    Match Information
                  </AppText>
                </View>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="caption" weight="800" color={THEME.textSecondary} style={styles.infoLabel}>
                  MATCH
                </AppText>
                <AppText variant="body2" weight="800" color={THEME.textPrimary} style={styles.infoValue}>
                  {(match as any)?.matchNumber ? `Match ${(match as any).matchNumber}` : `Match #${match?.id}`}, {match?.matchType || '20 Overs'}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="caption" weight="800" color={THEME.textSecondary} style={styles.infoLabel}>
                  SERIES
                </AppText>
                <AppText variant="body2" weight="800" color={THEME.textPrimary} style={styles.infoValue}>
                  {seriesName}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="caption" weight="800" color={THEME.textSecondary} style={styles.infoLabel}>
                  DATE & TIME
                </AppText>
                <AppText variant="body2" weight="800" color={THEME.textPrimary} style={styles.infoValue}>
                  {match?.matchDate ? formatDate(match.matchDate) : 'Today'}
                  {(match as any)?.startTime ? ` • ${(match as any).startTime.slice(0, 5)}` : ''}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="caption" weight="800" color={THEME.textSecondary} style={styles.infoLabel}>
                  TOSS
                </AppText>
                <AppText variant="body2" weight="800" color={THEME.textPrimary} style={styles.infoValue}>
                  {tossWinnerTeamName} won the toss & opted to {tossDecisionText}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="caption" weight="800" color={THEME.textSecondary} style={styles.infoLabel}>
                  VENUE
                </AppText>
                <AppText variant="body2" weight="800" color={THEME.textPrimary} style={styles.infoValue}>
                  {venueText}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="caption" weight="800" color={THEME.textSecondary} style={styles.infoLabel}>
                  STATUS
                </AppText>
                <AppText variant="body2" weight="900" color={isMatchLive ? THEME.red : isMatchCompleted ? THEME.textSecondary : THEME.blue} style={styles.infoValue}>
                  {match?.status?.toUpperCase() || 'SCHEDULED'}
                </AppText>
              </View>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <AppText variant="caption" weight="800" color={THEME.textSecondary} style={styles.infoLabel}>
                  OFFICIALS
                </AppText>
                <AppText variant="body2" weight="800" color={THEME.textPrimary} style={styles.infoValue}>
                  {(match as any)?.createdByUserName || 'Master Cricket Official'}
                </AppText>
              </View>
            </View>
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 4: SQUADS                                                */}
        {/* ============================================================ */}
        {activeTab === 'Squads' && (
          <View style={styles.tabSection}>
            <View style={styles.tableCard}>
              <View style={styles.tableCardHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <AppIcon name="users" size={16} color={THEME.blue} />
                  <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                    {team1Name} Squad
                  </AppText>
                </View>
              </View>

              {team1Squad.length > 0 ? (
                team1Squad.map((member) => (
                  <View key={member.id} style={styles.squadMemberRow}>
                    <View style={styles.squadAvatarBox}>
                      <AppText variant="caption" weight="900" color={THEME.blueDark}>
                        {member.playerName?.charAt(0) || 'P'}
                      </AppText>
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <AppText variant="body2" weight="800" color={THEME.textPrimary}>
                        {member.playerName}
                        {member.isCaptain ? ' (C)' : member.isViceCaptain ? ' (VC)' : (member as any).isWicketKeeper ? ' (WK)' : ''}
                      </AppText>
                      <AppText variant="caption" color={THEME.textSecondary}>
                        {(member as any).playingRole || (member as any).role || (member.isOverseas ? 'Overseas' : 'Player')}
                        {(member as any).battingStyle ? ` • ${typeof (member as any).battingStyle === 'string' ? (member as any).battingStyle : (member as any).battingStyle === 2 ? 'LHB' : 'RHB'}` : ''}
                        {(member as any).bowlingStyle ? ` • ${typeof (member as any).bowlingStyle === 'string' ? (member as any).bowlingStyle : 'Bowler'}` : ''}
                      </AppText>
                    </View>
                  </View>
                ))
              ) : (
                <View style={{ paddingVertical: 12 }}>
                  <AppText variant="caption" color={THEME.textSecondary}>
                    Playing XI registered on scorecard.
                  </AppText>
                </View>
              )}

              <View style={{ marginTop: 18, borderTopWidth: 1, borderTopColor: THEME.borderLight, paddingTop: 14 }}>
                <View style={styles.tableCardHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <AppIcon name="users" size={16} color={THEME.gold} />
                    <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                      {team2Name} Squad
                    </AppText>
                  </View>
                </View>

                {team2Squad.length > 0 ? (
                  team2Squad.map((member) => (
                    <View key={member.id} style={styles.squadMemberRow}>
                      <View style={[styles.squadAvatarBox, { backgroundColor: THEME.goldMuted, borderColor: THEME.goldBorder }]}>
                        <AppText variant="caption" weight="900" color={THEME.gold}>
                          {member.playerName?.charAt(0) || 'P'}
                        </AppText>
                      </View>
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <AppText variant="body2" weight="800" color={THEME.textPrimary}>
                          {member.playerName}
                          {member.isCaptain ? ' (C)' : member.isViceCaptain ? ' (VC)' : (member as any).isWicketKeeper ? ' (WK)' : ''}
                        </AppText>
                        <AppText variant="caption" color={THEME.textSecondary}>
                          {(member as any).playingRole || (member as any).role || (member.isOverseas ? 'Overseas' : 'Player')}
                          {(member as any).battingStyle ? ` • ${typeof (member as any).battingStyle === 'string' ? (member as any).battingStyle : (member as any).battingStyle === 2 ? 'LHB' : 'RHB'}` : ''}
                          {(member as any).bowlingStyle ? ` • ${typeof (member as any).bowlingStyle === 'string' ? (member as any).bowlingStyle : 'Bowler'}` : ''}
                        </AppText>
                      </View>
                    </View>
                  ))
                ) : (
                  <View style={{ paddingVertical: 12 }}>
                    <AppText variant="caption" color={THEME.textSecondary}>
                      Playing XI registered on scorecard.
                    </AppText>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

        {/* ============================================================ */}
        {/* TAB 5: OVERS                                                 */}
        {/* ============================================================ */}
        {activeTab === 'Overs' && (
          <View style={styles.tabSection}>
            {/* Innings Switcher for Overs */}
            <View style={styles.inningsSwitchContainer}>
              <TouchableOpacity
                onPress={() => {
                  hasUserSelectedInningRef.current = true;
                  setSelectedInningNumber(1);
                }}
                style={[
                  styles.inningsSwitchBtn,
                  selectedInningNumber === 1 && styles.inningsSwitchBtnActive,
                ]}
                activeOpacity={0.8}
              >
                <AppText
                  variant="caption"
                  weight="900"
                  color={selectedInningNumber === 1 ? '#FFFFFF' : THEME.textSecondary}
                  style={{ fontSize: 11.5 }}
                >
                  1st Inn: {inning1BattingShort} ({inning1?.overs ?? 0} ov)
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  hasUserSelectedInningRef.current = true;
                  setSelectedInningNumber(2);
                }}
                style={[
                  styles.inningsSwitchBtn,
                  selectedInningNumber === 2 && styles.inningsSwitchBtnActive,
                ]}
                activeOpacity={0.8}
              >
                <AppText
                  variant="caption"
                  weight="900"
                  color={selectedInningNumber === 2 ? '#FFFFFF' : THEME.textSecondary}
                  style={{ fontSize: 11.5 }}
                >
                  2nd Inn: {inning2BattingShort} ({inning2 && (inning2.overs > 0 || inning2.totalRuns > 0) ? `${inning2.overs} ov` : 'Yet to bat'})
                </AppText>
              </TouchableOpacity>
            </View>

            {oversGrouped.length > 0 ? (
              oversGrouped.map((overItem) => (
                <View key={overItem.overNum} style={styles.overGroupCard}>
                  <View style={styles.overGroupHeader}>
                    <View>
                      <AppText variant="body1" weight="900" color={THEME.textPrimary}>
                        Over {overItem.overNum + 1}
                      </AppText>
                      <AppText variant="caption" weight="600" color={THEME.textSecondary}>
                        Bowled by {overItem.bowlerName}
                      </AppText>
                    </View>
                    <View style={styles.overRunsBadge}>
                      <AppText variant="caption" weight="900" color={THEME.blueDark}>
                        {overItem.totalRuns} Runs
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.ballsRow}>
                    {overItem.balls.map((b, idx) => {
                      const isW = b.isWicket;
                      const runs = b.runsScored ?? 0;
                      let bg = THEME.cardMuted;
                      let tc = THEME.textPrimary;
                      if (isW) {
                        bg = THEME.red;
                        tc = '#FFFFFF';
                      } else if (runs === 6) {
                        bg = THEME.purple;
                        tc = '#FFFFFF';
                      } else if (runs === 4) {
                        bg = THEME.blue;
                        tc = '#FFFFFF';
                      }
                      return (
                        <View key={b.id || idx} style={[styles.ballCircle, { backgroundColor: bg }]}>
                          <AppText variant="caption" weight="900" color={tc}>
                            {isW ? 'W' : b.ballDisplay || `${runs}`}
                          </AppText>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyInningCard}>
                <AppIcon name="clock" size={32} color={THEME.textMuted} />
                <AppText variant="body1" weight="800" color={THEME.textPrimary} style={{ marginTop: 8 }}>
                  No Overs Bowled Yet
                </AppText>
                <AppText variant="caption" color={THEME.textSecondary} style={{ textAlign: 'center', marginTop: 4 }}>
                  Ball breakdown per over will be logged here in real-time.
                </AppText>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
  },
  topNavBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    ...shadows.sm,
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  navBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.cardMuted,
    marginRight: 10,
  },
  navTitleCol: {
    flex: 1,
  },
  matchTitleText: {
    fontSize: 16.5,
    letterSpacing: -0.3,
  },
  seriesSubtitleText: {
    fontSize: 11,
    marginTop: 1,
  },
  livePulsePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.redMuted,
    borderWidth: 1,
    borderColor: THEME.redBorder,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 4,
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.red,
  },
  scorerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.blue,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginLeft: 8,
  },

  // Modern Navigation Tab Strip
  tabsStrip: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    borderTopWidth: 0.5,
    borderTopColor: THEME.borderLight,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonActive: {},
  tabButtonText: {
    fontSize: 12.5,
  },
  tabActiveUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 8,
    right: 8,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: THEME.blue,
  },

  // Scroll Content
  scrollFeed: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
  },

  // Summary Arena Card (Modern App Billboard)
  summaryCard: {
    backgroundColor: THEME.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 16,
    marginBottom: 14,
    ...shadows.sm,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  matchTypeBadge: {
    backgroundColor: THEME.cardMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: THEME.border,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  statusBadgeLive: {
    backgroundColor: THEME.redMuted,
    borderWidth: 1,
    borderColor: THEME.redBorder,
  },
  statusBadgeCompleted: {
    backgroundColor: THEME.cardMuted,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  statusBadgeScheduled: {
    backgroundColor: THEME.blueMuted,
    borderWidth: 1,
    borderColor: THEME.blueBorder,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  scoresArenaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderLight,
  },
  teamScoreBlock: {
    flex: 1,
  },
  teamAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  scoreTextHighlight: {
    fontSize: 20,
    marginTop: 2,
    letterSpacing: -0.5,
  },
  vsSeparator: {
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: THEME.blueMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.blueBorder,
  },

  resultEquationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.blueMuted,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.blueBorder,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 12,
  },

  // Player of the Match Card
  potmContainer: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: THEME.borderLight,
    paddingTop: 12,
  },
  potmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  potmHeading: {
    fontSize: 10.5,
    letterSpacing: 0.6,
  },
  potmRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  potmAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.cardMuted,
  },
  potmAvatarFallback: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.blueMuted,
    borderWidth: 1,
    borderColor: THEME.blueBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Scorecard Section
  tabSection: {
    marginBottom: 16,
    gap: 12,
  },
  inningsSwitchContainer: {
    flexDirection: 'row',
    backgroundColor: THEME.border,
    borderRadius: 12,
    padding: 3,
  },
  inningsSwitchBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  inningsSwitchBtnActive: {
    backgroundColor: THEME.blue,
  },

  tableCard: {
    backgroundColor: THEME.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 16,
    ...shadows.sm,
  },
  tableCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerScoreTag: {
    backgroundColor: THEME.blueMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.blueBorder,
  },
  battingHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    backgroundColor: THEME.cardMuted,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  bowlingSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    borderTopWidth: 1,
    borderTopColor: THEME.borderLight,
    paddingTop: 12,
  },
  bowlingHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    backgroundColor: THEME.cardMuted,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  colStat: {
    width: 30,
    textAlign: 'center',
  },
  colSR: {
    width: 44,
    textAlign: 'right',
  },
  battingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 0.5,
    borderBottomColor: THEME.borderLight,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  bowlingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 0.5,
    borderBottomColor: THEME.borderLight,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  rowAlternate: {
    backgroundColor: THEME.cardSubtle,
  },
  extrasLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: THEME.border,
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: THEME.cardMuted,
    borderRadius: 8,
    marginTop: 8,
  },
  fowSection: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderTopWidth: 0.5,
    borderTopColor: THEME.borderLight,
    marginTop: 8,
  },
  fowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  fowItem: {
    fontSize: 11,
  },
  emptyInningCard: {
    backgroundColor: THEME.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Live Tab Styles
  billboardScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 0.5,
    borderTopColor: THEME.borderLight,
    paddingTop: 10,
  },
  targetBanner: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: THEME.blueMuted,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.blueBorder,
    marginTop: 10,
  },
  inningsBreakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  pitchPlayerLine: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  bowlerDotsRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 4,
  },
  bowlerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  ballsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ballCircle: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Info Tab Styles
  infoRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: THEME.borderLight,
  },
  infoLabel: {
    width: 100,
  },
  infoValue: {
    flex: 1,
  },

  // Squad Tab Styles
  squadMemberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: THEME.borderLight,
  },
  squadAvatarBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.blueMuted,
    borderWidth: 1,
    borderColor: THEME.blueBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Overs Tab Styles
  overGroupCard: {
    backgroundColor: THEME.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 14,
    ...shadows.sm,
  },
  overGroupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  overRunsBadge: {
    backgroundColor: THEME.blueMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.blueBorder,
  },
  viewScorecardFromLiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.cardBg,
    borderWidth: 1,
    borderColor: THEME.blueBorder,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 4,
    ...shadows.sm,
  },
});
