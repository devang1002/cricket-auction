import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Sparkles } from 'lucide-react';
import { useSettings } from '@/contexts/CricketHeroesSettingsContext';

export const Footer: React.FC = () => {
  const { appName, tagline } = useSettings();

  return (
    <footer className="bg-slate-950 dark:bg-[#050811] light:bg-slate-100 border-t border-slate-800/80 dark:border-slate-800/80 mt-20 pt-16 pb-12 text-slate-400 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800/60">
          {/* Brand & Mission */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-800 flex items-center justify-center text-white shadow-lg">
                <Trophy className="w-5 h-5" />
              </div>
              <span className="font-black text-xl text-white tracking-tight uppercase">
                {appName || 'CRICKET HEROES'}
              </span>
            </Link>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              {tagline || 'The premier dynamic cricket ecosystem. Discover iconic legends, compare career performance metrics, celebrate historic milestones, and follow real-time live match actions.'}
            </p>
            <div className="flex items-center gap-3 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20">
                <Sparkles className="w-3.5 h-3.5" /> 100% Dynamic Database Driven
              </span>
            </div>
          </div>

          {/* Discover Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Discover</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/heroes" className="hover:text-emerald-400 transition-colors">Cricket Heroes Ranking</Link></li>
              <li><Link to="/players" className="hover:text-emerald-400 transition-colors">Players Directory</Link></li>
              <li><Link to="/compare" className="hover:text-emerald-400 transition-colors">Head-to-Head Compare</Link></li>
              <li><Link to="/teams" className="hover:text-emerald-400 transition-colors">Teams & Franchises</Link></li>
              <li><Link to="/tournaments" className="hover:text-emerald-400 transition-colors">Tournaments & Leagues</Link></li>
            </ul>
          </div>

          {/* Scores & Stats */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Match & Records</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/matches" className="hover:text-emerald-400 transition-colors">Live Match Center</Link></li>
              <li><Link to="/records" className="hover:text-emerald-400 transition-colors">Historic World Records</Link></li>
              <li><Link to="/news" className="hover:text-emerald-400 transition-colors">Cricket News & Reports</Link></li>
            </ul>
          </div>

          {/* About Hero Score Engine */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Hero Score Engine</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Proprietary mathematical scoring model (0–100) evaluating performance, consistency, strike rate, match impact, recent form, and awards.
            </p>
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              <span className="font-bold text-emerald-400">Formula Breakdown:</span>
              <div className="text-[11px] text-slate-400 mt-1">
                Perf 30% • Cons 20% • Form 20% • Impact 15% • Awards 10%
              </div>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} {appName || 'Cricket Heroes'} Application. Real-Time Connected.</p>
          <div className="flex items-center gap-4">
            <Link to="/" className="hover:text-slate-400">Privacy Policy</Link>
            <span>•</span>
            <Link to="/" className="hover:text-slate-400">Terms of Service</Link>
            <span>•</span>
            <Link to="/admin/dashboard" className="text-emerald-500 hover:text-emerald-400 font-semibold">Admin Console</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
