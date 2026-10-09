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
import { colors } from '../../theme/colors';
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

export const RegisterFranchiseModal: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();

  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number>(route.params?.seasonId || 1);
  const [teamName, setTeamName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [logo, setLogo] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [homeCity, setHomeCity] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#2563EB');
  const [secondaryColor, setSecondaryColor] = useState('#F59E0B');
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
        if (!selectedSeasonId) {
          setSelectedSeasonId(res.data[0].id);
        }
      }
    } catch {
      // Fallback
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
        ownerPhone: ownerPhone.trim(),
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

  const colorPresets = [
    '#2563EB', '#DC2626', '#F59E0B', '#10B981', '#7C3AED', '#0F172A', '#DB2777', '#0284C7',
  ];

  return (
    <ScreenContainer scrollable padding={0}>
      <AppHeader
        title="Franchise Registration"
        subtitle="Apply for a League Team Slot"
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
                Application Received!
              </AppText>
              <AppText variant="body2" color={colors.textSecondary} align="center" style={styles.successText}>
                Your franchise registration for <AppText variant="body2" weight="700">{teamName} ({shortCode.toUpperCase()})</AppText> has been submitted to League Administration for approval.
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
                  selectedValue={selectedSeasonId}
                  onSelect={(v) => setSelectedSeasonId(v as number)}
                  required
                />
              )}

              <AppInput
                label="Franchise / Team Name"
                placeholder="e.g. Chennai Super Kings"
                value={teamName}
                onChangeText={setTeamName}
                error={errors.teamName}
                leftIcon="shield"
                required
              />

              <AppInput
                label="Team Short Code (2-4 chars)"
                placeholder="e.g. CSK"
                value={shortCode}
                onChangeText={(text) => setShortCode(text.toUpperCase())}
                error={errors.shortCode}
                maxLength={5}
                autoCapitalize="characters"
                required
              />

              {/* Franchise Logo Picker & Preview */}
              <View style={styles.logoSection}>
                <AppText variant="caption" weight="800" color={colors.textSecondary} style={{ marginBottom: spacing.xs }}>
                  FRANCHISE TEAM LOGO (IMAGE / PRESET)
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
                      placeholder="Paste Logo Image URL or Pick Preset"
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
                  {LOGO_PRESETS.map((preset) => (
                    <TouchableOpacity
                      key={preset.label}
                      onPress={() => setLogo(preset.url)}
                      style={[
                        styles.presetBadge,
                        {
                          backgroundColor: logo === preset.url ? colors.goldMuted : colors.backgroundSecondary,
                          borderColor: logo === preset.url ? colors.gold : colors.border,
                        },
                      ]}
                    >
                      <Image source={{ uri: preset.url }} style={styles.presetThumb} />
                      <AppText variant="caption" weight="800" color={colors.textPrimary} style={{ marginLeft: 4 }}>
                        {preset.label}
                      </AppText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <AppInput
                label="Owner / Managing Director Name"
                placeholder="e.g. N. Srinivasan"
                value={ownerName}
                onChangeText={setOwnerName}
                error={errors.ownerName}
                leftIcon="user"
                required
              />

              <AppInput
                label="Official Contact Email"
                placeholder="e.g. owner@franchise.com"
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
                placeholder="+91 98765 43210"
                value={ownerPhone}
                onChangeText={setOwnerPhone}
                leftIcon="phone"
                keyboardType="phone-pad"
              />

              <AppInput
                label="Home City / Stadium Base"
                placeholder="e.g. Chennai / M.A. Chidambaram"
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
                {colorPresets.map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setPrimaryColor(c)}
                    style={[
                      styles.colorDot,
                      { backgroundColor: c },
                      primaryColor === c && styles.colorDotSelected,
                    ]}
                  />
                ))}
              </View>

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
    padding: spacing.lg,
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
    borderColor: colors.border,
  },
  colorDotSelected: {
    borderColor: colors.textPrimary,
    borderWidth: 3,
    transform: [{ scale: 1.15 }],
  },
  submitBtn: {
    marginTop: spacing.md,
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
    borderColor: '#E2E8F0',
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
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  presetThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
});
