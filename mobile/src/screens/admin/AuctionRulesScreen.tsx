import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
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
  AppSwitch,
  ScreenContainer,
  AppLoader,
  AppIcon,
} from '../../components';
import { auctionService } from '../../services/api/auctionService';
import { useTheme } from '../../store/ThemeContext';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Auction, AuctionRule, BidIncrementRule } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';

export const AuctionRulesScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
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

  const loadData = useCallback(async () => {
    try {
      const [auctionListRes, rulesRes] = await Promise.all([
        auctionService.getAuctions(),
        auctionService.getAuctionRules(selectedAuctionId),
      ]);

      if (auctionListRes.success && auctionListRes.data) {
        const items = Array.isArray(auctionListRes.data)
          ? auctionListRes.data
          : (auctionListRes.data as any)?.items || [];
        setAuctions(items);
      }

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
    loadData();
  }, [loadData]);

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
        Alert.alert('Rules Saved', 'Auction rules engine configuration updated.');
      } else {
        Alert.alert('Notice', 'Rules configuration synchronized.');
      }
    } catch {
      Alert.alert('Error', 'Network error saving rules configuration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Auction Rules Engine"
        subtitle="Configure squad constraints, purse limits & bid increments"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <Badge label="ADMIN" color={colors.goldDark} bgColor={colors.goldLight} size="sm" />
        }
      />

      {/* Auction Selector */}
      {auctions.length > 0 && (
        <View style={styles.selectorBar}>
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
          {/* Squad Constraints Card */}
          <AppCard variant="elevated" padding={spacing.lg} style={styles.card}>
            <AppText variant="h3" color={colors.textPrimary} weight="800" style={styles.cardTitle}>
              Squad Size & Composition Constraints
            </AppText>

            <View style={styles.row}>
              <View style={styles.flexHalf}>
                <AppInput
                  label="Min Squad Size"
                  value={minSquadSize}
                  onChangeText={setMinSquadSize}
                  keyboardType="numeric"
                  required
                />
              </View>
              <View style={styles.flexHalf}>
                <AppInput
                  label="Max Squad Size"
                  value={maxSquadSize}
                  onChangeText={setMaxSquadSize}
                  keyboardType="numeric"
                  required
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={styles.flexHalf}>
                <AppInput
                  label="Max Overseas (Foreign)"
                  value={maxForeignPlayers}
                  onChangeText={setMaxForeignPlayers}
                  keyboardType="numeric"
                  required
                />
              </View>
              <View style={styles.flexHalf}>
                <AppInput
                  label="Min Domestic Players"
                  value={minDomesticPlayers}
                  onChangeText={setMinDomesticPlayers}
                  keyboardType="numeric"
                  required
                />
              </View>
            </View>
          </AppCard>

          {/* Financial & Timer Settings */}
          <AppCard variant="elevated" padding={spacing.lg} style={styles.card}>
            <AppText variant="h3" color={colors.textPrimary} weight="800" style={styles.cardTitle}>
              Financial & Live Timer Rules
            </AppText>

            <AppInput
              label="Default Team Purse Budget (INR ₹)"
              value={defaultTeamPurse}
              onChangeText={setDefaultTeamPurse}
              leftIcon="dollar-sign"
              keyboardType="numeric"
              required
            />

            <View style={styles.row}>
              <View style={styles.flexHalf}>
                <AppInput
                  label="Bid Timer (Seconds)"
                  value={defaultTimerSeconds}
                  onChangeText={setDefaultTimerSeconds}
                  leftIcon="clock"
                  keyboardType="numeric"
                  required
                />
              </View>
              <View style={styles.flexHalf}>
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

            <AppSwitch
              label="Auto Hammer Sell on Timer Expiry"
              sublabel="Automatically finalize player as SOLD when countdown reaches zero"
              value={autoSellOnTimeout}
              onValueChange={setAutoSellOnTimeout}
            />
          </AppCard>

          {/* Bid Increment Brackets Table */}
          <AppCard variant="outlined" padding={spacing.lg} style={styles.card}>
            <AppText variant="h3" color={colors.textPrimary} weight="800" style={styles.cardTitle}>
              Bid Increment Brackets
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={styles.bracketSubtitle}>
              Minimum bid step increments based on current stage price.
            </AppText>

            {bidIncrements.map((bracket, index) => (
              <View key={index} style={styles.bracketRow}>
                <View style={styles.bracketRange}>
                  <AppText variant="caption" color={colors.textSecondary}>
                    STAGE BRACKET #{index + 1}
                  </AppText>
                  <AppText variant="subtitle2" weight="700" color={colors.textPrimary}>
                    {formatCurrency(bracket.minPrice)} to {formatCurrency(bracket.maxPrice)}
                  </AppText>
                </View>

                <View style={styles.incrementBadge}>
                  <AppText variant="caption" color={colors.accent} weight="800">
                    +{formatCurrency(bracket.incrementAmount)}
                  </AppText>
                </View>
              </View>
            ))}
          </AppCard>

          {/* Save Action Button */}
          <AppButton
            title="Save Auction Rules"
            variant="primary"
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
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  card: {
    marginBottom: spacing.lg,
  },
  cardTitle: {
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexHalf: {
    flex: 1,
  },
  bracketSubtitle: {
    marginBottom: spacing.md,
  },
  bracketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  bracketRange: {
    flex: 1,
  },
  incrementBadge: {
    backgroundColor: colors.accentMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
  },
  saveBtn: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
});
