import React, { useEffect } from 'react';

export interface ScoreSideShotEvent {
  type: 'FOUR' | 'SIX' | 'WICKET';
  batsmanName?: string;
  runs?: number;
  bowlerName?: string;
  wicketType?: string;
  distanceMeters?: number;
  id?: string | number;
}

interface ScoreSideShotAnimationProps {
  event: ScoreSideShotEvent | null;
  onClose?: () => void;
  autoCloseMs?: number;
}

export const ScoreSideShotAnimation: React.FC<ScoreSideShotAnimationProps> = ({
  event,
  onClose,
  autoCloseMs = 2300 // 2.3 seconds (2 to 3 seconds window)
}) => {
  useEffect(() => {
    if (!event) return;
    const timer = setTimeout(() => {
      onClose?.();
    }, autoCloseMs);
    return () => clearTimeout(timer);
  }, [event?.id, event?.type, onClose, autoCloseMs]);

  if (!event) return null;

  const isSix = event.type === 'SIX';
  const isFour = event.type === 'FOUR';
  const isWicket = event.type === 'WICKET';

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none animate-in fade-in zoom-in-95 duration-200"
    >
      {/* Ambient Radial Backlight Glow Behind Text and Ball */}
      <div
        className={`absolute w-full max-w-lg h-56 rounded-full blur-3xl pointer-events-none opacity-60 animate-pulse ${
          isWicket
            ? 'bg-rose-600/45'
            : isSix
            ? 'bg-cyan-500/35'
            : 'bg-emerald-500/35'
        }`}
      />

      {/* Main Container positioned across the score card */}
      <div className="relative w-full max-w-2xl h-52 sm:h-64 flex flex-col items-center justify-center overflow-visible select-none">
        
        {/* SVG Curved Flight Trail and Trajectory */}
        <svg
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          viewBox="0 0 480 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Cyan gradient for SIX trajectory arc */}
            <linearGradient id="sixArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0" />
              <stop offset="35%" stopColor="#22d3ee" stopOpacity="0.75" />
              <stop offset="85%" stopColor="#67e8f9" stopOpacity="1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
            </linearGradient>

            {/* Emerald gradient for FOUR trajectory */}
            <linearGradient id="fourArcGrad" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
              <stop offset="35%" stopColor="#34d399" stopOpacity="0.75" />
              <stop offset="85%" stopColor="#a7f3d0" stopOpacity="1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
            </linearGradient>

            {/* Fiery Crimson gradient for WICKET impact */}
            <linearGradient id="wicketArcGrad" x1="0%" y1="70%" x2="100%" y2="30%">
              <stop offset="0%" stopColor="#dc2626" stopOpacity="0" />
              <stop offset="35%" stopColor="#f43f5e" stopOpacity="0.8" />
              <stop offset="85%" stopColor="#fda4af" stopOpacity="1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
            </linearGradient>

            {/* Glow Filter */}
            <filter id="ballGlowFilter" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Red Shockwave Glow Filter */}
            <filter id="wicketShockFilter" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {isSix ? (
            /* Curved Arc Flight Path for SIX */
            <>
              <path
                d="M 120 145 Q 240 18 365 52"
                stroke="url(#sixArcGrad)"
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.35"
                className="animate-pulse"
              />
              <path
                d="M 120 145 Q 240 18 365 52"
                stroke="url(#sixArcGrad)"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.85"
              />
              <path
                d="M 120 145 Q 240 18 365 52"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M 155 125 Q 250 30 345 56"
                stroke="#a5f3fc"
                strokeWidth="1.5"
                strokeDasharray="10 8"
                opacity="0.9"
              />
            </>
          ) : isFour ? (
            /* Fast Outfield Tracer Trail for FOUR */
            <>
              <path
                d="M 95 105 Q 240 85 380 98"
                stroke="url(#fourArcGrad)"
                strokeWidth="9"
                strokeLinecap="round"
                opacity="0.35"
                className="animate-pulse"
              />
              <path
                d="M 95 105 Q 240 85 380 98"
                stroke="url(#fourArcGrad)"
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity="0.85"
              />
              <path
                d="M 95 105 Q 240 85 380 98"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M 130 102 Q 240 88 355 97"
                stroke="#6ee7b7"
                strokeWidth="1.5"
                strokeDasharray="8 6"
                opacity="0.9"
              />
            </>
          ) : (
            /* Menacing Fireball Delivery crashing into stumps for WICKET */
            <>
              {/* Searing Delivery Trail into Stumps */}
              <path
                d="M 100 135 Q 220 50 365 78"
                stroke="url(#wicketArcGrad)"
                strokeWidth="11"
                strokeLinecap="round"
                opacity="0.4"
                className="animate-pulse"
              />
              <path
                d="M 100 135 Q 220 50 365 78"
                stroke="url(#wicketArcGrad)"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.9"
              />
              <path
                d="M 100 135 Q 220 50 365 78"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Electric Shock Tracers */}
              <path
                d="M 135 120 Q 240 55 355 76"
                stroke="#fecdd3"
                strokeWidth="1.8"
                strokeDasharray="9 7"
                opacity="0.95"
              />

              {/* CRASHED STUMPS & FLYING BAILS AT IMPACT POINT (365, 82) */}
              <g transform="translate(365, 82)" filter="url(#wicketShockFilter)">
                {/* Shockwave Rings */}
                <circle cx="0" cy="0" r="28" stroke="#f43f5e" strokeWidth="2.5" opacity="0.6" className="animate-ping" />
                <circle cx="0" cy="0" r="18" fill="#e11d48" opacity="0.4" />

                {/* Left Leg Stump (Upright) */}
                <rect x="-14" y="-2" width="4" height="34" rx="2" fill="#ffffff" stroke="#e11d48" strokeWidth="1" />
                {/* Middle Stump (Shattered / Reclined) */}
                <rect x="-3" y="-6" width="4" height="34" rx="2" fill="#fecdd3" stroke="#be123c" strokeWidth="1" transform="rotate(18, 0, 10)" />
                {/* Right Off Stump (Flying outwards) */}
                <rect x="8" y="-12" width="4" height="32" rx="2" fill="#ffffff" stroke="#9f1239" strokeWidth="1" transform="rotate(38, 10, 10)" />

                {/* Flying Bail 1 */}
                <rect x="-12" y="-18" width="10" height="3" rx="1.5" fill="#fde047" stroke="#b45309" strokeWidth="0.8" transform="rotate(-35, -7, -16)" />
                {/* Flying Bail 2 */}
                <rect x="6" y="-24" width="10" height="3" rx="1.5" fill="#fde047" stroke="#b45309" strokeWidth="0.8" transform="rotate(45, 11, -22)" />
              </g>
            </>
          )}

          {/* Flying Spinning Cricket Ball with Seam & Halo */}
          {isSix ? (
            <g transform="translate(365, 52)" filter="url(#ballGlowFilter)">
              <circle cx="0" cy="0" r="18" fill="#38bdf8" opacity="0.4" className="animate-ping" />
              <circle cx="0" cy="0" r="15" fill="#06b6d4" opacity="0.5" />
              <circle cx="0" cy="0" r="12" fill="#ffffff" stroke="#38bdf8" strokeWidth="2.2" />
              <path d="M -8 -6 Q 0 0 8 6" stroke="#0284c7" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M -7 -8 Q 0 0 7 8" stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          ) : isFour ? (
            <g transform="translate(380, 98)" filter="url(#ballGlowFilter)">
              <circle cx="0" cy="0" r="18" fill="#34d399" opacity="0.4" className="animate-ping" />
              <circle cx="0" cy="0" r="15" fill="#10b981" opacity="0.5" />
              <circle cx="0" cy="0" r="12" fill="#ffffff" stroke="#10b981" strokeWidth="2.2" />
              <path d="M -8 -6 Q 0 0 8 6" stroke="#047857" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          ) : (
            <g transform="translate(352, 74)" filter="url(#ballGlowFilter)">
              {/* Crimson fireball impact */}
              <circle cx="0" cy="0" r="20" fill="#f43f5e" opacity="0.4" className="animate-ping" />
              <circle cx="0" cy="0" r="16" fill="#e11d48" opacity="0.6" />
              <circle cx="0" cy="0" r="12" fill="#ffffff" stroke="#dc2626" strokeWidth="2.5" />
              <path d="M -8 -6 Q 0 0 8 6" stroke="#991b1b" strokeWidth="1.8" strokeLinecap="round" />
            </g>
          )}
        </svg>

        {/* Radiating Confetti & Sparks in all 360 directions */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          {/* Top Sparks */}
          <span className={`absolute -top-3 left-[46%] w-1.5 h-4 rounded-full transform -rotate-25 animate-pulse ${
            isWicket ? 'bg-rose-400 shadow-[0_0_10px_#fb7185]' : 'bg-amber-400 shadow-[0_0_10px_#facc15]'
          }`} />
          <span className={`absolute -top-1 left-[54%] w-1 h-3.5 rounded-full transform rotate-35 ${
            isWicket ? 'bg-amber-300 shadow-[0_0_8px_#fde047]' : 'bg-yellow-300 shadow-[0_0_8px_#fde047]'
          }`} />
          <span className={`absolute top-2 left-[38%] w-1.5 h-3 rounded-full transform -rotate-45 ${
            isWicket ? 'bg-red-400 shadow-[0_0_8px_#f87171]' : 'bg-cyan-300 shadow-[0_0_8px_#67e8f9]'
          }`} />
          <span className={`absolute top-1 right-[36%] w-2 h-1 rounded-full transform rotate-30 ${
            isWicket ? 'bg-rose-300 shadow-[0_0_8px_#fda4af]' : 'bg-cyan-400 shadow-[0_0_8px_#38bdf8]'
          }`} />

          {/* Left Sparks */}
          <span className={`absolute top-[38%] left-[26%] w-3.5 h-1.5 rounded-full transform -rotate-12 ${
            isWicket ? 'bg-rose-400 shadow-[0_0_10px_#f43f5e]' : 'bg-cyan-400 shadow-[0_0_10px_#38bdf8]'
          }`} />
          <span className={`absolute top-[48%] left-[28%] w-1.5 h-3.5 rounded-full transform rotate-45 ${
            isWicket ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]' : 'bg-amber-400 shadow-[0_0_8px_#facc15]'
          }`} />
          <span className="absolute top-[28%] left-[32%] w-2 h-2 bg-white rounded-full shadow-[0_0_12px_#ffffff] animate-ping" />

          {/* Right Sparks */}
          <span className={`absolute top-[35%] right-[25%] w-3.5 h-1.5 rounded-full transform rotate-20 ${
            isWicket ? 'bg-rose-400 shadow-[0_0_10px_#f43f5e]' : 'bg-cyan-300 shadow-[0_0_10px_#67e8f9]'
          }`} />
          <span className={`absolute top-[48%] right-[27%] w-1.5 h-3.5 rounded-full transform -rotate-30 ${
            isWicket ? 'bg-amber-300 shadow-[0_0_8px_#fcd34d]' : 'bg-amber-300 shadow-[0_0_8px_#fde047]'
          }`} />
          <span className={`absolute top-[28%] right-[32%] w-2 h-2 rounded-full ${
            isWicket ? 'bg-rose-200 shadow-[0_0_10px_#fecdd3]' : 'bg-cyan-200 shadow-[0_0_10px_#a5f3fc]'
          }`} />

          {/* Bottom Sparks */}
          <span className={`absolute -bottom-2 left-[44%] w-1.5 h-3.5 rounded-full transform rotate-30 ${
            isWicket ? 'bg-rose-400 shadow-[0_0_8px_#fb7185]' : 'bg-amber-400 shadow-[0_0_8px_#facc15]'
          }`} />
          <span className={`absolute -bottom-1 right-[44%] w-2.5 h-1 rounded-full transform -rotate-25 ${
            isWicket ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b]' : 'bg-cyan-400 shadow-[0_0_8px_#38bdf8]'
          }`} />
          <span className={`absolute bottom-2 left-[50%] w-1.5 h-4 rounded-full transform rotate-12 ${
            isWicket ? 'bg-yellow-200 shadow-[0_0_8px_#fef08a]' : 'bg-yellow-200 shadow-[0_0_8px_#fef08a]'
          }`} />
          <span className={`absolute bottom-3 left-[36%] w-2 h-1 rounded-full transform -rotate-35 ${
            isWicket ? 'bg-rose-400 shadow-[0_0_6px_#f43f5e]' : 'bg-cyan-300 shadow-[0_0_6px_#67e8f9]'
          }`} />
          <span className={`absolute bottom-4 right-[36%] w-1.5 h-2.5 rounded-full transform rotate-40 ${
            isWicket ? 'bg-amber-400 shadow-[0_0_6px_#f59e0b]' : 'bg-amber-400 shadow-[0_0_6px_#facc15]'
          }`} />
        </div>

        {/* 3D Punchy Broadcast Text (SIX!, FOUR!, or WICKET!) */}
        <div className="relative z-10 flex flex-col items-center justify-center transform -rotate-3 animate-in zoom-in-75 duration-300">
          <h1
            className={`font-black tracking-tighter italic leading-none select-none text-5xl sm:text-7xl md:text-8xl font-display ${
              isWicket
                ? 'text-transparent bg-clip-text bg-gradient-to-b from-white via-rose-100 to-rose-500 drop-shadow-[0_0_35px_rgba(244,63,94,0.95)]'
                : isSix
                ? 'text-transparent bg-clip-text bg-gradient-to-b from-white via-cyan-100 to-sky-400 drop-shadow-[0_0_35px_rgba(6,182,212,0.95)]'
                : 'text-transparent bg-clip-text bg-gradient-to-b from-white via-emerald-100 to-teal-400 drop-shadow-[0_0_35px_rgba(16,185,129,0.95)]'
            }`}
            style={{
              textShadow: isWicket
                ? '0 2px 0 #e11d48, 0 4px 0 #be123c, 0 6px 0 #9f1239, 0 8px 18px rgba(0,0,0,0.9), 0 0 35px rgba(244,63,94,0.95)'
                : isSix
                ? '0 2px 0 #0891b2, 0 4px 0 #0e7490, 0 6px 0 #155e75, 0 8px 18px rgba(0,0,0,0.9), 0 0 35px rgba(6,182,212,0.95)'
                : '0 2px 0 #059669, 0 4px 0 #047857, 0 6px 0 #065f46, 0 8px 18px rgba(0,0,0,0.9), 0 0 35px rgba(16,185,129,0.95)',
            }}
          >
            {isWicket ? 'WICKET!' : isSix ? 'SIX!' : 'FOUR!'}
          </h1>

          {/* Contextual Sub-Badge */}
          {isWicket && (event.batsmanName || event.bowlerName) && (
            <div className="mt-2 px-3 py-1 rounded-full bg-rose-950/85 border border-rose-500/60 text-rose-200 text-[11px] sm:text-xs font-black tracking-wider uppercase backdrop-blur-md shadow-[0_0_15px_rgba(244,63,94,0.4)] flex items-center gap-1.5">
              <span>{event.batsmanName ? `${event.batsmanName} OUT` : 'BIG BREAKTHROUGH'}</span>
              {event.bowlerName && <span className="text-rose-400">• b. {event.bowlerName}</span>}
            </div>
          )}

          {isSix && event.distanceMeters && (
            <div className="mt-2 px-3 py-1 rounded-full bg-cyan-950/85 border border-cyan-500/60 text-cyan-200 text-[11px] sm:text-xs font-black tracking-wider uppercase backdrop-blur-md shadow-[0_0_15px_rgba(6,182,212,0.4)]">
              {event.distanceMeters}M MAXIMUM
            </div>
          )}

          {isFour && event.batsmanName && (
            <div className="mt-2 px-3 py-1 rounded-full bg-emerald-950/85 border border-emerald-500/60 text-emerald-200 text-[11px] sm:text-xs font-black tracking-wider uppercase backdrop-blur-md shadow-[0_0_15px_rgba(16,185,129,0.4)]">
              CRACKING BOUNDARY • {event.batsmanName}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
