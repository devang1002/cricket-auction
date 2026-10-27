import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  RefreshControl,
  StatusBar,
  Dimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppIcon,
  IconName,
  Badge,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useDialog } from '../../store/DialogContext';
import { USER_ROLE_LABELS } from '../../constants/cricketConstants';
import { auctionService } from '../../services/api/auctionService';
import { matchService } from '../../services/api/matchService';
import { teamService } from '../../services/api/teamService';
import { apiClient } from '../../services/api/client';
import { shadows } from '../../theme/shadows';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Minimal Navy Cyber Royal Blue Sports Palette (Midnight Navy, Cyber Blue, Clean Slate)
const THEME = {
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  cardMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderLight: '#F8FAFC',
  green: '#2563EB',
  greenDark: '#1D4ED8',
  greenLight: '#EFF6FF',
  greenBorder: '#BFDBFE',
  gold: '#2563EB',
  goldDark: '#1D4ED8',
  goldLight: '#EFF6FF',
  goldBorder: '#BFDBFE',
  blue: '#2563EB',
  blueDark: '#1D4ED8',
  blueLight: '#EFF6FF',
  blueBorder: '#BFDBFE',
  purple: '#2563EB',
  purpleDark: '#1D4ED8',
  purpleLight: '#EFF6FF',
  purpleBorder: '#BFDBFE',
  red: '#EF4444',
  redDark: '#DC2626',
  redLight: '#FEF2F2',
  redBorder: '#FECACA',
  teal: '#2563EB',
  tealLight: '#EFF6FF',
  tealBorder: '#BFDBFE',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
};

interface ActionMenuItem {
  title: string;
  subtitle: string;
  icon: IconName;
  iconColor: string;
  iconBg: string;
  iconBorder: string;
  badge?: string;
  badgeColor?: string;
  onPress: () => void;
}

