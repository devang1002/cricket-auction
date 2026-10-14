import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: 'amber' | 'emerald' | 'blue' | 'purple' | 'red' | 'cyan';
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
    amber: 'from-amber-100 to-amber-50 text-amber-700 border-amber-200',
    emerald: 'from-emerald-100 to-emerald-50 text-emerald-700 border-emerald-200',
    blue: 'from-blue-100 to-blue-50 text-blue-700 border-blue-200',
    purple: 'from-purple-100 to-purple-50 text-purple-700 border-purple-200',
    red: 'from-red-100 to-red-50 text-red-700 border-red-200',
    cyan: 'from-cyan-100 to-cyan-50 text-cyan-700 border-cyan-200'
  };

  return (
    <div className="glass-panel glass-panel-hover rounded-3xl p-5 border border-slate-200/90 relative overflow-hidden group shadow-xs transition-all bg-white">
      {/* Background glow circle */}
      <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-gradient-to-br from-slate-100 to-transparent blur-xl pointer-events-none group-hover:scale-150 transition-transform duration-500" />
      
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">{title}</span>
        <div className={`p-2.5 rounded-2xl bg-gradient-to-br ${colorMap[color]} border shadow-xs`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-3">
        <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 font-display">{value}</div>
        {subtitle && <p className="text-xs text-slate-500 mt-1 font-medium">{subtitle}</p>}
      </div>

      {trend && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center text-xs">
          <span className={`px-2 py-0.5 rounded-full font-bold mr-2 text-[10px] font-mono ${
            trendPositive 
              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
              : 'bg-rose-100 text-rose-800 border border-rose-300'
          }`}>
            {trend}
          </span>
          <span className="text-slate-500 text-[11px]">vs target</span>
        </div>
      )}
    </div>
  );
};
