import React, { useEffect } from 'react';

export interface ScoreSideShotEvent {
  type: 'FOUR' | 'SIX';
  batsmanName?: string;
  runs?: number;
  bowlerName?: string;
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
  autoCloseMs = 2300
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

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none animate-in fade-in zoom-in-95 duration-200"
    >
      {/* Ambient Radial Backlight Glow Behind Text and Ball */}
      <div
        className={`absolute w-full max-w-lg h-56 rounded-full blur-3xl pointer-events-none opacity-60 animate-pulse ${
          isSix ? 'bg-cyan-500/35' : 'bg-emerald-500/35'
        }`}
      />

      {/* Main Container positioned across the score card */}
      <div className="relative w-full max-w-2xl h-52 sm:h-64 flex items-center justify-center overflow-visible select-none">
        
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

            {/* Glow Filter */}
            <filter id="ballGlowFilter" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {isSix ? (
            /* Curved Arc Flight Path for SIX (Matches user reference image exactly) */
            <>
              {/* Outer soft wide glow arc */}
              <path
                d="M 120 145 Q 240 18 365 52"
                stroke="url(#sixArcGrad)"
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.35"
                className="animate-pulse"
              />
              {/* Secondary luminous beam */}
              <path
                d="M 120 145 Q 240 18 365 52"
                stroke="url(#sixArcGrad)"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.85"
              />
              {/* Core radiant trajectory line */}
              <path
                d="M 120 145 Q 240 18 365 52"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Speed Dash Accents */}
              <path
                d="M 155 125 Q 250 30 345 56"
                stroke="#a5f3fc"
                strokeWidth="1.5"
                strokeDasharray="10 8"
                opacity="0.9"
              />
            </>
          ) : (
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
          )}

          {/* Flying Spinning Cricket Ball with Seam & Halo */}
          {isSix ? (
            <g transform="translate(365, 52)" filter="url(#ballGlowFilter)">
              {/* Outer Cyan Halo Pulse */}
              <circle cx="0" cy="0" r="18" fill="#38bdf8" opacity="0.4" className="animate-ping" />
              <circle cx="0" cy="0" r="15" fill="#06b6d4" opacity="0.5" />
              {/* Solid Ball Body */}
              <circle cx="0" cy="0" r="12" fill="#ffffff" stroke="#38bdf8" strokeWidth="2.2" />
              {/* Seam Stitching Curves */}
              <path
                d="M -8 -6 Q 0 0 8 6"
                stroke="#0284c7"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M -7 -8 Q 0 0 7 8"
                stroke="#38bdf8"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <g transform="translate(380, 98)" filter="url(#ballGlowFilter)">
              <circle cx="0" cy="0" r="18" fill="#34d399" opacity="0.4" className="animate-ping" />
              <circle cx="0" cy="0" r="15" fill="#10b981" opacity="0.5" />
              <circle cx="0" cy="0" r="12" fill="#ffffff" stroke="#10b981" strokeWidth="2.2" />
              <path
                d="M -8 -6 Q 0 0 8 6"
                stroke="#047857"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </g>
          )}
        </svg>

        {/* Radiating Confetti & Sparks in all 360 directions */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          {/* Top Sparks */}
          <span className="absolute -top-3 left-[46%] w-1.5 h-4 bg-amber-400 rounded-full transform -rotate-25 shadow-[0_0_10px_#facc15] animate-pulse" />
          <span className="absolute -top-1 left-[54%] w-1 h-3.5 bg-yellow-300 rounded-full transform rotate-35 shadow-[0_0_8px_#fde047]" />
          <span className="absolute top-2 left-[38%] w-1.5 h-3 bg-cyan-300 rounded-full transform -rotate-45 shadow-[0_0_8px_#67e8f9]" />
          <span className="absolute top-1 right-[36%] w-2 h-1 bg-cyan-400 rounded-full transform rotate-30 shadow-[0_0_8px_#38bdf8]" />

          {/* Left Sparks */}
          <span className="absolute top-[38%] left-[26%] w-3.5 h-1.5 bg-cyan-400 rounded-full transform -rotate-12 shadow-[0_0_10px_#38bdf8]" />
          <span className="absolute top-[48%] left-[28%] w-1.5 h-3.5 bg-amber-400 rounded-full transform rotate-45 shadow-[0_0_8px_#facc15]" />
          <span className="absolute top-[28%] left-[32%] w-2 h-2 bg-white rounded-full shadow-[0_0_12px_#ffffff] animate-ping" />

          {/* Right Sparks */}
          <span className="absolute top-[35%] right-[25%] w-3.5 h-1.5 bg-cyan-300 rounded-full transform rotate-20 shadow-[0_0_10px_#67e8f9]" />
          <span className="absolute top-[48%] right-[27%] w-1.5 h-3.5 bg-amber-300 rounded-full transform -rotate-30 shadow-[0_0_8px_#fde047]" />
          <span className="absolute top-[28%] right-[32%] w-2 h-2 bg-cyan-200 rounded-full shadow-[0_0_10px_#a5f3fc]" />

          {/* Bottom Sparks */}
          <span className="absolute -bottom-2 left-[44%] w-1.5 h-3.5 bg-amber-400 rounded-full transform rotate-30 shadow-[0_0_8px_#facc15]" />
          <span className="absolute -bottom-1 right-[44%] w-2.5 h-1 bg-cyan-400 rounded-full transform -rotate-25 shadow-[0_0_8px_#38bdf8]" />
          <span className="absolute bottom-2 left-[50%] w-1.5 h-4 bg-yellow-200 rounded-full transform rotate-12 shadow-[0_0_8px_#fef08a]" />
          <span className="absolute bottom-3 left-[36%] w-2 h-1 bg-cyan-300 rounded-full transform -rotate-35 shadow-[0_0_6px_#67e8f9]" />
          <span className="absolute bottom-4 right-[36%] w-1.5 h-2.5 bg-amber-400 rounded-full transform rotate-40 shadow-[0_0_6px_#facc15]" />
        </div>

        {/* 3D Punchy Broadcast Text (SIX! or FOUR!) */}
        <div className="relative z-10 flex flex-col items-center justify-center transform -rotate-3 animate-in zoom-in-75 duration-300">
          <h1
            className={`font-black tracking-tighter italic leading-none select-none text-6xl sm:text-7xl md:text-8xl font-display ${
              isSix
                ? 'text-transparent bg-clip-text bg-gradient-to-b from-white via-cyan-100 to-sky-400 drop-shadow-[0_0_35px_rgba(6,182,212,0.95)]'
                : 'text-transparent bg-clip-text bg-gradient-to-b from-white via-emerald-100 to-teal-400 drop-shadow-[0_0_35px_rgba(16,185,129,0.95)]'
            }`}
            style={{
              textShadow: isSix
                ? '0 2px 0 #0891b2, 0 4px 0 #0e7490, 0 6px 0 #155e75, 0 8px 18px rgba(0,0,0,0.9), 0 0 35px rgba(6,182,212,0.95)'
                : '0 2px 0 #059669, 0 4px 0 #047857, 0 6px 0 #065f46, 0 8px 18px rgba(0,0,0,0.9), 0 0 35px rgba(16,185,129,0.95)',
            }}
          >
            {isSix ? 'SIX!' : 'FOUR!'}
          </h1>
        </div>

      </div>
    </div>
  );
};
