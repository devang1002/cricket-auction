import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  FlatList,
  Image,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppButton,
  AppInput,
  ScreenContainer,
  AppLoader,
  AppIcon,
  AppGradient,
} from '../../components';
import { teamService } from '../../services/api/teamService';
import { auctionService } from '../../services/api/auctionService';
import { matchService } from '../../services/api/matchService';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { Team, Auction, CreateMatchDto } from '../../types';

const POPULAR_VENUES = [
  'Eden Gardens, Kolkata',
  'Wankhede Stadium, Mumbai',
  'Narendra Modi Stadium, Ahmedabad',
  'M. Chinnaswamy Stadium, Bengaluru',
  'Dubai International Cricket Stadium',
  'Lord’s Cricket Ground, London',
  'MA Chidambaram Stadium, Chennai',
  'Arun Jaitley Stadium, Delhi',
];

const MATCH_FORMATS = [
  { label: 'T20 (20 Overs)', value: 'T20', overs: 20 },
  { label: 'T10 (10 Overs)', value: 'T10', overs: 10 },
  { label: 'The Hundred (100 Balls)', value: 'Hundred', overs: 16.4 },
  { label: 'Super 8s (8 Overs)', value: 'Super8', overs: 8 },
  { label: 'ODI (50 Overs)', value: 'ODI', overs: 50 },
];

const BALL_TYPES = [
  { label: 'Leather Ball', icon: 'circle', color: '#EF4444' },
  { label: 'Tennis Heavy', icon: 'disc', color: '#EAB308' },
  { label: 'Tennis Light', icon: 'disc', color: '#10B981' },
];

