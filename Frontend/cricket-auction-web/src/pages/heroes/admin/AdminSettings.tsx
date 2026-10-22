import React, { useEffect, useState } from 'react';
import { useSettings, useTheme, AppSettingItem } from '@/contexts/CricketHeroesSettingsContext';
import {
  Settings,
  Save,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Radio,
  Sparkles,
  Palette,
  ShieldCheck,
  RefreshCw,
  Sliders,
  Layers,
  HelpCircle,
  Sun,
  Moon
} from 'lucide-react';

interface SettingMeta {
  title: string;
  description: string;
  category: 'General' | 'Live Operations' | 'Hero Algorithm' | 'Theme & UI';
  type: 'text' | 'number' | 'boolean' | 'color';
  icon: React.ReactNode;
  hint: string;
}

const SETTING_METADATA: Record<string, SettingMeta> = {
  AppName: {
    title: 'Platform Brand Name',
    description: 'The public name of the application displayed across the navbar, title bar, and reports.',
    category: 'General',
    type: 'text',
    icon: <Globe className="w-4 h-4 text-emerald-400" />,
    hint: 'e.g. CRICKET HEROES'
  },
  Tagline: {
    title: 'Platform Tagline & Subtitle',
    description: 'Catchphrase shown on the public hero banner and homepage header.',
    category: 'General',
    type: 'text',
    icon: <Sparkles className="w-4 h-4 text-indigo-400" />,
    hint: 'e.g. Discover. Compare. Celebrate Cricket Heroes.'
  },
  LivePollingIntervalSec: {
    title: 'Live Scorer Auto-Poll Rate (Seconds)',
    description: 'How frequently public scorecards & live matches auto-refresh for connected fans.',
    category: 'Live Operations',
    type: 'number',
    icon: <Radio className="w-4 h-4 text-red-400 animate-pulse" />,
    hint: 'Recommended: 3 to 10 seconds'
  },
  AllowPublicRegistration: {
    title: 'Public Fan Account Sign-Up',
    description: 'Controls whether new users can register accounts from the public login page.',
    category: 'General',
    type: 'boolean',
    icon: <ShieldCheck className="w-4 h-4 text-teal-400" />,
    hint: 'Toggle True to allow fans to register'
  },
  HeroScoreAutoRecalc: {
    title: 'Auto-Recalculate Hero Scores on Match End',
    description: 'Automatically trigger the 6-factor Hero Score rating algorithm when an admin finalizes a match.',
    category: 'Hero Algorithm',
    type: 'boolean',
    icon: <Sliders className="w-4 h-4 text-amber-400" />,
    hint: 'Keeps hero score stats automatically up-to-date'
  },
  HeroScoreVersion: {
    title: 'Hero Score Model Version',
    description: 'Active version of the weighted multi-factor performance ranking model.',
    category: 'Hero Algorithm',
    type: 'text',
    icon: <Sparkles className="w-4 h-4 text-purple-400" />,
    hint: 'Current stable release: 2.0'
  },
  PrimaryColor: {
    title: 'Brand Primary Accent Color',
    description: 'The primary accent color used for highlighted buttons, badges, and glow effects.',
    category: 'Theme & UI',
    type: 'color',
    icon: <Palette className="w-4 h-4 text-emerald-400" />,
    hint: 'Hex color format (e.g. #10b981)'
  },
  SecondaryColor: {
    title: 'Brand Secondary Dark Tint',
    description: 'Secondary hue utilized for gradient cards, surface overlays, and borders.',
    category: 'Theme & UI',
    type: 'color',
    icon: <Palette className="w-4 h-4 text-teal-400" />,
    hint: 'Hex color format (e.g. #064e3b)'
  },
  DefaultPageSize: {
    title: 'Default Directory Pagination Size',
    description: 'Number of player profiles or team cards displayed per page by default.',
    category: 'Theme & UI',
    type: 'number',
    icon: <Layers className="w-4 h-4 text-cyan-400" />,
    hint: 'Recommended: 12, 20, or 24'
  },
  ThemeMode: {
    title: 'Visual Theme Mode (Dark / Light)',
    description: 'Toggle the entire application appearance between High-Tech Stadium Dark Mode and Clean Daylight Mode in real-time.',
    category: 'Theme & UI',
    type: 'text',
    icon: <Sun className="w-4 h-4 text-amber-400" />,
    hint: 'dark or light'
  }
};

