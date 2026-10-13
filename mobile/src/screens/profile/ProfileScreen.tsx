import React from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  AppButton,
  AppGradient,
  Badge,
  ScreenContainer,
  AppIcon,
  IconName,
  AppLogo,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';
import { USER_ROLE_LABELS } from '../../constants/cricketConstants';

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, userRole, logout } = useAuth();
  const { colors, isDark } = useTheme();

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of your account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);
  };

  interface MenuItem {
    title: string;
    subtitle?: string;
    icon: IconName;
    iconColor?: string;
    iconBg?: string;
    onPress: () => void;
  }

  interface MenuSection {
    title: string;
    items: MenuItem[];
  }

  const adminItems: MenuSection[] = (userRole === 1 || userRole === 2) ? [
    {
      title: 'ADMINISTRATION & OPERATIONS',
      items: [
        {
          title: 'Season & Tournament Operations',
          subtitle: 'Create tournaments, registration windows, season hubs',
          icon: 'trophy',
          iconColor: colors.gold,
          iconBg: colors.goldMuted,
          onPress: () => navigation.navigate('SeasonManagement'),
        },
        {
          title: 'Auctions & Queues Control',
          subtitle: 'Create auctions, generate lots & queues, sync to MatchHub',
          icon: 'gavel',
          iconColor: colors.accent,
          iconBg: colors.accentMuted,
          onPress: () => navigation.navigate('AuctionManagement'),
        },
        {
          title: 'Player Approvals Desk',
          subtitle: 'Review incoming player registrations & verify documents',
          icon: 'check-circle',
          iconColor: colors.accent,
          iconBg: colors.accentMuted,
          onPress: () => navigation.navigate('PlayerApproval'),
        },
        {
          title: 'Retentions & Contract Releases',
          subtitle: 'Manage franchise player retentions and deductions',
          icon: 'users',
          iconColor: colors.success,
          iconBg: colors.successLight,
          onPress: () => navigation.navigate('RetentionRelease'),
        },
        {
          title: 'Auction Rules Engine',
          subtitle: 'Configure bid brackets, squad limits & purse thresholds',
          icon: 'sliders',
          iconColor: colors.warning,
          iconBg: colors.warningLight,
          onPress: () => navigation.navigate('AuctionRulesConfig'),
        },
        {
          title: 'System Audit Logs',
          subtitle: 'Track bid logs, purse adjustments, and admin activities',
          icon: 'activity',
          iconColor: colors.danger,
          iconBg: colors.dangerLight,
          onPress: () => navigation.navigate('AuditLogs'),
        },
      ],
    },
  ] : [];

  const menuSections: MenuSection[] = [
    ...adminItems,
    {
      title: 'APP PREFERENCES & NETWORK',
      items: [
        {
          title: 'Settings & Appearance',
          subtitle: 'Dark Mode, Light Mode, Backend URL, sound & haptics',
          icon: 'settings',
          iconColor: colors.gold,
          iconBg: colors.goldMuted,
          onPress: () => navigation.navigate('Settings'),
        },
        {
          title: 'Auction Rules & Handbook',
          subtitle: 'Bid increments, purse rules, squad limits',
          icon: 'file-text',
          iconColor: colors.accent,
          iconBg: colors.accentMuted,
          onPress: () => navigation.navigate('RulesGuide'),
        },
      ],
    },
    {
      title: 'SUPPORT & ABOUT',
      items: [
        {
          title: 'Help & Customer Support',
          subtitle: 'FAQs, contact admin, technical troubleshooting',
          icon: 'help-circle',
          iconColor: colors.info,
          iconBg: colors.infoLight,
          onPress: () => navigation.navigate('HelpSupport'),
        },
      ],
    },
  ];

  return (
    <ScreenContainer scrollable hasTabBar={true} padding={0} backgroundColor={colors.background}>
      <AppHeader title="Profile & Account" subtitle="User Portal & Configurations" />

      <View style={styles.content}>
        {/* User Card with Gradient Hero */}
        <AppCard
          variant="gradient"
          gradient={isDark ? colors.gradientHero : ['#FFFFFF', '#F8FAFC']}
          padding={spacing.lg}
          style={styles.userCard}
        >
          <View style={styles.userRow}>
            <AppGradient
              colors={colors.gradientGold}
              borderRadius={borderRadius.round}
              style={styles.avatar}
            >
              <AppIcon name="user" size={32} color="#070C18" />
            </AppGradient>

            <View style={styles.userInfo}>
              <View style={styles.nameRow}>
                <AppText variant="h2" weight="800" color={colors.textPrimary}>
                  {user?.fullName || 'Cricket User'}
                </AppText>
              </View>

              <AppText variant="caption" color={colors.textSecondary}>
                @{user?.username || 'user'} • {user?.email || 'user@example.com'}
              </AppText>

              <View style={styles.badgeBox}>
                <Badge
                  label={USER_ROLE_LABELS[userRole] || 'Viewer'}
                  color={colors.gold}
                  bgColor={colors.goldMuted}
                  size="md"
                />
                {user?.teamName && (
                  <Badge label={user.teamName} color={colors.accent} bgColor={colors.accentMuted} size="md" />
                )}
              </View>
            </View>
          </View>
        </AppCard>

        {/* Menu Sections */}
        {menuSections.map((section) => (
          <View key={section.title} style={styles.menuSection}>
            <AppText variant="caption" color={colors.textMuted} weight="800" style={styles.sectionHeader}>
              {section.title}
            </AppText>

            {section.items.map((item) => (
              <AppCard
                key={item.title}
                variant="outlined"
                padding={spacing.md}
                style={[styles.menuItemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={item.onPress}
              >
                <View style={styles.menuItemRow}>
                  <View style={[styles.menuIconBox, { backgroundColor: item.iconBg || colors.backgroundSecondary }]}>
                    <AppIcon name={item.icon} size={20} color={item.iconColor || colors.textPrimary} />
                  </View>

                  <View style={styles.menuTextContainer}>
                    <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                      {item.title}
                    </AppText>
                    {item.subtitle && (
                      <AppText variant="caption" color={colors.textSecondary}>
                        {item.subtitle}
                      </AppText>
                    )}
                  </View>

                  <AppIcon name="chevron-right" size={20} color={colors.textSecondary} />
                </View>
              </AppCard>
            ))}
          </View>
        ))}

        {/* Logout Button */}
        <AppButton
          title="Sign Out"
          variant="danger"
          size="lg"
          onPress={handleLogout}
          leftIcon="log-out"
          style={styles.logoutBtn}
        />

        {/* App Version & Branding */}
        <View style={styles.brandingFooter}>
          <AppLogo size={42} variant="badge" />
          <AppText variant="caption" weight="800" color={colors.textPrimary} style={{ marginTop: 8 }}>
            CRICKET AUCTION
          </AppText>
          <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 2 }}>
            Version 1.0.0 • Real-time Auction & CricHeroes Platform
          </AppText>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  userCard: {
    marginBottom: spacing.lg,
    borderWidth: 1,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    ...shadows.sm,
  },
  userInfo: {
    flex: 1,
  },
  nameRow: {
    marginBottom: 2,
  },
  badgeBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  menuSection: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
    letterSpacing: 0.5,
  },
  menuItemCard: {
    marginBottom: spacing.xs,
  },
  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  menuTextContainer: {
    flex: 1,
  },
  logoutBtn: {
    marginTop: spacing.md,
  },
  brandingFooter: {
    marginTop: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
});
