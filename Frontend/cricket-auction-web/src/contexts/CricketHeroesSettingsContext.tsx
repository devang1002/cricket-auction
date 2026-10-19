import React, { createContext, useContext, useState, useEffect } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';

export interface AppSettingItem {
  id?: number;
  settingKey: string;
  settingValue: string;
  description?: string;
  groupName?: string;
}

export type ThemeMode = 'dark' | 'light';

interface SettingsContextType {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  appName: string;
  tagline: string;
  livePollingIntervalSec: number;
  allowPublicRegistration: boolean;
  heroScoreAutoRecalc: boolean;
  heroScoreVersion: string;
  primaryColor: string;
  secondaryColor: string;
  defaultPageSize: number;
  allSettings: AppSettingItem[];
  loading: boolean;
  updateSetting: (key: string, value: string) => Promise<boolean>;
  saveAllSettings: (settingsList: AppSettingItem[]) => Promise<boolean>;
  refreshSettings: () => Promise<void>;
}

const DEFAULT_SETTINGS_MAP: Record<string, string> = {
  AppName: 'CRICKET HEROES',
  Tagline: 'Discover. Compare. Celebrate Cricket Heroes.',
  LivePollingIntervalSec: '5',
  HeroScoreAutoRecalc: 'True',
  AllowPublicRegistration: 'True',
  HeroScoreVersion: '2.0',
  PrimaryColor: '#10b981',
  SecondaryColor: '#064e3b',
  DefaultPageSize: '20',
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('cricket_heroes_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // fallback
    }
    return 'light';
  });

  const [settingsMap, setSettingsMap] = useState<Record<string, string>>(DEFAULT_SETTINGS_MAP);
  const [allSettings, setAllSettings] = useState<AppSettingItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Apply theme class to document root in real time
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    try {
      localStorage.setItem('cricket_heroes_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Apply custom brand primary colors if provided
  useEffect(() => {
    if (settingsMap.PrimaryColor) {
      document.documentElement.style.setProperty('--primary-color', settingsMap.PrimaryColor);
    }
    if (settingsMap.AppName) {
      document.title = `${settingsMap.AppName} - Official Cricket Ecosystem`;
    }
  }, [settingsMap]);

  const refreshSettings = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getSettings();
      if (res.data.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
        const rawList = res.data.data;
        const newMap = { ...DEFAULT_SETTINGS_MAP };
        const parsedList: AppSettingItem[] = rawList.map((item: any) => {
          const key = item.settingKey || item.key;
          const val = item.settingValue !== undefined ? String(item.settingValue) : (item.value !== undefined ? String(item.value) : '');
          if (key) {
            newMap[key] = val;
          }
          return {
            id: item.id,
            settingKey: key,
            settingValue: val,
            description: item.description,
            groupName: item.groupName
          };
        });

        setSettingsMap(newMap);
        setAllSettings(parsedList);

        if (newMap.ThemeMode === 'dark' || newMap.ThemeMode === 'light') {
          const localTheme = localStorage.getItem('cricket_heroes_theme');
          if (!localTheme) {
            setThemeState(newMap.ThemeMode as ThemeMode);
          }
        }
      }
    } catch (err) {
      console.warn('Could not fetch app settings from backend, using defaults:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshSettings();
  }, []);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    updateSetting('ThemeMode', mode);
  };

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setThemeState(next);
    updateSetting('ThemeMode', next);
  };

  const updateSetting = async (key: string, value: string): Promise<boolean> => {
    try {
      if (key === 'ThemeMode' && (value === 'dark' || value === 'light')) {
        setThemeState(value as ThemeMode);
      }
      setSettingsMap((prev) => ({ ...prev, [key]: value }));
      setAllSettings((prev) =>
        prev.map((item) => (item.settingKey === key ? { ...item, settingValue: value } : item))
      );
      const res = await cricketApi.updateSetting(key, value);
      return Boolean(res.data.success);
    } catch (err) {
      console.error(`Failed to update setting ${key}:`, err);
      return false;
    }
  };

  const saveAllSettings = async (settingsList: AppSettingItem[]): Promise<boolean> => {
    try {
      setAllSettings(settingsList);
      const newMap = { ...settingsMap };
      for (const item of settingsList) {
        newMap[item.settingKey] = item.settingValue;
        await cricketApi.updateSetting(item.settingKey, item.settingValue);
      }
      setSettingsMap(newMap);
      return true;
    } catch (err) {
      console.error('Failed to save all settings:', err);
      return false;
    }
  };

  const appName = settingsMap.AppName || 'CRICKET HEROES';
  const tagline = settingsMap.Tagline || 'Discover. Compare. Celebrate Cricket Heroes.';
  const livePollingIntervalSec = parseInt(settingsMap.LivePollingIntervalSec || '5', 10) || 5;
  const allowPublicRegistration = settingsMap.AllowPublicRegistration?.toLowerCase() === 'true';
  const heroScoreAutoRecalc = settingsMap.HeroScoreAutoRecalc?.toLowerCase() !== 'false';
  const heroScoreVersion = settingsMap.HeroScoreVersion || '2.0';
  const primaryColor = settingsMap.PrimaryColor || '#10b981';
  const secondaryColor = settingsMap.SecondaryColor || '#064e3b';
  const defaultPageSize = parseInt(settingsMap.DefaultPageSize || '20', 10) || 20;

  return (
    <SettingsContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        appName,
        tagline,
        livePollingIntervalSec,
        allowPublicRegistration,
        heroScoreAutoRecalc,
        heroScoreVersion,
        primaryColor,
        secondaryColor,
        defaultPageSize,
        allSettings,
        loading,
        updateSetting,
        saveAllSettings,
        refreshSettings
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = (): SettingsContextType => {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    return {
      theme: 'light',
      setTheme: () => {},
      toggleTheme: () => {},
      appName: 'CRICKET HEROES',
      tagline: 'Discover. Compare. Celebrate Cricket Heroes.',
      livePollingIntervalSec: 5,
      allowPublicRegistration: true,
      heroScoreAutoRecalc: true,
      heroScoreVersion: '2.0',
      primaryColor: '#10b981',
      secondaryColor: '#064e3b',
      defaultPageSize: 20,
      allSettings: [],
      loading: false,
      updateSetting: async () => true,
      saveAllSettings: async () => true,
      refreshSettings: async () => {},
    };
  }
  return ctx;
};

export const useTheme = () => {
  const { theme, setTheme, toggleTheme } = useSettings();
  return { theme, setTheme, toggleTheme, isDark: theme === 'dark' };
};
