import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Palette, X, Check, RotateCcw } from 'lucide-react';
import { THEME_PRESETS, useColorTheme } from '../../contexts/ColorThemeContext';
import { useAuth } from '../../contexts/AuthContext';

export const ThemeCustomizerDrawer: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const {
    presetId,
    primaryColor,
    accentColor,
    applyPreset,
    setCustomColors,
    resetToDefault,
  } = useColorTheme();

  // Only show and allow theme customization after login (never on /login)
  if (!isAuthenticated || location.pathname === '/login') {
    return null;
  }

  return (
    <>
      {/* Floating Bottom-Right Palette Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Personalize theme colors"
        title="Customize Theme Colors"
        style={{ width: '64px', height: '64px' }}
        className="fixed bottom-6 right-6 z-[60] rounded-full bg-[#131B2E] hover:bg-[#1C263F] border-2 border-slate-600/80 text-white shadow-[0_10px_35px_rgba(0,0,0,0.7)] flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
      >
        <Palette size={34} className="text-white" strokeWidth={2} />
      </button>

      {/* Backdrop */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-[2px] transition-opacity"
        />
      )}

      {/* Right Slide-Over Drawer: PERSONALIZE / Your Style */}
      <aside
        className={`fixed top-0 right-0 z-[80] h-full w-full max-w-[360px] bg-[#0B1120] border-l border-slate-800 shadow-2xl transform transition-transform duration-300 ease-out flex flex-col ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-800/80 flex items-start justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 block">
              PERSONALIZE
            </span>
            <h2 className="text-xl font-black text-white tracking-tight mt-0.5">
              Your Style
            </h2>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
              <Check className="w-3.5 h-3.5 text-sand" />
              <span>Preferences saved on this device</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close style customizer"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/70 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-5 space-y-6">
          {/* Theme Presets Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Theme presets
              </h3>
              <span className="text-[11px] text-slate-400 font-mono">
                {THEME_PRESETS.length} styles
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {THEME_PRESETS.map((preset) => {
                const isSelected = presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`group p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 border-sand ring-1 ring-sand/40 shadow-md'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div
                      className="w-full h-8 rounded-lg mb-2 flex items-center justify-end px-2 shadow-inner"
                      style={{ background: preset.gradient }}
                    >
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-black/50 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-200 truncate">
                        {preset.name}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Colors */}
          <div className="space-y-3 pt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Colors
              </h3>
              <span className="text-[11px] font-semibold text-sand">
                {presetId === 'custom' ? 'Custom Active' : 'Custom'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Primary Color Picker */}
              <label className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition cursor-pointer flex items-center gap-2.5">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setCustomColors(e.target.value, accentColor)}
                  className="w-8 h-8 rounded-lg border-0 bg-transparent cursor-pointer shrink-0 p-0"
                />
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-300 block">
                    Primary
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 uppercase block truncate">
                    {primaryColor}
                  </span>
                </div>
              </label>

              {/* Accent Color Picker */}
              <label className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition cursor-pointer flex items-center gap-2.5">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setCustomColors(primaryColor, e.target.value)}
                  className="w-8 h-8 rounded-lg border-0 bg-transparent cursor-pointer shrink-0 p-0"
                />
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-300 block">
                    Accent
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 uppercase block truncate">
                    {accentColor}
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Live Preview Strip */}
          <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Live Preview
            </span>
            <div className="flex items-center gap-2">
              <div
                className="flex-1 py-2 px-3 rounded-xl text-center text-xs font-bold shadow-sm"
                style={{ backgroundColor: primaryColor, color: accentColor }}
              >
                Primary CTA
              </div>
              <div
                className="py-2 px-3 rounded-xl text-xs font-bold border"
                style={{
                  borderColor: primaryColor,
                  color: accentColor,
                  backgroundColor: 'rgba(15, 23, 42, 0.9)',
                }}
              >
                Badge
              </div>
            </div>
          </div>
        </div>

        {/* Footer Reset */}
        <div className="p-5 border-t border-slate-800/80 bg-slate-950/60">
          <button
            type="button"
            onClick={resetToDefault}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-sand" />
            <span>Reset to Classic Heritage</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default ThemeCustomizerDrawer;
