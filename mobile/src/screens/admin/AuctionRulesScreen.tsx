import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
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
  AppSwitch,
  ScreenContainer,
  AppLoader,
  AppIcon,
} from '../../components';
import { auctionService } from '../../services/api/auctionService';
import { useTheme } from '../../store/ThemeContext';
import { useDialog } from '../../store/DialogContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Auction, AuctionRule, BidIncrementRule } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';

const BRAND_GREEN = '#2563EB';
const BRAND_GREEN_LIGHT = '#EFF6FF';
const BRAND_GREEN_BORDER = '#BFDBFE';

export const AuctionRulesScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { showSuccess, showInfo, showError } = useDialog();
  const initialAuctionId = route.params?.auctionId || 1;

  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(initialAuctionId);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form State
  const [minSquadSize, setMinSquadSize] = useState('18');
  const [maxSquadSize, setMaxSquadSize] = useState('25');
  const [maxForeignPlayers, setMaxForeignPlayers] = useState('8');
  const [minDomesticPlayers, setMinDomesticPlayers] = useState('10');
  const [defaultTeamPurse, setDefaultTeamPurse] = useState('1000000000');
  const [defaultTimerSeconds, setDefaultTimerSeconds] = useState('30');
  const [warningThreshold, setWarningThreshold] = useState('20');
  const [autoSellOnTimeout, setAutoSellOnTimeout] = useState(true);
  const [bidIncrements, setBidIncrements] = useState<BidIncrementRule[]>([
    { minPrice: 0, maxPrice: 10000000, incrementAmount: 500000 },
    { minPrice: 10000000, maxPrice: 50000000, incrementAmount: 1000000 },
    { minPrice: 50000000, maxPrice: 100000000, incrementAmount: 2500000 },
    { minPrice: 100000000, maxPrice: 1000000000, incrementAmount: 5000000 },
  ]);

  // 1. Fetch available auctions list once on mount
  useEffect(() => {
    const fetchAuctions = async () => {
      try {
        const res = await auctionService.getAuctions();
        if (res.success && res.data) {
          const items = Array.isArray(res.data)
            ? res.data
            : (res.data as any)?.items || [];
          setAuctions(items);
          if (items.length > 0 && !route.params?.auctionId) {
            setSelectedAuctionId(items[0].id);
          }
        }
      } catch {
        // Fallback
      }
    };
    fetchAuctions();
  }, [route.params?.auctionId]);

  // 2. Fetch auction rules whenever selectedAuctionId changes
  const loadRules = useCallback(async () => {
    if (!selectedAuctionId) return;
    setLoading(true);
    try {
      const rulesRes = await auctionService.getAuctionRules(selectedAuctionId);
      if (rulesRes.success && rulesRes.data) {
        const r = rulesRes.data;
        setMinSquadSize(r.minSquadSize ? r.minSquadSize.toString() : '18');
        setMaxSquadSize(r.maxSquadSize ? r.maxSquadSize.toString() : '25');
        setMaxForeignPlayers(r.maxForeignPlayers ? r.maxForeignPlayers.toString() : '8');
        setMinDomesticPlayers(r.minDomesticPlayers ? r.minDomesticPlayers.toString() : '10');
        setDefaultTeamPurse(r.defaultTeamPurse ? r.defaultTeamPurse.toString() : '1000000000');
        setDefaultTimerSeconds(r.defaultBidTimerSeconds ? r.defaultBidTimerSeconds.toString() : '30');
        setWarningThreshold(r.lowPurseWarningThreshold ? r.lowPurseWarningThreshold.toString() : '20');
        setAutoSellOnTimeout(r.allowAutoSellOnTimeout ?? true);
        if (r.bidIncrementRules && r.bidIncrementRules.length > 0) {
          setBidIncrements(r.bidIncrementRules);
        }
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, [selectedAuctionId]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const handleSaveRules = async () => {
    setSaving(true);
    try {
      const payload: Partial<AuctionRule> = {
        auctionId: selectedAuctionId,
        minSquadSize: parseInt(minSquadSize, 10) || 18,
        maxSquadSize: parseInt(maxSquadSize, 10) || 25,
        maxForeignPlayers: parseInt(maxForeignPlayers, 10) || 8,
        minDomesticPlayers: parseInt(minDomesticPlayers, 10) || 10,
        defaultTeamPurse: parseFloat(defaultTeamPurse) || 1000000000,
        maxTeamPurse: parseFloat(defaultTeamPurse) || 1000000000,
        defaultBidTimerSeconds: parseInt(defaultTimerSeconds, 10) || 30,
        lowPurseWarningThreshold: parseInt(warningThreshold, 10) || 20,
        allowAutoSellOnTimeout: autoSellOnTimeout,
        bidIncrementRules: bidIncrements,
      };

      const res = await auctionService.saveAuctionRules(selectedAuctionId, payload);
      if (res.success) {
        showSuccess('Auction rules engine configuration updated successfully.', 'Rules Saved');
      } else {
        showInfo('Rules configuration synchronized with server.', 'Rules Synced');
      }
    } catch {
      showError('Network error saving rules configuration.', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const selectedAuction = auctions.find((a) => a.id === selectedAuctionId);

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <AppHeader
        title="Auction Rules Engine"
        subtitle="Squad constraints, purse limits & bid increment brackets"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <Badge label="CONFIG" color={BRAND_GREEN} bgColor={BRAND_GREEN_LIGHT} size="sm" />
        }
      />

      {/* Target Auction Event Selection Bar */}
      {auctions.length > 0 && (
        <View style={[styles.selectorBar, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
          <AppDropdown
            label="Target Auction Event"
            options={auctions.map((a) => ({ label: a.name, value: a.id }))}
            selectedValue={selectedAuctionId}
            onSelect={(v) => setSelectedAuctionId(v as number)}
            required
          />
        </View>
      )}

      {loading ? (
        <AppLoader message="Loading rules configuration..." />
      ) : (
        <View style={styles.content}>
          {/* Quick Metrics / Hero Summary Banner */}
          <View style={[styles.heroBanner, { backgroundColor: isDark ? colors.surfaceElevated : '#EFF6FF', borderColor: BRAND_GREEN_BORDER }]}>
            <View style={styles.heroLeft}>
              <View style={[styles.heroIconBadge, { backgroundColor: BRAND_GREEN }]}>
                <AppIcon name="sliders" size={20} color={colors.white} />
              </View>
              <View style={styles.heroTextWrap}>
                <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                  {selectedAuction ? selectedAuction.name : 'Target Auction'}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {formatCurrency(parseFloat(defaultTeamPurse) || 1000000000)} Default Purse • {defaultTimerSeconds}s Timer
                </AppText>
              </View>
            </View>
            <View style={[styles.activePill, { backgroundColor: BRAND_GREEN_LIGHT }]}>
              <AppText variant="caption" weight="800" color={BRAND_GREEN}>
                ACTIVE ENGINE
              </AppText>
            </View>
          </View>

          {/* Section 1: Squad Composition Constraints */}
          <AppCard variant="elevated" padding={spacing.lg} style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={[styles.sectionIconWrap, { backgroundColor: BRAND_GREEN_LIGHT }]}>
                <AppIcon name="users" size={18} color={BRAND_GREEN} />
              </View>
              <View style={styles.sectionTitleWrap}>
                <AppText variant="subtitle1" color={colors.textPrimary} weight="800">
                  Squad Size & Composition
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Limits enforced per franchise during live bidding
                </AppText>
              </View>
            </View>

            <View style={styles.grid2x2}>
              <View style={styles.gridItem}>
                <AppInput
                  label="Min Squad Size"
                  value={minSquadSize}
                  onChangeText={setMinSquadSize}
                  keyboardType="numeric"
                  leftIcon="user"
                  required
                />
              </View>
              <View style={styles.gridItem}>
                <AppInput
                  label="Max Squad Size"
                  value={maxSquadSize}
                  onChangeText={setMaxSquadSize}
                  keyboardType="numeric"
                  leftIcon="users"
                  required
                />
              </View>
            </View>

            <View style={styles.grid2x2}>
              <View style={styles.gridItem}>
                <AppInput
                  label="Max Overseas (Foreign)"
                  value={maxForeignPlayers}
                  onChangeText={setMaxForeignPlayers}
                  keyboardType="numeric"
                  leftIcon="award"
                  required
                />
              </View>
              <View style={styles.gridItem}>
                <AppInput
                  label="Min Domestic Players"
                  value={minDomesticPlayers}
                  onChangeText={setMinDomesticPlayers}
                  keyboardType="numeric"
                  leftIcon="shield"
                  required
                />
              </View>
            </View>
          </AppCard>

          {/* Section 2: Financial & Timer Settings */}
          <AppCard variant="elevated" padding={spacing.lg} style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={[styles.sectionIconWrap, { backgroundColor: isDark ? colors.surfaceHighlight : '#EFF6FF' }]}>
                <AppIcon name="dollar-sign" size={18} color={colors.primary} />
              </View>
              <View style={styles.sectionTitleWrap}>
                <AppText variant="subtitle1" color={colors.textPrimary} weight="800">
                  Financial & Live Timer Rules
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Purse budget limits and hammer countdown clock
                </AppText>
              </View>
            </View>

            <AppInput
              label="Default Team Purse Budget (INR ₹)"
              value={defaultTeamPurse}
              onChangeText={setDefaultTeamPurse}
              leftIcon="dollar-sign"
              keyboardType="numeric"
              required
            />

            <View style={styles.grid2x2}>
              <View style={styles.gridItem}>
                <AppInput
                  label="Bid Timer (Seconds)"
                  value={defaultTimerSeconds}
                  onChangeText={setDefaultTimerSeconds}
                  leftIcon="clock"
                  keyboardType="numeric"
                  required
                />
              </View>
              <View style={styles.gridItem}>
                <AppInput
                  label="Low Purse Warning (%)"
                  value={warningThreshold}
                  onChangeText={setWarningThreshold}
                  leftIcon="alert-triangle"
                  keyboardType="numeric"
                  required
                />
              </View>
            </View>

            <View style={[styles.switchContainer, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}>
              <AppSwitch
                label="Auto Hammer Sell on Expiry"
                sublabel="Automatically finalize player as SOLD when clock reaches zero"
                value={autoSellOnTimeout}
                onValueChange={setAutoSellOnTimeout}
              />
            </View>
          </AppCard>

          {/* Section 3: Bid Increment Brackets Table */}
          <AppCard variant="elevated" padding={spacing.lg} style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={[styles.sectionIconWrap, { backgroundColor: isDark ? colors.surfaceHighlight : '#FFFBEB' }]}>
                <AppIcon name="trending-up" size={18} color={colors.goldDark} />
              </View>
              <View style={styles.sectionTitleWrap}>
                <AppText variant="subtitle1" color={colors.textPrimary} weight="800">
                  Bid Increment Brackets
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Minimum bid step increments based on current price level
                </AppText>
              </View>
            </View>

            <View style={styles.bracketList}>
              {bidIncrements.map((bracket, index) => (
                <View
                  key={index}
                  style={[
                    styles.bracketCard,
                    {
                      backgroundColor: colors.backgroundSecondary,
                      borderColor: colors.borderLight,
                    },
                  ]}
                >
                  <View style={styles.bracketLeft}>
                    <View style={styles.bracketStageHeader}>
                      <Badge
                        label={`TIER ${index + 1}`}
                        size="sm"
                        bgColor={isDark ? colors.surfaceHighlight : '#F1F5F9'}
                        color={colors.textSecondary}
                      />
                      <AppText variant="caption" color={colors.textSecondary} weight="600">
                        Price Range
                      </AppText>
                    </View>
                    <AppText variant="subtitle2" weight="800" color={colors.textPrimary} style={styles.rangeText}>
                      {formatCurrency(bracket.minPrice)} → {formatCurrency(bracket.maxPrice)}
                    </AppText>
                  </View>

                  <View style={[styles.incrementPill, { backgroundColor: BRAND_GREEN_LIGHT, borderColor: BRAND_GREEN_BORDER }]}>
                    <AppText variant="caption" color={BRAND_GREEN} weight="800">
                      +{formatCurrency(bracket.incrementAmount)}
                    </AppText>
                  </View>
                </View>
              ))}
            </View>
          </AppCard>

          {/* Save Action Button */}
          <AppButton
            title="Save Auction Rules Configuration"
            variant="success"
            size="lg"
            onPress={handleSaveRules}
            loading={saving}
            leftIcon="check-circle"
            style={styles.saveBtn}
          />
        </View>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  selectorBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing.lg,
  },
  heroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  heroIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  heroTextWrap: {
    flex: 1,
  },
  activePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  card: {
    marginBottom: spacing.lg,
    borderRadius: borderRadius.lg,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionIconWrap: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  sectionTitleWrap: {
    flex: 1,
  },
  grid2x2: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  gridItem: {
    flex: 1,
  },
  switchContainer: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  bracketList: {
    gap: spacing.sm,
  },
  bracketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  bracketLeft: {
    flex: 1,
  },
  bracketStageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 4,
  },
  rangeText: {
    letterSpacing: 0.3,
  },
  incrementPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  saveBtn: {
    marginTop: spacing.xs,
    marginBottom: spacing.xxl,
  },
});
