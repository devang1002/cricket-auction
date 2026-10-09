import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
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
import { Season, SeasonStatus, Team, PlayerRegistration } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatDate } from '../../utils/dateUtils';

interface SeasonExtended extends Season {
  teamsCount?: number;
  playersCount?: number;
}

export const SeasonManagementScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();

  const [seasons, setSeasons] = useState<SeasonExtended[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
      const [seasonRes, teamsRes, playersRes] = await Promise.all([
        seasonService.getSeasons(),
        teamService.getTeams(),
        playerService.getRegistrations(),
      ]);

      let seasonList: Season[] = [];
      if (seasonRes.success && seasonRes.data) {
        seasonList = Array.isArray(seasonRes.data)
          ? seasonRes.data
          : (seasonRes.data as any)?.items || [];
      }

      const allTeams: Team[] = (teamsRes.success && teamsRes.data)
        ? (Array.isArray(teamsRes.data) ? teamsRes.data : (teamsRes.data as any)?.items || [])
        : [];

      const allRegistrations: PlayerRegistration[] = (playersRes.success && playersRes.data)
        ? (Array.isArray(playersRes.data) ? playersRes.data : (playersRes.data as any)?.items || [])
        : [];

      const enriched: SeasonExtended[] = seasonList.map((s) => ({
        ...s,
        teamsCount: allTeams.filter((t) => t.seasonId === s.id).length,
        playersCount: allRegistrations.length, // or season-filtered registrations
      }));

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

  const handleOpenCreateModal = () => {
    setEditingSeason(null);
    setName('');
    setCode('');
    setDescription('');
    setStartDate(new Date().toISOString().split('T')[0]);
    setEndDate(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
    setRegStartDate(new Date().toISOString().split('T')[0]);
    setRegEndDate(new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]);
    setEntryFee('2000');
    setDefaultPurse('100000000');
    setStatus(SeasonStatus.Active);
    setFormErrors({});
    setModalVisible(true);
  };

  const handleOpenEditModal = (season: Season) => {
    setEditingSeason(season);
    setName(season.name);
    setCode(season.code);
    setDescription(season.description || '');
    setStartDate(season.startDate ? season.startDate.split('T')[0] : '');
    setEndDate(season.endDate ? season.endDate.split('T')[0] : '');
    setRegStartDate(season.registrationStartDate ? season.registrationStartDate.split('T')[0] : '');
    setRegEndDate(season.registrationEndDate ? season.registrationEndDate.split('T')[0] : '');
    setEntryFee(season.franchiseRegistrationFee ? season.franchiseRegistrationFee.toString() : '0');
    setDefaultPurse(season.franchiseDefaultPurse ? season.franchiseDefaultPurse.toString() : '100000000');
    setStatus(season.status);
    setFormErrors({});
    setModalVisible(true);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = 'Season name is required';
    if (!code.trim()) errors.code = 'Tournament code is required';
    if (!startDate.trim()) errors.startDate = 'Start date is required';
    if (!endDate.trim()) errors.endDate = 'End date is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveSeason = async () => {
    if (!validateForm()) return;
    setSubmitting(true);

    try {
      const payload = {
        name: name.trim(),
        code: code.trim(),
        description: description.trim(),
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        registrationStartDate: regStartDate ? new Date(regStartDate).toISOString() : undefined,
        registrationEndDate: regEndDate ? new Date(regEndDate).toISOString() : undefined,
        franchiseRegistrationFee: parseFloat(entryFee) || 0,
        franchiseDefaultPurse: parseFloat(defaultPurse) || 100000000,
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
    Alert.alert(
      'Delete Tournament',
      `Are you sure you want to delete ${season.name}? This will remove all associated teams and registrations.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await seasonService.deleteSeason(season.id);
              if (res.success) {
                Alert.alert('Deleted', 'Tournament season deleted.');
                loadSeasonsData();
              } else {
                Alert.alert('Error', res.message || 'Failed to delete season.');
              }
            } catch {
              Alert.alert('Error', 'Network error deleting season.');
            }
          },
        },
      ]
    );
  };

  const getStatusBadge = (st: SeasonStatus) => {
    switch (st) {
      case SeasonStatus.Active:
        return { label: 'ACTIVE', color: colors.success, bgColor: colors.successLight };
      case SeasonStatus.Upcoming:
        return { label: 'UPCOMING', color: colors.info, bgColor: colors.infoLight };
      case SeasonStatus.Completed:
        return { label: 'COMPLETED', color: colors.textSecondary, bgColor: colors.backgroundSecondary };
      default:
        return { label: 'DRAFT', color: colors.warning, bgColor: colors.warningLight };
    }
  };

  const isRegOpen = (season: Season) => {
    if (!season.registrationStartDate || !season.registrationEndDate) return false;
    const now = new Date();
    return now >= new Date(season.registrationStartDate) && now <= new Date(season.registrationEndDate);
  };

  const seasonStatusOptions = [
    { label: 'Active', value: SeasonStatus.Active },
    { label: 'Upcoming', value: SeasonStatus.Upcoming },
    { label: 'Draft', value: SeasonStatus.Draft },
    { label: 'Completed', value: SeasonStatus.Completed },
  ];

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
          <AppText variant="caption" weight="700" color={colors.accent} style={styles.totalText}>
            {seasons.length} TOURNAMENTS
          </AppText>
        </View>

        <AppButton
          title="+ Create New Season"
          variant="gold"
          size="sm"
          onPress={handleOpenCreateModal}
          leftIcon="plus"
          fullWidth={false}
          style={styles.createBtn}
        />
      </View>

      {loading ? (
        <AppLoader message="Loading tournament operations..." />
      ) : (
        <FlatList
          data={seasons}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContent, { paddingBottom: 60 }]}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadSeasonsData();
          }}
          renderItem={({ item }) => {
            const statusBadge = getStatusBadge(item.status);
            const regActive = isRegOpen(item);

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

                {/* Season Title */}
                <AppText variant="h2" color={colors.textPrimary} weight="800" style={styles.seasonTitle}>
                  {item.name}
                </AppText>

                {item.description ? (
                  <AppText variant="body2" color={colors.textSecondary} numberOfLines={2} style={styles.descText}>
                    {item.description}
                  </AppText>
                ) : null}

                {/* Tournament Financials Box */}
                <View style={styles.metricsBox}>
                  <View style={styles.metricItem}>
                    <AppText variant="caption" color={colors.textSecondary}>
                      Franchise Entry Fee:
                    </AppText>
                    <AppText variant="subtitle2" weight="800" color={colors.goldDark}>
                      {formatCurrency(item.franchiseRegistrationFee || 0)}
                    </AppText>
                  </View>

                  <View style={styles.metricItem}>
                    <AppText variant="caption" color={colors.textSecondary}>
                      Default Franchise Purse:
                    </AppText>
                    <AppText variant="subtitle2" weight="800" color={colors.successDark}>
                      {formatCurrency(item.franchiseDefaultPurse || 100000000)}
                    </AppText>
                  </View>
                </View>

                {/* Tournament Dates */}
                <View style={styles.datesRow}>
                  <AppIcon name="calendar" size={14} color={colors.textSecondary} />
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
                    <AppText variant="caption" weight="700" color={colors.textMuted}>
                      REGISTRATION WINDOW
                    </AppText>
                    <Badge
                      label={regActive ? 'REGISTRATION OPEN' : 'REGISTRATION CLOSED'}
                      color={regActive ? colors.success : colors.danger}
                      bgColor={regActive ? colors.successLight : colors.dangerLight}
                      size="sm"
                    />
                  </View>

                  <View style={styles.regDatesRow}>
                    <AppText variant="caption" weight="600" color={colors.textPrimary}>
                      {item.registrationStartDate ? formatDate(item.registrationStartDate) : 'Not set'}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} style={styles.toText}>
                      to
                    </AppText>
                    <AppText variant="caption" weight="600" color={colors.textPrimary}>
                      {item.registrationEndDate ? formatDate(item.registrationEndDate) : 'Not set'}
                    </AppText>
                  </View>
                </View>

                {/* Franchises & Players Quick Jump Chips */}
                <View style={styles.chipsRow}>
                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate('SeasonHub', {
                        seasonId: item.id,
                        seasonName: item.name,
                        initialTab: 'franchises',
                      })
                    }
                    style={styles.entityChip}
                  >
                    <View style={styles.entityIconBox}>
                      <AppIcon name="shield" size={14} color={colors.accent} />
                    </View>
                    <View style={styles.entityInfo}>
                      <AppText variant="caption" color={colors.textMuted} weight="700">
                        FRANCHISES
                      </AppText>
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
                  >
                    <View style={[styles.entityIconBox, { backgroundColor: colors.successLight }]}>
                      <AppIcon name="users" size={14} color={colors.success} />
                    </View>
                    <View style={styles.entityInfo}>
                      <AppText variant="caption" color={colors.textMuted} weight="700">
                        PLAYERS POOL
                      </AppText>
                      <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                        {item.playersCount || 0} Players
                      </AppText>
                    </View>
                    <AppIcon name="arrow-right" size={14} color={colors.success} />
                  </TouchableOpacity>
                </View>

                {/* Bottom Card Actions */}
                <View style={styles.cardActionsRow}>
                  <AppButton
                    title="Manage Season Hub"
                    variant="primary"
                    size="sm"
                    onPress={() =>
                      navigation.navigate('SeasonHub', {
                        seasonId: item.id,
                        seasonName: item.name,
                      })
                    }
                    leftIcon="eye"
                    style={styles.hubBtn}
                  />

                  <TouchableOpacity
                    onPress={() => handleOpenEditModal(item)}
                    style={styles.iconActionBtn}
                  >
                    <AppIcon name="edit" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleDeleteSeason(item)}
                    style={[styles.iconActionBtn, styles.deleteActionBtn]}
                  >
                    <AppIcon name="trash-2" size={18} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="trophy"
              title="No Seasons Found"
              description="Create your first tournament season to configure purse budgets, teams and auctions."
              actionTitle="+ Create Season"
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
          placeholder="e.g. KPL_DIWALI_2026"
          value={name}
          onChangeText={setName}
          error={formErrors.name}
          required
        />

        <AppInput
          label="Season Code"
          placeholder="e.g. D_2026"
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
              placeholder="2026-11-07"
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
              placeholder="2027-11-14"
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
              placeholder="2026-10-05"
              value={regStartDate}
              onChangeText={setRegStartDate}
              leftIcon="clock"
            />
          </View>
          <View style={styles.flexHalf}>
            <AppInput
              label="Reg. Close Date"
              placeholder="2026-10-07"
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
              placeholder="2000"
              value={entryFee}
              onChangeText={setEntryFee}
              leftIcon="dollar-sign"
              keyboardType="numeric"
            />
          </View>
          <View style={styles.flexHalf}>
            <AppInput
              label="Default Purse (₹)"
              placeholder="1000000"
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
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  totalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  totalText: {
    letterSpacing: 0.5,
  },
  createBtn: {
    paddingHorizontal: spacing.md,
  },
  listContent: {
    padding: spacing.lg,
  },
  seasonCard: {
    marginBottom: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  codeBadge: {
    backgroundColor: colors.goldLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  seasonTitle: {
    marginVertical: spacing.xs,
  },
  descText: {
    marginBottom: spacing.sm,
    lineHeight: 20,
  },
  metricsBox: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginVertical: spacing.sm,
    gap: spacing.xs,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  datesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xs,
    gap: 4,
  },
  datesLabel: {
    marginRight: 4,
  },
  regWindowBox: {
    backgroundColor: '#0F172A',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  regTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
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
    marginVertical: spacing.sm,
  },
  entityChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  entityIconBox: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.round,
    backgroundColor: colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  entityInfo: {
    flex: 1,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.md,
  },
  hubBtn: {
    flex: 1,
  },
  iconActionBtn: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  deleteActionBtn: {
    backgroundColor: colors.dangerLight,
    borderColor: '#FCA5A5',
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
