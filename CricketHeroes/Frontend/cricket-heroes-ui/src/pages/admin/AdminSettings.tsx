import React, { useEffect, useState } from 'react';
import { cricketApi } from '../../services/api';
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
  Clock,
  Eye
} from 'lucide-react';

interface AppSetting {
  id?: number;
  settingKey: string;
  settingValue: string;
  description?: string;
  groupName?: string;
}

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
  }
};

const DEFAULT_SETTINGS: AppSetting[] = [
  { settingKey: 'AppName', settingValue: 'CRICKET HEROES', description: 'Platform application title', groupName: 'General' },
  { settingKey: 'Tagline', settingValue: 'Discover. Compare. Celebrate Cricket Heroes.', description: 'Homepage banner tagline', groupName: 'General' },
  { settingKey: 'LivePollingIntervalSec', settingValue: '5', description: 'Live match polling interval in seconds', groupName: 'Live Operations' },
  { settingKey: 'HeroScoreAutoRecalc', settingValue: 'True', description: 'Auto-recalculate hero scores on match finalization', groupName: 'Hero Algorithm' },
  { settingKey: 'AllowPublicRegistration', settingValue: 'True', description: 'Allow new user registration', groupName: 'General' },
  { settingKey: 'HeroScoreVersion', settingValue: '2.0', description: 'Hero Score algorithm engine version', groupName: 'Hero Algorithm' },
  { settingKey: 'PrimaryColor', settingValue: '#10b981', description: 'Brand primary accent color', groupName: 'Theme & UI' },
  { settingKey: 'SecondaryColor', settingValue: '#064e3b', description: 'Brand secondary dark tint', groupName: 'Theme & UI' },
  { settingKey: 'DefaultPageSize', settingValue: '20', description: 'Default items per page', groupName: 'Theme & UI' },
];

export default function AdminSettings() {
  const [settings, setSettings] = useState<AppSetting[]>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getSettings();
      if (res.data.success && res.data.data && res.data.data.length > 0) {
        const fetched = res.data.data.map((item: any) => ({
          id: item.id,
          settingKey: item.settingKey || item.key,
          settingValue: item.settingValue !== undefined ? String(item.settingValue) : (item.value !== undefined ? String(item.value) : ''),
          description: item.description,
          groupName: item.groupName,
        }));

        // Merge with defaults to ensure all keys are present
        const merged = [...DEFAULT_SETTINGS];
        fetched.forEach((f) => {
          const idx = merged.findIndex((m) => m.settingKey === f.settingKey);
          if (idx >= 0) {
            merged[idx] = { ...merged[idx], ...f };
          } else {
            merged.push(f);
          }
        });

        setSettings(merged);
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleChange = (key: string, val: string) => {
    setSettings((prev) =>
      prev.map((item) => (item.settingKey === key ? { ...item, settingValue: val } : item))
    );
  };

  const handleSaveSingle = async (key: string) => {
    const item = settings.find((s) => s.settingKey === key);
    if (!item) return;

    try {
      setSavingKey(key);
      setMessage(null);
      const res = await cricketApi.updateSetting(key, item.settingValue);
      if (res.data.success) {
        setMessage({ type: 'success', text: `Setting "${SETTING_METADATA[key]?.title || key}" updated successfully!` });
      } else {
        setMessage({ type: 'error', text: res.data.message || 'Failed to update setting' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || `Failed to update ${key}` });
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveAll = async () => {
    try {
      setSavingAll(true);
      setMessage(null);
      for (const item of settings) {
        await cricketApi.updateSetting(item.settingKey, item.settingValue);
      }
      setMessage({ type: 'success', text: 'All system settings have been saved successfully!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Failed to save all settings' });
    } finally {
      setSavingAll(false);
    }
  };

  const categories = ['ALL', 'General', 'Live Operations', 'Hero Algorithm', 'Theme & UI'];

  const filteredSettings = settings.filter((s) => {
    if (activeCategory === 'ALL') return true;
    const meta = SETTING_METADATA[s.settingKey];
    return meta?.category === activeCategory || s.groupName === activeCategory;
  });

  return (
    <div className="w-full space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/40 border border-slate-800 p-6 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-wider">
              <Settings className="w-3.5 h-3.5" />
              Global Application Config
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Platform System Settings</h1>
            <p className="text-slate-400 text-xs sm:text-sm max-w-2xl">
              This page allows administrators to control global configuration flags, live match polling refresh rates, platform branding titles, and the Hero Score engine parameters without restarting the server.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <button
              onClick={handleSaveAll}
              disabled={savingAll}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Save className={`w-4 h-4 ${savingAll ? 'animate-spin' : ''}`} />
              {savingAll ? 'Saving All Settings...' : 'Save All Changes'}
            </button>
          </div>
        </div>
      </div>

      {/* Info Card Explaining Use Case */}
      <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-500/20 flex items-start gap-3.5 text-xs text-slate-300">
        <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong className="text-indigo-300 font-bold block">What is the purpose of this page?</strong>
          <p className="text-slate-400 leading-relaxed">
            The <strong>Platform System Settings</strong> page is your master control panel for site-wide settings.
            Changes saved here are stored in the database and immediately apply to all connected fans, live matches, algorithms, and directory views.
          </p>
        </div>
      </div>

      {/* Toast Notification */}
      {message && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between gap-2 shadow-lg animate-fadeIn ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {message.text}
          </div>
          <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-white">
            ✕
          </button>
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-800">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeCategory === cat
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            {cat === 'ALL' ? 'All Settings (9)' : cat}
          </button>
        ))}
      </div>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredSettings.map((item) => {
          const meta = SETTING_METADATA[item.settingKey] || {
            title: item.settingKey,
            description: item.description || 'System configuration parameter',
            category: (item.groupName as any) || 'General',
            type: 'text',
            icon: <Sliders className="w-4 h-4 text-emerald-400" />,
            hint: ''
          };

          const isSaving = savingKey === item.settingKey;
          const isBoolean = meta.type === 'boolean' || item.settingValue === 'True' || item.settingValue === 'False';

          return (
            <div
              key={item.settingKey}
              className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-4 shadow-xl group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                      {meta.icon}
                    </div>
                    <div>
                      <h3 className="font-black text-white text-sm leading-tight">{meta.title}</h3>
                      <span className="text-[10px] text-emerald-400 font-mono font-bold">{item.settingKey}</span>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-[10px] text-slate-400 font-bold uppercase">
                    {meta.category}
                  </span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">{meta.description}</p>
              </div>

              {/* Input Controls */}
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-3">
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
                        item.settingValue.toLowerCase() === 'true' ? 'bg-emerald-500' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          item.settingValue.toLowerCase() === 'true' ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                    <span className="text-xs font-bold text-slate-200">
                      {item.settingValue.toLowerCase() === 'true' ? (
                        <span className="text-emerald-400">Enabled (True)</span>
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
                      className="w-9 h-9 rounded-xl border border-slate-700 bg-slate-950 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={item.settingValue}
                      onChange={(e) => handleChange(item.settingKey, e.target.value)}
                      placeholder="#10b981"
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                ) : (
                  <div className="flex-1">
                    <input
                      type={meta.type === 'number' ? 'number' : 'text'}
                      value={item.settingValue}
                      onChange={(e) => handleChange(item.settingKey, e.target.value)}
                      placeholder={meta.hint}
                      className="w-full px-3.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500 font-medium"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleSaveSingle(item.settingKey)}
                  disabled={isSaving}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-300 text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer shadow"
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
