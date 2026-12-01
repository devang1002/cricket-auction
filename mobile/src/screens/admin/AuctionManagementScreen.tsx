import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Image,
  RefreshControl,
  StatusBar,
  TextInput,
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
import { playerService } from '../../services/api/playerService';
import { useTheme } from '../../store/ThemeContext';
import { useDialog } from '../../store/DialogContext';
import { useAuth } from '../../store/AuthContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Auction, AuctionQueueItem, AuctionStatus, AuctionType, Season, PlayerType, PlayerAuctionStatus } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatDate } from '../../utils/dateUtils';
import { AUCTION_STATUS_CONFIG, PLAYER_TYPE_CONFIG, PLAYER_AUCTION_STATUS_CONFIG } from '../../constants/cricketConstants';

type TabMode = 'auctions' | 'queues';

export const AuctionManagementScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { confirm, showSuccess, showError, showInfo, showWarning } = useDialog();
  const { hasAdminPrivileges, isAuctioneer } = useAuth();
  const initialSeasonId = route.params?.seasonId;

  // Active view tab
  const [activeTab, setActiveTab] = useState<TabMode>('auctions');

  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Selected Auction for Queue Inspection
  const [selectedAuctionId, setSelectedAuctionId] = useState<number | null>(null);
  const [queueItems, setQueueItems] = useState<AuctionQueueItem[]>([]);
  const [playerMap, setPlayerMap] = useState<Record<number, { name: string; image?: string; country?: string; role?: PlayerType }>>({});
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [queueFilterCategory, setQueueFilterCategory] = useState<string>('ALL');
  const [queueSearch, setQueueSearch] = useState<string>('');

  // Create / Edit Auction Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingAuction, setEditingAuction] = useState<Auction | null>(null);
  const [name, setName] = useState('');
  const [selectedSeasonId, setSelectedSeasonId] = useState<number>(initialSeasonId || 1);
  const [auctionType, setAuctionType] = useState<number>(AuctionType.MegaAuction);
  const [startDate, setStartDate] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Queue Generator Modal State
  const [queueModalVisible, setQueueModalVisible] = useState(false);
  const [targetAuctionForQueue, setTargetAuctionForQueue] = useState<Auction | null>(null);
  const [queueStrategy, setQueueStrategy] = useState<'ByCategory' | 'Random' | 'ByBasePrice'>('ByCategory');
  const [generatingQueue, setGeneratingQueue] = useState(false);

  // Load Auctions and Seasons
  const loadData = useCallback(async () => {
    try {
      const [auctionRes, seasonRes] = await Promise.all([
        auctionService.getAuctions(),
        seasonService.getSeasons(),
      ]);

      let loadedAuctions: Auction[] = [];
      if (auctionRes.success && auctionRes.data) {
        loadedAuctions = Array.isArray(auctionRes.data)
          ? auctionRes.data
          : (auctionRes.data as any)?.items || [];
        setAuctions(loadedAuctions);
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

      if (loadedAuctions.length > 0 && !selectedAuctionId) {
        setSelectedAuctionId(loadedAuctions[0].id);
      }
    } catch (err) {
      console.warn('Error loading auctions:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedSeasonId, selectedAuctionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load Player Directory Map for Fallback / Enrichment
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const pRes = await playerService.getPlayers({ pageSize: 300 });
        if (pRes.success && pRes.data) {
          const list: any[] = Array.isArray(pRes.data) ? pRes.data : (pRes.data as any)?.items || [];
          const map: Record<number, { name: string; image?: string; country?: string; role?: PlayerType }> = {};
          list.forEach((p) => {
            const fullName = p.displayName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || `Player #${p.id}`;
            map[p.id] = {
              name: fullName,
              image: p.profileImage || undefined,
              country: p.country || p.nationality || 'India',
              role: p.playerType,
            };
          });
          if (isMounted) {
            setPlayerMap(map);
          }
        }
      } catch {
        // Soft fail
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  // Load Queue for selected auction
  const loadQueue = useCallback(async (auctionId: number) => {
    setLoadingQueue(true);
    try {
      const res = await auctionService.getUpcomingQueue(auctionId);
      if (res.success && res.data) {
        const items = Array.isArray(res.data) ? res.data : (res.data as any)?.items || [];
        setQueueItems(items);
      } else {
        setQueueItems([]);
      }
    } catch {
      setQueueItems([]);
    } finally {
      setLoadingQueue(false);
    }
  }, []);

  useEffect(() => {
    if (selectedAuctionId) {
      loadQueue(selectedAuctionId);
    }
  }, [selectedAuctionId, loadQueue]);

  const activeAuction = useMemo(
    () => auctions.find((a) => a.id === selectedAuctionId) || auctions[0] || null,
    [auctions, selectedAuctionId]
  );

  // Filtered Queue Items (with PlayerMap enrichment fallback)
  const filteredQueue = useMemo(() => {
    return queueItems
      .map((q) => {
        const pInfo = playerMap[q.playerId];
        const resolvedName = (q.playerName && q.playerName.trim().length > 0)
          ? q.playerName
          : pInfo?.name || `Player #${q.playerId}`;
        const resolvedImage = q.profileImage || q.playerImage || pInfo?.image;
        const resolvedCountry = (q.country && q.country.trim().length > 0)
          ? q.country
          : pInfo?.country || 'India';
        const resolvedRole = q.playerType || pInfo?.role || PlayerType.Batsman;
        return {
          ...q,
          playerName: resolvedName,
          profileImage: resolvedImage,
          playerImage: resolvedImage,
          country: resolvedCountry,
          playerType: resolvedRole,
        };
      })
      .filter((q) => {
        const matchCat =
          queueFilterCategory === 'ALL' ||
          q.categoryName?.toUpperCase() === queueFilterCategory.toUpperCase();
        const matchSearch =
          !queueSearch ||
          q.playerName?.toLowerCase().includes(queueSearch.toLowerCase()) ||
          q.country?.toLowerCase().includes(queueSearch.toLowerCase());
        return matchCat && matchSearch;
      });
  }, [queueItems, playerMap, queueFilterCategory, queueSearch]);

  // Distinct Categories in Queue
  const distinctCategories = useMemo(() => {
    const set = new Set<string>();
    queueItems.forEach((q) => {
      if (q.categoryName) set.add(q.categoryName);
    });
    return ['ALL', ...Array.from(set)];
  }, [queueItems]);

  const handleOpenCreate = () => {
    setEditingAuction(null);
    setName('');
    setDescription('');
    setStartDate(new Date().toISOString());
    setAuctionType(AuctionType.MegaAuction);
    setModalVisible(true);
  };

  useEffect(() => {
    if (route.params?.autoOpenCreate) {
      handleOpenCreate();
    }
  }, [route.params?.autoOpenCreate]);

  const handleOpenEdit = (auction: Auction) => {
    setEditingAuction(auction);
    setName(auction.name);
    setSelectedSeasonId(auction.seasonId);
    setAuctionType(auction.auctionType);
    setStartDate(auction.startDate);
    setDescription(auction.description || '');
    setModalVisible(true);
  };

  const handleSaveAuction = async () => {
    if (!name.trim()) {
      showWarning('Auction name is required.', 'Validation Error');
      return;
    }

    setSubmitting(true);
    try {
      if (editingAuction) {
        const res = await auctionService.updateAuction(editingAuction.id, {
          name,
          seasonId: selectedSeasonId,
          auctionType,
          startDate,
          description,
        });

        if (res.success) {
          showSuccess('Auction updated successfully.', 'Success');
          setModalVisible(false);
          loadData();
        } else {
          showError(res.message || 'Failed to update auction.', 'Error');
        }
      } else {
        const res = await auctionService.createAuction({
          name,
          seasonId: selectedSeasonId,
          auctionType,
          startDate,
          description,
        });

        if (res.success) {
          showSuccess('Auction created successfully.', 'Success');
          setModalVisible(false);
          loadData();
        } else {
          showError(res.message || 'Failed to create auction.', 'Error');
        }
      }
    } catch {
      showError('Network error saving auction.', 'Error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAuction = (auction: Auction) => {
    confirm({
      title: 'Delete Auction',
      message: `Are you sure you want to delete ${auction.name}?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'destructive',
      icon: 'trash-2',
      onConfirm: async () => {
        try {
          const res = await auctionService.deleteAuction(auction.id);
          if (res.success) {
            showSuccess(`Auction "${auction.name}" removed.`, 'Deleted');
            loadData();
          } else {
            showError(res.message || 'Failed to delete auction.');
          }
        } catch {
          showError('Network error deleting auction.');
        }
      },
    });
  };

  const handleGenerateQueue = async () => {
    if (!targetAuctionForQueue) return;
    setGeneratingQueue(true);

    try {
      const res = await auctionService.generateQueue(targetAuctionForQueue.id, queueStrategy);
      if (res.success) {
        showSuccess('Player bidding order and sets configured.', 'Queue Generated');
        setQueueModalVisible(false);
        if (targetAuctionForQueue.id === selectedAuctionId) {
          loadQueue(targetAuctionForQueue.id);
        }
      } else {
        showInfo(res.message || 'Queue generated with registered players.', 'Notice');
        setQueueModalVisible(false);
      }
    } catch {
      showError('Network error generating auction queue.', 'Error');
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
        showSuccess('Auction tournament structure exported to CricketHeroes.', 'CricketHeroes Synced');
      } else {
        showInfo('CricketHeroes integration payload sent.', 'Notice');
      }
    } catch {
      showError('Network error triggering CricketHeroes sync.', 'Error');
    }
  };

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Hero Header Card */}
      <View style={[styles.heroHeader, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
        <View style={styles.heroNavRow}>
          <TouchableOpacity
            style={[styles.backCircleBtn, { backgroundColor: colors.backgroundSecondary }]}
            onPress={() => navigation.goBack()}
          >
            <AppIcon name="chevron-left" size={20} color={colors.textPrimary} />
          </TouchableOpacity>

          <View style={styles.heroCenter}>
            <AppText variant="h3" weight="800" color={colors.textPrimary}>
              Actions & Queues
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Auctions, Draft Sets & Bidding Lots
            </AppText>
          </View>

          <Badge label="ADMIN" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
        </View>

        {/* Quick Summary Pill Bar */}
        <View style={styles.statsPillRow}>
          <View style={[styles.statMiniCard, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
            <AppIcon name="auction" size={14} color={colors.primary} />
            <AppText variant="caption" weight="800" color={colors.textPrimary}>
              {auctions.length} Auctions
            </AppText>
          </View>

          <View style={[styles.statMiniCard, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
            <AppIcon name="users" size={14} color={colors.roleBowler} />
            <AppText variant="caption" weight="800" color={colors.textPrimary}>
              {queueItems.length} In Queue
            </AppText>
          </View>

          <View style={[styles.statMiniCard, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
            <AppIcon name="zap" size={14} color={colors.goldDark} />
            <AppText variant="caption" weight="800" color={colors.textPrimary}>
              Live Sync
            </AppText>
          </View>
        </View>

        {/* Tab Toggle */}
        <View style={[styles.pillTabBar, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
          <TouchableOpacity
            style={[
              styles.pillTabItem,
              activeTab === 'auctions' && styles.pillTabActive,
            ]}
            onPress={() => setActiveTab('auctions')}
            activeOpacity={0.8}
          >
            <AppIcon
              name="layers"
              size={15}
              color={activeTab === 'auctions' ? '#FFFFFF' : colors.textSecondary}
            />
            <AppText
              variant="caption"
              weight="800"
              color={activeTab === 'auctions' ? '#FFFFFF' : colors.textSecondary}
            >
              Auctions ({auctions.length})
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.pillTabItem,
              activeTab === 'queues' && styles.pillTabActive,
            ]}
            onPress={() => setActiveTab('queues')}
            activeOpacity={0.8}
          >
            <AppIcon
              name="users"
              size={15}
              color={activeTab === 'queues' ? '#FFFFFF' : colors.textSecondary}
            />
            <AppText
              variant="caption"
              weight="800"
              color={activeTab === 'queues' ? '#FFFFFF' : colors.textSecondary}
            >
              Player Queue ({queueItems.length})
            </AppText>
          </TouchableOpacity>
        </View>
      </View>

      {/* TAB 1: AUCTIONS MANAGEMENT */}
      {activeTab === 'auctions' && (
        <View style={styles.tabContentContainer}>
          <View style={[styles.sectionTitleRow, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
            <View>
              <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                Bidding Arenas
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Configure sets, launch hammer desk & sync MatchHub
              </AppText>
            </View>

            {hasAdminPrivileges && (
              <TouchableOpacity
                style={[styles.createAuctionCompactBtn, { backgroundColor: colors.goldDark }]}
                onPress={handleOpenCreate}
                activeOpacity={0.8}
              >
                <AppIcon name="plus" size={13} color={colors.white} />
                <AppText variant="caption" weight="800" color={colors.white}>
                  New Auction
                </AppText>
              </TouchableOpacity>
            )}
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
                  <AppCard variant="elevated" padding={spacing.md} style={styles.modernCard}>
                    {/* Top Row */}
                    <View style={styles.cardHeaderRow}>
                      <View style={styles.badgeCluster}>
                        <Badge
                          label={item.auctionType === 1 ? 'MEGA AUCTION' : 'MINI AUCTION'}
                          color={colors.primary}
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

                      <View style={styles.cardIconActions}>
                        <TouchableOpacity
                          style={[styles.iconActionCircle, { backgroundColor: colors.backgroundSecondary }]}
                          onPress={() => handleOpenEdit(item)}
                        >
                          <AppIcon name="edit" size={14} color={colors.textSecondary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.iconActionCircle, { backgroundColor: colors.backgroundSecondary }]}
                          onPress={() => handleDeleteAuction(item)}
                        >
                          <AppIcon name="trash-2" size={14} color={colors.danger} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Title & Date */}
                    <AppText variant="h2" weight="800" color={colors.textPrimary} style={styles.cardTitle}>
                      {item.name}
                    </AppText>

                    <View style={styles.dateRow}>
                      <AppIcon name="clock" size={13} color={colors.textSecondary} />
                      <AppText variant="caption" color={colors.textSecondary}>
                        {formatDate(item.startDate, { showTime: true })}
                      </AppText>
                    </View>

                    {/* Financial Banner */}
                    <View style={[styles.financeBanner, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
                      <View>
                        <AppText variant="caption" weight="600" color={colors.textSecondary}>
                          STAGE CURRENT BID
                        </AppText>
                        <AppText variant="h3" weight="800" color={colors.successDark}>
                          {formatCurrency(item.currentBid)}
                        </AppText>
                      </View>

                      <TouchableOpacity
                        style={[styles.viewQueuePill, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
                        onPress={() => {
                          setSelectedAuctionId(item.id);
                          setActiveTab('queues');
                        }}
                      >
                        <AppIcon name="users" size={14} color={colors.primary} />
                        <AppText variant="caption" weight="800" color={colors.primary}>
                          View Queue
                        </AppText>
                      </TouchableOpacity>
                    </View>

                    {/* Action Tiles */}
                    <View style={styles.grid2x2}>
                      {(isAuctioneer || hasAdminPrivileges) && (
                        <TouchableOpacity
                          style={[styles.tileBtn, { backgroundColor: colors.primary }]}
                          onPress={() =>
                            navigation.navigate('AuctioneerConsole', {
                              auctionId: item.id,
                              title: item.name,
                            })
                          }
                        >
                          <AppIcon name="gavel" size={16} color={colors.white} />
                          <AppText variant="caption" weight="800" color={colors.white}>
                            Hammer Desk
                          </AppText>
                        </TouchableOpacity>
                      )}

                      {hasAdminPrivileges && (
                        <>
                          <TouchableOpacity
                            style={[styles.tileBtn, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight, borderWidth: 1 }]}
                            onPress={() =>
                              navigation.navigate('AuctionRulesConfig', {
                                auctionId: item.id,
                              })
                            }
                          >
                            <AppIcon name="settings" size={16} color={colors.textPrimary} />
                            <AppText variant="caption" weight="800" color={colors.textPrimary}>
                              Rules Engine
                            </AppText>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.tileBtn, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight, borderWidth: 1 }]}
                            onPress={() => {
                              setTargetAuctionForQueue(item);
                              setQueueModalVisible(true);
                            }}
                          >
                            <AppIcon name="layers" size={16} color={colors.goldDark} />
                            <AppText variant="caption" weight="800" color={colors.goldDark}>
                              Generate Sets
                            </AppText>
                          </TouchableOpacity>
                        </>
                      )}

                      <TouchableOpacity
                        style={[styles.tileBtn, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight, borderWidth: 1 }]}
                        onPress={() =>
                          navigation.navigate('LiveAuctionArena', {
                            auctionId: item.id,
                            title: item.name,
                          })
                        }
                      >
                        <AppIcon name="eye" size={16} color={colors.textSecondary} />
                        <AppText variant="caption" weight="800" color={colors.textSecondary}>
                          Preview Floor
                        </AppText>
                      </TouchableOpacity>
                    </View>
                  </AppCard>
                );
              }}
              ListEmptyComponent={
                <EmptyState
                  icon="gavel"
                  title="No Auctions Found"
                  description="Create your first bidding tournament event above."
                  actionTitle="+ Create Auction"
                  onActionPress={handleOpenCreate}
                />
              }
            />
          )}
        </View>
      )}

      {/* TAB 2: PLAYER QUEUE MANAGEMENT */}
      {activeTab === 'queues' && (
        <View style={styles.tabContentContainer}>
          {/* Auction Selection Horizontal Carousel */}
          <View style={[styles.auctionSelectorStrip, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.auctionPillRow}>
              {auctions.map((auc) => {
                const isSelected = auc.id === selectedAuctionId;
                const statusConf = AUCTION_STATUS_CONFIG[auc.status];
                return (
                  <TouchableOpacity
                    key={auc.id}
                    onPress={() => setSelectedAuctionId(auc.id)}
                    activeOpacity={0.8}
                    style={[
                      styles.auctionPill,
                      {
                        backgroundColor: isSelected ? '#2563EB' : colors.backgroundSecondary,
                        borderColor: isSelected ? '#2563EB' : colors.borderLight,
                      },
                    ]}
                  >
                    <View style={[styles.aucStatusDot, { backgroundColor: isSelected ? '#FFFFFF' : (statusConf?.color || colors.primary) }]} />
                    <AppText
                      variant="caption"
                      weight={isSelected ? '800' : '600'}
                      color={isSelected ? '#FFFFFF' : colors.textPrimary}
                      numberOfLines={1}
                    >
                      {auc.name}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Queue Filter & Tournament Banner */}
          <View style={[styles.queueSubHeader, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
            <View style={styles.queueStatsRow}>
              <View style={{ flex: 1, marginRight: spacing.sm }}>
                <View style={styles.queueTitleBadgeRow}>
                  <AppText variant="subtitle1" weight="800" color={colors.textPrimary} numberOfLines={1}>
                    {activeAuction?.name || 'Tournament Draft Queue'}
                  </AppText>
                </View>
                <AppText variant="caption" color={colors.textSecondary}>
                  {queueItems.length} organized player lots • {activeAuction?.registeredPlayersCount || queueItems.length} registered
                </AppText>
              </View>

              <TouchableOpacity
                style={styles.generateQueueBtn}
                onPress={() => {
                  if (activeAuction) {
                    setTargetAuctionForQueue(activeAuction);
                    setQueueModalVisible(true);
                  }
                }}
                activeOpacity={0.8}
              >
                <AppIcon name="refresh-cw" size={13} color="#FFFFFF" />
                <AppText variant="caption" weight="800" color="#FFFFFF">
                  Draft Sets
                </AppText>
              </TouchableOpacity>
            </View>

            {/* Search Input with Integrated Clear */}
            <View style={[styles.queueSearchBox, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
              <AppIcon name="search" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.queueSearchInput, { color: colors.textPrimary }]}
                placeholder="Search player name, country or lot..."
                placeholderTextColor={colors.textMuted}
                value={queueSearch}
                onChangeText={setQueueSearch}
                returnKeyType="search"
                autoCorrect={false}
              />
              {queueSearch.length > 0 && (
                <TouchableOpacity onPress={() => setQueueSearch('')} style={styles.clearSearchBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <AppIcon name="x" size={14} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Category Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryChipsRow}>
              {distinctCategories.map((cat) => {
                const isCatSelected = queueFilterCategory === cat;
                const count = cat === 'ALL'
                  ? queueItems.length
                  : queueItems.filter((q) => q.categoryName?.toUpperCase() === cat.toUpperCase()).length;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setQueueFilterCategory(cat)}
                    activeOpacity={0.8}
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: isCatSelected ? '#EFF6FF' : colors.backgroundSecondary,
                        borderColor: isCatSelected ? '#2563EB' : colors.borderLight,
                      },
                    ]}
                  >
                    <AppText
                      variant="caption"
                      weight={isCatSelected ? '800' : '600'}
                      color={isCatSelected ? '#2563EB' : colors.textSecondary}
                    >
                      {cat} ({count})
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {loadingQueue ? (
            <AppLoader message="Loading queue lots..." />
          ) : (
            <FlatList
              data={filteredQueue}
              keyExtractor={(item) => (item.id || item.playerId).toString()}
              contentContainerStyle={[styles.listPadding, { paddingBottom: 60 }]}
              refreshControl={
                <RefreshControl
                  refreshing={loadingQueue}
                  onRefresh={() => {
                    if (selectedAuctionId) {
                      loadQueue(selectedAuctionId);
                    }
                  }}
                />
              }
              renderItem={({ item, index }) => {
                const typeConfig = PLAYER_TYPE_CONFIG[item.playerType as PlayerType];
                const typeLabel = typeConfig?.label || 'Player';
                const avatarUri = item.profileImage || item.playerImage;
                const statusConfig = PLAYER_AUCTION_STATUS_CONFIG[item.status as PlayerAuctionStatus] || {
                  label: 'Pending',
                  color: colors.textSecondary,
                  bgColor: colors.backgroundSecondary,
                };

                return (
                  <AppCard variant="elevated" padding={spacing.md} style={styles.queueModernCard}>
                    <View style={styles.queueCardTopRow}>
                      {/* Lot Order & Set Badge */}
                      <View style={styles.lotBadgeWrapper}>
                        <View style={[styles.lotBadge, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
                          <AppText variant="caption" weight="900" color="#2563EB">
                            #{item.orderIndex || index + 1}
                          </AppText>
                        </View>
                        <View style={[styles.setTagBadge, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
                          <AppText variant="caption" weight="700" color={colors.textSecondary} style={styles.setSmallText}>
                            SET {item.setNumber || 1}
                          </AppText>
                        </View>
                      </View>

                      {/* Status Tag */}
                      <Badge
                        label={statusConfig.label}
                        color={statusConfig.color}
                        bgColor={statusConfig.bgColor}
                        size="sm"
                      />
                    </View>

                    <View style={styles.queueCardContent}>
                      {/* Player Image / Avatar */}
                      {avatarUri ? (
                        <Image source={{ uri: avatarUri }} style={styles.playerAvatar} />
                      ) : (
                        <View style={[styles.playerAvatarPlaceholder, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
                          <AppIcon name="user" size={24} color={colors.textSecondary} />
                        </View>
                      )}

                      {/* Player Information */}
                      <View style={styles.queuePlayerInfo}>
                        <View style={styles.playerNameRow}>
                          <AppText variant="subtitle2" weight="800" color={colors.textPrimary} numberOfLines={1}>
                            {item.playerName}
                          </AppText>
                          {item.isOverseas && (
                            <Badge label="✈ OVERSEAS" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
                          )}
                        </View>

                        {/* Category & Nationality */}
                        <View style={styles.queueMetaRow}>
                          <Badge
                            label={item.categoryName || 'General'}
                            color={colors.accent}
                            bgColor={colors.accentMuted}
                            size="sm"
                          />
                          <Badge
                            label={typeLabel}
                            color={typeConfig?.color || colors.primary}
                            bgColor={typeConfig?.bgColor || colors.backgroundSecondary}
                            size="sm"
                          />
                          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                            • {item.country || 'India'}
                          </AppText>
                        </View>

                        {/* Pricing & Winner Row */}
                        <View style={styles.priceRow}>
                          <View style={styles.pricePill}>
                            <AppText variant="caption" color={colors.textMuted} weight="700">
                              Base:
                            </AppText>
                            <AppText variant="caption" weight="800" color={colors.textPrimary}>
                              {formatCurrency(item.basePrice)}
                            </AppText>
                          </View>

                          {item.soldPrice ? (
                            <View style={[styles.pricePill, { backgroundColor: colors.successLight, borderColor: colors.successBorder }]}>
                              <AppText variant="caption" color={colors.successDark} weight="700">
                                Sold:
                              </AppText>
                              <AppText variant="caption" weight="800" color={colors.successDark}>
                                {formatCurrency(item.soldPrice)}
                              </AppText>
                            </View>
                          ) : null}

                          {item.winningTeamName ? (
                            <View style={[styles.pricePill, { backgroundColor: colors.goldLight, borderColor: colors.gold }]}>
                              <AppIcon name="shield" size={11} color={colors.goldDark} />
                              <AppText variant="caption" weight="800" color={colors.goldDark} numberOfLines={1}>
                                {item.winningTeamName}
                              </AppText>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </View>
                  </AppCard>
                );
              }}
              ListEmptyComponent={
                <EmptyState
                  icon="layers"
                  title="Queue is Empty"
                  description="No players organized in queue for this auction yet. Tap below to generate draft lots."
                  actionTitle="Generate Player Queue"
                  onActionPress={() => {
                    if (activeAuction) {
                      setTargetAuctionForQueue(activeAuction);
                      setQueueModalVisible(true);
                    }
                  }}
                />
              }
            />
          )}
        </View>
      )}

      {/* CREATE / EDIT AUCTION MODAL */}
      <AppModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingAuction ? 'Edit Auction Event' : 'Create Auction Event'}
        subtitle="Configure bidding parameters and schedule"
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
              title={editingAuction ? 'Save Changes' : 'Create Auction'}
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
          label="Auction Name"
          placeholder="e.g. SKYSIX Mega Auction 2026"
          value={name}
          onChangeText={setName}
          required
        />

        <AppDropdown
          label="Tournament Season"
          options={seasons.map((s) => ({ label: `${s.name} (${s.code})`, value: s.id }))}
          selectedValue={selectedSeasonId}
          onSelect={(val) => setSelectedSeasonId(Number(val))}
          required
        />

        <AppDropdown
          label="Auction Type"
          options={[
            { label: 'Mega Auction (Full Squad Reset)', value: AuctionType.MegaAuction },
            { label: 'Mini Auction (Partial Squad)', value: AuctionType.MiniAuction },
          ]}
          selectedValue={auctionType}
          onSelect={(val) => setAuctionType(Number(val))}
          required
        />

        <AppInput
          label="Scheduled Date / Time"
          placeholder="YYYY-MM-DDTHH:mm:ss"
          value={startDate}
          onChangeText={setStartDate}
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

      {/* QUEUE GENERATOR MODAL */}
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
          Organizes all approved tournament players into structured bidding sets and sequential lots according to the chosen ordering algorithm.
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
  heroHeader: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  heroNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  backCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCenter: {
    flex: 1,
    marginHorizontal: spacing.sm,
  },
  statsPillRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  statMiniCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  pillTabBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: borderRadius.round,
    marginTop: 4,
    borderWidth: 1,
  },
  pillTabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: borderRadius.round,
  },
  pillTabActive: {
    backgroundColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  tabContentContainer: {
    flex: 1,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  createAuctionCompactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.round,
  },
  listPadding: {
    padding: spacing.md,
  },
  modernCard: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  badgeCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardIconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    marginVertical: 4,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.sm,
  },
  financeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  viewQueuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  grid2x2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tileBtn: {
    flex: 1,
    minWidth: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: borderRadius.sm,
  },
  auctionSelectorStrip: {
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  auctionPillRow: {
    paddingHorizontal: spacing.md,
    gap: 8,
    alignItems: 'center',
  },
  auctionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  aucStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  queueSubHeader: {
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    gap: 10,
  },
  queueStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  queueTitleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  generateQueueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 18,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  queueSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  queueSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
    height: 40,
  },
  clearSearchBtn: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryChipsRow: {
    gap: 8,
    paddingBottom: 2,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  queueModernCard: {
    marginBottom: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  queueCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  lotBadgeWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lotBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  setTagBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  setSmallText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  queueCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  playerAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F1F5F9',
  },
  playerAvatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  queuePlayerInfo: {
    flex: 1,
  },
  playerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  queueMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  pricePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
