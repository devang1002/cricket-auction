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
import { teamService } from '../../services/api/teamService';
import { playerService } from '../../services/api/playerService';
import { seasonService } from '../../services/api/seasonService';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

const COLOR_PRESETS = [
  '#0F172A', '#1E40AF', '#2563EB', '#0D9488', '#059669', '#DC2626', '#D97706', '#7C3AED', '#64748B',
];

const LOGO_PRESETS = [
  { label: 'Royal Lion', url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150' },
  { label: 'Golden Falcon', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150' },
  { label: 'Blue Shield', url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150' },
  { label: 'Fire Tiger', url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150' },
];

export const TournamentsFranchiseRegistrationScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const { showSuccess, showError, showToast } = useDialog();
  const isUserLoggedIn = Boolean(user || isAuthenticated);

  // Main Tab: 'events' | 'form'
  const [activeTab, setActiveTab] = useState<'events' | 'form'>(
    route.params?.initialTab === 'form' ? 'form' : 'events'
  );

  // Data states
  const [leagues, setLeagues] = useState<any[]>([]);
  const [allTeams, setAllTeams] = useState<any[]>([]);
  const [userFranchises, setUserFranchises] = useState<any[]>([]);
  const [appliedFranchises, setAppliedFranchises] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Filter & Search states
  const [eventFilter, setEventFilter] = useState<'all' | 'open' | 'upcoming' | 'closed'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Confirmation / Direct Apply Modal State
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedLeagueForModal, setSelectedLeagueForModal] = useState<any | null>(null);
  const [confirmDirectData, setConfirmDirectData] = useState({
    teamName: '',
    shortCode: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    homeCity: '',
    requestedPurse: 1000000000,
  });

  // Squad Inspection Modal State
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [selectedSquadLeague, setSelectedSquadLeague] = useState<any | null>(null);
  const [squadModalTeams, setSquadModalTeams] = useState<any[]>([]);
  const [selectedModalTeamId, setSelectedModalTeamId] = useState<number | null>(null);
  const [modalSquad, setModalSquad] = useState<any[]>([]);
  const [isLoadingSquad, setIsLoadingSquad] = useState(false);

  // Already Applied Pop-Up Modal State
  const [isAlreadyAppliedModalOpen, setIsAlreadyAppliedModalOpen] = useState(false);
  const [alreadyAppliedLeague, setAlreadyAppliedLeague] = useState<any | null>(null);
  const [alreadyAppliedFranchise, setAlreadyAppliedFranchise] = useState<any | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    seasonId: '',
    teamName: '',
    shortCode: '',
    logo: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150',
    primaryColor: '#1E40AF',
    secondaryColor: '#F59E0B',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    managerName: '',
    homeCity: '',
    requestedPurse: 1000000000,
    password: '',
    confirmPassword: '',
    applicationNotes: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successSummary, setSuccessSummary] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Initialize and load data
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [leaguesRes, teamsRes] = await Promise.all([
        playerService.getActiveLeagues().catch(() => ({ data: [] } as any)),
        teamService.getTeams({ pageSize: 150 }).catch(() => ({ data: [] } as any)),
      ]);

      const leagueList = Array.isArray(leaguesRes.data)
        ? leaguesRes.data
        : (leaguesRes as any)?.data?.data || [];
      setLeagues(leagueList);

      const teamsList = Array.isArray(teamsRes.data)
        ? teamsRes.data
        : (teamsRes as any)?.data?.items || (teamsRes as any)?.data || [];
      setAllTeams(teamsList);

      // Filter user's existing franchises
      let myTeams: any[] = [];
      if (user) {
        const userEmail = (user.email || '').trim().toLowerCase();
        const userFull = (user.fullName || '').trim().toLowerCase();
        const userName = (user.username || '').trim().toLowerCase();
        const userTeamName = (user.teamName || '').trim().toLowerCase();

        myTeams = teamsList.filter((t: any) => {
          if (user.teamId && Number(t.id) === Number(user.teamId)) return true;
          if (userEmail && t.ownerEmail && t.ownerEmail.trim().toLowerCase() === userEmail) return true;
          if (userFull && t.ownerName && t.ownerName.trim().toLowerCase() === userFull) return true;
          if (userName && t.ownerName && t.ownerName.trim().toLowerCase() === userName) return true;
          if (userTeamName && t.teamName && t.teamName.trim().toLowerCase() === userTeamName) return true;
          return false;
        });

        // Also fetch by specific ID if user has teamId not found in paginated teams (exact web-parity)
        if (user.teamId && !myTeams.some((t) => Number(t.id) === Number(user.teamId))) {
          try {
            const specificRes = await teamService.getTeamById(Number(user.teamId));
            if (specificRes && specificRes.data && (specificRes.data as any).id) {
              myTeams.push(specificRes.data);
            }
          } catch {}
        }
      }
      setUserFranchises(myTeams);

      // Handle query / route param seasonId
      const targetSeasonId = route.params?.seasonId;
      if (targetSeasonId && leagueList.length > 0) {
        const found = leagueList.find(
          (l: any) =>
            Number(l.seasonId || l.auctionId || l.id) === Number(targetSeasonId)
        );
        if (found) {
          setFormData((prev) => ({
            ...prev,
            seasonId: (found.seasonId || found.auctionId || found.id).toString(),
            requestedPurse: found.franchiseDefaultPurse || found.defaultPurse || 1000000000,
          }));
        }
      } else if (leagueList.length > 0) {
        const firstOpen = leagueList.find((l: any) => l.status === 'RegistrationOpen' || l.status === 1);
        const sel = firstOpen || leagueList[0];
        setFormData((prev) => ({
          ...prev,
          seasonId: (sel.seasonId || sel.auctionId || sel.id).toString(),
          requestedPurse: sel.franchiseDefaultPurse || sel.defaultPurse || 1000000000,
        }));
      }
    } catch (err) {
      console.error('Error loading tournament leagues data', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [user, route.params?.seasonId]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      loadData();
    });
    return () => cancelAnimationFrame(frame);
  }, [loadData]);

  // Autofill form when user is present
  useEffect(() => {
    if (user) {
      const defaultTeamName = user.teamName || (user.fullName ? `${user.fullName} XI` : 'My Franchise');
      const defaultShortCode = user.teamName
        ? user.teamName.slice(0, 3).toUpperCase()
        : user.fullName
        ? user.fullName.slice(0, 3).toUpperCase()
        : 'FRN';

      setFormData((prev) => ({
        ...prev,
        teamName: prev.teamName || defaultTeamName,
        shortCode: prev.shortCode || defaultShortCode,
        ownerName: prev.ownerName || user.fullName || user.username || '',
        ownerEmail: prev.ownerEmail || user.email || '',
        ownerPhone: prev.ownerPhone || user.phoneNumber || '',
        managerName: prev.managerName || user.fullName || user.username || '',
      }));
    }
  }, [user]);

  // Mark franchise as applied helper
  const markFranchiseSeasonAsApplied = (seasonId: number, details?: any) => {
    setAppliedFranchises((prev) => [
      ...prev.filter((f) => Number(f.seasonId) !== seasonId),
      {
        seasonId,
        teamName: details?.teamName || formData.teamName || user?.teamName || `${user?.fullName || 'My'} Franchise`,
        shortCode: (details?.shortCode || formData.shortCode || (user?.teamName ? user.teamName.slice(0, 3) : 'FRN')).toUpperCase(),
        ownerName: details?.ownerName || user?.fullName || formData.ownerName || 'Franchise Owner',
        ownerEmail: details?.ownerEmail || user?.email || formData.ownerEmail || '',
        requestedPurse: details?.requestedPurse || formData.requestedPurse || 1000000000,
        status: 'Pending Review',
      },
    ]);
  };

  // Determine if user has already registered for a league
  const getExistingFranchise = (league: any) => {
    const seasonId = Number(league.seasonId || league.auctionId || league.id);
    if (!seasonId) return null;

    // Check user's teams in this season
    const matched = userFranchises.find((t) => Number(t.seasonId) === seasonId);
    if (matched) {
      return {
        seasonId,
        teamId: matched.id,
        teamName: matched.teamName,
        shortCode: (matched.shortCode || (matched.teamName ? matched.teamName.slice(0, 3) : 'FRN')).toUpperCase(),
        ownerName: matched.ownerName || user?.fullName || 'Franchise Owner',
        ownerEmail: matched.ownerEmail || user?.email || '',
        requestedPurse: matched.initialPurse || league.franchiseDefaultPurse || 1000000000,
        status: matched.status ? 'Active Team' : 'Pending Approval',
      };
    }

    // Check in-session applied state
    const appliedMatch = appliedFranchises.find((f) => Number(f.seasonId) === seasonId);
    if (appliedMatch) return appliedMatch;

    return null;
  };

  // Handle opening Apply confirmation modal
  const handleOpenApplyModal = (league: any) => {
    const existing = getExistingFranchise(league);
    if (existing) {
      setAlreadyAppliedLeague(league);
      setAlreadyAppliedFranchise(existing);
      setIsAlreadyAppliedModalOpen(true);
      return;
    }

    const targetSeasonId = (league.seasonId || league.auctionId || league.id).toString();
    setSelectedLeagueForModal(league);

    const defaultTeamName = user?.teamName || formData.teamName || (user?.fullName ? `${user.fullName} XI` : 'Premier Franchise');
    const defaultShortCode = formData.shortCode || (user?.teamName ? user.teamName.slice(0, 3).toUpperCase() : (user?.fullName ? user.fullName.slice(0, 3).toUpperCase() : 'FRN'));

    setConfirmDirectData({
      teamName: defaultTeamName,
      shortCode: defaultShortCode,
      ownerName: user?.fullName || user?.username || formData.ownerName || '',
      ownerEmail: user?.email || formData.ownerEmail || '',
      ownerPhone: user?.phoneNumber || formData.ownerPhone || '',
      homeCity: formData.homeCity || '',
      requestedPurse: league.franchiseDefaultPurse || league.defaultPurse || 1000000000,
    });

    setFormData((prev) => ({
      ...prev,
      seasonId: targetSeasonId,
      teamName: defaultTeamName,
      shortCode: defaultShortCode,
      requestedPurse: league.franchiseDefaultPurse || league.defaultPurse || 1000000000,
    }));

    setIsConfirmModalOpen(true);
  };

  // Handle opening Squad Inspection Modal
  const handleOpenSquadModal = async (league: any) => {
    setSelectedSquadLeague(league);
    setIsSquadModalOpen(true);
    setIsLoadingSquad(true);

    try {
      const targetSeasonId = Number(league.seasonId || league.auctionId || league.id);
      const res = await teamService.getTeams({ seasonId: targetSeasonId, pageSize: 50 });
      const teams = Array.isArray(res.data) ? res.data : (res as any)?.data?.items || [];
      setSquadModalTeams(teams);

      // Select user's team or the first team
      let targetTeam = teams.find(
        (t: any) =>
          (user?.teamId && t.id === user.teamId) ||
          (Boolean(user?.teamName && t.teamName) && (t.teamName || '').toLowerCase() === (user!.teamName || '').toLowerCase()) ||
          (Boolean(user?.email && t.ownerEmail) && (t.ownerEmail || '').toLowerCase() === (user!.email || '').toLowerCase())
      ) || teams[0];

      if (targetTeam) {
        setSelectedModalTeamId(targetTeam.id);
        const squadRes = await teamService.getTeamSquad(targetTeam.id);
        const squadList = Array.isArray(squadRes.data) ? squadRes.data : [];
        setModalSquad(squadList);
      } else {
        setSelectedModalTeamId(null);
        setModalSquad([]);
      }
    } catch (e) {
      console.error('Failed to load team squad', e);
      setSquadModalTeams([]);
      setModalSquad([]);
    } finally {
      setIsLoadingSquad(false);
    }
  };

  // Select team in squad modal
  const handleSelectSquadTeam = async (teamId: number) => {
    setSelectedModalTeamId(teamId);
    setIsLoadingSquad(true);
    try {
      const squadRes = await teamService.getTeamSquad(teamId);
      const squadList = Array.isArray(squadRes.data) ? squadRes.data : [];
      setModalSquad(squadList);
    } catch (e) {
      console.error(e);
      setModalSquad([]);
    } finally {
      setIsLoadingSquad(false);
    }
  };

  // Confirm Application ("YES, SEND NOMINATION REQUEST TO SUPERADMIN")
  const handleConfirmDirectApplication = async () => {
    if (!selectedLeagueForModal) return;

    try {
      setIsSubmitting(true);
      const targetSeasonId = Number(selectedLeagueForModal.seasonId || selectedLeagueForModal.auctionId || selectedLeagueForModal.id);

      const payload = {
        seasonId: targetSeasonId,
        teamName: confirmDirectData.teamName.trim() || formData.teamName || `${user?.fullName || 'My'} Franchise`,
        shortCode: (confirmDirectData.shortCode.trim() || formData.shortCode || 'FRN').toUpperCase(),
        logo: formData.logo || '',
        primaryColor: formData.primaryColor || '#1E40AF',
        secondaryColor: formData.secondaryColor || '#F59E0B',
        ownerName: confirmDirectData.ownerName.trim() || user?.fullName || '',
        ownerEmail: confirmDirectData.ownerEmail.trim() || user?.email || '',
        ownerPhone: confirmDirectData.ownerPhone.trim() || user?.phoneNumber || '',
        managerName: user?.fullName || confirmDirectData.ownerName || '',
        homeCity: confirmDirectData.homeCity || formData.homeCity || '',
        requestedPurse: confirmDirectData.requestedPurse || selectedLeagueForModal.franchiseDefaultPurse || 1000000000,
      };

      // Always route franchise registration to SuperAdmin for approval (just like web app)
      const pubRes = await teamService.registerFranchise(payload);
      if (!pubRes.success) {
        throw new Error(pubRes.message || 'Failed to submit franchise application.');
      }
      const registeredTeam = pubRes.data;

      markFranchiseSeasonAsApplied(targetSeasonId, registeredTeam || payload);
      await loadData();

      setSuccessSummary({
        teamName: payload.teamName,
        shortCode: payload.shortCode,
        ownerName: payload.ownerName,
        ownerEmail: payload.ownerEmail,
        leagueName: selectedLeagueForModal.leagueName,
        seasonCode: selectedLeagueForModal.seasonCode,
        requestedPurse: payload.requestedPurse,
        isDirect: false,
      });

      setIsConfirmModalOpen(false);
      showSuccess(
        `Franchise nomination for "${payload.teamName}" sent to SuperAdmin! It is now pending approval.`,
        'Application Sent to SuperAdmin 🏏'
      );
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to submit application.';
      showError(msg, 'Application Notice');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Full Application Form
  const handleSubmitForm = async () => {
    setErrorMessage(null);

    const selectedLeagueObj = leagues.find(
      (l) => (l.seasonId || l.auctionId || l.id)?.toString() === formData.seasonId?.toString()
    );

    if (!selectedLeagueObj) {
      setErrorMessage('Please select a target tournament.');
      showError('Please select a target tournament.', 'Validation Error');
      return;
    }

    if (!formData.teamName.trim() || !formData.shortCode.trim() || !formData.ownerName.trim() || !formData.ownerEmail.trim()) {
      setErrorMessage('Please fill in all mandatory fields (*).');
      showError('Please fill in all mandatory fields (*).', 'Validation Error');
      return;
    }

    if (!isUserLoggedIn) {
      if (!formData.password || formData.password.length < 6) {
        setErrorMessage('Please provide an account password of at least 6 characters.');
        showError('Please provide an account password of at least 6 characters.', 'Validation Error');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setErrorMessage('Passwords do not match.');
        showError('Passwords do not match.', 'Validation Error');
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const targetSeasonId = Number(selectedLeagueObj.seasonId || selectedLeagueObj.auctionId || selectedLeagueObj.id);

      const pubRes = await teamService.registerFranchise({
        ...formData,
        seasonId: targetSeasonId,
        shortCode: formData.shortCode.trim().toUpperCase(),
      });

      if (!pubRes.success) {
        throw new Error(pubRes.message || 'Failed to submit franchise application.');
      }

      markFranchiseSeasonAsApplied(targetSeasonId, pubRes.data);
      await loadData();

      setSuccessSummary({
        teamName: formData.teamName,
        shortCode: formData.shortCode.trim().toUpperCase(),
        ownerName: formData.ownerName,
        ownerEmail: formData.ownerEmail,
        leagueName: selectedLeagueObj.leagueName,
        seasonCode: selectedLeagueObj.seasonCode,
        requestedPurse: formData.requestedPurse,
        isDirect: false,
      });

      showSuccess(
        isUserLoggedIn
          ? 'Your franchise application has been submitted and is pending SuperAdmin review and approval!'
          : 'Your franchise nomination and account credentials have been created! Awaiting SuperAdmin approval.',
        'Application Sent to SuperAdmin! 🏏'
      );
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to submit application.';
      setErrorMessage(msg);
      showError(msg, 'Application Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered Leagues
  const filteredLeagues = useMemo(() => {
    return leagues.filter((league) => {
      const name = (league.leagueName || league.name || '').toLowerCase();
      const code = (league.seasonCode || league.code || '').toLowerCase();
      const desc = (league.description || '').toLowerCase();
      const query = searchQuery.toLowerCase();

      const matchesSearch = name.includes(query) || code.includes(query) || desc.includes(query);
      if (!matchesSearch) return false;

      const isCompleted = league.status === 'Completed' || league.status === 'Finished' || league.status === 2;
      const isClosed = league.status === 'RegistrationClosed';
      const isUpcoming = league.status === 'RegistrationUpcoming';
      const isOpen = league.status === 'RegistrationOpen' || league.status === 1 || (!isCompleted && !isClosed && !isUpcoming);

      if (eventFilter === 'all') return true;
      if (eventFilter === 'open') return isOpen;
      if (eventFilter === 'upcoming') return isUpcoming;
      if (eventFilter === 'closed') return isClosed || isCompleted;

      return true;
    });
  }, [leagues, searchQuery, eventFilter]);

  const activeModalTeam = squadModalTeams.find((t) => t.id === selectedModalTeamId);

  return (
    <ScreenContainer
      scrollable={false}
      padding={0}
      safeAreaTop={false}
      backgroundColor={colors.background}
    >
      <AppHeader
        title="Tournaments & Franchise"
        subtitle="Nominate and register your cricket franchise squad"
        showBack
        onBack={() => navigation.goBack()}
        rightIcon="refresh-cw"
        onRightPress={loadData}
      />

      {/* Top Segmented Tabs: Upcoming Tournaments vs Application Form */}
      <View style={[styles.segmentTabBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.segmentTab,
            activeTab === 'events' && [styles.segmentTabActive, { borderBottomColor: colors.primary }],
          ]}
          onPress={() => setActiveTab('events')}
          activeOpacity={0.8}
        >
          <AppIcon
            name="award"
            size={18}
            color={activeTab === 'events' ? colors.primary : colors.textSecondary}
          />
          <Text
            style={[
              styles.segmentTabText,
              { color: activeTab === 'events' ? colors.primary : colors.textSecondary },
              activeTab === 'events' && styles.segmentTabTextActive,
            ]}
          >
            Upcoming Tournaments ({leagues.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.segmentTab,
            activeTab === 'form' && [styles.segmentTabActive, { borderBottomColor: colors.primary }],
          ]}
          onPress={() => setActiveTab('form')}
          activeOpacity={0.8}
        >
          <AppIcon
            name="file-text"
            size={18}
            color={activeTab === 'form' ? colors.primary : colors.textSecondary}
          />
          <Text
            style={[
              styles.segmentTabText,
              { color: activeTab === 'events' ? colors.textSecondary : colors.primary },
              activeTab === 'form' && styles.segmentTabTextActive,
            ]}
          >
            Application Form
          </Text>
        </TouchableOpacity>
      </View>

      {/* ========================================================================= */}
      {/* TAB 1: UPCOMING TOURNAMENTS & REGISTRATION PORTAL */}
      {/* ========================================================================= */}
      {activeTab === 'events' && (
        <ScrollView
          style={styles.flex1}
          contentContainerStyle={styles.scrollContent}
          removeClippedSubviews={Platform.OS === 'android'}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData();
              }}
              colors={[colors.primary]}
            />
          }
        >
          {/* Search & Filter Header */}
          <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AppIcon name="search" size={18} color={colors.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search tournaments, leagues, or season code..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <AppIcon name="x" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipContainer}
          >
            {[
              { id: 'all', label: 'All Tournaments' },
              { id: 'open', label: 'Open for Registration' },
              { id: 'upcoming', label: 'Upcoming Window' },
              { id: 'closed', label: 'Closed / Concluded' },
            ].map((chip) => {
              const isSelected = eventFilter === chip.id;
              return (
                <TouchableOpacity
                  key={chip.id}
                  onPress={() => setEventFilter(chip.id as any)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: isSelected ? colors.white : colors.textSecondary, fontWeight: isSelected ? '700' : '500' },
                    ]}
                  >
                    {chip.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Tournaments List */}
          {isLoading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Loading active tournament events...
              </Text>
            </View>
          ) : filteredLeagues.length === 0 ? (
            <View style={[styles.emptyContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <AppIcon name="trophy" size={42} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No Tournaments Found</Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                No tournaments match your current filter or search criteria.
              </Text>
            </View>
          ) : (
            <View style={styles.tournamentCardsList}>
              {filteredLeagues.map((league) => {
                const isCompleted = league.status === 'Completed' || league.status === 'Finished' || league.status === 2;
                const isClosed = league.status === 'RegistrationClosed';
                const isUpcoming = league.status === 'RegistrationUpcoming';
                const isOpen = league.status === 'RegistrationOpen' || league.status === 1 || (!isCompleted && !isClosed && !isUpcoming);

                const existingFranchise = getExistingFranchise(league);

                return (
                  <View
                    key={league.seasonId || league.auctionId || league.id}
                    style={[
                      styles.leagueCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: existingFranchise ? '#10B981' : isOpen ? colors.border : colors.border,
                      },
                    ]}
                  >
                    {/* Card Top Banner */}
                    <View style={[styles.cardHeader, { borderBottomColor: colors.border }]}>
                      <View style={styles.headerLeft}>
                        <View style={[styles.seasonCodeBadge, { backgroundColor: '#F59E0B20', borderColor: '#F59E0B60' }]}>
                          <Text style={styles.seasonCodeText}>
                            {league.seasonCode || league.code || 'LEAGUE'}
                          </Text>
                        </View>
                        {existingFranchise && (
                          existingFranchise.status === 'Active Team' || existingFranchise.status === true ? (
                            <View style={[styles.appliedBadge, { backgroundColor: '#10B98120', borderColor: '#10B98160' }]}>
                              <AppIcon name="check" size={12} color="#10B981" />
                              <Text style={styles.appliedBadgeText}>APPROVED</Text>
                            </View>
                          ) : (
                            <View style={[styles.appliedBadge, { backgroundColor: '#F59E0B20', borderColor: '#F59E0B60' }]}>
                              <AppIcon name="clock" size={12} color="#F59E0B" />
                              <Text style={[styles.appliedBadgeText, { color: '#F59E0B' }]}>PENDING APPROVAL</Text>
                            </View>
                          )
                        )}
                      </View>

                      {/* Status Badge */}
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: isOpen ? '#10B98120' : isUpcoming ? '#F59E0B20' : '#EF444420',
                            borderColor: isOpen ? '#10B98150' : isUpcoming ? '#F59E0B50' : '#EF444450',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: isOpen ? '#10B981' : isUpcoming ? '#F59E0B' : '#EF4444' },
                          ]}
                        />
                        <Text
                          style={[
                            styles.statusText,
                            { color: isOpen ? '#10B981' : isUpcoming ? '#F59E0B' : '#EF4444' },
                          ]}
                        >
                          {isOpen ? 'Registration Open' : isUpcoming ? 'Registration Upcoming' : 'Registration Closed'}
                        </Text>
                      </View>
                    </View>

                    {/* Card Title & Description */}
                    <View style={styles.cardBody}>
                      <Text style={[styles.leagueTitle, { color: colors.text }]}>
                        {league.leagueName || league.name}
                      </Text>
                      <Text
                        style={[styles.leagueDescription, { color: colors.textSecondary }]}
                        numberOfLines={2}
                      >
                        {league.description || 'Official T20 Cricket Franchise Auction & Championship.'}
                      </Text>

                      {/* Stats Pills Grid */}
                      <View style={styles.statsGrid}>
                        <View style={[styles.statBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                          <Text style={[styles.statLabel, { color: colors.textMuted }]}>FRANCHISE PURSE</Text>
                          <Text style={[styles.statValue, { color: '#F59E0B' }]}>
                            {formatCurrency(league.franchiseDefaultPurse || league.defaultPurse || 1000000000)}
                          </Text>
                        </View>
                        <View style={[styles.statBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                          <Text style={[styles.statLabel, { color: colors.textMuted }]}>ENROLLED TEAMS</Text>
                          <Text style={[styles.statValue, { color: colors.text }]}>
                            {league.registeredTeamsCount || 0} Teams
                          </Text>
                        </View>
                      </View>

                      {/* Date & Details Info */}
                      <View style={styles.metaInfoContainer}>
                        <View style={styles.metaRow}>
                          <View style={styles.metaLabelGroup}>
                            <AppIcon name="calendar" size={14} color={colors.textMuted} />
                            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Start Date:</Text>
                          </View>
                          <Text style={[styles.metaValue, { color: colors.text }]}>
                            {league.startDate ? new Date(league.startDate).toLocaleDateString() : 'TBA'}
                          </Text>
                        </View>

                        {league.registrationStartDate && league.registrationEndDate && (
                          <View style={styles.metaRow}>
                            <View style={styles.metaLabelGroup}>
                              <AppIcon name="clock" size={14} color={colors.textMuted} />
                              <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Reg. Window:</Text>
                            </View>
                            <Text style={[styles.metaValue, { color: '#F59E0B' }]}>
                              {new Date(league.registrationStartDate).toLocaleDateString()} - {new Date(league.registrationEndDate).toLocaleDateString()}
                            </Text>
                          </View>
                        )}

                        <View style={styles.metaRow}>
                          <View style={styles.metaLabelGroup}>
                            <AppIcon name="dollar-sign" size={14} color={colors.textMuted} />
                            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Registration Fee:</Text>
                          </View>
                          <Text style={[styles.metaValue, { color: '#10B981', fontWeight: '700' }]}>
                            {league.franchiseRegistrationFee > 0
                              ? `₹${Number(league.franchiseRegistrationFee).toLocaleString('en-IN')}`
                              : league.registrationFee
                              ? `₹${league.registrationFee}`
                              : 'Free Entry'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Card Action Buttons Footer */}
                    <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
                      {existingFranchise ? (
                        <View style={styles.actionRow}>
                          <TouchableOpacity
                            style={[styles.secondaryActionBtn, { borderColor: colors.border, backgroundColor: colors.background }]}
                            onPress={() => handleOpenSquadModal(league)}
                          >
                            <AppIcon name="users" size={15} color="#3B82F6" />
                            <Text style={[styles.actionBtnText, { color: colors.text }]}>Inspect Squads</Text>
                          </TouchableOpacity>

                          {existingFranchise.status === 'Active Team' || existingFranchise.status === true ? (
                            <TouchableOpacity
                              style={[styles.appliedActionBtn, { backgroundColor: '#10B98125', borderColor: '#10B98160' }]}
                              onPress={() => {
                                setAlreadyAppliedLeague(league);
                                setAlreadyAppliedFranchise(existingFranchise);
                                setIsAlreadyAppliedModalOpen(true);
                              }}
                            >
                              <AppIcon name="check-circle" size={15} color="#10B981" />
                              <Text style={[styles.appliedActionBtnText, { color: '#10B981' }]}>
                                Approved
                              </Text>
                            </TouchableOpacity>
                          ) : (
                            <TouchableOpacity
                              style={[styles.appliedActionBtn, { backgroundColor: '#F59E0B25', borderColor: '#F59E0B60' }]}
                              onPress={() => {
                                setAlreadyAppliedLeague(league);
                                setAlreadyAppliedFranchise(existingFranchise);
                                setIsAlreadyAppliedModalOpen(true);
                              }}
                            >
                              <AppIcon name="clock" size={15} color="#F59E0B" />
                              <Text style={[styles.appliedActionBtnText, { color: '#F59E0B' }]}>
                                Pending SuperAdmin
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      ) : isOpen ? (
                        <View style={styles.actionRow}>
                          <TouchableOpacity
                            style={[styles.secondaryActionBtn, { borderColor: colors.border, backgroundColor: colors.background }]}
                            onPress={() => handleOpenSquadModal(league)}
                          >
                            <AppIcon name="users" size={15} color="#3B82F6" />
                            <Text style={[styles.actionBtnText, { color: colors.text }]}>Inspect Squads</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.primaryActionBtn, { backgroundColor: colors.primary }]}
                            onPress={() => handleOpenApplyModal(league)}
                          >
                            <Text style={styles.primaryActionBtnText}>Apply Now</Text>
                            <AppIcon name="arrow-right" size={14} color="#FFF" />
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <View style={styles.actionRow}>
                          <TouchableOpacity
                            style={[styles.secondaryActionBtn, { borderColor: colors.border, backgroundColor: colors.background }]}
                            onPress={() => handleOpenSquadModal(league)}
                          >
                            <AppIcon name="users" size={15} color="#3B82F6" />
                            <Text style={[styles.actionBtnText, { color: colors.text }]}>Inspect Squads</Text>
                          </TouchableOpacity>

                          <View style={[styles.disabledActionBtn, { backgroundColor: colors.background, borderColor: colors.border }]}>
                            <Text style={[styles.disabledActionBtnText, { color: colors.textMuted }]}>
                              {isUpcoming ? 'Starts Soon' : 'Closed'}
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: FRANCHISE APPLICATION FORM */}
      {/* ========================================================================= */}
      {activeTab === 'form' && (
        <ScrollView style={styles.flex1} contentContainerStyle={styles.scrollContent}>
          {/* Target Tournament Selector */}
          <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.formSectionTitle, { color: colors.text }]}>
              1. Target Tournament / League *
            </Text>
            <Text style={[styles.formSectionSubtitle, { color: colors.textSecondary }]}>
              Select the tournament in which you are registering your franchise
            </Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tournamentSelectScroller}>
              {leagues.map((l) => {
                const sId = (l.seasonId || l.auctionId || l.id).toString();
                const isSelected = formData.seasonId === sId;
                return (
                  <TouchableOpacity
                    key={sId}
                    style={[
                      styles.tournamentSelectChip,
                      {
                        backgroundColor: isSelected ? colors.primary : colors.background,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() =>
                      setFormData((prev) => ({
                        ...prev,
                        seasonId: sId,
                        requestedPurse: l.franchiseDefaultPurse || l.defaultPurse || 1000000000,
                      }))
                    }
                  >
                    <Text style={[styles.selectChipCode, { color: isSelected ? '#FFF' : '#F59E0B' }]}>
                      {l.seasonCode || l.code || 'LEAGUE'}
                    </Text>
                    <Text style={[styles.selectChipName, { color: isSelected ? '#FFF' : colors.text }]}>
                      {l.leagueName || l.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Franchise Identity & Branding */}
          <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.formSectionTitle, { color: colors.text }]}>
              2. Franchise Team Identity *
            </Text>
            <Text style={[styles.formSectionSubtitle, { color: colors.textSecondary }]}>
              Official franchise team name, short code, and colors
            </Text>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Team / Franchise Name *</Text>
              <TextInput
                style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. Royal Challengers"
                placeholderTextColor={colors.textMuted}
                value={formData.teamName}
                onChangeText={(val) => setFormData((prev) => ({ ...prev, teamName: val }))}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Short Code (3-4 Letters) *</Text>
              <TextInput
                style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. RCB"
                placeholderTextColor={colors.textMuted}
                maxLength={4}
                autoCapitalize="characters"
                value={formData.shortCode}
                onChangeText={(val) => setFormData((prev) => ({ ...prev, shortCode: val.toUpperCase() }))}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Home City / Region</Text>
              <TextInput
                style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. Mumbai, Bengaluru"
                placeholderTextColor={colors.textMuted}
                value={formData.homeCity}
                onChangeText={(val) => setFormData((prev) => ({ ...prev, homeCity: val }))}
              />
            </View>

            {/* Logo Presets Picker */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Team Logo Preset</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.logoRow}>
                {LOGO_PRESETS.map((p, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => setFormData((prev) => ({ ...prev, logo: p.url }))}
                    style={[
                      styles.logoPresetItem,
                      formData.logo === p.url && [styles.selectedLogoPreset, { borderColor: colors.primary }],
                    ]}
                  >
                    <Image source={{ uri: p.url }} style={styles.logoPresetImg as any} />
                    <Text style={[styles.logoPresetLabel, { color: colors.textSecondary }]}>{p.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Primary Color Picker */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Primary Team Color</Text>
              <View style={styles.colorRow}>
                {COLOR_PRESETS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setFormData((prev) => ({ ...prev, primaryColor: c }))}
                    style={[
                      styles.colorCircle,
                      { backgroundColor: c },
                      formData.primaryColor === c && styles.selectedColorCircle,
                    ]}
                  />
                ))}
              </View>
            </View>
          </View>

          {/* Owner & Management Contact Info */}
          <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.formSectionTitle, { color: colors.text }]}>
              3. Ownership & Contact Details *
            </Text>
            <Text style={[styles.formSectionSubtitle, { color: colors.textSecondary }]}>
              Official communications and auction management contact
            </Text>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Owner Full Name *</Text>
              <TextInput
                style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. Mukesh Patel"
                placeholderTextColor={colors.textMuted}
                value={formData.ownerName}
                onChangeText={(val) => setFormData((prev) => ({ ...prev, ownerName: val }))}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Contact Email *</Text>
              <TextInput
                style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="owner@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor={colors.textMuted}
                value={formData.ownerEmail}
                onChangeText={(val) => setFormData((prev) => ({ ...prev, ownerEmail: val }))}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Phone Number *</Text>
              <TextInput
                style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="+91 9876543210"
                keyboardType="phone-pad"
                placeholderTextColor={colors.textMuted}
                value={formData.ownerPhone}
                onChangeText={(val) => setFormData((prev) => ({ ...prev, ownerPhone: val }))}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Manager / Coach Name</Text>
              <TextInput
                style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. Rahul Dravid"
                placeholderTextColor={colors.textMuted}
                value={formData.managerName}
                onChangeText={(val) => setFormData((prev) => ({ ...prev, managerName: val }))}
              />
            </View>

            {/* Guest Password Setup (only if not logged in) */}
            {!isUserLoggedIn && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Account Password *</Text>
                  <TextInput
                    style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                    placeholder="Min. 6 characters"
                    secureTextEntry
                    placeholderTextColor={colors.textMuted}
                    value={formData.password}
                    onChangeText={(val) => setFormData((prev) => ({ ...prev, password: val }))}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Confirm Password *</Text>
                  <TextInput
                    style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                    placeholder="Re-enter password"
                    secureTextEntry
                    placeholderTextColor={colors.textMuted}
                    value={formData.confirmPassword}
                    onChangeText={(val) => setFormData((prev) => ({ ...prev, confirmPassword: val }))}
                  />
                </View>
              </>
            )}
          </View>

          {/* Error Message banner */}
          {errorMessage && (
            <View style={styles.errorBanner}>
              <AppIcon name="alert-triangle" size={16} color="#EF4444" />
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          )}

          {/* Submit Button */}
          <AppButton
            title={isSubmitting ? 'Submitting Application...' : 'Submit Franchise Application'}
            onPress={handleSubmitForm}
            loading={isSubmitting}
            size="lg"
            style={styles.submitBtn}
          />
        </ScrollView>
      )}

      {/* ========================================================================= */}
      {/* DIRECT APPLICATION CONFIRMATION MODAL (YES / NO DIRECT REQUEST) */}
      {/* ========================================================================= */}
      <Modal
        visible={isConfirmModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsConfirmModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Franchise Tournament Nomination
                </Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                  {selectedLeagueForModal?.leagueName} ({selectedLeagueForModal?.seasonCode || 'LEAGUE'})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsConfirmModalOpen(false)}>
                <AppIcon name="x" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScrollBody}>
              {/* Target Tournament Summary Box */}
              <View style={[styles.targetSummaryBox, { backgroundColor: colors.background, borderColor: '#F59E0B50' }]}>
                <AppIcon name="trophy" size={20} color="#F59E0B" />
                <View style={styles.flex1}>
                  <Text style={[styles.targetSummaryTitle, { color: colors.text }]}>
                    {selectedLeagueForModal?.leagueName}
                  </Text>
                  <Text style={[styles.targetSummaryPurse, { color: '#F59E0B' }]}>
                    Purse Cap: {formatCurrency(selectedLeagueForModal?.franchiseDefaultPurse || selectedLeagueForModal?.defaultPurse || 1000000000)}
                  </Text>
                </View>
              </View>

              {/* Editable Fields */}
              <View style={styles.modalFormFields}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Team / Franchise Name *</Text>
                <TextInput
                  style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  value={confirmDirectData.teamName}
                  onChangeText={(val) => setConfirmDirectData((prev) => ({ ...prev, teamName: val }))}
                />

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 8 }]}>Short Code (3-4 Letters) *</Text>
                <TextInput
                  style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  value={confirmDirectData.shortCode}
                  maxLength={4}
                  autoCapitalize="characters"
                  onChangeText={(val) => setConfirmDirectData((prev) => ({ ...prev, shortCode: val.toUpperCase() }))}
                />

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 8 }]}>Owner Full Name *</Text>
                <TextInput
                  style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  value={confirmDirectData.ownerName}
                  onChangeText={(val) => setConfirmDirectData((prev) => ({ ...prev, ownerName: val }))}
                />

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 8 }]}>Owner Email *</Text>
                <TextInput
                  style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  value={confirmDirectData.ownerEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onChangeText={(val) => setConfirmDirectData((prev) => ({ ...prev, ownerEmail: val }))}
                />

                <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 8 }]}>Phone Number</Text>
                <TextInput
                  style={[styles.inputField, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  value={confirmDirectData.ownerPhone}
                  keyboardType="phone-pad"
                  onChangeText={(val) => setConfirmDirectData((prev) => ({ ...prev, ownerPhone: val }))}
                />
              </View>

              <View style={[styles.infoCallout, { backgroundColor: '#3B82F615', borderColor: '#3B82F640' }]}>
                <AppIcon name="info" size={16} color="#3B82F6" />
                <Text style={[styles.infoCalloutText, { color: colors.text }]}>
                  Your franchise nomination request will be submitted to the SuperAdmin for approval.
                </Text>
              </View>
            </ScrollView>

            {/* Modal Actions */}
            <View style={[styles.modalActionsFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: colors.border }]}
                onPress={() => setIsConfirmModalOpen(false)}
              >
                <Text style={[styles.modalCancelBtnText, { color: colors.textSecondary }]}>No, Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: colors.primary }]}
                onPress={handleConfirmDirectApplication}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.modalConfirmBtnText}>
                    Submit Request to SuperAdmin
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* SQUAD INSPECTION MODAL */}
      {/* ========================================================================= */}
      <Modal
        visible={isSquadModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsSquadModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.largeModalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Squad Roster - {selectedSquadLeague?.leagueName}
                </Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                  Inspect teams and signed cricketers ({selectedSquadLeague?.seasonCode || 'SEASON'})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsSquadModalOpen(false)}>
                <AppIcon name="x" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Teams Horizontal Switcher */}
            {squadModalTeams.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modalTeamTabsScroller}>
                {squadModalTeams.map((t) => {
                  const isSelected = selectedModalTeamId === t.id;
                  return (
                    <TouchableOpacity
                      key={t.id}
                      onPress={() => handleSelectSquadTeam(t.id)}
                      style={[
                        styles.modalTeamTab,
                        {
                          backgroundColor: isSelected ? colors.primary : colors.background,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <View style={[styles.teamTabDot, { backgroundColor: t.primaryColor || '#F59E0B' }]} />
                      <Text style={[styles.teamTabText, { color: isSelected ? '#FFF' : colors.text }]}>
                        {t.teamName} ({t.shortCode})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {/* Selected Team Financial Bar */}
            {activeModalTeam && (
              <View style={[styles.teamFinanceBar, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <View>
                  <Text style={[styles.financeLabel, { color: colors.textMuted }]}>REMAINING PURSE</Text>
                  <Text style={[styles.financeVal, { color: '#10B981' }]}>
                    {formatCurrency(activeModalTeam.currentPurse || activeModalTeam.initialPurse || 0)}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.financeLabel, { color: colors.textMuted }]}>SQUAD ROSTER</Text>
                  <Text style={[styles.financeVal, { color: colors.text }]}>
                    {modalSquad.length}/{activeModalTeam.maxSquadSize || 25}
                  </Text>
                </View>
              </View>
            )}

            {/* Squad Members List */}
            {isLoadingSquad ? (
              <View style={styles.centerContainer}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading squad roster...</Text>
              </View>
            ) : modalSquad.length === 0 ? (
              <View style={[styles.emptyContainer, { backgroundColor: colors.background }]}>
                <AppIcon name="users" size={32} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.text, fontSize: 14 }]}>No Players Signed Yet</Text>
                <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                  Players will be drafted into this franchise squad during live auction bidding.
                </Text>
              </View>
            ) : (
              <ScrollView style={styles.squadListScroll}>
                {modalSquad.map((player) => (
                  <View
                    key={player.id || player.playerId}
                    style={[styles.playerItemCard, { backgroundColor: colors.background, borderColor: colors.border }]}
                  >
                    <Image
                      source={{
                        uri: player.profileImage || player.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80',
                      }}
                      style={styles.playerAvatar as any}
                    />
                    <View style={styles.flex1}>
                      <Text style={[styles.playerName, { color: colors.text }]}>
                        {player.playerName}
                      </Text>
                      <Text style={[styles.playerSub, { color: colors.textSecondary }]}>
                        {formatPlayerType(player.playerType)} • {player.country || 'India'}
                      </Text>
                    </View>
                    <View style={styles.playerPriceBadge}>
                      <Text style={[styles.playerPriceText, { color: '#F59E0B' }]}>
                        {formatCurrency(player.boughtPrice || player.retentionPrice || 0)}
                      </Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}

            <View style={[styles.modalActionsFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: colors.primary, width: '100%' }]}
                onPress={() => setIsSquadModalOpen(false)}
              >
                <Text style={styles.modalConfirmBtnText}>Close Squad Viewer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* ALREADY APPLIED MODAL */}
      {/* ========================================================================= */}
      <Modal
        visible={isAlreadyAppliedModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAlreadyAppliedModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Franchise Application Already Submitted
                </Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                  {alreadyAppliedLeague?.leagueName}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsAlreadyAppliedModalOpen(false)}>
                <AppIcon name="x" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.alreadyAppliedCard}>
              {alreadyAppliedFranchise?.status === 'Pending Approval' || alreadyAppliedFranchise?.status === 'Pending Review' || !alreadyAppliedFranchise?.status || alreadyAppliedFranchise?.status === false ? (
                <View style={[styles.alreadyAppliedBanner, { backgroundColor: '#F59E0B20', borderColor: '#F59E0B50' }]}>
                  <AppIcon name="clock" size={24} color="#F59E0B" />
                  <View style={styles.flex1}>
                    <Text style={[styles.alreadyAppliedStatus, { color: '#F59E0B' }]}>
                      ⏳ PENDING SUPERADMIN APPROVAL
                    </Text>
                    <Text style={[styles.alreadyAppliedTeam, { color: colors.text }]}>
                      {alreadyAppliedFranchise?.teamName || formData.teamName} ({(alreadyAppliedFranchise?.shortCode || formData.shortCode || 'FRN').toUpperCase()})
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={[styles.alreadyAppliedBanner, { backgroundColor: '#10B98120', borderColor: '#10B98150' }]}>
                  <AppIcon name="check-circle" size={24} color="#10B981" />
                  <View style={styles.flex1}>
                    <Text style={[styles.alreadyAppliedStatus, { color: '#10B981' }]}>
                      ✅ OFFICIAL APPROVED FRANCHISE
                    </Text>
                    <Text style={[styles.alreadyAppliedTeam, { color: colors.text }]}>
                      {alreadyAppliedFranchise?.teamName || formData.teamName} ({(alreadyAppliedFranchise?.shortCode || formData.shortCode || 'FRN').toUpperCase()})
                    </Text>
                  </View>
                </View>
              )}

              <View style={[styles.alreadyAppliedDetails, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <View style={styles.detailRow}>
                  <Text style={[styles.detailKey, { color: colors.textMuted }]}>OWNER / MANAGER:</Text>
                  <Text style={[styles.detailVal, { color: colors.text }]}>
                    {alreadyAppliedFranchise?.ownerName || user?.fullName || formData.ownerName}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={[styles.detailKey, { color: colors.textMuted }]}>CONTACT EMAIL:</Text>
                  <Text style={[styles.detailVal, { color: colors.text }]}>
                    {alreadyAppliedFranchise?.ownerEmail || user?.email || formData.ownerEmail}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={[styles.detailKey, { color: colors.textMuted }]}>PURSE ALLOCATION:</Text>
                  <Text style={[styles.detailVal, { color: '#10B981', fontWeight: '700' }]}>
                    {formatCurrency(alreadyAppliedFranchise?.requestedPurse || formData.requestedPurse)}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.modalActionsFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: colors.primary, width: '100%' }]}
                onPress={() => setIsAlreadyAppliedModalOpen(false)}
              >
                <Text style={styles.modalConfirmBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  segmentTabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  segmentTabActive: {
    borderBottomWidth: 3,
  },
  segmentTabText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  segmentTabTextActive: {
    fontWeight: '800',
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 40,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
  },
  filterChipContainer: {
    gap: 8,
    paddingVertical: 6,
    marginBottom: spacing.md,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
  },
  centerContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    marginTop: 6,
  },
  emptyContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyDesc: {
    fontSize: 12,
    textAlign: 'center',
    maxWidth: 280,
  },
  tournamentCardsList: {
    gap: spacing.md,
  },
  leagueCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  seasonCodeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  seasonCodeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F59E0B',
  },
  appliedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    gap: 3,
  },
  appliedBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#10B981',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardBody: {
    padding: 14,
    gap: 10,
  },
  leagueTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  leagueDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    padding: 8,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
  },
  statValue: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  metaInfoContainer: {
    gap: 6,
    paddingTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaLabel: {
    fontSize: 11,
  },
  metaValue: {
    fontSize: 11,
    fontWeight: '600',
  },
  cardFooter: {
    padding: 12,
    borderTopWidth: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  primaryActionBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryActionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFF',
  },
  appliedActionBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  appliedActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  disabledActionBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  formCard: {
    padding: 16,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  formSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  formSectionSubtitle: {
    fontSize: 11,
    marginTop: 2,
    marginBottom: 12,
  },
  tournamentSelectScroller: {
    flexDirection: 'row',
    gap: 8,
  },
  tournamentSelectChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginRight: 8,
  },
  selectChipCode: {
    fontSize: 10,
    fontWeight: '800',
  },
  selectChipName: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  inputGroup: {
    marginTop: 10,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  inputField: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  logoRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 6,
  },
  logoPresetItem: {
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: borderRadius.md,
    padding: 4,
  },
  selectedLogoPreset: {
    borderWidth: 2,
  },
  logoPresetImg: {
    width: 44,
    height: 44,
    borderRadius: 8,
  },
  logoPresetLabel: {
    fontSize: 10,
    marginTop: 4,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  colorCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  selectedColorCircle: {
    borderWidth: 3,
    borderColor: '#FFF',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EF444415',
    borderColor: '#EF444450',
    borderWidth: 1,
    padding: 10,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  errorBannerText: {
    fontSize: 12,
    color: '#EF4444',
    flex: 1,
  },
  submitBtn: {
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    maxHeight: '85%',
    overflow: 'hidden',
  },
  largeModalContent: {
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  modalScrollBody: {
    padding: 16,
  },
  targetSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: 12,
  },
  targetSummaryTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  targetSummaryPurse: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  modalFormFields: {
    gap: 6,
  },
  infoCallout: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginTop: 14,
    alignItems: 'center',
  },
  infoCalloutText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 15,
  },
  modalActionsFooter: {
    flexDirection: 'row',
    padding: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalCancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFF',
  },
  modalTeamTabsScroller: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  modalTeamTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginRight: 8,
    gap: 6,
  },
  teamTabDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  teamTabText: {
    fontSize: 11,
    fontWeight: '700',
  },
  teamFinanceBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 10,
    marginHorizontal: 14,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: 8,
  },
  financeLabel: {
    fontSize: 9,
    fontWeight: '700',
  },
  financeVal: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  squadListScroll: {
    maxHeight: 280,
    paddingHorizontal: 14,
  },
  playerItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: 6,
    gap: 8,
  },
  playerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  playerName: {
    fontSize: 12,
    fontWeight: '700',
  },
  playerSub: {
    fontSize: 10,
  },
  playerPriceBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  playerPriceText: {
    fontSize: 11,
    fontWeight: '800',
  },
  alreadyAppliedCard: {
    padding: 16,
    gap: 12,
  },
  alreadyAppliedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: 10,
  },
  alreadyAppliedStatus: {
    fontSize: 10,
    fontWeight: '800',
  },
  alreadyAppliedTeam: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  alreadyAppliedDetails: {
    padding: 12,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailKey: {
    fontSize: 10,
    fontWeight: '700',
  },
  detailVal: {
    fontSize: 11,
    fontWeight: '600',
  },
});
