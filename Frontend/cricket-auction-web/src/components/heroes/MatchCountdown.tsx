import React, { useState, useEffect } from 'react';
import { Clock, Calendar, MapPin, Award } from 'lucide-react';

interface MatchCountdownProps {
  matchDate: string;
  startTime?: string | null;
  status: string;
  variant?: 'pill' | 'card' | 'banner';
  tossWinnerName?: string | null;
  tossDecision?: string | null;
  venue?: string | null;
  city?: string | null;
  className?: string;
  onCountdownComplete?: () => void;
}

/**
 * Robustly parses matchDate and startTime to calculate target Date in client's local timezone.
 * Handles UTC strings (e.g. "2026-10-26T18:30:00Z" which is 27 Oct in IST) and TimeSpan ("12:30:00").
 */
export function getMatchStartDateTime(matchDate: string, startTime?: string | null): Date {
  const d = new Date(matchDate);
  if (isNaN(d.getTime())) return new Date();

  if (startTime) {
    const parts = startTime.split(':').map(Number);
    if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      const year = d.getFullYear();
      const month = d.getMonth();
      const date = d.getDate();
      const hours = parts[0];
      const minutes = parts[1];
      const seconds = parts[2] || 0;
      return new Date(year, month, date, hours, minutes, seconds);
    }
  }
  return d;
}

/**
 * Formats match schedule in human-readable local time (e.g., "Today at 12:30 PM", "Tomorrow at 2:00 PM")
 */
export function formatMatchSchedule(matchDate: string, startTime?: string | null): string {
  const target = getMatchStartDateTime(matchDate, startTime);
  const now = new Date();

  const isToday =
    target.getDate() === now.getDate() &&
    target.getMonth() === now.getMonth() &&
    target.getFullYear() === now.getFullYear();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    target.getDate() === tomorrow.getDate() &&
    target.getMonth() === tomorrow.getMonth() &&
    target.getFullYear() === tomorrow.getFullYear();

  const timeStr = target.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  if (isToday) return `Today at ${timeStr}`;
  if (isTomorrow) return `Tomorrow at ${timeStr}`;

  const dateStr = target.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  return `${dateStr} at ${timeStr}`;
}

