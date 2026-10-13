export interface ThemeColors {
  // 1. Primary Midnight / Navy (Color 1)
  primary: string;
  primaryLight: string;
  primaryDark: string;
  primaryMuted: string;

  // 2. Brand Gold / Amber Accent (Color 2)
  gold: string;
  goldLight: string;
  goldDark: string;
  goldMuted: string;

  // 3. Cyber Cyan / Royal Blue Accent (Color 3)
  accent: string;
  accentLight: string;
  accentDark: string;
  accentMuted: string;

  // Secondary Neutrals
  secondary: string;
  secondaryLight: string;
  secondaryDark: string;
  secondaryMuted: string;

  // Live / Indicator
  liveIndicator: string;
  livePulse: string;

  // Status & Semantics (Mapped to unified palette)
  success: string;
  successLight: string;
  successDark: string;
  successBorder: string;

  warning: string;
  warningLight: string;
  warningDark: string;
  warningBorder: string;

  danger: string;
  dangerLight: string;
  dangerDark: string;
  dangerBorder: string;

  info: string;
  infoLight: string;
  infoDark: string;

  // Player Roles
  roleBatsman: string;
  roleBowler: string;
  roleAllRounder: string;
  roleWicketKeeper: string;

  // Surfaces & Backgrounds
  background: string;
  backgroundSecondary: string;
  backgroundTertiary: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  surfaceGlass: string;

  // Typography
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  textDisabled: string;

  // Borders & Dividers
  border: string;
  borderLight: string;
  borderDark: string;
  borderFocused: string;

  // Overlays & Utilities
  backdrop: string;
  overlay: string;
  shimmer: string;
  transparent: string;

  // Multi-color Linear Gradient Presets
  gradientPrimary: string[];
  gradientGold: string[];
  gradientCyan: string[];
  gradientCard: string[];
  gradientHero: string[];
  gradientButton: string[];
  gradientLive: string[];

  // Cross-module compatibility aliases (CricketHeroes)
  white: string;
  black: string;
  surfaceCard: string;
  infoCyan: string;
  liveRed: string;
  purpleHero: string;
  primarySubtle: string;
  goldSubtle: string;
  text: string;
  surfaceHighlight: string;
}

export const darkColors: ThemeColors = {
  // Primary (Midnight Blue-Slate)
  primary: '#0F172A',
  primaryLight: '#1E293B',
  primaryDark: '#020617',
  primaryMuted: 'rgba(56, 189, 248, 0.12)',

  // Brand Gold
  gold: '#F59E0B',
  goldLight: '#FEF3C7',
  goldDark: '#D97706',
  goldMuted: 'rgba(245, 158, 11, 0.15)',

  // Royal Cyan / Blue
  accent: '#38BDF8',
  accentLight: '#7DD3FC',
  accentDark: '#0284C7',
  accentMuted: 'rgba(56, 189, 248, 0.15)',

  secondary: '#94A3B8',
  secondaryLight: '#CBD5E1',
  secondaryDark: '#64748B',
  secondaryMuted: 'rgba(148, 163, 184, 0.12)',

  liveIndicator: '#EF4444',
  livePulse: 'rgba(239, 68, 68, 0.3)',

  success: '#10B981',
  successLight: 'rgba(16, 185, 129, 0.15)',
  successDark: '#059669',
  successBorder: '#065F46',

  warning: '#F59E0B',
  warningLight: 'rgba(245, 158, 11, 0.15)',
  warningDark: '#D97706',
  warningBorder: '#92400E',

  danger: '#EF4444',
  dangerLight: 'rgba(239, 68, 68, 0.15)',
  dangerDark: '#DC2626',
  dangerBorder: '#991B1B',

  info: '#38BDF8',
  infoLight: 'rgba(56, 189, 248, 0.15)',
  infoDark: '#0284C7',

  roleBatsman: '#38BDF8',
  roleBowler: '#10B981',
  roleAllRounder: '#A855F7',
  roleWicketKeeper: '#F59E0B',

  // Dark Canvas Surfaces
  background: '#070C18',
  backgroundSecondary: '#0E1626',
  backgroundTertiary: '#152037',
  surface: '#111B30',
  surfaceElevated: '#172440',
  surfaceMuted: '#0B1222',
  surfaceGlass: 'rgba(19, 31, 56, 0.85)',

  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textInverse: '#070C18',
  textDisabled: '#475569',

  border: '#1E293B',
  borderLight: '#2A3B53',
  borderDark: '#0F172A',
  borderFocused: '#38BDF8',

  backdrop: 'rgba(2, 6, 23, 0.8)',
  overlay: 'rgba(0, 0, 0, 0.75)',
  shimmer: '#1E293B',
  transparent: 'transparent',

  // Multi-Color Linear Gradient Presets (Dark)
  gradientPrimary: ['#0A0F1D', '#131B2E', '#1E293B'],
  gradientGold: ['#F59E0B', '#FBBF24', '#D97706'],
  gradientCyan: ['#38BDF8', '#0EA5E9', '#2563EB'],
  gradientCard: ['#131B2E', '#0E1626'],
  gradientHero: ['#172440', '#0E1626', '#070C18'],
  gradientButton: ['#F59E0B', '#D97706'],
  gradientLive: ['#EF4444', '#DC2626', '#991B1B'],

  // Compatibility Aliases
  white: '#FFFFFF',
  black: '#000000',
  surfaceCard: '#172440',
  infoCyan: '#38BDF8',
  liveRed: '#EF4444',
  purpleHero: '#A855F7',
  primarySubtle: 'rgba(56, 189, 248, 0.12)',
  goldSubtle: 'rgba(245, 158, 11, 0.15)',
  text: '#F8FAFC',
  surfaceHighlight: '#1F2E4D',
};

