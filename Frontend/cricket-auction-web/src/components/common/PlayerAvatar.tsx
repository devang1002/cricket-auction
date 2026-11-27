import React, { useState, useId } from 'react';
import { User, Zap, Shield, Trophy } from 'lucide-react';

interface PlayerAvatarProps {
  name?: string | null;
  imageUrl?: string | null;
  role?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | 'fill';
  shape?: 'circle' | 'rounded' | 'square';
  className?: string;
  jerseyNumber?: number | null;
}

// Exact high-fidelity silhouette path traced from the user's reference avatar
const SILHOUETTE_PATH =
  "M 0.8 100 L 0.8 99.7 L 0.8 99.7 L 0.8 99.2 L 3.4 98.6 L 3.4 98.1 L 3.4 97.5 L 3.4 97 L 3.6 96.4 L 3.6 95.9 L 3.6 95.3 L 3.6 94.8 L 3.6 94.2 L 3.6 93.7 L 3.9 93.1 L 4.2 92.6 L 4.5 92 L 4.7 91.5 L 5 90.9 L 5.3 90.4 L 5.9 89.8 L 6.1 89.3 L 6.7 88.7 L 7.3 88.2 L 7.8 87.6 L 8.4 87.1 L 9.2 86.5 L 9.8 86 L 10.6 85.4 L 11.2 84.9 L 12 84.3 L 12.8 83.8 L 13.7 83.2 L 14.8 82.7 L 15.6 82.1 L 16.5 81.6 L 17.6 81 L 18.7 80.5 L 19.8 80 L 20.9 79.4 L 22.1 78.8 L 23.5 78.3 L 24.9 77.7 L 26 77.2 L 27.4 76.6 L 28.8 76.1 L 30.4 75.5 L 31.8 75 L 32.7 74.5 L 33.2 73.9 L 33.5 73.4 L 33.8 72.8 L 33.8 72.3 L 33.8 71.7 L 33.8 71.2 L 33.8 70.6 L 33.8 70.1 L 33.8 69.5 L 33.8 69 L 34.1 68.4 L 34.1 67.9 L 34.4 67.3 L 34.4 66.8 L 34.6 66.2 L 34.9 65.7 L 34.9 65.1 L 35.2 64.6 L 35.5 64 L 36.6 63.5 L 38 62.9 L 38.5 62.4 L 38.5 61.8 L 38.5 61.3 L 38.5 60.7 L 38.5 60.2 L 38.5 59.6 L 38.3 59.1 L 38 58.5 L 37.7 58 L 37.4 57.4 L 36.6 56.9 L 36 56.3 L 35.5 55.8 L 34.9 55.2 L 34.4 54.7 L 33.8 54.1 L 33.5 53.6 L 33 53 L 32.7 52.5 L 32.4 51.9 L 32.1 51.4 L 32.1 50.8 L 32.4 50.3 L 32.4 49.7 L 32.7 49.2 L 32.7 48.6 L 33 48.1 L 33 47.5 L 33 47 L 33 46.4 L 32.7 45.9 L 32.7 45.3 L 32.4 44.8 L 31.8 44.2 L 31.6 43.7 L 31.3 43.1 L 31.3 42.6 L 31.3 42 L 31.3 41.5 L 31.3 40.9 L 31.6 40.4 L 32.1 39.8 L 32.7 39.3 L 33.2 38.7 L 34.1 38.2 L 34.6 37.6 L 35.2 37.1 L 35.5 36.5 L 35.5 36 L 35.8 35.4 L 35.8 34.9 L 35.8 34.3 L 35.5 33.8 L 35.2 33.2 L 34.9 32.7 L 34.4 32.1 L 33.8 31.6 L 33.5 31 L 33 30.5 L 32.4 29.9 L 32.4 29.4 L 32.4 28.8 L 32.7 28.3 L 32.7 27.7 L 33.8 27.2 L 32.7 26.6 L 32.4 26.1 L 32.4 25.5 L 32.7 25 L 33 24.5 L 33.2 23.9 L 33.8 23.4 L 34.6 22.8 L 35.5 22.3 L 36.6 21.7 L 37.4 21.2 L 38.3 20.6 L 39.4 20.1 L 40.8 19.5 L 42.2 19 L 43.3 18.4 L 43.9 17.9 L 44.1 17.3 L 44.4 16.8 L 44.1 16.2 L 44.7 15.7 L 45.3 15.1 L 46.4 14.6 L 47.8 14 L 49.2 13.5 L 50.8 12.9 L 52.8 12.4 L 54.5 11.8 L 55.6 12.4 L 56.4 12.9 L 57.5 13.5 L 59.5 14 L 60.9 14.6 L 62.3 15.1 L 63.4 15.7 L 64.2 16.2 L 64.5 16.8 L 65.1 17.3 L 65.6 17.9 L 65.6 18.4 L 65.6 19 L 65.9 19.5 L 66.2 20.1 L 66.8 20.6 L 67.3 21.2 L 67.9 21.7 L 67.9 22.3 L 67.9 22.8 L 67.6 23.4 L 67.3 23.9 L 67.3 24.5 L 67.3 25 L 67.3 25.5 L 67.3 26.1 L 67.3 26.6 L 67.3 27.2 L 67.3 27.7 L 67.3 28.3 L 67.3 28.8 L 67.3 29.4 L 67.3 29.9 L 67.3 30.5 L 67 31 L 66.8 31.6 L 66.5 32.1 L 66.2 32.7 L 65.9 33.2 L 65.6 33.8 L 65.4 34.3 L 65.4 34.9 L 65.4 35.4 L 65.4 36 L 65.6 36.5 L 66.2 37.1 L 66.8 37.6 L 67.3 38.2 L 67.6 38.7 L 67.9 39.3 L 68.2 39.8 L 68.4 40.4 L 68.7 40.9 L 68.7 41.5 L 68.7 42 L 68.7 42.6 L 68.7 43.1 L 68.4 43.7 L 68.2 44.2 L 67.9 44.8 L 67.3 45.3 L 67.3 45.9 L 67 46.4 L 66.8 47 L 66.8 47.5 L 66.8 48.1 L 66.8 48.6 L 67 49.2 L 67.3 49.7 L 67.3 50.3 L 67.6 50.8 L 67.6 51.4 L 67.6 51.9 L 67.3 52.5 L 67 53 L 66.8 53.6 L 66.2 54.1 L 65.6 54.7 L 65.1 55.2 L 64.2 55.8 L 63.4 56.3 L 62.6 56.9 L 61.7 57.4 L 61.5 58 L 61.2 58.5 L 60.9 59.1 L 60.9 59.6 L 60.9 60.2 L 60.9 60.7 L 60.9 61.3 L 60.9 61.8 L 60.9 62.4 L 61.2 62.9 L 62.8 63.5 L 64 64 L 64.2 64.6 L 64.5 65.1 L 64.8 65.7 L 65.1 66.2 L 65.4 66.8 L 65.4 67.3 L 65.4 67.9 L 65.6 68.4 L 65.6 69 L 65.6 69.5 L 65.6 70.1 L 65.6 70.6 L 65.6 71.2 L 65.9 71.7 L 65.9 72.3 L 65.9 72.8 L 66.2 73.4 L 66.5 73.9 L 67 74.5 L 67.9 75 L 69.3 75.5 L 70.9 76.1 L 72.3 76.6 L 73.7 77.2 L 74.9 77.7 L 76.3 78.3 L 77.7 78.8 L 78.8 79.4 L 79.9 80 L 81 80.5 L 82.1 81 L 83.2 81.6 L 84.1 82.1 L 84.9 82.7 L 86 83.2 L 86.9 83.8 L 87.7 84.3 L 88.5 84.9 L 89.1 85.4 L 89.9 86 L 90.5 86.5 L 91.3 87.1 L 91.9 87.6 L 92.5 88.2 L 93 88.7 L 93.6 89.3 L 94.1 89.8 L 94.4 90.4 L 94.7 90.9 L 95 91.5 L 95.3 92 L 95.5 92.6 L 95.5 93.1 L 95.8 93.7 L 95.8 94.2 L 95.8 94.8 L 95.8 95.3 L 95.8 95.9 L 96.1 96.4 L 96.1 97 L 96.1 97.5 L 96.1 98.1 L 96.4 98.6 L 98.9 99.2 L 98.9 99.7 L 98.9 99.7 L 98.9 100 L 0.8 100 Z";

