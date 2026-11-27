import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface ThemePreset {
  id: string;
  name: string;
  primary: string;
  accent: string;
  gradient: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'classic-heritage',
    name: 'Classic Heritage',
    primary: '#881337',
    accent: '#E2C799',
    gradient: 'linear-gradient(135deg, #881337 0%, #E2C799 100%)',
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    primary: '#2563EB',
    accent: '#60A5FA',
    gradient: 'linear-gradient(135deg, #2563EB 0%, #6366F1 100%)',
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    primary: '#7C3AED',
    accent: '#C084FC',
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #3B82F6 100%)',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    primary: '#059669',
    accent: '#34D399',
    gradient: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
  },
  {
    id: 'sunset',
    name: 'Sunset',
    primary: '#EA580C',
    accent: '#FDBA74',
    gradient: 'linear-gradient(135deg, #EA580C 0%, #E11D48 100%)',
  },
  {
    id: 'ruby',
    name: 'Ruby',
    primary: '#DC2626',
    accent: '#FCA5A5',
    gradient: 'linear-gradient(135deg, #DC2626 0%, #BE123C 100%)',
  },
  {
    id: 'luxury-gold',
    name: 'Luxury Gold',
    primary: '#B45309',
    accent: '#FCD34D',
    gradient: 'linear-gradient(135deg, #D97706 0%, #92400E 100%)',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    primary: '#1E40AF',
    accent: '#93C5FD',
    gradient: 'linear-gradient(135deg, #3730A3 0%, #0F172A 100%)',
  },
  {
    id: 'minimal-black',
    name: 'Minimal Black',
    primary: '#334155',
    accent: '#E2E8F0',
    gradient: 'linear-gradient(135deg, #334155 0%, #0F172A 100%)',
  },
  {
    id: 'fresh-green',
    name: 'Fresh Green',
    primary: '#16A34A',
    accent: '#86EFAC',
    gradient: 'linear-gradient(135deg, #16A34A 0%, #0D9488 100%)',
  },
];

const STORAGE_KEY = 'cricket_auction_color_theme_v1';

interface SavedColorTheme {
  presetId: string;
  primary: string;
  accent: string;
}

interface ColorThemeContextType {
  presetId: string;
  primaryColor: string;
  accentColor: string;
  applyPreset: (preset: ThemePreset) => void;
  setCustomColors: (primary: string, accent: string) => void;
  resetToDefault: () => void;
}

const DEFAULT_THEME: SavedColorTheme = {
  presetId: 'classic-heritage',
  primary: '#881337',
  accent: '#E2C799',
};

function normalizeHex(hex: string, fallback: string): string {
  if (/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  return fallback;
}

function adjustHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function applyThemeCssVariables(primaryRaw: string, accentRaw: string) {
  const primary = normalizeHex(primaryRaw, DEFAULT_THEME.primary);
  const accent = normalizeHex(accentRaw, DEFAULT_THEME.accent);

  const primaryHover = adjustHex(primary, 20);
  const primaryLight = adjustHex(primary, 38);
  const primaryDark = adjustHex(primary, -26);
  const primaryDeep = adjustHex(primary, -45);

  const accentHover = adjustHex(accent, 18);
  const accentDark = adjustHex(accent, -24);
  const accentLight = adjustHex(accent, 34);

  const root = document.documentElement.style;

  // Custom theme tokens
  root.setProperty('--color-crimson', primary);
  root.setProperty('--color-crimson-hover', primaryHover);
  root.setProperty('--color-crimson-dark', primaryDark);
  root.setProperty('--color-crimson-light', primaryLight);

  root.setProperty('--color-sand', accent);
  root.setProperty('--color-sand-hover', accentHover);
  root.setProperty('--color-sand-dark', accentDark);
  root.setProperty('--color-sand-light', accentLight);

  // Unified Tailwind blue/indigo/cyan/purple palette mapping
  root.setProperty('--color-blue-200', accentLight);
  root.setProperty('--color-blue-300', accentHover);
  root.setProperty('--color-blue-400', accent);
  root.setProperty('--color-blue-500', primaryHover);
  root.setProperty('--color-blue-600', primary);
  root.setProperty('--color-blue-700', primaryDark);
  root.setProperty('--color-blue-800', primaryDeep);

  root.setProperty('--color-indigo-400', accent);
  root.setProperty('--color-indigo-500', primaryHover);
  root.setProperty('--color-indigo-600', primary);
  root.setProperty('--color-indigo-700', primaryDark);

  root.setProperty('--color-cyan-300', accentHover);
  root.setProperty('--color-cyan-400', accent);
  root.setProperty('--color-cyan-500', primary);

  root.setProperty('--color-purple-400', accent);
  root.setProperty('--color-purple-500', primaryHover);
  root.setProperty('--color-purple-600', primary);
}

const ColorThemeContext = createContext<ColorThemeContextType | undefined>(undefined);

export const ColorThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<SavedColorTheme>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.primary && parsed?.accent) {
          return {
            presetId: parsed.presetId || 'custom',
            primary: normalizeHex(parsed.primary, DEFAULT_THEME.primary),
            accent: normalizeHex(parsed.accent, DEFAULT_THEME.accent),
          };
        }
      }
    } catch {
      // Ignore invalid localStorage
    }
    return DEFAULT_THEME;
  });

  useEffect(() => {
    applyThemeCssVariables(theme.primary, theme.accent);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  const applyPreset = useCallback((preset: ThemePreset) => {
    setTheme({
      presetId: preset.id,
      primary: preset.primary,
      accent: preset.accent,
    });
  }, []);

  const setCustomColors = useCallback((primary: string, accent: string) => {
    setTheme({
      presetId: 'custom',
      primary: normalizeHex(primary, DEFAULT_THEME.primary),
      accent: normalizeHex(accent, DEFAULT_THEME.accent),
    });
  }, []);

  const resetToDefault = useCallback(() => {
    setTheme(DEFAULT_THEME);
  }, []);

  return (
    <ColorThemeContext.Provider
      value={{
        presetId: theme.presetId,
        primaryColor: theme.primary,
        accentColor: theme.accent,
        applyPreset,
        setCustomColors,
        resetToDefault,
      }}
    >
      {children}
    </ColorThemeContext.Provider>
  );
};

export const useColorTheme = (): ColorThemeContextType => {
  const ctx = useContext(ColorThemeContext);
  if (!ctx) {
    throw new Error('useColorTheme must be used within ColorThemeProvider');
  }
  return ctx;
};
