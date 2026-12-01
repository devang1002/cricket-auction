import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ScreenContainer,
  AppHeader,
  AppIcon,
  AppButton,
  AppText,
} from '../../components';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { useDialog } from '../../store/DialogContext';
import { playerService } from '../../services/api/playerService';
import { teamService } from '../../services/api/teamService';
import { matchService } from '../../services/api/matchService';
import { MatchFixture, LiveMatchState } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';

const AVATAR_PRESETS = [
  { label: 'Pro Batter', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150' },
  { label: 'Pace Bowler', url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150' },
  { label: 'All Rounder', url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150' },
  { label: 'Wicket Keeper', url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150' },
];

const BATTING_STYLES = [
  { id: 1, label: 'Right-Hand Bat' },
  { id: 2, label: 'Left-Hand Bat' },
];

const BOWLING_STYLES = [
  { id: 1, label: 'Right-Arm Fast / Medium' },
  { id: 2, label: 'Left-Arm Fast / Medium' },
  { id: 3, label: 'Right-Arm Spin' },
  { id: 4, label: 'Left-Arm Spin' },
];

const PLAYER_TYPES = [
  { id: 1, label: 'Batter' },
  { id: 2, label: 'Bowler' },
  { id: 3, label: 'All-Rounder' },
  { id: 4, label: 'Wicket-Keeper' },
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
  const [activeTab, setActiveTab] = useState<'my-team' | 'nominations' | 'career' | 'live-match'>('my-team');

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

        // Fetch matches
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

  const hasLiveMatch = useMemo(() => {
    return liveMatches.some((m) => m.status === 'Live' || m.isLive);
  }, [liveMatches]);

  return (
    <ScreenContainer
      scrollable={false}
      safeAreaTop={false}
      padding={0}
      backgroundColor="#F8FAFC"
    >
      <AppHeader
        title="Player Locker Room"
        subtitle="My Franchise, Live Status & Career Hub"
        showBack={!hideBack && navigation.canGoBack()}
        onBack={() => navigation.goBack()}
        rightIcon="refresh-cw"
        onRightPress={loadPlayerData}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* PREMIUM ATHLETE BANNER CARD */}
        <View style={styles.heroCard}>
          {/* Background Accent Top Bar */}
          <View style={styles.heroTopBar} />

          <View style={styles.heroMainRow}>
            {/* Player Avatar with Glow & Active Badge */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleOpenEdit}
              style={styles.avatarWrapper}
            >
              <Image
                source={{ uri: player?.profileImage || user?.avatarUrl || AVATAR_PRESETS[0].url }}
                style={styles.avatarImg}
              />
              <View style={styles.avatarCameraBadge}>
                <AppIcon name="camera" size={11} color="#FFFFFF" />
              </View>
              <View style={styles.avatarActiveDot}>
                <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 8 }}>
                  PRO
                </AppText>
              </View>
            </TouchableOpacity>

            {/* Profile Info */}
            <View style={styles.heroInfoCol}>
              <View style={styles.badgeRow}>
                <View style={styles.roleTag}>
                  <AppText variant="caption" weight="800" color="#2563EB" style={{ fontSize: 10 }}>
                    {formatPlayerType(player?.playerType || 3).toUpperCase()}
                  </AppText>
                </View>
                <View style={styles.countryTag}>
                  <AppText variant="caption" weight="700" color="#475569" style={{ fontSize: 10 }}>
                    {player?.country || 'India'}
                  </AppText>
                </View>
                {player?.isWicketKeeper && (
                  <View style={styles.wkTag}>
                    <AppText variant="caption" weight="800" color="#D97706" style={{ fontSize: 10 }}>
                      🧤 WK
                    </AppText>
                  </View>
                )}
              </View>

              <AppText variant="h2" weight="900" color="#0F172A" numberOfLines={1} style={styles.playerName}>
                {player?.displayName || user?.fullName || 'Athlete Player'}
              </AppText>

              <AppText variant="caption" weight="600" color="#64748B" style={styles.playerMeta}>
                {player?.battingStyle === 2 ? 'Left-Hand Bat' : 'Right-Hand Bat'} • {player?.bowlingStyle === 2 ? 'Left-Arm Pace' : 'Right-Arm Pace'}
              </AppText>
            </View>

            {/* Edit Action Button */}
            <TouchableOpacity
              style={styles.editProfileBtn}
              onPress={handleOpenEdit}
              activeOpacity={0.8}
            >
              <AppIcon name="edit" size={13} color="#2563EB" />
              <AppText variant="caption" weight="800" color="#2563EB" style={{ fontSize: 11 }}>
                Edit
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Quick Metrics Strip */}
          <View style={styles.metricsStrip}>
            <View style={styles.metricItem}>
              <AppText variant="caption" weight="700" color="#64748B" style={styles.metricLabel}>
                SIGNED FRANCHISE
              </AppText>
              <View style={styles.metricValueRow}>
                <AppIcon name="shield" size={13} color={signedTeam ? '#2563EB' : '#94A3B8'} />
                <AppText
                  variant="caption"
                  weight="900"
                  color={signedTeam ? '#0F172A' : '#94A3B8'}
                  numberOfLines={1}
                  style={styles.metricValue}
                >
                  {signedTeam?.team?.teamName || 'Free Agent'}
                </AppText>
              </View>
            </View>

            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <AppText variant="caption" weight="700" color="#64748B" style={styles.metricLabel}>
                BOUGHT PRICE
              </AppText>
              <AppText variant="caption" weight="900" color={signedTeam?.boughtPrice ? '#059669' : '#0F172A'} style={styles.metricValue}>
                {signedTeam?.boughtPrice ? formatCurrency(signedTeam.boughtPrice) : 'Auction Pool'}
              </AppText>
            </View>

            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <AppText variant="caption" weight="700" color="#64748B" style={styles.metricLabel}>
                LEAGUES
              </AppText>
              <AppText variant="caption" weight="900" color="#2563EB" style={styles.metricValue}>
                {registrations.length} Nominated
              </AppText>
            </View>
          </View>

          {/* Primary Quick Actions */}
          <View style={styles.quickActionRow}>
            <TouchableOpacity
              style={styles.primaryActionBtn}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('TournamentsList')}
            >
              <AppIcon name="calendar" size={14} color="#FFFFFF" />
              <AppText variant="caption" weight="800" color="#FFFFFF">
                Explore Tournament Leagues
              </AppText>
            </TouchableOpacity>
          </View>
        </View>

        {/* PILL NAVIGATION TABS */}
        <View style={styles.tabBarWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarScroll}>
            <TouchableOpacity
              style={[styles.tabPill, activeTab === 'my-team' && styles.tabPillActive]}
              onPress={() => setActiveTab('my-team')}
              activeOpacity={0.8}
            >
              <AppIcon name="shield" size={13} color={activeTab === 'my-team' ? '#FFFFFF' : '#64748B'} />
              <AppText
                variant="caption"
                weight="800"
                color={activeTab === 'my-team' ? '#FFFFFF' : '#64748B'}
                style={{ fontSize: 11 }}
              >
                My Franchise ({signedTeam ? '1' : '0'})
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabPill, activeTab === 'nominations' && styles.tabPillActive]}
              onPress={() => setActiveTab('nominations')}
              activeOpacity={0.8}
            >
              <AppIcon name="award" size={13} color={activeTab === 'nominations' ? '#FFFFFF' : '#64748B'} />
              <AppText
                variant="caption"
                weight="800"
                color={activeTab === 'nominations' ? '#FFFFFF' : '#64748B'}
                style={{ fontSize: 11 }}
              >
                Nominations ({registrations.length})
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabPill, activeTab === 'career' && styles.tabPillActive]}
              onPress={() => setActiveTab('career')}
              activeOpacity={0.8}
            >
              <AppIcon name="activity" size={13} color={activeTab === 'career' ? '#FFFFFF' : '#64748B'} />
              <AppText
                variant="caption"
                weight="800"
                color={activeTab === 'career' ? '#FFFFFF' : '#64748B'}
                style={{ fontSize: 11 }}
              >
                Career & Stats
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabPill, activeTab === 'live-match' && styles.tabPillActiveLive]}
              onPress={() => setActiveTab('live-match')}
              activeOpacity={0.8}
            >
              <AppIcon name="zap" size={13} color={activeTab === 'live-match' ? '#FFFFFF' : '#DC2626'} />
              <AppText
                variant="caption"
                weight="800"
                color={activeTab === 'live-match' ? '#FFFFFF' : '#DC2626'}
                style={{ fontSize: 11 }}
              >
                Live Scores
              </AppText>
              {hasLiveMatch && <View style={styles.livePulseDot} />}
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* LOADING INDICATOR */}
        {loading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color="#2563EB" />
            <AppText variant="caption" weight="700" color="#64748B" style={{ marginTop: 8 }}>
              Loading player locker room...
            </AppText>
          </View>
        ) : (
          <View style={styles.contentBody}>
            {/* ========================================================= */}
            {/* TAB 1: MY SIGNED FRANCHISE & SQUAD                      */}
            {/* ========================================================= */}
            {activeTab === 'my-team' && (
              <View style={styles.tabContentBlock}>
                {signedTeam ? (
                  <View style={styles.franchiseCard}>
                    {/* Header */}
                    <View style={styles.franchiseHeaderRow}>
                      <View style={styles.franchiseLogoBox}>
                        {signedTeam.team?.logo ? (
                          <Image source={{ uri: signedTeam.team.logo }} style={styles.franchiseLogoImg} />
                        ) : (
                          <AppText variant="h3" weight="900" color="#2563EB">
                            {(signedTeam.team?.shortCode || signedTeam.team?.teamName || 'FRN').slice(0, 3)}
                          </AppText>
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.officialSignedTag}>
                          <AppIcon name="check-circle" size={11} color="#059669" />
                          <AppText variant="caption" weight="800" color="#059669" style={{ fontSize: 9.5 }}>
                            OFFICIALLY SIGNED
                          </AppText>
                        </View>
                        <AppText variant="h3" weight="900" color="#0F172A" style={{ marginTop: 2 }}>
                          {signedTeam.team?.teamName}
                        </AppText>
                        <AppText variant="caption" weight="600" color="#64748B">
                          Owner: <AppText variant="caption" weight="700" color="#1E293B">{signedTeam.team?.ownerName || 'Board'}</AppText> • {signedTeam.team?.homeCity || 'India'}
                        </AppText>
                      </View>
                    </View>

                    {/* Stats Strip */}
                    <View style={styles.contractMetricsStrip}>
                      <View style={styles.contractMetricCol}>
                        <AppText variant="caption" weight="700" color="#64748B" style={{ fontSize: 9 }}>
                          YOUR BOUGHT PRICE
                        </AppText>
                        <AppText variant="body2" weight="900" color="#059669">
                          {formatCurrency(signedTeam.boughtPrice)}
                        </AppText>
                      </View>
                      <View style={styles.metricDivider} />
                      <View style={styles.contractMetricCol}>
                        <AppText variant="caption" weight="700" color="#64748B" style={{ fontSize: 9 }}>
                          SQUAD SIZE
                        </AppText>
                        <AppText variant="body2" weight="900" color="#0F172A">
                          {signedTeam.squad?.length || 0} Players
                        </AppText>
                      </View>
                      <View style={styles.metricDivider} />
                      <View style={styles.contractMetricCol}>
                        <AppText variant="caption" weight="700" color="#64748B" style={{ fontSize: 9 }}>
                          REMAINING PURSE
                        </AppText>
                        <AppText variant="body2" weight="900" color="#2563EB">
                          {formatCurrency(signedTeam.team?.currentPurse || 0)}
                        </AppText>
                      </View>
                    </View>

                    {/* Teammates List */}
                    <View style={styles.squadSectionHeader}>
                      <View style={styles.squadTitleRow}>
                        <AppIcon name="users" size={14} color="#2563EB" />
                        <AppText variant="body2" weight="800" color="#0F172A">
                          Official Squad Teammates ({signedTeam.squad?.length || 0})
                        </AppText>
                      </View>
                    </View>

                    <View style={styles.squadListContainer}>
                      {signedTeam.squad?.map((teammate: any, idx: number) => {
                        const isMe = Boolean(
                          (teammate.playerId && player?.id && teammate.playerId === player.id) ||
                          (teammate.playerName && player?.displayName && teammate.playerName.toLowerCase() === player.displayName.toLowerCase())
                        );

                        return (
                          <View
                            key={idx}
                            style={[styles.squadTeammateRow, isMe && styles.squadTeammateRowMe]}
                          >
                            <View style={styles.teammateLeftCol}>
                              <Image
                                source={{ uri: teammate.profileImage || (isMe ? player?.profileImage : null) || AVATAR_PRESETS[idx % 4].url }}
                                style={styles.teammateAvatar}
                              />
                              <View style={{ flex: 1 }}>
                                <View style={styles.teammateNameRow}>
                                  <AppText variant="caption" weight="800" color="#0F172A" numberOfLines={1}>
                                    {teammate.playerName}
                                  </AppText>
                                  {isMe && (
                                    <View style={styles.youBadge}>
                                      <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 8 }}>
                                        YOU
                                      </AppText>
                                    </View>
                                  )}
                                  {teammate.isCaptain && (
                                    <View style={styles.captainBadge}>
                                      <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 8 }}>
                                        C
                                      </AppText>
                                    </View>
                                  )}
                                </View>
                                <AppText variant="caption" weight="600" color="#64748B" style={{ fontSize: 10 }}>
                                  {formatPlayerType(teammate.playerType)} • {teammate.country || 'India'}
                                </AppText>
                              </View>
                            </View>

                            <View style={styles.teammatePriceCol}>
                              <AppText variant="caption" weight="800" color="#059669">
                                {formatCurrency(teammate.boughtPrice || 0)}
                              </AppText>
                              <AppText variant="caption" weight="600" color="#94A3B8" style={{ fontSize: 9 }}>
                                {teammate.isRetained ? 'Retained' : 'Signed'}
                              </AppText>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                ) : (
                  <View style={styles.emptyStateCard}>
                    <View style={styles.emptyIconCircle}>
                      <AppIcon name="shield" size={28} color="#2563EB" />
                    </View>
                    <AppText variant="h3" weight="800" color="#0F172A" style={{ marginTop: 12 }}>
                      Awaiting Auction Bidding
                    </AppText>
                    <AppText variant="body2" color="#64748B" style={styles.emptyStateDesc}>
                      You are listed in the tournament player draft pool. Once the live auction starts and a franchise signs your profile, your official franchise details and teammates will appear here.
                    </AppText>
                  </View>
                )}
              </View>
            )}

            {/* ========================================================= */}
            {/* TAB 2: NOMINATIONS TRACKER                                */}
            {/* ========================================================= */}
            {activeTab === 'nominations' && (
              <View style={styles.tabContentBlock}>
                <View style={styles.nominationsHeaderRow}>
                  <AppText variant="body2" weight="800" color="#0F172A">
                    My Tournament Applications ({registrations.length})
                  </AppText>
                </View>

                {registrations.length === 0 ? (
                  <View style={styles.emptyStateCard}>
                    <View style={styles.emptyIconCircle}>
                      <AppIcon name="award" size={28} color="#2563EB" />
                    </View>
                    <AppText variant="h3" weight="800" color="#0F172A" style={{ marginTop: 12 }}>
                      No Nominations Submitted
                    </AppText>
                    <AppText variant="body2" color="#64748B" style={styles.emptyStateDesc}>
                      You currently have no active tournament nominations.
                    </AppText>
                  </View>
                ) : (
                  registrations.map((reg, idx) => {
                    const isApproved = reg.isApproved || reg.registrationStatus === 1 || reg.registrationStatus === 2 || (reg.registrationStatus as any) === 'Approved';
                    const isPending = !isApproved && (reg.registrationStatus === 0 || (reg.registrationStatus as any) === 'Pending');

                    return (
                      <View key={idx} style={styles.nominationCard}>
                        <View style={styles.nominationTopRow}>
                          <View style={{ flex: 1 }}>
                            <AppText variant="caption" weight="700" color="#64748B" style={{ fontSize: 9.5 }}>
                              AUCTION / TOURNAMENT
                            </AppText>
                            <AppText variant="body1" weight="800" color="#0F172A" style={{ marginTop: 2 }}>
                              {reg.auctionTitle || reg.auctionName || reg.seasonName || `Tournament #${reg.auctionId || reg.seasonId}`}
                            </AppText>
                          </View>

                          <View
                            style={[
                              styles.statusTagPill,
                              { backgroundColor: isApproved ? '#ECFDF5' : isPending ? '#FEF3C7' : '#EFF6FF' },
                            ]}
                          >
                            <AppIcon
                              name={isApproved ? 'check-circle' : 'clock'}
                              size={11}
                              color={isApproved ? '#059669' : '#D97706'}
                            />
                            <AppText
                              variant="caption"
                              weight="800"
                              color={isApproved ? '#059669' : '#D97706'}
                              style={{ fontSize: 10 }}
                            >
                              {isApproved ? 'APPROVED' : 'PENDING REVIEW'}
                            </AppText>
                          </View>
                        </View>

                        <View style={styles.nominationDetailsGrid}>
                          <View style={styles.nominationGridCol}>
                            <AppText variant="caption" weight="600" color="#64748B" style={{ fontSize: 9 }}>
                              BASE PRICE
                            </AppText>
                            <AppText variant="caption" weight="800" color="#2563EB" style={{ fontSize: 11, marginTop: 2 }}>
                              {formatCurrency(reg.basePrice || 20000000)}
                            </AppText>
                          </View>

                          <View style={styles.nominationGridCol}>
                            <AppText variant="caption" weight="600" color="#64748B" style={{ fontSize: 9 }}>
                              CATEGORY
                            </AppText>
                            <AppText variant="caption" weight="800" color="#0F172A" style={{ fontSize: 11, marginTop: 2 }}>
                              {reg.categoryName || 'Standard'}
                            </AppText>
                          </View>

                          <View style={styles.nominationGridCol}>
                            <AppText variant="caption" weight="600" color="#64748B" style={{ fontSize: 9 }}>
                              JERSEY #
                            </AppText>
                            <AppText variant="caption" weight="800" color="#0F172A" style={{ fontSize: 11, marginTop: 2 }}>
                              {reg.jerseyNumber ? `#${reg.jerseyNumber}` : 'N/A'}
                            </AppText>
                          </View>

                          <View style={styles.nominationGridCol}>
                            <AppText variant="caption" weight="600" color="#64748B" style={{ fontSize: 9 }}>
                              AUCTION OUTCOME
                            </AppText>
                            <AppText variant="caption" weight="800" color={reg.auctionStatus === 4 ? '#059669' : '#64748B'} style={{ fontSize: 11, marginTop: 2 }}>
                              {reg.auctionStatus === 4 ? '✓ SOLD' : 'In Pool'}
                            </AppText>
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {/* ========================================================= */}
            {/* TAB 3: CAREER STATS & BIOGRAPHY                           */}
            {/* ========================================================= */}
            {activeTab === 'career' && (
              <View style={styles.tabContentBlock}>
                {/* Stats 4-Grid */}
                <View style={styles.statsGrid}>
                  <View style={styles.statBox}>
                    <AppText variant="caption" weight="700" color="#64748B" style={{ fontSize: 9.5 }}>
                      MATCHES
                    </AppText>
                    <AppText variant="h2" weight="900" color="#0F172A" style={{ marginTop: 2 }}>
                      {player?.careerStats?.matches || 0}
                    </AppText>
                  </View>

                  <View style={styles.statBox}>
                    <AppText variant="caption" weight="700" color="#64748B" style={{ fontSize: 9.5 }}>
                      TOTAL RUNS
                    </AppText>
                    <AppText variant="h2" weight="900" color="#2563EB" style={{ marginTop: 2 }}>
                      {player?.careerStats?.runs || 0}
                    </AppText>
                  </View>

                  <View style={styles.statBox}>
                    <AppText variant="caption" weight="700" color="#64748B" style={{ fontSize: 9.5 }}>
                      WICKETS
                    </AppText>
                    <AppText variant="h2" weight="900" color="#059669" style={{ marginTop: 2 }}>
                      {player?.careerStats?.wickets || 0}
                    </AppText>
                  </View>

                  <View style={styles.statBox}>
                    <AppText variant="caption" weight="700" color="#64748B" style={{ fontSize: 9.5 }}>
                      STRIKE RATE
                    </AppText>
                    <AppText variant="h2" weight="900" color="#D97706" style={{ marginTop: 2 }}>
                      {player?.careerStats?.strikeRate || '0.00'}
                    </AppText>
                  </View>
                </View>

                {/* Playing Profile Attributes Card */}
                <View style={styles.careerAttributesCard}>
                  <View style={styles.careerSectionHeader}>
                    <AppIcon name="award" size={14} color="#2563EB" />
                    <AppText variant="body2" weight="800" color="#0F172A">
                      Technical Attributes
                    </AppText>
                  </View>

                  <View style={styles.attrRow}>
                    <View style={styles.attrCol}>
                      <AppText variant="caption" weight="600" color="#64748B" style={{ fontSize: 9.5 }}>
                        PRIMARY ROLE
                      </AppText>
                      <AppText variant="caption" weight="800" color="#0F172A" style={{ marginTop: 2 }}>
                        {formatPlayerType(player?.playerType || 3)}
                      </AppText>
                    </View>
                    <View style={styles.attrCol}>
                      <AppText variant="caption" weight="600" color="#64748B" style={{ fontSize: 9.5 }}>
                        BATTING STYLE
                      </AppText>
                      <AppText variant="caption" weight="800" color="#0F172A" style={{ marginTop: 2 }}>
                        {player?.battingStyle === 2 ? 'Left-Hand Bat' : 'Right-Hand Bat'}
                      </AppText>
                    </View>
                  </View>

                  <View style={[styles.attrRow, { marginTop: 12 }]}>
                    <View style={styles.attrCol}>
                      <AppText variant="caption" weight="600" color="#64748B" style={{ fontSize: 9.5 }}>
                        BOWLING STYLE
                      </AppText>
                      <AppText variant="caption" weight="800" color="#0F172A" style={{ marginTop: 2 }}>
                        {player?.bowlingStyle === 2 ? 'Left-Arm Fast / Med' : 'Right-Arm Fast / Med'}
                      </AppText>
                    </View>
                    <View style={styles.attrCol}>
                      <AppText variant="caption" weight="600" color="#64748B" style={{ fontSize: 9.5 }}>
                        WICKET KEEPER
                      </AppText>
                      <AppText variant="caption" weight="800" color="#0F172A" style={{ marginTop: 2 }}>
                        {player?.isWicketKeeper ? '🧤 Yes' : 'No'}
                      </AppText>
                    </View>
                  </View>
                </View>

                {/* Biography & Accolades Card */}
                <View style={styles.careerBioCard}>
                  <View style={styles.bioCardHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <AppIcon name="file-text" size={14} color="#2563EB" />
                      <AppText variant="body2" weight="800" color="#0F172A">
                        Scouting Notes & Biography
                      </AppText>
                    </View>
                    <TouchableOpacity onPress={handleOpenEdit}>
                      <AppText variant="caption" weight="800" color="#2563EB">
                        Edit
                      </AppText>
                    </TouchableOpacity>
                  </View>
                  <AppText variant="body2" color="#475569" style={styles.bioText}>
                    {player?.biography || 'No biography written yet. Tap "Edit" to add your cricket journey, past tournament records, and coaching achievements.'}
                  </AppText>
                </View>
              </View>
            )}

            {/* ========================================================= */}
            {/* TAB 4: LIVE MATCH SCORES                                  */}
            {/* ========================================================= */}
            {activeTab === 'live-match' && (
              <View style={styles.tabContentBlock}>
                {selectedLiveMatch ? (
                  <View>
                    {/* Live Match Hero Banner */}
                    <TouchableOpacity
                      style={[
                        styles.liveMatchCard,
                        (selectedLiveMatch.status === 'Live' || selectedLiveMatch.isLive) && styles.liveMatchCardActive,
                      ]}
                      activeOpacity={0.9}
                      onPress={() => navigation.navigate('MatchDetail', { matchId: selectedLiveMatch.id, initialTab: 'Live' })}
                    >
                      <View style={styles.matchCardTopRow}>
                        <View style={styles.matchTypePill}>
                          <AppText variant="caption" weight="800" color="#2563EB" style={{ fontSize: 10 }}>
                            {selectedLiveMatch.tournamentName || selectedLiveMatch.matchType || 'Match Fixture'}
                          </AppText>
                        </View>
                        {(selectedLiveMatch.status === 'Live' || selectedLiveMatch.isLive) ? (
                          <View style={styles.liveChip}>
                            <View style={styles.liveChipDot} />
                            <AppText variant="caption" weight="900" color="#FFFFFF" style={{ fontSize: 9 }}>
                              LIVE NOW
                            </AppText>
                          </View>
                        ) : (
                          <View style={styles.statusPill}>
                            <AppText variant="caption" weight="800" color="#64748B" style={{ fontSize: 10 }}>
                              {selectedLiveMatch.status}
                            </AppText>
                          </View>
                        )}
                      </View>

                      {/* Teams & Score Comparison */}
                      <View style={styles.matchTeamsRow}>
                        <View style={styles.teamScoreCol}>
                          <AppText variant="body1" weight="900" color="#0F172A" numberOfLines={1}>
                            {selectedLiveMatch.team1ShortCode || selectedLiveMatch.team1Name}
                          </AppText>
                          <AppText variant="h3" weight="900" color="#2563EB" style={{ marginTop: 2 }}>
                            {liveMatchState?.innings1Score?.runs ?? selectedLiveMatch.team1Score ?? '-'}
                            {liveMatchState?.innings1Score?.wickets !== undefined ? `/${liveMatchState.innings1Score.wickets}` : ''}
                          </AppText>
                        </View>

                        <View style={styles.vsCircle}>
                          <AppText variant="caption" weight="900" color="#64748B" style={{ fontSize: 10 }}>
                            VS
                          </AppText>
                        </View>

                        <View style={[styles.teamScoreCol, { alignItems: 'flex-end' }]}>
                          <AppText variant="body1" weight="900" color="#0F172A" numberOfLines={1}>
                            {selectedLiveMatch.team2ShortCode || selectedLiveMatch.team2Name}
                          </AppText>
                          <AppText variant="h3" weight="900" color="#059669" style={{ marginTop: 2 }}>
                            {liveMatchState?.innings2Score?.runs ?? selectedLiveMatch.team2Score ?? '-'}
                            {liveMatchState?.innings2Score?.wickets !== undefined ? `/${liveMatchState.innings2Score.wickets}` : ''}
                          </AppText>
                        </View>
                      </View>

                      <View style={styles.matchCardFooter}>
                        <AppText variant="caption" weight="600" color="#64748B">
                          Venue: {selectedLiveMatch.venue || 'Stadium'}
                        </AppText>
                        <AppText variant="caption" weight="800" color="#2563EB">
                          Tap to view live scorecard →
                        </AppText>
                      </View>
                    </TouchableOpacity>

                    {/* Secondary Match Fixtures Horizontal Carousel */}
                    {liveMatches.length > 1 && (
                      <View style={styles.fixtureCarouselSection}>
                        <AppText variant="caption" weight="800" color="#64748B" style={{ marginBottom: 8 }}>
                          MORE MATCH FIXTURES
                        </AppText>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                          {liveMatches.map((m) => {
                            const isSel = selectedLiveMatch?.id === m.id;
                            return (
                              <TouchableOpacity
                                key={m.id}
                                style={[styles.miniFixturePill, isSel && styles.miniFixturePillActive]}
                                onPress={() => {
                                  setSelectedLiveMatch(m);
                                  matchService.getLiveState(m.id).then((res) => {
                                    if (res.success && res.data) setLiveMatchState(res.data);
                                  }).catch(() => {});
                                }}
                              >
                                <AppText variant="caption" weight="800" color={isSel ? '#2563EB' : '#0F172A'}>
                                  {m.team1ShortCode || m.team1Name?.substring(0, 3)} vs {m.team2ShortCode || m.team2Name?.substring(0, 3)}
                                </AppText>
                                <AppText variant="caption" weight="700" color={(m.status === 'Live' || m.isLive) ? '#DC2626' : '#64748B'} style={{ fontSize: 9 }}>
                                  {(m.status === 'Live' || m.isLive) ? '🔴 LIVE' : m.status}
                                </AppText>
                              </TouchableOpacity>
                            );
                          })}
                        </ScrollView>
                      </View>
                    )}
                  </View>
                ) : (
                  <View style={styles.emptyStateCard}>
                    <View style={styles.emptyIconCircle}>
                      <AppIcon name="calendar" size={28} color="#2563EB" />
                    </View>
                    <AppText variant="h3" weight="800" color="#0F172A" style={{ marginTop: 12 }}>
                      No Matches Scheduled
                    </AppText>
                    <AppText variant="body2" color="#64748B" style={styles.emptyStateDesc}>
                      Tournament live scores and fixtures will appear here once matches are scheduled.
                    </AppText>
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* ========================================================= */}
      {/* EDIT ATHLETE PROFILE MODAL                                */}
      {/* ========================================================= */}
      <Modal
        visible={isEditModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsEditModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View>
                <AppText variant="body1" weight="900" color="#0F172A">
                  Edit Player Profile & Photo
                </AppText>
                <AppText variant="caption" weight="600" color="#64748B">
                  Update your athlete bio, role, and avatar
                </AppText>
              </View>
              <TouchableOpacity onPress={() => setIsEditModalOpen(false)} style={styles.modalCloseBtn}>
                <AppIcon name="x" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Display Name */}
              <AppText variant="caption" weight="800" color="#334155" style={styles.inputLabel}>
                Display Name *
              </AppText>
              <TextInput
                style={styles.textInput}
                value={formData.displayName}
                onChangeText={(v) => setFormData((p) => ({ ...p, displayName: v }))}
                placeholder="e.g. Virat Kohli"
                placeholderTextColor="#94A3B8"
              />

              {/* Role Selection */}
              <AppText variant="caption" weight="800" color="#334155" style={styles.inputLabel}>
                Primary Cricket Role
              </AppText>
              <View style={styles.optionGrid}>
                {PLAYER_TYPES.map((pt) => {
                  const isSel = formData.playerType === pt.id;
                  return (
                    <TouchableOpacity
                      key={pt.id}
                      style={[styles.optionChip, isSel && styles.optionChipActive]}
                      onPress={() => setFormData((p) => ({ ...p, playerType: pt.id }))}
                    >
                      <AppText variant="caption" weight="800" color={isSel ? '#2563EB' : '#475569'}>
                        {pt.label}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Batting Style */}
              <AppText variant="caption" weight="800" color="#334155" style={styles.inputLabel}>
                Batting Style
              </AppText>
              <View style={styles.optionGrid}>
                {BATTING_STYLES.map((bs) => {
                  const isSel = formData.battingStyle === bs.id;
                  return (
                    <TouchableOpacity
                      key={bs.id}
                      style={[styles.optionChip, isSel && styles.optionChipActive]}
                      onPress={() => setFormData((p) => ({ ...p, battingStyle: bs.id }))}
                    >
                      <AppText variant="caption" weight="800" color={isSel ? '#2563EB' : '#475569'}>
                        {bs.label}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Bowling Style */}
              <AppText variant="caption" weight="800" color="#334155" style={styles.inputLabel}>
                Bowling Style
              </AppText>
              <View style={styles.optionGrid}>
                {BOWLING_STYLES.map((bw) => {
                  const isSel = formData.bowlingStyle === bw.id;
                  return (
                    <TouchableOpacity
                      key={bw.id}
                      style={[styles.optionChip, isSel && styles.optionChipActive]}
                      onPress={() => setFormData((p) => ({ ...p, bowlingStyle: bw.id }))}
                    >
                      <AppText variant="caption" weight="800" color={isSel ? '#2563EB' : '#475569'}>
                        {bw.label}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Wicket Keeper Toggle */}
              <TouchableOpacity
                style={styles.toggleRow}
                onPress={() => setFormData((p) => ({ ...p, isWicketKeeper: !p.isWicketKeeper }))}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, formData.isWicketKeeper && styles.checkboxActive]}>
                  {formData.isWicketKeeper && <AppIcon name="check" size={12} color="#FFFFFF" />}
                </View>
                <AppText variant="caption" weight="800" color="#1E293B">
                  🧤 Specialized Wicket Keeper
                </AppText>
              </TouchableOpacity>

              {/* Biography */}
              <AppText variant="caption" weight="800" color="#334155" style={styles.inputLabel}>
                Athlete Biography & Accolades
              </AppText>
              <TextInput
                style={styles.textArea}
                multiline
                numberOfLines={3}
                value={formData.biography}
                onChangeText={(v) => setFormData((p) => ({ ...p, biography: v }))}
                placeholder="Share your cricket background, league experience, and records..."
                placeholderTextColor="#94A3B8"
              />

              {/* Avatar Presets */}
              <AppText variant="caption" weight="800" color="#334155" style={styles.inputLabel}>
                Select Avatar Preset
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.avatarRow}>
                {AVATAR_PRESETS.map((item, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => setFormData((p) => ({ ...p, profileImage: item.url }))}
                    style={[
                      styles.avatarThumbItem,
                      formData.profileImage === item.url && styles.avatarThumbItemActive,
                    ]}
                  >
                    <Image source={{ uri: item.url }} style={styles.avatarThumbImg} />
                    <AppText variant="caption" weight="700" color="#64748B" style={{ fontSize: 9.5, marginTop: 4 }}>
                      {item.label}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setIsEditModalOpen(false)}
              >
                <AppText variant="caption" weight="800" color="#64748B">
                  Cancel
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveProfile}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <AppText variant="caption" weight="800" color="#FFFFFF">
                    Save Changes
                  </AppText>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 36,
  },
  // HERO CARD
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  heroTopBar: {
    height: 3,
    backgroundColor: '#2563EB',
    borderRadius: 1.5,
    marginBottom: 12,
  },
  heroMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarImg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#93C5FD',
  },
  avatarCameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  avatarActiveDot: {
    position: 'absolute',
    top: -2,
    left: -2,
    backgroundColor: '#059669',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  heroInfoCol: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  roleTag: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  countryTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  wkTag: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  playerName: {
    marginTop: 4,
    fontSize: 20,
    lineHeight: 26,
  },
  playerMeta: {
    marginTop: 2,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  metricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 14,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 9,
    letterSpacing: 0.5,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metricValue: {
    marginTop: 2,
    fontSize: 12,
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
  },
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 9,
    borderRadius: 10,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  // TAB BAR
  tabBarWrapper: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 8,
  },
  tabBarScroll: {
    paddingHorizontal: 14,
    gap: 8,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabPillActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  tabPillActiveLive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  loaderBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentBody: {
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  tabContentBlock: {
    gap: 12,
  },
  // FRANCHISE CARD
  franchiseCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  franchiseHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  franchiseLogoBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    overflow: 'hidden',
  },
  franchiseLogoImg: {
    width: '100%',
    height: '100%',
  },
  officialSignedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  contractMetricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    marginVertical: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  contractMetricCol: {
    flex: 1,
    alignItems: 'center',
  },
  squadSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  squadTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  squadListContainer: {
    gap: 8,
  },
  squadTeammateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  squadTeammateRowMe: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  teammateLeftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  teammateAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E2E8F0',
  },
  teammateNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  youBadge: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  captainBadge: {
    backgroundColor: '#059669',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  teammatePriceCol: {
    alignItems: 'flex-end',
  },
  // EMPTY STATE CARD
  emptyStateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    textAlign: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  emptyStateDesc: {
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
    maxWidth: 290,
  },
  emptyStateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 16,
  },
  // NOMINATIONS TAB
  nominationsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  nominationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  nominationTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  nominationDetailsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  nominationGridCol: {
    flex: 1,
    alignItems: 'center',
  },
  // CAREER STATS TAB
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statBox: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  careerAttributesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  careerSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  attrRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  attrCol: {
    flex: 1,
  },
  careerBioCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  bioCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  bioText: {
    lineHeight: 22,
  },
  // LIVE MATCH TAB
  liveMatchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  liveMatchCardActive: {
    borderColor: '#EF4444',
    borderWidth: 1.5,
  },
  matchCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  matchTypePill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DC2626',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  liveChipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  statusPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  matchTeamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 16,
  },
  teamScoreCol: {
    flex: 1,
  },
  vsCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  fixtureCarouselSection: {
    marginTop: 14,
  },
  miniFixturePill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  miniFixturePillActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  // MODAL
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalCloseBtn: {
    padding: 6,
  },
  modalBody: {
    padding: 16,
  },
  inputLabel: {
    marginTop: 12,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
  },
  textArea: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
    minHeight: 70,
    textAlignVertical: 'top',
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  optionChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    marginBottom: 6,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  avatarRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 6,
  },
  avatarThumbItem: {
    alignItems: 'center',
    padding: 4,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  avatarThumbItemActive: {
    borderColor: '#2563EB',
  },
  avatarThumbImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E2E8F0',
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  saveBtn: {
    flex: 2,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },
});
