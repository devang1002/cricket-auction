import React, { useState } from 'react';
import { Compass, Sparkles, X, Check, Eye } from 'lucide-react';

export interface BallDirection {
  id: string;
  name: string;
  angle: number; // 0, 45, 90, 135, 180, 225, 270, 315
  label: string; // e.g. "Straight (0°)", "Point (270°)"
  color: string; // Hex code
  bgClass: string;
  borderClass: string;
  textClass: string;
  arrow: string;
  arrowSymbol: string;
  dx: number;
  dy: number;
}

export const BALL_DIRECTIONS: BallDirection[] = [
  {
    id: 'straight',
    name: 'Straight',
    angle: 0,
    label: 'Straight (0°)',
    color: '#10B981', // Green
    bgClass: 'bg-emerald-500',
    borderClass: 'border-emerald-500',
    textClass: 'text-emerald-400',
    arrow: '↑',
    arrowSymbol: '⬆️',
    dx: 0,
    dy: -1,
  },
  {
    id: 'deep-off',
    name: 'Long Off / Deep',
    angle: 45,
    label: 'Deep/Off (45°)',
    color: '#EAB308', // Yellow / Amber
    bgClass: 'bg-yellow-500',
    borderClass: 'border-yellow-500',
    textClass: 'text-yellow-400',
    arrow: '↗',
    arrowSymbol: '↗️',
    dx: 0.707,
    dy: -0.707,
  },
  {
    id: 'square-leg',
    name: 'Square Leg',
    angle: 90,
    label: 'Square Leg (90°)',
    color: '#EF4444', // Red
    bgClass: 'bg-red-500',
    borderClass: 'border-red-500',
    textClass: 'text-red-400',
    arrow: '→',
    arrowSymbol: '➡️',
    dx: 1,
    dy: 0,
  },
  {
    id: 'mid-wicket',
    name: 'Mid Wicket',
    angle: 135,
    label: 'Mid Wicket (135°)',
    color: '#8B5CF6', // Purple
    bgClass: 'bg-purple-500',
    borderClass: 'border-purple-500',
    textClass: 'text-purple-400',
    arrow: '↘',
    arrowSymbol: '↘️',
    dx: 0.707,
    dy: 0.707,
  },
  {
    id: 'on-side',
    name: 'On Side',
    angle: 180,
    label: 'On Side (180°)',
    color: '#3B82F6', // Blue
    bgClass: 'bg-blue-500',
    borderClass: 'border-blue-500',
    textClass: 'text-blue-400',
    arrow: '↓',
    arrowSymbol: '⬇️',
    dx: 0,
    dy: 1,
  },
  {
    id: 'cover',
    name: 'Cover',
    angle: 225,
    label: 'Cover (225°)',
    color: '#06B6D4', // Cyan
    bgClass: 'bg-cyan-500',
    borderClass: 'border-cyan-500',
    textClass: 'text-cyan-400',
    arrow: '↙',
    arrowSymbol: '↙️',
    dx: -0.707,
    dy: 0.707,
  },
  {
    id: 'point',
    name: 'Point',
    angle: 270,
    label: 'Point (270°)',
    color: '#F97316', // Orange
    bgClass: 'bg-orange-500',
    borderClass: 'border-orange-500',
    textClass: 'text-orange-400',
    arrow: '←',
    arrowSymbol: '⬅️',
    dx: -1,
    dy: 0,
  },
  {
    id: 'third-man',
    name: 'Third Man',
    angle: 315,
    label: 'Third Man (315°)',
    color: '#EC4899', // Pink
    bgClass: 'bg-pink-500',
    borderClass: 'border-pink-500',
    textClass: 'text-pink-400',
    arrow: '↖',
    arrowSymbol: '↖️',
    dx: -0.707,
    dy: -0.707,
  },
];

interface BallDirectionWheelProps {
  selectedDirection: BallDirection | null;
  onSelectDirection: (direction: BallDirection | null) => void;
  disabled?: boolean;
}