const DEFAULT_SETTINGS_ITEMS: AppSettingItem[] = [
  { settingKey: 'AppName', settingValue: 'CRICKET HEROES', description: 'Platform application title', groupName: 'General' },
  { settingKey: 'Tagline', settingValue: 'Discover. Compare. Celebrate Cricket Heroes.', description: 'Homepage banner tagline', groupName: 'General' },
  { settingKey: 'ThemeMode', settingValue: 'light', description: 'Visual appearance mode (dark or light)', groupName: 'Theme & UI' },
  { settingKey: 'LivePollingIntervalSec', settingValue: '5', description: 'Live match polling interval in seconds', groupName: 'Live Operations' },
  { settingKey: 'HeroScoreAutoRecalc', settingValue: 'True', description: 'Auto-recalculate hero scores on match finalization', groupName: 'Hero Algorithm' },
  { settingKey: 'AllowPublicRegistration', settingValue: 'True', description: 'Allow new user registration', groupName: 'General' },
  { settingKey: 'HeroScoreVersion', settingValue: '2.0', description: 'Hero Score algorithm engine version', groupName: 'Hero Algorithm' },
  { settingKey: 'PrimaryColor', settingValue: '#10b981', description: 'Brand primary accent color', groupName: 'Theme & UI' },
  { settingKey: 'SecondaryColor', settingValue: '#064e3b', description: 'Brand secondary dark tint', groupName: 'Theme & UI' },
  { settingKey: 'DefaultPageSize', settingValue: '20', description: 'Default items per page', groupName: 'Theme & UI' },
];

