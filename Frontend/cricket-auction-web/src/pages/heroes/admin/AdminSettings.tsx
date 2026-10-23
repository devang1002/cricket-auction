import React, { useEffect, useState } from 'react';
import { useSettings, useTheme, AppSettingItem } from '@/contexts/CricketHeroesSettingsContext';
import {
  Settings,
  Save,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Sliders,
  Layers,
  HelpCircle,
  Sun,
  Moon,
  Trophy,
  Gavel,
  Zap,
  Activity,
  RotateCcw,
  Check,
  ShieldAlert,
  Clock,
  Coins,
  Users
} from 'lucide-react';
import { formatCurrency } from '@/utils/formatters';

type SettingsTab = 'match' | 'tournament' | 'auction' | 'platform';

export default function AdminSettings() {
  const { allSettings, saveAllSettings, refreshSettings } = useSettings();
  const { theme, setTheme, isDark } = useTheme();

  // Active category tab
  const [activeTab, setActiveTab] = useState<SettingsTab>('match');

  // Form State for all useful cricket platform settings
  const [form, setForm] = useState({
    // Match & Live Scorer Engine
    DefaultMatchOvers: '20',
    MaxOversPerBowler: '4',
    WideBallRule: '1_run_rebowl',
    NoBallFreeHit: 'True',
    TieBreakerRule: 'super_over',
    LivePollingIntervalSec: '5',
    AutoCommentary: 'True',
    HeroScoreAutoRecalc: 'True',

    // Tournament & Standings
    PointsForWin: '2',
    PointsForTie: '1',
    PointsForLoss: '0',
    PlayoffCutoff: '4',
    NRRDecimals: '3',

    // Auction & Squad Rules
    DefaultInitialPurse: '1000000000',
    MinSquadSize: '15',
    MaxSquadSize: '25',
    MaxOverseasPlayers: '8',
    BidCountdownSeconds: '15',
    GoingTwiceGraceSeconds: '5',

    // Platform & Access
    AppName: 'CRICHEROES ARENA',
    AllowPublicRegistration: 'True',
    ThemeMode: 'dark',
    MaintenanceMode: 'False',
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Sync with loaded database settings
  useEffect(() => {
    if (allSettings && allSettings.length > 0) {
      setForm((prev) => {
        const updated = { ...prev };
        allSettings.forEach((item) => {
          if (item.settingKey in updated) {
            (updated as any)[item.settingKey] = item.settingValue;
          }
        });
        // Sync ThemeMode with active theme
        updated.ThemeMode = theme;
        return updated;
      });
    }
  }, [allSettings, theme]);

  const updateField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  // Reset to Official ICC / IPL Defaults
  const handleResetDefaults = () => {
    setForm({
      DefaultMatchOvers: '20',
      MaxOversPerBowler: '4',
      WideBallRule: '1_run_rebowl',
      NoBallFreeHit: 'True',
      TieBreakerRule: 'super_over',
      LivePollingIntervalSec: '5',
      AutoCommentary: 'True',
      HeroScoreAutoRecalc: 'True',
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
      AppName: 'CRICHEROES ARENA',
      AllowPublicRegistration: 'True',
      ThemeMode: theme,
      MaintenanceMode: 'False',
    });
    setMessage({
      type: 'success',
      text: 'Default tournament, scoring, and auction rules loaded. Click "Save All Settings" to apply to database.'
    });
  };

  // Save all settings to the backend database
  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      // If ThemeMode changed, apply it
      if (form.ThemeMode === 'dark' || form.ThemeMode === 'light') {
        setTheme(form.ThemeMode);
      }

      const settingsPayload: AppSettingItem[] = Object.entries(form).map(([key, value]) => ({
        settingKey: key,
        settingValue: String(value),
        groupName:
          key.startsWith('Points') || key === 'PlayoffCutoff' || key === 'NRRDecimals'
            ? 'Tournament'
            : key.startsWith('DefaultInitial') || key.includes('Squad') || key.includes('Bid') || key.includes('Grace') || key.includes('Overseas')
            ? 'Auction'
            : key === 'AppName' || key === 'AllowPublicRegistration' || key === 'ThemeMode' || key === 'MaintenanceMode'
            ? 'Platform'
            : 'Match'
      }));

      const ok = await saveAllSettings(settingsPayload);
      if (ok) {
        setMessage({
          type: 'success',
          text: 'All settings saved to database successfully! Changes are now active site-wide.'
        });
      } else {
        setMessage({
          type: 'error',
          text: 'Failed to persist some settings. Please check server connection.'
        });
      }
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err?.message || 'Error occurred while saving settings.'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn pb-12">
      
      {/* 1. Header Banner */}
      <div className="relative rounded-3xl overflow-hidden glass-panel bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-60 h-60 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 w-60 h-60 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-600 dark:text-teal-400 text-xs font-bold uppercase tracking-wider font-mono">
              <Settings className="w-3.5 h-3.5" />
              Tournament & Engine Console
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-display">
              Platform & Cricket Rules Settings
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm max-w-2xl font-mono">
              Configure official match scoring laws, auction purse limits, points table scoring rules, and platform access in real-time.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer font-mono"
              title="Reset to official ICC/IPL tournament defaults"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span>Reset Defaults</span>
            </button>

            <button
              type="button"
              onClick={() => refreshSettings()}
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 transition cursor-pointer"
              title="Reload from Database"
            >
              <RefreshCw className="w-4 h-4 text-teal-400" />
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 via-emerald-500 to-teal-600 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-teal-500/25 active:scale-95 transition disabled:opacity-50 cursor-pointer flex items-center gap-2 font-mono"
            >
              <Save className={`w-4 h-4 ${saving ? 'animate-spin' : ''}`} />
              <span>{saving ? 'Saving...' : 'Save All Changes'}</span>
            </button>
          </div>
        </div>

        {/* Live Engine Snapshot Pill Bar */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center gap-3 overflow-x-auto text-xs font-mono">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-teal-400" />
            Active Config:
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/25 text-teal-400 font-bold">
              🏏 {form.DefaultMatchOvers} Overs
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 font-bold">
              🎯 {form.MaxOversPerBowler} Ov/Bowler
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-400 font-bold">
              ⚡ Free Hit: {form.NoBallFreeHit === 'True' ? 'ON' : 'OFF'}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 font-bold">
              🔨 {formatCurrency(Number(form.DefaultInitialPurse))} Purse
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-purple-500/10 border border-purple-500/25 text-purple-400 font-bold">
              👥 {form.MinSquadSize}-{form.MaxSquadSize} Squad
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 font-bold">
              🏆 Win: {form.PointsForWin} pts
            </span>
          </div>
        </div>
      </div>

      {/* 2. Toast Notification */}
      {message && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between gap-3 shadow-lg animate-fadeIn ${
            message.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400'
              : 'bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/30 text-rose-800 dark:text-rose-400'
          }`}
        >
          <div className="flex items-center gap-2 font-mono">
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer px-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. Category Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('match')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 font-mono cursor-pointer ${
            activeTab === 'match'
              ? 'bg-teal-500 text-slate-950 font-black shadow-lg shadow-teal-500/20'
              : 'glass-panel bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Match & Scorer Engine</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tournament')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 font-mono cursor-pointer ${
            activeTab === 'tournament'
              ? 'bg-teal-500 text-slate-950 font-black shadow-lg shadow-teal-500/20'
              : 'glass-panel bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Tournament & Points</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('auction')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 font-mono cursor-pointer ${
            activeTab === 'auction'
              ? 'bg-teal-500 text-slate-950 font-black shadow-lg shadow-teal-500/20'
              : 'glass-panel bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Gavel className="w-4 h-4" />
          <span>Auction & Squad Rules</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('platform')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 font-mono cursor-pointer ${
            activeTab === 'platform'
              ? 'bg-teal-500 text-slate-950 font-black shadow-lg shadow-teal-500/20'
              : 'glass-panel bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Platform & Security</span>
        </button>
      </div>

      {/* 4. TAB CONTENT */}

      {/* TAB 1: MATCH & SCORER ENGINE */}
      {activeTab === 'match' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          
          {/* Card: Default Match Format / Overs */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Default Match Overs</h3>
                  <span className="text-[10px] text-teal-500 font-mono">DefaultMatchOvers</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-teal-400">{form.DefaultMatchOvers} Overs</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Sets default overs per side when creating new fixtures or starting live scoring sessions.
            </p>
            <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex-wrap">
              {['10', '20', '50'].map((ov) => (
                <button
                  key={ov}
                  type="button"
                  onClick={() => {
                    updateField('DefaultMatchOvers', ov);
                    updateField('MaxOversPerBowler', ov === '10' ? '2' : ov === '20' ? '4' : '10');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition cursor-pointer ${
                    form.DefaultMatchOvers === ov
                      ? 'bg-teal-500 text-slate-950 font-black shadow-md'
                      : 'bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {ov === '10' ? '10 Ov (T10)' : ov === '20' ? '20 Ov (T20)' : '50 Ov (ODI)'}
                </button>
              ))}
              <div className="flex items-center gap-1.5 ml-auto">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={form.DefaultMatchOvers}
                  onChange={(e) => updateField('DefaultMatchOvers', e.target.value)}
                  className="w-16 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs font-mono text-center text-white"
                />
                <span className="text-xs text-slate-500 font-mono">ov</span>
              </div>
            </div>
          </div>

          {/* Card: Max Overs Per Bowler */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Max Overs Per Bowler</h3>
                  <span className="text-[10px] text-cyan-500 font-mono">MaxOversPerBowler</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-cyan-400">{form.MaxOversPerBowler} Overs Max</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Maximum bowling quota for an individual bowler (typically 20% of total match overs: 4 in T20, 10 in ODI).
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Quota Stepper:</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateField('MaxOversPerBowler', String(Math.max(1, Number(form.MaxOversPerBowler) - 1)))}
                  className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-white font-bold text-sm flex items-center justify-center cursor-pointer hover:bg-slate-800"
                >
                  -
                </button>
                <span className="w-8 text-center text-sm font-mono font-black text-white">{form.MaxOversPerBowler}</span>
                <button
                  type="button"
                  onClick={() => updateField('MaxOversPerBowler', String(Math.min(25, Number(form.MaxOversPerBowler) + 1)))}
                  className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-white font-bold text-sm flex items-center justify-center cursor-pointer hover:bg-slate-800"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Card: No-Ball Free Hit Rule */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">No-Ball Free Hit Penalty</h3>
                  <span className="text-[10px] text-amber-500 font-mono">NoBallFreeHit</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-amber-400">
                {form.NoBallFreeHit === 'True' ? 'Free Hit ON' : 'Free Hit OFF'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              When enabled, any front-foot or height No-Ball awards +1 run penalty and grants a Free Hit on the subsequent delivery.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Free Hit Enforcement:</span>
              <button
                type="button"
                onClick={() => updateField('NoBallFreeHit', form.NoBallFreeHit === 'True' ? 'False' : 'True')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  form.NoBallFreeHit === 'True' ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    form.NoBallFreeHit === 'True' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Card: Wide Ball Law */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Wide Ball Penalty Rule</h3>
                  <span className="text-[10px] text-orange-500 font-mono">WideBallRule</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Configures extra runs and re-bowl requirements for wide balls across domestic and tournament matches.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              {[
                { key: '1_run_rebowl', label: '1 Run + Re-bowl', desc: 'Standard ICC Rule' },
                { key: '2_runs_no_rebowl', label: '2 Runs (No Re-bowl)', desc: 'Box / Gwalior Rule' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => updateField('WideBallRule', opt.key)}
                  className={`p-2.5 rounded-xl text-left border transition cursor-pointer font-mono ${
                    form.WideBallRule === opt.key
                      ? 'bg-orange-500/15 border-orange-500/40 text-orange-300 font-bold'
                      : 'bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="text-xs font-bold text-white">{opt.label}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Card: Tie-Breaker Rule */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Tie-Breaker Method</h3>
                  <span className="text-[10px] text-purple-500 font-mono">TieBreakerRule</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Protocol invoked when scores are level at the conclusion of both innings in knockout fixtures.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              {[
                { key: 'super_over', label: 'Super Over', desc: '1 Over Eliminator' },
                { key: 'shared', label: 'Shared Points', desc: 'Split 1 pt each' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => updateField('TieBreakerRule', opt.key)}
                  className={`p-2.5 rounded-xl text-left border transition cursor-pointer font-mono ${
                    form.TieBreakerRule === opt.key
                      ? 'bg-purple-500/15 border-purple-500/40 text-purple-300 font-bold'
                      : 'bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="text-xs font-bold text-white">{opt.label}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Card: Live Scorer Refresh Rate */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Radio className="w-4 h-4 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Live Scorer Auto-Poll Rate</h3>
                  <span className="text-[10px] text-emerald-500 font-mono">LivePollingIntervalSec</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400">{form.LivePollingIntervalSec}s Interval</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              How frequently live match deliveries, striker states, and ball-by-ball tickers update for connected spectators.
            </p>
            <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              {['3', '5', '10'].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => updateField('LivePollingIntervalSec', sec)}
                  className={`flex-1 py-2 rounded-xl text-xs font-mono font-bold transition cursor-pointer text-center ${
                    form.LivePollingIntervalSec === sec
                      ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                      : 'bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {sec}s {sec === '3' ? '(Real-Time)' : sec === '5' ? '(Standard)' : '(Eco)'}
                </button>
              ))}
            </div>
          </div>

          {/* Card: Auto-Recalculate Hero Ratings */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Auto-Recalculate Hero Scores</h3>
                  <span className="text-[10px] text-indigo-500 font-mono">HeroScoreAutoRecalc</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-indigo-400">
                {form.HeroScoreAutoRecalc === 'True' ? 'Active' : 'Disabled'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              When an admin marks a match as Completed, automatically recalculate player hero scores, rankings, and Orange/Purple caps.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Algorithm Trigger:</span>
              <button
                type="button"
                onClick={() => updateField('HeroScoreAutoRecalc', form.HeroScoreAutoRecalc === 'True' ? 'False' : 'True')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  form.HeroScoreAutoRecalc === 'True' ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    form.HeroScoreAutoRecalc === 'True' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Card: Auto-Generate Commentary */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
                  <Radio className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Auto-Generate Commentary</h3>
                  <span className="text-[10px] text-teal-500 font-mono">AutoCommentary</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-teal-400">
                {form.AutoCommentary === 'True' ? 'Enabled' : 'Manual'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Automatically generates realistic ball-by-ball text commentary lines (e.g. "Kumar to Seifert, 1 run") during live scoring.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Live Commentary Generator:</span>
              <button
                type="button"
                onClick={() => updateField('AutoCommentary', form.AutoCommentary === 'True' ? 'False' : 'True')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  form.AutoCommentary === 'True' ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    form.AutoCommentary === 'True' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: TOURNAMENT & POINTS RULES */}
      {activeTab === 'tournament' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          
          {/* Card: Points For Win */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Points Awarded for Win</h3>
                  <span className="text-[10px] text-emerald-500 font-mono">PointsForWin</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400">{form.PointsForWin} Points</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              League standings points credited to the winning franchise (Standard: 2 points across IPL & ICC).
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Win Value:</span>
              <div className="flex items-center gap-2">
                {[2, 3, 4].map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => updateField('PointsForWin', String(pt))}
                    className={`w-10 h-8 rounded-xl font-mono text-xs font-bold transition cursor-pointer ${
                      form.PointsForWin === String(pt)
                        ? 'bg-emerald-500 text-slate-950 font-black'
                        : 'bg-slate-100 dark:bg-slate-950 text-slate-400 border border-slate-300 dark:border-slate-800'
                    }`}
                  >
                    +{pt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card: Points For Tie / Washout */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Points for Tie / No Result</h3>
                  <span className="text-[10px] text-amber-500 font-mono">PointsForTie</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-amber-400">{form.PointsForTie} Point</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Points awarded to each franchise if a match ends in an unresolved tie or rain washout (Standard: 1 pt).
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Tie Value:</span>
              <div className="flex items-center gap-2">
                {[0, 1].map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => updateField('PointsForTie', String(pt))}
                    className={`w-10 h-8 rounded-xl font-mono text-xs font-bold transition cursor-pointer ${
                      form.PointsForTie === String(pt)
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : 'bg-slate-100 dark:bg-slate-950 text-slate-400 border border-slate-300 dark:border-slate-800'
                    }`}
                  >
                    +{pt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card: Playoff Qualification Cutoff */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Playoff Cutoff Spots</h3>
                  <span className="text-[10px] text-cyan-500 font-mono">PlayoffCutoff</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-cyan-400">Top {form.PlayoffCutoff} Teams</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Number of top-ranked franchises flagged with the green "Playoff" badge on the live points table standings.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Qualifying Franchises:</span>
              <div className="flex items-center gap-2">
                {[2, 4, 6, 8].map((cut) => (
                  <button
                    key={cut}
                    type="button"
                    onClick={() => updateField('PlayoffCutoff', String(cut))}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition cursor-pointer ${
                      form.PlayoffCutoff === String(cut)
                        ? 'bg-cyan-500 text-slate-950 font-black'
                        : 'bg-slate-100 dark:bg-slate-950 text-slate-400 border border-slate-300 dark:border-slate-800'
                    }`}
                  >
                    Top {cut}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card: Net Run Rate Precision */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Net Run Rate (NRR) Decimals</h3>
                  <span className="text-[10px] text-purple-500 font-mono">NRRDecimals</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-purple-400">{form.NRRDecimals} Decimals</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Decimal places used for calculating and rendering Net Run Rate (e.g. +1.450 vs +1.45).
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Decimal Format:</span>
              <div className="flex items-center gap-2">
                {['2', '3'].map((dec) => (
                  <button
                    key={dec}
                    type="button"
                    onClick={() => updateField('NRRDecimals', dec)}
                    className={`px-4 py-1.5 rounded-xl font-mono text-xs font-bold transition cursor-pointer ${
                      form.NRRDecimals === dec
                        ? 'bg-purple-500 text-slate-950 font-black'
                        : 'bg-slate-100 dark:bg-slate-950 text-slate-400 border border-slate-300 dark:border-slate-800'
                    }`}
                  >
                    {dec === '3' ? '+0.450 (Standard 3)' : '+0.45 (2 Decimals)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB 3: AUCTION & SQUAD RULES */}
      {activeTab === 'auction' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          
          {/* Card: Default Franchise Initial Purse */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Default Franchise Purse Budget</h3>
                  <span className="text-[10px] text-emerald-500 font-mono">DefaultInitialPurse</span>
                </div>
              </div>
              <span className="text-xs font-mono font-black text-emerald-400">
                {formatCurrency(Number(form.DefaultInitialPurse))}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Default starting treasury purse assigned to newly registered franchises participating in auctions.
            </p>
            <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex-wrap">
              {[
                { label: '₹50 Cr', val: '500000000' },
                { label: '₹80 Cr', val: '800000000' },
                { label: '₹100 Cr', val: '1000000000' },
                { label: '₹120 Cr', val: '1200000000' },
              ].map((b) => (
                <button
                  key={b.val}
                  type="button"
                  onClick={() => updateField('DefaultInitialPurse', b.val)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition cursor-pointer ${
                    form.DefaultInitialPurse === b.val
                      ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                      : 'bg-slate-100 dark:bg-slate-950 text-slate-400 border border-slate-300 dark:border-slate-800'
                  }`}
                >
                  {b.label}
                </button>
              ))}
              <div className="w-full mt-2">
                <input
                  type="number"
                  value={form.DefaultInitialPurse}
                  onChange={(e) => updateField('DefaultInitialPurse', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs font-mono text-white"
                />
              </div>
            </div>
          </div>

          {/* Card: Squad Capacity Min & Max */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Squad Player Limits (Min / Max)</h3>
                  <span className="text-[10px] text-teal-500 font-mono">MinSquadSize / MaxSquadSize</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-teal-400">{form.MinSquadSize} to {form.MaxSquadSize} Players</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Defines minimum roster threshold required for league eligibility and maximum cap allowed per squad.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-mono uppercase font-bold">Min Roster Size:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="11"
                    max="20"
                    value={form.MinSquadSize}
                    onChange={(e) => updateField('MinSquadSize', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs font-mono text-center text-white font-bold"
                  />
                  <span className="text-xs text-slate-500 font-mono">min</span>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-mono uppercase font-bold">Max Roster Cap:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="15"
                    max="35"
                    value={form.MaxSquadSize}
                    onChange={(e) => updateField('MaxSquadSize', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs font-mono text-center text-white font-bold"
                  />
                  <span className="text-xs text-slate-500 font-mono">max</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card: Max Overseas Players */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Overseas Player Quota Limit</h3>
                  <span className="text-[10px] text-amber-500 font-mono">MaxOverseasPlayers</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-amber-400">Max {form.MaxOverseasPlayers} Overseas</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Enforces the maximum number of international players any single franchise can acquire during bidding.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Overseas Limit:</span>
              <div className="flex items-center gap-2">
                {[6, 8, 9, 10].map((ov) => (
                  <button
                    key={ov}
                    type="button"
                    onClick={() => updateField('MaxOverseasPlayers', String(ov))}
                    className={`w-10 h-8 rounded-xl font-mono text-xs font-bold transition cursor-pointer ${
                      form.MaxOverseasPlayers === String(ov)
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : 'bg-slate-100 dark:bg-slate-950 text-slate-400 border border-slate-300 dark:border-slate-800'
                    }`}
                  >
                    {ov}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card: Bid Countdown Timer */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Live Bid Countdown Duration</h3>
                  <span className="text-[10px] text-rose-500 font-mono">BidCountdownSeconds</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-rose-400">{form.BidCountdownSeconds} Seconds</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Timer allotted per bid round before the auctioneer calls "Going Twice" and drops the hammer.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Countdown Speed:</span>
              <div className="flex items-center gap-2">
                {[
                  { s: '15', l: '15s (Fast)' },
                  { s: '20', l: '20s (Standard)' },
                  { s: '30', l: '30s (Deliberate)' },
                ].map((item) => (
                  <button
                    key={item.s}
                    type="button"
                    onClick={() => updateField('BidCountdownSeconds', item.s)}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition cursor-pointer ${
                      form.BidCountdownSeconds === item.s
                        ? 'bg-rose-500 text-white font-black shadow-md'
                        : 'bg-slate-100 dark:bg-slate-950 text-slate-400 border border-slate-300 dark:border-slate-800'
                    }`}
                  >
                    {item.l}
                  </button>
                ))}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB 4: PLATFORM & SECURITY */}
      {activeTab === 'platform' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          
          {/* Card: Platform Brand Name */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Platform Brand Name</h3>
                  <span className="text-[10px] text-teal-500 font-mono">AppName</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Application title shown across browser tabs, navbar brand crest, and official match reports.
            </p>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <input
                type="text"
                value={form.AppName}
                onChange={(e) => updateField('AppName', e.target.value)}
                placeholder="e.g. CRICHEROES ARENA"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs font-mono text-white font-bold"
              />
            </div>
          </div>

          {/* Card: Theme Mode */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  {isDark ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Visual Theme Mode</h3>
                  <span className="text-[10px] text-amber-500 font-mono">ThemeMode</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-teal-400 uppercase">{theme}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Toggle interface presentation between High-Tech Stadium Dark Theme and Clean Daylight Theme.
            </p>
            <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setTheme('dark');
                  updateField('ThemeMode', 'dark');
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-teal-500 text-slate-950 font-black shadow-md'
                    : 'bg-slate-100 dark:bg-slate-950 text-slate-400 border border-slate-300 dark:border-slate-800'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Stadium Dark</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTheme('light');
                  updateField('ThemeMode', 'light');
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  theme === 'light'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                    : 'bg-slate-100 dark:bg-slate-950 text-slate-400 border border-slate-300 dark:border-slate-800'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Daylight Light</span>
              </button>
            </div>
          </div>

          {/* Card: Allow Public Registration */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Public Fan & Player Registration</h3>
                  <span className="text-[10px] text-teal-500 font-mono">AllowPublicRegistration</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-teal-400">
                {form.AllowPublicRegistration === 'True' ? 'Open' : 'Restricted'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              When enabled, new users, fans, and prospective franchise bidders can register accounts from the login screen.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Public Sign-up:</span>
              <button
                type="button"
                onClick={() => updateField('AllowPublicRegistration', form.AllowPublicRegistration === 'True' ? 'False' : 'True')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  form.AllowPublicRegistration === 'True' ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    form.AllowPublicRegistration === 'True' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Card: Maintenance Mode */}
          <div className="p-5 rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Scoring Maintenance Lock</h3>
                  <span className="text-[10px] text-rose-500 font-mono">MaintenanceMode</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-rose-400">
                {form.MaintenanceMode === 'True' ? 'Lock ON' : 'Normal'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono text-[11px]">
              Locks live scoring engines into read-only mode to prevent edits while database audits or seed imports occur.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-mono">Scoring Lock:</span>
              <button
                type="button"
                onClick={() => updateField('MaintenanceMode', form.MaintenanceMode === 'True' ? 'False' : 'True')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  form.MaintenanceMode === 'True' ? 'bg-rose-500' : 'bg-slate-300 dark:bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    form.MaintenanceMode === 'True' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

        </div>
      )}

      {/* 5. Bottom Save Action Floating Bar */}
      <div className="sticky bottom-4 z-20 rounded-2xl p-4 bg-slate-900/95 border border-teal-500/40 shadow-2xl flex items-center justify-between gap-4 backdrop-blur-md">
        <div className="flex items-center gap-2.5 text-xs text-slate-300 font-mono">
          <HelpCircle className="w-4 h-4 text-teal-400 shrink-0" />
          <span>Settings persist directly to database and sync in real-time across match consoles & spectators.</span>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-teal-500/25 active:scale-95 transition disabled:opacity-50 cursor-pointer flex items-center gap-2 font-mono shrink-0"
        >
          <Save className={`w-4 h-4 ${saving ? 'animate-spin' : ''}`} />
          <span>{saving ? 'Saving...' : 'Save All Settings'}</span>
        </button>
      </div>

    </div>
  );
}
