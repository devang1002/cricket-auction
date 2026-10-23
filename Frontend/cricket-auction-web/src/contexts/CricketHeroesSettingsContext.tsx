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
  defaultMatchOvers: number;
  maxOversPerBowler: number;
  wideBallRule: string;
  noBallFreeHit: boolean;
  tieBreakerRule: string;
  autoCommentary: boolean;
  pointsForWin: number;
  pointsForTie: number;
  pointsForLoss: number;
  playoffCutoff: number;
  nrrDecimals: number;
  defaultInitialPurse: number;
  minSquadSize: number;
  maxSquadSize: number;
  maxOverseasPlayers: number;
  bidCountdownSeconds: number;
  goingTwiceGraceSeconds: number;
  maintenanceMode: boolean;
  allSettings: AppSettingItem[];
  loading: boolean;
  updateSetting: (key: string, value: string) => Promise<boolean>;
  saveAllSettings: (settingsList: AppSettingItem[]) => Promise<boolean>;
  refreshSettings: () => Promise<void>;
}

const DEFAULT_SETTINGS_MAP: Record<string, string> = {
  AppName: 'CRICHEROES ARENA',
  Tagline: 'Premier Cricket Auction & Match Scoring Platform',
  LivePollingIntervalSec: '5',
  HeroScoreAutoRecalc: 'True',
  AllowPublicRegistration: 'True',
  HeroScoreVersion: '2.0',
  PrimaryColor: '#10b981',
  SecondaryColor: '#064e3b',
  DefaultPageSize: '20',
  ThemeMode: 'dark',
  DefaultMatchOvers: '20',
  MaxOversPerBowler: '4',
  WideBallRule: '1_run_rebowl',
  NoBallFreeHit: 'True',
  TieBreakerRule: 'super_over',
  AutoCommentary: 'True',
  PointsForWin: '2',
  PointsForTie: '1',
  PointsForLoss: '0',
  PlayoffCutoff: '4',
  NRRDecimals: '3',
  DefaultInitialPurse: '1000000000',
  MinSquadSize: '15',
  MaxSquadSize: '25',
  MaxOverseasPlayers: '8',
  BidCountdownSeconds: '15',
  GoingTwiceGraceSeconds: '5',
  MaintenanceMode: 'False',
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
    return 'dark';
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
            setThemeState('dark');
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

  const appName = settingsMap.AppName || 'CRICHEROES ARENA';
  const tagline = settingsMap.Tagline || 'Premier Cricket Auction & Match Scoring Platform';
  const livePollingIntervalSec = parseInt(settingsMap.LivePollingIntervalSec || '5', 10) || 5;
  const allowPublicRegistration = settingsMap.AllowPublicRegistration?.toLowerCase() === 'true';
  const heroScoreAutoRecalc = settingsMap.HeroScoreAutoRecalc?.toLowerCase() !== 'false';
  const heroScoreVersion = settingsMap.HeroScoreVersion || '2.0';
  const primaryColor = settingsMap.PrimaryColor || '#10b981';
  const secondaryColor = settingsMap.SecondaryColor || '#064e3b';
  const defaultPageSize = parseInt(settingsMap.DefaultPageSize || '20', 10) || 20;

  const defaultMatchOvers = parseInt(settingsMap.DefaultMatchOvers || '20', 10) || 20;
  const maxOversPerBowler = parseInt(settingsMap.MaxOversPerBowler || '4', 10) || 4;
  const wideBallRule = settingsMap.WideBallRule || '1_run_rebowl';
  const noBallFreeHit = settingsMap.NoBallFreeHit?.toLowerCase() !== 'false';
  const tieBreakerRule = settingsMap.TieBreakerRule || 'super_over';
  const autoCommentary = settingsMap.AutoCommentary?.toLowerCase() !== 'false';
  const pointsForWin = parseInt(settingsMap.PointsForWin || '2', 10) ?? 2;
  const pointsForTie = parseInt(settingsMap.PointsForTie || '1', 10) ?? 1;
  const pointsForLoss = parseInt(settingsMap.PointsForLoss || '0', 10) ?? 0;
  const playoffCutoff = parseInt(settingsMap.PlayoffCutoff || '4', 10) || 4;
  const nrrDecimals = parseInt(settingsMap.NRRDecimals || '3', 10) || 3;
  const defaultInitialPurse = parseInt(settingsMap.DefaultInitialPurse || '1000000000', 10) || 1000000000;
  const minSquadSize = parseInt(settingsMap.MinSquadSize || '15', 10) || 15;
  const maxSquadSize = parseInt(settingsMap.MaxSquadSize || '25', 10) || 25;
  const maxOverseasPlayers = parseInt(settingsMap.MaxOverseasPlayers || '8', 10) || 8;
  const bidCountdownSeconds = parseInt(settingsMap.BidCountdownSeconds || '15', 10) || 15;
  const goingTwiceGraceSeconds = parseInt(settingsMap.GoingTwiceGraceSeconds || '5', 10) || 5;
  const maintenanceMode = settingsMap.MaintenanceMode?.toLowerCase() === 'true';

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
        defaultMatchOvers,
        maxOversPerBowler,
        wideBallRule,
        noBallFreeHit,
        tieBreakerRule,
        autoCommentary,
        pointsForWin,
        pointsForTie,
        pointsForLoss,
        playoffCutoff,
        nrrDecimals,
        defaultInitialPurse,
        minSquadSize,
        maxSquadSize,
        maxOverseasPlayers,
        bidCountdownSeconds,
        goingTwiceGraceSeconds,
        maintenanceMode,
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
      theme: 'dark',
      setTheme: () => {},
      toggleTheme: () => {},
      appName: 'CRICHEROES ARENA',
      tagline: 'Premier Cricket Auction & Match Scoring Platform',
      livePollingIntervalSec: 5,
      allowPublicRegistration: true,
      heroScoreAutoRecalc: true,
      heroScoreVersion: '2.0',
      primaryColor: '#10b981',
      secondaryColor: '#064e3b',
      defaultPageSize: 20,
      defaultMatchOvers: 20,
      maxOversPerBowler: 4,
      wideBallRule: '1_run_rebowl',
      noBallFreeHit: true,
      tieBreakerRule: 'super_over',
      autoCommentary: true,
      pointsForWin: 2,
      pointsForTie: 1,
      pointsForLoss: 0,
      playoffCutoff: 4,
      nrrDecimals: 3,
      defaultInitialPurse: 1000000000,
      minSquadSize: 15,
      maxSquadSize: 25,
      maxOverseasPlayers: 8,
      bidCountdownSeconds: 15,
      goingTwiceGraceSeconds: 5,
      maintenanceMode: false,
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
