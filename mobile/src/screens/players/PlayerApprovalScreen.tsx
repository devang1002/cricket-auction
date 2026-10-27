import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  TextInput,
  RefreshControl,
  ScrollView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ScreenContainer,
  AppHeader,
  AppLoader,
  EmptyState,
} from '../../components';
import { AppIcon, IconName } from '../../components/ui/AppIcon';
import { useDialog } from '../../store/DialogContext';
import { playerService } from '../../services/api/playerService';
import { teamService } from '../../services/api/teamService';
import { seasonService } from '../../services/api/seasonService';
import {
  PlayerRegistration,
  PlayerCategory,
  Team,
  Season,
  RegistrationStatus,
  PlayerType,
  TransactionType,
} from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { PLAYER_TYPE_CONFIG } from '../../constants/cricketConstants';

const THEME = {
  primary: '#0F172A',
  surface: '#FFFFFF',
  background: '#F8FAFC',
  cardBg: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  green: '#2563EB',
  greenDark: '#1D4ED8',
  greenLight: '#EFF6FF',
  greenBorder: '#BFDBFE',
  amber: '#2563EB',
  amberDark: '#1D4ED8',
  amberLight: '#EFF6FF',
  amberBorder: '#BFDBFE',
  red: '#EF4444',
  redDark: '#DC2626',
  redLight: '#FEF2F2',
  redBorder: '#FECACA',
  blue: '#0F172A',
  blueDark: '#020617',
  blueLight: '#F1F5F9',
  blueBorder: '#CBD5E1',
  gold: '#2563EB',
  goldDark: '#1D4ED8',
  goldLight: '#EFF6FF',
  goldBorder: '#BFDBFE',
  purple: '#1E293B',
  purpleLight: '#F1F5F9',
};

type DeskTab = 'players' | 'franchises';
type PlayerFilterStatus = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';
type TeamFilterStatus = 'ALL' | 'PENDING' | 'ACTIVE';

