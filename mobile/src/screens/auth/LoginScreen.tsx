import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppInput,
  AppButton,
  AppCard,
  AppGradient,
  ScreenContainer,
  AppIcon,
  AppLogo,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { UserRoleType } from '../../types';

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { login, isLoading } = useAuth();
  const { colors, isDark } = useTheme();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRoleType>(UserRoleType.Admin);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const roles = [
    { label: 'Admin', role: UserRoleType.Admin },
    { label: 'Auctioneer', role: UserRoleType.Auctioneer },
    { label: 'Team Owner', role: UserRoleType.TeamManager },
    { label: 'Viewer', role: UserRoleType.Viewer },
  ];

  const handleRoleSelect = (role: UserRoleType) => {
    setSelectedRole(role);
    setErrorMessage('');
  };

  const handleLogin = async () => {
    if (!username.trim()) {
      setErrorMessage('Please enter your username or email');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const res = await login({
        usernameOrEmail: username.trim(),
        password: password.trim(),
        roleType: selectedRole,
      });

      if (!res.success) {
        setErrorMessage(res.message || 'Invalid credentials. Please check and try again.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Login failed. Please verify API connection.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer
      scrollable
      backgroundColor={colors.background}
      contentContainerStyle={styles.container}
    >
      {/* Brand Header */}
      <View style={styles.brandContainer}>
        <AppLogo size={90} variant="full" style={styles.logoBadge} />
        <AppText variant="display" color={colors.textPrimary} weight="800" align="center">
          CRICKET AUCTION
        </AppText>
        <AppText variant="subtitle1" color={colors.gold} weight="800" align="center" style={styles.tagline}>
          PREMIER LEAGUE PRO
        </AppText>
        <AppText variant="body2" color={colors.textSecondary} align="center">
          Real-time Live Bidding & Squad Management Platform
        </AppText>
      </View>

      {/* Main Login Card */}
      <AppCard variant="elevated" padding={spacing.xl} style={styles.loginCard}>
        <AppText variant="h3" color={colors.textPrimary} weight="800" style={styles.formTitle}>
          Sign In to Portal
        </AppText>

        {/* Role Selection */}
        <AppText variant="caption" color={colors.textMuted} weight="700" style={styles.roleLabel}>
          SELECT PORTAL ROLE
        </AppText>
        <View style={styles.rolesRow}>
          {roles.map((r) => {
            const isSelected = selectedRole === r.role;
            return (
              <TouchableOpacity
                key={r.role}
                onPress={() => handleRoleSelect(r.role)}
                style={[
                  styles.roleChip,
                  {
                    backgroundColor: isSelected ? colors.goldMuted : colors.backgroundSecondary,
                    borderColor: isSelected ? colors.gold : colors.border,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  color={isSelected ? colors.gold : colors.textSecondary}
                  weight={isSelected ? '800' : '600'}
                >
                  {r.label}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Inputs */}
        <AppInput
          label="Username / Email"
          placeholder="e.g. admin or manager@csk.com"
          value={username}
          onChangeText={(text) => {
            setUsername(text);
            setErrorMessage('');
          }}
          leftIcon="user"
          autoCapitalize="none"
          required
        />

        <AppInput
          label="Password"
          placeholder="••••••••"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setErrorMessage('');
          }}
          leftIcon="lock"
          isPassword
          required
        />

        {/* Forgot Password */}
        <TouchableOpacity
          onPress={() => navigation.navigate('ForgotPassword')}
          style={styles.forgotBtn}
        >
          <AppText variant="caption" color={colors.accent} weight="700">
            Forgot Password?
          </AppText>
        </TouchableOpacity>

        {/* Error Alert */}
        {errorMessage ? (
          <View style={[styles.errorBanner, { backgroundColor: colors.dangerLight, borderColor: colors.dangerBorder, borderWidth: 1 }]}>
            <AppIcon name="alert-triangle" size={16} color={colors.danger} />
            <AppText variant="caption" color={colors.danger} weight="700" style={styles.errorText}>
              {errorMessage}
            </AppText>
          </View>
        ) : null}

        {/* Login Button with Gold Gradient */}
        <AppButton
          title="Sign In"
          variant="gold"
          size="lg"
          onPress={handleLogin}
          loading={submitting || isLoading}
          rightIcon="chevron-right"
          style={styles.signInBtn}
        />

        {/* Franchise / Player Quick Links */}
        <View style={styles.linksDivider}>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          <AppText variant="caption" color={colors.textMuted} weight="700" style={styles.dividerText}>
            OR REGISTRATION
          </AppText>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        </View>

        <View style={styles.publicActionsRow}>
          <AppButton
            title="Franchise Apply"
            variant="outline"
            size="sm"
            onPress={() => navigation.navigate('RegisterFranchise')}
            leftIcon="shield"
            style={styles.publicBtn}
          />
          <AppButton
            title="Player Sign Up"
            variant="outline"
            size="sm"
            onPress={() => navigation.navigate('PlayerRegistration')}
            leftIcon="user"
            style={styles.publicBtn}
          />
        </View>
      </AppCard>

      {/* Footer / Create Viewer Account */}
      <View style={styles.footerRow}>
        <AppText variant="body2" color={colors.textSecondary}>
          Don't have an account?{' '}
        </AppText>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <AppText variant="body2" color={colors.gold} weight="800">
            Sign Up as Viewer
          </AppText>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  logoBadge: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  tagline: {
    letterSpacing: 1.5,
    marginTop: 2,
    marginBottom: spacing.xs,
  },
  loginCard: {
    width: '100%',
    maxWidth: 420,
    marginBottom: spacing.xl,
  },
  formTitle: {
    marginBottom: spacing.md,
  },
  roleLabel: {
    marginBottom: spacing.xs,
  },
  rolesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  roleChip: {
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: spacing.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  errorText: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  signInBtn: {
    marginBottom: spacing.md,
  },
  linksDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    paddingHorizontal: spacing.sm,
  },
  publicActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  publicBtn: {
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
