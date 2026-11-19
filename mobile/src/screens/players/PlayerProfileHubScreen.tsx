import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Modal,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ScreenContainer,
  AppHeader,
  AppIcon,
  AppButton,
} from '../../components';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { useDialog } from '../../store/DialogContext';
import { playerService } from '../../services/api/playerService';
import { teamService } from '../../services/api/teamService';
import { matchService } from '../../services/api/matchService';
import { MatchFixture, LiveMatchState } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

const AVATAR_PRESETS = [
  { label: 'Pro Batter', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150' },
  { label: 'Pace Bowler', url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150' },
  { label: 'All Rounder', url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150' },
  { label: 'Wicket Keeper', url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150' },
];

interface PlayerProfileHubScreenProps {
  hideBack?: boolean;
}

export const PlayerProfileHubScreen: React.FC<PlayerProfileHubScreenProps> = ({ hideBack = false }) => {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const { showSuccess, showError } = useDialog();

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [player, setPlayer] = useState<any | null>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [signedTeam, setSignedTeam] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'live-match' | 'my-team' | 'nominations' | 'career'>('live-match');

  // Live Match State
  const [liveMatches, setLiveMatches] = useState<MatchFixture[]>([]);
  const [selectedLiveMatch, setSelectedLiveMatch] = useState<MatchFixture | null>(null);
  const [liveMatchState, setLiveMatchState] = useState<LiveMatchState | null>(null);

  // Edit Profile Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    displayName: '',
    profileImage: '',
    playerType: 3,
    battingStyle: 1,
    bowlingStyle: 1,
    isWicketKeeper: false,
    country: 'India',
    nationality: 'Indian',
    biography: '',
  });

  const loadPlayerData = useCallback(async () => {
    try {
      setLoading(true);
      const searchTerm = user?.fullName || user?.username || '';
      const pagedRes = await playerService.getPlayers({ search: searchTerm, pageSize: 50 });

      let playerList: any[] = [];
      if (pagedRes.success && pagedRes.data) {
        playerList = Array.isArray(pagedRes.data) ? pagedRes.data : (pagedRes.data as any).items || [];
      }

      const lowerSearch = searchTerm.trim().toLowerCase();
      const foundPlayer = (lowerSearch
        ? playerList.find((p: any) =>
            (p.displayName && p.displayName.toLowerCase() === lowerSearch) ||
            (`${p.firstName || ''} ${p.lastName || ''}`.trim().toLowerCase() === lowerSearch)
          )
        : null) || playerList[0] || null;

      if (foundPlayer) {
        const detailedRes = await playerService.getPlayerById(foundPlayer.id);
        const detailed = detailedRes.success && detailedRes.data ? detailedRes.data : foundPlayer;
        setPlayer(detailed);

        // Fetch user nominations
        const regsRes = await playerService.getRegistrations();
        if (regsRes.success && regsRes.data) {
          const allRegs = Array.isArray(regsRes.data) ? regsRes.data : (regsRes.data as any).items || [];
          const userRegs = allRegs.filter((r: any) => r.playerId === foundPlayer.id || r.playerName === detailed.displayName);
          setRegistrations(userRegs);
        }

        // Check if player is part of any signed team squad
        const teamsRes = await teamService.getTeams({ pageSize: 50 });
        if (teamsRes.success && teamsRes.data) {
          const allTeams = Array.isArray(teamsRes.data) ? teamsRes.data : (teamsRes.data as any).items || [];
          for (const t of allTeams) {
            try {
              const sqRes = await teamService.getTeamSquad(t.id);
              if (sqRes.success && sqRes.data) {
                const sq = Array.isArray(sqRes.data) ? sqRes.data : [];
                const match = sq.find((m: any) =>
                  (m.playerId && m.playerId === foundPlayer.id) ||
                  (m.playerName && detailed.displayName && m.playerName.toLowerCase() === detailed.displayName.toLowerCase())
                );
                if (match) {
                  setSignedTeam({
                    team: t,
                    squad: sq,
                    boughtPrice: match.boughtPrice || (match as any).soldPrice || 0,
                  });
                  break;
                }
              }
            } catch {
              // ignore squad error
            }
          }
        }
        // Fetch matches for Live Match Tab
        try {
          const matchesRes = await matchService.getMatches({ pageSize: 50 });
          if (matchesRes.success && matchesRes.data) {
            const allM = Array.isArray(matchesRes.data) ? matchesRes.data : (matchesRes.data as any).items || [];
            setLiveMatches(allM);
            const liveOne = allM.find((m: MatchFixture) => m.status === 'Live' || m.isLive) || allM[0] || null;
            setSelectedLiveMatch(liveOne);
            if (liveOne?.id) {
              const liveStateRes = await matchService.getLiveState(liveOne.id);
              if (liveStateRes.success && liveStateRes.data) {
                setLiveMatchState(liveStateRes.data);
              }
            }
          }
        } catch {
          // ignore matches error
        }
      }
    } catch (err) {
      console.warn('Error loading player hub:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadPlayerData();
  }, [loadPlayerData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadPlayerData();
  };

  const handleOpenEdit = () => {
    const parts = (player?.displayName || user?.fullName || '').split(' ');
    const fName = player?.firstName || parts[0] || '';
    const lName = player?.lastName || parts.slice(1).join(' ') || '';

    setFormData({
      firstName: fName,
      lastName: lName,
      displayName: player?.displayName || user?.fullName || '',
      profileImage: player?.profileImage || user?.avatarUrl || AVATAR_PRESETS[0].url,
      playerType: player?.playerType || 3,
      battingStyle: player?.battingStyle || 1,
      bowlingStyle: player?.bowlingStyle || 1,
      isWicketKeeper: Boolean(player?.isWicketKeeper),
      country: player?.country || 'India',
      nationality: player?.nationality || 'Indian',
      biography: player?.biography || '',
    });
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = async () => {
    try {
      setIsSaving(true);
      const payload: any = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        displayName: `${formData.firstName} ${formData.lastName}`.trim() || formData.displayName || user?.fullName || 'Player',
        profileImage: formData.profileImage,
        playerType: Number(formData.playerType),
        battingStyle: Number(formData.battingStyle),
        bowlingStyle: Number(formData.bowlingStyle),
        isWicketKeeper: formData.isWicketKeeper,
        country: formData.country,
        nationality: formData.nationality,
        biography: formData.biography,
        isActive: true,
      };

      const targetId = player?.id;
      let res;
      if (targetId) {
        res = await playerService.updatePlayer(targetId, payload);
      } else {
        res = await playerService.createPlayer(payload);
      }

      if (res.success) {
        showSuccess('Profile updated successfully!', 'Saved');
        setIsEditModalOpen(false);
        loadPlayerData();
      } else {
        showError(res.message || 'Failed to update profile');
      }
    } catch (err: any) {
      showError(err?.message || 'Network error saving profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScreenContainer
      scrollable={false}
      safeAreaTop={false}
      padding={0}
      backgroundColor={colors.background}
    >
      <AppHeader
        title="Player Profile Hub"
        showBack={!hideBack && navigation.canGoBack()}
        onBack={() => navigation.goBack()}
      />

      {/* Hero Profile Header */}
      <View style={[styles.profileHero, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.profileHeroRow}>
          <Image
            source={{ uri: player?.profileImage || user?.avatarUrl || AVATAR_PRESETS[0].url }}
            style={styles.heroAvatar}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <View style={styles.heroNameRow}>
              <Text style={[styles.heroName, { color: colors.textPrimary }]}>
                {player?.displayName || user?.fullName || 'Player'}
              </Text>
              <View style={styles.verifiedBadge}>
                <AppIcon name="check" size={10} color="#059669" />
                <Text style={styles.verifiedText}>PRO</Text>
              </View>
            </View>
            <Text style={[styles.heroRole, { color: colors.primary }]}>
              {formatPlayerType(player?.playerType || 3)} • {player?.country || 'India'}
            </Text>
            <Text style={[styles.heroSub, { color: colors.textMuted }]}>
              {player?.battingStyle === 2 ? 'Left-hand bat' : 'Right-hand bat'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.editBtn, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}
            onPress={handleOpenEdit}
          >
            <AppIcon name="edit" size={14} color={colors.primary} />
            <Text style={[styles.editBtnText, { color: colors.primary }]}>Edit</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Segmented Tab Navigation */}
      <View style={[styles.tabBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'live-match' && [styles.tabItemActive, { borderBottomColor: colors.primary }]]}
          onPress={() => setActiveTab('live-match')}
        >
          <AppIcon name="zap" size={16} color={activeTab === 'live-match' ? '#DC2626' : colors.textMuted} />
          <Text style={[styles.tabText, { color: activeTab === 'live-match' ? colors.primary : colors.textSecondary }]}>
            Live Match
          </Text>
          {liveMatches.some((m) => m.status === 'Live' || m.isLive) && (
            <View style={[styles.badgePill, { backgroundColor: '#FEE2E2' }]}>
              <Text style={[styles.badgeText, { color: '#DC2626' }]}>LIVE</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'my-team' && [styles.tabItemActive, { borderBottomColor: colors.primary }]]}
          onPress={() => setActiveTab('my-team')}
        >
          <AppIcon name="shield" size={16} color={activeTab === 'my-team' ? colors.primary : colors.textMuted} />
          <Text style={[styles.tabText, { color: activeTab === 'my-team' ? colors.primary : colors.textSecondary }]}>
            My Team Squad
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'nominations' && [styles.tabItemActive, { borderBottomColor: colors.primary }]]}
          onPress={() => setActiveTab('nominations')}
        >
          <AppIcon name="award" size={16} color={activeTab === 'nominations' ? colors.primary : colors.textMuted} />
          <Text style={[styles.tabText, { color: activeTab === 'nominations' ? colors.primary : colors.textSecondary }]}>
            Nominations
          </Text>
          {registrations.length > 0 && (
            <View style={[styles.badgePill, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.badgeText, { color: colors.primary }]}>{registrations.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'career' && [styles.tabItemActive, { borderBottomColor: colors.primary }]]}
          onPress={() => setActiveTab('career')}
        >
          <AppIcon name="activity" size={16} color={activeTab === 'career' ? colors.primary : colors.textMuted} />
          <Text style={[styles.tabText, { color: activeTab === 'career' ? colors.primary : colors.textSecondary }]}>
            Bio & Stats
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loaderText, { color: colors.textSecondary }]}>Loading profile hub...</Text>
          </View>
        ) : activeTab === 'live-match' ? (
          /* TAB 0: LIVE MATCH SCOREBOARD */
          <View style={styles.tabContent}>
            {selectedLiveMatch ? (
              <View>
                {/* Hero Live Scorecard Card */}
                <TouchableOpacity
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: (selectedLiveMatch.status === 'Live' || selectedLiveMatch.isLive) ? '#EF4444' : colors.border,
                      borderWidth: (selectedLiveMatch.status === 'Live' || selectedLiveMatch.isLive) ? 1.5 : 1,
                    },
                  ]}
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate('MatchDetail', { matchId: selectedLiveMatch.id, initialTab: 'Live' })}
                >
                  {/* Status Banner */}
                  <View style={styles.matchCardTopRow}>
                    <View style={styles.matchTypePill}>
                      <Text style={styles.matchTypeText}>{selectedLiveMatch.tournamentName || selectedLiveMatch.matchType || 'Match'}</Text>
                    </View>
                    {(selectedLiveMatch.status === 'Live' || selectedLiveMatch.isLive) ? (
                      <View style={styles.liveChip}>
                        <View style={styles.liveChipDot} />
                        <Text style={styles.liveChipText}>LIVE</Text>
                      </View>
                    ) : (
                      <View style={[styles.statusPill, { backgroundColor: '#F1F5F9' }]}>
                        <Text style={[styles.statusPillText, { color: '#64748B' }]}>{selectedLiveMatch.status}</Text>
                      </View>
                    )}
                  </View>

                  {/* Team 1 Row */}
                  <View style={styles.teamScoreRow}>
                    <View style={styles.teamLeftCol}>
                      {selectedLiveMatch.team1Logo ? (
                        <Image source={{ uri: selectedLiveMatch.team1Logo }} style={styles.matchTeamLogo} />
                      ) : (
                        <View style={[styles.matchTeamLogoPlaceholder, { backgroundColor: '#EFF6FF' }]}>
                          <Text style={{ fontWeight: '800', color: '#2563EB', fontSize: 13 }}>
                            {(selectedLiveMatch.team1ShortCode || selectedLiveMatch.team1Name || 'T1').substring(0, 3).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <Text style={[styles.matchTeamName, { color: colors.textPrimary }]} numberOfLines={1}>
                        {selectedLiveMatch.team1Name}
                      </Text>
                    </View>
                    <Text style={[styles.matchTeamScore, { color: colors.textPrimary }]}>
                      {liveMatchState && liveMatchState.battingTeamName === selectedLiveMatch.team1Name
                        ? `${liveMatchState.totalRuns}/${liveMatchState.wickets} (${liveMatchState.overs.toFixed(1)})`
                        : (selectedLiveMatch.team1Score !== undefined ? `${selectedLiveMatch.team1Score}/${selectedLiveMatch.team1Wickets ?? 0} (${selectedLiveMatch.team1Overs ?? 0})` : 'Yet to bat')}
                    </Text>
                  </View>

                  {/* Team 2 Row */}
                  <View style={styles.teamScoreRow}>
                    <View style={styles.teamLeftCol}>
                      {selectedLiveMatch.team2Logo ? (
                        <Image source={{ uri: selectedLiveMatch.team2Logo }} style={styles.matchTeamLogo} />
                      ) : (
                        <View style={[styles.matchTeamLogoPlaceholder, { backgroundColor: '#FEF2F2' }]}>
                          <Text style={{ fontWeight: '800', color: '#DC2626', fontSize: 13 }}>
                            {(selectedLiveMatch.team2ShortCode || selectedLiveMatch.team2Name || 'T2').substring(0, 3).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <Text style={[styles.matchTeamName, { color: colors.textPrimary }]} numberOfLines={1}>
                        {selectedLiveMatch.team2Name}
                      </Text>
                    </View>
                    <Text style={[styles.matchTeamScore, { color: colors.textPrimary }]}>
                      {liveMatchState && liveMatchState.battingTeamName === selectedLiveMatch.team2Name
                        ? `${liveMatchState.totalRuns}/${liveMatchState.wickets} (${liveMatchState.overs.toFixed(1)})`
                        : (selectedLiveMatch.team2Score !== undefined ? `${selectedLiveMatch.team2Score}/${selectedLiveMatch.team2Wickets ?? 0} (${selectedLiveMatch.team2Overs ?? 0})` : 'Yet to bat')}
                    </Text>
                  </View>

                  {/* Summary / Venue */}
                  <Text style={[styles.matchVenueText, { color: colors.textSecondary }]}>
                    {liveMatchState?.statusSummary || selectedLiveMatch.resultSummary || `📍 ${selectedLiveMatch.venue || 'Stadium'}`}
                  </Text>

                  {/* Live Crease Batsmen / Bowler */}
                  {(liveMatchState?.striker || liveMatchState?.currentBowler) && (
                    <View style={[styles.creaseMiniBox, { backgroundColor: colors.backgroundSecondary || '#F8FAFC' }]}>
                      {liveMatchState.striker && (
                        <Text style={[styles.creaseText, { color: colors.textPrimary }]}>
                          🏏 <Text style={{ fontWeight: '800' }}>{liveMatchState.striker.playerName}:</Text> {liveMatchState.striker.runs}* ({liveMatchState.striker.balls})
                        </Text>
                      )}
                      {liveMatchState.currentBowler && (
                        <Text style={[styles.creaseText, { color: colors.textPrimary, marginTop: 4 }]}>
                          🎯 <Text style={{ fontWeight: '800' }}>{liveMatchState.currentBowler.playerName}:</Text> {liveMatchState.currentBowler.wickets}/{liveMatchState.currentBowler.runsConceded} ({liveMatchState.currentBowler.overs} ov)
                        </Text>
                      )}
                    </View>
                  )}

                  {/* CTA Full Scoreboard Button */}
                  <View style={{ marginTop: 12, flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      style={[styles.fullScorecardBtn, { backgroundColor: '#2563EB' }]}
                      onPress={() => navigation.navigate('MatchDetail', { matchId: selectedLiveMatch.id, initialTab: 'Live' })}
                    >
                      <AppIcon name="activity" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.fullScorecardBtnText}>OPEN FULL LIVE SCOREBOARD ↗</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>

                {/* Other Matches Carousel / List if multiple */}
                {liveMatches.length > 1 && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={[styles.squadHeading, { color: colors.textPrimary, marginBottom: 8 }]}>All Matches</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                      {liveMatches.map((m) => {
                        const isSelected = selectedLiveMatch?.id === m.id;
                        return (
                          <TouchableOpacity
                            key={m.id}
                            style={[
                              styles.miniMatchCard,
                              { backgroundColor: colors.surface, borderColor: isSelected ? colors.primary : colors.border },
                              isSelected && { borderWidth: 2 },
                            ]}
                            onPress={() => {
                              setSelectedLiveMatch(m);
                              matchService.getLiveState(m.id).then((res) => {
                                if (res.success && res.data) setLiveMatchState(res.data);
                              }).catch(() => {});
                            }}
                          >
                            <Text style={[styles.miniMatchTeams, { color: colors.textPrimary }]} numberOfLines={1}>
                              {m.team1ShortCode || m.team1Name?.substring(0, 3)} vs {m.team2ShortCode || m.team2Name?.substring(0, 3)}
                            </Text>
                            <Text style={[styles.miniMatchStatus, { color: (m.status === 'Live' || m.isLive) ? '#DC2626' : colors.textSecondary }]}>
                              {(m.status === 'Live' || m.isLive) ? '🔴 LIVE' : m.status}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}
              </View>
            ) : (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <AppIcon name="calendar" size={32} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary, marginTop: 8 }]}>No Matches Scheduled</Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  Live matches and scores will appear here when fixtures start.
                </Text>
              </View>
            )}
          </View>
        ) : activeTab === 'my-team' ? (
          /* TAB 1: MY TEAM SQUAD */
          <View style={styles.tabContent}>
            {signedTeam ? (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.signedTeamHeader}>
                  <Image source={{ uri: signedTeam.team?.logo || AVATAR_PRESETS[1].url }} style={styles.teamLogo} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.teamName, { color: colors.textPrimary }]}>{signedTeam.team?.teamName}</Text>
                    <Text style={[styles.contractValue, { color: '#059669' }]}>
                      Contract: {formatCurrency(signedTeam.boughtPrice)}
                    </Text>
                  </View>
                  <View style={styles.signedBadge}>
                    <Text style={styles.signedBadgeText}>SIGNED</Text>
                  </View>
                </View>

                <Text style={[styles.squadHeading, { color: colors.textPrimary }]}>Squad Members</Text>
                <View style={styles.squadList}>
                  {signedTeam.squad?.map((member: any, i: number) => (
                    <View key={i} style={[styles.squadMemberRow, { borderTopColor: colors.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.squadMemberName, { color: colors.textPrimary }]}>{member.playerName}</Text>
                        <Text style={[styles.squadMemberRole, { color: colors.textMuted }]}>{formatPlayerType(member.playerType)}</Text>
                      </View>
                      <Text style={[styles.squadMemberPrice, { color: colors.textSecondary }]}>
                        {formatCurrency(member.boughtPrice || 0)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <AppIcon name="shield" size={40} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Free Agent / Undrafted</Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  You have not been signed by a franchise team yet. Nominate your profile for upcoming leagues to enter the auction pool.
                </Text>
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                  onPress={() => navigation.navigate('PlayerRegistration')}
                >
                  <AppIcon name="user-plus" size={16} color="#FFFFFF" />
                  <Text style={styles.actionBtnText}>Nominate for Tournaments</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : activeTab === 'nominations' ? (
          /* TAB 2: NOMINATIONS TRACKER */
          <View style={styles.tabContent}>
            {registrations.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <AppIcon name="award" size={40} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Active Nominations</Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  You haven't submitted any draft nominations for active tournaments.
                </Text>
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                  onPress={() => navigation.navigate('PlayerRegistration')}
                >
                  <AppIcon name="user-plus" size={16} color="#FFFFFF" />
                  <Text style={styles.actionBtnText}>Submit Nomination</Text>
                </TouchableOpacity>
              </View>
            ) : (
              registrations.map((reg, idx) => (
                <View key={idx} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.regHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.regLeagueName, { color: colors.textPrimary }]}>
                        {reg.auctionTitle || reg.seasonName || `Tournament #${reg.auctionId || reg.seasonId}`}
                      </Text>
                      <Text style={[styles.regSub, { color: colors.textMuted }]}>
                        Base Price: {formatCurrency(reg.basePrice || 20000000)}
                      </Text>
                    </View>
                    <View style={[
                      styles.statusPill,
                      { backgroundColor: reg.isApproved || reg.registrationStatus === 1 ? '#ECFDF5' : '#FEF3C7' }
                    ]}>
                      <Text style={[
                        styles.statusPillText,
                        { color: reg.isApproved || reg.registrationStatus === 1 ? '#059669' : '#D97706' }
                      ]}>
                        {reg.isApproved || reg.registrationStatus === 1 ? 'Approved' : 'Pending Review'}
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        ) : (
          /* TAB 3: CAREER BIO & STATS */
          <View style={styles.tabContent}>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.bioHeading, { color: colors.textPrimary }]}>Player Biography</Text>
              <Text style={[styles.bioBody, { color: colors.textSecondary }]}>
                {player?.biography || 'No biography written yet. Tap Edit in the top right to share your cricket journey, achievements, and accolades.'}
              </Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.bioHeading, { color: colors.textPrimary }]}>Playing Attributes</Text>
              <View style={styles.attrGrid}>
                <View style={styles.attrCol}>
                  <Text style={[styles.attrLabel, { color: colors.textMuted }]}>ROLE</Text>
                  <Text style={[styles.attrVal, { color: colors.textPrimary }]}>{formatPlayerType(player?.playerType || 3)}</Text>
                </View>
                <View style={styles.attrCol}>
                  <Text style={[styles.attrLabel, { color: colors.textMuted }]}>BATTING</Text>
                  <Text style={[styles.attrVal, { color: colors.textPrimary }]}>{player?.battingStyle === 2 ? 'Left Hand' : 'Right Hand'}</Text>
                </View>
                <View style={styles.attrCol}>
                  <Text style={[styles.attrLabel, { color: colors.textMuted }]}>BOWLING</Text>
                  <Text style={[styles.attrVal, { color: colors.textPrimary }]}>{player?.bowlingStyle === 2 ? 'Left Arm' : 'Right Arm'}</Text>
                </View>
                <View style={styles.attrCol}>
                  <Text style={[styles.attrLabel, { color: colors.textMuted }]}>WICKET KEEPER</Text>
                  <Text style={[styles.attrVal, { color: colors.textPrimary }]}>{player?.isWicketKeeper ? 'Yes' : 'No'}</Text>
                </View>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={isEditModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsEditModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Edit Player Profile</Text>
              <TouchableOpacity onPress={() => setIsEditModalOpen(false)}>
                <AppIcon name="x" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Display Name</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                value={formData.displayName}
                onChangeText={(v) => setFormData(p => ({ ...p, displayName: v }))}
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Biography & Accolades</Text>
              <TextInput
                style={[styles.inputMulti, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                multiline
                numberOfLines={3}
                placeholder="Share your cricket background..."
                placeholderTextColor={colors.textMuted}
                value={formData.biography}
                onChangeText={(v) => setFormData(p => ({ ...p, biography: v }))}
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Profile Avatar Preset</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.avatarRow}>
                {AVATAR_PRESETS.map((item, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => setFormData(p => ({ ...p, profileImage: item.url }))}
                    style={[
                      styles.avatarThumbWrapper,
                      formData.profileImage === item.url && { borderColor: colors.primary, borderWidth: 2 },
                    ]}
                  >
                    <Image source={{ uri: item.url }} style={styles.avatarThumb} />
                    <Text style={[styles.avatarThumbText, { color: colors.textSecondary }]}>{item.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.btnCancel, { borderColor: colors.border }]}
                onPress={() => setIsEditModalOpen(false)}
              >
                <Text style={[styles.btnCancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnConfirm, { backgroundColor: colors.primary }]}
                onPress={handleSaveProfile}
                disabled={isSaving}
              >
                {isSaving ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.btnConfirmText}>Save Profile</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  profileHero: {
    padding: spacing.md,
    borderBottomWidth: 1,
  },
  profileHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroAvatar: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.round,
  },
  heroNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  heroName: {
    fontSize: 17,
    fontWeight: '800',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  verifiedText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#059669',
  },
  heroRole: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroSub: {
    fontSize: 11,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  editBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: 4,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgePill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    marginLeft: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  tabContent: {
    gap: spacing.md,
  },
  loaderBox: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  loaderText: {
    fontSize: 13,
  },
  card: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  signedTeamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  teamLogo: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.round,
  },
  teamName: {
    fontSize: 15,
    fontWeight: '800',
  },
  contractValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  signedBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  signedBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
  },
  squadHeading: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: spacing.sm,
  },
  squadList: {
    marginTop: 4,
  },
  squadMemberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
  },
  squadMemberName: {
    fontSize: 13,
    fontWeight: '600',
  },
  squadMemberRole: {
    fontSize: 11,
  },
  squadMemberPrice: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    padding: spacing.xl,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.sm,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  regHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  regLeagueName: {
    fontSize: 14,
    fontWeight: '700',
  },
  regSub: {
    fontSize: 12,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.round,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  bioHeading: {
    fontSize: 14,
    fontWeight: '800',
  },
  bioBody: {
    fontSize: 13,
    lineHeight: 18,
  },
  attrGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 4,
  },
  attrCol: {
    width: '46%',
  },
  attrLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  attrVal: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  modalBody: {
    padding: spacing.md,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: spacing.xs,
    marginBottom: 4,
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    fontSize: 13,
  },
  inputMulti: {
    height: 70,
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  avatarRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  avatarThumbWrapper: {
    alignItems: 'center',
    gap: 4,
    borderRadius: borderRadius.sm,
    padding: 2,
  },
  avatarThumb: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.round,
  },
  avatarThumbText: {
    fontSize: 10,
    fontWeight: '600',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  btnCancel: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  btnCancelText: {
    fontSize: 13,
    fontWeight: '700',
  },
  btnConfirm: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  btnConfirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  matchCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  matchTypePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  matchTypeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    gap: 4,
  },
  liveChipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DC2626',
  },
  liveChipText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#DC2626',
  },
  teamScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  teamLeftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  matchTeamLogo: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  matchTeamLogoPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchTeamName: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  matchTeamScore: {
    fontSize: 14,
    fontWeight: '900',
  },
  matchVenueText: {
    fontSize: 11,
    marginTop: 4,
  },
  creaseMiniBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 8,
  },
  creaseText: {
    fontSize: 12,
  },
  fullScorecardBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 8,
  },
  fullScorecardBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 0.5,
  },
  miniMatchCard: {
    width: 130,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  miniMatchTeams: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 4,
  },
  miniMatchStatus: {
    fontSize: 10,
    fontWeight: '700',
  },
});
