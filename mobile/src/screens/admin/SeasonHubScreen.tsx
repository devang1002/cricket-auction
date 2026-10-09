import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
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
import { useTheme } from '../../store/ThemeContext';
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
} from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { PLAYER_TYPE_CONFIG } from '../../constants/cricketConstants';

export const SeasonHubScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const seasonId = route.params?.seasonId || 1;
  const seasonNameParam = route.params?.seasonName || 'Tournament Hub';
  const initialTabParam = route.params?.initialTab || 'franchises';

  const [activeTab, setActiveTab] = useState<'franchises' | 'players'>(initialTabParam);
  const [season, setSeason] = useState<Season | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [registrations, setRegistrations] = useState<PlayerRegistration[]>([]);
  const [categories, setCategories] = useState<PlayerCategory[]>([]);
  const [talentPool, setTalentPool] = useState<Player[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filter
  const [teamSearch, setTeamSearch] = useState('');
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerFilter, setPlayerFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');

  // Franchise Modals
  const [addTeamModalVisible, setAddTeamModalVisible] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newShortCode, setNewShortCode] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newHomeCity, setNewHomeCity] = useState('');
  const [newInitialPurse, setNewInitialPurse] = useState('100000000');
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

  const loadHubData = useCallback(async () => {
    try {
      const [seasonRes, teamsRes, regRes, catRes, playersRes] = await Promise.all([
        seasonService.getSeasonById(seasonId),
        teamService.getTeams({ seasonId }),
        playerService.getRegistrations(),
        playerService.getCategories(),
        playerService.getPlayers({ pageSize: 100 }),
      ]);

      if (seasonRes.success && seasonRes.data) {
        setSeason(seasonRes.data);
      }
      if (teamsRes.success && teamsRes.data) {
        const items = Array.isArray(teamsRes.data)
          ? teamsRes.data
          : (teamsRes.data as any)?.items || [];
        setTeams(items);
      }
      if (regRes.success && regRes.data) {
        const items = Array.isArray(regRes.data)
          ? regRes.data
          : (regRes.data as any)?.items || [];
        setRegistrations(items);
      }
      if (catRes.success && catRes.data) {
        setCategories(catRes.data);
        if (catRes.data.length > 0) {
          setApprovedCategory(catRes.data[0].id);
          setBulkCategory(catRes.data[0].id);
        }
      }
      if (playersRes.success && playersRes.data) {
        const items = Array.isArray(playersRes.data)
          ? playersRes.data
          : (playersRes.data as any)?.items || [];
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

  // Add Franchise Handler
  const handleSaveFranchise = async () => {
    if (!newTeamName.trim() || !newShortCode.trim()) {
      Alert.alert('Validation Error', 'Franchise name and short code are required.');
      return;
    }

    setSavingTeam(true);
    try {
      const res = await teamService.createTeam({
        seasonId,
        teamName: newTeamName.trim(),
        shortCode: newShortCode.trim().toUpperCase(),
        ownerName: newOwnerName.trim() || 'Management',
        homeCity: newHomeCity.trim() || 'City Arena',
        initialPurse: parseFloat(newInitialPurse) || 100000000,
        currentPurse: parseFloat(newInitialPurse) || 100000000,
        maxSquadSize: 25,
        minSquadSize: 18,
        maxForeignPlayers: 8,
        minDomesticPlayers: 10,
        status: true,
      });

      if (res.success) {
        Alert.alert('Success', 'Franchise added to tournament season.');
        setAddTeamModalVisible(false);
        setNewTeamName('');
        setNewShortCode('');
        loadHubData();
      } else {
        Alert.alert('Error', res.message || 'Failed to add franchise.');
      }
    } catch {
      Alert.alert('Error', 'Network error adding franchise.');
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

  // Player Approval Handlers
  const handleOpenApproveModal = (reg: PlayerRegistration) => {
    setSelectedReg(reg);
    setApprovedBasePrice(reg.basePrice ? reg.basePrice.toString() : '200000');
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
        Alert.alert('Approved', `${selectedReg.playerName} approved for auction.`);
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
    Alert.alert('Reject Player', `Reject nomination for ${reg.playerName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await playerService.rejectRegistration(reg.id, 'Does not meet criteria');
            if (res.success) {
              loadHubData();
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
      const res = await playerService.bulkRegisterPlayers(
        seasonId,
        selectedPlayerIds,
        bulkCategory,
        parseFloat(bulkBasePrice) || 200000
      );

      if (res.success) {
        Alert.alert('Success', `${selectedPlayerIds.length} players enrolled into tournament.`);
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

  const filteredTeams = teams.filter(
    (t) =>
      t.teamName.toLowerCase().includes(teamSearch.toLowerCase()) ||
      t.shortCode.toLowerCase().includes(teamSearch.toLowerCase())
  );

  const filteredRegistrations = registrations.filter((r) => {
    if (playerSearch.trim() && !r.playerName.toLowerCase().includes(playerSearch.toLowerCase())) {
      return false;
    }
    if (playerFilter === 'PENDING') return r.registrationStatus === 1;
    if (playerFilter === 'APPROVED') return r.registrationStatus === 2;
    if (playerFilter === 'REJECTED') return r.registrationStatus === 3;
    return true;
  });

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
        >
          <AppIcon
            name="users"
            size={18}
            color={activeTab === 'players' ? colors.success : colors.textSecondary}
          />
          <AppText
            variant="subtitle2"
            weight="800"
            color={activeTab === 'players' ? colors.success : colors.textSecondary}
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
          {/* Subheader with Add Button */}
          <View style={styles.tabHeaderRow}>
            <AppInput
              placeholder="Search franchises by name or code..."
              value={teamSearch}
              onChangeText={setTeamSearch}
              leftIcon="search"
              clearable
              containerStyle={styles.searchBar}
            />
            <AppButton
              title="+ Add Team"
              variant="primary"
              size="sm"
              onPress={() => setAddTeamModalVisible(true)}
              leftIcon="plus"
              fullWidth={false}
            />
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
                    <AppText variant="h3" color={colors.textInverse} weight="800">
                      {item.shortCode}
                    </AppText>
                  </View>

                  <View style={styles.teamMainInfo}>
                    <AppText variant="h3" color={colors.textPrimary} weight="800">
                      {item.teamName}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      Owner: {item.ownerName || 'Management'} • City: {item.homeCity || 'City Arena'}
                    </AppText>
                  </View>
                </View>

                {/* Purse Information Strip */}
                <View style={styles.purseStrip}>
                  <View style={styles.purseCol}>
                    <AppText variant="caption" color={colors.textSecondary}>
                      INITIAL BUDGET
                    </AppText>
                    <AppText variant="subtitle2" weight="700" color={colors.textPrimary}>
                      {formatCurrency(item.initialPurse)}
                    </AppText>
                  </View>
                  <View style={styles.purseCol}>
                    <AppText variant="caption" color={colors.textSecondary}>
                      CURRENT PURSE
                    </AppText>
                    <AppText variant="subtitle2" weight="800" color={colors.successDark}>
                      {formatCurrency(item.currentPurse)}
                    </AppText>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.teamActionsRow}>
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
              </AppCard>
            )}
            ListEmptyComponent={
              <EmptyState
                icon="shield"
                title="No Franchises Enrolled"
                description="Add franchises to this season to allocate initial auction purses."
                actionTitle="+ Add First Franchise"
                onActionPress={() => setAddTeamModalVisible(true)}
              />
            }
          />
        </View>
      ) : (
        /* ==================== TAB 2: PLAYERS POOL ==================== */
        <View style={styles.tabContentContainer}>
          <View style={styles.playerTopControls}>
            <AppInput
              placeholder="Search players by name..."
              value={playerSearch}
              onChangeText={setPlayerSearch}
              leftIcon="search"
              clearable
              containerStyle={styles.searchBar}
            />

            <View style={styles.playerFilterRow}>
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

              <AppButton
                title="+ Enroll Players"
                variant="gold"
                size="sm"
                onPress={() => setBulkModalVisible(true)}
                leftIcon="user-plus"
                fullWidth={false}
              />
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
              const roleConfig = PLAYER_TYPE_CONFIG[item.playerType] || PLAYER_TYPE_CONFIG[1];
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
                        <Badge label={roleConfig.label} color={roleConfig.color} size="sm" />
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
                          color={isApproved ? colors.success : isPending ? colors.warning : colors.danger}
                          bgColor={isApproved ? colors.successLight : isPending ? colors.warningLight : colors.dangerLight}
                          size="sm"
                        />
                      </View>
                    </View>

                    {isPending && (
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
                actionTitle="+ Enroll Talent Pool Players"
                onActionPress={() => setBulkModalVisible(true)}
              />
            }
          />
        </View>
      )}

      {/* ==================== MODALS ==================== */}

      {/* 1. Add Franchise Modal */}
      <AppModal
        visible={addTeamModalVisible}
        onClose={() => setAddTeamModalVisible(false)}
        title="Add Franchise to Tournament"
        subtitle={season?.name}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => setAddTeamModalVisible(false)}
              style={styles.halfBtn}
            />
            <AppButton
              title="Add Franchise"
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
          placeholder="e.g. Chennai Super Kings"
          value={newTeamName}
          onChangeText={setNewTeamName}
          required
        />
        <AppInput
          label="Short Code (2-4 chars)"
          placeholder="e.g. CSK"
          value={newShortCode}
          onChangeText={setNewShortCode}
          autoCapitalize="characters"
          required
        />
        <AppInput
          label="Owner / Management Name"
          placeholder="e.g. India Cements"
          value={newOwnerName}
          onChangeText={setNewOwnerName}
        />
        <AppInput
          label="Home City"
          placeholder="e.g. Chennai"
          value={newHomeCity}
          onChangeText={setNewHomeCity}
        />
        <AppInput
          label="Initial Purse Budget (₹)"
          placeholder="100000000"
          value={newInitialPurse}
          onChangeText={setNewInitialPurse}
          leftIcon="dollar-sign"
          keyboardType="numeric"
        />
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

        <AppText variant="caption" color={colors.textMuted} weight="700" style={styles.poolLabel}>
          SELECT PLAYERS ({selectedPlayerIds.length} SELECTED)
        </AppText>

        {talentPool.map((p) => {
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
                {isSelected && <AppIcon name="check" size={14} color={colors.textInverse} />}
              </View>
              <View style={styles.selectInfo}>
                <AppText variant="subtitle2" weight="700" color={colors.textPrimary}>
                  {p.displayName || `${p.firstName} ${p.lastName}`}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {p.country} • {PLAYER_TYPE_CONFIG[p.playerType]?.shortLabel || 'BAT'}
                </AppText>
              </View>
            </TouchableOpacity>
          );
        })}
      </AppModal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  segmentTabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    gap: spacing.xs,
  },
  segmentTabActive: {
    borderBottomColor: colors.accent,
  },
  tabText: {
    marginLeft: 4,
  },
  tabContentContainer: {
    flex: 1,
  },
  tabHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  searchBar: {
    flex: 1,
  },
  listPadding: {
    padding: spacing.lg,
  },
  teamCard: {
    marginBottom: spacing.md,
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
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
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
    paddingTop: spacing.sm,
  },
  playerFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginVertical: spacing.xs,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.accentMuted,
    borderColor: colors.accent,
  },
  playerCard: {
    marginBottom: spacing.xs,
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
    borderBottomColor: colors.borderLight,
  },
  playerSelectionRowActive: {
    backgroundColor: colors.accentMuted,
  },
  selectBox: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  selectBoxActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  selectInfo: {
    flex: 1,
  },
});
