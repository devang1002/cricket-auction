import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ScrollView,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Shield, Sparkles, Trophy, Info } from '../../components/common/Icons';
import { AppStackParamList } from '../../navigation/types';
import { colors, spacing, typography } from '../../theme';
import { cricketApi } from '../../api/client';
import { Player } from '../../types';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppHeader } from '../../components/common/AppHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingView } from '../../components/feedback/LoadingView';
import { EmptyState } from '../../components/feedback/EmptyState';
import { getHeroTier, getRoleColor } from '../../utils/formatters';

type NavProp = NativeStackNavigationProp<AppStackParamList>;

const ROLES = ['All', 'Batsman', 'Bowler', 'AllRounder', 'WicketKeeper'];

export const HeroRankingsScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();

  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRole, setSelectedRole] = useState('All');

  const fetchHeroRankings = useCallback(async () => {
    try {
      setLoading(true);
      const roleParam = selectedRole === 'All' ? undefined : selectedRole;
      const res = await cricketApi.getHeroRankings({
        role: roleParam,
        pageSize: 40,
      });

      if (res.data.success && res.data.data) {
        setPlayers(res.data.data.items || []);
      }
    } catch (err) {
      console.warn('Failed to fetch hero rankings:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedRole]);

  useEffect(() => {
    fetchHeroRankings();
  }, [fetchHeroRankings]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchHeroRankings();
  };

  return (
    <ScreenContainer scrollable={false} padding={0}>
      <AppHeader
        title="Hero Score™ Engine"
        subtitle="0–100 Intelligence Leaderboard"
      />

      <View style={styles.bannerContainer}>
        <View style={styles.bannerRow}>
          <Sparkles size={20} color={colors.gold} />
          <View style={styles.bannerInfo}>
            <Text style={styles.bannerTitle}>6-Factor Algorithmic Index</Text>
            <Text style={styles.bannerSubtitle}>
              Performance (30%) + Consistency (20%) + Form (20%) + Impact (15%) + Awards (10%) + BigMatch (5%)
            </Text>
          </View>
        </View>

        {/* Roles Horizontal Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.roleTabs}
        >
          {ROLES.map((role) => (
            <TouchableOpacity
              key={role}
              style={[
                styles.roleTab,
                selectedRole === role && styles.activeRoleTab,
              ]}
              onPress={() => setSelectedRole(role)}
            >
              <Text
                style={[
                  styles.roleTabText,
                  selectedRole === role && styles.activeRoleTabText,
                ]}
              >
                {role === 'All' ? 'All Legends' : role === 'AllRounder' ? 'All-Rounder' : role === 'WicketKeeper' ? 'Wicket-Keeper' : role}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading && !refreshing ? (
        <LoadingView message="Calculating dynamic hero scores..." />
      ) : (
        <FlatList
          data={players}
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
              title="No Legends Found"
              description="No player scores currently match your role filter."
              icon={<Shield size={48} color={colors.textMuted} />}
            />
          }
          renderItem={({ item, index }) => {
            const tier = getHeroTier(item.heroScore);
            const roleInfo = getRoleColor(item.playingRole);
            const isTop3 = index < 3;

            return (
              <TouchableOpacity
                style={[styles.rankCard, isTop3 && styles.topRankCard]}
                onPress={() =>
                  navigation.navigate('PlayerDetail', { id: item.id, player: item })
                }
                activeOpacity={0.8}
              >
                {/* Rank Number */}
                <View style={[styles.rankBadge, isTop3 && styles.topRankBadge]}>
                  <Text style={[styles.rankNumber, isTop3 && styles.topRankNumber]}>
                    #{index + 1}
                  </Text>
                </View>

                {/* Avatar */}
                {item.profileImage ? (
                  <Image source={{ uri: item.profileImage }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarInitial}>
                      {(item.displayName || item.fullName || 'P').charAt(0)}
                    </Text>
                  </View>
                )}

                {/* Info */}
                <View style={styles.infoCol}>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {item.displayName || item.fullName}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text style={styles.countryText}>
                      {item.countryName || item.nationality}
                    </Text>
                    <Text style={styles.dotSeparator}>•</Text>
                    <StatusBadge
                      label={roleInfo.label}
                      color={roleInfo.color}
                      bg={roleInfo.bg}
                      size="sm"
                    />
                  </View>
                </View>

                {/* Hero Score Badge */}
                <View style={styles.heroScoreCol}>
                  <View style={[styles.heroBadge, { backgroundColor: tier.bg, borderColor: tier.color }]}>
                    <Shield size={12} color={tier.color} />
                    <Text style={[styles.heroVal, { color: tier.color }]}>
                      {item.heroScore?.toFixed(1) || '—'}
                    </Text>
                  </View>
                  <Text style={[styles.tierName, { color: tier.color }]}>
                    {tier.name}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceCard,
    padding: spacing.md,
    borderRadius: spacing.borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    gap: spacing.md,
  },
  bannerInfo: {
    flex: 1,
  },
  bannerTitle: {
    ...typography.label,
    color: colors.gold,
    fontWeight: '800',
  },
  bannerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 2,
    lineHeight: 14,
  },
  roleTabs: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  roleTab: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: spacing.borderRadius.full,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeRoleTab: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  roleTabText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  activeRoleTabText: {
    color: colors.black,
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
  topRankCard: {
    borderColor: 'rgba(245, 158, 11, 0.3)',
    backgroundColor: '#17222E',
  },
  rankBadge: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  topRankBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderRadius: spacing.borderRadius.sm,
    paddingVertical: 3,
  },
  rankNumber: {
    ...typography.label,
    color: colors.textMuted,
    fontWeight: '800',
  },
  topRankNumber: {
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 6,
  },
  countryText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  dotSeparator: {
    color: colors.textMuted,
    fontSize: 10,
  },
  heroScoreCol: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: spacing.borderRadius.sm,
    borderWidth: 1,
  },
  heroVal: {
    fontSize: 13,
    fontWeight: '900',
  },
  tierName: {
    fontSize: 9.5,
    fontWeight: '800',
    marginTop: 2,
    textTransform: 'uppercase',
  },
});
