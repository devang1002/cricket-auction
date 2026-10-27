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
  // Primary (Midnight Navy)
  primary: '#0F172A',
  primaryLight: '#1E293B',
  primaryDark: '#020617',
  primaryMuted: 'rgba(37, 99, 235, 0.12)',

  // Accent Blue
  gold: '#2563EB',
  goldLight: '#EFF6FF',
  goldDark: '#1D4ED8',
  goldMuted: 'rgba(37, 99, 235, 0.15)',

  // Accent Cyber Royal Blue
  accent: '#2563EB',
  accentLight: '#60A5FA',
  accentDark: '#1D4ED8',
  accentMuted: 'rgba(37, 99, 235, 0.15)',

  secondary: '#94A3B8',
  secondaryLight: '#CBD5E1',
  secondaryDark: '#64748B',
  secondaryMuted: 'rgba(148, 163, 184, 0.12)',

  liveIndicator: '#EF4444',
  livePulse: 'rgba(239, 68, 68, 0.3)',

  success: '#2563EB',
  successLight: 'rgba(37, 99, 235, 0.15)',
  successDark: '#1D4ED8',
  successBorder: '#1E40AF',

  warning: '#F59E0B',
  warningLight: 'rgba(245, 158, 11, 0.15)',
  warningDark: '#D97706',
  warningBorder: '#92400E',

  danger: '#EF4444',
  dangerLight: 'rgba(239, 68, 68, 0.15)',
  dangerDark: '#DC2626',
  dangerBorder: '#991B1B',

  info: '#2563EB',
  infoLight: 'rgba(37, 99, 235, 0.12)',
  infoDark: '#1D4ED8',

  // Player Roles mapped to minimalist clean accents
  roleBatsman: '#0F172A',
  roleBowler: '#2563EB',
  roleAllRounder: '#1E293B',
  roleWicketKeeper: '#1D4ED8',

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
  borderFocused: '#2563EB',

  backdrop: 'rgba(2, 6, 23, 0.8)',
  overlay: 'rgba(0, 0, 0, 0.75)',
  shimmer: '#1E293B',
  transparent: 'transparent',

  // Multi-Color Linear Gradient Presets (Clean 2-tone)
  gradientPrimary: ['#0A0F1D', '#131B2E', '#1E293B'],
  gradientGold: ['#2563EB', '#1D4ED8'],
  gradientCyan: ['#2563EB', '#1D4ED8'],
  gradientCard: ['#131B2E', '#0E1626'],
  gradientHero: ['#172440', '#0E1626', '#070C18'],
  gradientButton: ['#2563EB', '#1D4ED8'],
  gradientLive: ['#EF4444', '#DC2626', '#991B1B'],

  // Compatibility Aliases
  white: '#FFFFFF',
  black: '#000000',
  surfaceCard: '#172440',
  infoCyan: '#2563EB',
  liveRed: '#EF4444',
  purpleHero: '#2563EB',
  primarySubtle: 'rgba(37, 99, 235, 0.12)',
  goldSubtle: 'rgba(37, 99, 235, 0.15)',
  text: '#F8FAFC',
  surfaceHighlight: '#1F2E4D',
};

export const lightColors: ThemeColors = {
  // Primary: Cyber Royal Blue (#2563EB)
  primary: '#2563EB',
  primaryLight: '#60A5FA',
  primaryDark: '#1D4ED8',
  primaryMuted: 'rgba(108, 116, 133, 0.12)',

  // Brand Accent: Cyber Royal Blue (#2563EB)
  gold: '#2563EB',
  goldLight: '#EFF6FF',
  goldDark: '#1D4ED8',
  goldMuted: 'rgba(37, 99, 235, 0.12)',

  // Accent: Cyber Royal Blue
  accent: '#2563EB',
  accentLight: '#60A5FA',
  accentDark: '#1D4ED8',
  accentMuted: '#EFF6FF',

  secondary: '#64748B',
  secondaryLight: '#94A3B8',
  secondaryDark: '#334155',
  secondaryMuted: '#F1F5F9',

  liveIndicator: '#EF4444',
  livePulse: 'rgba(239, 68, 68, 0.25)',

  success: '#2563EB',
  successLight: '#EFF6FF',
  successDark: '#1D4ED8',
  successBorder: '#BFDBFE',

  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  warningDark: '#D97706',
  warningBorder: '#FDE68A',

  danger: '#EF4444',
  dangerLight: '#FEF2F2',
  dangerDark: '#DC2626',
  dangerBorder: '#FECACA',

  info: '#0F172A',
  infoLight: '#F1F5F9',
  infoDark: '#020617',

  // Minimal Clean Player Roles
  roleBatsman: '#0F172A',
  roleBowler: '#2563EB',
  roleAllRounder: '#1E293B',
  roleWicketKeeper: '#1D4ED8',

  // Pure White Canvas & Crisp Surfaces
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

  // Minimal Two-Tone Linear Gradient Presets
  gradientPrimary: ['#0F172A', '#1E293B'],
  gradientGold: ['#2563EB', '#1D4ED8'],
  gradientCyan: ['#2563EB', '#1D4ED8'],
  gradientCard: ['#FFFFFF', '#FFFFFF'],
  gradientHero: ['#FFFFFF', '#F8FAFC'],
  gradientButton: ['#0F172A', '#1E293B'],
  gradientLive: ['#EF4444', '#DC2626'],

  // Compatibility Aliases
  white: '#FFFFFF',
  black: '#000000',
  surfaceCard: '#FFFFFF',
  infoCyan: '#2563EB',
  liveRed: '#EF4444',
  purpleHero: '#2563EB',
  primarySubtle: 'rgba(15, 23, 42, 0.06)',
  goldSubtle: 'rgba(37, 99, 235, 0.12)',
  text: '#0F172A',
  surfaceHighlight: '#F1F5F9',
};

export const getThemeColors = (isDark: boolean): ThemeColors => {
  return isDark ? darkColors : lightColors;
};

// Default export for Minimal Navy Cyber Blue (Navy #0F172A, Cyber Royal Blue #2563EB, White #FFFFFF)
export const colors = lightColors;
export type Colors = ThemeColors;
