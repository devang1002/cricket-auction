import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  AppInput,
  AppButton,
  AppSwitch,
  AppIcon,
  ScreenContainer,
} from '../../components';
import { storageService } from '../../services/storage/storageService';
import { apiClient } from '../../services/api/client';
import { CONFIG } from '../../constants/config';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

import { useDialog } from '../../store/DialogContext';

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { mode, setThemeMode, colors, isDark } = useTheme();
  const { showSuccess, showError } = useDialog();

  const [apiUrl, setApiUrl] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const url = await storageService.getApiUrl();
    setApiUrl(url);
  };

  const handleSaveUrl = async (urlToSave?: string) => {
    const target = (urlToSave || apiUrl).trim();
    if (!target) {
      showError('API Server URL cannot be empty');
      return;
    }

    setSaving(true);
    try {
      await storageService.setApiUrl(target);
      apiClient.setBaseUrl(target);
      setApiUrl(target);
      showSuccess(`API server configured to: ${target}`, 'Settings Saved');
    } catch {
      showError('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const presets = [
    { label: 'Cloud Production (.in)', url: 'https://skysixapi.skyttus.in' },
    { label: 'Localhost (Default)', url: 'http://localhost:5000' },
    { label: 'Wi-Fi / LAN Host', url: 'http://192.168.1.36:5000' },
    { label: 'Emulator (10.0.2.2)', url: 'http://10.0.2.2:5000' },
  ];

  const themeOptions = [
    { key: 'dark' as const, label: 'Dark Mode', icon: 'eye-off' as const, desc: 'Midnight Arena' },
    { key: 'light' as const, label: 'Light Mode', icon: 'eye' as const, desc: 'Clean Stadium' },
    { key: 'system' as const, label: 'System', icon: 'settings' as const, desc: 'Follow Device' },
  ];

  return (
    <ScreenContainer scrollable padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Settings & Appearance"
        subtitle="Theme, Server Endpoint & Controls"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        {/* Theme & Appearance Switcher */}
        <AppCard variant="elevated" padding={spacing.lg} style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionIconBox, { backgroundColor: colors.goldMuted }]}>
              <AppIcon name="zap" size={20} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h3" color={colors.textPrimary} weight="800">
                Display Theme
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Switch between dynamic Dark Mode and Light Mode with vibrant multi-color gradients.
              </AppText>
            </View>
          </View>

          <View style={styles.themeGrid}>
            {themeOptions.map((opt) => {
              const active = mode === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => setThemeMode(opt.key)}
                  activeOpacity={0.8}
                  style={[
                    styles.themeOptionCard,
                    {
                      backgroundColor: active ? (isDark ? colors.surfaceElevated : colors.surfaceElevated) : colors.backgroundSecondary,
                      borderColor: active ? colors.gold : colors.border,
                      borderWidth: active ? 2 : 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.themeIconCircle,
                      {
                        backgroundColor: active ? colors.gold : (isDark ? colors.surface : colors.surface),
                      },
                    ]}
                  >
                    <AppIcon
                      name={opt.icon}
                      size={18}
                      color={active ? '#070C18' : colors.textPrimary}
                    />
                  </View>
                  <AppText
                    variant="subtitle2"
                    weight="800"
                    color={active ? colors.gold : colors.textPrimary}
                    align="center"
                  >
                    {opt.label}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} align="center">
                    {opt.desc}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </View>
        </AppCard>

        {/* API Server Configuration */}
        <AppCard variant="elevated" padding={spacing.lg} style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionIconBox, { backgroundColor: colors.accentMuted }]}>
              <AppIcon name="settings" size={20} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h3" color={colors.textPrimary} weight="800">
                Backend API Server
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Configure the ASP.NET Core API host address for REST & SignalR live auction sync.
              </AppText>
            </View>
          </View>

          <AppInput
            label="API Base URL"
            value={apiUrl}
            onChangeText={setApiUrl}
            placeholder="http://10.0.2.2:5000"
            leftIcon="settings"
            autoCapitalize="none"
          />

          <AppText variant="caption" color={colors.textMuted} weight="700" style={styles.presetLabel}>
            QUICK PRESETS
          </AppText>
          <View style={styles.presetsRow}>
            {presets.map((p) => (
              <TouchableOpacity
                key={p.url}
                onPress={() => {
                  setApiUrl(p.url);
                  handleSaveUrl(p.url);
                }}
                style={[
                  styles.presetChip,
                  { backgroundColor: apiUrl === p.url ? colors.accentMuted : colors.backgroundSecondary, borderColor: apiUrl === p.url ? colors.accent : colors.border },
                ]}
              >
                <AppText
                  variant="caption"
                  weight="700"
                  color={apiUrl === p.url ? colors.accent : colors.textSecondary}
                >
                  {p.label}
                </AppText>
              </TouchableOpacity>
            ))}
          </View>

          <AppButton
            title="Save Server URL"
            variant="primary"
            size="md"
            onPress={() => handleSaveUrl()}
            loading={saving}
            leftIcon="check"
            style={styles.saveBtn}
          />
        </AppCard>

        {/* Audio & Haptics */}
        <AppCard variant="outlined" padding={spacing.lg} style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionIconBox, { backgroundColor: colors.goldMuted }]}>
              <AppIcon name="activity" size={20} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h3" color={colors.textPrimary} weight="800">
                Live Experience
              </AppText>
            </View>
          </View>

          <AppSwitch
            label="Auction Sound Effects"
            sublabel="Audio alerts for hammer fall, bid ticks & outbids"
            value={soundEnabled}
            onValueChange={setSoundEnabled}
          />

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <AppSwitch
            label="Haptic Vibrations"
            sublabel="Tactile feedback when placing bids & timer pulse"
            value={hapticsEnabled}
            onValueChange={setHapticsEnabled}
          />
        </AppCard>

        {/* About App */}
        <AppCard variant="filled" padding={spacing.lg} style={styles.card}>
          <AppText variant="subtitle1" color={colors.textPrimary} weight="800">
            Cricket Auction v1.0.0
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 4 }}>
            High-Performance Real-Time Cricket Auctioning & CricHeroes Platform powered by React Native, SignalR & ASP.NET Core 9.
          </AppText>
        </AppCard>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
  },
  card: {
    marginBottom: spacing.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionIconBox: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  themeGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  themeOptionCard: {
    flex: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
  },
  themeIconCircle: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  presetLabel: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    letterSpacing: 0.5,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  presetChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  saveBtn: {
    marginTop: spacing.xs,
  },
  divider: {
    height: 1,
    marginVertical: spacing.md,
  },
});