export const BallDirectionWheel: React.FC<BallDirectionWheelProps> = ({
  selectedDirection,
  onSelectDirection,
  disabled = false,
}) => {
  const [showGroundGraphic, setShowGroundGraphic] = useState<boolean>(true);
  const [hoveredDir, setHoveredDir] = useState<BallDirection | null>(null);

  const cx = 160;
  const cy = 160;
  const radius = 135;
  const arrowLength = 95;

  return (
    <div className="glass-panel bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-lg">
      {/* Header & Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider block font-mono">
              Ball Direction & Wagon Wheel Sector:
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              Select moving ball direction (8 main sectors)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGroundGraphic(!showGroundGraphic)}
            className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-800 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300 transition flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3 h-3" />
            <span>{showGroundGraphic ? 'Hide Field' : 'Show Field'}</span>
          </button>

          {selectedDirection && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelectDirection(null)}
              className="px-2.5 py-1 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-[11px] font-mono font-bold transition flex items-center gap-1 cursor-pointer"
              title="Clear selection"
            >
              <X className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Selected Direction Alert Pill */}
      {selectedDirection ? (
        <div
          className={`px-3.5 py-2 rounded-xl border flex items-center justify-between transition-all ${selectedDirection.bgClass}/10 ${selectedDirection.borderClass}/40 shadow-xs`}
        >
          <div className="flex items-center gap-2.5">
            <span className="text-lg">{selectedDirection.arrowSymbol}</span>
            <div>
              <span className="text-xs font-black text-slate-900 dark:text-white font-mono">
                Shot Towards: <span className={selectedDirection.textClass}>{selectedDirection.label}</span>
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 ml-2 font-mono">
                ({selectedDirection.angle}° Angle Sector)
              </span>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-teal-500 text-slate-950 font-black text-[10px] flex items-center gap-1 font-mono">
            <Check className="w-3 h-3" /> Selected
          </span>
        </div>
      ) : (
        <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 font-mono flex items-center justify-between">
          <span>Optional: Tap a direction below to attach shot sector to the ball.</span>
          <span className="text-[10px] font-mono text-slate-500">8 Sectors Available</span>
        </div>
      )}

      {/* Interactive Cricket Ground SVG Visual (Exact match of the user's diagram) */}
      {showGroundGraphic && (
        <div className="relative flex items-center justify-center p-2 bg-slate-100/70 dark:bg-gradient-to-b dark:from-teal-950/20 dark:via-slate-950/50 dark:to-teal-950/20 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <svg
            viewBox="0 0 320 320"
            className="w-64 h-64 sm:w-72 sm:h-72 max-w-full drop-shadow-2xl select-none"
          >
            <defs>
              {/* Cricket Grass Radial Gradient */}
              <radialGradient id="fieldGrass" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#2e7d32" />
                <stop offset="65%" stopColor="#1b5e20" />
                <stop offset="100%" stopColor="#0e3d13" />
              </radialGradient>

              {/* Pitch Texture */}
              <linearGradient id="pitchGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#d7ccc8" />
                <stop offset="50%" stopColor="#e2c99b" />
                <stop offset="100%" stopColor="#d7ccc8" />
              </linearGradient>

              {/* Glow Filter */}
              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Outfield Grass Circle */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="url(#fieldGrass)"
              stroke="#4ade80"
              strokeWidth="2.5"
              strokeDasharray="4 2"
            />

            {/* Boundary Rope Outer Ring */}
            <circle
              cx={cx}
              cy={cy}
              r={radius - 4}
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.5"
              opacity="0.6"
            />

            {/* 30-Yard Inner Circle */}
            <circle
              cx={cx}
              cy={cy}
              r="75"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              opacity="0.45"
            />

            {/* 8 Sector Rays from Center Pitch to Boundary */}
            {BALL_DIRECTIONS.map((dir) => {
              const isSelected = selectedDirection?.id === dir.id;
              const isHovered = hoveredDir?.id === dir.id;
              const targetX = cx + dir.dx * arrowLength;
              const targetY = cy + dir.dy * arrowLength;
              const outerX = cx + dir.dx * (radius - 10);
              const outerY = cy + dir.dy * (radius - 10);

              return (
                <g
                  key={dir.id}
                  onClick={() => !disabled && onSelectDirection(isSelected ? null : dir)}
                  onMouseEnter={() => setHoveredDir(dir)}
                  onMouseLeave={() => setHoveredDir(null)}
                  className="cursor-pointer transition-all duration-200"
                >
                  {/* Clickable Wedge/Hitbox Area */}
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outerX}
                    y2={outerY}
                    stroke="transparent"
                    strokeWidth="32"
                    strokeLinecap="round"
                  />

                  {/* Direction Ray Line */}
                  <line
                    x1={cx}
                    y1={cy}
                    x2={targetX}
                    y2={targetY}
                    stroke={dir.color}
                    strokeWidth={isSelected ? 4.5 : isHovered ? 3.5 : 2}
                    strokeLinecap="round"
                    opacity={isSelected ? 1 : isHovered ? 0.95 : 0.6}
                    filter={isSelected ? 'url(#glow)' : undefined}
                  />

                  {/* Arrow Tip Circle */}
                  <circle
                    cx={targetX}
                    cy={targetY}
                    r={isSelected ? 7 : isHovered ? 5.5 : 4}
                    fill={dir.color}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 2 : 1}
                    filter={isSelected ? 'url(#glow)' : undefined}
                  />

                  {/* Arrow Head Path */}
                  <path
                    d={`M ${targetX - dir.dy * 4} ${targetY + dir.dx * 4} L ${targetX + dir.dx * 7} ${targetY + dir.dy * 7} L ${targetX + dir.dy * 4} ${targetY - dir.dx * 4} Z`}
                    fill={dir.color}
                    stroke="#ffffff"
                    strokeWidth="0.8"
                  />
                </g>
              );
            })}

            {/* Center Pitch */}
            <rect
              x={cx - 11}
              y={cy - 30}
              width="22"
              height="60"
              rx="3"
              fill="url(#pitchGrad)"
              stroke="#8d6e63"
              strokeWidth="1.5"
            />

            {/* Bowling Crease Markings */}
            <line x1={cx - 10} y1={cy - 22} x2={cx + 10} y2={cy - 22} stroke="#ffffff" strokeWidth="1" />
            <line x1={cx - 10} y1={cy + 22} x2={cx + 10} y2={cy + 22} stroke="#ffffff" strokeWidth="1" />

            {/* Stumps */}
            <circle cx={cx - 3} cy={cy - 24} r="1" fill="#5d4037" />
            <circle cx={cx} cy={cy - 24} r="1" fill="#5d4037" />
            <circle cx={cx + 3} cy={cy - 24} r="1" fill="#5d4037" />

            <circle cx={cx - 3} cy={cy + 24} r="1" fill="#5d4037" />
            <circle cx={cx} cy={cy + 24} r="1" fill="#5d4037" />
            <circle cx={cx + 3} cy={cy + 24} r="1" fill="#5d4037" />

            {/* Batsman & Bowler Dots */}
            <circle cx={cx} cy={cy + 18} r="3" fill="#ffffff" stroke="#10b981" strokeWidth="1">
              <title>Striker</title>
            </circle>
            <circle cx={cx} cy={cy - 18} r="3" fill="#ffffff" stroke="#3b82f6" strokeWidth="1">
              <title>Bowler</title>
            </circle>

            {/* Fielders representations around the ground */}
            <circle cx={cx + 50} cy={cy - 45} r="2.2" fill="#ffffff" opacity="0.8" />
            <circle cx={cx - 50} cy={cy - 45} r="2.2" fill="#ffffff" opacity="0.8" />
            <circle cx={cx + 55} cy={cy + 45} r="2.2" fill="#ffffff" opacity="0.8" />
            <circle cx={cx - 55} cy={cy + 45} r="2.2" fill="#ffffff" opacity="0.8" />
            <circle cx={cx} cy={cy - 65} r="2.2" fill="#ffffff" opacity="0.8" />
            <circle cx={cx} cy={cy + 65} r="2.2" fill="#ffffff" opacity="0.8" />

            {/* Selected Sector Center Indicator */}
            {selectedDirection && (
              <circle
                cx={cx}
                cy={cy}
                r="7"
                fill={selectedDirection.color}
                stroke="#ffffff"
                strokeWidth="2"
                filter="url(#glow)"
              />
            )}
          </svg>
        </div>
      )}

      {/* 8 Direction Selector Pills Grid (Exact 8 directions from user image) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {BALL_DIRECTIONS.map((dir) => {
          const isSelected = selectedDirection?.id === dir.id;
          return (
            <button
              key={dir.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDirection(isSelected ? null : dir)}
              className={`p-2.5 rounded-xl font-mono font-bold text-xs flex items-center justify-between transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer border ${
                isSelected
                  ? `${dir.bgClass} text-slate-950 border-teal-500 shadow-lg scale-[1.02] font-black`
                  : 'bg-white hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900 text-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-500/50 shadow-xs'
              }`}
            >
              <div className="flex items-center gap-1.5 truncate">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: dir.color }}
                />
                <span className="truncate">{dir.name}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0 ml-1">
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                    isSelected
                      ? 'bg-black/20 text-slate-950 font-black'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {dir.angle}°
                </span>
                <span className="text-xs">{dir.arrow}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
