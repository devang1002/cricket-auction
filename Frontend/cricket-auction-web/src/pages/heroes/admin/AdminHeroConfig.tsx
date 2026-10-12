import React, { useEffect, useState } from 'react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { HeroScoreConfig } from '@/types/cricketHeroes';
import {
  Sparkles,
  Sliders,
  RotateCcw,
  Save,
  CheckCircle2,
  AlertTriangle,
  Info,
  Layers,
  Award,
  Flame,
  Target,
  ShieldAlert,
} from 'lucide-react';

export default function AdminHeroConfig() {
  const [config, setConfig] = useState<HeroScoreConfig>({
    id: 1,
    configName: 'Default Hero Score Config',
    performanceWeight: 30,
    consistencyWeight: 20,
    recentFormWeight: 20,
    matchImpactWeight: 15,
    awardsWeight: 10,
    bigMatchWeight: 5,
    isActive: true,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getHeroConfig();
      if (res.data.success && res.data.data) {
        setConfig(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching hero config:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const totalWeight =
    (config.performanceWeight || 0) +
    (config.consistencyWeight || 0) +
    (config.recentFormWeight || 0) +
    (config.matchImpactWeight || 0) +
    (config.awardsWeight || 0) +
    (config.bigMatchWeight || 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await cricketApi.updateHeroConfig(config);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'Algorithm weights successfully saved!' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to update configuration' });
    } finally {
      setSaving(false);
    }
  };

  const handleRecalculate = async () => {
    try {
      setRecalculating(true);
      setMessage(null);
      const res = await cricketApi.recalculateHeroScores();
      if (res.data.success) {
        setMessage({
          type: 'success',
          text: 'Triggered dynamic recalculation. All player Hero Scores have been refreshed in database!',
        });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to recalculate player scores' });
    } finally {
      setRecalculating(false);
    }
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-400 fill-amber-400" /> Hero Score™ Formula Engine Configuration
          </h1>
          <p className="text-xs text-slate-400">
            Tune the mathematical factor weights that calculate real-time 0–100 Hero Ratings for players across all formats.
          </p>
        </div>

        <button
          onClick={handleRecalculate}
          disabled={recalculating}
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-2 border border-slate-700 shadow-lg disabled:opacity-50"
        >
          <RotateCcw className={`w-4 h-4 text-emerald-400 ${recalculating ? 'animate-spin' : ''}`} />
          {recalculating ? 'Recalculating Scores...' : 'Recalculate All Players'}
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sliders Form */}
        <form onSubmit={handleSave} className="lg:col-span-8 space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" /> Dynamic Weight Distribution
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Total Sum:</span>
                <span
                  className={`text-xs font-black font-mono px-2 py-0.5 rounded-md ${
                    totalWeight === 100
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                  }`}
                >
                  {totalWeight}%
                </span>
              </div>
            </div>

            {/* Performance Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-white flex items-center gap-2">
                  <Target className="w-4 h-4 text-emerald-400" /> 1. Career Base Performance (Avg, Strike Rate, Runs/Wickets)
                </span>
                <span className="text-emerald-400 font-mono">{config.performanceWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={config.performanceWeight}
                onChange={(e) => setConfig({ ...config, performanceWeight: Number(e.target.value) })}
                className="w-full accent-emerald-500 bg-slate-950 h-2 rounded-lg cursor-pointer"
              />
            </div>

            {/* Consistency Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-400" /> 2. Statistical Consistency (Conversion Rates & Dot-ball Ratio)
                </span>
                <span className="text-indigo-400 font-mono">{config.consistencyWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                value={config.consistencyWeight}
                onChange={(e) => setConfig({ ...config, consistencyWeight: Number(e.target.value) })}
                className="w-full accent-indigo-500 bg-slate-950 h-2 rounded-lg cursor-pointer"
              />
            </div>

            {/* Recent Form Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" /> 3. Recent 10 Match Form Index
                </span>
                <span className="text-amber-400 font-mono">{config.recentFormWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                value={config.recentFormWeight}
                onChange={(e) => setConfig({ ...config, recentFormWeight: Number(e.target.value) })}
                className="w-full accent-amber-500 bg-slate-950 h-2 rounded-lg cursor-pointer"
              />
            </div>

            {/* Match Impact Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-400" /> 4. Match-Winning Impact & Crucial Partnership Ratio
                </span>
                <span className="text-teal-400 font-mono">{config.matchImpactWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                value={config.matchImpactWeight}
                onChange={(e) => setConfig({ ...config, matchImpactWeight: Number(e.target.value) })}
                className="w-full accent-teal-500 bg-slate-950 h-2 rounded-lg cursor-pointer"
              />
            </div>

            {/* Awards Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-purple-400" /> 5. Player of Match Awards & Milestone Multipliers
                </span>
                <span className="text-purple-400 font-mono">{config.awardsWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                value={config.awardsWeight}
                onChange={(e) => setConfig({ ...config, awardsWeight: Number(e.target.value) })}
                className="w-full accent-purple-500 bg-slate-950 h-2 rounded-lg cursor-pointer"
              />
            </div>

            {/* Big Match Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-400" /> 6. ICC Knockout / Tournament Finals Clutch Multiplier
                </span>
                <span className="text-rose-400 font-mono">{config.bigMatchWeight}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={25}
                value={config.bigMatchWeight}
                onChange={(e) => setConfig({ ...config, bigMatchWeight: Number(e.target.value) })}
                className="w-full accent-rose-500 bg-slate-950 h-2 rounded-lg cursor-pointer"
              />
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <div className="text-[11px] text-slate-400">
                Formula scales 0–100 automatically upon server calculation.
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Algorithm Weights'}
              </button>
            </div>
          </div>
        </form>

        {/* Info & Formula Breakdown */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl text-xs">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Info className="w-4 h-4 text-emerald-400" /> Mathematical Model
            </div>
            <p className="text-slate-400 leading-relaxed">
              The Cricket Heroes algorithm combines multi-format averages, strike rates, recent match momentum, and situational impact to evaluate modern legends objectively.
            </p>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="text-slate-300 font-bold">Score Tiers:</div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-amber-400 font-bold">90 – 100</span>
                <span className="text-slate-300">Immortal Legend Tier</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-emerald-400 font-bold">80 – 89</span>
                <span className="text-slate-300">Elite World-Class Hero</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-indigo-400 font-bold">70 – 79</span>
                <span className="text-slate-300">High-Impact Professional</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400 font-bold">Below 70</span>
                <span className="text-slate-300">Developing Contender</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