const isInvalidOrPlaceholder = (url?: string | null): boolean => {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === '') return true;
  // Filter out stadium photos, generic unsplash photos, or placeholder images
  if (
    trimmed.includes('unsplash.com') ||
    trimmed.includes('1540747913346') ||
    trimmed.includes('photo-1540747913346') ||
    trimmed.includes('photo-1534528741775') ||
    trimmed.includes('photo-1534447677768') ||
    trimmed.includes('photo-1500648767791') ||
    trimmed.includes('photo-1507003211169') ||
    trimmed.includes('photo-1535713875002') ||
    trimmed.includes('stadium')
  ) {
    return true;
  }
  return false;
};

const getRoleGradients = (role?: string | null) => {
  const r = (role || '').toLowerCase();
  if (r.includes('bat') || r.includes('top-order') || r.includes('middle-order') || r.includes('finisher')) {
    return {
      bg: 'bg-gradient-to-b from-blue-700 via-indigo-900 to-slate-950',
      border: 'border-blue-500/40',
      glow: 'shadow-blue-500/20',
      tintStart: '#ffffff',
      tintEnd: '#bfdbfe',
      accentText: 'text-blue-300',
      accentBg: 'bg-blue-600/30 border-blue-500/40',
      label: 'BATTER',
      icon: Zap
    };
  }
  if (r.includes('bowl') || r.includes('fast') || r.includes('spin') || r.includes('pace') || r.includes('medium')) {
    return {
      bg: 'bg-gradient-to-b from-emerald-700 via-teal-950 to-slate-950',
      border: 'border-emerald-500/40',
      glow: 'shadow-emerald-500/20',
      tintStart: '#ffffff',
      tintEnd: '#a7f3d0',
      accentText: 'text-emerald-300',
      accentBg: 'bg-emerald-600/30 border-emerald-500/40',
      label: 'BOWLER',
      icon: Shield
    };
  }
  if (r.includes('all') || r.includes('all-rounder') || r.includes('allrounder')) {
    return {
      bg: 'bg-gradient-to-b from-purple-700 via-indigo-950 to-slate-950',
      border: 'border-purple-500/40',
      glow: 'shadow-purple-500/20',
      tintStart: '#ffffff',
      tintEnd: '#e9d5ff',
      accentText: 'text-purple-300',
      accentBg: 'bg-purple-600/30 border-purple-500/40',
      label: 'ALL-ROUNDER',
      icon: Trophy
    };
  }
  if (r.includes('keep') || r.includes('wk') || r.includes('wicket')) {
    return {
      bg: 'bg-gradient-to-b from-amber-600 via-orange-950 to-slate-950',
      border: 'border-amber-500/40',
      glow: 'shadow-amber-500/20',
      tintStart: '#ffffff',
      tintEnd: '#fed7aa',
      accentText: 'text-amber-300',
      accentBg: 'bg-amber-600/30 border-amber-500/40',
      label: 'WK-KEEPER',
      icon: Shield
    };
  }
  return {
    bg: 'bg-gradient-to-b from-slate-700 via-slate-900 to-slate-950',
    border: 'border-slate-700',
    glow: 'shadow-slate-500/10',
    tintStart: '#ffffff',
    tintEnd: '#cbd5e1',
    accentText: 'text-slate-300',
    accentBg: 'bg-slate-800 border-slate-700',
    label: 'CRICKETER',
    icon: User
  };
};

