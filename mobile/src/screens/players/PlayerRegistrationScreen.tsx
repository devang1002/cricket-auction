import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, ScrollView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppInput,
  AppButton,
  AppCard,
  AppHeader,
  AppDropdown,
  AppSwitch,
  ScreenContainer,
  AppIcon,
} from '../../components';
import { playerService } from '../../services/api/playerService';
import { seasonService } from '../../services/api/seasonService';
import { useTheme } from '../../store/ThemeContext';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Season, PlayerType, BattingStyle, BowlingStyle } from '../../types';
import { isValidEmail } from '../../utils/validation';

export const PlayerRegistrationScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();

  const [seasons, setSeasons] = useState<Season[]>([]);
  const [seasonId, setSeasonId] = useState<number>(route.params?.seasonId || 1);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [nationality, setNationality] = useState('India');
  const [playerType, setPlayerType] = useState<number>(PlayerType.Batsman);
  const [battingStyle, setBattingStyle] = useState<number>(BattingStyle.RightHand);
  const [bowlingStyle, setBowlingStyle] = useState<number>(BowlingStyle.RightArmMedium);
  const [isWicketKeeper, setIsWicketKeeper] = useState<boolean>(false);
  const [basePrice, setBasePrice] = useState('200000');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadSeasons();
  }, []);

  const loadSeasons = async () => {
    try {
      const res = await seasonService.getSeasons();
      if (res.success && res.data && res.data.length > 0) {
        setSeasons(res.data);
        if (!seasonId) setSeasonId(res.data[0].id);
      }
    } catch {
      // Fallback
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!firstName.trim()) errs.firstName = 'First name is required';
    if (!lastName.trim()) errs.lastName = 'Last name is required';
    if (!email.trim() || !isValidEmail(email)) errs.email = 'Valid email is required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await playerService.registerPlayer({
        seasonId,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        displayName: (displayName || `${firstName} ${lastName}`).trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        nationality: nationality.trim(),
        playerType,
        battingStyle,
        bowlingStyle,
        isWicketKeeper,
        basePrice: parseInt(basePrice, 10) || 200000,
      });

      if (res.success) {
        setSubmitted(true);
      } else {
        Alert.alert('Registration Error', res.message || 'Failed to submit player registration');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const playerTypeOptions = [
    { label: 'Batsman', value: PlayerType.Batsman },
    { label: 'Bowler', value: PlayerType.Bowler },
    { label: 'All-Rounder', value: PlayerType.AllRounder },
    { label: 'Wicket Keeper', value: PlayerType.WicketKeeper },
  ];

  const battingOptions = [
    { label: 'Right Hand Bat', value: BattingStyle.RightHand },
    { label: 'Left Hand Bat', value: BattingStyle.LeftHand },
  ];

  const bowlingOptions = [
    { label: 'Right Arm Fast', value: BowlingStyle.RightArmFast },
    { label: 'Left Arm Fast', value: BowlingStyle.LeftArmFast },
    { label: 'Right Arm Medium', value: BowlingStyle.RightArmMedium },
    { label: 'Left Arm Medium', value: BowlingStyle.LeftArmMedium },
    { label: 'Right Arm Spin', value: BowlingStyle.RightArmSpin },
    { label: 'Left Arm Spin', value: BowlingStyle.LeftArmSpin },
    { label: 'None', value: BowlingStyle.None },
  ];

  return (
    <ScreenContainer scrollable padding={0}>
      <AppHeader
        title="Player Registration"
        subtitle="Register for upcoming Cricket League Auction"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        <AppCard variant="elevated" padding={spacing.xl}>
          {submitted ? (
            <View style={styles.successBox}>
              <View style={styles.successIconCircle}>
                <AppIcon name="check-circle" size={44} color={colors.success} />
              </View>
              <AppText variant="h2" color={colors.textPrimary} weight="800" align="center">
                Registration Submitted!
              </AppText>
              <AppText variant="body2" color={colors.textSecondary} align="center" style={styles.successText}>
                Your player application for{' '}
                <AppText variant="body2" weight="700">
                  {displayName || `${firstName} ${lastName}`}
                </AppText>{' '}
                has been submitted for auction set assignment and admin verification.
              </AppText>
              <AppButton
                title="Done"
                variant="primary"
                size="md"
                onPress={() => navigation.goBack()}
                style={styles.doneBtn}
              />
            </View>
          ) : (
            <>
              {seasons.length > 0 && (
                <AppDropdown
                  label="Target Season"
                  options={seasons.map((s) => ({ label: `${s.name} (${s.code})`, value: s.id }))}
                  selectedValue={seasonId}
                  onSelect={(v) => setSeasonId(v as number)}
                  required
                />
              )}

              <View style={styles.row}>
                <View style={styles.flexHalf}>
                  <AppInput
                    label="First Name"
                    placeholder="e.g. Rohit"
                    value={firstName}
                    onChangeText={setFirstName}
                    error={errors.firstName}
                    required
                  />
                </View>
                <View style={styles.flexHalf}>
                  <AppInput
                    label="Last Name"
                    placeholder="e.g. Sharma"
                    value={lastName}
                    onChangeText={setLastName}
                    error={errors.lastName}
                    required
                  />
                </View>
              </View>

              <AppInput
                label="Jersey / Display Name"
                placeholder="e.g. R. Sharma"
                value={displayName}
                onChangeText={setDisplayName}
                helperText="Name displayed on auction screens"
              />

              <AppInput
                label="Email Address"
                placeholder="rohit@cricket.com"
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
                placeholder="+91 98765 43210"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                leftIcon="phone"
                keyboardType="phone-pad"
              />

              <AppInput
                label="Nationality / Country"
                placeholder="e.g. India"
                value={nationality}
                onChangeText={setNationality}
              />

              <AppDropdown
                label="Primary Playing Role"
                options={playerTypeOptions}
                selectedValue={playerType}
                onSelect={(v) => setPlayerType(v as number)}
                required
              />

              <AppDropdown
                label="Batting Style"
                options={battingOptions}
                selectedValue={battingStyle}
                onSelect={(v) => setBattingStyle(v as number)}
                required
              />

              <AppDropdown
                label="Bowling Style"
                options={bowlingOptions}
                selectedValue={bowlingStyle}
                onSelect={(v) => setBowlingStyle(v as number)}
                required
              />

              <AppSwitch
                label="Wicketkeeper Specialization"
                sublabel="Can play as designated wicket keeper"
                value={isWicketKeeper}
                onValueChange={setIsWicketKeeper}
              />

              <AppInput
                label="Requested Base Price (INR ₹)"
                placeholder="200000"
                value={basePrice}
                onChangeText={setBasePrice}
                leftIcon="dollar-sign"
                keyboardType="numeric"
              />

              <AppButton
                title="Submit Player Registration"
                variant="primary"
                size="lg"
                onPress={handleSubmit}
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
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexHalf: {
    flex: 1,
  },
  submitBtn: {
    marginTop: spacing.lg,
  },
  successBox: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  successIconCircle: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.round,
    backgroundColor: colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  successText: {
    marginVertical: spacing.md,
    lineHeight: 22,
  },
  doneBtn: {
    width: '100%',
    marginTop: spacing.md,
  },
});
