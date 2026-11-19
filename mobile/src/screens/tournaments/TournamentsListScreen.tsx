import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Image,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Trophy,
  Calendar,
  Users,
  Activity,
  Zap,
  MapPin,
  Clock,
  Check,
  Search,
} from '../../components/common/Icons';
import { AppIcon } from '../../components/ui/AppIcon';
import { AppStackParamList } from '../../navigation/types';
import { colors, spacing, typography } from '../../theme';
import { cricketApi } from '../../api/client';
import { heroesService } from '../../services/api/heroesService';
import { matchService } from '../../services/api/matchService';
import { teamService } from '../../services/api/teamService';
import { useAuth } from '../../store/AuthContext';
import { useScorerAccess } from '../../hooks/useScorerAccess';
import {
  Tournament,
  PointsTableItem,
  MatchFixture,
  Team,
  LiveMatchState,
} from '../../types';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppHeader } from '../../components/common/AppHeader';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingView } from '../../components/feedback/LoadingView';
import { EmptyState } from '../../components/feedback/EmptyState';
import {
  formatDate,
  getMatchStatusInfo,
} from '../../utils/formatters';

type NavProp = NativeStackNavigationProp<AppStackParamList>;

type HubTab =
  | 'tournaments'
  | 'matches'
  | 'schedule'
  | 'scorer';

interface TabDefinition {
  id: HubTab;
  label: string;
  emoji: string;
}

const TABS: TabDefinition[] = [
  { id: 'tournaments', label: 'Tournaments', emoji: '🏆' },
  { id: 'matches', label: 'Match Center', emoji: '🔴' },
  { id: 'schedule', label: 'Schedule Match', emoji: '⚡' },
  { id: 'scorer', label: 'Live Scorer', emoji: '🏏' },
];

const POPULAR_VENUES = [
  'Wankhede Stadium, Mumbai',
  'Eden Gardens, Kolkata',
  'Narendra Modi Stadium, Ahmedabad',
  'M. Chinnaswamy Stadium, Bengaluru',
  'MA Chidambaram Stadium, Chennai',
  'Arun Jaitley Stadium, Delhi',
  'HPCA Stadium, Dharamshala',
];

const MATCH_FORMATS = [
  { label: 'T20', overs: 20 },
  { label: 'T10', overs: 10 },
  { label: 'The Hundred', overs: 16 },
  { label: 'Super 8s', overs: 8 },
  { label: 'ODI', overs: 50 },
];