export const PlayerApprovalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { confirm, showSuccess, showError } = useDialog();

  // Active Desk Switcher: Players vs Franchises
  const [activeDesk, setActiveDesk] = useState<DeskTab>('players');

  // Loading & Refreshing
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Common Meta
  const [categories, setCategories] = useState<PlayerCategory[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);

  // -------------------------------------------------------------
  // PLAYERS STATE
  // -------------------------------------------------------------
  const [registrations, setRegistrations] = useState<PlayerRegistration[]>([]);
  const [playerFilter, setPlayerFilter] = useState<PlayerFilterStatus>('PENDING');
  const [playerRoleFilter, setPlayerRoleFilter] = useState<number | 'ALL'>('ALL');
  const [playerSearch, setPlayerSearch] = useState<string>('');
  const [selectedRegIds, setSelectedRegIds] = useState<number[]>([]);
  const [selectionMode, setSelectionMode] = useState<boolean>(false);

  // Player Approval Modal
  const [playerModalVisible, setPlayerModalVisible] = useState<boolean>(false);
  const [selectedReg, setSelectedReg] = useState<PlayerRegistration | null>(null);
  const [modalCategoryId, setModalCategoryId] = useState<number>(1);
  const [modalBasePrice, setModalBasePrice] = useState<string>('200000');
  const [modalSetNumber, setModalSetNumber] = useState<string>('1');

  // -------------------------------------------------------------
  // FRANCHISES STATE
  // -------------------------------------------------------------
  const [teams, setTeams] = useState<Team[]>([]);
  const [teamFilter, setTeamFilter] = useState<TeamFilterStatus>('ALL');
  const [teamSearch, setTeamSearch] = useState<string>('');

  // Franchise Approval Modal
  const [teamModalVisible, setTeamModalVisible] = useState<boolean>(false);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [modalApprovedPurse, setModalApprovedPurse] = useState<string>('1000000000');
  const [modalMaxSquad, setModalMaxSquad] = useState<string>('25');
  const [modalMaxForeign, setModalMaxForeign] = useState<string>('8');

  // -------------------------------------------------------------
  // DATA FETCHING
  // -------------------------------------------------------------
  const loadDeskData = useCallback(async () => {
    try {
      const [regRes, catRes, teamsRes, seasonsRes] = await Promise.all([
        playerService.getRegistrations().catch(() => ({ success: false, data: [] })),
        playerService.getCategories().catch(() => ({ success: false, data: [] })),
        teamService.getTeams().catch(() => ({ success: false, data: [] })),
        seasonService.getSeasons().catch(() => ({ success: false, data: [] })),
      ]);

      if (regRes.success && regRes.data) {
        const items = Array.isArray(regRes.data)
          ? regRes.data
          : (regRes.data as any)?.items || [];
        setRegistrations(items);
      }

      if (catRes.success && catRes.data) {
        setCategories(catRes.data);
        if (catRes.data.length > 0) {
          setModalCategoryId(catRes.data[0].id);
        }
      }

      if (teamsRes.success && teamsRes.data) {
        const items = Array.isArray(teamsRes.data)
          ? teamsRes.data
          : (teamsRes.data as any)?.items || [];
        setTeams(items);
      }

      if (seasonsRes.success && seasonsRes.data) {
        const items = Array.isArray(seasonsRes.data)
          ? seasonsRes.data
          : (seasonsRes.data as any)?.items || [];
        setSeasons(items);
      }
    } catch (err) {
      console.warn('Error loading approvals desk data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDeskData();
  }, [loadDeskData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDeskData();
  };

  // -------------------------------------------------------------
  // PLAYER ACTIONS
  // -------------------------------------------------------------
  const isPendingStatus = (s: number) => s === RegistrationStatus.Pending || s === 1;
  const isApprovedStatus = (s: number) => s === RegistrationStatus.Approved || s === 2;
  const isRejectedStatus = (s: number) => s === RegistrationStatus.Rejected || s === 3;

  const pendingPlayersCount = registrations.filter((r) => isPendingStatus(r.registrationStatus)).length;
  const approvedPlayersCount = registrations.filter((r) => isApprovedStatus(r.registrationStatus)).length;
  const rejectedPlayersCount = registrations.filter((r) => isRejectedStatus(r.registrationStatus)).length;

  const handleOpenPlayerApprove = (reg: PlayerRegistration) => {
    setSelectedReg(reg);
    setModalCategoryId(reg.categoryId || (categories[0]?.id ?? 1));
    setModalBasePrice(reg.basePrice ? reg.basePrice.toString() : '200000');
    setModalSetNumber(reg.jerseyNumber ? reg.jerseyNumber.toString() : '1');
    setPlayerModalVisible(true);
  };

  const handleQuickApprovePlayer = async (reg: PlayerRegistration) => {
    setActionLoading(true);
    try {
      const res = await playerService.approveRegistration(
        reg.id,
        reg.categoryId || (categories[0]?.id ?? 1),
        reg.basePrice || 200000
      );
      if (res.success) {
        setRegistrations((prev) =>
          prev.map((r) => (r.id === reg.id ? { ...r, registrationStatus: RegistrationStatus.Approved } : r))
        );
        Alert.alert('Approved ✅', `${reg.playerName} is now approved for the auction pool.`);
      } else {
        Alert.alert('Error', res.message || 'Failed to approve player.');
      }
    } catch {
      Alert.alert('Error', 'Network error approving player.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmPlayerApproveModal = async () => {
    if (!selectedReg) return;
    setActionLoading(true);
    try {
      const parsedPrice = parseFloat(modalBasePrice) || 200000;
      const parsedSet = parseInt(modalSetNumber, 10) || 1;
      const res = await playerService.approveRegistration(
        selectedReg.id,
        modalCategoryId,
        parsedPrice,
        parsedSet
      );
      if (res.success) {
        setRegistrations((prev) =>
          prev.map((r) =>
            r.id === selectedReg.id
              ? {
                  ...r,
                  registrationStatus: RegistrationStatus.Approved,
                  categoryId: modalCategoryId,
                  basePrice: parsedPrice,
                }
              : r
          )
        );
        setPlayerModalVisible(false);
        Alert.alert('Approved ✅', `${selectedReg.playerName} approved for auction pool.`);
      } else {
        Alert.alert('Error', res.message || 'Failed to approve player.');
      }
    } catch {
      Alert.alert('Error', 'Network error occurred.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectPlayer = (reg: PlayerRegistration) => {
    Alert.alert('Reject Player', `Reject registration application for ${reg.playerName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          setActionLoading(true);
          try {
            const res = await playerService.rejectRegistration(reg.id, 'Does not meet eligibility');
            if (res.success) {
              setRegistrations((prev) =>
                prev.map((r) => (r.id === reg.id ? { ...r, registrationStatus: RegistrationStatus.Rejected } : r))
              );
              Alert.alert('Rejected ❌', `${reg.playerName} registration was rejected.`);
            } else {
              Alert.alert('Error', res.message || 'Failed to reject registration.');
            }
          } catch {
            Alert.alert('Error', 'Network error rejecting player.');
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  // Bulk Player Actions
  const handleToggleSelectReg = (id: number) => {
    setSelectedRegIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllFilteredPlayers = () => {
    const ids = filteredPlayers.map((r) => r.id);
    setSelectedRegIds(ids);
  };

  const handleBulkApprovePlayers = async () => {
    if (selectedRegIds.length === 0) return;
    Alert.alert(
      'Bulk Approve',
      `Approve ${selectedRegIds.length} selected players for the auction pool?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: `Approve (${selectedRegIds.length})`,
          onPress: async () => {
            setActionLoading(true);
            try {
              const res = await playerService.bulkUpdateRegistrations({
                registrationIds: selectedRegIds,
                isApproved: true,
              });
              if (res.success) {
                setRegistrations((prev) =>
                  prev.map((r) =>
                    selectedRegIds.includes(r.id)
                      ? { ...r, registrationStatus: RegistrationStatus.Approved }
                      : r
                  )
                );
                setSelectedRegIds([]);
                setSelectionMode(false);
                Alert.alert('Success ✅', `${selectedRegIds.length} players approved.`);
              } else {
                Alert.alert('Error', res.message || 'Failed bulk approval.');
              }
            } catch {
              Alert.alert('Error', 'Network error performing bulk approval.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleBulkRejectPlayers = async () => {
    if (selectedRegIds.length === 0) return;
    Alert.alert(
      'Bulk Reject',
      `Reject ${selectedRegIds.length} selected player registrations?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: `Reject (${selectedRegIds.length})`,
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              const res = await playerService.bulkUpdateRegistrations({
                registrationIds: selectedRegIds,
                isApproved: false,
              });
              if (res.success) {
                setRegistrations((prev) =>
                  prev.map((r) =>
                    selectedRegIds.includes(r.id)
                      ? { ...r, registrationStatus: RegistrationStatus.Rejected }
                      : r
                  )
                );
                setSelectedRegIds([]);
                setSelectionMode(false);
                Alert.alert('Notice', `${selectedRegIds.length} registrations rejected.`);
              } else {
                Alert.alert('Error', res.message || 'Failed bulk rejection.');
              }
            } catch {
              Alert.alert('Error', 'Network error performing bulk rejection.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  // -------------------------------------------------------------
  // FRANCHISE ACTIONS
  // -------------------------------------------------------------
  const pendingTeamsCount = teams.filter((t) => !t.status).length;
  const activeTeamsCount = teams.filter((t) => t.status).length;

  const handleOpenApproveTeam = (team: Team) => {
    setSelectedTeam(team);
    setModalApprovedPurse(
      team.initialPurse ? team.initialPurse.toString() : '1000000000'
    );
    setModalMaxSquad((team.maxSquadSize || 25).toString());
    setModalMaxForeign((team.maxForeignPlayers || 8).toString());
    setTeamModalVisible(true);
  };

  const handleConfirmApproveTeamModal = async () => {
    if (!selectedTeam) return;
    setActionLoading(true);
    try {
      const purseVal = parseFloat(modalApprovedPurse) || 1000000000;
      const squadVal = parseInt(modalMaxSquad, 10) || 25;
      const foreignVal = parseInt(modalMaxForeign, 10) || 8;

      const res = await teamService.approveFranchise(selectedTeam.id, {
        isApproved: true,
        approvedPurse: purseVal,
        maxSquadSize: squadVal,
        maxForeignPlayers: foreignVal,
      });

      if (res.success) {
        setTeams((prev) =>
          prev.map((t) =>
            t.id === selectedTeam.id
              ? {
                  ...t,
                  status: true,
                  initialPurse: purseVal,
                  currentPurse: purseVal,
                  maxSquadSize: squadVal,
                  maxForeignPlayers: foreignVal,
                }
              : t
          )
        );
        setTeamModalVisible(false);
        Alert.alert(
          'Franchise Activated ✅',
          `Franchise '${selectedTeam.teamName}' is now APPROVED with purse ${formatCurrency(purseVal)}.`
        );
      } else {
        Alert.alert('Error', res.message || 'Failed to approve franchise.');
      }
    } catch {
      Alert.alert('Error', 'Network error activating franchise.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectTeam = (team: Team) => {
    confirm({
      title: 'Reject Franchise',
      message: `Reject and remove the franchise application for '${team.teamName}'?`,
      confirmText: 'Reject & Delete',
      cancelText: 'Cancel',
      type: 'destructive',
      icon: 'trash-2',
      onConfirm: async () => {
        setActionLoading(true);
        try {
          const res = await teamService.rejectFranchise(team.id, true);
          if (res.success) {
            setTeams((prev) => prev.filter((t) => t.id !== team.id));
            showSuccess(`Application for '${team.teamName}' was rejected and removed.`, 'Franchise Rejected');
          } else {
            showError(res.message || 'Failed to reject franchise.');
          }
        } catch {
          showError('Network error rejecting franchise.');
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  // -------------------------------------------------------------
  // FILTERING
  // -------------------------------------------------------------
  const filteredPlayers = registrations.filter((r) => {
    if (playerSearch.trim()) {
      const q = playerSearch.toLowerCase();
      const matchName = r.playerName?.toLowerCase().includes(q);
      const matchCountry = r.country?.toLowerCase().includes(q);
      if (!matchName && !matchCountry) return false;
    }
    if (playerFilter === 'PENDING' && !isPendingStatus(r.registrationStatus)) return false;
    if (playerFilter === 'APPROVED' && !isApprovedStatus(r.registrationStatus)) return false;
    if (playerFilter === 'REJECTED' && !isRejectedStatus(r.registrationStatus)) return false;
    if (playerRoleFilter !== 'ALL' && r.playerType !== playerRoleFilter) return false;
    return true;
  });

  const filteredTeams = teams.filter((t) => {
    if (teamSearch.trim()) {
      const q = teamSearch.toLowerCase();
      const matchName = t.teamName?.toLowerCase().includes(q);
      const matchCode = t.shortCode?.toLowerCase().includes(q);
      const matchOwner = t.ownerName?.toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchOwner) return false;
    }
    if (teamFilter === 'PENDING' && t.status) return false;
    if (teamFilter === 'ACTIVE' && !t.status) return false;
    return true;
  });

  // -------------------------------------------------------------
  // RENDER: PLAYERS DESK
  // -------------------------------------------------------------
  const renderPlayersDesk = () => (
    <View style={{ flex: 1 }}>
      {/* Player Filter Bar */}
      <View style={styles.filterSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterPillsRow}>
          <TouchableOpacity
            style={[styles.filterPill, playerFilter === 'ALL' && styles.filterPillActive]}
            onPress={() => setPlayerFilter('ALL')}
          >
            <Text style={[styles.filterPillText, playerFilter === 'ALL' && styles.filterPillTextActive]}>
              All ({registrations.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, playerFilter === 'PENDING' && styles.filterPillAmber]}
            onPress={() => setPlayerFilter('PENDING')}
          >
            <Text style={[styles.filterPillText, playerFilter === 'PENDING' && styles.filterPillAmberText]}>
              Pending ({pendingPlayersCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, playerFilter === 'APPROVED' && styles.filterPillGreen]}
            onPress={() => setPlayerFilter('APPROVED')}
          >
            <Text style={[styles.filterPillText, playerFilter === 'APPROVED' && styles.filterPillGreenText]}>
              Approved ({approvedPlayersCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, playerFilter === 'REJECTED' && styles.filterPillRed]}
            onPress={() => setPlayerFilter('REJECTED')}
          >
            <Text style={[styles.filterPillText, playerFilter === 'REJECTED' && styles.filterPillRedText]}>
              Rejected ({rejectedPlayersCount})
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Search Input & Selection Toggle */}
        <View style={styles.searchRow}>
          <View style={styles.searchBarContainer}>
            <AppIcon name="search" size={16} color={THEME.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search player name, country..."
              placeholderTextColor={THEME.textMuted}
              value={playerSearch}
              onChangeText={setPlayerSearch}
            />
            {playerSearch.length > 0 && (
              <TouchableOpacity onPress={() => setPlayerSearch('')}>
                <AppIcon name="x" size={16} color={THEME.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[styles.bulkModeBtn, selectionMode && styles.bulkModeBtnActive]}
            onPress={() => {
              setSelectionMode(!selectionMode);
              if (selectionMode) setSelectedRegIds([]);
            }}
          >
            <AppIcon
              name={selectionMode ? 'x' : 'check-circle'}
              size={16}
              color={selectionMode ? '#FFFFFF' : THEME.textPrimary}
            />
            <Text style={[styles.bulkModeBtnText, selectionMode && { color: '#FFFFFF' }]}>
              {selectionMode ? 'Done' : 'Select'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Role Filter Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subFilterRow}>
          <TouchableOpacity
            style={[styles.rolePill, playerRoleFilter === 'ALL' && styles.rolePillActive]}
            onPress={() => setPlayerRoleFilter('ALL')}
          >
            <Text style={[styles.rolePillText, playerRoleFilter === 'ALL' && styles.rolePillTextActive]}>
              All Roles
            </Text>
          </TouchableOpacity>
          {[
            { id: PlayerType.Batsman, label: 'Batsman' },
            { id: PlayerType.Bowler, label: 'Bowler' },
            { id: PlayerType.AllRounder, label: 'All-Rounder' },
            { id: PlayerType.WicketKeeper, label: 'Wk-Keeper' },
          ].map((role) => (
            <TouchableOpacity
              key={role.id}
              style={[styles.rolePill, playerRoleFilter === role.id && styles.rolePillActive]}
              onPress={() => setPlayerRoleFilter(role.id)}
            >
              <Text style={[styles.rolePillText, playerRoleFilter === role.id && styles.rolePillTextActive]}>
                {role.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Bulk Action Bar (When in selection mode) */}
      {selectionMode && (
        <View style={styles.bulkActionBar}>
          <View style={styles.bulkActionInfo}>
            <Text style={styles.bulkActionCount}>
              {selectedRegIds.length} Selected
            </Text>
            <TouchableOpacity onPress={handleSelectAllFilteredPlayers}>
              <Text style={styles.bulkSelectAllText}>Select All ({filteredPlayers.length})</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bulkButtonsGroup}>
            <TouchableOpacity
              style={[styles.bulkActionApproveBtn, selectedRegIds.length === 0 && { opacity: 0.5 }]}
              onPress={handleBulkApprovePlayers}
              disabled={selectedRegIds.length === 0 || actionLoading}
            >
              <AppIcon name="check" size={14} color="#FFFFFF" />
              <Text style={styles.bulkActionBtnText}>Approve</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.bulkActionRejectBtn, selectedRegIds.length === 0 && { opacity: 0.5 }]}
              onPress={handleBulkRejectPlayers}
              disabled={selectedRegIds.length === 0 || actionLoading}
            >
              <AppIcon name="x" size={14} color="#FFFFFF" />
              <Text style={styles.bulkActionBtnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Players List */}
      <FlatList
        data={filteredPlayers}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => {
          const isPending = isPendingStatus(item.registrationStatus);
          const isApproved = isApprovedStatus(item.registrationStatus);
          const isRejected = isRejectedStatus(item.registrationStatus);
          const isSelected = selectedRegIds.includes(item.id);
          const roleConfig = PLAYER_TYPE_CONFIG[item.playerType] || PLAYER_TYPE_CONFIG[1];

          return (
            <TouchableOpacity
              style={[styles.itemCard, isSelected && styles.itemCardSelected]}
              activeOpacity={selectionMode ? 0.7 : 1}
              onPress={() => {
                if (selectionMode) handleToggleSelectReg(item.id);
              }}
            >
              <View style={styles.cardHeaderRow}>
                {/* Selection Checkbox */}
                {selectionMode && (
                  <TouchableOpacity
                    style={[styles.checkbox, isSelected && styles.checkboxActive]}
                    onPress={() => handleToggleSelectReg(item.id)}
                  >
                    {isSelected && <AppIcon name="check" size={12} color="#FFFFFF" />}
                  </TouchableOpacity>
                )}

                {/* Avatar Initial */}
                <View style={[styles.avatarCircle, { backgroundColor: roleConfig.color || '#3B82F6' }]}>
                  <Text style={styles.avatarText}>
                    {item.playerName ? item.playerName.charAt(0).toUpperCase() : 'P'}
                  </Text>
                </View>

                {/* Player Info */}
                <View style={styles.playerMainInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.playerNameText} numberOfLines={1}>
                      {item.playerName}
                    </Text>
                    {item.isOverseas && (
                      <View style={styles.overseasTag}>
                        <Text style={styles.overseasTagText}>✈️ Overseas</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.playerSubText}>
                    {item.country || 'India'} • {roleConfig.label}
                  </Text>
                </View>

                {/* Status Badge */}
                {isPending && (
                  <View style={styles.statusBadgeAmber}>
                    <Text style={styles.statusBadgeAmberText}>PENDING</Text>
                  </View>
                )}
                {isApproved && (
                  <View style={styles.statusBadgeGreen}>
                    <Text style={styles.statusBadgeGreenText}>APPROVED</Text>
                  </View>
                )}
                {isRejected && (
                  <View style={styles.statusBadgeRed}>
                    <Text style={styles.statusBadgeRedText}>REJECTED</Text>
                  </View>
                )}
              </View>

              {/* Specs & Base Price Strip */}
              <View style={styles.cardSpecsStrip}>
                <View style={styles.specsItem}>
                  <Text style={styles.specsLabel}>REQUESTED BASE</Text>
                  <Text style={styles.specsValueHighlight}>
                    {formatCurrency(item.basePrice)}
                  </Text>
                </View>

                <View style={styles.specsItem}>
                  <Text style={styles.specsLabel}>ASSIGNED SET</Text>
                  <Text style={styles.specsValue}>
                    {item.categoryName || 'General Pool'}
                  </Text>
                </View>

                <View style={styles.specsItem}>
                  <Text style={styles.specsLabel}>LOT NUMBER</Text>
                  <Text style={styles.specsValue}>
                    {item.jerseyNumber ? `Set ${item.jerseyNumber}` : 'Set 1'}
                  </Text>
                </View>
              </View>

              {/* Action Buttons Row */}
              <View style={styles.cardActionsRow}>
                {isPending ? (
                  <>
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleOpenPlayerApprove(item)}
                      disabled={actionLoading}
                    >
                      <AppIcon name="check" size={16} color="#FFFFFF" />
                      <Text style={styles.approveBtnText}>Accept / Set Price</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.quickApproveBtn}
                      onPress={() => handleQuickApprovePlayer(item)}
                      disabled={actionLoading}
                    >
                      <AppIcon name="zap" size={14} color={THEME.greenDark} />
                      <Text style={styles.quickApproveBtnText}>1-Tap</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => handleRejectPlayer(item)}
                      disabled={actionLoading}
                    >
                      <AppIcon name="x" size={16} color={THEME.redDark} />
                      <Text style={styles.rejectBtnText}>Reject</Text>
                    </TouchableOpacity>
                  </>
                ) : isRejected ? (
                  <TouchableOpacity
                    style={styles.reApproveBtn}
                    onPress={() => handleOpenPlayerApprove(item)}
                    disabled={actionLoading}
                  >
                    <AppIcon name="repeat" size={14} color="#FFFFFF" />
                    <Text style={styles.reApproveBtnText}>Re-Approve Player</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.approvedNoticeRow}>
                    <Text style={styles.approvedNoticeText}>
                      ✓ In Auction Pool ({item.categoryName || 'Ready'})
                    </Text>
                    <TouchableOpacity
                      style={styles.withdrawSmallBtn}
                      onPress={() => handleRejectPlayer(item)}
                      disabled={actionLoading}
                    >
                      <Text style={styles.withdrawSmallBtnText}>Withdraw</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="users"
            title="No Player Nominations Found"
            description={
              playerSearch
                ? 'No matching players for your search criteria.'
                : 'All player registrations in this category have been processed.'
            }
          />
        }
      />
    </View>
  );

  // -------------------------------------------------------------
  // RENDER: FRANCHISES DESK
  // -------------------------------------------------------------
  const renderFranchisesDesk = () => (
    <View style={{ flex: 1 }}>
      {/* Franchise Filter Bar */}
      <View style={styles.filterSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterPillsRow}>
          <TouchableOpacity
            style={[styles.filterPill, teamFilter === 'ALL' && styles.filterPillActive]}
            onPress={() => setTeamFilter('ALL')}
          >
            <Text style={[styles.filterPillText, teamFilter === 'ALL' && styles.filterPillTextActive]}>
              All ({teams.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, teamFilter === 'PENDING' && styles.filterPillAmber]}
            onPress={() => setTeamFilter('PENDING')}
          >
            <Text style={[styles.filterPillText, teamFilter === 'PENDING' && styles.filterPillAmberText]}>
              ⏳ Pending Approval ({pendingTeamsCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, teamFilter === 'ACTIVE' && styles.filterPillGreen]}
            onPress={() => setTeamFilter('ACTIVE')}
          >
            <Text style={[styles.filterPillText, teamFilter === 'ACTIVE' && styles.filterPillGreenText]}>
              ✅ Active Franchises ({activeTeamsCount})
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Search Bar */}
        <View style={styles.searchRow}>
          <View style={[styles.searchBarContainer, { flex: 1 }]}>
            <AppIcon name="search" size={16} color={THEME.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search team name, code, owner..."
              placeholderTextColor={THEME.textMuted}
              value={teamSearch}
              onChangeText={setTeamSearch}
            />
            {teamSearch.length > 0 && (
              <TouchableOpacity onPress={() => setTeamSearch('')}>
                <AppIcon name="x" size={16} color={THEME.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Franchises List */}
      <FlatList
        data={filteredTeams}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => {
          const isPending = !item.status;
          const seasonMatch = seasons.find((s) => s.id === item.seasonId);

          return (
            <View style={styles.itemCard}>
              <View style={styles.cardHeaderRow}>
                {/* Team Avatar */}
                <View
                  style={[
                    styles.teamAvatar,
                    { backgroundColor: item.primaryColor || THEME.blueDark },
                  ]}
                >
                  <Text style={styles.teamAvatarText}>{item.shortCode || 'TM'}</Text>
                </View>

                {/* Team Details */}
                <View style={styles.playerMainInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.playerNameText} numberOfLines={1}>
                      {item.teamName}
                    </Text>
                  </View>
                  <Text style={styles.playerSubText}>
                    {item.homeCity || 'Arena'} • Owner: {item.ownerName || 'Management'}
                  </Text>
                  {seasonMatch && (
                    <Text style={styles.seasonTagText}>
                      🏆 {seasonMatch.name}
                    </Text>
                  )}
                </View>

                {/* Status Badge */}
                {isPending ? (
                  <View style={styles.statusBadgeAmber}>
                    <Text style={styles.statusBadgeAmberText}>PENDING</Text>
                  </View>
                ) : (
                  <View style={styles.statusBadgeGreen}>
                    <Text style={styles.statusBadgeGreenText}>ACTIVE</Text>
                  </View>
                )}
              </View>

              {/* Financials Strip */}
              <View style={styles.cardSpecsStrip}>
                <View style={styles.specsItem}>
                  <Text style={styles.specsLabel}>PURSE BUDGET</Text>
                  <Text style={styles.specsValueHighlight}>
                    {formatCurrency(item.initialPurse || 1000000000)}
                  </Text>
                </View>

                <View style={styles.specsItem}>
                  <Text style={styles.specsLabel}>MAX SQUAD</Text>
                  <Text style={styles.specsValue}>{item.maxSquadSize || 25} Players</Text>
                </View>

                <View style={styles.specsItem}>
                  <Text style={styles.specsLabel}>MAX OVERSEAS</Text>
                  <Text style={styles.specsValue}>{item.maxForeignPlayers || 8} Slots</Text>
                </View>
              </View>

              {/* Action Buttons Row */}
              <View style={styles.cardActionsRow}>
                {isPending ? (
                  <>
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleOpenApproveTeam(item)}
                      disabled={actionLoading}
                    >
                      <AppIcon name="check" size={16} color="#FFFFFF" />
                      <Text style={styles.approveBtnText}>Accept Franchise</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => handleRejectTeam(item)}
                      disabled={actionLoading}
                    >
                      <AppIcon name="x" size={16} color={THEME.redDark} />
                      <Text style={styles.rejectBtnText}>Reject Application</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <View style={styles.activeTeamActionRow}>
                    <TouchableOpacity
                      style={styles.secondaryActionBtn}
                      onPress={() => handleOpenApproveTeam(item)}
                    >
                      <AppIcon name="dollar-sign" size={14} color={THEME.textPrimary} />
                      <Text style={styles.secondaryActionBtnText}>Edit Purse</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.rejectSmallBtn}
                      onPress={() => handleRejectTeam(item)}
                    >
                      <Text style={styles.rejectSmallBtnText}>Deactivate / Remove</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="shield"
            title="No Franchise Applications Found"
            description={
              teamSearch
                ? 'No franchises match your search query.'
                : 'All franchise registration submissions are currently resolved.'
            }
          />
        }
      />
    </View>
  );

  // -------------------------------------------------------------
  // MAIN VIEW
  // -------------------------------------------------------------
  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={THEME.background}>
      <AppHeader
        title="Approvals & Verifications Desk"
        subtitle="Accept or reject player nominations & franchise applications"
        showBack
        onBack={() => navigation.goBack()}
      />

      {/* Primary Desk Selector (Players vs Franchises) */}
      <View style={styles.deskSelectorContainer}>
        <TouchableOpacity
          style={[styles.deskTabBtn, activeDesk === 'players' && styles.deskTabBtnActive]}
          onPress={() => setActiveDesk('players')}
          activeOpacity={0.7}
        >
          <AppIcon
            name="users"
            size={16}
            color={activeDesk === 'players' ? '#FFFFFF' : THEME.textSecondary}
          />
          <Text
            style={[styles.deskTabBtnText, activeDesk === 'players' && styles.deskTabBtnTextActive]}
            numberOfLines={1}
          >
            Players
          </Text>
          {pendingPlayersCount > 0 && (
            <View style={[styles.tabBadge, activeDesk === 'players' && styles.tabBadgeActive]}>
              <Text style={[styles.tabBadgeText, activeDesk === 'players' && styles.tabBadgeTextActive]}>
                {pendingPlayersCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.deskTabBtn, activeDesk === 'franchises' && styles.deskTabBtnActive]}
          onPress={() => setActiveDesk('franchises')}
          activeOpacity={0.7}
        >
          <AppIcon
            name="shield"
            size={16}
            color={activeDesk === 'franchises' ? '#FFFFFF' : THEME.textSecondary}
          />
          <Text
            style={[styles.deskTabBtnText, activeDesk === 'franchises' && styles.deskTabBtnTextActive]}
            numberOfLines={1}
          >
            Franchises
          </Text>
          {pendingTeamsCount > 0 && (
            <View style={[styles.tabBadge, activeDesk === 'franchises' && styles.tabBadgeActive]}>
              <Text style={[styles.tabBadgeText, activeDesk === 'franchises' && styles.tabBadgeTextActive]}>
                {pendingTeamsCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      {loading ? (
        <AppLoader message="Loading verification desk..." />
      ) : activeDesk === 'players' ? (
        renderPlayersDesk()
      ) : (
        renderFranchisesDesk()
      )}

      {/* ========================================================= */}
      {/* MODAL 1: PLAYER APPROVAL CONFIGURATION                    */}
      {/* ========================================================= */}
      {playerModalVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Approve Player</Text>
                <Text style={styles.modalSubtitle}>
                  {selectedReg?.playerName} ({selectedReg?.country || 'India'})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setPlayerModalVisible(false)}>
                <AppIcon name="x" size={20} color={THEME.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Category Assignment */}
              <Text style={styles.inputLabel}>ASSIGN AUCTION CATEGORY / SET</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.catChip, modalCategoryId === cat.id && styles.catChipActive]}
                    onPress={() => {
                      setModalCategoryId(cat.id);
                      if (cat.defaultBasePrice) {
                        setModalBasePrice(cat.defaultBasePrice.toString());
                      }
                    }}
                  >
                    <Text style={[styles.catChipText, modalCategoryId === cat.id && styles.catChipTextActive]}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Confirmed Base Price */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>
                CONFIRMED BASE PRICE (INR ₹)
              </Text>
              <View style={styles.modalInputWrapper}>
                <Text style={styles.currencyPrefix}>₹</Text>
                <TextInput
                  style={styles.modalTextInput}
                  value={modalBasePrice}
                  onChangeText={setModalBasePrice}
                  keyboardType="numeric"
                  placeholder="e.g. 2000000"
                />
              </View>
              <Text style={styles.helperPreview}>
                Auction Starting Price: {formatCurrency(parseFloat(modalBasePrice) || 0)}
              </Text>

              {/* Lot / Set Number */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>LOT / SET NUMBER</Text>
              <View style={styles.modalInputWrapper}>
                <TextInput
                  style={styles.modalTextInput}
                  value={modalSetNumber}
                  onChangeText={setModalSetNumber}
                  keyboardType="numeric"
                  placeholder="1"
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setPlayerModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmPlayerApproveModal}
                disabled={actionLoading}
              >
                <Text style={styles.modalConfirmBtnText}>
                  {actionLoading ? 'Processing...' : 'Confirm Approval ✅'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: FRANCHISE APPROVAL CONFIGURATION                 */}
      {/* ========================================================= */}
      {teamModalVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Approve Franchise</Text>
                <Text style={styles.modalSubtitle}>
                  {selectedTeam?.teamName} ({selectedTeam?.shortCode})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setTeamModalVisible(false)}>
                <AppIcon name="x" size={20} color={THEME.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Approved Starting Purse */}
              <Text style={styles.inputLabel}>STARTING FRANCHISE PURSE BUDGET (INR ₹)</Text>
              <View style={styles.modalInputWrapper}>
                <Text style={styles.currencyPrefix}>₹</Text>
                <TextInput
                  style={styles.modalTextInput}
                  value={modalApprovedPurse}
                  onChangeText={setModalApprovedPurse}
                  keyboardType="numeric"
                  placeholder="1000000000"
                />
              </View>
              <Text style={styles.helperPreview}>
                Allocated Purse: {formatCurrency(parseFloat(modalApprovedPurse) || 0)}
              </Text>

              {/* Max Squad Size */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>MAXIMUM SQUAD SIZE</Text>
              <View style={styles.modalInputWrapper}>
                <TextInput
                  style={styles.modalTextInput}
                  value={modalMaxSquad}
                  onChangeText={setModalMaxSquad}
                  keyboardType="numeric"
                  placeholder="25"
                />
              </View>

              {/* Max Foreign Players */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>MAXIMUM OVERSEAS PLAYERS</Text>
              <View style={styles.modalInputWrapper}>
                <TextInput
                  style={styles.modalTextInput}
                  value={modalMaxForeign}
                  onChangeText={setModalMaxForeign}
                  keyboardType="numeric"
                  placeholder="8"
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setTeamModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmApproveTeamModal}
                disabled={actionLoading}
              >
                <Text style={styles.modalConfirmBtnText}>
                  {actionLoading ? 'Activating...' : 'Activate Franchise ✅'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </ScreenContainer>
  );
};

// -------------------------------------------------------------
// STYLES
// -------------------------------------------------------------
const styles = StyleSheet.create({
  deskSelectorContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    gap: 8,
  },
  deskTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    gap: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  deskTabBtnActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  deskTabBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textSecondary,
    flexShrink: 1,
  },
  deskTabBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  tabBadge: {
    backgroundColor: THEME.amberLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.amberBorder,
  },
  tabBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  tabBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: THEME.amberDark,
  },
  tabBadgeTextActive: {
    color: '#FFFFFF',
  },
  filterSection: {
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  filterPillsRow: {
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  filterPillActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textSecondary,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  filterPillAmber: {
    backgroundColor: '#FFFBEB',
    borderColor: '#F59E0B',
  },
  filterPillAmberText: {
    color: '#D97706',
    fontWeight: '800',
  },
  filterPillGreen: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  filterPillGreenText: {
    color: '#1D4ED8',
    fontWeight: '800',
  },
  filterPillRed: {
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
  },
  filterPillRedText: {
    color: '#DC2626',
    fontWeight: '800',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 6,
  },
  searchBarContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: THEME.textPrimary,
    paddingVertical: 0,
  },
  bulkModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 6,
  },
  bulkModeBtnActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  bulkModeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  subFilterRow: {
    paddingHorizontal: 16,
    gap: 6,
    paddingTop: 4,
  },
  rolePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
  },
  rolePillActive: {
    backgroundColor: THEME.blueLight,
    borderWidth: 1,
    borderColor: THEME.blueBorder,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.textMuted,
  },
  rolePillTextActive: {
    color: THEME.blueDark,
    fontWeight: '800',
  },
  bulkActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.blueBorder,
  },
  bulkActionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bulkActionCount: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.blueDark,
  },
  bulkSelectAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.blueDark,
    textDecorationLine: 'underline',
  },
  bulkButtonsGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  bulkActionApproveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.greenDark,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  bulkActionRejectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.redDark,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  bulkActionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  listContainer: {
    padding: 14,
    paddingBottom: 40,
    gap: 12,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  itemCardSelected: {
    borderColor: THEME.blue,
    backgroundColor: '#F8FAFC',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxActive: {
    backgroundColor: THEME.blue,
    borderColor: THEME.blue,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  teamAvatar: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamAvatarText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  playerMainInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  playerNameText: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  playerSubText: {
    fontSize: 12,
    fontWeight: '500',
    color: THEME.textSecondary,
    marginTop: 2,
  },
  seasonTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.amberDark,
    marginTop: 2,
  },
  overseasTag: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  overseasTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.blueDark,
  },
  statusBadgeAmber: {
    backgroundColor: THEME.amberLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.amberBorder,
  },
  statusBadgeAmberText: {
    fontSize: 10,
    fontWeight: '900',
    color: THEME.amberDark,
    letterSpacing: 0.5,
  },
  statusBadgeGreen: {
    backgroundColor: THEME.greenLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.greenBorder,
  },
  statusBadgeGreenText: {
    fontSize: 10,
    fontWeight: '900',
    color: THEME.greenDark,
    letterSpacing: 0.5,
  },
  statusBadgeRed: {
    backgroundColor: THEME.redLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.redBorder,
  },
  statusBadgeRedText: {
    fontSize: 10,
    fontWeight: '900',
    color: THEME.redDark,
    letterSpacing: 0.5,
  },
  cardSpecsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 10,
    justifyContent: 'space-between',
  },
  specsItem: {
    flex: 1,
  },
  specsLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.textMuted,
    letterSpacing: 0.5,
  },
  specsValueHighlight: {
    fontSize: 13,
    fontWeight: '900',
    color: THEME.greenDark,
    marginTop: 2,
  },
  specsValue: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textPrimary,
    marginTop: 2,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  approveBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  quickApproveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.greenLight,
    borderWidth: 1,
    borderColor: THEME.greenBorder,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 4,
  },
  quickApproveBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.greenDark,
  },
  rejectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.redLight,
    borderWidth: 1,
    borderColor: THEME.redBorder,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 4,
  },
  rejectBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.redDark,
  },
  reApproveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.primary,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  reApproveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  approvedNoticeRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  approvedNoticeText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.greenDark,
  },
  withdrawSmallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: THEME.redLight,
    borderWidth: 1,
    borderColor: THEME.redBorder,
  },
  withdrawSmallBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.redDark,
  },
  activeTeamActionRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  secondaryActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  rejectSmallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: THEME.redLight,
    borderWidth: 1,
    borderColor: THEME.redBorder,
  },
  rejectSmallBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.redDark,
  },
  // Modal Styles
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
    zIndex: 999,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  modalSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.textSecondary,
    marginTop: 2,
  },
  modalBody: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.textMuted,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  categoryScroll: {
    gap: 8,
    paddingBottom: 4,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  catChipActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textSecondary,
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },
  modalInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    height: 44,
  },
  currencyPrefix: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.textMuted,
    marginRight: 6,
  },
  modalTextInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: THEME.textPrimary,
    paddingVertical: 0,
  },
  helperPreview: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.greenDark,
    marginTop: 4,
  },
  modalFooter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  modalCancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textSecondary,
  },
  modalConfirmBtn: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  modalConfirmBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
