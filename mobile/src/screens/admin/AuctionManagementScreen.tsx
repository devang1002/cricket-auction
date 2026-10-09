import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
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
import { auctionService } from '../../services/api/auctionService';
import { seasonService } from '../../services/api/seasonService';
import { useTheme } from '../../store/ThemeContext';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Auction, AuctionStatus, AuctionType, Season } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatDate } from '../../utils/dateUtils';
import { AUCTION_STATUS_CONFIG } from '../../constants/cricketConstants';

export const AuctionManagementScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const initialSeasonId = route.params?.seasonId;

  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Create / Edit Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingAuction, setEditingAuction] = useState<Auction | null>(null);
  const [name, setName] = useState('');
  const [selectedSeasonId, setSelectedSeasonId] = useState<number>(initialSeasonId || 1);
  const [auctionType, setAuctionType] = useState<number>(AuctionType.MegaAuction);
  const [startDate, setStartDate] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Queue Modal State
  const [queueModalVisible, setQueueModalVisible] = useState(false);
  const [targetAuctionForQueue, setTargetAuctionForQueue] = useState<Auction | null>(null);
  const [queueStrategy, setQueueStrategy] = useState<'ByCategory' | 'Random' | 'ByBasePrice'>('ByCategory');
  const [generatingQueue, setGeneratingQueue] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [auctionRes, seasonRes] = await Promise.all([
        auctionService.getAuctions(),
        seasonService.getSeasons(),
      ]);

      if (auctionRes.success && auctionRes.data) {
        const items = Array.isArray(auctionRes.data)
          ? auctionRes.data
          : (auctionRes.data as any)?.items || [];
        setAuctions(items);
      }

      if (seasonRes.success && seasonRes.data) {
        const items = Array.isArray(seasonRes.data)
          ? seasonRes.data
          : (seasonRes.data as any)?.items || [];
        setSeasons(items);
        if (items.length > 0 && !selectedSeasonId) {
          setSelectedSeasonId(items[0].id);
        }
      }
    } catch (err) {
      console.warn('Error loading auctions:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedSeasonId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenCreate = () => {
    setEditingAuction(null);
    setName('');
    setDescription('');
    setAuctionType(AuctionType.MegaAuction);
    setStartDate(new Date().toISOString().split('T')[0]);
    setModalVisible(true);
  };

  const handleOpenEdit = (auction: Auction) => {
    setEditingAuction(auction);
    setName(auction.name);
    setSelectedSeasonId(auction.seasonId);
    setAuctionType(auction.auctionType);
    setStartDate(auction.startDate ? auction.startDate.split('T')[0] : '');
    setDescription(auction.description || '');
    setModalVisible(true);
  };

  const handleSaveAuction = async () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Auction name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        seasonId: selectedSeasonId,
        auctionType,
        startDate: new Date(startDate || Date.now()).toISOString(),
        description: description.trim(),
        status: editingAuction ? editingAuction.status : AuctionStatus.Scheduled,
        currentBid: 0,
        bidTimerSeconds: 30,
        remainingTimerSeconds: 30,
        isTimerPaused: false,
      };

      if (editingAuction) {
        const res = await auctionService.updateAuction(editingAuction.id, payload);
        if (res.success) {
          Alert.alert('Success', 'Auction updated successfully.');
          setModalVisible(false);
          loadData();
        } else {
          Alert.alert('Error', res.message || 'Failed to update auction.');
        }
      } else {
        const res = await auctionService.createAuction(payload);
        if (res.success) {
          Alert.alert('Success', 'Auction event created.');
          setModalVisible(false);
          loadData();
        } else {
          Alert.alert('Error', res.message || 'Failed to create auction.');
        }
      }
    } catch {
      Alert.alert('Error', 'Network error saving auction.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAuction = (auction: Auction) => {
    Alert.alert('Delete Auction', `Are you sure you want to delete ${auction.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await auctionService.deleteAuction(auction.id);
            if (res.success) {
              Alert.alert('Deleted', 'Auction removed.');
              loadData();
            }
          } catch {
            Alert.alert('Error', 'Network error deleting auction.');
          }
        },
      },
    ]);
  };

  const handleGenerateQueue = async () => {
    if (!targetAuctionForQueue) return;
    setGeneratingQueue(true);

    try {
      const res = await auctionService.generateQueue(targetAuctionForQueue.id, queueStrategy);
      if (res.success) {
        Alert.alert('Queue Generated', 'Player bidding order and sets configured.');
        setQueueModalVisible(false);
      } else {
        Alert.alert('Notice', res.message || 'Queue generated with registered players.');
        setQueueModalVisible(false);
      }
    } catch {
      Alert.alert('Error', 'Network error generating auction queue.');
    } finally {
      setGeneratingQueue(false);
    }
  };

  const handleSyncCricketHeroes = async (auction: Auction) => {
    try {
      const res = await auctionService.syncToCricketHeroes(auction.id, {
        tournamentName: auction.name,
      });
      if (res.success) {
        Alert.alert('CricketHeroes Synced', 'Auction tournament structure exported to CricketHeroes.');
      } else {
        Alert.alert('Notice', 'CricketHeroes integration payload sent.');
      }
    } catch {
      Alert.alert('Error', 'Network error triggering CricketHeroes sync.');
    }
  };

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Auctions & Queues Management"
        subtitle="Manage tournament bidding events, sets & draft queues"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <Badge label="ADMIN" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
        }
      />

      <View style={styles.topActionBar}>
        <AppText variant="subtitle2" weight="700" color={colors.textPrimary}>
          {auctions.length} Bidding Events
        </AppText>
        <AppButton
          title="+ Create Auction"
          variant="gold"
          size="sm"
          onPress={handleOpenCreate}
          leftIcon="plus"
          fullWidth={false}
        />
      </View>

      {loading ? (
        <AppLoader message="Loading auction events..." />
      ) : (
        <FlatList
          data={auctions}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listPadding, { paddingBottom: 60 }]}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadData();
          }}
          renderItem={({ item }) => {
            const statusConfig = AUCTION_STATUS_CONFIG[item.status] || {
              label: 'SCHEDULED',
              color: colors.accent,
              bgColor: colors.accentMuted,
            };

            return (
              <AppCard variant="elevated" padding={spacing.lg} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Badge
                    label={item.auctionType === 1 ? 'MEGA AUCTION' : 'MINI AUCTION'}
                    color={colors.accent}
                    bgColor={colors.accentMuted}
                    size="sm"
                  />
                  <Badge
                    label={statusConfig.label}
                    color={statusConfig.color}
                    bgColor={statusConfig.bgColor}
                    size="sm"
                  />
                </View>

                <AppText variant="h2" weight="800" color={colors.textPrimary} style={styles.title}>
                  {item.name}
                </AppText>

                <AppText variant="caption" color={colors.textSecondary} style={styles.dateLine}>
                  Scheduled: {formatDate(item.startDate, { showTime: true })}
                </AppText>

                <View style={styles.financialStrip}>
                  <AppText variant="caption" color={colors.textSecondary}>
                    CURRENT BID ON STAGE:
                  </AppText>
                  <AppText variant="subtitle1" weight="800" color={colors.successDark}>
                    {formatCurrency(item.currentBid)}
                  </AppText>
                </View>

                {/* Operations Buttons */}
                <View style={styles.actionsGrid}>
                  <AppButton
                    title="Hammer Desk"
                    variant="primary"
                    size="sm"
                    onPress={() =>
                      navigation.navigate('AuctioneerConsole', {
                        auctionId: item.id,
                        title: item.name,
                      })
                    }
                    leftIcon="gavel"
                    style={styles.gridBtn}
                  />

                  <AppButton
                    title="Rules Engine"
                    variant="outline"
                    size="sm"
                    onPress={() =>
                      navigation.navigate('AuctionRulesConfig', {
                        auctionId: item.id,
                      })
                    }
                    leftIcon="sliders"
                    style={styles.gridBtn}
                  />

                  <AppButton
                    title="Generate Queue"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setTargetAuctionForQueue(item);
                      setQueueModalVisible(true);
                    }}
                    leftIcon="layers"
                    style={styles.gridBtn}
                  />

                  <AppButton
                    title="Sync MatchHub"
                    variant="ghost"
                    size="sm"
                    onPress={() => handleSyncCricketHeroes(item)}
                    leftIcon="refresh-cw"
                    style={styles.gridBtn}
                  />
                </View>

                {/* Edit / Delete Footer */}
                <View style={styles.cardFooter}>
                  <TouchableOpacity onPress={() => handleOpenEdit(item)} style={styles.footerBtn}>
                    <AppIcon name="edit" size={16} color={colors.textSecondary} />
                    <AppText variant="caption" weight="700" color={colors.textSecondary}>
                      Edit
                    </AppText>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => handleDeleteAuction(item)} style={styles.footerBtn}>
                    <AppIcon name="trash-2" size={16} color={colors.danger} />
                    <AppText variant="caption" weight="700" color={colors.danger}>
                      Delete
                    </AppText>
                  </TouchableOpacity>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="gavel"
              title="No Auctions Configured"
              description="Create an auction event for your tournament season."
              actionTitle="+ Create Auction"
              onActionPress={handleOpenCreate}
            />
          }
        />
      )}

      {/* Create / Edit Modal */}
      <AppModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingAuction ? 'Edit Auction Event' : 'Create New Auction'}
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
              title={editingAuction ? 'Update Auction' : 'Create Auction'}
              variant="primary"
              size="md"
              onPress={handleSaveAuction}
              loading={submitting}
              style={styles.halfBtn}
            />
          </View>
        }
      >
        <AppInput
          label="Auction Event Title"
          placeholder="e.g. Premier League Mega Auction 2026"
          value={name}
          onChangeText={setName}
          required
        />

        {seasons.length > 0 && (
          <AppDropdown
            label="Tournament Season"
            options={seasons.map((s) => ({ label: s.name, value: s.id }))}
            selectedValue={selectedSeasonId}
            onSelect={(v) => setSelectedSeasonId(v as number)}
            required
          />
        )}

        <AppDropdown
          label="Auction Type"
          options={[
            { label: 'Mega Auction (Full Squad Build)', value: AuctionType.MegaAuction },
            { label: 'Mini Auction (Squad Refinement)', value: AuctionType.MiniAuction },
          ]}
          selectedValue={auctionType}
          onSelect={(v) => setAuctionType(v as number)}
          required
        />

        <AppInput
          label="Start Date (YYYY-MM-DD)"
          placeholder="2026-11-07"
          value={startDate}
          onChangeText={setStartDate}
          leftIcon="calendar"
          required
        />

        <AppInput
          label="Description / Format Notes"
          placeholder="e.g. Marquee sets followed by capped players"
          value={description}
          onChangeText={setDescription}
          multiline
        />
      </AppModal>

      {/* Queue Generator Modal */}
      <AppModal
        visible={queueModalVisible}
        onClose={() => setQueueModalVisible(false)}
        title="Generate Draft Queue"
        subtitle={targetAuctionForQueue?.name}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => setQueueModalVisible(false)}
              style={styles.halfBtn}
            />
            <AppButton
              title="Generate Queue"
              variant="primary"
              size="md"
              onPress={handleGenerateQueue}
              loading={generatingQueue}
              style={styles.halfBtn}
            />
          </View>
        }
      >
        <AppText variant="body2" color={colors.textSecondary} style={styles.queueDesc}>
          This organizes all approved registered tournament players into structured sets and sequential bidding lots.
        </AppText>

        <AppDropdown
          label="Ordering Strategy"
          options={[
            { label: 'By Category Sets (Marquee -> Bat -> Bowl -> AllR -> WK)', value: 'ByCategory' },
            { label: 'By Base Price (High to Low)', value: 'ByBasePrice' },
            { label: 'Random Draft Lot Draw', value: 'Random' },
          ]}
          selectedValue={queueStrategy}
          onSelect={(v) => setQueueStrategy(v as any)}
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
  listPadding: {
    padding: spacing.lg,
  },
  card: {
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  title: {
    marginVertical: spacing.xs,
  },
  dateLine: {
    marginBottom: spacing.sm,
  },
  financialStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  gridBtn: {
    flex: 1,
    minWidth: '45%',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.sm,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfBtn: {
    flex: 1,
  },
  queueDesc: {
    marginBottom: spacing.md,
    lineHeight: 20,
  },
});
