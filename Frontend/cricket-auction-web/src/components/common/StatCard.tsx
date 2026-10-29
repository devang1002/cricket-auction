import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: 'amber' | 'emerald' | 'sky' | 'blue' | 'purple' | 'red' | 'cyan';
  trend?: string;
  trendPositive?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'amber',
  trend,
  trendPositive = true
}) => {
  const colorMap = {
    amber: 'from-amber-500/20 to-amber-500/10 text-amber-400 border-amber-500/30',
    emerald: 'from-blue-600/20 to-blue-600/10 text-blue-400 border-blue-600/30',
    sky: 'from-blue-600/20 to-blue-600/10 text-blue-400 border-blue-600/30',
    blue: 'from-blue-500/20 to-blue-500/10 text-blue-400 border-blue-500/30',
    purple: 'from-purple-500/20 to-purple-500/10 text-purple-400 border-slate-800',
    red: 'from-rose-500/20 to-rose-500/10 text-rose-400 border-rose-500/30',
    cyan: 'from-blue-600/20 to-blue-600/10 text-blue-400 border-blue-600/30'
  };

  return (
    <div className="glass-panel glass-panel-hover rounded-3xl p-5 border border-slate-800/80 relative overflow-hidden group shadow-lg transition-all bg-slate-900/80 text-slate-100">
      {/* Background glow circle */}
      <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-gradient-to-br from-white/5 to-transparent blur-xl pointer-events-none group-hover:scale-150 transition-transform duration-500" />
      
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">{title}</span>
        <div className={`p-2.5 rounded-2xl bg-gradient-to-br ${colorMap[color]} border shadow-xs`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-3">
        <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-display">{value}</div>
        {subtitle && <p className="text-xs text-slate-400 mt-1 font-medium">{subtitle}</p>}
      </div>

      {trend && (
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center text-xs">
          <span className={`px-2 py-0.5 rounded-full font-bold mr-2 text-[10px] font-mono ${
            trendPositive 
              ? 'bg-blue-600/15 text-blue-300 border border-blue-600/30' 
              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
          }`}>
            {trend}
          </span>
          <span className="text-slate-400 text-[11px]">vs target</span>
        </div>
      )}
    </div>
  );
};
