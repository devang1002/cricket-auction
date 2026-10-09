import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppIcon,
} from '../../components';
import { auditService, AuditLogItem } from '../../services/api/auditService';
import { useTheme } from '../../store/ThemeContext';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { formatDate } from '../../utils/dateUtils';

export const AuditLogsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();

  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [selectedModule, setSelectedModule] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedModule]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const moduleFilters = ['ALL', 'AUCTION', 'BIDDING', 'TEAMS', 'PLAYERS', 'PURSE', 'SYSTEM'];

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Audit Logs & Activity"
        subtitle="Chronological system activity ledger & security trail"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <Badge label="SECURITY" color={colors.info} bgColor={colors.infoLight} size="sm" />
        }
      />

      {/* Module Filters Bar */}
      <View style={styles.filterBar}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={moduleFilters}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => setSelectedModule(item)}
              style={[
                styles.filterChip,
                selectedModule === item && styles.filterChipActive,
              ]}
            >
              <AppText
                variant="caption"
                weight="700"
                color={selectedModule === item ? colors.accent : colors.textSecondary}
              >
                {item}
              </AppText>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading ? (
        <AppLoader message="Loading system audit logs..." />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id ? item.id.toString() : `${item.action}-${item.createdAt}`}
          contentContainerStyle={[styles.listPadding, { paddingBottom: 60 }]}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadLogs();
          }}
          renderItem={({ item }) => (
            <AppCard variant="outlined" padding={spacing.md} style={styles.card}>
              <View style={styles.cardRow}>
                <View style={styles.iconBox}>
                  <AppIcon name="activity" size={18} color={colors.accent} />
                </View>

                <View style={styles.infoCol}>
                  <View style={styles.topRow}>
                    <Badge
                      label={item.module || 'SYSTEM'}
                      color={colors.accent}
                      bgColor={colors.accentMuted}
                      size="sm"
                    />
                    <AppText variant="caption" color={colors.textSecondary}>
                      {formatDate(item.createdAt, { showTime: true })}
                    </AppText>
                  </View>

                  <AppText variant="subtitle2" weight="800" color={colors.textPrimary} style={styles.actionTitle}>
                    {item.action}
                  </AppText>

                  {item.details ? (
                    <AppText variant="caption" color={colors.textSecondary} style={styles.detailsText}>
                      {item.details}
                    </AppText>
                  ) : null}

                  <View style={styles.actorRow}>
                    <AppText variant="caption" color={colors.textMuted}>
                      By: <AppText variant="caption" weight="700" color={colors.textPrimary}>{item.userName || 'System'}</AppText>
                    </AppText>
                    {item.ipAddress && (
                      <AppText variant="caption" color={colors.textMuted}>
                        IP: {item.ipAddress}
                      </AppText>
                    )}
                  </View>
                </View>
              </View>
            </AppCard>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="activity"
              title="No Audit Logs Found"
              description="System audit records will appear here as administrative actions occur."
            />
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  filterBar: {
    paddingVertical: spacing.xs,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  filterRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.accentMuted,
    borderColor: colors.accent,
  },
  listPadding: {
    padding: spacing.lg,
  },
  card: {
    marginBottom: spacing.xs,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.round,
    backgroundColor: colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  infoCol: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  actionTitle: {
    marginVertical: 2,
  },
  detailsText: {
    marginVertical: 2,
    lineHeight: 18,
  },
  actorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 4,
  },
});
