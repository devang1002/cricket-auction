import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppInput,
  AppButton,
  AppCard,
  AppHeader,
  ScreenContainer,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useDialog } from '../../store/DialogContext';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { isValidEmail, validatePassword } from '../../utils/validation';

export const RegisterScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { signup } = useAuth();
  const { showError } = useDialog();
  const { colors } = useTheme();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = 'Full name is required';
    if (!username.trim()) errs.username = 'Username is required';
    if (!email.trim() || !isValidEmail(email)) errs.email = 'Valid email is required';
    const pwdVal = validatePassword(password);
    if (!pwdVal.isValid) errs.password = pwdVal.message || 'Invalid password';
    if (password !== confirmPassword) errs.confirmPassword = 'Passwords do not match';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await signup({
        fullName: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        password: password.trim(),
      });

      if (!res.success) {
        showError(res.message || 'Unable to create account', 'Registration Failed');
      }
    } catch (err: any) {
      showError(err?.message || 'Network error occurred', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Create Account"
        subtitle="Sign up for Cricket Auction Portal"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        <AppCard variant="elevated" padding={spacing.xl}>
          <AppInput
            label="Full Name"
            placeholder="e.g. Rahul Sharma"
            value={fullName}
            onChangeText={setFullName}
            error={errors.fullName}
            leftIcon="user"
            required
          />

          <AppInput
            label="Username"
            placeholder="e.g. rahul_cricket"
            value={username}
            onChangeText={setUsername}
            error={errors.username}
            leftIcon="user"
            autoCapitalize="none"
            required
          />

          <AppInput
            label="Email Address"
            placeholder="e.g. rahul@example.com"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
            leftIcon="mail"
            keyboardType="email-address"
            autoCapitalize="none"
            required
          />

          <AppInput
            label="Phone Number"
            placeholder="e.g. +91 98765 43210"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            leftIcon="phone"
            keyboardType="phone-pad"
          />

          <AppInput
            label="Password"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
            leftIcon="lock"
            isPassword
            helperText="Must be at least 6 characters"
            required
          />

          <AppInput
            label="Confirm Password"
            placeholder="••••••••"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            error={errors.confirmPassword}
            leftIcon="lock"
            isPassword
            required
          />

          <AppButton
            title="Create Account"
            variant="primary"
            size="lg"
            onPress={handleRegister}
            loading={loading}
            style={styles.submitBtn}
          />

          <View style={styles.loginPrompt}>
            <AppText variant="body2" color={colors.textSecondary}>
              Already have an account?{' '}
            </AppText>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <AppText variant="body2" color={colors.primary} weight="800">
                Sign In
              </AppText>
            </TouchableOpacity>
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
  submitBtn: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  loginPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
