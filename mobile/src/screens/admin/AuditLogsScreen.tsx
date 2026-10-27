import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppInput,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppIcon,
  AppModal,
} from '../../components';
import { auditService, AuditLogItem } from '../../services/api/auditService';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { formatDate } from '../../utils/dateUtils';

const BRAND_GREEN = '#2563EB';
const BRAND_GREEN_LIGHT = '#EFF6FF';
const BRAND_GREEN_BORDER = '#BFDBFE';

interface ModuleConfig {
  icon: any;
  color: string;
  bgColor: string;
}

export const AuditLogsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();

  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [selectedModule, setSelectedModule] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  const loadLogs = useCallback(async () => {
    try {
      const res = await auditService.getAuditLogs({
        module: selectedModule === 'ALL' ? undefined : selectedModule,
        pageSize: 100,
      });

      if (res.success && res.data) {
        const items = Array.isArray(res.data)
          ? res.data
          : (res.data as any)?.items || [];
        setLogs(items);
      } else {
        setLogs([]);
      }
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedModule]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const moduleFilters = ['ALL', 'AUCTION', 'BIDDING', 'TEAMS', 'PLAYERS', 'PURSE', 'SYSTEM'];

  // Module visual config helper (Unified 2-3 colors: Navy, Cyber Blue & Slate)
  const getModuleConfig = (mod: string = ''): ModuleConfig => {
    const m = mod.toUpperCase();
    if (m.includes('AUCTION')) {
      return { icon: 'gavel', color: '#0F172A', bgColor: '#F1F5F9' };
    }
    if (m.includes('BID')) {
      return { icon: 'trending-up', color: '#2563EB', bgColor: '#EFF6FF' };
    }
    if (m.includes('TEAM')) {
      return { icon: 'shield', color: '#0F172A', bgColor: '#F1F5F9' };
    }
    if (m.includes('PLAYER')) {
      return { icon: 'users', color: '#2563EB', bgColor: '#EFF6FF' };
    }
    if (m.includes('PURSE')) {
      return { icon: 'dollar-sign', color: '#2563EB', bgColor: '#EFF6FF' };
    }
    return { icon: 'activity', color: '#64748B', bgColor: '#F1F5F9' };
  };

  // Filter logs by search query locally for smooth, instant feedback
  const filteredLogs = useMemo(() => {
    if (!searchQuery.trim()) return logs;
    const q = searchQuery.toLowerCase();
    return logs.filter((log) => {
      const actionMatch = log.action?.toLowerCase().includes(q);
      const userMatch = (log.userName || log.username || '').toLowerCase().includes(q);
      const detailsMatch = (log.details || log.newValue || log.oldValue || '').toLowerCase().includes(q);
      const entityMatch = log.entityName?.toLowerCase().includes(q);
      return actionMatch || userMatch || detailsMatch || entityMatch;
    });
  }, [logs, searchQuery]);

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <AppHeader
        title="Audit Logs & Activity"
        subtitle="Chronological system activity ledger & security trail"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <Badge label="SECURITY" color={BRAND_GREEN} bgColor={BRAND_GREEN_LIGHT} size="sm" />
        }
      />

      {/* Top Search & Filter Bar */}
      <View style={[styles.topControls, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
        <AppInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by action, user or details..."
          leftIcon="search"
          containerStyle={styles.searchContainer}
        />

        {/* Horizontal Module Filter Pills */}
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={moduleFilters}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item }) => {
            const isSelected = selectedModule === item;
            return (
              <TouchableOpacity
                onPress={() => setSelectedModule(item)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isSelected ? BRAND_GREEN : colors.backgroundSecondary,
                    borderColor: isSelected ? BRAND_GREEN : colors.borderLight,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  weight="800"
                  color={isSelected ? colors.white : colors.textSecondary}
                >
                  {item}
                </AppText>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Total Entries Metric Ribbon */}
      <View style={[styles.metricRibbon, { backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC', borderBottomColor: colors.borderLight }]}>
        <View style={styles.metricLeft}>
          <AppIcon name="activity" size={15} color={BRAND_GREEN} />
          <AppText variant="caption" weight="700" color={colors.textPrimary}>
            {filteredLogs.length} Records Found
          </AppText>
        </View>
        <View style={styles.metricRight}>
          <AppText variant="caption" color={colors.textSecondary}>
            Module:{' '}
          </AppText>
          <AppText variant="caption" weight="800" color={BRAND_GREEN}>
            {selectedModule}
          </AppText>
        </View>
      </View>

      {/* Audit Log Content Feed */}
      {loading ? (
        <AppLoader message="Loading system audit ledger..." />
      ) : (
        <FlatList
          data={filteredLogs}
          keyExtractor={(item, idx) => item.id ? item.id.toString() : `${item.action}-${idx}`}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadLogs();
              }}
              colors={[BRAND_GREEN]}
              tintColor={BRAND_GREEN}
            />
          }
          renderItem={({ item }) => {
            const cfg = getModuleConfig(item.module);
            const userDisplay = item.userName || item.username || 'System Engine';
            const logDetails = item.details || item.newValue || item.oldValue;

            return (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setSelectedLog(item)}
              >
                <AppCard variant="elevated" padding={spacing.md} style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.headerLeftWrap}>
                      <View style={[styles.moduleIconBadge, { backgroundColor: isDark ? colors.surfaceHighlight : cfg.bgColor }]}>
                        <AppIcon name={cfg.icon} size={16} color={cfg.color} />
                      </View>
                      <View style={styles.actionTitleBlock}>
                        <AppText variant="subtitle2" weight="800" color={colors.textPrimary} numberOfLines={1}>
                          {item.action}
                        </AppText>
                        <AppText variant="caption" color={colors.textSecondary}>
                          {item.module || 'SYSTEM'} {item.entityName ? `• ${item.entityName}` : ''}
                        </AppText>
                      </View>
                    </View>

                    <AppText variant="caption" color={colors.textSecondary} style={styles.timeText}>
                      {formatDate(item.createdAt, { showTime: true })}
                    </AppText>
                  </View>

                  {logDetails ? (
                    <View style={[styles.detailsBox, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
                      <AppText variant="caption" color={colors.textPrimary} numberOfLines={2}>
                        {logDetails}
                      </AppText>
                    </View>
                  ) : null}

                  <View style={[styles.cardFooter, { borderTopColor: colors.borderLight }]}>
                    <View style={styles.footerActor}>
                      <AppIcon name="user" size={13} color={colors.textSecondary} />
                      <AppText variant="caption" color={colors.textSecondary}>
                        Operator: <AppText variant="caption" weight="800" color={colors.textPrimary}>{userDisplay}</AppText>
                      </AppText>
                    </View>

                    {item.ipAddress ? (
                      <View style={styles.ipBadge}>
                        <AppText variant="caption" color={colors.textSecondary} weight="600">
                          {item.ipAddress}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                </AppCard>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <EmptyState
                icon="shield"
                title="No Audit Records Found"
                description={
                  searchQuery
                    ? `No entries match "${searchQuery}". Try a different keyword.`
                    : `No activity logged under the "${selectedModule}" module yet.`
                }
              />
            </View>
          }
        />
      )}

      {/* Audit Record Inspection Modal */}
      <AppModal
        visible={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title="Audit Record Details"
        subtitle="Immutable security trail metadata"
      >
        {selectedLog && (
          <View style={styles.modalBody}>
            <View style={styles.detailRow}>
              <AppText variant="caption" weight="800" color={colors.textSecondary}>
                ACTION
              </AppText>
              <AppText variant="subtitle2" weight="800" color={colors.textPrimary}>
                {selectedLog.action}
              </AppText>
            </View>

            <View style={styles.detailRow}>
              <AppText variant="caption" weight="800" color={colors.textSecondary}>
                MODULE & SCOPE
              </AppText>
              <AppText variant="body2" color={colors.textPrimary}>
                {selectedLog.module || 'SYSTEM'} {selectedLog.entityName ? `(${selectedLog.entityName})` : ''}
              </AppText>
            </View>

            <View style={styles.detailRow}>
              <AppText variant="caption" weight="800" color={colors.textSecondary}>
                OPERATOR
              </AppText>
              <AppText variant="body2" color={colors.textPrimary}>
                {selectedLog.userName || selectedLog.username || 'System Engine'}
              </AppText>
            </View>

            <View style={styles.detailRow}>
              <AppText variant="caption" weight="800" color={colors.textSecondary}>
                TIMESTAMP
              </AppText>
              <AppText variant="body2" color={colors.textPrimary}>
                {formatDate(selectedLog.createdAt, { showTime: true })}
              </AppText>
            </View>

            {selectedLog.ipAddress && (
              <View style={styles.detailRow}>
                <AppText variant="caption" weight="800" color={colors.textSecondary}>
                  IP ADDRESS
                </AppText>
                <AppText variant="body2" color={colors.textPrimary}>
                  {selectedLog.ipAddress}
                </AppText>
              </View>
            )}

            {(selectedLog.details || selectedLog.newValue || selectedLog.oldValue) && (
              <View style={[styles.detailBoxWrap, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
                <AppText variant="caption" weight="800" color={colors.textSecondary} style={styles.detailBoxLabel}>
                  METADATA PAYLOAD
                </AppText>
                <AppText variant="caption" color={colors.textPrimary}>
                  {selectedLog.details || selectedLog.newValue || selectedLog.oldValue}
                </AppText>
              </View>
            )}
          </View>
        )}
      </AppModal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  topControls: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  searchContainer: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xs,
  },
  filterRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
    alignItems: 'center',
    paddingVertical: 4,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  metricRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  metricLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metricRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxxl,
    gap: spacing.sm,
  },
  card: {
    borderRadius: borderRadius.lg,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  headerLeftWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  moduleIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  actionTitleBlock: {
    flex: 1,
  },
  timeText: {
    fontSize: 11,
  },
  detailsBox: {
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: spacing.xs,
    marginTop: spacing.xs,
  },
  footerActor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ipBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  emptyContainer: {
    marginTop: spacing.xl,
  },
  modalBody: {
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  detailRow: {
    gap: 2,
  },
  detailBoxWrap: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginTop: spacing.xs,
  },
  detailBoxLabel: {
    marginBottom: 4,
  },
});
