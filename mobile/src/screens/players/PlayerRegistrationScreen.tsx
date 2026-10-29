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
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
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
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

const AVATAR_PRESETS = [
  { label: 'Pro Batter', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150' },
  { label: 'Pace Bowler', url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150' },
  { label: 'All Rounder', url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150' },
  { label: 'Wicket Keeper', url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150' },
];

export const PlayerRegistrationScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const { showSuccess, showError, showToast } = useDialog();
  const isUserLoggedIn = Boolean(user || isAuthenticated);

  // Active Tab: 'events' (Upcoming Leagues & Nominations) | 'form' (Nomination Form)
  const [activeTab, setActiveTab] = useState<'events' | 'form'>(
    route.params?.initialTab === 'form' ? 'form' : 'events'
  );

  // Data states
  const [leagues, setLeagues] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [myRegistrations, setMyRegistrations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Filter & Search states
  const [eventFilter, setEventFilter] = useState<'all' | 'open' | 'upcoming' | 'closed'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // 1-Click Quick Nominate Modal State
  const [isQuickNominateModalOpen, setIsQuickNominateModalOpen] = useState(false);
  const [selectedLeagueForModal, setSelectedLeagueForModal] = useState<any | null>(null);
  const [quickNominateData, setQuickNominateData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    playerType: 3,
    battingStyle: 1,
    bowlingStyle: 1,
    bowlingType: 'Right-arm Fast Medium',
    wicketKeeper: false,
    jerseyNumber: '',
    requestedBasePrice: 20000000,
    country: 'India',
    profileImage: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150',
  });

  // Already Applied Pop-Up Modal State
  const [isAlreadyAppliedModalOpen, setIsAlreadyAppliedModalOpen] = useState(false);
  const [alreadyAppliedLeague, setAlreadyAppliedLeague] = useState<any | null>(null);
  const [alreadyAppliedRegistration, setAlreadyAppliedRegistration] = useState<any | null>(null);

  // Full Form State
  const [formData, setFormData] = useState({
    auctionId: '',
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    country: 'India',
    city: '',
    dateOfBirth: '',
    playerType: 3, // AllRounder
    battingStyle: 1, // RightHand
    bowlingStyle: 1, // RightArmMedium
    bowlingType: 'Right-arm Fast Medium',
    wicketKeeper: false,
    jerseyNumber: '',
    requestedBasePrice: 20000000,
    profileImage: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150',
    biography: '',
    notes: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successSummary, setSuccessSummary] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Initialize and load data
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [leaguesRes, catRes, regsRes] = await Promise.all([
        playerService.getActiveLeagues().catch(() => ({ data: [] } as any)),
        playerService.getCategories().catch(() => ({ data: [] } as any)),
        playerService.getRegistrations().catch(() => ({ data: [] } as any)),
      ]);

      const leagueList = Array.isArray(leaguesRes.data)
        ? leaguesRes.data
        : (leaguesRes as any)?.data?.data || [];
      setLeagues(leagueList);

      const catList = Array.isArray(catRes.data)
        ? catRes.data
        : (catRes as any)?.data || [];
      setCategories(catList);

      const regsList = Array.isArray(regsRes.data)
        ? regsRes.data
        : (regsRes as any)?.data?.items || (regsRes as any)?.data || [];
      setMyRegistrations(regsList);

      const paramAuctionId = route.params?.auctionId || route.params?.seasonId;
      if (paramAuctionId) {
        setFormData(prev => ({ ...prev, auctionId: paramAuctionId.toString() }));
      } else {
        const openLeague = leagueList.find((l: any) => l.status === 'RegistrationOpen');
        if (openLeague) {
          setFormData(prev => ({ ...prev, auctionId: (openLeague.auctionId || openLeague.seasonId).toString() }));
        }
      }
    } catch (err) {
      console.warn('Error loading player registration data:', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [route.params]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Autofill from user profile
  useEffect(() => {
    if (user) {
      const parts = (user.fullName || user.username || '').trim().split(' ');
      const fName = parts[0] || '';
      const lName = parts.slice(1).join(' ') || '';
      setFormData(prev => ({
        ...prev,
        firstName: prev.firstName || fName,
        lastName: prev.lastName || lName,
        email: prev.email || user.email || '',
        phoneNumber: prev.phoneNumber || user.phoneNumber || '',
        profileImage: user.avatarUrl || prev.profileImage,
      }));
    }
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Helper: check if user already applied
  const getExistingRegistration = useCallback((league: any) => {
    const auctionId = Number(league.auctionId || league.seasonId);
    if (!auctionId) return null;

    const userFullName = (user?.fullName || '').trim().toLowerCase();
    const userEmail = (user?.email || '').trim().toLowerCase();
    const userId = (user as any)?.playerId || (user as any)?.id;

    if (!userFullName && !userEmail && !userId) return null;

    const matched = myRegistrations.find((r: any) => {
      const matchAuction = r.auctionId === auctionId || r.seasonId === auctionId;
      if (!matchAuction) return false;

      const regName = (r.playerName || '').trim().toLowerCase();
      const regEmail = (r.playerEmail || '').trim().toLowerCase();

      if (userId && r.playerId && userId === r.playerId) return true;
      if (userEmail && regEmail && userEmail === regEmail) return true;
      if (userFullName && regName && userFullName === regName) return true;
      return false;
    });

    return matched || null;
  }, [myRegistrations, user]);

  // Open 1-Click Quick Nominate Modal
  const handleOpenApplyModal = (league: any, isReapply: boolean = false) => {
    if (league.status !== 'RegistrationOpen') return;

    const existing = getExistingRegistration(league);
    const isRejected = existing && (
      existing.registrationStatus === 3 ||
      existing.registrationStatus === 'Rejected' ||
      existing.registrationStatus === 4 ||
      existing.registrationStatus === 'Withdrawn'
    );

    if (existing && !isRejected && !isReapply) {
      setAlreadyAppliedLeague(league);
      setAlreadyAppliedRegistration(existing);
      setIsAlreadyAppliedModalOpen(true);
      return;
    }

    const targetAuctionId = (league.auctionId || league.seasonId).toString();
    setSelectedLeagueForModal(league);

    const parts = (user?.fullName || user?.username || `${formData.firstName} ${formData.lastName}`).trim().split(' ');
    const fName = parts[0] || formData.firstName || 'Player';
    const lName = parts.slice(1).join(' ') || formData.lastName || '';

    setQuickNominateData({
      firstName: fName,
      lastName: lName,
      email: user?.email || formData.email || '',
      phoneNumber: user?.phoneNumber || formData.phoneNumber || '',
      playerType: formData.playerType || 3,
      battingStyle: formData.battingStyle || 1,
      bowlingStyle: formData.bowlingStyle || 1,
      bowlingType: formData.bowlingType || 'Right-arm Fast Medium',
      wicketKeeper: formData.wicketKeeper || false,
      jerseyNumber: formData.jerseyNumber || '',
      requestedBasePrice: league.registrationFee || formData.requestedBasePrice || 20000000,
      country: formData.country || 'India',
      profileImage: user?.avatarUrl || formData.profileImage || 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150',
    });

    if (isUserLoggedIn) {
      setIsQuickNominateModalOpen(true);
    } else {
      setFormData(prev => ({ ...prev, auctionId: targetAuctionId }));
      setActiveTab('form');
    }
  };

  // Submit Quick Nomination
  const handleConfirmQuickNomination = async () => {
    if (!selectedLeagueForModal) return;
    try {
      setIsSubmitting(true);
      const targetAuctionId = Number(selectedLeagueForModal.auctionId || selectedLeagueForModal.seasonId);

      const res = await playerService.selfNominatePlayer({
        ...quickNominateData,
        auctionId: targetAuctionId,
        jerseyNumber: quickNominateData.jerseyNumber ? Number(quickNominateData.jerseyNumber) : null,
        requestedBasePrice: quickNominateData.requestedBasePrice,
      });

      setIsQuickNominateModalOpen(false);
      showSuccess(
        'Your profile has been nominated for the league and is waiting for administrator approval.',
        'Application Submitted! 🏏'
      );
      loadData();
    } catch (err: any) {
      const msg = err?.message || 'Failed to submit player nomination request.';
      showError(msg, 'Nomination Failed');
      setIsQuickNominateModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Full Nomination Form
  const handleSubmitForm = async () => {
    setErrorMessage(null);
    const selectedLeague = leagues.find(
      l => (l.auctionId?.toString() === formData.auctionId || l.seasonId?.toString() === formData.auctionId)
    );

    if (!selectedLeague || selectedLeague.status !== 'RegistrationOpen') {
      showError('This tournament is not currently accepting registrations.', 'Registration Unavailable');
      return;
    }

    if (!formData.auctionId || !formData.firstName || !formData.lastName || !formData.email || !formData.phoneNumber) {
      showError('Please fill in all mandatory fields (Name, Email, Phone, Tournament).', 'Missing Information');
      return;
    }

    if (!isUserLoggedIn && formData.password && formData.password.length < 6) {
      showError('Password must be at least 6 characters long.', 'Password Too Short');
      return;
    }

    if (!isUserLoggedIn && formData.password && formData.password !== formData.confirmPassword) {
      showError('Passwords do not match. Please verify your password confirmation.', 'Password Mismatch');
      return;
    }

    try {
      setIsSubmitting(true);
      const targetAuctionId = Number(formData.auctionId);
      const res = await playerService.selfNominatePlayer({
        ...formData,
        auctionId: targetAuctionId,
        jerseyNumber: formData.jerseyNumber ? Number(formData.jerseyNumber) : null,
        dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth).toISOString() : null,
      });

      setSuccessSummary({
        leagueName: selectedLeague.leagueName || selectedLeague.seasonName || 'Tournament',
        playerName: `${formData.firstName} ${formData.lastName}`.trim(),
        role: formatPlayerType(formData.playerType),
        basePrice: formData.requestedBasePrice,
      });

      showSuccess(
        'Your application is submitted and waiting for administrator review.',
        'Nomination Registered! 🏆'
      );
      loadData();
    } catch (err: any) {
      const msg = err?.message || '';
      if (
        msg.toLowerCase().includes('already applied') ||
        msg.toLowerCase().includes('already registered') ||
        msg.toLowerCase().includes('already exists') ||
        msg.toLowerCase().includes('duplicate')
      ) {
        setAlreadyAppliedLeague(selectedLeague);
        setAlreadyAppliedRegistration({
          playerName: `${formData.firstName} ${formData.lastName}`.trim() || user?.fullName || 'Registered Player',
          playerEmail: formData.email || user?.email || '',
          playerType: formData.playerType,
          basePrice: formData.requestedBasePrice,
          registrationStatus: 'Pending',
        });
        setIsAlreadyAppliedModalOpen(true);
      } else {
        showError(msg || 'Failed to submit player nomination. Please check details and try again.', 'Registration Error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered Leagues
  const filteredLeagues = useMemo(() => {
    return leagues.filter(l => {
      const name = (l.leagueName || l.seasonName || '').toLowerCase();
      const code = (l.seasonCode || '').toLowerCase();
      const q = searchQuery.toLowerCase();
      const matchesSearch = name.includes(q) || code.includes(q);

      if (!matchesSearch) return false;
      if (eventFilter === 'all') return true;
      if (eventFilter === 'open') return l.status === 'RegistrationOpen';
      if (eventFilter === 'upcoming') return l.status === 'RegistrationUpcoming';
      if (eventFilter === 'closed') return l.status === 'RegistrationClosed' || l.status === 'Completed' || l.status === 'Finished';
      return true;
    });
  }, [leagues, searchQuery, eventFilter]);

  const selectedLeagueObj = leagues.find(
    l => (l.auctionId?.toString() === formData.auctionId || l.seasonId?.toString() === formData.auctionId)
  );

  return (
    <ScreenContainer
      scrollable={false}
      safeAreaTop={false}
      padding={0}
      backgroundColor={colors.background}
    >
      <AppHeader
        title="Tournaments & Player Registration"
        showBack
        onBack={() => navigation.goBack()}
      />

      {/* Segmented Top Tabs */}
      <View style={[styles.tabBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.tabItem,
            activeTab === 'events' && [styles.tabItemActive, { borderBottomColor: colors.primary }],
          ]}
          onPress={() => setActiveTab('events')}
        >
          <AppIcon
            name="trophy"
            size={18}
            color={activeTab === 'events' ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'events' ? colors.primary : colors.textSecondary },
            ]}
          >
            Leagues & Nominations
          </Text>
          {leagues.length > 0 && (
            <View style={[styles.tabBadge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.tabBadgeText, { color: colors.primary }]}>{leagues.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabItem,
            activeTab === 'form' && [styles.tabItemActive, { borderBottomColor: colors.primary }],
          ]}
          onPress={() => setActiveTab('form')}
        >
          <AppIcon
            name="user-plus"
            size={18}
            color={activeTab === 'form' ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'form' ? colors.primary : colors.textSecondary },
            ]}
          >
            Nomination Form
          </Text>
        </TouchableOpacity>
      </View>

      {/* Scrollable Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'events' ? (
          /* TAB 1: LEAGUES & NOMINATIONS */
          <View style={styles.eventsContainer}>
            {/* Search and Filters */}
            <View style={[styles.filterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.searchBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <AppIcon name="search" size={16} color={colors.textMuted} />
                <TextInput
                  placeholder="Search tournaments, leagues, or codes..."
                  placeholderTextColor={colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  style={[styles.searchInput, { color: colors.textPrimary }]}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <AppIcon name="x" size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {(['all', 'open', 'upcoming', 'closed'] as const).map((key) => {
                  const isSelected = eventFilter === key;
                  const label = key === 'all' ? 'All Tournaments' : key === 'open' ? '🟢 Registration Open' : key === 'upcoming' ? '🟡 Upcoming' : '🔴 Closed';
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setEventFilter(key)}
                      style={[
                        styles.chip,
                        { borderColor: isSelected ? colors.primary : colors.border },
                        isSelected && { backgroundColor: colors.primaryLight },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: isSelected ? colors.primary : colors.textSecondary },
                        ]}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Existing Nominations Banner if user has any */}
            {myRegistrations.length > 0 && (
              <View style={[styles.myRegsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.myRegsHeader}>
                  <View style={styles.iconCircleBlue}>
                    <AppIcon name="check-circle" size={18} color="#2563EB" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.myRegsTitle, { color: colors.textPrimary }]}>My Active Nominations</Text>
                    <Text style={[styles.myRegsSub, { color: colors.textSecondary }]}>
                      You have {myRegistrations.length} registered player application(s)
                    </Text>
                  </View>
                </View>
                <View style={styles.myRegsList}>
                  {myRegistrations.slice(0, 3).map((reg: any, idx: number) => (
                    <View key={idx} style={[styles.myRegItem, { borderTopColor: colors.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.myRegItemName, { color: colors.textPrimary }]}>
                          {reg.auctionTitle || reg.seasonName || `Tournament #${reg.auctionId || reg.seasonId}`}
                        </Text>
                        <Text style={[styles.myRegItemSub, { color: colors.textMuted }]}>
                          Base: {formatCurrency(reg.basePrice || reg.requestedBasePrice || 20000000)} • Role: {formatPlayerType(reg.playerType)}
                        </Text>
                      </View>
                      <View style={[
                        styles.statusBadgeSmall,
                        { backgroundColor: reg.isApproved || reg.registrationStatus === 1 ? '#ECFDF5' : '#FEF3C7' }
                      ]}>
                        <Text style={[
                          styles.statusBadgeTextSmall,
                          { color: reg.isApproved || reg.registrationStatus === 1 ? '#059669' : '#D97706' }
                        ]}>
                          {reg.isApproved || reg.registrationStatus === 1 ? 'Approved' : 'Under Review'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Leagues Listing */}
            {isLoading ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loaderText, { color: colors.textSecondary }]}>Loading tournament drafts...</Text>
              </View>
            ) : filteredLeagues.length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <AppIcon name="award" size={40} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Tournaments Found</Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  {searchQuery ? 'Try adjusting your search query or filter.' : 'No active tournaments are currently scheduled.'}
                </Text>
              </View>
            ) : (
              filteredLeagues.map((league) => {
                const isOpen = league.status === 'RegistrationOpen';
                const isUpcoming = league.status === 'RegistrationUpcoming';
                const existing = getExistingRegistration(league);
                const hasApplied = Boolean(existing);

                return (
                  <View
                    key={league.auctionId || league.seasonId}
                    style={[styles.leagueCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    {/* Header */}
                    <View style={styles.leagueCardHeader}>
                      <View style={{ flex: 1, paddingRight: spacing.sm }}>
                        <View style={styles.leagueCodeRow}>
                          <Text style={[styles.leagueCode, { color: colors.primary }]}>
                            {league.seasonCode || 'SEASON'}
                          </Text>
                          {hasApplied && (
                            <View style={styles.appliedPill}>
                              <AppIcon name="check" size={10} color="#059669" />
                              <Text style={styles.appliedPillText}>APPLIED</Text>
                            </View>
                          )}
                        </View>
                        <Text style={[styles.leagueName, { color: colors.textPrimary }]}>
                          {league.leagueName || league.seasonName}
                        </Text>
                      </View>
                      <View style={[
                        styles.statusPill,
                        isOpen ? styles.statusPillOpen : isUpcoming ? styles.statusPillUpcoming : styles.statusPillClosed,
                      ]}>
                        <Text style={[
                          styles.statusPillText,
                          isOpen ? styles.statusTextOpen : isUpcoming ? styles.statusTextUpcoming : styles.statusTextClosed,
                        ]}>
                          {isOpen ? '🟢 OPEN' : isUpcoming ? '🟡 UPCOMING' : '🔴 CLOSED'}
                        </Text>
                      </View>
                    </View>

                    {/* Stats Grid */}
                    <View style={[styles.metaGrid, { backgroundColor: colors.background, borderColor: colors.border }]}>
                      <View style={styles.metaCol}>
                        <Text style={[styles.metaLabel, { color: colors.textMuted }]}>REGISTRATION FEE</Text>
                        <Text style={[styles.metaValue, { color: colors.textPrimary }]}>
                          {league.registrationFee ? formatCurrency(league.registrationFee) : 'FREE ENTRY'}
                        </Text>
                      </View>
                      <View style={styles.metaCol}>
                        <Text style={[styles.metaLabel, { color: colors.textMuted }]}>SLOTS FILLED</Text>
                        <Text style={[styles.metaValue, { color: colors.textPrimary }]}>
                          {league.registeredCount || 0} / {league.maxPlayers || 300}
                        </Text>
                      </View>
                      <View style={styles.metaCol}>
                        <Text style={[styles.metaLabel, { color: colors.textMuted }]}>DEADLINE</Text>
                        <Text style={[styles.metaValue, { color: colors.textPrimary }]}>
                          {league.registrationEndDate
                            ? new Date(league.registrationEndDate).toLocaleDateString()
                            : 'Open'}
                        </Text>
                      </View>
                    </View>

                    {/* Actions */}
                    <View style={styles.leagueCardFooter}>
                      {isOpen ? (
                        hasApplied ? (
                          <TouchableOpacity
                            style={[styles.btnOutline, { borderColor: '#10B981' }]}
                            onPress={() => {
                              setAlreadyAppliedLeague(league);
                              setAlreadyAppliedRegistration(existing);
                              setIsAlreadyAppliedModalOpen(true);
                            }}
                          >
                            <AppIcon name="check-circle" size={16} color="#059669" />
                            <Text style={[styles.btnOutlineText, { color: '#059669' }]}>View My Nomination</Text>
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity
                            style={[styles.btnPrimary, { backgroundColor: colors.primary }]}
                            onPress={() => handleOpenApplyModal(league)}
                          >
                            <AppIcon name="user-plus" size={16} color="#FFFFFF" />
                            <Text style={styles.btnPrimaryText}>Nominate Profile</Text>
                          </TouchableOpacity>
                        )
                      ) : (
                        <View style={[styles.btnDisabled, { backgroundColor: colors.background }]}>
                          <Text style={[styles.btnDisabledText, { color: colors.textMuted }]}>
                            {isUpcoming ? 'Registration Starts Soon' : 'Registration Closed'}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        ) : (
          /* TAB 2: FULL NOMINATION FORM */
          <View style={styles.formContainer}>
            {/* Header info */}
            <View style={[styles.formIntroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.introHeader}>
                <View style={styles.iconCircleBlue}>
                  <AppIcon name="award" size={20} color="#2563EB" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.introTitle, { color: colors.textPrimary }]}>Player Draft Nomination</Text>
                  <Text style={[styles.introSub, { color: colors.textSecondary }]}>
                    Complete your sports credentials to enter the upcoming player auctions.
                  </Text>
                </View>
              </View>
            </View>

            {successSummary ? (
              <View style={[styles.successCard, { backgroundColor: colors.surface, borderColor: '#10B981' }]}>
                <View style={styles.successIconCircle}>
                  <AppIcon name="check-circle" size={32} color="#059669" />
                </View>
                <Text style={[styles.successTitle, { color: colors.textPrimary }]}>Nomination Submitted!</Text>
                <Text style={[styles.successSub, { color: colors.textSecondary }]}>
                  Your player profile has been submitted for {successSummary.leagueName}.
                </Text>

                <View style={[styles.summaryBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Player Name:</Text>
                    <Text style={[styles.summaryVal, { color: colors.textPrimary }]}>{successSummary.playerName}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Role:</Text>
                    <Text style={[styles.summaryVal, { color: colors.textPrimary }]}>{successSummary.role}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Base Price:</Text>
                    <Text style={[styles.summaryVal, { color: colors.textPrimary }]}>{formatCurrency(successSummary.basePrice)}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.btnPrimary, { backgroundColor: colors.primary, marginTop: spacing.md }]}
                  onPress={() => {
                    setSuccessSummary(null);
                    setActiveTab('events');
                  }}
                >
                  <Text style={styles.btnPrimaryText}>Back to Tournaments</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {/* Select Tournament */}
                <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>SELECT TOURNAMENT *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tournamentSelectRow}>
                  {leagues.map((l) => {
                    const isSelected = (l.auctionId?.toString() === formData.auctionId || l.seasonId?.toString() === formData.auctionId);
                    return (
                      <TouchableOpacity
                        key={l.auctionId || l.seasonId}
                        onPress={() => setFormData(prev => ({ ...prev, auctionId: (l.auctionId || l.seasonId).toString() }))}
                        style={[
                          styles.tournamentChip,
                          { borderColor: isSelected ? colors.primary : colors.border },
                          isSelected && { backgroundColor: colors.primaryLight },
                        ]}
                      >
                        <Text style={[styles.tournamentChipText, { color: isSelected ? colors.primary : colors.textPrimary }]}>
                          {l.leagueName || l.seasonName}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Personal Information */}
                <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>1. Personal Information</Text>

                <View style={styles.inputRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>First Name *</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="e.g. Virat"
                      placeholderTextColor={colors.textMuted}
                      value={formData.firstName}
                      onChangeText={(v) => setFormData(p => ({ ...p, firstName: v }))}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Last Name *</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="e.g. Kohli"
                      placeholderTextColor={colors.textMuted}
                      value={formData.lastName}
                      onChangeText={(v) => setFormData(p => ({ ...p, lastName: v }))}
                    />
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Email Address *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder="player@cricket.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={formData.email}
                  onChangeText={(v) => setFormData(p => ({ ...p, email: v }))}
                />

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Phone Number *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder="+91 9876543210"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="phone-pad"
                  value={formData.phoneNumber}
                  onChangeText={(v) => setFormData(p => ({ ...p, phoneNumber: v }))}
                />

                <View style={styles.inputRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>City / State</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="Mumbai"
                      placeholderTextColor={colors.textMuted}
                      value={formData.city}
                      onChangeText={(v) => setFormData(p => ({ ...p, city: v }))}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Country</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="India"
                      placeholderTextColor={colors.textMuted}
                      value={formData.country}
                      onChangeText={(v) => setFormData(p => ({ ...p, country: v }))}
                    />
                  </View>
                </View>

                {/* Cricket Skills */}
                <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>2. Cricket Playing Profile</Text>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Playing Role</Text>
                <View style={styles.rolePickerRow}>
                  {[
                    { label: 'Batsman', val: 1 },
                    { label: 'Bowler', val: 2 },
                    { label: 'All-Rounder', val: 3 },
                    { label: 'Wicketkeeper', val: 4 },
                  ].map((item) => (
                    <TouchableOpacity
                      key={item.val}
                      onPress={() => setFormData(p => ({ ...p, playerType: item.val }))}
                      style={[
                        styles.roleChip,
                        { borderColor: formData.playerType === item.val ? colors.primary : colors.border },
                        formData.playerType === item.val && { backgroundColor: colors.primaryLight },
                      ]}
                    >
                      <Text style={[styles.roleChipText, { color: formData.playerType === item.val ? colors.primary : colors.textPrimary }]}>
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.inputRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Batting Style</Text>
                    <View style={styles.styleToggle}>
                      <TouchableOpacity
                        onPress={() => setFormData(p => ({ ...p, battingStyle: 1 }))}
                        style={[
                          styles.styleBtn,
                          formData.battingStyle === 1 && { backgroundColor: colors.primary },
                        ]}
                      >
                        <Text style={[styles.styleBtnText, { color: formData.battingStyle === 1 ? '#FFF' : colors.textSecondary }]}>Right-Hand</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => setFormData(p => ({ ...p, battingStyle: 2 }))}
                        style={[
                          styles.styleBtn,
                          formData.battingStyle === 2 && { backgroundColor: colors.primary },
                        ]}
                      >
                        <Text style={[styles.styleBtnText, { color: formData.battingStyle === 2 ? '#FFF' : colors.textSecondary }]}>Left-Hand</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Bowling Type</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder="e.g. Right-arm Fast Medium, Left-arm Orthodox"
                  placeholderTextColor={colors.textMuted}
                  value={formData.bowlingType}
                  onChangeText={(v) => setFormData(p => ({ ...p, bowlingType: v }))}
                />

                <View style={styles.inputRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Jersey Number</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="18"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="numeric"
                      value={formData.jerseyNumber}
                      onChangeText={(v) => setFormData(p => ({ ...p, jerseyNumber: v }))}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Requested Base Price (INR ₹)</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="20000000"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="numeric"
                      value={formData.requestedBasePrice.toString()}
                      onChangeText={(v) => setFormData(p => ({ ...p, requestedBasePrice: Number(v) || 20000000 }))}
                    />
                  </View>
                </View>

                {/* Profile Photo Preset */}
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Profile Photo Preset</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.avatarRow}>
                  {AVATAR_PRESETS.map((preset, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => setFormData(p => ({ ...p, profileImage: preset.url }))}
                      style={[
                        styles.avatarThumbWrapper,
                        formData.profileImage === preset.url && { borderColor: colors.primary, borderWidth: 2 },
                      ]}
                    >
                      <Image source={{ uri: preset.url }} style={styles.avatarThumb} />
                      <Text style={[styles.avatarLabel, { color: colors.textSecondary }]}>{preset.label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Guest Account Password if not logged in */}
                {!isUserLoggedIn && (
                  <>
                    <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>3. Account Security (For Checking Status)</Text>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Create Password *</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="Min 6 characters"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry
                      value={formData.password}
                      onChangeText={(v) => setFormData(p => ({ ...p, password: v }))}
                    />
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Confirm Password *</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="Re-enter password"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry
                      value={formData.confirmPassword}
                      onChangeText={(v) => setFormData(p => ({ ...p, confirmPassword: v }))}
                    />
                  </>
                )}

                {/* Submit button */}
                <TouchableOpacity
                  style={[styles.submitButton, { backgroundColor: colors.primary }]}
                  onPress={handleSubmitForm}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <AppIcon name="check-circle" size={18} color="#FFFFFF" />
                      <Text style={styles.submitButtonText}>Submit Nomination Application</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* MODAL 1: 1-Click Quick Nominate Modal */}
      <Modal
        visible={isQuickNominateModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsQuickNominateModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <View style={styles.iconCircleBlue}>
                <AppIcon name="award" size={20} color="#2563EB" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Confirm League Nomination</Text>
                <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
                  {selectedLeagueForModal?.leagueName || selectedLeagueForModal?.seasonName}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsQuickNominateModalOpen(false)}>
                <AppIcon name="x" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={[styles.modalInfoBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Nominee:</Text>
                  <Text style={[styles.summaryVal, { color: colors.textPrimary }]}>
                    {quickNominateData.firstName} {quickNominateData.lastName}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Email:</Text>
                  <Text style={[styles.summaryVal, { color: colors.textPrimary }]}>{quickNominateData.email}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Playing Role:</Text>
                  <Text style={[styles.summaryVal, { color: colors.textPrimary }]}>
                    {formatPlayerType(quickNominateData.playerType)}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Base Price:</Text>
                  <Text style={[styles.summaryVal, { color: colors.textPrimary }]}>
                    {formatCurrency(quickNominateData.requestedBasePrice)}
                  </Text>
                </View>
              </View>

              <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: spacing.md }]}>
                Jersey Number (Optional)
              </Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="e.g. 7"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={quickNominateData.jerseyNumber}
                onChangeText={(v) => setQuickNominateData(p => ({ ...p, jerseyNumber: v }))}
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.btnCancel, { borderColor: colors.border }]}
                onPress={() => setIsQuickNominateModalOpen(false)}
              >
                <Text style={[styles.btnCancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnConfirm, { backgroundColor: colors.primary }]}
                onPress={handleConfirmQuickNomination}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.btnConfirmText}>Confirm & Apply</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL 2: Already Applied Pop-Up Modal */}
      <Modal
        visible={isAlreadyAppliedModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAlreadyAppliedModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <View style={styles.iconCircleGreen}>
                <AppIcon name="check-circle" size={20} color="#059669" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Nomination On File</Text>
                <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
                  {alreadyAppliedLeague?.leagueName || alreadyAppliedLeague?.seasonName}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsAlreadyAppliedModalOpen(false)}>
                <AppIcon name="x" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={[styles.modalBodyText, { color: colors.textSecondary }]}>
                You have already registered an application for this league draft. The auction organizers have your details on file.
              </Text>

              <View style={[styles.modalInfoBox, { backgroundColor: colors.background, borderColor: colors.border, marginTop: spacing.md }]}>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Player Name:</Text>
                  <Text style={[styles.summaryVal, { color: colors.textPrimary }]}>
                    {alreadyAppliedRegistration?.playerName || user?.fullName || 'Registered Player'}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Current Status:</Text>
                  <Text style={[styles.summaryVal, { color: '#059669', fontWeight: '700' }]}>
                    {alreadyAppliedRegistration?.isApproved ? 'Approved for Auction Pool' : 'Under Review'}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Base Price:</Text>
                  <Text style={[styles.summaryVal, { color: colors.textPrimary }]}>
                    {formatCurrency(alreadyAppliedRegistration?.basePrice || 20000000)}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.btnConfirm, { backgroundColor: colors.primary, flex: 1 }]}
                onPress={() => setIsAlreadyAppliedModalOpen(false)}
              >
                <Text style={styles.btnConfirmText}>Got it</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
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
    gap: spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  tabBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    marginLeft: 2,
  },
  tabBadgeText: {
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
  eventsContainer: {
    gap: spacing.md,
  },
  filterCard: {
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    height: 40,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    gap: spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  chipRow: {
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.round,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  myRegsCard: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  myRegsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  myRegsTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  myRegsSub: {
    fontSize: 12,
  },
  myRegsList: {
    marginTop: spacing.sm,
  },
  myRegItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
  },
  myRegItemName: {
    fontSize: 13,
    fontWeight: '600',
  },
  myRegItemSub: {
    fontSize: 11,
  },
  statusBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeTextSmall: {
    fontSize: 10,
    fontWeight: '700',
  },
  loaderBox: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  loaderText: {
    fontSize: 13,
  },
  emptyBox: {
    padding: spacing.xl,
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing.xs,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
  },
  leagueCard: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  leagueCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  leagueCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 2,
  },
  leagueCode: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  appliedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  appliedPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#059669',
  },
  leagueName: {
    fontSize: 16,
    fontWeight: '800',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.round,
  },
  statusPillOpen: {
    backgroundColor: '#ECFDF5',
  },
  statusPillUpcoming: {
    backgroundColor: '#FEF3C7',
  },
  statusPillClosed: {
    backgroundColor: '#FEE2E2',
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusTextOpen: {
    color: '#059669',
  },
  statusTextUpcoming: {
    color: '#D97706',
  },
  statusTextClosed: {
    color: '#DC2626',
  },
  metaGrid: {
    flexDirection: 'row',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    padding: spacing.sm,
  },
  metaCol: {
    flex: 1,
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: '700',
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  leagueCardFooter: {
    flexDirection: 'row',
  },
  btnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    gap: spacing.xs,
  },
  btnPrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  btnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    gap: spacing.xs,
  },
  btnOutlineText: {
    fontSize: 13,
    fontWeight: '700',
  },
  btnDisabled: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  btnDisabledText: {
    fontSize: 12,
    fontWeight: '600',
  },
  formContainer: {
    gap: spacing.md,
  },
  formIntroCard: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  introHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  introTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  introSub: {
    fontSize: 12,
    marginTop: 2,
  },
  formCard: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  input: {
    height: 42,
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    fontSize: 13,
  },
  inputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tournamentSelectRow: {
    gap: spacing.xs,
    paddingVertical: 4,
  },
  tournamentChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  tournamentChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  rolePickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  roleChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  roleChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  styleToggle: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: 4,
  },
  styleBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  styleBtnText: {
    fontSize: 12,
    fontWeight: '700',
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
    width: 60,
    height: 60,
    borderRadius: borderRadius.round,
  },
  avatarLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  successCard: {
    padding: spacing.xl,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  successIconCircle: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.round,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  successSub: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  summaryBox: {
    width: '100%',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    padding: spacing.md,
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 12,
  },
  summaryVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    width: '100%',
    maxWidth: 420,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  iconCircleBlue: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.round,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleGreen: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.round,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 12,
  },
  modalBody: {
    padding: spacing.md,
  },
  modalBodyText: {
    fontSize: 13,
    lineHeight: 18,
  },
  modalInfoBox: {
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    padding: spacing.sm,
    gap: 6,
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
});