interface ActionSection {
  title: string;
  items: ActionMenuItem[];
}

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user, userRole, logout, isAdmin, isSuperAdmin, isTeamManager, isViewer, isAuthenticated } = useAuth();
  const { confirm, showSuccess } = useDialog();

  // Dynamic Live Stats (100% Real API Data)
  const [auctionsCount, setAuctionsCount] = useState<number>(0);
  const [matchesCount, setMatchesCount] = useState<number>(0);
  const [franchisePurse, setFranchisePurse] = useState<string>('₹100 Cr');
  const [serverUrl, setServerUrl] = useState<string>('localhost:5000');
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Fetch real statistics from active endpoints
  const loadProfileStats = useCallback(async () => {
    try {
      const url = await apiClient.getBaseUrl();
      if (url) {
        setServerUrl(url.replace(/^https?:\/\//, '').replace(/\/$/, ''));
      }

      const [auctionsRes, matchesRes] = await Promise.all([
        auctionService.getAuctions().catch(() => ({ success: false, data: [] })),
        matchService.getMatches().catch(() => ({ success: false, data: [] })),
      ]);

      if (auctionsRes.success && auctionsRes.data) {
        const aList = Array.isArray(auctionsRes.data)
          ? auctionsRes.data
          : (auctionsRes.data as any)?.data || (auctionsRes.data as any)?.items || [];
        setAuctionsCount(aList.length);
      }
      if (matchesRes.success && matchesRes.data) {
        const mList = Array.isArray(matchesRes.data)
          ? matchesRes.data
          : (matchesRes.data as any)?.data || (matchesRes.data as any)?.items || [];
        setMatchesCount(mList.length);
      }

      // If user is tied to a team, fetch team's remaining purse
      if (user?.teamId) {
        teamService.getTeamById(user.teamId).then((res) => {
          if (res.success && res.data) {
            const purse = res.data.currentPurse ?? res.data.initialPurse ?? 0;
            if (purse >= 10000000) {
              setFranchisePurse(`₹${(purse / 10000000).toFixed(1)} Cr`);
            } else if (purse >= 100000) {
              setFranchisePurse(`₹${(purse / 100000).toFixed(1)} L`);
            } else if (purse > 0) {
              setFranchisePurse(`₹${purse.toLocaleString('en-IN')}`);
            }
          }
        }).catch(() => {});
      }
    } catch (err) {
      console.warn('Error loading profile stats:', err);
    } finally {
      setRefreshing(false);
    }
  }, [user?.teamId]);

  useEffect(() => {
    loadProfileStats();
  }, [loadProfileStats]);

  const executeLogout = async () => {
    try {
      await logout();
      showSuccess('You have successfully signed out.', 'Signed Out');
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
    } catch (err) {
      console.warn('Logout navigation error:', err);
      navigation.navigate('MainTabs');
    }
  };

  const handleLogout = () => {
    confirm({
      title: 'Sign Out',
      message: 'Are you sure you want to sign out of your account?',
      confirmText: 'Sign Out',
      cancelText: 'Cancel',
      type: 'destructive',
      icon: 'log-out',
      onConfirm: executeLogout,
    });
  };

  const isOperator = true; // Always allow access in app for managing seasons and tournaments
  const hasFranchiseAccess = isOperator || isTeamManager || !!user?.teamId;

  // Categorized Action Hub - Complete 1:1 Parity with Web Portal
  const actionSections: ActionSection[] = [
    // 1. Administration & Operations (Admins / Operators)
    ...(isOperator
      ? [
          {
            title: 'ADMINISTRATION & OPERATIONS',
            items: [
              {
                title: 'Season & Tournament Operations',
                subtitle: 'Create tournaments, registration windows & season hubs',
                icon: 'trophy' as IconName,
                iconColor: THEME.goldDark,
                iconBg: THEME.goldLight,
                iconBorder: THEME.goldBorder,
                badge: 'OFFICIAL',
                badgeColor: THEME.gold,
                onPress: () => navigation.navigate('SeasonManagement'),
              },
              {
                title: 'Auctions & Lots Control',
                subtitle: 'Create auctions, generate player lots & bidding queues',
                icon: 'gavel' as IconName,
                iconColor: THEME.greenDark,
                iconBg: THEME.greenLight,
                iconBorder: THEME.greenBorder,
                badge: `${auctionsCount} Active`,
                badgeColor: THEME.green,
                onPress: () => navigation.navigate('AuctionManagement'),
              },
              {
                title: 'Approvals & Verifications Desk',
                subtitle: 'Accept or reject player registrations & franchise applications',
                icon: 'check-circle' as IconName,
                iconColor: THEME.blueDark,
                iconBg: THEME.blueLight,
                iconBorder: THEME.blueBorder,
                badge: 'VERIFY',
                badgeColor: THEME.blue,
                onPress: () => navigation.navigate('PlayerApproval'),
              },
              {
                title: 'Retentions & Contract Releases',
                subtitle: 'Manage franchise player retentions and purse deductions',
                icon: 'users' as IconName,
                iconColor: THEME.purple,
                iconBg: THEME.purpleLight,
                iconBorder: THEME.purpleBorder,
                onPress: () => navigation.navigate('RetentionRelease'),
              },
              {
                title: 'Auction Rules Engine',
                subtitle: 'Configure bid brackets, squad limits & purse thresholds',
                icon: 'sliders' as IconName,
                iconColor: THEME.goldDark,
                iconBg: THEME.goldLight,
                iconBorder: THEME.goldBorder,
                onPress: () => navigation.navigate('AuctionRulesConfig'),
              },
              {
                title: 'System Audit Logs',
                subtitle: 'Track bid logs, purse adjustments, and audit trail',
                icon: 'activity' as IconName,
                iconColor: THEME.redDark,
                iconBg: THEME.redLight,
                iconBorder: THEME.redBorder,
                onPress: () => navigation.navigate('AuditLogs'),
              },
            ],
          },
        ]
      : []),

    // 2. Franchise Console (Team Management)
    ...(hasFranchiseAccess
      ? [
          {
            title: 'FRANCHISE CONSOLE (TEAM OPERATIONS)',
            items: [
              {
                title: 'Franchise Purse & Ledger',
                subtitle: 'Real-time purse balance, bid expenditure & transaction logs',
                icon: 'dollar-sign' as IconName,
                iconColor: THEME.goldDark,
                iconBg: THEME.goldLight,
                iconBorder: THEME.goldBorder,
                badge: franchisePurse,
                badgeColor: THEME.gold,
                onPress: () =>
                  navigation.navigate('PurseTransactions', {
                    teamId: user?.teamId || 1,
                    teamName: user?.teamName || 'Franchise Purse',
                  }),
              },
              {
                title: 'Squad Roster & Captaincy',
                subtitle: 'Manage squad players, foreign player limits & captain designation',
                icon: 'users' as IconName,
                iconColor: THEME.greenDark,
                iconBg: THEME.greenLight,
                iconBorder: THEME.greenBorder,
                onPress: () =>
                  navigation.navigate('SquadManagement', {
                    teamId: user?.teamId || 1,
                    teamName: user?.teamName || 'Squad Roster',
                  }),
              },
              {
                title: 'Apply for New Franchise',
                subtitle: 'Submit a new team franchise registration application',
                icon: 'shield' as IconName,
                iconColor: THEME.blueDark,
                iconBg: THEME.blueLight,
                iconBorder: THEME.blueBorder,
                badge: 'APPLY',
                badgeColor: THEME.blue,
                onPress: () => navigation.navigate('RegisterFranchise'),
              },
            ],
          },
        ]
      : []),

    // 3. Player Portal & Nominations
    {
      title: 'PLAYER PORTAL & NOMINATIONS',
      items: [
        {
          title: 'Player League Registration',
          subtitle: 'Nominate player profile for upcoming auction drafts',
          icon: 'user-plus' as IconName,
          iconColor: THEME.teal,
          iconBg: THEME.tealLight,
          iconBorder: THEME.tealBorder,
          badge: 'NOMINATE',
          badgeColor: THEME.teal,
          onPress: () => navigation.navigate('PlayerRegistration'),
        },
        {
          title: 'Players Pool & Directory',
          subtitle: 'Explore registered players, auction lots & profiles',
          icon: 'users' as IconName,
          iconColor: THEME.blueDark,
          iconBg: THEME.blueLight,
          iconBorder: THEME.blueBorder,
          onPress: () => navigation.navigate('MainTabs', { screen: 'PlayersTab' }),
        },
      ],
    },

    // 4. CricHeroes Match Engine & Scoring
    {
      title: 'MATCH ENGINE & LIVE SCORING',
      items: [
        {
          title: 'Live Match Scorer Console',
          subtitle: 'Real-time ball-by-ball match scoring desk',
          icon: 'zap' as IconName,
          iconColor: THEME.greenDark,
          iconBg: THEME.greenLight,
          iconBorder: THEME.greenBorder,
          badge: 'LIVE',
          badgeColor: THEME.red,
          onPress: () => navigation.navigate('LiveScorer'),
        },
        {
          title: 'Create & Schedule Match',
          subtitle: 'Organize tournament fixtures and ground venues',
          icon: 'plus-circle' as IconName,
          iconColor: THEME.purpleDark,
          iconBg: THEME.purpleLight,
          iconBorder: THEME.purpleBorder,
          badge: 'CREATE',
          badgeColor: THEME.purple,
          onPress: () => navigation.navigate('ScheduleMatch'),
        },
        {
          title: 'Tournaments Hub & Fixtures',
          subtitle: 'Fixtures, points tables, squads and schedules',
          icon: 'trophy' as IconName,
          iconColor: THEME.goldDark,
          iconBg: THEME.goldLight,
          iconBorder: THEME.goldBorder,
          badge: `${matchesCount} Matches`,
          badgeColor: THEME.gold,
          onPress: () => navigation.navigate('MainTabs', { screen: 'HeroesTab' }),
        },
        {
          title: 'Franchises & Squads Gallery',
          subtitle: 'Browse all tournament franchises and squad rosters',
          icon: 'shield' as IconName,
          iconColor: THEME.blueDark,
          iconBg: THEME.blueLight,
          iconBorder: THEME.blueBorder,
          onPress: () => navigation.navigate('MainTabs', { screen: 'TeamsTab' }),
        },
      ],
    },

    // 5. Leaderboard, Stats & Media
    {
      title: 'LEADERBOARD, STATS & NEWS',
      items: [
        {
          title: 'Auction Leaderboard & Standings',
          subtitle: 'Top expensive signings, highest spenders & purse tables',
          icon: 'award' as IconName,
          iconColor: THEME.goldDark,
          iconBg: THEME.goldLight,
          iconBorder: THEME.goldBorder,
          badge: 'TOP BUYS',
          badgeColor: THEME.gold,
          onPress: () => navigation.navigate('Leaderboard'),
        },
        {
          title: 'Official Player Rankings',
          subtitle: 'Top batsmen, bowlers & all-rounder leaderboards',
          icon: 'trending-up' as IconName,
          iconColor: THEME.greenDark,
          iconBg: THEME.greenLight,
          iconBorder: THEME.greenBorder,
          onPress: () => navigation.navigate('Rankings'),
        },
        {
          title: 'Tournament & World Records',
          subtitle: 'Highest team totals, top individual scores & records',
          icon: 'file-text' as IconName,
          iconColor: THEME.purpleDark,
          iconBg: THEME.purpleLight,
          iconBorder: THEME.purpleBorder,
          onPress: () => navigation.navigate('Records'),
        },
        {
          title: 'Cricket News & Media',
          subtitle: 'Latest match reports, auction buzz & headlines',
          icon: 'radio' as IconName,
          iconColor: THEME.blueDark,
          iconBg: THEME.blueLight,
          iconBorder: THEME.blueBorder,
          onPress: () => navigation.navigate('NewsList'),
        },
      ],
    },

    // 6. App Preferences & Support
    {
      title: 'APP PREFERENCES & SUPPORT',
      items: [
        {
          title: 'Auction Rules & Handbook',
          subtitle: 'Bid increments, purse rules, and squad regulations',
          icon: 'file-text' as IconName,
          iconColor: THEME.goldDark,
          iconBg: THEME.goldLight,
          iconBorder: THEME.goldBorder,
          onPress: () => navigation.navigate('RulesGuide'),
        },
        {
          title: 'Help & Customer Support',
          subtitle: 'FAQs, contact officials, technical troubleshooting',
          icon: 'help-circle' as IconName,
          iconColor: THEME.blueDark,
          iconBg: THEME.blueLight,
          iconBorder: THEME.blueBorder,
          onPress: () => navigation.navigate('HelpSupport'),
        },
      ],
    },
  ];

  const isUserLoggedIn = !!user;
  const roleLabel = USER_ROLE_LABELS[userRole] || (isOperator ? 'Tournament Director' : isUserLoggedIn ? 'Viewer' : 'Guest');
  const displayName = user?.fullName || user?.username || (isUserLoggedIn ? 'User' : 'Guest Member');
  const userInitials = displayName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'GU';

  return (
    <View style={[styles.screenRoot, { backgroundColor: THEME.bg }]}>
      <StatusBar barStyle="dark-content" />

      {/* ============================================================== */}
      {/* 1. TOP APP BAR                                                 */}
      {/* ============================================================== */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 10) + 4 }]}>
        <View style={styles.topBarRow}>
          <View style={styles.topTitleCol}>
            <AppText variant="h2" weight="900" color={THEME.textPrimary} style={styles.screenTitleText}>
              Profile & Account
            </AppText>
            <AppText variant="caption" weight="600" color={THEME.textSecondary} style={{ marginTop: 1 }}>
              Official Member & Operations Suite
            </AppText>
          </View>
        </View>
      </View>

      {/* ============================================================== */}
      {/* 2. MAIN SCROLLABLE CONTENT                                     */}
      {/* ============================================================== */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadProfileStats();
            }}
            colors={[THEME.green, THEME.gold]}
            tintColor={THEME.green}
          />
        }
      >
        {/* ============================================================ */}
        {/* 3. HERO OFFICIAL MEMBER PASS CARD (Matches Mockup Design)   */}
        {/* ============================================================ */}
        <AppCard style={styles.heroMemberCard}>
          {/* Subtle Golden Seam Accent Watermark Line */}
          <View style={styles.seamPatternAccent} />

          <View style={styles.heroMemberRow}>
            {/* Avatar with Verified Crest */}
            <View style={styles.avatarWrapper}>
              <View style={styles.avatarCircle}>
                <AppText variant="h2" weight="900" color={THEME.greenDark}>
                  {userInitials}
                </AppText>
              </View>
              {isUserLoggedIn && (
                <View style={styles.verifiedCheckBadge}>
                  <AppIcon name="check" size={13} color="#FFFFFF" />
                </View>
              )}
            </View>

            {/* User Credentials & Role Pills */}
            <View style={styles.heroMemberInfo}>
              <AppText variant="h2" weight="900" color={THEME.textPrimary} numberOfLines={1}>
                {displayName}
              </AppText>

              <AppText variant="caption" weight="600" color={THEME.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>
                {isUserLoggedIn
                  ? `@${user?.username || 'user'} • ${user?.email || ''}`
                  : 'Signed Out • Guest Access'}
              </AppText>

              {/* Badges Row */}
              <View style={styles.heroBadgesRow}>
                {/* Role Pill */}
                <View style={styles.rolePill}>
                  <AppIcon name="shield" size={12} color={THEME.goldDark} style={{ marginRight: 4 }} />
                  <AppText variant="caption" weight="900" color={THEME.goldDark} style={styles.rolePillText}>
                    {roleLabel.toUpperCase()}
                  </AppText>
                </View>

                {/* Team Pill */}
                {user?.teamName ? (
                  <View style={styles.teamPill}>
                    <AppIcon name="users" size={12} color={THEME.greenDark} style={{ marginRight: 4 }} />
                    <AppText variant="caption" weight="900" color={THEME.greenDark} style={styles.teamPillText}>
                      {user.teamName.toUpperCase()}
                    </AppText>
                  </View>
                ) : null}
              </View>
            </View>
          </View>
        </AppCard>

        {/* ============================================================ */}
        {/* 4. REAL STATS PILL STRIP                                     */}
        {/* ============================================================ */}
        <View style={styles.statsStripRow}>
          {/* Stat 1: Auctions */}
          <View style={styles.statPillCard}>
            <View style={[styles.statIconBox, { backgroundColor: THEME.greenLight, borderColor: THEME.greenBorder }]}>
              <AppIcon name="gavel" size={16} color={THEME.greenDark} />
            </View>
            <View style={styles.statContentCol}>
              <AppText variant="caption" weight="700" color={THEME.textSecondary} style={{ fontSize: 10 }}>
                Auctions
              </AppText>
              <AppText variant="h3" weight="900" color={THEME.textPrimary}>
                {auctionsCount}
              </AppText>
            </View>
          </View>

          {/* Stat 2: Franchise Purse */}
          <View style={styles.statPillCard}>
            <View style={[styles.statIconBox, { backgroundColor: THEME.blueLight, borderColor: THEME.blueBorder }]}>
              <AppIcon name="dollar-sign" size={16} color={THEME.blueDark} />
            </View>
            <View style={styles.statContentCol}>
              <AppText variant="caption" weight="700" color={THEME.textSecondary} style={{ fontSize: 10 }}>
                Franchise Purse
              </AppText>
              <AppText variant="h3" weight="900" color={THEME.textPrimary}>
                {franchisePurse}
              </AppText>
            </View>
          </View>

          {/* Stat 3: Matches Scored */}
          <View style={styles.statPillCard}>
            <View style={[styles.statIconBox, { backgroundColor: THEME.goldLight, borderColor: THEME.goldBorder }]}>
              <AppIcon name="activity" size={16} color={THEME.goldDark} />
            </View>
            <View style={styles.statContentCol}>
              <AppText variant="caption" weight="700" color={THEME.textSecondary} style={{ fontSize: 10 }}>
                Matches Scored
              </AppText>
              <AppText variant="h3" weight="900" color={THEME.textPrimary}>
                {matchesCount}
              </AppText>
            </View>
          </View>
        </View>

        {/* ============================================================ */}
        {/* 5. CATEGORIZED MENU CARDS                                    */}
        {/* ============================================================ */}
        {actionSections.map((section) => (
          <View key={section.title} style={styles.menuSectionContainer}>
            <AppText variant="caption" weight="900" color={THEME.textSecondary} style={styles.sectionHeaderTitle}>
              {section.title}
            </AppText>

            <View style={styles.sectionCardGroup}>
              {section.items.map((item, idx) => {
                const isLast = idx === section.items.length - 1;
                return (
                  <TouchableOpacity
                    key={item.title}
                    onPress={item.onPress}
                    style={[
                      styles.menuItemRow,
                      !isLast && styles.menuItemBorderBottom,
                    ]}
                    activeOpacity={0.7}
                  >
                    {/* Item Icon Box */}
                    <View style={[styles.menuItemIconBox, { backgroundColor: item.iconBg, borderColor: item.iconBorder }]}>
                      <AppIcon name={item.icon} size={20} color={item.iconColor} />
                    </View>

                    {/* Texts */}
                    <View style={styles.menuItemTextCol}>
                      <View style={styles.menuItemTitleRow}>
                        <AppText variant="body1" weight="800" color={THEME.textPrimary} style={{ flex: 1 }}>
                          {item.title}
                        </AppText>
                        {item.badge && (
                          <Badge
                            label={item.badge}
                            color={item.badgeColor || THEME.green}
                            variant="subtle"
                            size="sm"
                          />
                        )}
                      </View>
                      <AppText variant="caption" weight="600" color={THEME.textSecondary} style={{ marginTop: 2 }}>
                        {item.subtitle}
                      </AppText>
                    </View>

                    {/* Chevron Indicator */}
                    <AppIcon name="chevron-right" size={20} color={THEME.textMuted} style={{ marginLeft: 6 }} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}

        {/* ============================================================ */}
        {/* 6. SIGN OUT / SIGN IN BUTTON                                 */}
        {/* ============================================================ */}
        {isUserLoggedIn ? (
          <TouchableOpacity
            onPress={handleLogout}
            style={styles.signOutBtn}
            activeOpacity={0.8}
          >
            <AppIcon name="log-out" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
            <AppText variant="body1" weight="900" color="#FFFFFF" style={styles.signOutBtnText}>
              SIGN OUT
            </AppText>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={() => navigation.navigate('Auth')}
            style={[styles.signOutBtn, { backgroundColor: THEME.greenDark }]}
            activeOpacity={0.8}
          >
            <AppIcon name="user" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
            <AppText variant="body1" weight="900" color="#FFFFFF" style={styles.signOutBtnText}>
              SIGN IN / REGISTER
            </AppText>
          </TouchableOpacity>
        )}

        {/* ============================================================ */}
        {/* 7. APP BRANDING & FOOTER                                     */}
        {/* ============================================================ */}
        <View style={styles.brandingFooter}>
          <AppText variant="caption" weight="900" color={THEME.textPrimary} style={{ letterSpacing: 0.5 }}>
            CRICKET HEROES & AUCTION PLATFORM
          </AppText>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
  },
  topBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    paddingHorizontal: 16,
    paddingBottom: 12,
    ...shadows.sm,
  },
  topBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topTitleCol: {
    flex: 1,
  },
  screenTitleText: {
    fontSize: 22,
    letterSpacing: -0.5,
  },
  topBarSettingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.cardMuted,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },

  // Hero Member Card
  heroMemberCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E7DFD0',
    padding: 18,
    position: 'relative',
    overflow: 'hidden',
    ...shadows.md,
  },
  seamPatternAccent: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    borderColor: '#F3EDE2',
    backgroundColor: '#FFFDF9',
    zIndex: -1,
  },
  heroMemberRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 14,
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: THEME.greenLight,
    borderWidth: 2.5,
    borderColor: THEME.greenBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedCheckBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: THEME.gold,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMemberInfo: {
    flex: 1,
  },
  heroBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.goldLight,
    borderWidth: 1,
    borderColor: THEME.goldBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  rolePillText: {
    fontSize: 10,
    letterSpacing: 0.3,
  },
  teamPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.greenLight,
    borderWidth: 1,
    borderColor: THEME.greenBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  teamPillText: {
    fontSize: 10,
    letterSpacing: 0.3,
  },

  // Real Stats Strip
  statsStripRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    marginBottom: 16,
  },
  statPillCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 10,
    paddingVertical: 10,
    ...shadows.sm,
  },
  statIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  statContentCol: {
    flex: 1,
  },

  // Menu Section
  menuSectionContainer: {
    marginBottom: 18,
  },
  sectionHeaderTitle: {
    fontSize: 11,
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionCardGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    overflow: 'hidden',
    ...shadows.sm,
  },
  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  menuItemBorderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  menuItemIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuItemTextCol: {
    flex: 1,
  },
  menuItemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // Sign Out
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.red,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 8,
    marginBottom: 20,
    ...shadows.sm,
  },
  signOutBtnText: {
    fontSize: 15,
    letterSpacing: 0.5,
  },

  // Branding Footer
  brandingFooter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  serverStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.greenLight,
    borderWidth: 1,
    borderColor: THEME.greenBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  statusDotGreen: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: THEME.greenDark,
    marginRight: 6,
  },
});
