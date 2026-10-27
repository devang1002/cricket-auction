import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, TouchableOpacity, Image } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppInput,
  AppButton,
  AppCard,
  AppHeader,
  AppDropdown,
  ScreenContainer,
  AppIcon,
} from '../../components';
import { teamService } from '../../services/api/teamService';
import { seasonService } from '../../services/api/seasonService';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { Season } from '../../types';
import { isValidEmail } from '../../utils/validation';

const LOGO_PRESETS = [
  { label: 'Royal Lion', url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150' },
  { label: 'Golden Falcon', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150' },
  { label: 'Blue Shield', url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150' },
  { label: 'Fire Tiger', url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150' },
];

const COLOR_PRESETS: string[] = [
  '#0F172A', '#1E40AF', '#2563EB', '#0D9488', '#059669', '#DC2626', '#D97706', '#7C3AED', '#64748B',
];

export const RegisterFranchiseModal: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const { user } = useAuth();

  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number>(route.params?.seasonId || 1);
  const [teamName, setTeamName] = useState(user?.teamName || '');
  const [shortCode, setShortCode] = useState(user?.teamName ? user.teamName.slice(0, 3).toUpperCase() : '');
  const [logo, setLogo] = useState('');
  const [ownerName, setOwnerName] = useState(user?.fullName || user?.username || '');
  const [ownerEmail, setOwnerEmail] = useState(user?.email || '');
  const [ownerPhone, setOwnerPhone] = useState(user?.phoneNumber || '');
  const [homeCity, setHomeCity] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#0F172A');
  const [secondaryColor, setSecondaryColor] = useState('#2563EB');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadSeasons();
  }, []);

  const loadSeasons = async () => {
    try {
      const res = await seasonService.getSeasons();
      const list = res.success && Array.isArray(res.data) ? res.data : [];
      if (list.length > 0) {
        setSeasons(list);
        setSelectedSeasonId((prev) => (prev ? prev : list[0].id));
      }
    } catch {
      // Handled cleanly
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!teamName.trim()) errs.teamName = 'Team name is required';
    if (!shortCode.trim() || shortCode.length < 2) errs.shortCode = 'Short code is required (e.g. CSK)';
    if (!ownerName.trim()) errs.ownerName = 'Owner/Manager name is required';
    if (!ownerEmail.trim() || !isValidEmail(ownerEmail)) errs.ownerEmail = 'Valid email is required';
    if (!homeCity.trim()) errs.homeCity = 'Home city is required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await teamService.registerFranchise({
        seasonId: selectedSeasonId,
        teamName: teamName.trim(),
        shortCode: shortCode.trim().toUpperCase(),
        logo: logo.trim() || undefined,
        ownerName: ownerName.trim(),
        ownerEmail: ownerEmail.trim(),
        ownerPhone: ownerPhone.trim() || undefined,
        homeCity: homeCity.trim(),
        primaryColor,
        secondaryColor,
      });

      if (res.success) {
        setSubmitted(true);
      } else {
        Alert.alert('Registration Error', res.message || 'Failed to submit franchise registration');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Franchise Registration"
        subtitle="Apply for a League Team Slot"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        <AppCard variant="elevated" padding={spacing.lg} style={styles.card}>
          {submitted ? (
            <View style={styles.successBox}>
              <View style={styles.successIconCircle}>
                <AppIcon name="check-circle" size={44} color={colors.success} />
              </View>
              <AppText variant="h2" color={colors.textPrimary} weight="800" align="center">
                Application Received!
              </AppText>
              <AppText variant="body2" color={colors.textSecondary} align="center" style={styles.successText}>
                Your franchise registration for{' '}
                <AppText variant="body2" weight="700">
                  {teamName} ({shortCode.toUpperCase()})
                </AppText>{' '}
                has been submitted to League Administration for approval.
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
              {/* Target Season Selection */}
              {seasons.length > 0 && (
                <AppDropdown
                  label="Target Season"
                  options={seasons.map((s) => ({ label: `${s.name} (${s.code})`, value: s.id }))}
                  selectedValue={selectedSeasonId}
                  onSelect={(v) => setSelectedSeasonId(v as number)}
                  required
                />
              )}

              {/* Team Name */}
              <AppInput
                label="Franchise / Team Name"
                placeholder="Enter team name"
                value={teamName}
                onChangeText={(val) => {
                  setTeamName(val);
                  if (!shortCode && val.length >= 3) {
                    setShortCode(val.slice(0, 3).toUpperCase());
                  }
                }}
                error={errors.teamName}
                leftIcon="shield"
                required
              />

              {/* Short Code */}
              <AppInput
                label="Team Short Code (2-4 chars)"
                placeholder="Enter short code"
                value={shortCode}
                onChangeText={(text) => setShortCode(text.toUpperCase())}
                error={errors.shortCode}
                maxLength={5}
                autoCapitalize="characters"
                leftIcon="zap"
                required
              />

              {/* Franchise Logo Picker & Preview */}
              <View style={styles.logoSection}>
                <AppText variant="caption" weight="800" color={colors.textSecondary} style={{ marginBottom: spacing.xs }}>
                  FRANCHISE TEAM LOGO (IMAGE URL)
                </AppText>

                <View style={styles.logoPreviewRow}>
                  <View style={[styles.logoPreviewBadge, { backgroundColor: primaryColor }]}>
                    {logo ? (
                      <Image
                        source={{ uri: logo }}
                        style={styles.logoImage}
                        onError={() => setLogo('')}
                      />
                    ) : (
                      <AppText variant="h3" weight="900" color="#FFFFFF">
                        {shortCode || 'LOGO'}
                      </AppText>
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <AppInput
                      placeholder="Paste logo image URL"
                      value={logo}
                      onChangeText={setLogo}
                      containerStyle={{ marginBottom: 4 }}
                    />
                    {logo ? (
                      <TouchableOpacity onPress={() => setLogo('')}>
                        <AppText variant="caption" weight="800" color={colors.danger}>
                          Clear Logo
                        </AppText>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>

                {/* Preset Logo Badges */}
                <View style={styles.presetsRow}>
                  {LOGO_PRESETS.map((preset) => {
                    const isSelected = logo === preset.url;
                    return (
                      <TouchableOpacity
                        key={preset.label}
                        onPress={() => setLogo(preset.url)}
                        style={[
                          styles.presetBadge,
                          {
                            backgroundColor: isSelected ? colors.primaryLight : colors.backgroundSecondary,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Image source={{ uri: preset.url }} style={styles.presetThumb} />
                        <AppText
                          variant="caption"
                          weight="700"
                          color={isSelected ? colors.primary : colors.textPrimary}
                          style={{ marginLeft: 4 }}
                        >
                          {preset.label}
                        </AppText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Owner Details */}
              <AppInput
                label="Owner / Managing Director Name"
                placeholder="Enter owner name"
                value={ownerName}
                onChangeText={setOwnerName}
                error={errors.ownerName}
                leftIcon="user"
                required
              />

              <AppInput
                label="Official Contact Email"
                placeholder="Enter official email"
                value={ownerEmail}
                onChangeText={setOwnerEmail}
                error={errors.ownerEmail}
                leftIcon="mail"
                keyboardType="email-address"
                autoCapitalize="none"
                required
              />

              <AppInput
                label="Contact Phone Number"
                placeholder="Enter phone number"
                value={ownerPhone}
                onChangeText={setOwnerPhone}
                leftIcon="phone"
                keyboardType="phone-pad"
              />

              <AppInput
                label="Home City / Stadium Base"
                placeholder="Enter home city or home ground"
                value={homeCity}
                onChangeText={setHomeCity}
                error={errors.homeCity}
                leftIcon="home"
                required
              />

              {/* Team Color Picker */}
              <AppText variant="subtitle2" color={colors.textPrimary} weight="600" style={styles.colorLabel}>
                Primary Jersey Color
              </AppText>
              <View style={styles.colorsRow}>
                {COLOR_PRESETS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setPrimaryColor(c)}
                    style={[
                      styles.colorDot,
                      {
                        backgroundColor: c,
                        borderColor: primaryColor === c ? colors.textPrimary : colors.border,
                        transform: [{ scale: primaryColor === c ? 1.15 : 1 }],
                      },
                    ]}
                  />
                ))}
              </View>

              {/* Submit Button */}
              <AppButton
                title="Submit Franchise Application"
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
    padding: spacing.md,
  },
  card: {
    borderRadius: borderRadius.lg,
  },
  sectionLabel: {
    marginBottom: spacing.xs,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  colorLabel: {
    marginBottom: spacing.xs,
  },
  colorsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  colorDot: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.round,
    borderWidth: 2,
  },
  submitBtn: {
    marginTop: spacing.md,
  },
  successBox: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  successIconCircle: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.round,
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
  logoSection: {
    marginBottom: spacing.md,
  },
  logoPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  logoPreviewBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
  },
  logoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 4,
  },
  presetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  presetThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
});