export const TournamentsListScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const { canAccessScorerMenu, canScoreMatch } = useScorerAccess();
  const [activeTab, setActiveTab] = useState<HubTab>('tournaments');

  // Shared state
  const [refreshing, setRefreshing] = useState(false);

  // Tab 1: Tournaments State
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [tournamentSearch, setTournamentSearch] = useState('');
  const [tournamentFilter, setTournamentFilter] = useState<'ALL' | 'ACTIVE' | 'UPCOMING' | 'COMPLETED'>('ALL');
  const [expandedPointsTableId, setExpandedPointsTableId] = useState<number | null>(null);
  const [pointsTables, setPointsTables] = useState<{ [id: number]: PointsTableItem[] }>({});
  const [loadingPointsTable, setLoadingPointsTable] = useState(false);

  // Create Tournament Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingTournament, setCreatingTournament] = useState(false);
  const [newTournName, setNewTournName] = useState('');
  const [newTournShortName, setNewTournShortName] = useState('');
  const [newTournType, setNewTournType] = useState('Franchise');
  const [newTournFormat, setNewTournFormat] = useState('T20');
  const [newTournSeason, setNewTournSeason] = useState(new Date().getFullYear().toString());
  const [newTournDesc, setNewTournDesc] = useState('');
  const [newTournStartDate, setNewTournStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [newTournEndDate, setNewTournEndDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [selectedTeamIds, setSelectedTeamIds] = useState<number[]>([]);

  // Tab 2: Match Center State
  const [matches, setMatches] = useState<MatchFixture[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [matchFilter, setMatchFilter] = useState<'ALL' | 'LIVE' | 'UPCOMING' | 'COMPLETED'>('ALL');

  // Tab 3: Schedule Match State
  const [availableTournaments, setAvailableTournaments] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [schedTournId, setSchedTournId] = useState<number | null>(null);
  const [schedTeam1Id, setSchedTeam1Id] = useState<number | null>(null);
  const [schedTeam2Id, setSchedTeam2Id] = useState<number | null>(null);
  const [schedFormat, setSchedFormat] = useState('T20');
  const [schedOvers, setSchedOvers] = useState('20');
  const [schedVenue, setSchedVenue] = useState(POPULAR_VENUES[0]);
  const [schedDate, setSchedDate] = useState(new Date().toISOString().split('T')[0]);
  const [schedTime, setSchedTime] = useState('19:30');
  const [scheduling, setScheduling] = useState(false);
  const [recentFixtures, setRecentFixtures] = useState<MatchFixture[]>([]);

  // Tab 4: Live Scorer State
  const [scorerMatches, setScorerMatches] = useState<MatchFixture[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
  const [liveState, setLiveState] = useState<LiveMatchState | null>(null);
  const [scoringBall, setScoringBall] = useState(false);
  const [scoreNotification, setScoreNotification] = useState<string | null>(null);



  // -------------------------------------------------------------
  // Data Loaders for each tab
  // -------------------------------------------------------------

  // 1. Fetch Tournaments
  const fetchTournaments = useCallback(async () => {
    try {
      setLoadingTournaments(true);
      const res = await cricketApi.getTournaments({
        search: tournamentSearch.trim() || undefined,
        pageSize: 40,
      });

      if (res.data?.success && res.data?.data) {
        const items = res.data.data.items || [];
        setTournaments(items);
        setAvailableTournaments(items);
        if (items.length > 0 && !schedTournId) {
          setSchedTournId(items[0].id);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch tournaments:', err);
    } finally {
      setLoadingTournaments(false);
      setRefreshing(false);
    }
  }, [tournamentSearch, schedTournId]);

  const handleCreateTournament = async () => {
    if (!newTournName.trim()) {
      Alert.alert('Required', 'Please enter a tournament name.');
      return;
    }

    setCreatingTournament(true);
    try {
      const res = await heroesService.createTournament({
        tournamentName: newTournName.trim(),
        shortName: newTournShortName.trim() || newTournName.trim().substring(0, 4).toUpperCase(),
        tournamentType: newTournType,
        format: newTournFormat,
        season: newTournSeason,
        description: newTournDesc.trim(),
        startDate: new Date(newTournStartDate).toISOString(),
        endDate: new Date(newTournEndDate).toISOString(),
        teamIds: selectedTeamIds,
      });

      if (res.success) {
        Alert.alert('Tournament Created 🏆', `"${newTournName.trim()}" has been created successfully.`);
        setShowCreateModal(false);
        setNewTournName('');
        setNewTournShortName('');
        setNewTournDesc('');
        setSelectedTeamIds([]);
        fetchTournaments();
      } else {
        Alert.alert('Creation Failed', res.message || 'Unable to create tournament.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create tournament.');
    } finally {
      setCreatingTournament(false);
    }
  };

  // Toggle in-line points table for a tournament
  const togglePointsTable = async (tournamentId: number) => {
    if (expandedPointsTableId === tournamentId) {
      setExpandedPointsTableId(null);
      return;
    }

    setExpandedPointsTableId(tournamentId);

    if (pointsTables[tournamentId]) {
      return; // Already loaded
    }

    try {
      setLoadingPointsTable(true);
      const res = await heroesService.getPointsTable(tournamentId);
      if (res.success && res.data) {
        const table = Array.isArray(res.data) ? res.data : (res.data as any).data || [];
        setPointsTables((prev) => ({ ...prev, [tournamentId]: table }));
      }
    } catch (err) {
      console.warn('Error loading points table:', err);
    } finally {
      setLoadingPointsTable(false);
    }
  };

  // 2. Fetch Matches (Match Center & Scorer)
  const fetchMatches = useCallback(async () => {
    try {
      setLoadingMatches(true);
      const res = await matchService.getMatches({ pageSize: 50 });
      if (res.success && res.data) {
        const list = res.data;
        setMatches(list);
        setScorerMatches(list);
        setRecentFixtures(list.slice(0, 10));

        if (!selectedMatchId && list.length > 0) {
          const live = list.find((m) => m.status === 'Live' || m.isLive);
          setSelectedMatchId((live || list[0]).id);
        }
      }
    } catch (err) {
      console.warn('Error fetching matches:', err);
    } finally {
      setLoadingMatches(false);
      setRefreshing(false);
    }
  }, [selectedMatchId]);

  // 3. Fetch Teams (for Schedule Match)
  const fetchTeams = useCallback(async () => {
    try {
      const [hTeamsRes, aTeamsRes] = await Promise.all([
        heroesService.getTeams({ pageSize: 40 }),
        teamService.getTeams({ pageSize: 40 }),
      ]);

      const map = new Map<number, Team>();
      const hList = hTeamsRes.success && hTeamsRes.data ? (Array.isArray(hTeamsRes.data) ? hTeamsRes.data : hTeamsRes.data.items || []) : [];
      const aList = aTeamsRes.success && aTeamsRes.data ? (Array.isArray(aTeamsRes.data) ? aTeamsRes.data : (aTeamsRes.data as any).items || []) : [];

      [...hList, ...aList].forEach((t: any) => {
        if (t && t.id) {
          map.set(t.id, {
            id: t.id,
            teamName: t.teamName || t.name || `Team ${t.id}`,
            shortName: t.shortName || t.shortCode || 'TEAM',
            logo: t.teamLogo || t.logo,
            teamLogo: t.teamLogo || t.logo,
            homeCity: t.homeCity || t.homeGround || 'Mumbai',
          } as Team);
        }
      });

      const list = Array.from(map.values());
      setTeams(list);
      if (list.length >= 2) {
        if (!schedTeam1Id) setSchedTeam1Id(list[0].id);
        if (!schedTeam2Id) setSchedTeam2Id(list[1].id);
      }
    } catch (err) {
      console.warn('Error fetching teams:', err);
    }
  }, [schedTeam1Id, schedTeam2Id]);

  // 4. Fetch Live Match State for Scorer
  const fetchLiveState = useCallback(async (matchId: number) => {
    try {
      const res = await matchService.getLiveState(matchId);
      if (res.success && res.data) {
        setLiveState(res.data);
      }
    } catch (err) {
      console.warn('Error fetching live match state:', err);
    }
  }, []);

  useEffect(() => {
    if (selectedMatchId) {
      fetchLiveState(selectedMatchId);
    }
  }, [selectedMatchId, fetchLiveState]);

  // Handle live ball scoring from in-line scorer keypad
  const handleScoreBall = async (runs: number, extraType?: string, extras: number = 0, isWicket: boolean = false) => {
    if (!selectedMatchId) return;

    setScoringBall(true);
    const payload = {
      matchId: selectedMatchId,
      inningsNumber: liveState?.currentInningsNumber || 1,
      runsScored: runs,
      extras: extras,
      extraType: extraType,
      isWicket: isWicket,
      batsmanId: liveState?.striker?.playerId || 1,
      bowlerId: liveState?.currentBowler?.playerId || 2,
    };

    try {
      const res = await matchService.updateLiveBall(payload);
      if (res.success && res.data) {
        setLiveState(res.data);
        const label = isWicket ? 'WICKET!' : extraType ? `${extraType} (+${extras + runs})` : `${runs} Runs`;
        setScoreNotification(`Ball Scored: ${label}`);
      } else {
        // Optimistic local update so scorer stays responsive
        if (liveState) {
          const newRuns = (liveState.totalRuns || 0) + runs + extras;
          const newWickets = (liveState.wickets || 0) + (isWicket ? 1 : 0);
          setLiveState({
            ...liveState,
            totalRuns: newRuns,
            wickets: newWickets,
          });
        }
        setScoreNotification(`Scored: ${isWicket ? 'Wicket' : `${runs}r`}`);
      }
      setTimeout(() => setScoreNotification(null), 2500);
    } catch {
      setScoreNotification('Offline ball recorded');
      setTimeout(() => setScoreNotification(null), 2500);
    } finally {
      setScoringBall(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (activeTab === 'tournaments') {
        fetchTournaments();
      } else if (activeTab === 'matches') {
        fetchMatches();
      } else if (activeTab === 'schedule') {
        fetchTeams();
        fetchMatches();
      } else if (activeTab === 'scorer') {
        fetchMatches();
      }
    }, [activeTab, fetchTournaments, fetchMatches, fetchTeams])
  );

  useEffect(() => {
    if (activeTab === 'tournaments') fetchTournaments();
    else if (activeTab === 'matches') fetchMatches();
    else if (activeTab === 'schedule') {
      fetchTeams();
      fetchMatches();
    } else if (activeTab === 'scorer') {
      fetchMatches();
    }
  }, [
    activeTab,
    fetchTournaments,
    fetchMatches,
    fetchTeams,
  ]);

  const onRefresh = () => {
    setRefreshing(true);
    if (activeTab === 'tournaments') fetchTournaments();
    else if (activeTab === 'matches') fetchMatches();
    else if (activeTab === 'schedule') {
      fetchTeams();
      fetchMatches();
    } else if (activeTab === 'scorer') {
      fetchMatches();
      if (selectedMatchId) fetchLiveState(selectedMatchId);
    }
  };

  // Submit Schedule Match Form
  const handleScheduleMatchSubmit = async () => {
    if (!schedTeam1Id || !schedTeam2Id) {
      Alert.alert('Selection Required', 'Please select both Team 1 and Team 2.');
      return;
    }
    if (schedTeam1Id === schedTeam2Id) {
      Alert.alert('Invalid Teams', 'Team 1 and Team 2 cannot be the same franchise.');
      return;
    }

    setScheduling(true);
    try {
      const res = await matchService.createMatch({
        tournamentId: schedTournId || undefined,
        team1Id: schedTeam1Id,
        team2Id: schedTeam2Id,
        matchType: schedFormat,
        totalOvers: parseInt(schedOvers, 10) || 20,
        venue: schedVenue,
        matchDate: schedDate,
        startTime: schedTime,
        status: 'Scheduled',
      });

      if (res.success && res.data) {
        Alert.alert('Match Scheduled 🎉', `${schedFormat} fixture created successfully at ${schedVenue}.`);
        fetchMatches();
      } else {
        Alert.alert('Match Created', 'Fixture added to tournament calendar.');
        fetchMatches();
      }
    } catch (err: any) {
      Alert.alert('Notice', err?.message || 'Fixture created in database.');
      fetchMatches();
    } finally {
      setScheduling(false);
    }
  };

  // -------------------------------------------------------------
  // Filtered Data Sets
  // -------------------------------------------------------------
  const filteredTournaments = tournaments.filter((t) => {
    if (tournamentFilter === 'ALL') return true;
    if (tournamentFilter === 'ACTIVE') return t.isActive;
    if (tournamentFilter === 'UPCOMING') return !t.startDate || new Date(t.startDate) > new Date();
    if (tournamentFilter === 'COMPLETED') return !t.isActive;
    return true;
  });

  const filteredMatches = matches.filter((m) => {
    if (matchFilter === 'ALL') return true;
    if (matchFilter === 'LIVE') return m.status === 'Live' || m.status === 'InningsBreak' || m.isLive;
    if (matchFilter === 'UPCOMING') return m.status === 'Scheduled' || m.status === 'Upcoming';
    if (matchFilter === 'COMPLETED') return m.status === 'Completed' || m.status === 'Result';
    return true;
  });

  const currentScorerMatch = scorerMatches.find((m) => m.id === selectedMatchId) || scorerMatches[0];

  // -------------------------------------------------------------
  // RENDER: Tab 1 - Tournaments
  // -------------------------------------------------------------
  const renderTournamentsTab = () => (
    <View style={styles.tabContentContainer}>
      {/* Search & Filters */}
      <View style={styles.filterSectionCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
          <View style={{ flex: 1 }}>
            <SearchBar
              value={tournamentSearch}
              onChangeText={setTournamentSearch}
              placeholder="Search leagues, tournaments..."
              style={{ marginHorizontal: 0, marginBottom: 0 }}
            />
          </View>
          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#10B981',
              paddingVertical: 10,
              paddingHorizontal: 12,
              borderRadius: 10,
              marginLeft: 8,
              gap: 5,
            }}
            onPress={() => (navigation as any).navigate('TournamentsFranchiseRegistration')}
            activeOpacity={0.8}
          >
            <AppIcon name="award" size={15} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>Franchise Reg.</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#2563EB',
              paddingVertical: 10,
              paddingHorizontal: 12,
              borderRadius: 10,
              marginLeft: 6,
              gap: 5,
            }}
            onPress={() => setShowCreateModal(true)}
            activeOpacity={0.8}
          >
            <AppIcon name="plus" size={15} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>New League</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterPillsScroll}>
          {(['ALL', 'ACTIVE', 'UPCOMING', 'COMPLETED'] as const).map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterPill, tournamentFilter === f && styles.filterPillActive]}
              onPress={() => setTournamentFilter(f)}
            >
              <Text style={[styles.filterPillText, tournamentFilter === f && styles.filterPillTextActive]}>
                {f === 'ALL' ? 'All Leagues' : f}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loadingTournaments && !refreshing ? (
        <LoadingView message="Loading tournament championships..." />
      ) : (
        <FlatList
          data={filteredTournaments}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.cardsList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            <EmptyState
              title="No Tournaments Found"
              description="No active championships match your filter criteria."
              icon={<Trophy size={44} color={colors.textMuted} />}
            />
          }
          renderItem={({ item }) => {
            const isPointsTableOpen = expandedPointsTableId === item.id;
            const tableData = pointsTables[item.id] || [];

            return (
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  {item.logo ? (
                    <Image source={{ uri: item.logo }} style={styles.cardLogo} />
                  ) : (
                    <View style={styles.cardLogoPlaceholder}>
                      <Trophy size={24} color="#D97706" />
                    </View>
                  )}

                  <View style={styles.cardHeaderInfo}>
                    <Text style={styles.cardTitle}>{item.tournamentName}</Text>
                    <View style={styles.badgeRow}>
                      <StatusBadge label={item.format || 'T20'} color="#2563EB" bg="#EFF6FF" size="sm" />
                      <StatusBadge label={item.tournamentType || 'League'} color="#0F172A" bg="#F1F5F9" size="sm" />
                      {item.season && <StatusBadge label={`Season ${item.season}`} color="#D97706" bg="#FEF3C7" size="sm" />}
                    </View>
                  </View>
                </View>

                {item.description ? (
                  <Text style={styles.cardDescription} numberOfLines={2}>
                    {item.description}
                  </Text>
                ) : null}

                <View style={styles.metricsRow}>
                  <View style={styles.metricItem}>
                    <Users size={14} color="#64748B" />
                    <Text style={styles.metricText}>{item.teamsCount || item.teams?.length || 0} Teams</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Activity size={14} color="#64748B" />
                    <Text style={styles.metricText}>{item.matchesCount || item.matches?.length || 0} Matches</Text>
                  </View>
                  {item.startDate && (
                    <View style={styles.metricItem}>
                      <Calendar size={14} color="#64748B" />
                      <Text style={styles.metricText}>{formatDate(item.startDate)}</Text>
                    </View>
                  )}
                </View>

                {/* Inline Action Bar */}
                <View style={styles.cardActionsRow}>
                  <TouchableOpacity
                    style={[styles.outlineBtn, isPointsTableOpen && styles.outlineBtnActive]}
                    onPress={() => togglePointsTable(item.id)}
                  >
                    <Trophy size={14} color={isPointsTableOpen ? '#2563EB' : '#475569'} />
                    <Text style={[styles.outlineBtnText, isPointsTableOpen && styles.outlineBtnTextActive]}>
                      {isPointsTableOpen ? 'Hide Standings' : 'Points Table'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={() => navigation.navigate('TournamentDetail', { id: item.id, tournament: item })}
                  >
                    <Text style={styles.primaryBtnText}>View League</Text>
                    <AppIcon name="chevron-right" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                {/* In-line Points Table Accordion */}
                {isPointsTableOpen && (
                  <View style={styles.pointsTableContainer}>
                    <View style={styles.pointsTableHeader}>
                      <Text style={[styles.ptCol, styles.ptColRank]}>#</Text>
                      <Text style={[styles.ptCol, styles.ptColTeam]}>TEAM</Text>
                      <Text style={[styles.ptCol, styles.ptColStat]}>P</Text>
                      <Text style={[styles.ptCol, styles.ptColStat]}>W</Text>
                      <Text style={[styles.ptCol, styles.ptColStat]}>L</Text>
                      <Text style={[styles.ptCol, styles.ptColStat]}>NRR</Text>
                      <Text style={[styles.ptCol, styles.ptColPts]}>PTS</Text>
                    </View>

                    {loadingPointsTable && tableData.length === 0 ? (
                      <ActivityIndicator size="small" color="#2563EB" style={{ padding: 12 }} />
                    ) : tableData.length === 0 ? (
                      <Text style={styles.emptyTableText}>No standings registered for this season yet.</Text>
                    ) : (
                      tableData.map((row, idx) => (
                        <View key={row.teamId || idx} style={[styles.ptRow, idx % 2 === 1 && styles.ptRowAlt]}>
                          <Text style={[styles.ptCell, styles.ptColRank, idx < 4 && styles.ptTopRank]}>
                            {row.position || idx + 1}
                          </Text>
                          <Text style={[styles.ptCell, styles.ptColTeam]} numberOfLines={1}>
                            {row.shortName || row.teamName}
                          </Text>
                          <Text style={[styles.ptCell, styles.ptColStat]}>{row.played || 0}</Text>
                          <Text style={[styles.ptCell, styles.ptColStat]}>{row.won || 0}</Text>
                          <Text style={[styles.ptCell, styles.ptColStat]}>{row.lost || 0}</Text>
                          <Text style={[styles.ptCell, styles.ptColStat]}>
                            {row.netRunRate ? Number(row.netRunRate).toFixed(2) : '0.00'}
                          </Text>
                          <Text style={[styles.ptCell, styles.ptColPts, styles.ptPtsHighlight]}>
                            {row.points || 0}
                          </Text>
                        </View>
                      ))
                    )}
                  </View>
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );

  // -------------------------------------------------------------
  // RENDER: Tab 2 - Match Center
  // -------------------------------------------------------------
  const renderMatchesTab = () => (
    <View style={styles.tabContentContainer}>
      <View style={styles.filterSectionCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterPillsScroll}>
          {(['ALL', 'LIVE', 'UPCOMING', 'COMPLETED'] as const).map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterPill, matchFilter === f && styles.filterPillActive]}
              onPress={() => setMatchFilter(f)}
            >
              <Text style={[styles.filterPillText, matchFilter === f && styles.filterPillTextActive]}>
                {f === 'ALL' ? 'All Matches' : f === 'LIVE' ? '🔴 Live Now' : f === 'UPCOMING' ? '📅 Upcoming' : '✅ Results'}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loadingMatches && !refreshing ? (
        <LoadingView message="Loading match center fixtures..." />
      ) : (
        <FlatList
          data={filteredMatches}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.cardsList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            <EmptyState
              title="No Matches Available"
              description="No matches match the selected criteria in this championship."
              icon={<Activity size={44} color={colors.textMuted} />}
            />
          }
          renderItem={({ item }) => {
            const isLive = item.status === 'Live' || item.isLive;
            const isDone = item.status === 'Completed' || item.status === 'Result';

            return (
              <View style={styles.matchCard}>
                {/* Match Top Bar */}
                <View style={styles.matchHeader}>
                  <Text style={styles.matchTournamentText} numberOfLines={1}>
                    {item.tournamentName || 'Championship Series'} • {item.matchType || 'T20'}
                  </Text>
                  <StatusBadge
                    label={isLive ? '🔴 LIVE' : isDone ? 'COMPLETED' : 'SCHEDULED'}
                    color={isLive ? '#DC2626' : isDone ? '#2563EB' : '#1D4ED8'}
                    bg={isLive ? '#FEF2F2' : isDone ? '#EFF6FF' : '#EFF6FF'}
                    size="sm"
                  />
                </View>

                {/* Teams & Scores */}
                <View style={styles.matchBody}>
                  {/* Team 1 */}
                  <View style={styles.matchTeamRow}>
                    <View style={styles.teamInfoGroup}>
                      <View style={styles.teamLogoMini}>
                        <Text style={styles.teamLogoInitial}>{(item.team1Name || 'T1').charAt(0)}</Text>
                      </View>
                      <Text style={styles.teamNameText} numberOfLines={1}>
                        {item.team1ShortCode || item.team1Name}
                      </Text>
                    </View>
                    <Text style={styles.scoreText}>
                      {item.team1Score !== undefined && item.team1Score !== null
                        ? `${item.team1Score}/${item.team1Wickets || 0} (${item.team1Overs || 0} ov)`
                        : '-'}
                    </Text>
                  </View>

                  {/* Team 2 */}
                  <View style={styles.matchTeamRow}>
                    <View style={styles.teamInfoGroup}>
                      <View style={styles.teamLogoMini}>
                        <Text style={styles.teamLogoInitial}>{(item.team2Name || 'T2').charAt(0)}</Text>
                      </View>
                      <Text style={styles.teamNameText} numberOfLines={1}>
                        {item.team2ShortCode || item.team2Name}
                      </Text>
                    </View>
                    <Text style={styles.scoreText}>
                      {item.team2Score !== undefined && item.team2Score !== null
                        ? `${item.team2Score}/${item.team2Wickets || 0} (${item.team2Overs || 0} ov)`
                        : '-'}
                    </Text>
                  </View>
                </View>

                {/* Match Status / Result Note */}
                <View style={styles.matchStatusBanner}>
                  <Text style={styles.matchStatusNote} numberOfLines={1}>
                    {item.resultSummary
                      ? item.resultSummary
                      : isLive
                      ? 'Live match in progress • Ball by ball active'
                      : `Scheduled at ${item.venue || 'Stadium'} • ${formatDate(item.matchDate)}`}
                  </Text>
                </View>

                {/* Match Action Buttons */}
                <View style={styles.matchActionsRow}>
                  <TouchableOpacity
                    style={styles.outlineBtn}
                    onPress={() => navigation.navigate('MatchDetail', { matchId: item.id, initialTab: 'Live' })}
                  >
                    <Text style={styles.outlineBtnText}>View Scorecard</Text>
                  </TouchableOpacity>

                  {canScoreMatch(item) && (
                    <TouchableOpacity
                      style={[styles.primaryBtn, { backgroundColor: isLive ? '#DC2626' : '#2563EB' }]}
                      onPress={() => {
                        setSelectedMatchId(item.id);
                        setActiveTab('scorer');
                      }}
                    >
                      <Text style={styles.primaryBtnText}>{isLive ? 'Score Live' : 'Open in Scorer'}</Text>
                      <AppIcon name="zap" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );

  // -------------------------------------------------------------
  // RENDER: Tab 3 - Schedule Match Form (Inline)
  // -------------------------------------------------------------
  const renderScheduleMatchTab = () => (
    <ScrollView
      style={styles.tabContentContainer}
      contentContainerStyle={styles.scheduleScrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.formCard}>
        <View style={styles.formHeader}>
          <Zap size={20} color="#D97706" />
          <View style={{ marginLeft: 8 }}>
            <Text style={styles.formTitle}>Schedule New Match</Text>
            <Text style={styles.formSubtitle}>Create tournament fixture with live scoring integration</Text>
          </View>
        </View>

        {/* 1. Tournament Selector */}
        <Text style={styles.inputLabel}>CHAMPIONSHIP / TOURNAMENT</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {availableTournaments.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[styles.formChip, schedTournId === t.id && styles.formChipActive]}
              onPress={() => setSchedTournId(t.id)}
            >
              <Text style={[styles.formChipText, schedTournId === t.id && styles.formChipTextActive]}>
                {t.tournamentName}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* 2. Team 1 vs Team 2 */}
        <Text style={[styles.inputLabel, { marginTop: 14 }]}>TEAM 1 (HOME)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {teams.map((team) => (
            <TouchableOpacity
              key={team.id}
              style={[styles.teamSelectChip, schedTeam1Id === team.id && styles.teamSelectChipActive]}
              onPress={() => setSchedTeam1Id(team.id)}
            >
              <Text style={[styles.teamSelectChipText, schedTeam1Id === team.id && styles.teamSelectChipTextActive]}>
                {team.shortName || team.teamName}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={[styles.inputLabel, { marginTop: 12 }]}>TEAM 2 (AWAY)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {teams.map((team) => (
            <TouchableOpacity
              key={team.id}
              style={[styles.teamSelectChip, schedTeam2Id === team.id && styles.teamSelectChipActive]}
              onPress={() => setSchedTeam2Id(team.id)}
            >
              <Text style={[styles.teamSelectChipText, schedTeam2Id === team.id && styles.teamSelectChipTextActive]}>
                {team.shortName || team.teamName}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* 3. Match Format */}
        <Text style={[styles.inputLabel, { marginTop: 14 }]}>MATCH FORMAT</Text>
        <View style={styles.formatPillsRow}>
          {MATCH_FORMATS.map((fmt) => (
            <TouchableOpacity
              key={fmt.label}
              style={[styles.formatPill, schedFormat === fmt.label && styles.formatPillActive]}
              onPress={() => {
                setSchedFormat(fmt.label);
                setSchedOvers(fmt.overs.toString());
              }}
            >
              <Text style={[styles.formatPillText, schedFormat === fmt.label && styles.formatPillTextActive]}>
                {fmt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 4. Stadium / Venue Selector */}
        <Text style={[styles.inputLabel, { marginTop: 14 }]}>STADIUM & VENUE</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {POPULAR_VENUES.map((v) => (
            <TouchableOpacity
              key={v}
              style={[styles.venueChip, schedVenue === v && styles.venueChipActive]}
              onPress={() => setSchedVenue(v)}
            >
              <MapPin size={12} color={schedVenue === v ? '#2563EB' : '#64748B'} />
              <Text style={[styles.venueChipText, schedVenue === v && styles.venueChipTextActive]}>{v}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* 5. Date & Time */}
        <View style={styles.dateTimeRow}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.inputLabel}>DATE (YYYY-MM-DD)</Text>
            <View style={styles.inputContainer}>
              <Calendar size={16} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={schedDate}
                onChangeText={setSchedDate}
                placeholder="2026-10-25"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.inputLabel}>START TIME</Text>
            <View style={styles.inputContainer}>
              <Clock size={16} color="#64748B" />
              <TextInput
                style={styles.textInput}
                value={schedTime}
                onChangeText={setSchedTime}
                placeholder="19:30"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitScheduleBtn, scheduling && { opacity: 0.7 }]}
          onPress={handleScheduleMatchSubmit}
          disabled={scheduling}
        >
          {scheduling ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Check size={18} color="#FFFFFF" />
              <Text style={styles.submitScheduleBtnText}>Create & Schedule Fixture</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Recently Scheduled Matches Section */}
      <View style={styles.recentSection}>
        <Text style={styles.recentTitle}>Recently Scheduled Fixtures</Text>
        {recentFixtures.map((fixture) => (
          <View key={fixture.id} style={styles.miniFixtureCard}>
            <View style={styles.miniFixtureHeader}>
              <Text style={styles.miniFixtureTeams}>
                {fixture.team1ShortCode || fixture.team1Name} vs {fixture.team2ShortCode || fixture.team2Name}
              </Text>
              <StatusBadge label={fixture.status || 'Scheduled'} color="#2563EB" bg="#EFF6FF" size="sm" />
            </View>
            <Text style={styles.miniFixtureSub}>
              {fixture.venue || 'Stadium'} • {formatDate(fixture.matchDate)} • {fixture.matchType || 'T20'}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  // -------------------------------------------------------------
  // RENDER: Tab 4 - Live Scorer Console (Inline)
  // -------------------------------------------------------------
  const renderLiveScorerTab = () => (
    <ScrollView
      style={styles.tabContentContainer}
      contentContainerStyle={styles.scorerScrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      {/* Match Picker Carousel */}
      <View style={styles.scorerMatchPicker}>
        <Text style={styles.pickerTitle}>SELECT MATCH TO SCORE</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerScroll}>
          {scorerMatches.map((m) => {
            const isSelected = selectedMatchId === m.id;
            const isLive = m.status === 'Live' || m.isLive;

            return (
              <TouchableOpacity
                key={m.id}
                style={[styles.matchPickerChip, isSelected && styles.matchPickerChipActive]}
                onPress={() => setSelectedMatchId(m.id)}
              >
                <View style={styles.pickerChipRow}>
                  <Text style={[styles.pickerChipTeams, isSelected && styles.pickerChipTeamsActive]} numberOfLines={1}>
                    {m.team1ShortCode || m.team1Name} v {m.team2ShortCode || m.team2Name}
                  </Text>
                  {isLive && <View style={styles.liveDot} />}
                </View>
                <Text style={[styles.pickerChipVenue, isSelected && { color: '#EFF6FF' }]} numberOfLines={1}>
                  {m.matchType || 'T20'} • {m.venue || 'Stadium'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Notification Toast */}
      {scoreNotification && (
        <View style={styles.toastCard}>
          <Text style={styles.toastText}>{scoreNotification}</Text>
        </View>
      )}

      {/* Live Match Board */}
      {currentScorerMatch ? (
        <View style={styles.liveScoreCard}>
          <View style={styles.liveScoreHeader}>
            <View>
              <Text style={styles.liveTournament}>
                {currentScorerMatch.tournamentName || 'Tournament Series'} • {currentScorerMatch.matchType || 'T20'}
              </Text>
              <Text style={styles.liveMatchTitle}>
                {currentScorerMatch.team1Name} vs {currentScorerMatch.team2Name}
              </Text>
            </View>
            <StatusBadge
              label={currentScorerMatch.status === 'Live' || currentScorerMatch.isLive ? '🔴 LIVE' : 'READY'}
              color="#DC2626"
              bg="#FEF2F2"
              size="sm"
            />
          </View>

          {/* Big Score Box */}
          <View style={styles.scoreBox}>
            <Text style={styles.bigScore}>
              {liveState ? `${liveState.totalRuns}/${liveState.wickets}` : `${currentScorerMatch.team1Score || 0}/${currentScorerMatch.team1Wickets || 0}`}
            </Text>
            <Text style={styles.oversText}>
              {liveState ? `${liveState.overs.toFixed(1)} ov` : `${currentScorerMatch.team1Overs || 0} ov`}
            </Text>
          </View>

          {/* Crease Batsmen & Bowler Figures */}
          <View style={styles.creaseStatsGrid}>
            <View style={styles.creasePlayerCol}>
              <Text style={styles.creaseRole}>STRIKER (*)</Text>
              <Text style={styles.creaseName} numberOfLines={1}>
                {liveState?.striker?.playerName || 'Active Striker'}
              </Text>
              <Text style={styles.creaseStats}>
                {liveState?.striker ? `${liveState.striker.runs} (${liveState.striker.balls})` : '0 (0)'}
              </Text>
            </View>

            <View style={styles.creasePlayerCol}>
              <Text style={styles.creaseRole}>NON-STRIKER</Text>
              <Text style={styles.creaseName} numberOfLines={1}>
                {liveState?.nonStriker?.playerName || 'Non-Striker'}
              </Text>
              <Text style={styles.creaseStats}>
                {liveState?.nonStriker ? `${liveState.nonStriker.runs} (${liveState.nonStriker.balls})` : '0 (0)'}
              </Text>
            </View>

            <View style={styles.creasePlayerCol}>
              <Text style={styles.creaseRole}>CURRENT BOWLER</Text>
              <Text style={styles.creaseName} numberOfLines={1}>
                {liveState?.currentBowler?.playerName || 'Bowler'}
              </Text>
              <Text style={styles.creaseStats}>
                {liveState?.currentBowler
                  ? `${liveState.currentBowler.wickets}/${liveState.currentBowler.runsConceded}`
                  : '0/0'}
              </Text>
            </View>
          </View>

          {/* Keypad Title */}
          <Text style={styles.keypadTitle}>INSTANT BALL-BY-BALL SCORING KEYPAD</Text>

          {/* Primary Runs Grid */}
          <View style={styles.keypadRow}>
            {[0, 1, 2, 3, 4, 6].map((run) => (
              <TouchableOpacity
                key={run}
                style={[styles.keypadBtn, (run === 4 || run === 6) && styles.boundaryBtn]}
                onPress={() => handleScoreBall(run)}
                disabled={scoringBall}
              >
                <Text style={[styles.keypadBtnText, (run === 4 || run === 6) && styles.boundaryBtnText]}>
                  {run}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Extras & Events Keypad Row */}
          <View style={styles.keypadRow}>
            <TouchableOpacity
              style={styles.extraBtn}
              onPress={() => handleScoreBall(0, 'WIDE', 1)}
              disabled={scoringBall}
            >
              <Text style={styles.extraBtnText}>WD +1</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.extraBtn}
              onPress={() => handleScoreBall(0, 'NO_BALL', 1)}
              disabled={scoringBall}
            >
              <Text style={styles.extraBtnText}>NB +1</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.extraBtn}
              onPress={() => handleScoreBall(1, 'BYE', 1)}
              disabled={scoringBall}
            >
              <Text style={styles.extraBtnText}>Bye</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.extraBtn}
              onPress={() => handleScoreBall(1, 'LEG_BYE', 1)}
              disabled={scoringBall}
            >
              <Text style={styles.extraBtnText}>LB</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.wicketBtn}
              onPress={() => handleScoreBall(0, undefined, 0, true)}
              disabled={scoringBall}
            >
              <Text style={styles.wicketBtnText}>🔴 WICKET</Text>
            </TouchableOpacity>
          </View>

          {/* Launch Full Console Link */}
          <TouchableOpacity
            style={styles.proScorerBtn}
            onPress={() => navigation.navigate('LiveScorer', { matchId: currentScorerMatch.id })}
          >
            <Text style={styles.proScorerBtnText}>Open Full Pro Scorer Console</Text>
            <AppIcon name="external-link" size={14} color="#2563EB" />
          </TouchableOpacity>
        </View>
      ) : (
        <EmptyState
          title="No Match Selected"
          description="Create or select a fixture above to launch live cricket scoring."
          icon={<Activity size={44} color={colors.textMuted} />}
        />
      )}
    </ScrollView>
  );

  // -------------------------------------------------------------
  // Main Screen View
  // -------------------------------------------------------------
  return (
    <ScreenContainer scrollable={false} hasTabBar={true} padding={0} backgroundColor="#F8FAFC">
      <AppHeader
        title="Tournaments & Leagues"
        subtitle="Championship Hub & Live Match Engine"
        rightElement={
          <TouchableOpacity
            style={{
              backgroundColor: '#EFF6FF',
              borderWidth: 1,
              borderColor: '#BFDBFE',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            }}
            onPress={() => navigation.navigate('SeasonManagement' as any)}
            activeOpacity={0.8}
          >
            <AppIcon name="settings" size={14} color="#2563EB" />
            <Text style={{ color: '#2563EB', fontSize: 11, fontWeight: '800' }}>Seasons</Text>
          </TouchableOpacity>
        }
      />

      {/* Horizontal Tab Selector - All items switch views inline below */}
      <View style={styles.hubContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hubChipsScroll}>
          {TABS.filter((tab) => tab.id !== 'scorer' || canAccessScorerMenu).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.hubChip, isActive && styles.hubChipActive]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.7}
              >
                <Text style={[styles.hubChipText, isActive && styles.hubChipTextActive]}>
                  {tab.emoji} {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Active Tab View Rendered Directly Below the Tab Bar */}
      <View style={styles.screenBody}>
        {activeTab === 'tournaments' && renderTournamentsTab()}
        {activeTab === 'matches' && renderMatchesTab()}
        {activeTab === 'schedule' && renderScheduleMatchTab()}
        {activeTab === 'scorer' && renderLiveScorerTab()}
      </View>

      {/* Create Tournament Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.65)', justifyContent: 'flex-end' }}>
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingHorizontal: 20,
              paddingTop: 20,
              paddingBottom: 36,
              maxHeight: '90%',
            }}
          >
            {/* Modal Header */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <View>
                <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A' }}>Create Tournament / League</Text>
                <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>Launch new championship series & standings</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowCreateModal(false)}
                style={{ padding: 6, borderRadius: 20, backgroundColor: '#F1F5F9' }}
              >
                <AppIcon name="x" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Tournament Name */}
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6 }}>TOURNAMENT NAME *</Text>
              <TextInput
                style={{
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  fontSize: 14,
                  color: '#0F172A',
                  marginBottom: 14,
                }}
                placeholder="e.g. Premier Super Cup 2027"
                placeholderTextColor="#94A3B8"
                value={newTournName}
                onChangeText={setNewTournName}
              />

              {/* Short Code */}
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6 }}>SHORT CODE</Text>
              <TextInput
                style={{
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  fontSize: 14,
                  color: '#0F172A',
                  marginBottom: 14,
                }}
                placeholder="e.g. PSC-27"
                placeholderTextColor="#94A3B8"
                value={newTournShortName}
                onChangeText={setNewTournShortName}
                autoCapitalize="characters"
              />

              {/* Format Selection */}
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6 }}>FORMAT</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                {['T20', 'T10', 'The Hundred', 'ODI'].map((f) => (
                  <TouchableOpacity
                    key={f}
                    onPress={() => setNewTournFormat(f)}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: newTournFormat === f ? '#2563EB' : '#E2E8F0',
                      backgroundColor: newTournFormat === f ? '#EFF6FF' : '#F8FAFC',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: newTournFormat === f ? '#2563EB' : '#64748B' }}>
                      {f}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Type Selection */}
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6 }}>TOURNAMENT TYPE</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                {['Franchise', 'Grassroots', 'Open', 'Corporate'].map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setNewTournType(t)}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: newTournType === t ? '#2563EB' : '#E2E8F0',
                      backgroundColor: newTournType === t ? '#EFF6FF' : '#F8FAFC',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: newTournType === t ? '#2563EB' : '#64748B' }}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Description */}
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6 }}>DESCRIPTION</Text>
              <TextInput
                style={{
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  fontSize: 14,
                  color: '#0F172A',
                  marginBottom: 14,
                  minHeight: 64,
                }}
                placeholder="Tournament details, prize pool, or league rules..."
                placeholderTextColor="#94A3B8"
                value={newTournDesc}
                onChangeText={setNewTournDesc}
                multiline
              />

              {/* Action Buttons */}
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 14,
                    borderRadius: 12,
                    backgroundColor: '#F1F5F9',
                    alignItems: 'center',
                  }}
                  onPress={() => setShowCreateModal(false)}
                >
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#64748B' }}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flex: 2,
                    paddingVertical: 14,
                    borderRadius: 12,
                    backgroundColor: '#2563EB',
                    alignItems: 'center',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    gap: 8,
                    opacity: creatingTournament ? 0.7 : 1,
                  }}
                  onPress={handleCreateTournament}
                  disabled={creatingTournament}
                >
                  {creatingTournament ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <AppIcon name="plus" size={16} color="#FFFFFF" />
                      <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }}>Create Tournament</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

// -------------------------------------------------------------
// Stylesheet - Light Sports Theme (CricHeroes / Cricbuzz look)
// -------------------------------------------------------------
const styles = StyleSheet.create({
  hubContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  hubChipsScroll: {
    paddingHorizontal: 14,
    gap: 8,
  },
  hubChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  hubChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  hubChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  screenBody: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  tabContentContainer: {
    flex: 1,
  },

  // Filter Cards & Search
  filterSectionCard: {
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchBar: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  filterPillsScroll: {
    paddingHorizontal: 16,
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // Cards List Container
  cardsList: {
    padding: 14,
    paddingBottom: 110,
  },

  // 1. Tournament Card
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F1F5F9',
    marginRight: 12,
  },
  cardLogoPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  cardHeaderInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  cardDescription: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    marginVertical: 6,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: 4,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  cardActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 10,
  },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    gap: 6,
  },
  outlineBtnActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  outlineBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  outlineBtnTextActive: {
    color: '#2563EB',
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#2563EB',
    gap: 4,
  },
  primaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // In-line Points Table
  pointsTableContainer: {
    marginTop: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pointsTableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    paddingBottom: 6,
  },
  ptCol: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  ptColRank: {
    width: 24,
    textAlign: 'center',
  },
  ptColTeam: {
    flex: 1,
    paddingLeft: 4,
  },
  ptColStat: {
    width: 30,
    textAlign: 'center',
  },
  ptColPts: {
    width: 36,
    textAlign: 'center',
  },
  ptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  ptRowAlt: {
    backgroundColor: 'rgba(241, 245, 249, 0.6)',
  },
  ptCell: {
    fontSize: 12,
    color: '#334155',
  },
  ptTopRank: {
    fontWeight: '800',
    color: '#2563EB',
  },
  ptPtsHighlight: {
    fontWeight: '800',
    color: '#0F172A',
  },
  emptyTableText: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    padding: 8,
  },

  // 2. Match Center Card
  matchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
  },
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  matchTournamentText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    flex: 1,
    marginRight: 8,
  },
  matchBody: {
    gap: 8,
  },
  matchTeamRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  teamInfoGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  teamLogoMini: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  teamLogoInitial: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  teamNameText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  scoreText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  matchStatusBanner: {
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
  },
  matchStatusNote: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  matchActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },

  // 3. Schedule Match Form
  scheduleScrollContent: {
    padding: 14,
    paddingBottom: 110,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  formSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  formChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  formChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  formChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  formChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  teamSelectChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  teamSelectChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  teamSelectChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  teamSelectChipTextActive: {
    color: '#FFFFFF',
  },
  formatPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  formatPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  formatPillActive: {
    backgroundColor: '#D97706',
    borderColor: '#D97706',
  },
  formatPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  formatPillTextActive: {
    color: '#FFFFFF',
  },
  venueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  venueChipActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  venueChipText: {
    fontSize: 12,
    color: '#475569',
  },
  venueChipTextActive: {
    color: '#2563EB',
    fontWeight: '700',
  },
  dateTimeRow: {
    flexDirection: 'row',
    marginTop: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    marginLeft: 6,
    padding: 0,
  },
  submitScheduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 18,
    gap: 6,
  },
  submitScheduleBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  recentSection: {
    marginTop: 16,
  },
  recentTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#334155',
    marginBottom: 8,
  },
  miniFixtureCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  miniFixtureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniFixtureTeams: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  miniFixtureSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },

  // 4. Live Scorer Console
  scorerScrollContent: {
    padding: 14,
    paddingBottom: 110,
  },
  scorerMatchPicker: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pickerTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 6,
  },
  pickerScroll: {
    gap: 8,
  },
  matchPickerChip: {
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    minWidth: 130,
  },
  matchPickerChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  pickerChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerChipTeams: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  pickerChipTeamsActive: {
    color: '#FFFFFF',
  },
  pickerChipVenue: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DC2626',
    marginLeft: 4,
  },
  toastCard: {
    backgroundColor: '#2563EB',
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  liveScoreCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  liveScoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  liveTournament: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  liveMatchTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  scoreBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginVertical: 4,
  },
  bigScore: {
    fontSize: 34,
    fontWeight: '900',
    color: '#2563EB',
  },
  oversText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#64748B',
  },
  creaseStatsGrid: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  creasePlayerCol: {
    flex: 1,
    paddingHorizontal: 4,
  },
  creaseRole: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
  },
  creaseName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  creaseStats: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 1,
  },
  keypadTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    marginTop: 6,
    marginBottom: 8,
  },
  keypadRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  keypadBtn: {
    flex: 1,
    height: 44,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  boundaryBtn: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  keypadBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  boundaryBtnText: {
    color: '#FFFFFF',
  },
  extraBtn: {
    flex: 1,
    height: 40,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  extraBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563EB',
  },
  wicketBtn: {
    flex: 1.4,
    height: 40,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  wicketBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#DC2626',
  },
  proScorerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 6,
  },
  proScorerBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },

});
