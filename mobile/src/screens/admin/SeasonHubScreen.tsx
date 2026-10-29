import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Image,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppButton,
  AppInput,
  AppDropdown,
  AppModal,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppIcon,
} from '../../components';
import { seasonService } from '../../services/api/seasonService';
import { teamService } from '../../services/api/teamService';
import { playerService } from '../../services/api/playerService';
import { auctionService } from '../../services/api/auctionService';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import {
  Season,
  Team,
  PlayerRegistration,
  PlayerCategory,
  Player,
  PlayerType,
  TransactionType,
  Auction,
  AuctionStatus,
  AuctionType,
} from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { PLAYER_TYPE_CONFIG } from '../../constants/cricketConstants';

const ROLE_BADGE_CONFIG: Record<
  number,
  { label: string; color: string; bgColor: string }
> = {
  1: { label: 'BAT', color: '#0F172A', bgColor: '#F1F5F9' },
  2: { label: 'BOWL', color: '#2563EB', bgColor: '#EFF6FF' },
  3: { label: 'ALL-ROUNDER', color: '#1E293B', bgColor: '#F1F5F9' },
  4: { label: 'WK', color: '#1D4ED8', bgColor: '#EFF6FF' },
};

export const SeasonHubScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { user, hasAdminPrivileges, isTeamManager } = useAuth();

  const seasonId = Number(route.params?.seasonId || 1);
  const seasonNameParam = route.params?.seasonName || 'Tournament Hub';
  const initialTabParam = route.params?.initialTab || 'franchises';

  const [activeTab, setActiveTab] = useState<'franchises' | 'players'>(initialTabParam);
  const [season, setSeason] = useState<Season | null>(null);
  const [auction, setAuction] = useState<Auction | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [registrations, setRegistrations] = useState<PlayerRegistration[]>([]);
  const [categories, setCategories] = useState<PlayerCategory[]>([]);
  const [talentPool, setTalentPool] = useState<Player[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filters
  const [teamSearch, setTeamSearch] = useState('');
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerFilter, setPlayerFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [franchiseFilter, setFranchiseFilter] = useState<'ALL' | 'PENDING' | 'ACTIVE'>('ALL');

  // Franchise Approval Modal
  const [approveTeamModalVisible, setApproveTeamModalVisible] = useState(false);
  const [teamToApprove, setTeamToApprove] = useState<Team | null>(null);
  const [teamApprovedPurse, setTeamApprovedPurse] = useState('1000000000');
  const [teamMaxSquad, setTeamMaxSquad] = useState('25');
  const [teamMaxForeign, setTeamMaxForeign] = useState('8');
  const [approvingTeam, setApprovingTeam] = useState(false);

  // Add / Edit Franchise Modal
  const [addTeamModalVisible, setAddTeamModalVisible] = useState(false);
  const [editingTeamInHub, setEditingTeamInHub] = useState<Team | null>(null);
  const [newTeamName, setNewTeamName] = useState('');
  const [newShortCode, setNewShortCode] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newManagerName, setNewManagerName] = useState('');
  const [newHomeCity, setNewHomeCity] = useState('');
  const [newPrimaryColor, setNewPrimaryColor] = useState('#1E40AF');
  const [newSecondaryColor, setNewSecondaryColor] = useState('#F59E0B');
  const [newLogo, setNewLogo] = useState('');
  const [newInitialPurse, setNewInitialPurse] = useState('1000000000');
  const [newMaxSquadSize, setNewMaxSquadSize] = useState('25');
  const [newMinSquadSize, setNewMinSquadSize] = useState('18');
  const [newMaxForeignPlayers, setNewMaxForeignPlayers] = useState('8');
  const [newMinDomesticPlayers, setNewMinDomesticPlayers] = useState('10');
  const [savingTeam, setSavingTeam] = useState(false);

  // Purse Adjust Modal
  const [adjustModalVisible, setAdjustModalVisible] = useState(false);
  const [selectedTeamForPurse, setSelectedTeamForPurse] = useState<Team | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('10000000');
  const [adjustType, setAdjustType] = useState<number>(TransactionType.Adjustment);
  const [adjustReason, setAdjustReason] = useState('Manual Administrative Balance Adjustment');
  const [adjustingPurse, setAdjustingPurse] = useState(false);

  // Player Approval Modal
  const [approveModalVisible, setApproveModalVisible] = useState(false);
  const [selectedReg, setSelectedReg] = useState<PlayerRegistration | null>(null);
  const [approvedCategory, setApprovedCategory] = useState<number>(1);
  const [approvedBasePrice, setApprovedBasePrice] = useState('200000');
  const [approvingPlayer, setApprovingPlayer] = useState(false);

  // Bulk Enroll Modal
  const [bulkModalVisible, setBulkModalVisible] = useState(false);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<number[]>([]);
  const [bulkCategory, setBulkCategory] = useState<number>(1);
  const [bulkBasePrice, setBulkBasePrice] = useState('200000');
  const [enrollingPlayers, setEnrollingPlayers] = useState(false);

  const [poolSearch, setPoolSearch] = useState('');

  const loadHubData = useCallback(async () => {
    try {
      const [seasonRes, auctionsRes, teamsRes, catRes, playersRes] = await Promise.all([
        seasonService.getSeasonById(seasonId),
        auctionService.getAuctions(),
        teamService.getTeams({ seasonId, pageSize: 100 }),
        playerService.getCategories(),
        playerService.getPlayers({ pageSize: 200 }),
      ]);

      if (seasonRes.success && seasonRes.data) {
        setSeason(seasonRes.data);
      }

      let matchedAuction: Auction | null = null;
      if (auctionsRes.success && auctionsRes.data) {
        const auctionList = Array.isArray(auctionsRes.data)
          ? auctionsRes.data
          : (auctionsRes.data as any)?.items || (auctionsRes.data as any)?.data || [];
        matchedAuction = auctionList.find((a: any) => a.seasonId === seasonId) || null;
        setAuction(matchedAuction);
      }

      if (teamsRes.success && teamsRes.data) {
        const allTeams: Team[] = Array.isArray(teamsRes.data)
          ? teamsRes.data
          : (teamsRes.data as any)?.items || (teamsRes.data as any)?.data || [];
        // If API already filtered by seasonId, keep them, otherwise filter client-side
        const seasonTeams = allTeams.filter((t) => !t.seasonId || t.seasonId === seasonId);
        setTeams(seasonTeams);
      }

      // Fetch registrations using matched auction ID if available, or fetch all registrations
      const regRes = await playerService.getRegistrations(matchedAuction?.id, { pageSize: 300 });
      if (regRes.success && regRes.data) {
        const allRegs: PlayerRegistration[] = Array.isArray(regRes.data)
          ? regRes.data
          : (regRes.data as any)?.items || (regRes.data as any)?.data || [];
        const seasonRegs = matchedAuction
          ? allRegs.filter((r) => r.auctionId === matchedAuction!.id)
          : allRegs;
        setRegistrations(seasonRegs);
      }

      if (catRes.success && catRes.data) {
        const catList = Array.isArray(catRes.data) ? catRes.data : [];
        setCategories(catList);
        if (catList.length > 0) {
          setApprovedCategory(catList[0].id);
          setBulkCategory(catList[0].id);
          setBulkBasePrice(catList[0].defaultBasePrice ? catList[0].defaultBasePrice.toString() : '200000');
        }
      }

      if (playersRes.success && playersRes.data) {
        const items = Array.isArray(playersRes.data)
          ? playersRes.data
          : (playersRes.data as any)?.items || (playersRes.data as any)?.data || [];
        setTalentPool(items);
      }
    } catch (err) {
      console.warn('Error loading hub data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [seasonId]);

  useEffect(() => {
    loadHubData();
  }, [loadHubData]);

  const handleOpenAddFranchise = () => {
    setEditingTeamInHub(null);
    setNewTeamName('');
    setNewShortCode('');
    setNewOwnerName('');
    setNewManagerName('');
    setNewHomeCity('');
    setNewPrimaryColor('#1E40AF');
    setNewSecondaryColor('#F59E0B');
    setNewLogo('');
    setNewInitialPurse(season?.franchiseDefaultPurse ? season.franchiseDefaultPurse.toString() : '1000000000');
    setNewMaxSquadSize('25');
    setNewMinSquadSize('18');
    setNewMaxForeignPlayers('8');
    setNewMinDomesticPlayers('10');
    setAddTeamModalVisible(true);
  };

  const handleOpenEditFranchise = (team: Team) => {
    setEditingTeamInHub(team);
    setNewTeamName(team.teamName || '');
    setNewShortCode(team.shortCode || '');
    setNewOwnerName(team.ownerName || '');
    setNewManagerName(team.managerName || '');
    setNewHomeCity(team.homeCity || '');
    setNewPrimaryColor(team.primaryColor || '#1E40AF');
    setNewSecondaryColor(team.secondaryColor || '#F59E0B');
    setNewLogo(team.logo || team.teamLogo || '');
    setNewInitialPurse(team.initialPurse ? team.initialPurse.toString() : (season?.franchiseDefaultPurse ? season.franchiseDefaultPurse.toString() : '1000000000'));
    setNewMaxSquadSize((team.maxSquadSize || 25).toString());
    setNewMinSquadSize((team.minSquadSize || 18).toString());
    setNewMaxForeignPlayers((team.maxForeignPlayers || 8).toString());
    setNewMinDomesticPlayers((team.minDomesticPlayers || 10).toString());
    setAddTeamModalVisible(true);
  };

  // Add / Edit Franchise Handler
  const handleSaveFranchise = async () => {
    if (!newTeamName.trim() || !newShortCode.trim()) {
      Alert.alert('Validation Error', 'Franchise name and short code are required.');
      return;
    }

    setSavingTeam(true);
    try {
      const purseAmount = parseFloat(newInitialPurse) || (season?.franchiseDefaultPurse || 1000000000);
      const payload: Partial<Team> = {
        seasonId,
        teamName: newTeamName.trim(),
        shortCode: newShortCode.trim().toUpperCase(),
        ownerName: newOwnerName.trim() || 'Management',
        managerName: newManagerName.trim() || '',
        homeCity: newHomeCity.trim() || 'City Arena',
        primaryColor: newPrimaryColor.trim() || '#1E40AF',
        secondaryColor: newSecondaryColor.trim() || '#F59E0B',
        logo: newLogo.trim() || '',
        initialPurse: purseAmount,
        currentPurse: editingTeamInHub ? editingTeamInHub.currentPurse : purseAmount,
        maxSquadSize: parseInt(newMaxSquadSize, 10) || 25,
        minSquadSize: parseInt(newMinSquadSize, 10) || 18,
        maxForeignPlayers: parseInt(newMaxForeignPlayers, 10) || 8,
        minDomesticPlayers: parseInt(newMinDomesticPlayers, 10) || 10,
        status: editingTeamInHub ? editingTeamInHub.status : true,
      };

      let res;
      if (editingTeamInHub) {
        res = await teamService.updateTeam(editingTeamInHub.id, payload);
      } else {
        res = await teamService.createTeam(payload);
      }

      if (res.success) {
        Alert.alert(
          'Success',
          editingTeamInHub
            ? `Franchise '${newTeamName.trim()}' updated successfully.`
            : `Franchise '${newTeamName.trim()}' added to tournament.`
        );
        setAddTeamModalVisible(false);
        setEditingTeamInHub(null);
        loadHubData();
      } else {
        Alert.alert('Error', res.message || 'Failed to save franchise.');
      }
    } catch {
      Alert.alert('Error', 'Network error saving franchise.');
    } finally {
      setSavingTeam(false);
    }
  };

  // Adjust Purse Handler
  const handleConfirmPurseAdjust = async () => {
    if (!selectedTeamForPurse) return;
    setAdjustingPurse(true);

    try {
      const res = await teamService.adjustPurse(selectedTeamForPurse.id, {
        amount: parseFloat(adjustAmount) || 0,
        transactionType: adjustType,
        description: adjustReason.trim() || 'Administrative adjustment',
      });

      if (res.success) {
        Alert.alert('Purse Adjusted', `Purse for ${selectedTeamForPurse.teamName} updated.`);
        setAdjustModalVisible(false);
        loadHubData();
      } else {
        Alert.alert('Error', res.message || 'Failed to adjust purse.');
      }
    } catch {
      Alert.alert('Error', 'Network error adjusting purse.');
    } finally {
      setAdjustingPurse(false);
    }
  };

  // Franchise Approval Handlers
  const handleOpenApproveFranchise = (team: Team) => {
    setTeamToApprove(team);
    setTeamApprovedPurse(team.initialPurse ? team.initialPurse.toString() : '1000000000');
    setTeamMaxSquad((team.maxSquadSize || 25).toString());
    setTeamMaxForeign((team.maxForeignPlayers || 8).toString());
    setApproveTeamModalVisible(true);
  };

  const handleConfirmApproveFranchise = async () => {
    if (!teamToApprove) return;
    setApprovingTeam(true);
    try {
      const purseVal = parseFloat(teamApprovedPurse) || 1000000000;
      const squadVal = parseInt(teamMaxSquad, 10) || 25;
      const foreignVal = parseInt(teamMaxForeign, 10) || 8;
      const res = await teamService.approveFranchise(teamToApprove.id, {
        isApproved: true,
        approvedPurse: purseVal,
        maxSquadSize: squadVal,
        maxForeignPlayers: foreignVal,
      });

      if (res.success) {
        Alert.alert('Franchise Activated ✅', `Franchise '${teamToApprove.teamName}' has been approved and activated!`);
        setApproveTeamModalVisible(false);
        loadHubData();
      } else {
        Alert.alert('Error', res.message || 'Failed to approve franchise.');
      }
    } catch {
      Alert.alert('Error', 'Network error activating franchise.');
    } finally {
      setApprovingTeam(false);
    }
  };

  const handleRejectFranchise = (team: Team) => {
    Alert.alert('Reject Franchise Application', `Reject and remove franchise application for '${team.teamName}'?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject & Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await teamService.rejectFranchise(team.id, true);
            if (res.success) {
              Alert.alert('Rejected ❌', `Franchise '${team.teamName}' was rejected.`);
              loadHubData();
            } else {
              Alert.alert('Error', res.message || 'Failed to reject franchise.');
            }
          } catch {
            Alert.alert('Error', 'Network error rejecting franchise.');
          }
        },
      },
    ]);
  };

  // Player Approval Handlers
  const handleOpenApproveModal = (reg: PlayerRegistration) => {
    setSelectedReg(reg);
    setApprovedBasePrice(reg.basePrice ? reg.basePrice.toString() : '200000');
    if (reg.categoryId) {
      setApprovedCategory(reg.categoryId);
    }
    setApproveModalVisible(true);
  };

  const handleConfirmPlayerApprove = async () => {
    if (!selectedReg) return;
    setApprovingPlayer(true);

    try {
      const res = await playerService.approveRegistration(
        selectedReg.id,
        approvedCategory,
        parseFloat(approvedBasePrice) || 200000
      );

      if (res.success) {
        Alert.alert('Approved ✅', `${selectedReg.playerName} approved for auction pool.`);
        setApproveModalVisible(false);
        loadHubData();
      } else {
        Alert.alert('Error', res.message || 'Failed to approve player.');
      }
    } catch {
      Alert.alert('Error', 'Network error approving player.');
    } finally {
      setApprovingPlayer(false);
    }
  };

  const handleRejectPlayer = (reg: PlayerRegistration) => {
    Alert.alert('Reject Player', `Reject registration nomination for ${reg.playerName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await playerService.rejectRegistration(reg.id, 'Does not meet criteria');
            if (res.success) {
              Alert.alert('Rejected ❌', `${reg.playerName} registration was rejected.`);
              loadHubData();
            } else {
              Alert.alert('Error', res.message || 'Failed to reject player.');
            }
          } catch {
            Alert.alert('Error', 'Network error rejecting player.');
          }
        },
      },
    ]);
  };

  // Bulk Enroll Handler
  const handleConfirmBulkEnroll = async () => {
    if (selectedPlayerIds.length === 0) {
      Alert.alert('Selection Empty', 'Select at least one player to enroll.');
      return;
    }

    setEnrollingPlayers(true);
    try {
      let targetAuctionId = auction?.id;
      if (!targetAuctionId) {
        // Automatically create auction for this season if one doesn't exist yet
        const newAucRes = await auctionService.createAuction({
          seasonId,
          name: `${season?.name || 'Tournament'} Auction`,
          description: `Auction for ${season?.name || 'Tournament'}`,
          auctionType: AuctionType.MegaAuction,
          startDate: new Date().toISOString(),
          status: AuctionStatus.Draft,
        });
        if (newAucRes.success && newAucRes.data) {
          targetAuctionId = newAucRes.data.id;
          setAuction(newAucRes.data);
        } else {
          targetAuctionId = seasonId;
        }
      }

      const res = await playerService.bulkRegisterPlayers(
        targetAuctionId,
        selectedPlayerIds,
        bulkCategory,
        parseFloat(bulkBasePrice) || 200000
      );

      if (res.success) {
        Alert.alert('Success', `${selectedPlayerIds.length} players enrolled into tournament pool.`);
        setBulkModalVisible(false);
        setSelectedPlayerIds([]);
        loadHubData();
      } else {
        Alert.alert('Error', res.message || 'Failed to bulk enroll players.');
      }
    } catch {
      Alert.alert('Error', 'Network error enrolling players.');
    } finally {
      setEnrollingPlayers(false);
    }
  };

  const pendingTeamsCount = teams.filter((t) => !t.status).length;
  const activeTeamsCount = teams.filter((t) => t.status).length;

  const filteredTeams = useMemo(() => {
    return teams.filter((t) => {
      const q = teamSearch.toLowerCase().trim();
      if (q) {
        const matchName = t.teamName.toLowerCase().includes(q);
        const matchCode = t.shortCode.toLowerCase().includes(q);
        const matchOwner = t.ownerName && t.ownerName.toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchOwner) return false;
      }
      if (franchiseFilter === 'PENDING' && t.status) return false;
      if (franchiseFilter === 'ACTIVE' && !t.status) return false;
      return true;
    });
  }, [teams, teamSearch, franchiseFilter]);

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((r) => {
      if (playerSearch.trim() && !r.playerName.toLowerCase().includes(playerSearch.toLowerCase())) {
        return false;
      }
      if (playerFilter === 'PENDING') return r.registrationStatus === 1;
      if (playerFilter === 'APPROVED') return r.registrationStatus === 2;
      if (playerFilter === 'REJECTED') return r.registrationStatus === 3;
      return true;
    });
  }, [registrations, playerSearch, playerFilter]);

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      {/* Hub Header */}
      <AppHeader
        title={season?.name || seasonNameParam}
        subtitle={`Tournament Operations Hub • ${season?.code || 'SEASON'}`}
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <Badge label="HUB" color={colors.accent} bgColor={colors.accentMuted} size="sm" />
        }
      />

      {/* Segmented Tab Switcher */}
      <View style={styles.segmentTabBar}>
        <TouchableOpacity
          onPress={() => setActiveTab('franchises')}
          style={[styles.segmentTab, activeTab === 'franchises' && styles.segmentTabActive]}
          activeOpacity={0.8}
        >
          <AppIcon
            name="shield"
            size={18}
            color={activeTab === 'franchises' ? colors.accent : colors.textSecondary}
          />
          <AppText
            variant="subtitle2"
            weight="800"
            color={activeTab === 'franchises' ? colors.accent : colors.textSecondary}
            style={styles.tabText}
          >
            Franchises ({teams.length})
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('players')}
          style={[styles.segmentTab, activeTab === 'players' && styles.segmentTabActive]}
          activeOpacity={0.8}
        >
          <AppIcon
            name="users"
            size={18}
            color={activeTab === 'players' ? '#2563EB' : colors.textSecondary}
          />
          <AppText
            variant="subtitle2"
            weight="800"
            color={activeTab === 'players' ? '#2563EB' : colors.textSecondary}
            style={styles.tabText}
          >
            Players Pool ({registrations.length})
          </AppText>
        </TouchableOpacity>
      </View>

      {loading ? (
        <AppLoader message="Loading tournament season hub..." />
      ) : activeTab === 'franchises' ? (
        /* ==================== TAB 1: FRANCHISES ==================== */
        <View style={styles.tabContentContainer}>
          {/* Top Search & Actions Section */}
          <View style={styles.tabControlsSection}>
            <View style={styles.searchContainer}>
              <AppInput
                placeholder="Search franchises by name or code..."
                value={teamSearch}
                onChangeText={setTeamSearch}
                leftIcon="search"
                clearable
                containerStyle={styles.searchBar}
              />
            </View>

            {/* Franchise Filters & Add Button Row */}
            <View style={styles.franchiseActionRow}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filtersScroll}
              >
                <TouchableOpacity
                  style={[styles.filterChip, franchiseFilter === 'ALL' && styles.filterChipActive]}
                  onPress={() => setFranchiseFilter('ALL')}
                >
                  <AppText variant="caption" weight="700" color={franchiseFilter === 'ALL' ? colors.accent : colors.textSecondary}>
                    ALL ({teams.length})
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, franchiseFilter === 'PENDING' && styles.filterChipActive]}
                  onPress={() => setFranchiseFilter('PENDING')}
                >
                  <AppText variant="caption" weight="700" color={franchiseFilter === 'PENDING' ? '#D97706' : colors.textSecondary}>
                    ⏳ PENDING ({pendingTeamsCount})
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, franchiseFilter === 'ACTIVE' && styles.filterChipActive]}
                  onPress={() => setFranchiseFilter('ACTIVE')}
                >
                  <AppText variant="caption" weight="700" color={franchiseFilter === 'ACTIVE' ? '#2563EB' : colors.textSecondary}>
                    🔵 ACTIVE ({activeTeamsCount})
                  </AppText>
                </TouchableOpacity>
              </ScrollView>

              {hasAdminPrivileges && (
                <TouchableOpacity
                  style={styles.addFranchiseBtn}
                  onPress={handleOpenAddFranchise}
                  activeOpacity={0.8}
                >
                  <AppIcon name="plus" size={15} color="#FFFFFF" />
                  <AppText variant="caption" weight="800" color="#FFFFFF">
                    Add Franchise
                  </AppText>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <FlatList
            data={filteredTeams}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={[styles.listPadding, { paddingBottom: 60 }]}
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadHubData();
            }}
            renderItem={({ item }) => (
              <AppCard variant="elevated" padding={spacing.lg} style={styles.teamCard}>
                <View style={styles.teamTopRow}>
                  <View
                    style={[
                      styles.teamAvatar,
                      { backgroundColor: item.primaryColor || colors.accent },
                    ]}
                  >
                    <AppText variant="h3" color="#FFFFFF" weight="800">
                      {item.shortCode}
                    </AppText>
                  </View>

                  <View style={styles.teamMainInfo}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <AppText variant="h3" color={colors.textPrimary} weight="800">
                        {item.teamName}
                      </AppText>
                      {!item.status ? (
                        <Badge label="PENDING APPROVAL" color="#D97706" bgColor="#FFFBEB" size="sm" />
                      ) : (
                        <Badge label="ACTIVE" color="#2563EB" bgColor="#EFF6FF" size="sm" />
                      )}
                    </View>
                    <AppText variant="caption" color={colors.textSecondary}>
                      Owner: {item.ownerName || 'Management'} • City: {item.homeCity || 'City Arena'}
                    </AppText>
                  </View>
                </View>

                {/* Purse Information Strip */}
                <View style={styles.purseStrip}>
                  <View style={styles.purseCol}>
                    <AppText variant="caption" color={colors.textSecondary} weight="700" style={{ fontSize: 10 }}>
                      STARTING BUDGET
                    </AppText>
                    <AppText variant="subtitle2" weight="700" color={colors.textPrimary}>
                      {formatCurrency(item.initialPurse)}
                    </AppText>
                  </View>
                  <View style={styles.purseCol}>
                    <AppText variant="caption" color={colors.textSecondary} weight="700" style={{ fontSize: 10 }}>
                      CURRENT PURSE
                    </AppText>
                    <AppText variant="subtitle2" weight="800" color="#2563EB">
                      {formatCurrency(item.currentPurse)}
                    </AppText>
                  </View>
                </View>

                {/* Action Buttons */}
                {!item.status ? (
                  hasAdminPrivileges ? (
                    <View style={styles.franchiseApprovalRow}>
                      <TouchableOpacity
                        style={styles.franchiseApproveBtn}
                        onPress={() => handleOpenApproveFranchise(item)}
                        activeOpacity={0.8}
                      >
                        <AppIcon name="check" size={16} color="#FFFFFF" />
                        <AppText variant="caption" weight="800" color="#FFFFFF">
                          Accept Franchise
                        </AppText>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.franchiseRejectBtn}
                        onPress={() => handleRejectFranchise(item)}
                        activeOpacity={0.8}
                      >
                        <AppIcon name="x" size={16} color="#DC2626" />
                        <AppText variant="caption" weight="800" color="#DC2626">
                          Reject
                        </AppText>
                      </TouchableOpacity>
                    </View>
                  ) : null
                ) : (
                  <View style={styles.teamActionsRow}>
                    {hasAdminPrivileges && (
                      <>
                        <AppButton
                          title="Edit"
                          variant="outline"
                          size="sm"
                          onPress={() => handleOpenEditFranchise(item)}
                          leftIcon="edit"
                          style={styles.actionBtn}
                        />
                        <AppButton
                          title="Adjust Purse"
                          variant="outline"
                          size="sm"
                          onPress={() => {
                            setSelectedTeamForPurse(item);
                            setAdjustAmount('10000000');
                            setAdjustModalVisible(true);
                          }}
                          leftIcon="dollar-sign"
                          style={styles.actionBtn}
                        />
                      </>
                    )}
                    <AppButton
                      title="Squad"
                      variant="ghost"
                      size="sm"
                      onPress={() =>
                        navigation.navigate('SquadManagement', {
                          teamId: item.id,
                          teamName: item.teamName,
                        })
                      }
                      leftIcon="users"
                      style={styles.actionBtn}
                    />
                    <AppButton
                      title="Transactions"
                      variant="ghost"
                      size="sm"
                      onPress={() =>
                        navigation.navigate('PurseTransactions', {
                          teamId: item.id,
                          teamName: item.teamName,
                        })
                      }
                      leftIcon="activity"
                      style={styles.actionBtn}
                    />
                  </View>
                )}
              </AppCard>
            )}
            ListEmptyComponent={
              <EmptyState
                icon="shield"
                title="No Franchises Enrolled"
                description="Add franchises to this season to allocate initial auction purses."
                actionTitle="Add Franchise"
                onActionPress={handleOpenAddFranchise}
              />
            }
          />
        </View>
      ) : (
        /* ==================== TAB 2: PLAYERS POOL ==================== */
        <View style={styles.tabContentContainer}>
          <View style={styles.tabControlsSection}>
            <View style={styles.searchContainer}>
              <AppInput
                placeholder="Search players by name..."
                value={playerSearch}
                onChangeText={setPlayerSearch}
                leftIcon="search"
                clearable
                containerStyle={styles.searchBar}
              />
            </View>

            <View style={styles.playerActionRow}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filtersScroll}
              >
                {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((filterKey) => (
                  <TouchableOpacity
                    key={filterKey}
                    onPress={() => setPlayerFilter(filterKey)}
                    style={[
                      styles.filterChip,
                      playerFilter === filterKey && styles.filterChipActive,
                    ]}
                  >
                    <AppText
                      variant="caption"
                      weight="700"
                      color={playerFilter === filterKey ? colors.accent : colors.textSecondary}
                    >
                      {filterKey}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {hasAdminPrivileges && (
                <TouchableOpacity
                  style={styles.enrollPlayersBtn}
                  onPress={() => setBulkModalVisible(true)}
                  activeOpacity={0.8}
                >
                  <AppIcon name="user-plus" size={15} color="#000000" />
                  <AppText variant="caption" weight="800" color="#000000">
                    Enroll Players
                  </AppText>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <FlatList
            data={filteredRegistrations}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={[styles.listPadding, { paddingBottom: 60 }]}
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadHubData();
            }}
            renderItem={({ item }) => {
              const roleBadge = ROLE_BADGE_CONFIG[item.playerType] || ROLE_BADGE_CONFIG[1];
              const isPending = item.registrationStatus === 1;
              const isApproved = item.registrationStatus === 2;

              return (
                <AppCard variant="outlined" padding={spacing.md} style={styles.playerCard}>
                  <View style={styles.playerCardRow}>
                    <View style={styles.playerInfoCol}>
                      <View style={styles.playerNameLine}>
                        <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                          {item.playerName}
                        </AppText>
                        <Badge
                          label={roleBadge.label}
                          color={roleBadge.color}
                          bgColor={roleBadge.bgColor}
                          size="sm"
                        />
                        {item.categoryName && (
                          <Badge label={item.categoryName} color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
                        )}
                      </View>

                      <AppText variant="caption" color={colors.textSecondary}>
                        {item.country || 'India'} • Base Price: {formatCurrency(item.basePrice)}
                      </AppText>

                      <View style={styles.statusRow}>
                        <Badge
                          label={isApproved ? 'APPROVED' : isPending ? 'PENDING APPROVAL' : 'REJECTED'}
                          color={isApproved ? '#2563EB' : isPending ? '#D97706' : '#DC2626'}
                          bgColor={isApproved ? '#EFF6FF' : isPending ? '#FFFBEB' : '#FEF2F2'}
                          size="sm"
                        />
                      </View>
                    </View>

                    {hasAdminPrivileges && (
                      isPending ? (
                        <View style={styles.playerActionsCol}>
                          <AppButton
                            title="Approve"
                            variant="success"
                            size="sm"
                            onPress={() => handleOpenApproveModal(item)}
                            fullWidth={false}
                          />
                          <AppButton
                            title="Reject"
                            variant="ghost"
                            size="sm"
                            onPress={() => handleRejectPlayer(item)}
                            fullWidth={false}
                          />
                        </View>
                      ) : item.registrationStatus === 3 ? (
                        <View style={styles.playerActionsCol}>
                          <AppButton
                            title="Re-Approve"
                            variant="success"
                            size="sm"
                            onPress={() => handleOpenApproveModal(item)}
                            fullWidth={false}
                          />
                        </View>
                      ) : (
                        <View style={styles.playerActionsCol}>
                          <AppButton
                            title="Withdraw"
                            variant="ghost"
                            size="sm"
                            onPress={() => handleRejectPlayer(item)}
                            fullWidth={false}
                          />
                        </View>
                      )
                    )}
                  </View>
                </AppCard>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                icon="users"
                title="No Players in List"
                description="Enroll players from the talent pool or review registration submissions."
                actionTitle="Enroll Talent Pool Players"
                onActionPress={() => setBulkModalVisible(true)}
              />
            }
          />
        </View>
      )}

      {/* ==================== MODALS ==================== */}

      {/* 1. Add / Edit Franchise Modal */}
      <AppModal
        visible={addTeamModalVisible}
        onClose={() => {
          setAddTeamModalVisible(false);
          setEditingTeamInHub(null);
        }}
        title={editingTeamInHub ? `Edit Franchise: ${editingTeamInHub.teamName}` : 'Add Franchise to Tournament'}
        subtitle={season?.name}
        scrollable
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => {
                setAddTeamModalVisible(false);
                setEditingTeamInHub(null);
              }}
              style={styles.halfBtn}
            />
            <AppButton
              title={editingTeamInHub ? 'Update Franchise' : 'Create Franchise'}
              variant="primary"
              size="md"
              onPress={handleSaveFranchise}
              loading={savingTeam}
              style={styles.halfBtn}
            />
          </View>
        }
      >
        <AppInput
          label="Franchise Team Name"
          placeholder="e.g. Royal Challengers Mumbai"
          value={newTeamName}
          onChangeText={setNewTeamName}
          required
        />
        <AppInput
          label="Short Code (2-4 chars)"
          placeholder="e.g. RCM"
          value={newShortCode}
          onChangeText={setNewShortCode}
          autoCapitalize="characters"
          required
        />
        <AppInput
          label="Owner Name"
          placeholder="e.g. Rahul Verma"
          value={newOwnerName}
          onChangeText={setNewOwnerName}
          required
        />
        <AppInput
          label="Manager Name"
          placeholder="e.g. Vikram Batra"
          value={newManagerName}
          onChangeText={setNewManagerName}
        />
        <AppInput
          label="Home City"
          placeholder="e.g. Mumbai"
          value={newHomeCity}
          onChangeText={setNewHomeCity}
        />

        {/* Primary & Secondary Color Palettes */}
        <AppText variant="caption" weight="700" color={colors.textSecondary} style={{ marginTop: spacing.xs, marginBottom: 4 }}>
          FRANCHISE COLORS
        </AppText>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppInput
              label="Primary Hex"
              placeholder="#1E40AF"
              value={newPrimaryColor}
              onChangeText={setNewPrimaryColor}
              autoCapitalize="characters"
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppInput
              label="Secondary Hex"
              placeholder="#F59E0B"
              value={newSecondaryColor}
              onChangeText={setNewSecondaryColor}
              autoCapitalize="characters"
            />
          </View>
        </View>

        {/* Color Presets */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.md, flexWrap: 'wrap' }}>
          {[
            { name: 'Blue/Gold', primary: '#1E40AF', secondary: '#F59E0B' },
            { name: 'Red/Black', primary: '#DC2626', secondary: '#1E293B' },
            { name: 'Yellow/Blue', primary: '#FACC15', secondary: '#1E3A8A' },
            { name: 'Purple/Gold', primary: '#7C3AED', secondary: '#F59E0B' },
            { name: 'Teal/Silver', primary: '#0D9488', secondary: '#94A3B8' },
          ].map((preset) => (
            <TouchableOpacity
              key={preset.name}
              onPress={() => {
                setNewPrimaryColor(preset.primary);
                setNewSecondaryColor(preset.secondary);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: borderRadius.pill,
                backgroundColor: '#F1F5F9',
                borderWidth: 1,
                borderColor: '#CBD5E1',
                gap: 5,
              }}
            >
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: preset.primary }} />
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: preset.secondary }} />
              <AppText variant="caption" style={{ fontSize: 11 }} color={colors.textPrimary}>
                {preset.name}
              </AppText>
            </TouchableOpacity>
          ))}
        </View>

        {/* Logo URL */}
        <AppInput
          label="Franchise Logo URL"
          placeholder="https://example.com/logo.png"
          value={newLogo}
          onChangeText={setNewLogo}
          leftIcon="file-text"
        />

        {/* Purse Budget */}
        <AppInput
          label="Purse Budget (INR ₹) *"
          placeholder="1000000000"
          value={newInitialPurse}
          onChangeText={setNewInitialPurse}
          leftIcon="dollar-sign"
          keyboardType="numeric"
          required
        />
        <AppText variant="caption" color="#059669" weight="700" style={{ marginTop: -8, marginBottom: spacing.md }}>
          Purse: {formatCurrency(parseFloat(newInitialPurse) || 0)} (₹{((parseFloat(newInitialPurse) || 0) / 10000000).toFixed(2)} Cr)
        </AppText>

        {/* Squad Limits Section */}
        <AppText variant="caption" weight="700" color={colors.textSecondary} style={{ marginBottom: spacing.xs }}>
          SQUAD SIZE CONFIGURATION
        </AppText>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppInput
              label="Min Squad"
              value={newMinSquadSize}
              onChangeText={setNewMinSquadSize}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppInput
              label="Max Squad"
              value={newMaxSquadSize}
              onChangeText={setNewMaxSquadSize}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppInput
              label="Max Foreign Players"
              value={newMaxForeignPlayers}
              onChangeText={setNewMaxForeignPlayers}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppInput
              label="Min Domestic Players"
              value={newMinDomesticPlayers}
              onChangeText={setNewMinDomesticPlayers}
              keyboardType="numeric"
            />
          </View>
        </View>
      </AppModal>

      {/* 2. Adjust Purse Modal */}
      <AppModal
        visible={adjustModalVisible}
        onClose={() => setAdjustModalVisible(false)}
        title="Adjust Team Purse"
        subtitle={selectedTeamForPurse?.teamName}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => setAdjustModalVisible(false)}
              style={styles.halfBtn}
            />
            <AppButton
              title="Apply Adjustment"
              variant="primary"
              size="md"
              onPress={handleConfirmPurseAdjust}
              loading={adjustingPurse}
              style={styles.halfBtn}
            />
          </View>
        }
      >
        <AppDropdown
          label="Transaction Type"
          options={[
            { label: 'Administrative Adjustment', value: TransactionType.Adjustment },
            { label: 'Sponsorship / Bonus Addition', value: TransactionType.Bonus },
            { label: 'Penalty / Fine Deduction', value: TransactionType.Penalty },
            { label: 'Player Retention Deduction', value: TransactionType.Retention },
          ]}
          selectedValue={adjustType}
          onSelect={(v) => setAdjustType(v as number)}
          required
        />

        <AppInput
          label="Adjustment Amount (INR ₹)"
          placeholder="10000000"
          value={adjustAmount}
          onChangeText={setAdjustAmount}
          leftIcon="dollar-sign"
          keyboardType="numeric"
          required
        />

        <AppInput
          label="Reason / Notes"
          placeholder="e.g. Approved sponsor bonus"
          value={adjustReason}
          onChangeText={setAdjustReason}
          required
        />
      </AppModal>

      {/* 3. Player Approval Modal */}
      <AppModal
        visible={approveModalVisible}
        onClose={() => setApproveModalVisible(false)}
        title="Approve Player Nomination"
        subtitle={selectedReg?.playerName}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => setApproveModalVisible(false)}
              style={styles.halfBtn}
            />
            <AppButton
              title="Confirm Approval"
              variant="success"
              size="md"
              onPress={handleConfirmPlayerApprove}
              loading={approvingPlayer}
              style={styles.halfBtn}
            />
          </View>
        }
      >
        <AppDropdown
          label="Assign Auction Category / Set"
          options={categories.map((c) => ({
            label: `${c.name} (Base: ${formatCurrency(c.defaultBasePrice)})`,
            value: c.id,
          }))}
          selectedValue={approvedCategory}
          onSelect={(v) => {
            setApprovedCategory(v as number);
            const found = categories.find((c) => c.id === v);
            if (found) setApprovedBasePrice(found.defaultBasePrice.toString());
          }}
          required
        />

        <AppInput
          label="Confirmed Base Price (INR ₹)"
          value={approvedBasePrice}
          onChangeText={setApprovedBasePrice}
          leftIcon="dollar-sign"
          keyboardType="numeric"
          required
        />
      </AppModal>

      {/* 4. Bulk Enroll Talent Pool Players Modal */}
      <AppModal
        visible={bulkModalVisible}
        onClose={() => setBulkModalVisible(false)}
        title="Enroll Talent Pool Players"
        subtitle="Select players from master database to enroll in tournament"
        scrollable
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => setBulkModalVisible(false)}
              style={styles.halfBtn}
            />
            <AppButton
              title={`Enroll (${selectedPlayerIds.length})`}
              variant="primary"
              size="md"
              onPress={handleConfirmBulkEnroll}
              loading={enrollingPlayers}
              style={styles.halfBtn}
            />
          </View>
        }
      >
        <AppDropdown
          label="Assign Auction Set / Category"
          options={categories.map((c) => ({
            label: `${c.name} (${formatCurrency(c.defaultBasePrice)})`,
            value: c.id,
          }))}
          selectedValue={bulkCategory}
          onSelect={(v) => setBulkCategory(v as number)}
          required
        />

        <AppInput
          label="Set Base Price (₹)"
          value={bulkBasePrice}
          onChangeText={setBulkBasePrice}
          leftIcon="dollar-sign"
          keyboardType="numeric"
        />

        <View style={{ marginTop: spacing.md, marginBottom: spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs }}>
            <AppText variant="caption" color={colors.textMuted} weight="700">
              SELECT PLAYERS ({selectedPlayerIds.length} SELECTED)
            </AppText>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <TouchableOpacity
                onPress={() => {
                  const filteredPool = talentPool.filter((p) => {
                    if (!poolSearch.trim()) return true;
                    const q = poolSearch.toLowerCase().trim();
                    return (
                      (p.displayName && p.displayName.toLowerCase().includes(q)) ||
                      (p.firstName && p.firstName.toLowerCase().includes(q)) ||
                      (p.lastName && p.lastName.toLowerCase().includes(q))
                    );
                  });
                  setSelectedPlayerIds(filteredPool.map((p) => p.id));
                }}
              >
                <AppText variant="caption" weight="800" color="#2563EB">
                  Select All
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setSelectedPlayerIds([])}>
                <AppText variant="caption" weight="800" color="#DC2626">
                  Clear
                </AppText>
              </TouchableOpacity>
            </View>
          </View>

          <AppInput
            placeholder="Search talent catalog..."
            value={poolSearch}
            onChangeText={setPoolSearch}
            leftIcon="search"
            clearable
            containerStyle={{ marginBottom: spacing.xs }}
          />
        </View>

        {talentPool
          .filter((p) => {
            if (!poolSearch.trim()) return true;
            const q = poolSearch.toLowerCase().trim();
            return (
              (p.displayName && p.displayName.toLowerCase().includes(q)) ||
              (p.firstName && p.firstName.toLowerCase().includes(q)) ||
              (p.lastName && p.lastName.toLowerCase().includes(q))
            );
          })
          .map((p) => {
            const isSelected = selectedPlayerIds.includes(p.id);
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => {
                  if (isSelected) {
                    setSelectedPlayerIds((prev) => prev.filter((id) => id !== p.id));
                  } else {
                    setSelectedPlayerIds((prev) => [...prev, p.id]);
                  }
                }}
                style={[styles.playerSelectionRow, isSelected && styles.playerSelectionRowActive]}
              >
                <View style={[styles.selectBox, isSelected && styles.selectBoxActive]}>
                  {isSelected && <AppIcon name="check" size={14} color="#FFFFFF" />}
                </View>
                <View style={styles.selectInfo}>
                  <AppText variant="subtitle2" weight="700" color={colors.textPrimary}>
                    {p.displayName || `${p.firstName} ${p.lastName}`}
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {p.country || 'India'} • {PLAYER_TYPE_CONFIG[p.playerType]?.shortLabel || 'BAT'}
                  </AppText>
                </View>
              </TouchableOpacity>
            );
          })}
      </AppModal>

      {/* 5. Franchise Approval Modal */}
      <AppModal
        visible={approveTeamModalVisible}
        onClose={() => setApproveTeamModalVisible(false)}
        title="Approve Franchise Application"
        subtitle={`${teamToApprove?.teamName} (${teamToApprove?.shortCode})`}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => setApproveTeamModalVisible(false)}
              style={styles.halfBtn}
            />
            <AppButton
              title="Activate Franchise"
              variant="success"
              size="md"
              onPress={handleConfirmApproveFranchise}
              loading={approvingTeam}
              style={styles.halfBtn}
            />
          </View>
        }
      >
        <AppInput
          label="Confirmed Starting Purse (INR ₹)"
          value={teamApprovedPurse}
          onChangeText={setTeamApprovedPurse}
          leftIcon="dollar-sign"
          keyboardType="numeric"
          required
        />
        <AppText variant="caption" color="#2563EB" weight="700" style={{ marginTop: -8, marginBottom: 12 }}>
          Purse Budget: {formatCurrency(parseFloat(teamApprovedPurse) || 0)}
        </AppText>

        <AppInput
          label="Maximum Squad Size"
          value={teamMaxSquad}
          onChangeText={setTeamMaxSquad}
          keyboardType="numeric"
        />

        <AppInput
          label="Maximum Overseas Players"
          value={teamMaxForeign}
          onChangeText={setTeamMaxForeign}
          keyboardType="numeric"
        />
      </AppModal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  segmentTabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    gap: spacing.xs,
  },
  segmentTabActive: {
    borderBottomColor: '#4F46E5',
  },
  tabText: {
    marginLeft: 4,
  },
  tabContentContainer: {
    flex: 1,
  },
  tabControlsSection: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: spacing.xs,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  searchBar: {
    marginBottom: 0,
  },
  franchiseActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  playerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  filtersScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingRight: spacing.sm,
  },
  addFranchiseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: borderRadius.md,
    gap: 1,
    flexShrink: 0,
  },
  enrollPlayersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F59E0B',
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: borderRadius.md,
    gap: 5,
    flexShrink: 0,
  },
  listPadding: {
    padding: spacing.lg,
  },
  teamCard: {
    marginBottom: spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.sm,
  },
  teamTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  teamAvatar: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  teamMainInfo: {
    flex: 1,
  },
  purseStrip: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  purseCol: {
    flex: 1,
  },
  teamActionsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionBtn: {
    flex: 1,
  },
  playerTopControls: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  playerFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  filterChip: {
    paddingVertical: 5,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.pill,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#4F46E5',
  },
  playerCard: {
    marginBottom: spacing.xs,
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  playerCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playerInfoCol: {
    flex: 1,
  },
  playerNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 2,
    flexWrap: 'wrap',
  },
  statusRow: {
    marginTop: 4,
  },
  playerActionsCol: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginLeft: spacing.sm,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfBtn: {
    flex: 1,
  },
  poolLabel: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  playerSelectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  playerSelectionRowActive: {
    backgroundColor: '#EEF2FF',
  },
  selectBox: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  selectBoxActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  selectInfo: {
    flex: 1,
  },
  franchiseFilterRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  franchiseApprovalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  franchiseApproveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    gap: 6,
  },
  franchiseRejectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: borderRadius.md,
    gap: 6,
  },
});
