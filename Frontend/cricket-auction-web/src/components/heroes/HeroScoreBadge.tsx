import React from 'react';

interface HeroScoreBadgeProps {
  score: number;
  level?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showLabel?: boolean;
}

export const HeroScoreBadge: React.FC<HeroScoreBadgeProps> = ({
  score,
  level,
  size = 'md',
  showLabel = true,
}) => {
  const numericScore = typeof score === 'number' && !isNaN(score) ? score : 0;

  const getScoreColor = (val: number) => {
    if (val >= 93) return { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/40', glow: 'shadow-[0_0_15px_rgba(16,185,129,0.3)]', gradient: 'from-emerald-400 to-teal-500' };
    if (val >= 85) return { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/40', glow: 'shadow-[0_0_15px_rgba(245,158,11,0.3)]', gradient: 'from-amber-400 to-orange-500' };
    if (val >= 75) return { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/40', glow: 'shadow-[0_0_15px_rgba(59,130,246,0.3)]', gradient: 'from-blue-400 to-cyan-500' };
    if (val >= 60) return { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/40', glow: 'shadow-[0_0_15px_rgba(168,85,247,0.3)]', gradient: 'from-purple-400 to-indigo-500' };
    return { bg: 'bg-slate-500/15', text: 'text-slate-400', border: 'border-slate-500/40', glow: '', gradient: 'from-slate-400 to-gray-500' };
  };

  const style = getScoreColor(numericScore);

  if (size === 'xl') {
    return (
      <div className="flex flex-col items-center">
        <div className={`relative w-24 h-24 rounded-full border-2 ${style.border} ${style.bg} ${style.glow} flex flex-col items-center justify-center p-2`}>
          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">HERO SCORE</span>
          <span className={`text-3xl font-black bg-gradient-to-br ${style.gradient} bg-clip-text text-transparent`}>
            {numericScore.toFixed(1)}
          </span>
          <span className="text-[9px] text-slate-400 font-medium">/ 100</span>
        </div>
        {showLabel && level && (
          <span className={`mt-2 text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${style.border} ${style.bg} ${style.text}`}>
            {level}
          </span>
        )}
      </div>
    );
  }

  if (size === 'lg') {
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border ${style.border} ${style.bg} ${style.glow}`}>
        <span className="text-xs font-bold text-slate-400">HERO</span>
        <span className={`text-lg font-black ${style.text}`}>{numericScore.toFixed(1)}</span>
        {level && <span className="text-xs font-medium text-slate-300 hidden sm:inline">• {level}</span>}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${style.border} ${style.bg} ${style.glow}`}>
      <span className="text-[10px] font-bold text-slate-400">HERO</span>
      <span className={`text-sm font-extrabold ${style.text}`}>{numericScore.toFixed(1)}</span>
    </div>
  );
};

export default HeroScoreBadge;