export const MatchCountdown: React.FC<MatchCountdownProps> = ({
  matchDate,
  startTime,
  status,
  variant = 'pill',
  tossWinnerName,
  tossDecision,
  venue,
  city,
  className = '',
  onCountdownComplete,
}) => {
  const firedRef = React.useRef(false);
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    totalMs: number;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 });

  useEffect(() => {
    const calculateTime = () => {
      const target = getMatchStartDateTime(matchDate, startTime);
      const now = new Date();
      const diff = target.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: diff });
        if (!firedRef.current && onCountdownComplete) {
          firedRef.current = true;
          onCountdownComplete();
        }
      } else {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ days, hours, minutes, seconds, totalMs: diff });
      }
    };

    calculateTime();
    const timer = setInterval(calculateTime, 1000);
    return () => clearInterval(timer);
  }, [matchDate, startTime, onCountdownComplete]);

  const scheduleText = formatMatchSchedule(matchDate, startTime);
  const isImminent = timeLeft.totalMs <= 0;

  // 1. PILL VARIANT (For Match Cards in Lists / Grid)
  if (variant === 'pill') {
    return (
      <div className={`flex flex-col items-end gap-1 font-mono ${className}`}>
        {isImminent ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-300 border border-slate-800 text-[11px] font-bold animate-pulse">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Match Starting Soon</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-blue-600/15 text-blue-300 border border-blue-600/30 text-[11px] font-extrabold shadow-sm">
            <Clock className="w-3.5 h-3.5 text-blue-400 animate-spin" style={{ animationDuration: '6s' }} />
            <span>
              Starts in {timeLeft.days > 0 ? `${timeLeft.days}d ` : ''}
              {String(timeLeft.hours).padStart(2, '0')}h : {String(timeLeft.minutes).padStart(2, '0')}m :{' '}
              {String(timeLeft.seconds).padStart(2, '0')}s
            </span>
          </span>
        )}
        <span className="text-[10px] text-slate-400 font-sans font-semibold">
          {scheduleText}
        </span>
      </div>
    );
  }

  // 2. CRICBUZZ APP GRAND COUNTDOWN BANNER (For MatchDetailPage Header)
  return (
    <div className={`w-full py-4 text-center animate-fadeIn space-y-4 ${className}`}>
      {/* Top Countdown Label */}
      <div className="flex items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-600/10 border border-blue-600/30 text-blue-300 font-mono text-xs font-black uppercase tracking-widest shadow-inner">
          <Clock className="w-3.5 h-3.5 text-blue-400" />
          <span>{isImminent ? 'Match Commencing • Toss / First Ball' : 'Match Starts In'}</span>
        </span>
      </div>

      {/* Digital Flip Clock Counter Boxes */}
      {!isImminent ? (
        <div className="flex items-center justify-center gap-2 sm:gap-3 text-white font-mono">
          {timeLeft.days > 0 && (
            <>
              <div className="flex flex-col items-center">
                <div className="w-14 sm:w-16 h-14 sm:h-16 rounded-2xl bg-slate-950/90 border border-slate-700/80 shadow-2xl flex items-center justify-center text-2xl sm:text-3xl font-black text-blue-400">
                  {String(timeLeft.days).padStart(2, '0')}
                </div>
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold mt-1.5">Days</span>
              </div>
              <span className="text-xl sm:text-2xl font-black text-slate-600 pb-4">:</span>
            </>
          )}

          <div className="flex flex-col items-center">
            <div className="w-14 sm:w-16 h-14 sm:h-16 rounded-2xl bg-slate-950/90 border border-slate-700/80 shadow-2xl flex items-center justify-center text-2xl sm:text-3xl font-black text-white">
              {String(timeLeft.hours).padStart(2, '0')}
            </div>
            <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold mt-1.5">Hours</span>
          </div>

          <span className="text-xl sm:text-2xl font-black text-slate-600 pb-4">:</span>

          <div className="flex flex-col items-center">
            <div className="w-14 sm:w-16 h-14 sm:h-16 rounded-2xl bg-slate-950/90 border border-slate-700/80 shadow-2xl flex items-center justify-center text-2xl sm:text-3xl font-black text-white">
              {String(timeLeft.minutes).padStart(2, '0')}
            </div>
            <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold mt-1.5">Minutes</span>
          </div>

          <span className="text-xl sm:text-2xl font-black text-slate-600 pb-4">:</span>

          <div className="flex flex-col items-center">
            <div className="w-14 sm:w-16 h-14 sm:h-16 rounded-2xl bg-slate-950/90 border border-blue-600/50  flex items-center justify-center text-2xl sm:text-3xl font-black text-blue-400">
              {String(timeLeft.seconds).padStart(2, '0')}
            </div>
            <span className="text-[9px] uppercase tracking-wider text-blue-400 font-bold mt-1.5">Seconds</span>
          </div>
        </div>
      ) : (
        <div className="py-2 text-center">
          <p className="text-sm font-bold text-amber-300 font-mono">
            Scheduled time reached ({scheduleText}). Players taking the field!
          </p>
        </div>
      )}

      {/* Meta Strip: Schedule & Toss Info */}
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs text-slate-300 font-sans pt-1">
        <div className="flex items-center gap-1.5 text-slate-300">
          <Calendar className="w-3.5 h-3.5 text-blue-400" />
          <span className="font-semibold">{scheduleText} (Local Time)</span>
        </div>

        {venue && (
          <div className="flex items-center gap-1.5 text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            <span>{venue} {city ? `• ${city}` : ''}</span>
          </div>
        )}

        {tossWinnerName ? (
          <div className="flex items-center gap-1.5 font-bold text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-xl border border-amber-500/20">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>{tossWinnerName} won the toss &amp; elected to {tossDecision || 'bat'}</span>
          </div>
        ) : (
          <div className="text-slate-400 text-[11px] font-mono">
            Toss expected ~30 mins before match start
          </div>
        )}
      </div>
    </div>
  );
};
