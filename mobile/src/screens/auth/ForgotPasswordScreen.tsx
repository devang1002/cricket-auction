import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppInput,
  AppButton,
  AppCard,
  AppHeader,
  ScreenContainer,
  AppIcon,
} from '../../components';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { isValidEmail } from '../../utils/validation';

export const ForgotPasswordScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleReset = async () => {
    if (!email.trim() || !isValidEmail(email)) {
      setError('Please enter a valid registered email');
      return;
    }

    setLoading(true);
    setError('');

    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 1000);
  };

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Reset Password"
        subtitle="Recover your account access"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        <AppCard variant="elevated" padding={spacing.xl}>
          {submitted ? (
            <View style={styles.successContainer}>
              <View style={[styles.iconCircle, { backgroundColor: colors.successLight }]}>
                <AppIcon name="check-circle" size={40} color={colors.success} />
              </View>
              <AppText variant="h3" color={colors.textPrimary} weight="800" align="center">
                Reset Link Sent!
              </AppText>
              <AppText
                variant="body2"
                color={colors.textSecondary}
                align="center"
                style={styles.successMsg}
              >
                We have dispatched password recovery instructions to{' '}
                <AppText variant="body2" color={colors.textPrimary} weight="700">
                  {email}
                </AppText>
                . Please check your inbox.
              </AppText>
              <AppButton
                title="Back to Sign In"
                variant="gold"
                size="md"
                onPress={() => navigation.navigate('Login')}
                style={styles.backBtn}
              />
            </View>
          ) : (
            <>
              <AppText variant="body2" color={colors.textSecondary} style={styles.intro}>
                Enter the email address associated with your cricket auction account and we'll send a password recovery link.
              </AppText>

              <AppInput
                label="Registered Email"
                placeholder="e.g. manager@franchise.com"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setError('');
                }}
                leftIcon="mail"
                keyboardType="email-address"
                autoCapitalize="none"
                error={error}
                required
              />

              <AppButton
                title="Send Recovery Email"
                variant="gold"
                size="lg"
                onPress={handleReset}
                loading={loading}
                style={styles.submitBtn}
              />
            </>
          )}
        </AppCard>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
  },
  intro: {
    marginBottom: spacing.lg,
  },
  submitBtn: {
    marginTop: spacing.md,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  successMsg: {
    marginVertical: spacing.md,
    lineHeight: 22,
  },
  backBtn: {
    marginTop: spacing.md,
    width: '100%',
  },
});
