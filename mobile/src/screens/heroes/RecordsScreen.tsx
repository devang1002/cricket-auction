import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Award, Trophy, Calendar } from '../../components/common/Icons';
import { colors, spacing, typography } from '../../theme';
import { cricketApi } from '../../api/client';
import { CricketRecord } from '../../types';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppHeader } from '../../components/common/AppHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingView } from '../../components/feedback/LoadingView';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatDate } from '../../utils/formatters';

const RECORD_CATEGORIES = ['All', 'Batting', 'Bowling', 'Team'];
const FORMATS = ['All', 'Test', 'ODI', 'T20'];

export const RecordsScreen: React.FC = () => {
  const navigation = useNavigation();

  const [records, setRecords] = useState<CricketRecord[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedFormat, setSelectedFormat] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true);
      const catParam = selectedCategory === 'All' ? undefined : selectedCategory;
      const fmtParam = selectedFormat === 'All' ? undefined : selectedFormat;
      const res = await cricketApi.getRecords(catParam, fmtParam);
      if (res.data.success && res.data.data) {
        setRecords(res.data.data || []);
      }
    } catch (err) {
      console.warn('Failed to fetch records', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, selectedFormat]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRecords();
  };

  return (
    <ScreenContainer scrollable={false} padding={0}>
      <AppHeader
        title="World Records"
        subtitle="Historic Cricket Benchmarks"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.filterSection}>
        {/* Categories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterTabs}
        >
          {RECORD_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.tab,
                selectedCategory === cat && styles.activeTab,
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text
                style={[
                  styles.tabText,
                  selectedCategory === cat && styles.activeTabText,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Formats */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterTabs}
        >
          {FORMATS.map((fmt) => (
            <TouchableOpacity
              key={fmt}
              style={[
                styles.formatTab,
                selectedFormat === fmt && styles.activeFormatTab,
              ]}
              onPress={() => setSelectedFormat(fmt)}
            >
              <Text
                style={[
                  styles.formatTabText,
                  selectedFormat === fmt && styles.activeFormatTabText,
                ]}
              >
                {fmt}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading && !refreshing ? (
        <LoadingView message="Loading world records archive..." />
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title="No Records Found"
              description="No world cricket records logged for this filter combination."
              icon={<Award size={48} color={colors.textMuted} />}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.recordCard}>
              <View style={styles.cardHeader}>
                <View style={styles.badgeRow}>
                  <StatusBadge
                    label={item.category}
                    color={colors.primary}
                    bg={colors.primarySubtle}
                    size="sm"
                  />
                  <StatusBadge
                    label={item.format}
                    color={colors.gold}
                    bg={colors.goldSubtle}
                    size="sm"
                  />
                </View>
                {item.achievedDate && (
                  <View style={styles.dateRow}>
                    <Calendar size={12} color={colors.textMuted} />
                    <Text style={styles.dateText}>{formatDate(item.achievedDate)}</Text>
                  </View>
                )}
              </View>

              <Text style={styles.recordTitle}>{item.title}</Text>

              <View style={styles.holderBox}>
                <View style={styles.holderInfo}>
                  <Text style={styles.holderLabel}>RECORD HOLDER</Text>
                  <Text style={styles.holderName}>{item.recordHolder || item.playerName || item.teamName}</Text>
                </View>
                <View style={styles.valBox}>
                  <Text style={styles.recordValue}>{item.recordValue}</Text>
                </View>
              </View>

              {item.description ? (
                <Text style={styles.description}>{item.description}</Text>
              ) : null}
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  filterSection: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.xs,
  },
  filterTabs: {
    gap: spacing.sm,
  },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: spacing.borderRadius.full,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeTab: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  activeTabText: {
    color: colors.white,
  },
  formatTab: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: spacing.borderRadius.sm,
    backgroundColor: colors.surfaceElevated,
  },
  activeFormatTab: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  formatTabText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  activeFormatTabText: {
    color: colors.gold,
    fontWeight: '800',
  },
  listContent: {
    padding: spacing.screenPadding,
    paddingBottom: spacing.xxxl,
  },
  recordCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: spacing.borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 10,
  },
  recordTitle: {
    ...typography.h4,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  holderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceElevated,
    borderRadius: spacing.borderRadius.md,
    padding: spacing.md,
    marginVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  holderInfo: {
    flex: 1,
  },
  holderLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  holderName: {
    ...typography.h4,
    color: colors.text,
    marginTop: 2,
  },
  valBox: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: spacing.borderRadius.md,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  recordValue: {
    ...typography.h3,
    color: colors.gold,
    fontWeight: '900',
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
});
