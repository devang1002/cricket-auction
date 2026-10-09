import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  ScreenContainer,
} from '../../components';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';

export const RulesGuideScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();

  const rules = [
    {
      title: '1. Team Purse & Budget Limits',
      desc: 'Each franchise is allocated a default purse budget (e.g. ₹100 Crore). Every bid placed deducts from the available balance in real time upon hammer fall.',
    },
    {
      title: '2. Squad Size & Roster Composition',
      desc: 'A team must sign a minimum of 18 players and a maximum of 25 players. Squads must maintain at least 10 domestic players and at most 8 overseas international players.',
    },
    {
      title: '3. Bid Increment Brackets',
      desc: '• Up to ₹1 Cr: Increments of ₹5 Lakhs\n• ₹1 Cr to ₹5 Cr: Increments of ₹10 Lakhs\n• ₹5 Cr to ₹10 Cr: Increments of ₹25 Lakhs\n• Above ₹10 Cr: Increments of ₹50 Lakhs or ₹1 Crore',
    },
    {
      title: '4. Hammer Fall & Finalization',
      desc: 'The auctioneer controls the countdown timer. If no competing bids are received before the timer runs out, the auctioneer sounds the gavel to confirm the player as SOLD to the highest bidder.',
    },
    {
      title: '5. Unsold & Accelerated Rounds',
      desc: 'Players who receive no bids in the initial marquee/capped rounds are marked UNSOLD and may be recalled in the Accelerated Bidding Phase.',
    },
  ];

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Tournament Rules"
        subtitle="Official Cricket Auction Guidelines"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        {rules.map((rule, idx) => (
          <AppCard
            key={idx}
            variant="outlined"
            padding={spacing.lg}
            style={[styles.ruleCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <AppText variant="h3" color={colors.textPrimary} weight="800" style={styles.ruleTitle}>
              {rule.title}
            </AppText>
            <AppText variant="body2" color={colors.textSecondary} style={styles.ruleDesc}>
              {rule.desc}
            </AppText>
          </AppCard>
        ))}
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  ruleCard: {
    marginBottom: spacing.md,
  },
  ruleTitle: {
    marginBottom: spacing.xs,
  },
  ruleDesc: {
    lineHeight: 22,
  },
});
