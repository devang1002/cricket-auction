import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Trophy, TrendingUp, TrendingDown, Minus } from '../../components/common/Icons';
import { AppStackParamList } from '../../navigation/types';
import { colors, spacing, typography } from '../../theme';
import { cricketApi } from '../../api/client';
import { PlayerRanking } from '../../types';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppHeader } from '../../components/common/AppHeader';
import { LoadingView } from '../../components/feedback/LoadingView';
import { EmptyState } from '../../components/feedback/EmptyState';

type NavProp = NativeStackNavigationProp<AppStackParamList>;

const CATEGORIES = ['Batting', 'Bowling', 'AllRounder'];
const FORMATS = ['ODI', 'Test', 'T20'];

export const RankingsScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();

  const [rankings, setRankings] = useState<PlayerRanking[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Batting');
  const [selectedFormat, setSelectedFormat] = useState('ODI');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRankings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getRankings(selectedCategory, selectedFormat);
      if (res.data.success && res.data.data) {
        setRankings(res.data.data || []);
      }
    } catch (err) {
      console.warn('Failed to fetch rankings', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, selectedFormat]);

  useEffect(() => {
    fetchRankings();
  }, [fetchRankings]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRankings();
  };

  return (
    <ScreenContainer scrollable={false} padding={0}>
      <AppHeader
        title="Official Rankings"
        subtitle="ICC / League Leaderboards"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.filterSection}>
        {/* Category Tabs: Batting, Bowling, AllRounder */}
        <View style={styles.categoryTabs}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.catTab,
                selectedCategory === cat && styles.activeCatTab,
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text
                style={[
                  styles.catTabText,
                  selectedCategory === cat && styles.activeCatTabText,
                ]}
              >
                {cat === 'AllRounder' ? 'All-Rounder' : cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Format Pills: ODI, Test, T20 */}
        <View style={styles.formatPills}>
          {FORMATS.map((fmt) => (
            <TouchableOpacity
              key={fmt}
              style={[
                styles.formatPill,
                selectedFormat === fmt && styles.activeFormatPill,
              ]}
              onPress={() => setSelectedFormat(fmt)}
            >
              <Text
                style={[
                  styles.formatPillText,
                  selectedFormat === fmt && styles.activeFormatPillText,
                ]}
              >
                {fmt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading && !refreshing ? (
        <LoadingView message="Loading official cricket rankings..." />
      ) : (
        <FlatList
          data={rankings}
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
              title="No Rankings Recorded"
              description={`No ${selectedFormat} ${selectedCategory} rankings currently cataloged.`}
              icon={<Trophy size={48} color={colors.textMuted} />}
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.rankCard}
              onPress={() => navigation.navigate('PlayerDetail', { id: item.playerId })}
              activeOpacity={0.8}
            >
              <View style={[styles.rankNumberBadge, item.rank <= 3 && styles.topRankNumberBadge]}>
                <Text style={[styles.rankNumberText, item.rank <= 3 && styles.topRankText]}>
                  #{item.rank}
                </Text>
              </View>

              {item.playerImage ? (
                <Image source={{ uri: item.playerImage }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitial}>{item.playerName?.charAt(0)}</Text>
                </View>
              )}

              <View style={styles.infoCol}>
                <Text style={styles.playerName} numberOfLines={1}>
                  {item.playerName}
                </Text>
                <Text style={styles.countryName}>
                  {item.countryName || 'International'}
                </Text>
              </View>

              <View style={styles.ratingCol}>
                <Text style={styles.ratingVal}>{item.rating}</Text>
                <Text style={styles.ratingLbl}>Rating</Text>
              </View>
            </TouchableOpacity>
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
    gap: spacing.sm,
  },
  categoryTabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceCard,
    borderRadius: spacing.borderRadius.md,
    padding: 3,
  },
  catTab: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: spacing.borderRadius.sm,
  },
  activeCatTab: {
    backgroundColor: colors.primary,
  },
  catTabText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '700',
  },
  activeCatTabText: {
    color: colors.white,
  },
  formatPills: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  formatPill: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: spacing.borderRadius.sm,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeFormatPill: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  formatPillText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  activeFormatPillText: {
    color: colors.gold,
    fontWeight: '800',
  },
  listContent: {
    padding: spacing.screenPadding,
    paddingBottom: spacing.xxxl,
  },
  rankCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceCard,
    borderRadius: spacing.borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rankNumberBadge: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  topRankNumberBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderRadius: spacing.borderRadius.sm,
    paddingVertical: 3,
  },
  rankNumberText: {
    ...typography.label,
    color: colors.textMuted,
    fontWeight: '800',
  },
  topRankText: {
    color: colors.gold,
    fontWeight: '900',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceElevated,
    marginRight: spacing.md,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarInitial: {
    ...typography.h4,
    color: colors.primary,
  },
  infoCol: {
    flex: 1,
  },
  playerName: {
    ...typography.h4,
    color: colors.text,
  },
  countryName: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  ratingCol: {
    alignItems: 'flex-end',
  },
  ratingVal: {
    ...typography.h4,
    color: colors.primary,
    fontWeight: '900',
  },
  ratingLbl: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 10,
  },
});