const sizeStyles: Record<string, { box: string; badge: string; icon: string }> = {
  xs: { box: 'w-6 h-6', badge: 'text-[7px] px-0.5', icon: 'w-2 h-2' },
  sm: { box: 'w-8 h-8', badge: 'text-[8px] px-1', icon: 'w-2.5 h-2.5' },
  md: { box: 'w-10 h-10', badge: 'text-[9px] px-1', icon: 'w-3 h-3' },
  lg: { box: 'w-12 h-12', badge: 'text-[10px] px-1.5', icon: 'w-3.5 h-3.5' },
  xl: { box: 'w-16 h-16', badge: 'text-xs px-2', icon: 'w-4 h-4' },
  '2xl': { box: 'w-32 h-32', badge: 'text-xs px-2.5 py-0.5', icon: 'w-4 h-4' },
  '3xl': { box: 'w-40 h-40', badge: 'text-sm px-3 py-1', icon: 'w-5 h-5' },
  '4xl': { box: 'w-52 h-52', badge: 'text-base px-3.5 py-1', icon: 'w-6 h-6' },
  fill: { box: 'w-full h-full min-h-[40px]', badge: 'text-xs px-2', icon: 'w-3.5 h-3.5' },
};

const shapeStyles = {
  circle: 'rounded-full',
  rounded: 'rounded-2xl',
  square: 'rounded-lg',
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  name,
  imageUrl,
  role,
  size = 'md',
  shape = 'rounded',
  className = '',
  jerseyNumber,
}) => {
  const [hasError, setHasError] = useState(false);
  const isPlaceholder = isInvalidOrPlaceholder(imageUrl);
  const gradientId = useId().replace(/:/g, '');

  const theme = getRoleGradients(role);
  const s = sizeStyles[size] || sizeStyles.md;
  const sh = shapeStyles[shape] || shapeStyles.rounded;

  // If a valid uploaded custom image exists and didn't fail
  if (imageUrl && !isPlaceholder && !hasError) {
    return (
      <div className={`relative shrink-0 overflow-hidden ${s.box} ${sh} ${theme.border} border bg-slate-950 ${className}`}>
        <img
          src={imageUrl}
          alt={name || 'Player'}
          className="w-full h-full object-cover"
          onError={() => setHasError(true)}
        />
        {jerseyNumber !== undefined && jerseyNumber !== null && jerseyNumber > 0 && (
          <span className="absolute bottom-0 right-0 bg-slate-950/90 text-blue-400 font-mono text-[9px] font-bold px-1 rounded-tl">
            #{jerseyNumber}
          </span>
        )}
      </div>
    );
  }

  // Render themed athletic vector silhouette avatar matching user request
  return (
    <div
      className={`relative shrink-0 flex items-end justify-center overflow-hidden select-none border shadow-md ${s.box} ${sh} ${theme.bg} ${theme.border} ${theme.glow} ${className}`}
      title={name || 'Player'}
    >
      {/* Radial ambient glow behind head */}
      <div className="absolute inset-0 bg-radial from-white/10 via-transparent to-black/30 pointer-events-none" />

      {/* SVG Silhouette of Cricketer / Player Bust */}
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full object-cover pointer-events-none select-none block"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`sil-g-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.tintStart} stopOpacity="0.96" />
            <stop offset="100%" stopColor={theme.tintEnd} stopOpacity="0.88" />
          </linearGradient>
        </defs>
        <path d={SILHOUETTE_PATH} fill={`url(#sil-g-${gradientId})`} />
      </svg>

      {/* Optional Large Card Role Badge */}
      {['2xl', '3xl', '4xl'].includes(size) && (
        <div className={`absolute bottom-2 inset-x-2 flex items-center justify-center gap-1 py-1 rounded-lg border backdrop-blur-md bg-slate-950/80 ${theme.border} shadow-md`}>
          <theme.icon className={`w-3.5 h-3.5 ${theme.accentText}`} />
          <span className={`text-[10px] font-mono font-black uppercase tracking-wider ${theme.accentText}`}>
            {theme.label}
          </span>
        </div>
      )}

      {/* Jersey Number Tag */}
      {jerseyNumber !== undefined && jerseyNumber !== null && jerseyNumber > 0 && (
        <span className={`absolute top-1.5 right-1.5 font-mono font-black rounded border bg-slate-950/90 text-blue-400 ${theme.border} shadow ${s.badge}`}>
          #{jerseyNumber}
        </span>
      )}
    </div>
  );
};

export default PlayerAvatar;