export default function AdminSettings() {
  const { allSettings, updateSetting, saveAllSettings, refreshSettings } = useSettings();
  const { theme, setTheme, toggleTheme, isDark } = useTheme();

  const [localSettings, setLocalSettings] = useState<AppSettingItem[]>(DEFAULT_SETTINGS_ITEMS);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  useEffect(() => {
    if (allSettings && allSettings.length > 0) {
      const merged = [...DEFAULT_SETTINGS_ITEMS];
      allSettings.forEach((s: any) => {
        const idx = merged.findIndex((m) => m.settingKey === s.settingKey);
        if (idx >= 0) {
          merged[idx] = { ...merged[idx], ...s };
        } else {
          merged.push(s);
        }
      });
      // Synchronize ThemeMode with active theme
      const tIdx = merged.findIndex((m) => m.settingKey === 'ThemeMode');
      if (tIdx >= 0) {
        merged[tIdx].settingValue = theme;
      }
      setLocalSettings(merged);
    }
  }, [allSettings, theme]);

  const handleChange = (key: string, val: string) => {
    setLocalSettings((prev) =>
      prev.map((item) => (item.settingKey === key ? { ...item, settingValue: val } : item))
    );
  };

  const handleSaveSingle = async (key: string) => {
    const item = localSettings.find((s) => s.settingKey === key);
    if (!item) return;

    try {
      setSavingKey(key);
      setMessage(null);
      const success = await updateSetting(key, item.settingValue);
      if (success) {
        setMessage({ type: 'success', text: `Setting "${SETTING_METADATA[key]?.title || key}" saved and applied across the app!` });
      } else {
        setMessage({ type: 'error', text: `Failed to save setting ${key}` });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || `Failed to update ${key}` });
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveAll = async () => {
    try {
      setSavingAll(true);
      setMessage(null);
      const success = await saveAllSettings(localSettings);
      if (success) {
        setMessage({ type: 'success', text: 'All system settings have been saved and applied site-wide!' });
      } else {
        setMessage({ type: 'error', text: 'Some settings could not be saved to backend' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Failed to save all settings' });
    } finally {
      setSavingAll(false);
    }
  };

  const categories = ['ALL', 'General', 'Live Operations', 'Hero Algorithm', 'Theme & UI'];

  const filteredSettings = localSettings.filter((s) => {
    if (s.settingKey === 'ThemeMode') return false; // Handled in dedicated interactive card
    if (activeCategory === 'ALL') return true;
    const meta = SETTING_METADATA[s.settingKey];
    return meta?.category === activeCategory || s.groupName === activeCategory;
  });

  return (
    <div className="w-full space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-600 dark:text-teal-400 text-xs font-bold uppercase tracking-wider font-mono">
              <Settings className="w-3.5 h-3.5" />
              Global Application Config
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-display">Platform System Settings</h1>
            <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm max-w-2xl font-mono">
              Control global configuration flags, live match polling refresh rates, platform branding titles, and the Light/Dark theme parameters in real-time.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => refreshSettings()}
              className="p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 transition cursor-pointer shadow-xs"
              title="Reload settings from backend"
            >
              <RefreshCw className="w-4 h-4 text-teal-500" />
            </button>

            <button
              type="button"
              onClick={handleSaveAll}
              disabled={savingAll}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-teal-500/25 active:scale-95 transition disabled:opacity-50 cursor-pointer flex items-center gap-2 font-mono"
            >
              <Save className={`w-4 h-4 ${savingAll ? 'animate-spin' : ''}`} />
              {savingAll ? 'Saving All Settings...' : 'Save All Changes'}
            </button>
          </div>
        </div>
      </div>

      {/* Info Card Explaining Real-Time Effect */}
      <div className="p-4 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 flex items-start gap-3.5 text-xs text-slate-700 dark:text-slate-300">
        <HelpCircle className="w-5 h-5 text-indigo-500 dark:text-indigo-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong className="text-indigo-900 dark:text-indigo-300 font-bold block">Live Synchronized Settings</strong>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed font-mono text-[11px]">
            Changes saved here are stored in the database and immediately apply to all connected fans, navbar titles, match polling intervals, algorithms, and directory views.
          </p>
        </div>
      </div>

      {/* Toast Notification */}
      {message && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between gap-2 shadow-lg animate-fadeIn ${
            message.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400'
              : 'bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/30 text-rose-800 dark:text-rose-400'
          }`}
        >
          <div className="flex items-center gap-2 font-mono">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <AlertTriangle className="w-4 h-4 text-rose-500" />}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer font-mono ${
              activeCategory === cat
                ? 'bg-teal-500 text-slate-950 font-black shadow-md shadow-teal-500/20'
                : 'glass-panel bg-white dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            {cat === 'ALL' ? `All Settings (${localSettings.length})` : cat}
          </button>
        ))}
      </div>

      {/* Interactive Theme Switcher Card (Inside Theme & UI or ALL) */}
      {(activeCategory === 'ALL' || activeCategory === 'Theme & UI') && (
        <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                {isDark ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
              </div>
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-sm leading-tight">Visual Theme Mode (Dark / Light)</h3>
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono font-bold">ThemeMode</span>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[10px] text-slate-600 dark:text-slate-400 font-bold uppercase font-mono">
              Theme & UI
            </span>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-mono text-[11px]">
            Toggle the entire application appearance between High-Tech Stadium Dark Mode and Clean Daylight Mode in real-time.
          </p>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer font-mono ${
                  theme === 'dark'
                    ? 'bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/30 border border-teal-400 font-black'
                    : 'bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-400 border border-slate-300 dark:border-slate-800 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark Theme</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer font-mono ${
                  theme === 'light'
                    ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/30 border border-amber-300 font-black'
                    : 'bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-400 border border-slate-300 dark:border-slate-800 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Light Theme</span>
              </button>
            </div>

            <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-400">
              Current: <strong className="text-teal-600 dark:text-teal-400 uppercase">{theme}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredSettings.map((item) => {
          const meta = SETTING_METADATA[item.settingKey] || {
            title: item.settingKey,
            description: item.description || 'System configuration parameter',
            category: (item.groupName as any) || 'General',
            type: 'text',
            icon: <Sliders className="w-4 h-4 text-teal-400" />,
            hint: ''
          };

          const isSaving = savingKey === item.settingKey;
          const isBoolean = meta.type === 'boolean' || item.settingValue === 'True' || item.settingValue === 'False';

          return (
            <div
              key={item.settingKey}
              className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between space-y-4 shadow-xl group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0">
                      {meta.icon}
                    </div>
                    <div>
                      <h3 className="font-black text-slate-900 dark:text-white text-sm leading-tight">{meta.title}</h3>
                      <span className="text-[10px] text-teal-600 dark:text-teal-400 font-mono font-bold">{item.settingKey}</span>
                    </div>
                  </div>

                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[10px] text-slate-600 dark:text-slate-400 font-bold uppercase font-mono">
                    {meta.category}
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-mono text-[11px]">{meta.description}</p>
              </div>

              {/* Input Controls */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3">
                {isBoolean ? (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        handleChange(
                          item.settingKey,
                          item.settingValue.toLowerCase() === 'true' ? 'False' : 'True'
                        )
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        item.settingValue.toLowerCase() === 'true' ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          item.settingValue.toLowerCase() === 'true' ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                    <span className="text-xs font-bold font-mono">
                      {item.settingValue.toLowerCase() === 'true' ? (
                        <span className="text-teal-600 dark:text-teal-400">Enabled (True)</span>
                      ) : (
                        <span className="text-slate-500">Disabled (False)</span>
                      )}
                    </span>
                  </div>
                ) : meta.type === 'color' ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="color"
                      value={item.settingValue || '#10b981'}
                      onChange={(e) => handleChange(item.settingKey, e.target.value)}
                      className="w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-950 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={item.settingValue}
                      onChange={(e) => handleChange(item.settingKey, e.target.value)}
                      placeholder="#10b981"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-teal-500 transition-colors"
                    />
                  </div>
                ) : (
                  <div className="flex-1">
                    <input
                      type={meta.type === 'number' ? 'number' : 'text'}
                      value={item.settingValue}
                      onChange={(e) => handleChange(item.settingKey, e.target.value)}
                      placeholder={meta.hint}
                      className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-500 font-medium transition-colors font-mono"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleSaveSingle(item.settingKey)}
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-teal-500 hover:text-slate-950 dark:bg-slate-950 dark:hover:bg-teal-500 dark:hover:text-slate-950 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-800 text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer shadow-xs font-mono"
                >
                  <Save className={`w-3.5 h-3.5 ${isSaving ? 'animate-spin' : ''}`} />
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