export const lightColors: ThemeColors = {
  // Primary (Royal Blue / Deep Navy)
  primary: '#1D4ED8',
  primaryLight: '#2563EB',
  primaryDark: '#0F172A',
  primaryMuted: 'rgba(29, 78, 216, 0.08)',

  // Brand Gold
  gold: '#EAB308',
  goldLight: '#FEF08A',
  goldDark: '#CA8A04',
  goldMuted: 'rgba(234, 179, 8, 0.14)',

  // Royal Blue / Cyan
  accent: '#2563EB',
  accentLight: '#60A5FA',
  accentDark: '#1D4ED8',
  accentMuted: '#EFF6FF',

  secondary: '#475569',
  secondaryLight: '#64748B',
  secondaryDark: '#1E293B',
  secondaryMuted: '#F1F5F9',

  liveIndicator: '#EF4444',
  livePulse: 'rgba(239, 68, 68, 0.25)',

  success: '#059669',
  successLight: '#ECFDF5',
  successDark: '#047857',
  successBorder: '#A7F3D0',

  warning: '#EAB308',
  warningLight: '#FEF9C3',
  warningDark: '#CA8A04',
  warningBorder: '#FDE68A',

  danger: '#EF4444',
  dangerLight: '#FEF2F2',
  dangerDark: '#DC2626',
  dangerBorder: '#FECACA',

  info: '#2563EB',
  infoLight: '#EFF6FF',
  infoDark: '#1D4ED8',

  roleBatsman: '#2563EB',
  roleBowler: '#059669',
  roleAllRounder: '#7C3AED',
  roleWicketKeeper: '#EAB308',

  // Clean Light Canvas Surfaces
  background: '#F8FAFC',
  backgroundSecondary: '#F1F5F9',
  backgroundTertiary: '#E2E8F0',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  surfaceGlass: 'rgba(255, 255, 255, 0.95)',

  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',
  textDisabled: '#CBD5E1',

  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  borderDark: '#CBD5E1',
  borderFocused: '#2563EB',

  backdrop: 'rgba(15, 23, 42, 0.65)',
  overlay: 'rgba(0, 0, 0, 0.5)',
  shimmer: '#E2E8F0',
  transparent: 'transparent',

  // Multi-Color Linear Gradient Presets (Two-tone Gold to Royal Blue)
  gradientPrimary: ['#EAB308', '#F59E0B', '#2563EB', '#1D4ED8'],
  gradientGold: ['#EAB308', '#F59E0B', '#D97706'],
  gradientCyan: ['#2563EB', '#3B82F6', '#60A5FA'],
  gradientCard: ['#FFFFFF', '#FFFFFF'],
  gradientHero: ['#FFFFFF', '#F8FAFC'],
  gradientButton: ['#EAB308', '#F59E0B', '#3B82F6', '#1D4ED8'],
  gradientLive: ['#EF4444', '#DC2626', '#B91C1C'],

  // Compatibility Aliases
  white: '#FFFFFF',
  black: '#000000',
  surfaceCard: '#FFFFFF',
  infoCyan: '#0284C7',
  liveRed: '#EF4444',
  purpleHero: '#7C3AED',
  primarySubtle: 'rgba(29, 78, 216, 0.08)',
  goldSubtle: 'rgba(234, 179, 8, 0.14)',
  text: '#0F172A',
  surfaceHighlight: '#F1F5F9',
};

export const getThemeColors = (isDark: boolean): ThemeColors => {
  return isDark ? darkColors : lightColors;
};

// Default export for Light Option 1 (Royal Gold & Sovereign Navy)
export const colors = lightColors;
export type Colors = ThemeColors;