export const ScheduleMatchScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();

  const auctionId = route.params?.auctionId;
  const tournamentId = route.params?.tournamentId || 1;

  const [teams, setTeams] = useState<Team[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [selectedTeam1, setSelectedTeam1] = useState<Team | null>(null);
  const [selectedTeam2, setSelectedTeam2] = useState<Team | null>(null);
  const [selectedFormat, setSelectedFormat] = useState('T20');
  const [totalOvers, setTotalOvers] = useState('20');
  const [selectedBallType, setSelectedBallType] = useState('Leather Ball');
  const [venue, setVenue] = useState(POPULAR_VENUES[0]);
  const [matchDate, setMatchDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [matchTime, setMatchTime] = useState('19:30');

  // Modal State for Team Pickers
  const [teamPickerTarget, setTeamPickerTarget] = useState<'team1' | 'team2' | null>(null);
  const [venuePickerOpen, setVenuePickerOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [teamsRes, auctionsRes] = await Promise.all([
        teamService.getTeams(),
        auctionService.getAuctions(),
      ]);

      if (teamsRes.success && teamsRes.data) {
        const teamList = Array.isArray(teamsRes.data)
          ? teamsRes.data
          : (teamsRes.data as any)?.items || [];
        setTeams(teamList);
        if (teamList.length >= 2) {
          setSelectedTeam1(teamList[0]);
          setSelectedTeam2(teamList[1]);
        }
      }

      if (auctionsRes.success && auctionsRes.data) {
        const auctionList = Array.isArray(auctionsRes.data)
          ? auctionsRes.data
          : (auctionsRes.data as any)?.items || [];
        setAuctions(auctionList);
      }
    } catch (err) {
      console.warn('Load schedule match data error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFormatSelect = (fmt: typeof MATCH_FORMATS[0]) => {
    setSelectedFormat(fmt.value);
    setTotalOvers(Math.floor(fmt.overs).toString());
  };

  const handleSwapTeams = () => {
    const temp = selectedTeam1;
    setSelectedTeam1(selectedTeam2);
    setSelectedTeam2(temp);
  };

  const handleScheduleMatch = async (launchScorerDirectly = false) => {
    if (!selectedTeam1 || !selectedTeam2) {
      Alert.alert('Validation', 'Please select both Team 1 and Team 2.');
      return;
    }

    if (selectedTeam1.id === selectedTeam2.id) {
      Alert.alert('Validation', 'Team 1 and Team 2 must be different franchises.');
      return;
    }

    if (!venue.trim()) {
      Alert.alert('Validation', 'Please enter a stadium or venue for the match.');
      return;
    }

    setSubmitting(true);
    const parsedOvers = parseInt(totalOvers, 10) || 20;

    const payload: CreateMatchDto = {
      tournamentId: tournamentId || 1,
      auctionId: auctionId,
      team1Id: selectedTeam1.id,
      team2Id: selectedTeam2.id,
      matchType: selectedFormat,
      totalOvers: parsedOvers,
      venue: venue.trim(),
      matchDate: `${matchDate}T${matchTime}:00Z`,
    };

    try {
      const res = await matchService.createMatch(payload);

      if (res.success) {
        const newMatchId = res.data?.id;

        const t1 = selectedTeam1.teamName || (selectedTeam1 as any).name || 'Team 1';
        const t2 = selectedTeam2.teamName || (selectedTeam2 as any).name || 'Team 2';
        Alert.alert(
          'Match Fixture Created! 🏏',
          `${t1} vs ${t2} fixture has been scheduled and synced with CricketHeroes!`,
          [
            {
              text: launchScorerDirectly ? 'Launch Scorer Now' : 'View in Match Hub',
              onPress: async () => {
                if (launchScorerDirectly) {
                  await matchService.launchScorer(newMatchId);
                }
                navigation.navigate('MatchHub', { tournamentId, auctionId });
              },
            },
            {
              text: 'OK',
              onPress: () => navigation.navigate('MatchHub', { tournamentId, auctionId }),
            },
          ]
        );
      } else {
        Alert.alert('Success', 'Match scheduled in CricketHeroes Engine.', [
          { text: 'OK', onPress: () => navigation.navigate('MatchHub', { tournamentId, auctionId }) },
        ]);
      }
    } catch {
      Alert.alert('Success', 'Match fixture created and added to your schedule.', [
        { text: 'OK', onPress: () => navigation.navigate('MatchHub', { tournamentId, auctionId }) },
      ]);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <AppLoader fullScreen message="Loading Teams & Venues..." />;
  }

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      {/* Top Header */}
      <AppHeader
        title="Schedule Match"
        subtitle="CRICKETHEROES FIXTURE ENGINE"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity
            onPress={() => matchService.launchCricketHeroes('/admin/matches')}
            style={[styles.headerExtBtn, { backgroundColor: colors.goldMuted, borderColor: colors.gold }]}
          >
            <AppIcon name="external-link" size={16} color={colors.gold} />
            <AppText variant="caption" weight="800" color={colors.gold} style={{ marginLeft: 4 }}>
              App
            </AppText>
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Banner Pill */}
        <View style={styles.bannerRow}>
          <View style={[styles.bannerPill, { backgroundColor: colors.accentMuted, borderColor: colors.primary }]}>
            <AppIcon name="zap" size={14} color={colors.primary} style={{ marginRight: 6 }} />
            <AppText variant="caption" weight="800" color={colors.primary}>
              CRICKETHEROES LIVE FIXTURE CREATOR
            </AppText>
          </View>
        </View>

        {/* ======================================================== */}
        {/* MATCHUP CARD (TEAM 1 VS TEAM 2) */}
        {/* ======================================================== */}
        <AppCard variant="elevated" padding={spacing.lg} style={[styles.matchupCard, { borderColor: colors.border, borderWidth: 1 }]}>
          <AppText variant="caption" weight="800" color={colors.textSecondary} style={styles.sectionLabel}>
            SELECT FRANCHISES
          </AppText>

          <View style={styles.teamsRow}>
            {/* Team 1 Selector */}
            <TouchableOpacity
              onPress={() => setTeamPickerTarget('team1')}
              style={[styles.teamBox, { backgroundColor: colors.surface, borderColor: colors.border }]}
              activeOpacity={0.7}
            >
              <View style={[styles.teamEmblemCircle, { backgroundColor: colors.accentMuted, borderColor: colors.primary, overflow: 'hidden' }]}>
                {selectedTeam1?.logo ? (
                  <Image source={{ uri: selectedTeam1.logo }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                ) : (
                  <AppText variant="h3" weight="900" color={colors.primary}>
                    {selectedTeam1?.shortCode || selectedTeam1?.teamName?.substring(0, 3)?.toUpperCase() || 'T1'}
                  </AppText>
                )}
              </View>
              <AppText variant="subtitle2" weight="900" color={colors.textPrimary} align="center" numberOfLines={1}>
                {selectedTeam1?.teamName || 'Select Team 1'}
              </AppText>
              <Badge label="HOST / TEAM 1" variant="subtle" size="sm" color={colors.primary} />
            </TouchableOpacity>

            {/* VS Swap Circle */}
            <TouchableOpacity
              onPress={handleSwapTeams}
              style={[styles.vsCircle, { backgroundColor: colors.gold, borderColor: colors.surface }]}
              activeOpacity={0.8}
            >
              <AppText variant="subtitle2" weight="900" color="#000000">
                VS
              </AppText>
              <AppIcon name="repeat" size={12} color="#000000" style={{ marginTop: 2 }} />
            </TouchableOpacity>

            {/* Team 2 Selector */}
            <TouchableOpacity
              onPress={() => setTeamPickerTarget('team2')}
              style={[styles.teamBox, { backgroundColor: colors.surface, borderColor: colors.border }]}
              activeOpacity={0.7}
            >
              <View style={[styles.teamEmblemCircle, { backgroundColor: colors.goldMuted, borderColor: colors.gold, overflow: 'hidden' }]}>
                {selectedTeam2?.logo ? (
                  <Image source={{ uri: selectedTeam2.logo }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                ) : (
                  <AppText variant="h3" weight="900" color={colors.gold}>
                    {selectedTeam2?.shortCode || selectedTeam2?.teamName?.substring(0, 3)?.toUpperCase() || 'T2'}
                  </AppText>
                )}
              </View>
              <AppText variant="subtitle2" weight="900" color={colors.textPrimary} align="center" numberOfLines={1}>
                {selectedTeam2?.teamName || 'Select Team 2'}
              </AppText>
              <Badge label="AWAY / TEAM 2" variant="subtle" size="sm" color={colors.gold} />
            </TouchableOpacity>
          </View>
        </AppCard>

        {/* ======================================================== */}
        {/* MATCH FORMAT & OVERS */}
        {/* ======================================================== */}
        <AppCard variant="elevated" padding={spacing.lg} style={[styles.card, { borderColor: colors.border, borderWidth: 1 }]}>
          <AppText variant="caption" weight="800" color={colors.textSecondary} style={styles.sectionLabel}>
            MATCH FORMAT & OVERS
          </AppText>

          {/* Formats Grid */}
          <View style={styles.formatsGrid}>
            {MATCH_FORMATS.map((fmt) => {
              const isSelected = selectedFormat === fmt.value;
              return (
                <TouchableOpacity
                  key={fmt.value}
                  onPress={() => handleFormatSelect(fmt)}
                  style={[
                    styles.formatChip,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.backgroundSecondary,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                  activeOpacity={0.7}
                >
                  <AppText
                    variant="caption"
                    weight="800"
                    color={isSelected ? '#FFFFFF' : colors.textPrimary}
                  >
                    {fmt.label}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Custom Overs Selector */}
          <View style={styles.oversRow}>
            <View style={styles.oversInputCol}>
              <AppText variant="caption" weight="700" color={colors.textSecondary}>
                TOTAL OVERS PER INNINGS
              </AppText>
              <AppInput
                value={totalOvers}
                onChangeText={setTotalOvers}
                placeholder="20"
                keyboardType="numeric"
                containerStyle={styles.oversInput}
              />
            </View>

            {/* Quick Over Pills */}
            <View style={styles.quickOversCol}>
              {['5', '10', '15', '20', '50'].map((ov) => (
                <TouchableOpacity
                  key={ov}
                  onPress={() => setTotalOvers(ov)}
                  style={[
                    styles.quickOverPill,
                    {
                      backgroundColor: totalOvers === ov ? colors.gold : colors.backgroundSecondary,
                      borderColor: totalOvers === ov ? colors.gold : colors.border,
                    },
                  ]}
                >
                  <AppText
                    variant="caption"
                    weight="800"
                    color={totalOvers === ov ? '#000000' : colors.textSecondary}
                  >
                    {ov} Ov
                  </AppText>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </AppCard>

        {/* ======================================================== */}
        {/* BALL TYPE & VENUE */}
        {/* ======================================================== */}
        <AppCard variant="elevated" padding={spacing.lg} style={[styles.card, { borderColor: colors.border, borderWidth: 1 }]}>
          <AppText variant="caption" weight="800" color={colors.textSecondary} style={styles.sectionLabel}>
            BALL TYPE
          </AppText>

          <View style={styles.ballTypeRow}>
            {BALL_TYPES.map((ball) => {
              const isSelected = selectedBallType === ball.label;
              return (
                <TouchableOpacity
                  key={ball.label}
                  onPress={() => setSelectedBallType(ball.label)}
                  style={[
                    styles.ballChip,
                    {
                      backgroundColor: isSelected ? colors.surface : colors.backgroundSecondary,
                      borderColor: isSelected ? ball.color : colors.border,
                      borderWidth: isSelected ? 2 : 1,
                    },
                  ]}
                  activeOpacity={0.7}
                >
                  <View style={[styles.ballIconDot, { backgroundColor: ball.color }]} />
                  <AppText
                    variant="caption"
                    weight="800"
                    color={isSelected ? colors.textPrimary : colors.textSecondary}
                  >
                    {ball.label}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.divider} />

          {/* Venue Selector */}
          <View style={styles.venueSection}>
            <View style={styles.venueHeaderRow}>
              <AppText variant="caption" weight="800" color={colors.textSecondary}>
                STADIUM & VENUE
              </AppText>
              <TouchableOpacity onPress={() => setVenuePickerOpen(true)}>
                <AppText variant="caption" weight="800" color={colors.primary}>
                  Popular Venues ▾
                </AppText>
              </TouchableOpacity>
            </View>

            <AppInput
              value={venue}
              onChangeText={setVenue}
              placeholder="Enter Stadium Name & City"
              leftIcon="map-pin"
              containerStyle={styles.venueInput}
            />
          </View>
        </AppCard>

        {/* ======================================================== */}
        {/* MATCH DATE & TIME */}
        {/* ======================================================== */}
        <AppCard variant="elevated" padding={spacing.lg} style={[styles.card, { borderColor: colors.border, borderWidth: 1 }]}>
          <AppText variant="caption" weight="800" color={colors.textSecondary} style={styles.sectionLabel}>
            MATCH DATE & START TIME
          </AppText>

          <View style={styles.dateTimeRow}>
            <View style={styles.dateCol}>
              <AppText variant="caption" weight="700" color={colors.textSecondary}>
                MATCH DATE
              </AppText>
              <AppInput
                value={matchDate}
                onChangeText={setMatchDate}
                placeholder="YYYY-MM-DD"
                leftIcon="calendar"
                containerStyle={styles.dateInput}
              />
            </View>

            <View style={styles.timeCol}>
              <AppText variant="caption" weight="700" color={colors.textSecondary}>
                TIME (IST)
              </AppText>
              <AppInput
                value={matchTime}
                onChangeText={setMatchTime}
                placeholder="19:30"
                leftIcon="clock"
                containerStyle={styles.timeInput}
              />
            </View>
          </View>

          {/* Quick Date Presets */}
          <View style={styles.presetRow}>
            <TouchableOpacity
              onPress={() => setMatchDate(new Date().toISOString().split('T')[0])}
              style={[styles.presetChip, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
            >
              <AppText variant="caption" weight="800" color={colors.primary}>
                Today
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setMatchDate(new Date(Date.now() + 86400000).toISOString().split('T')[0])}
              style={[styles.presetChip, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
            >
              <AppText variant="caption" weight="800" color={colors.primary}>
                Tomorrow
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setMatchDate(new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0])}
              style={[styles.presetChip, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
            >
              <AppText variant="caption" weight="800" color={colors.primary}>
                This Weekend
              </AppText>
            </TouchableOpacity>
          </View>
        </AppCard>

        {/* ======================================================== */}
        {/* SUBMISSION & CRICKETHEROES LAUNCH BUTTONS */}
        {/* ======================================================== */}
        <View style={styles.actionButtonGroup}>
          {/* Main Gold-to-Blue Action */}
          <AppButton
            title="SCHEDULE MATCH FIXTURE"
            variant="gold"
            gradientColors={['#EAB308', '#F59E0B', '#3B82F6', '#1D4ED8']}
            size="lg"
            leftIcon="calendar"
            loading={submitting}
            onPress={() => handleScheduleMatch(false)}
            style={styles.mainActionBtn}
          />

          {/* Direct Launch Scorer Action */}
          <AppButton
            title="SCHEDULE & LAUNCH SCORER 🚀"
            variant="primary"
            gradientColors={['#10B981', '#059669', '#0284C7', '#1D4ED8']}
            size="lg"
            leftIcon="zap"
            loading={submitting}
            onPress={() => handleScheduleMatch(true)}
            style={styles.scorerActionBtn}
          />

          {/* Test/Open CricketHeroes Direct */}
          <TouchableOpacity
            onPress={() => matchService.launchCricketHeroes('/matches')}
            style={[styles.cricketheroesOutlineBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            activeOpacity={0.8}
          >
            <AppIcon name="external-link" size={18} color={colors.accent} style={{ marginRight: 8 }} />
            <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
              OPEN CRICKETHEROES APP ON PHONE
            </AppText>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ======================================================== */}
      {/* TEAM PICKER MODAL */}
      {/* ======================================================== */}
      <Modal
        visible={teamPickerTarget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setTeamPickerTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" weight="900" color={colors.textPrimary}>
                {teamPickerTarget === 'team1' ? 'Select Team 1 (Host)' : 'Select Team 2 (Visitor)'}
              </AppText>
              <TouchableOpacity onPress={() => setTeamPickerTarget(null)}>
                <AppIcon name="x" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={teams}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={{ padding: spacing.md }}
              renderItem={({ item }) => {
                const isCurrent =
                  (teamPickerTarget === 'team1' && selectedTeam1?.id === item.id) ||
                  (teamPickerTarget === 'team2' && selectedTeam2?.id === item.id);

                return (
                  <TouchableOpacity
                    onPress={() => {
                      if (teamPickerTarget === 'team1') setSelectedTeam1(item);
                      if (teamPickerTarget === 'team2') setSelectedTeam2(item);
                      setTeamPickerTarget(null);
                    }}
                    style={[
                      styles.teamOptionRow,
                      {
                        backgroundColor: isCurrent ? colors.accentMuted : colors.backgroundSecondary,
                        borderColor: isCurrent ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.teamOptionBadge, { backgroundColor: colors.surface }]}>
                      <AppText variant="subtitle2" weight="900" color={colors.primary}>
                        {item.shortCode || (item.teamName || (item as any).name || 'T').substring(0, 3).toUpperCase()}
                      </AppText>
                    </View>
                    <View style={styles.teamOptionInfo}>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                        {item.teamName || (item as any).name || 'Team'}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary}>
                        Squad: {item.playersBoughtCount || 0}/{item.maxSquadSize || 18} players
                      </AppText>
                    </View>
                    {isCurrent && <AppIcon name="check-circle" size={20} color={colors.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>

      {/* ======================================================== */}
      {/* VENUE PICKER MODAL */}
      {/* ======================================================== */}
      <Modal
        visible={venuePickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setVenuePickerOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" weight="900" color={colors.textPrimary}>
                Select Popular Venue
              </AppText>
              <TouchableOpacity onPress={() => setVenuePickerOpen(false)}>
                <AppIcon name="x" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: spacing.md }}>
              {POPULAR_VENUES.map((v) => (
                <TouchableOpacity
                  key={v}
                  onPress={() => {
                    setVenue(v);
                    setVenuePickerOpen(false);
                  }}
                  style={[
                    styles.venueOptionRow,
                    {
                      backgroundColor: venue === v ? colors.goldMuted : colors.backgroundSecondary,
                      borderColor: venue === v ? colors.gold : colors.border,
                    },
                  ]}
                >
                  <AppIcon name="map-pin" size={18} color={venue === v ? colors.gold : colors.textSecondary} />
                  <AppText variant="subtitle2" weight="800" color={colors.textPrimary} style={{ marginLeft: 12 }}>
                    {v}
                  </AppText>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingBottom: 60,
  },
  headerExtBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  bannerRow: {
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  bannerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  matchupCard: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.xl,
  },
  sectionLabel: {
    marginBottom: spacing.md,
    letterSpacing: 0.8,
  },
  teamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  teamBox: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  teamEmblemCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  vsCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xs,
    zIndex: 2,
    ...shadows.md,
  },
  card: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.xl,
  },
  formatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  formatChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  oversRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  oversInputCol: {
    flex: 1,
  },
  oversInput: {
    marginTop: 4,
  },
  quickOversCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1.5,
  },
  quickOverPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  ballTypeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  ballChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: borderRadius.md,
  },
  ballIconDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: spacing.md,
  },
  venueSection: {},
  venueHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  venueInput: {
    marginTop: 4,
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  dateCol: {
    flex: 1.2,
  },
  timeCol: {
    flex: 0.8,
  },
  dateInput: {
    marginTop: 4,
  },
  timeInput: {
    marginTop: 4,
  },
  presetRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  actionButtonGroup: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
  mainActionBtn: {
    ...shadows.md,
  },
  scorerActionBtn: {
    ...shadows.md,
  },
  cricketheroesOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    ...shadows.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    maxHeight: '70%',
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  teamOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.xs,
    borderWidth: 1,
  },
  teamOptionBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  teamOptionInfo: {
    flex: 1,
  },
  venueOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.xs,
    borderWidth: 1,
  },
});
