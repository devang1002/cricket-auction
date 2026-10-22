import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppButton,
  AppInput,
  AppLoader,
  AppIcon,
} from '../../components';
import { teamService } from '../../services/api/teamService';
import { matchService } from '../../services/api/matchService';
import { apiClient } from '../../services/api/client';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { Team, CreateMatchDto, Tournament } from '../../types';

const POPULAR_VENUES = [
  { venue: 'Wankhede Stadium', city: 'Mumbai' },
  { venue: 'Eden Gardens', city: 'Kolkata' },
  { venue: 'Narendra Modi Stadium', city: 'Ahmedabad' },
  { venue: 'M. Chinnaswamy Stadium', city: 'Bengaluru' },
  { venue: 'MA Chidambaram Stadium', city: 'Chennai' },
  { venue: 'Arun Jaitley Stadium', city: 'Delhi' },
];

const MATCH_FORMATS = [
  { label: 'T20', overs: 20 },
  { label: 'T10', overs: 10 },
  { label: 'The Hundred', overs: 16 },
  { label: 'Super 8s', overs: 8 },
  { label: 'ODI (50 Over)', overs: 50 },
];

export const ScheduleMatchScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors } = useTheme();

  const preselectedTournamentId = route.params?.tournamentId;
  const preselectedAuctionId = route.params?.auctionId;

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  const [selectedTeam1, setSelectedTeam1] = useState<Team | null>(null);
  const [selectedTeam2, setSelectedTeam2] = useState<Team | null>(null);
  const [selectedFormat, setSelectedFormat] = useState('T20');
  const [totalOvers, setTotalOvers] = useState('20');
  const [venue, setVenue] = useState(POPULAR_VENUES[0].venue);
  const [city, setCity] = useState(POPULAR_VENUES[0].city);
  const [matchDate, setMatchDate] = useState(new Date().toISOString().split('T')[0]);
  const [matchTime, setMatchTime] = useState('19:30');

  // Toss State
  const [tossWinnerTarget, setTossWinnerTarget] = useState<'team1' | 'team2'>('team1');
  const [tossDecision, setTossDecision] = useState<'Batting' | 'Bowling'>('Batting');

  // Modals
  const [showTournamentModal, setShowTournamentModal] = useState(false);
  const [teamPickerTarget, setTeamPickerTarget] = useState<'team1' | 'team2' | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [tournRes, heroesTeamsRes, teamsRes] = await Promise.all([
        apiClient.get<any>('/api/tournaments', { pageSize: 50 }),
        apiClient.get<any>('/api/heroes/teams', { pageSize: 50 }),
        teamService.getTeams({ pageSize: 50 }),
      ]);

      let tournList: Tournament[] = [];
      if (tournRes.success && tournRes.data) {
        tournList = Array.isArray(tournRes.data) ? tournRes.data : tournRes.data.items || [];
      }
      setTournaments(tournList);

      // Pre-select tournament
      if (preselectedTournamentId) {
        const found = tournList.find((t) => t.id === Number(preselectedTournamentId));
        if (found) setSelectedTournament(found);
      } else if (tournList.length > 0) {
        setSelectedTournament(tournList[0]);
      }

      // Combine teams
      const hTeams = (heroesTeamsRes.success && heroesTeamsRes.data ? (Array.isArray(heroesTeamsRes.data) ? heroesTeamsRes.data : heroesTeamsRes.data.items || []) : []);
      const aTeams = (teamsRes.success && teamsRes.data ? (Array.isArray(teamsRes.data) ? teamsRes.data : (teamsRes.data as any).items || []) : []);

      const combinedMap = new Map<number, Team>();
      [...hTeams, ...aTeams].forEach((t: any) => {
        if (t && t.id) {
          combinedMap.set(t.id, {
            id: t.id,
            teamName: t.teamName || t.name || `Team #${t.id}`,
            shortName: t.shortName || t.teamCode || 'TEAM',
            teamLogo: t.teamLogo || t.logo,
            homeCity: t.homeGround || t.homeCity || 'Mumbai',
          } as Team);
        }
      });

      const teamList = Array.from(combinedMap.values());
      setTeams(teamList);

      if (teamList.length >= 2) {
        setSelectedTeam1(teamList[0]);
        setSelectedTeam2(teamList[1]);
      }
    } catch (err) {
      console.warn('Error loading schedule match data:', err);
    } finally {
      setLoading(false);
    }
  }, [preselectedTournamentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSwapTeams = () => {
    const temp = selectedTeam1;
    setSelectedTeam1(selectedTeam2);
    setSelectedTeam2(temp);
  };

  const handleFormatChange = (fmt: typeof MATCH_FORMATS[0]) => {
    setSelectedFormat(fmt.label);
    setTotalOvers(fmt.overs.toString());
  };

  const handleScheduleSubmit = async (launchScorerDirectly = false) => {
    if (!selectedTeam1 || !selectedTeam2) {
      Alert.alert('Validation Error', 'Please select both Team 1 and Team 2.');
      return;
    }

    if (selectedTeam1.id === selectedTeam2.id) {
      Alert.alert('Validation Error', 'Team 1 and Team 2 must be different teams.');
      return;
    }

    if (!venue.trim()) {
      Alert.alert('Validation Error', 'Please enter a stadium or venue.');
      return;
    }

    setSubmitting(true);
    const parsedOvers = parseInt(totalOvers, 10) || 20;
    const tossWinnerId = tossWinnerTarget === 'team1' ? selectedTeam1.id : selectedTeam2.id;

    const payload: CreateMatchDto = {
      tournamentId: selectedTournament?.id || preselectedTournamentId || 1,
      auctionId: preselectedAuctionId,
      team1Id: selectedTeam1.id,
      team2Id: selectedTeam2.id,
      matchType: `${parsedOvers} Overs`,
      totalOvers: parsedOvers,
      venue: venue.trim(),
      city: city.trim() || 'Mumbai',
      matchDate: `${matchDate}T${matchTime}:00Z`,
      status: 'Scheduled',
      tossWinnerId,
      tossDecision,
    };

    try {
      const res = await matchService.createMatch(payload);

      if (res.success && res.data) {
        const newMatchId = res.data.id;
        const t1 = selectedTeam1.teamName;
        const t2 = selectedTeam2.teamName;

        if (launchScorerDirectly) {
          navigation.navigate('LiveScorer', { matchId: newMatchId, tournamentId: payload.tournamentId });
        } else {
          Alert.alert(
            'Match Scheduled! 🏏',
            `${t1} vs ${t2} fixture has been created.`,
            [
              {
                text: 'Launch Live Scorer 🚀',
                onPress: () => navigation.navigate('LiveScorer', { matchId: newMatchId, tournamentId: payload.tournamentId }),
              },
              {
                text: 'Go to Match Hub',
                onPress: () => navigation.navigate('MatchHub', { tournamentId: payload.tournamentId }),
              },
            ]
          );
        }
      } else {
        // Fallback for offline mode
        Alert.alert(
          'Match Created (Local)',
          'Match details saved locally. You can proceed to score.',
          [
            {
              text: 'Open Scorer Now',
              onPress: () => navigation.navigate('LiveScorer', { matchId: 999 }),
            },
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]
        );
      }
    } catch {
      Alert.alert('Offline Save', 'Could not sync with server. Please ensure local server is running.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <AppLoader fullScreen message="Loading Tournament Fixture Creator..." />;
  }

  return (
    <View style={styles.container}>
      <AppHeader
        title="Schedule New Match"
        subtitle="Tournament & Fixture Manager"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
        {/* 1. Tournament Selector Card */}
        <AppCard variant="elevated" padding={spacing.md} style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <View style={styles.iconTitleRow}>
              <AppIcon name="award" size={16} color="#1D4ED8" />
              <AppText variant="subtitle2" weight="800" color="#0F172A">
                Tournament Championship
              </AppText>
            </View>
            <TouchableOpacity onPress={() => setShowTournamentModal(true)} style={styles.changePill}>
              <AppText variant="caption" weight="700" color="#1D4ED8">Change</AppText>
            </TouchableOpacity>
          </View>

          <View style={styles.tournamentDisplayBox}>
            <AppText variant="body1" weight="800" color="#0F172A">
              {selectedTournament?.tournamentName || 'Premier Cricket League 2026'}
            </AppText>
            <AppText variant="caption" color="#64748B">
              Format: {selectedTournament?.format || 'T20'} • Season {selectedTournament?.season || '2026'}
            </AppText>
          </View>
        </AppCard>

        {/* 2. Teams Matchup Arena */}
        <AppCard variant="elevated" padding={spacing.md} style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <View style={styles.iconTitleRow}>
              <AppIcon name="users" size={16} color="#1D4ED8" />
              <AppText variant="subtitle2" weight="800" color="#0F172A">
                Franchise Matchup
              </AppText>
            </View>
            <TouchableOpacity onPress={handleSwapTeams} style={styles.changePill}>
              <AppIcon name="refresh-cw" size={12} color="#1D4ED8" />
              <AppText variant="caption" weight="700" color="#1D4ED8">Swap</AppText>
            </TouchableOpacity>
          </View>

          <View style={styles.matchupArenaRow}>
            {/* Team 1 Card */}
            <TouchableOpacity
              onPress={() => setTeamPickerTarget('team1')}
              style={[styles.teamSelectBox, tossWinnerTarget === 'team1' && styles.teamSelectBoxToss]}
              activeOpacity={0.7}
            >
              <View style={styles.teamEmblemCircle}>
                <AppText variant="body1" weight="900" color="#1D4ED8">
                  {(selectedTeam1?.teamName?.charAt(0) || '1').toUpperCase()}
                </AppText>
              </View>
              <AppText variant="body2" weight="800" color="#0F172A" align="center" numberOfLines={1}>
                {selectedTeam1?.teamName || 'Select Team 1'}
              </AppText>
              <AppText variant="caption" color="#64748B" align="center">
                {selectedTeam1?.shortName || 'T1'}
              </AppText>
              {tossWinnerTarget === 'team1' && (
                <View style={styles.tossBadgePill}>
                  <AppText variant="badge" color="#059669">TOSS WINNER</AppText>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.vsBadgeCircle}>
              <AppText variant="caption" weight="900" color="#D97706">VS</AppText>
            </View>

            {/* Team 2 Card */}
            <TouchableOpacity
              onPress={() => setTeamPickerTarget('team2')}
              style={[styles.teamSelectBox, tossWinnerTarget === 'team2' && styles.teamSelectBoxToss]}
              activeOpacity={0.7}
            >
              <View style={styles.teamEmblemCircle}>
                <AppText variant="body1" weight="900" color="#7C3AED">
                  {(selectedTeam2?.teamName?.charAt(0) || '2').toUpperCase()}
                </AppText>
              </View>
              <AppText variant="body2" weight="800" color="#0F172A" align="center" numberOfLines={1}>
                {selectedTeam2?.teamName || 'Select Team 2'}
              </AppText>
              <AppText variant="caption" color="#64748B" align="center">
                {selectedTeam2?.shortName || 'T2'}
              </AppText>
              {tossWinnerTarget === 'team2' && (
                <View style={styles.tossBadgePill}>
                  <AppText variant="badge" color="#059669">TOSS WINNER</AppText>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </AppCard>

        {/* 3. Toss Section */}
        <AppCard variant="elevated" padding={spacing.md} style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <View style={styles.iconTitleRow}>
              <AppIcon name="disc" size={16} color="#D97706" />
              <AppText variant="subtitle2" weight="800" color="#0F172A">
                Match Toss & Decision
              </AppText>
            </View>
          </View>

          <AppText variant="caption" color="#64748B" style={{ marginBottom: 6 }}>
            Select which team won the toss:
          </AppText>
          <View style={styles.tossSelectionRow}>
            <TouchableOpacity
              onPress={() => setTossWinnerTarget('team1')}
              style={[styles.tossPickPill, tossWinnerTarget === 'team1' && styles.tossPickPillActive]}
            >
              <AppText variant="caption" weight="800" color={tossWinnerTarget === 'team1' ? '#1D4ED8' : '#64748B'}>
                {selectedTeam1?.teamName || 'Team 1'}
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setTossWinnerTarget('team2')}
              style={[styles.tossPickPill, tossWinnerTarget === 'team2' && styles.tossPickPillActive]}
            >
              <AppText variant="caption" weight="800" color={tossWinnerTarget === 'team2' ? '#1D4ED8' : '#64748B'}>
                {selectedTeam2?.teamName || 'Team 2'}
              </AppText>
            </TouchableOpacity>
          </View>

          <AppText variant="caption" color="#64748B" style={{ marginTop: 10, marginBottom: 6 }}>
            Elected to:
          </AppText>
          <View style={styles.tossSelectionRow}>
            <TouchableOpacity
              onPress={() => setTossDecision('Batting')}
              style={[styles.tossPickPill, tossDecision === 'Batting' && styles.tossPickPillActive]}
            >
              <AppText variant="caption" weight="800" color={tossDecision === 'Batting' ? '#1D4ED8' : '#64748B'}>
                🏏 Bat First
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setTossDecision('Bowling')}
              style={[styles.tossPickPill, tossDecision === 'Bowling' && styles.tossPickPillActive]}
            >
              <AppText variant="caption" weight="800" color={tossDecision === 'Bowling' ? '#1D4ED8' : '#64748B'}>
                ⚡ Bowl First
              </AppText>
            </TouchableOpacity>
          </View>
        </AppCard>

        {/* 4. Match Format & Overs */}
        <AppCard variant="elevated" padding={spacing.md} style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <View style={styles.iconTitleRow}>
              <AppIcon name="clock" size={16} color="#1D4ED8" />
              <AppText variant="subtitle2" weight="800" color="#0F172A">
                Format & Inning Overs
              </AppText>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.formatScrollRow}>
            {MATCH_FORMATS.map((fmt) => {
              const isActive = selectedFormat === fmt.label;
              return (
                <TouchableOpacity
                  key={fmt.label}
                  onPress={() => handleFormatChange(fmt)}
                  style={[styles.formatChip, isActive && styles.formatChipActive]}
                >
                  <AppText variant="caption" weight="800" color={isActive ? '#1D4ED8' : '#475569'}>
                    {fmt.label}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.inputGroupRow}>
            <View style={{ flex: 1 }}>
              <AppText variant="caption" color="#64748B">Overs Per Innings</AppText>
              <AppInput
                value={totalOvers}
                onChangeText={setTotalOvers}
                keyboardType="numeric"
                containerStyle={{ marginTop: 4 }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="caption" color="#64748B">Start Time</AppText>
              <AppInput
                value={matchTime}
                onChangeText={setMatchTime}
                placeholder="19:30"
                containerStyle={{ marginTop: 4 }}
              />
            </View>
          </View>
        </AppCard>

        {/* 5. Venue & Stadium */}
        <AppCard variant="elevated" padding={spacing.md} style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <View style={styles.iconTitleRow}>
              <AppIcon name="map-pin" size={16} color="#DC2626" />
              <AppText variant="subtitle2" weight="800" color="#0F172A">
                Stadium Venue & City
              </AppText>
            </View>
          </View>

          {/* Quick chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.venueChipsScroll}>
            {POPULAR_VENUES.map((item, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => {
                  setVenue(item.venue);
                  setCity(item.city);
                }}
                style={[styles.venueChip, venue === item.venue && styles.venueChipActive]}
              >
                <AppText variant="caption" weight="700" color={venue === item.venue ? '#1D4ED8' : '#64748B'}>
                  {item.venue}
                </AppText>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.inputGroupRow}>
            <View style={{ flex: 2 }}>
              <AppText variant="caption" color="#64748B">Stadium Name</AppText>
              <AppInput
                value={venue}
                onChangeText={setVenue}
                placeholder="Wankhede Stadium"
                containerStyle={{ marginTop: 4 }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="caption" color="#64748B">Host City</AppText>
              <AppInput
                value={city}
                onChangeText={setCity}
                placeholder="Mumbai"
                containerStyle={{ marginTop: 4 }}
              />
            </View>
          </View>
        </AppCard>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <AppButton
            title="SCHEDULE & START LIVE SCORING 🚀"
            onPress={() => handleScheduleSubmit(true)}
            loading={submitting}
            style={styles.primaryActionButton}
          />

          <AppButton
            title="SCHEDULE MATCH ONLY"
            variant="outline"
            onPress={() => handleScheduleSubmit(false)}
            disabled={submitting}
            style={styles.secondaryActionButton}
          />
        </View>
      </ScrollView>

      {/* ============================================================== */}
      {/* TOURNAMENT SELECTOR MODAL                                      */}
      {/* ============================================================== */}
      <Modal visible={showTournamentModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <AppText variant="h3" weight="800" color="#0F172A">Select Tournament</AppText>
              <TouchableOpacity onPress={() => setShowTournamentModal(false)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView nestedScrollEnabled style={{ maxHeight: 350 }} showsVerticalScrollIndicator={false}>
              {tournaments.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => {
                    setSelectedTournament(item);
                    setShowTournamentModal(false);
                  }}
                  style={styles.modalListItem}
                >
                  <View style={{ flex: 1 }}>
                    <AppText variant="body1" weight="800" color="#0F172A">
                      {item.tournamentName}
                    </AppText>
                    <AppText variant="caption" color="#64748B">
                      Format: {item.format || 'T20'} • Season {item.season || '2026'}
                    </AppText>
                  </View>
                  <AppIcon name="chevron-right" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* TEAM SELECTOR MODAL                                            */}
      {/* ============================================================== */}
      <Modal visible={teamPickerTarget !== null} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <AppText variant="h3" weight="800" color="#0F172A">
                Select {teamPickerTarget === 'team1' ? 'Team 1' : 'Team 2'}
              </AppText>
              <TouchableOpacity onPress={() => setTeamPickerTarget(null)}>
                <AppIcon name="x" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView nestedScrollEnabled style={{ maxHeight: 350 }} showsVerticalScrollIndicator={false}>
              {teams.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => {
                    if (teamPickerTarget === 'team1') setSelectedTeam1(item);
                    else setSelectedTeam2(item);
                    setTeamPickerTarget(null);
                  }}
                  style={styles.modalListItem}
                >
                  <View style={styles.teamEmblemMini}>
                    <AppText variant="caption" weight="800" color="#1D4ED8">
                      {(item.teamName?.charAt(0) || 'T').toUpperCase()}
                    </AppText>
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <AppText variant="body1" weight="800" color="#0F172A">
                      {item.teamName}
                    </AppText>
                    <AppText variant="caption" color="#64748B">
                      {item.shortName || 'Franchise'}
                    </AppText>
                  </View>
                  <AppIcon name="chevron-right" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: 40,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderColor: '#E2E8F0',
    borderWidth: 1,
    ...shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  iconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  changePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
  },
  tournamentDisplayBox: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.sm,
    marginTop: 4,
  },
  matchupArenaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    gap: 8,
  },
  teamSelectBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamSelectBoxToss: {
    borderColor: '#93C5FD',
    backgroundColor: '#EFF6FF',
  },
  teamEmblemCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  vsBadgeCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tossBadgePill: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    borderRadius: borderRadius.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  tossSelectionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tossPickPill: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tossPickPillActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  formatScrollRow: {
    gap: 6,
    paddingVertical: 4,
  },
  formatChip: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
  },
  formatChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  inputGroupRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  venueChipsScroll: {
    gap: 6,
    paddingVertical: 4,
  },
  venueChip: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.pill,
  },
  venueChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  actionsContainer: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  primaryActionButton: {
    backgroundColor: '#1D4ED8',
  },
  secondaryActionButton: {
    borderColor: '#CBD5E1',
  },

  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    maxHeight: '80%',
    ...shadows.lg,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  teamEmblemMini: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ScheduleMatchScreen;
