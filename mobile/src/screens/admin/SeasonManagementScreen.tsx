import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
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
import { useDialog } from '../../store/DialogContext';
import { useAuth } from '../../store/AuthContext';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { Season, SeasonStatus, Team, PlayerRegistration, Auction } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatDate } from '../../utils/dateUtils';

interface SeasonExtended extends Season {
  teamsCount?: number;
  pendingTeamsCount?: number;
  playersCount?: number;
  auctionId?: number;
}

export const SeasonManagementScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { confirm, showSuccess, showError } = useDialog();
  const { hasAdminPrivileges } = useAuth();

  const [seasons, setSeasons] = useState<SeasonExtended[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Status Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'UPCOMING' | 'DRAFT' | 'COMPLETED'>('ALL');

  // Season Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSeason, setEditingSeason] = useState<Season | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [regStartDate, setRegStartDate] = useState('');
  const [regEndDate, setRegEndDate] = useState('');
  const [entryFee, setEntryFee] = useState('');
  const [defaultPurse, setDefaultPurse] = useState('100000000');
  const [status, setStatus] = useState<number>(SeasonStatus.Active);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const loadSeasonsData = useCallback(async () => {
    try {
      const [seasonRes, teamsRes, auctionsRes, playersRes] = await Promise.all([
        seasonService.getSeasons(),
        teamService.getTeams({ pageSize: 100 }),
        auctionService.getAuctions(),
        playerService.getRegistrations(undefined, { pageSize: 300 }),
      ]);

      let seasonList: Season[] = [];
      if (seasonRes.success && seasonRes.data) {
        seasonList = Array.isArray(seasonRes.data)
          ? seasonRes.data
          : (seasonRes.data as any)?.items || (seasonRes.data as any)?.data || [];
      }

      const allTeams: Team[] = (teamsRes.success && teamsRes.data)
        ? (Array.isArray(teamsRes.data) ? teamsRes.data : (teamsRes.data as any)?.items || (teamsRes.data as any)?.data || [])
        : [];

      const allAuctions: Auction[] = (auctionsRes.success && auctionsRes.data)
        ? (Array.isArray(auctionsRes.data) ? auctionsRes.data : (auctionsRes.data as any)?.items || (auctionsRes.data as any)?.data || [])
        : [];

      const allRegistrations: PlayerRegistration[] = (playersRes.success && playersRes.data)
        ? (Array.isArray(playersRes.data) ? playersRes.data : (playersRes.data as any)?.items || (playersRes.data as any)?.data || [])
        : [];

      const enriched: SeasonExtended[] = seasonList.map((s) => {
        const seasonTeams = allTeams.filter((t) => t.seasonId === s.id);
        const pendingCount = seasonTeams.filter((t) => !t.status).length;
        const matchedAuction = allAuctions.find((a) => a.seasonId === s.id);

        let playerCount = 0;
        if (matchedAuction && matchedAuction.registeredPlayersCount !== undefined && matchedAuction.registeredPlayersCount !== null) {
          playerCount = matchedAuction.registeredPlayersCount;
        } else if (matchedAuction) {
          playerCount = allRegistrations.filter((r) => r.auctionId === matchedAuction.id).length;
        } else {
          playerCount = (s as any).playersCount || 0;
        }

        return {
          ...s,
          teamsCount: seasonTeams.length > 0 ? seasonTeams.length : (s.teamsCount || 0),
          pendingTeamsCount: pendingCount,
          playersCount: playerCount,
          auctionId: matchedAuction?.id,
        };
      });

      setSeasons(enriched);
    } catch (err) {
      console.warn('Error loading seasons:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSeasonsData();
  }, [loadSeasonsData]);

  useEffect(() => {
    if (route.params?.autoOpenCreate) {
      handleOpenCreateModal();
    }
  }, [route.params?.autoOpenCreate]);

  const handleOpenCreateModal = () => {
    setEditingSeason(null);
    setName('');
    setCode('');
    setDescription('');
    setStartDate(new Date().toISOString().split('T')[0]);
    setEndDate(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
    setRegStartDate(new Date().toISOString().split('T')[0]);
    setRegEndDate(new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]);
    setEntryFee('0');
    setDefaultPurse('1000000000');
    setStatus(SeasonStatus.Active);
    setFormErrors({});
    setModalVisible(true);
  };

  const handleOpenEditModal = (season: Season) => {
    setEditingSeason(season);
    setName(season.name || '');
    setCode(season.code || '');
    setDescription(season.description || '');
    setStartDate(season.startDate ? season.startDate.split('T')[0] : '');
    setEndDate(season.endDate ? season.endDate.split('T')[0] : '');
    setRegStartDate(season.registrationStartDate ? season.registrationStartDate.split('T')[0] : '');
    setRegEndDate(season.registrationEndDate ? season.registrationEndDate.split('T')[0] : '');
    setEntryFee(season.franchiseRegistrationFee !== undefined ? season.franchiseRegistrationFee.toString() : '0');
    setDefaultPurse(season.franchiseDefaultPurse ? season.franchiseDefaultPurse.toString() : '1000000000');
    setStatus(season.status);
    setFormErrors({});
    setModalVisible(true);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = 'Season name is required';
    if (!code.trim()) errors.code = 'Tournament code is required';
    if (!startDate.trim()) errors.startDate = 'Start date is required (YYYY-MM-DD)';
    if (!endDate.trim()) errors.endDate = 'End date is required (YYYY-MM-DD)';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveSeason = async () => {
    if (!validateForm()) return;
    setSubmitting(true);

    try {
      const payload = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim(),
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        registrationStartDate: regStartDate ? new Date(regStartDate).toISOString() : undefined,
        registrationEndDate: regEndDate ? new Date(regEndDate).toISOString() : undefined,
        franchiseRegistrationFee: parseFloat(entryFee) || 0,
        franchiseDefaultPurse: parseFloat(defaultPurse) || 1000000000,
        status,
      };

      if (editingSeason) {
        const res = await seasonService.updateSeason(editingSeason.id, payload);
        if (res.success) {
          Alert.alert('Success', 'Tournament season updated successfully.');
          setModalVisible(false);
          loadSeasonsData();
        } else {
          Alert.alert('Error', res.message || 'Failed to update season.');
        }
      } else {
        const res = await seasonService.createSeason(payload);
        if (res.success) {
          Alert.alert('Success', 'Tournament season created successfully.');
          setModalVisible(false);
          loadSeasonsData();
        } else {
          Alert.alert('Error', res.message || 'Failed to create season.');
        }
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Network error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSeason = (season: Season) => {
    confirm({
      title: 'Delete Tournament',
      message: `Are you sure you want to delete ${season.name}? This will remove all associated teams and registrations.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'destructive',
      icon: 'trash-2',
      onConfirm: async () => {
        try {
          const res = await seasonService.deleteSeason(season.id);
          if (res.success) {
            showSuccess(`Tournament season "${season.name}" deleted.`, 'Deleted');
            loadSeasonsData();
          } else {
            showError(res.message || 'Failed to delete season.');
          }
        } catch {
          showError('Network error deleting season.');
        }
      },
    });
  };

  const getStatusBadge = (st: SeasonStatus) => {
    switch (st) {
      case SeasonStatus.Active:
        return { label: 'ACTIVE', color: '#2563EB', bgColor: '#EFF6FF' };
      case SeasonStatus.Upcoming:
        return { label: 'UPCOMING', color: '#2563EB', bgColor: '#EFF6FF' };
      case SeasonStatus.Completed:
        return { label: 'COMPLETED', color: '#64748B', bgColor: '#F1F5F9' };
      default:
        return { label: 'DRAFT', color: '#D97706', bgColor: '#FFFBEB' };
    }
  };

  const getRegistrationStatus = (regStart?: string, regEnd?: string) => {
    if (!regStart || !regEnd) {
      return {
        label: 'REGISTRATION NOT SET',
        color: '#64748B',
        bgColor: '#F1F5F9',
        isOpen: false,
      };
    }
    const now = new Date();
    const start = new Date(regStart);
    const end = new Date(regEnd);

    if (now < start) {
      return {
        label: '⏳ REGISTRATION UPCOMING',
        color: '#2563EB',
        bgColor: '#EFF6FF',
        isOpen: false,
      };
    } else if (now >= start && now <= end) {
      return {
        label: '🔵 REGISTRATION OPEN',
        color: '#2563EB',
        bgColor: '#EFF6FF',
        isOpen: true,
      };
    } else {
      return {
        label: '🔴 REGISTRATION CLOSED',
        color: '#DC2626',
        bgColor: '#FEF2F2',
        isOpen: false,
      };
    }
  };

  const seasonStatusOptions = [
    { label: 'Active', value: SeasonStatus.Active },
    { label: 'Upcoming', value: SeasonStatus.Upcoming },
    { label: 'Draft', value: SeasonStatus.Draft },
    { label: 'Completed', value: SeasonStatus.Completed },
  ];

  // Filtering
  const filteredSeasons = useMemo(() => {
    return seasons.filter((s) => {
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        const matchName = s.name.toLowerCase().includes(q);
        const matchCode = s.code && s.code.toLowerCase().includes(q);
        const matchDesc = s.description && s.description.toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchDesc) return false;
      }
      if (statusFilter === 'ACTIVE') return s.status === SeasonStatus.Active;
      if (statusFilter === 'UPCOMING') return s.status === SeasonStatus.Upcoming;
      if (statusFilter === 'DRAFT') return s.status === SeasonStatus.Draft;
      if (statusFilter === 'COMPLETED') return s.status === SeasonStatus.Completed;
      return true;
    });
  }, [seasons, searchQuery, statusFilter]);

  const activeCount = useMemo(() => seasons.filter((s) => s.status === SeasonStatus.Active).length, [seasons]);
  const upcomingCount = useMemo(() => seasons.filter((s) => s.status === SeasonStatus.Upcoming).length, [seasons]);
  const draftCount = useMemo(() => seasons.filter((s) => s.status === SeasonStatus.Draft).length, [seasons]);
  const completedCount = useMemo(() => seasons.filter((s) => s.status === SeasonStatus.Completed).length, [seasons]);

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      {/* Operations Header */}
      <AppHeader
        title="Season & Tournament Operations"
        subtitle="Manage tournaments, franchise applications, purse budgets and nominations"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <Badge label="ADMIN" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
        }
      />

      {/* Top Action Bar */}
      <View style={styles.topActionBar}>
        <View style={styles.totalBadge}>
          <AppIcon name="trophy" size={16} color={colors.accent} />
          <AppText variant="caption" weight="800" color={colors.accent} style={styles.totalText}>
            {seasons.length} TOURNAMENTS
          </AppText>
        </View>

        {hasAdminPrivileges && (
          <TouchableOpacity
            style={styles.createSeasonBtn}
            onPress={handleOpenCreateModal}
            activeOpacity={0.8}
          >
            <AppIcon name="plus" size={16} color="#000000" />
            <AppText variant="caption" weight="800" color="#000000">
              Create Season
            </AppText>
          </TouchableOpacity>
        )}
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <AppInput
          placeholder="Search tournaments by name or code..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          leftIcon="search"
          clearable
          containerStyle={styles.searchBar}
        />
      </View>

      {/* Filter Pills */}
      <View style={styles.filterSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterPillsContainer}
        >
          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'ALL' && styles.filterChipActive]}
            onPress={() => setStatusFilter('ALL')}
          >
            <AppText
              variant="caption"
              weight="700"
              color={statusFilter === 'ALL' ? colors.accent : colors.textSecondary}
            >
              ALL ({seasons.length})
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'ACTIVE' && styles.filterChipActive]}
            onPress={() => setStatusFilter('ACTIVE')}
          >
            <AppText
              variant="caption"
              weight="700"
              color={statusFilter === 'ACTIVE' ? '#2563EB' : colors.textSecondary}
            >
              ACTIVE ({activeCount})
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'UPCOMING' && styles.filterChipActive]}
            onPress={() => setStatusFilter('UPCOMING')}
          >
            <AppText
              variant="caption"
              weight="700"
              color={statusFilter === 'UPCOMING' ? '#2563EB' : colors.textSecondary}
            >
              UPCOMING ({upcomingCount})
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'DRAFT' && styles.filterChipActive]}
            onPress={() => setStatusFilter('DRAFT')}
          >
            <AppText
              variant="caption"
              weight="700"
              color={statusFilter === 'DRAFT' ? '#D97706' : colors.textSecondary}
            >
              DRAFT ({draftCount})
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, statusFilter === 'COMPLETED' && styles.filterChipActive]}
            onPress={() => setStatusFilter('COMPLETED')}
          >
            <AppText
              variant="caption"
              weight="700"
              color={statusFilter === 'COMPLETED' ? '#64748B' : colors.textSecondary}
            >
              COMPLETED ({completedCount})
            </AppText>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {loading ? (
        <AppLoader message="Loading tournament operations..." />
      ) : (
        <FlatList
          data={filteredSeasons}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContent, { paddingBottom: 60 }]}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadSeasonsData();
          }}
          renderItem={({ item }) => {
            const statusBadge = getStatusBadge(item.status);
            const regStatus = getRegistrationStatus(item.registrationStartDate, item.registrationEndDate);
            const hasPendingTeams = (item.pendingTeamsCount || 0) > 0;

            return (
              <AppCard variant="elevated" padding={spacing.lg} style={styles.seasonCard}>
                {/* Top Badge Row */}
                <View style={styles.cardHeader}>
                  <View style={styles.codeBadge}>
                    <AppText variant="caption" weight="800" color={colors.goldDark}>
                      {item.code || 'SEASON'}
                    </AppText>
                  </View>

                  <Badge
                    label={statusBadge.label}
                    color={statusBadge.color}
                    bgColor={statusBadge.bgColor}
                    size="sm"
                  />
                </View>

                {/* Season Title & Description */}
                <AppText variant="h2" color={colors.textPrimary} weight="800" style={styles.seasonTitle}>
                  {item.name}
                </AppText>

                {item.description ? (
                  <AppText variant="body2" color={colors.textSecondary} numberOfLines={2} style={styles.descText}>
                    {item.description}
                  </AppText>
                ) : null}

                {/* 2x2 Financials & Capacity Grid */}
                <View style={styles.metricsGrid}>
                  <View style={styles.metricCard}>
                    <AppText variant="caption" color={colors.textMuted} weight="700" style={styles.metricLabel}>
                      FRANCHISE ENTRY FEE
                    </AppText>
                    <AppText variant="subtitle1" weight="800" color={colors.goldDark}>
                      {item.franchiseRegistrationFee !== undefined && Number(item.franchiseRegistrationFee) > 0
                        ? formatCurrency(Number(item.franchiseRegistrationFee))
                        : 'Free Entry (₹0)'}
                    </AppText>
                  </View>

                  <View style={styles.metricCard}>
                    <AppText variant="caption" color={colors.textMuted} weight="700" style={styles.metricLabel}>
                      DEFAULT PURSE
                    </AppText>
                    <AppText variant="subtitle1" weight="800" color="#2563EB">
                      {formatCurrency(item.franchiseDefaultPurse || 1000000000)}
                    </AppText>
                  </View>

                  <TouchableOpacity
                    style={styles.metricCard}
                    activeOpacity={0.7}
                    onPress={() =>
                      navigation.navigate('SeasonHub', {
                        seasonId: item.id,
                        seasonName: item.name,
                        initialTab: 'franchises',
                      })
                    }
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <AppText variant="caption" color={colors.textMuted} weight="700" style={styles.metricLabel}>
                        FRANCHISES
                      </AppText>
                      <AppIcon name="external-link" size={10} color={colors.accent} />
                    </View>
                    <View style={styles.metricValueWithBadge}>
                      <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                        {item.teamsCount || 0} Teams
                      </AppText>
                      {hasPendingTeams && (
                        <View style={styles.pendingMiniBadge}>
                          <AppText variant="caption" weight="800" color="#D97706" style={{ fontSize: 9 }}>
                            {item.pendingTeamsCount} PENDING
                          </AppText>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.metricCard}
                    activeOpacity={0.7}
                    onPress={() =>
                      navigation.navigate('SeasonHub', {
                        seasonId: item.id,
                        seasonName: item.name,
                        initialTab: 'players',
                      })
                    }
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <AppText variant="caption" color={colors.textMuted} weight="700" style={styles.metricLabel}>
                        AUCTION POOL
                      </AppText>
                      <AppIcon name="external-link" size={10} color="#2563EB" />
                    </View>
                    <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                      {item.playersCount || 0} Players
                    </AppText>
                  </TouchableOpacity>
                </View>

                {/* Tournament Dates */}
                <View style={styles.datesRow}>
                  <AppIcon name="calendar" size={14} color={colors.accent} />
                  <AppText variant="caption" color={colors.textSecondary} style={styles.datesLabel}>
                    Tournament Dates:
                  </AppText>
                  <AppText variant="caption" weight="700" color={colors.textPrimary}>
                    {formatDate(item.startDate)} - {formatDate(item.endDate)}
                  </AppText>
                </View>

                {/* Registration Window Box */}
                <View style={styles.regWindowBox}>
                  <View style={styles.regTopRow}>
                    <View style={styles.regTitleGroup}>
                      <AppIcon name="clock" size={13} color={colors.textMuted} />
                      <AppText variant="caption" weight="800" color={colors.textMuted} style={styles.regWindowHeader}>
                        REGISTRATION WINDOW
                      </AppText>
                    </View>
                    <Badge
                      label={regStatus.label}
                      color={regStatus.color}
                      bgColor={regStatus.bgColor}
                      size="sm"
                    />
                  </View>

                  <View style={styles.regDatesRow}>
                    <AppText variant="caption" weight="700" color={colors.textPrimary}>
                      {item.registrationStartDate ? formatDate(item.registrationStartDate) : 'Not Set'}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} style={styles.toText}>
                      to
                    </AppText>
                    <AppText variant="caption" weight="700" color={colors.textPrimary}>
                      {item.registrationEndDate ? formatDate(item.registrationEndDate) : 'Not Set'}
                    </AppText>
                  </View>
                </View>

                {/* In-Place Operations Hub Jump Tiles */}
                <View style={styles.chipsRow}>
                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate('SeasonHub', {
                        seasonId: item.id,
                        seasonName: item.name,
                        initialTab: 'franchises',
                      })
                    }
                    style={[
                      styles.entityChip,
                      hasPendingTeams && styles.entityChipPending,
                    ]}
                    activeOpacity={0.7}
                  >
                    <View style={styles.entityIconBox}>
                      <AppIcon name="shield" size={16} color={hasPendingTeams ? '#D97706' : colors.accent} />
                    </View>
                    <View style={styles.entityInfo}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <AppText variant="caption" color={colors.textMuted} weight="800" style={{ fontSize: 10 }}>
                          FRANCHISES
                        </AppText>
                        {hasPendingTeams && (
                          <View style={styles.pendingBadgePill}>
                            <AppText variant="caption" weight="800" color="#D97706" style={{ fontSize: 9 }}>
                              {item.pendingTeamsCount} NEW
                            </AppText>
                          </View>
                        )}
                      </View>
                      <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                        {item.teamsCount || 0} Teams
                      </AppText>
                    </View>
                    <AppIcon name="arrow-right" size={14} color={colors.accent} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate('SeasonHub', {
                        seasonId: item.id,
                        seasonName: item.name,
                        initialTab: 'players',
                      })
                    }
                    style={styles.entityChip}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.entityIconBox, { backgroundColor: '#EFF6FF' }]}>
                      <AppIcon name="users" size={16} color="#2563EB" />
                    </View>
                    <View style={styles.entityInfo}>
                      <AppText variant="caption" color={colors.textMuted} weight="800" style={{ fontSize: 10 }}>
                        PLAYERS POOL
                      </AppText>
                      <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                        {item.playersCount || 0} Players
                      </AppText>
                    </View>
                    <AppIcon name="arrow-right" size={14} color="#2563EB" />
                  </TouchableOpacity>
                </View>

                {/* Bottom Card Actions Row */}
                <View style={styles.cardActionsRow}>
                  <TouchableOpacity
                    style={styles.hubActionBtn}
                    onPress={() =>
                      navigation.navigate('SeasonHub', {
                        seasonId: item.id,
                        seasonName: item.name,
                      })
                    }
                    activeOpacity={0.8}
                  >
                    <AppIcon name="eye" size={16} color="#FFFFFF" />
                    <AppText variant="subtitle2" weight="800" color="#FFFFFF">
                      Manage Season Hub
                    </AppText>
                  </TouchableOpacity>

                  {hasAdminPrivileges && (
                    <>
                      <TouchableOpacity
                        onPress={() => handleOpenEditModal(item)}
                        style={styles.iconActionBtn}
                        accessibilityLabel="Edit Season"
                      >
                        <AppIcon name="edit" size={18} color={colors.textSecondary} />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => handleDeleteSeason(item)}
                        style={[styles.iconActionBtn, styles.deleteActionBtn]}
                        accessibilityLabel="Delete Season"
                      >
                        <AppIcon name="trash-2" size={18} color="#DC2626" />
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="trophy"
              title="No Seasons Found"
              description="Create your first tournament season to configure purse budgets, teams and auctions."
              actionTitle="Create Season"
              onActionPress={handleOpenCreateModal}
            />
          }
        />
      )}

      {/* Create / Edit Season Modal */}
      <AppModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingSeason ? 'Edit Tournament Season' : 'Create New Tournament Season'}
        subtitle="Configure season dates, registration window & franchise purses"
        scrollable
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => setModalVisible(false)}
              style={styles.halfBtn}
            />
            <AppButton
              title={editingSeason ? 'Update Season' : 'Create Season'}
              variant="primary"
              size="md"
              onPress={handleSaveSeason}
              loading={submitting}
              style={styles.halfBtn}
            />
          </View>
        }
      >
        <AppInput
          label="Season / Tournament Name"
          placeholder="e.g. Premier Cricket League 2027"
          value={name}
          onChangeText={setName}
          error={formErrors.name}
          required
        />

        <AppInput
          label="Season Code"
          placeholder="e.g. PCL-2027"
          value={code}
          onChangeText={setCode}
          error={formErrors.code}
          autoCapitalize="characters"
          required
        />

        <AppInput
          label="Description"
          placeholder="Optional tournament notes and format details..."
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <View style={styles.row}>
          <View style={styles.flexHalf}>
            <AppInput
              label="Start Date (YYYY-MM-DD)"
              placeholder="2027-03-15"
              value={startDate}
              onChangeText={setStartDate}
              error={formErrors.startDate}
              leftIcon="calendar"
              required
            />
          </View>
          <View style={styles.flexHalf}>
            <AppInput
              label="End Date (YYYY-MM-DD)"
              placeholder="2027-05-30"
              value={endDate}
              onChangeText={setEndDate}
              error={formErrors.endDate}
              leftIcon="calendar"
              required
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.flexHalf}>
            <AppInput
              label="Reg. Open Date"
              placeholder="2027-02-13"
              value={regStartDate}
              onChangeText={setRegStartDate}
              leftIcon="clock"
            />
          </View>
          <View style={styles.flexHalf}>
            <AppInput
              label="Reg. Close Date"
              placeholder="2027-03-13"
              value={regEndDate}
              onChangeText={setRegEndDate}
              leftIcon="clock"
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.flexHalf}>
            <AppInput
              label="Franchise Entry Fee (₹)"
              placeholder="0 for Free"
              value={entryFee}
              onChangeText={setEntryFee}
              leftIcon="dollar-sign"
              keyboardType="numeric"
            />
          </View>
          <View style={styles.flexHalf}>
            <AppInput
              label="Default Purse (₹)"
              placeholder="1000000000"
              value={defaultPurse}
              onChangeText={setDefaultPurse}
              leftIcon="dollar-sign"
              keyboardType="numeric"
            />
          </View>
        </View>

        <AppDropdown
          label="Season Status"
          options={seasonStatusOptions}
          selectedValue={status}
          onSelect={(val) => setStatus(val as number)}
          required
        />
      </AppModal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  topActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    backgroundColor: '#FFFFFF',
  },
  totalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
  },
  totalText: {
    letterSpacing: 0.5,
  },
  createSeasonBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F59E0B',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    gap: 6,
    ...shadows.sm,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    backgroundColor: '#FFFFFF',
  },
  searchBar: {
    marginBottom: 0,
  },
  filterSection: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: spacing.xs,
  },
  filterPillsContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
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
  listContent: {
    padding: spacing.lg,
  },
  seasonCard: {
    marginBottom: spacing.lg,
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  codeBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  seasonTitle: {
    marginTop: spacing.xs,
    marginBottom: 2,
    letterSpacing: -0.3,
  },
  descText: {
    marginBottom: spacing.sm,
    lineHeight: 19,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginVertical: spacing.sm,
  },
  metricCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: '#F8FAFC',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metricLabel: {
    fontSize: 10,
    letterSpacing: 0.4,
    marginBottom: 3,
  },
  metricValueWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pendingMiniBadge: {
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  datesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xs,
    gap: 6,
  },
  datesLabel: {
    marginRight: 2,
  },
  regWindowBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginVertical: spacing.xs,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  regTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  regTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  regWindowHeader: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  regDatesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  toText: {
    marginHorizontal: 2,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  entityChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  entityChipPending: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  entityIconBox: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.round,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  entityInfo: {
    flex: 1,
  },
  pendingBadgePill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: spacing.md,
  },
  hubActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 11,
    borderRadius: borderRadius.md,
    gap: 8,
    ...shadows.sm,
  },
  iconActionBtn: {
    width: 42,
    height: 42,
    borderRadius: borderRadius.md,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  deleteActionBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfBtn: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexHalf: {
    flex: 1,
  },
});
