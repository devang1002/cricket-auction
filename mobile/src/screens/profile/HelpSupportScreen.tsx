import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  AppIcon,
  ScreenContainer,
} from '../../components';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

export const HelpSupportScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();

  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const faqs = [
    {
      q: 'How does live real-time bidding work?',
      a: 'During an active auction, players enter the stage under the auctioneer hammer. Team owners can place quick bids according to predefined increment rules until the countdown timer expires and the hammer falls.',
    },
    {
      q: 'What happens if our team purse runs out?',
      a: 'If your remaining purse is insufficient to cover the next minimum bid, bidding is automatically disabled for that player to ensure financial compliance.',
    },
    {
      q: 'What is the limit on overseas players?',
      a: 'Each team can sign a maximum of 8 overseas players in their squad roster as configured in tournament rules.',
    },
    {
      q: 'How do players get approved for the auction?',
      a: 'Players submit registration forms through the portal. League administrators review their profile, assign their auction set category, and verify base prices before the draft begins.',
    },
  ];

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Help & Support"
        subtitle="Frequently Asked Questions & Contact"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        <AppText variant="h3" color={colors.textPrimary} weight="800" style={styles.sectionTitle}>
          Frequently Asked Questions
        </AppText>

        {faqs.map((faq, index) => {
          const isExpanded = expandedFaq === index;
          return (
            <AppCard
              key={index}
              variant="outlined"
              padding={spacing.md}
              style={[styles.faqCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => setExpandedFaq(isExpanded ? null : index)}
            >
              <View style={styles.faqHeader}>
                <AppText variant="subtitle1" weight="800" color={colors.textPrimary} style={styles.question}>
                  {faq.q}
                </AppText>
                <AppIcon
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={colors.textSecondary}
                />
              </View>

              {isExpanded && (
                <AppText variant="body2" color={colors.textSecondary} style={styles.answer}>
                  {faq.a}
                </AppText>
              )}
            </AppCard>
          );
        })}

        {/* Contact Support Card */}
        <AppCard variant="elevated" padding={spacing.lg} style={styles.contactCard}>
          <AppText variant="h3" weight="800" color={colors.textPrimary}>
            Need Live Assistance?
          </AppText>
          <AppText variant="body2" color={colors.textSecondary} style={styles.contactDesc}>
            Our technical support desk and league coordinators are available 24/7 during auction tournament sessions.
          </AppText>

          <View style={styles.contactRow}>
            <AppIcon name="mail" size={18} color={colors.accent} />
            <AppText variant="subtitle2" weight="700" color={colors.textPrimary}>
              support@cricketauction.com
            </AppText>
          </View>
        </AppCard>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  faqCard: {
    marginBottom: spacing.sm,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  question: {
    flex: 1,
    marginRight: spacing.sm,
  },
  answer: {
    marginTop: spacing.sm,
    lineHeight: 20,
  },
  contactCard: {
    marginTop: spacing.lg,
  },
  contactDesc: {
    marginVertical: spacing.sm,
    lineHeight: 20,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
