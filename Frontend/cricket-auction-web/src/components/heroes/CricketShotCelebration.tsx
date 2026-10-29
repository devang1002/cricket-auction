import React, { useEffect, useState } from 'react';
import { Zap, Flame, X } from 'lucide-react';

export interface CricketShotEvent {
  type: 'FOUR' | 'SIX';
  batsmanName?: string;
  runs?: number;
  bowlerName?: string;
  ballDetails?: string;
  distanceMeters?: number;
  id?: string | number;
}

interface CricketShotCelebrationProps {
  event: CricketShotEvent | null;
  onClose: () => void;
  autoCloseMs?: number;
}

/**
 * Compact, non-intrusive cricket broadcast notification (reference: CricHeroes / Cricbuzz / Hotstar)
 * Floats gracefully at the top without covering or darkening the viewer screen.
 * Operates completely silently (zero sound).
 */
export const CricketShotCelebration: React.FC<CricketShotCelebrationProps> = ({
  event,
  onClose,
  autoCloseMs = 3000
}) => {
  const [distance] = useState<number>(() => Math.floor(Math.random() * 26) + 85); // 85m - 110m
  const [progress, setProgress] = useState<number>(100);

  useEffect(() => {
    if (!event) return;

    setProgress(100);
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / autoCloseMs) * 100);
      setProgress(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        onClose();
      }
    }, 40);

    return () => clearInterval(interval);
  }, [event?.id, event?.type, onClose, autoCloseMs]);

  if (!event) return null;

  const isSix = event.type === 'SIX';
  const displayDistance = event.distanceMeters || distance;

  return (
    <aside
      aria-label="Cricket Shot Alert"
      className="fixed top-5 left-1/2 -translate-x-1/2 z-50 pointer-events-auto w-[92vw] max-w-[420px] select-none animate-in fade-in slide-in-from-top-4 duration-300"
    >
      <div
        className={`relative overflow-hidden rounded-2xl p-3.5 backdrop-blur-xl shadow-2xl border transition-all duration-300 ${
          isSix
            ? 'bg-slate-950/95 border-amber-400/80 shadow-md'
            : 'bg-slate-950/95 border-blue-500/80 shadow-md'
        }`}
      >
        <div className="relative z-10 flex items-center justify-between gap-3">
          {/* Left: Animated Cricket Ball Icon Badge */}
          <div className="relative shrink-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black shadow-lg ${
                isSix
                  ? 'bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-600 text-slate-950  shadow-sm animate-badge-six'
                  : 'bg-gradient-to-tr from-blue-400 via-blue-500 to-blue-600 text-slate-950  shadow-sm animate-badge-four'
              }`}
            >
              {isSix ? (
                <Flame className="w-6 h-6 fill-slate-950" />
              ) : (
                <Zap className="w-6 h-6 fill-slate-950" />
              )}
            </div>
            {/* Spinning cricket ball mini-tag */}
            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-red-600 border border-white shadow-xs flex items-center justify-center">
              <div className="w-full h-[1px] bg-white transform rotate-45" />
            </div>
          </div>

          {/* Center: Shot Title, Batter & Commentary */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`font-black text-lg tracking-tight font-display italic leading-none ${
                  isSix
                    ? 'text-amber-400 '
                    : 'text-blue-400 '
                }`}
              >
                {isSix ? 'SIX! MAXIMUM' : 'FOUR! BOUNDARY'}
              </span>

              {isSix && (
                <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-slate-800">
                  {displayDistance}m
                </span>
              )}
            </div>

            <p className="text-xs font-mono font-bold text-white truncate mt-0.5">
              {event.batsmanName || 'Striker'}
              <span className="text-slate-400 font-normal">
                {isSix ? ' launches into the stands 🚀' : ' finds the fence ⚡'}
              </span>
            </p>
          </div>

          {/* Right: +Runs pill & Dismiss Button */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`text-xs font-mono font-black px-2.5 py-1 rounded-xl shadow-inner ${
                isSix
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-blue-400 text-slate-950'
              }`}
            >
              {isSix ? '+6' : '+4'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom Shrinking Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-slate-800">
          <div
            className={`h-full transition-all duration-75 ${
              isSix ? 'bg-gradient-to-r from-amber-400 to-rose-500' : 'bg-gradient-to-r from-blue-400 to-blue-400'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </aside>
  );
};
