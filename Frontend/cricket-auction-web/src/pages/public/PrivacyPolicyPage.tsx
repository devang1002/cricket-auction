import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Database,
  Eye,
  UserCheck,
  ArrowLeft,
  Bell,
  FileText
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { CricketAuctionLogo } from '../../components/common/CricketAuctionLogo';

export const PrivacyPolicyPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const sections = [
    {
      icon: Database,
      title: '1. Information We Collect',
      items: [
        'Account & Profile Details: Full name, username, email address, phone number, and assigned platform role (Super Admin, Admin, Auctioneer, Franchise Manager, or Player).',
        'Franchise & Player Registration Data: Team names, short codes, crests/logos, purse allocations, playing roles, batting/bowling styles, and career statistics.',
        'Auction & Match Activity: Real-time bid history, squad retention/release logs, match scorecards, ball-by-ball commentary, and tournament standings.'
      ]
    },
    {
      icon: Eye,
      title: '2. How We Use Your Information',
      items: [
        'Operate the real-time Cricket Auction floor, including live bidding, purse validation, and automated squad updates via SignalR.',
        'Sync finalized auction squads with CricHeroes Arena tournaments, fixtures, live scoring, and leaderboards.',
        'Authenticate users securely, enforce role-based access control (RBAC), and maintain audit logs for league transparency.'
      ]
    },
    {
      icon: Lock,
      title: '3. Data Security & Local Preferences',
      items: [
        'All passwords are securely hashed before storage, and API requests are protected with JWT bearer authentication.',
        'UI preferences such as your selected Theme Customizer colors and timer display settings are stored locally on your device via browser localStorage.',
        'We do not sell, rent, or trade your personal contact information to third parties.'
      ]
    },
    {
      icon: Bell,
      title: '4. Public Tournament & Leaderboard Visibility',
      items: [
        'Player names, playing roles, team rosters, auction sale prices, and match statistics may be displayed on tournament dashboards, points tables, and match scorecards.',
        'Private account credentials, email addresses, and administrative audit logs are restricted to authorized administrators and account owners.'
      ]
    },
    {
      icon: UserCheck,
      title: '5. Your Rights & Account Controls',
      items: [
        'You can update your profile display name anytime from the top-right profile menu.',
        'You may request corrections to your player or franchise registration details through your tournament administrator.',
        'You can sign out at any time to clear active session tokens from your browser.'
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col justify-between selection:bg-crimson selection:text-sand">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0a0f1d]/90 backdrop-blur-md border-b border-crimson/30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to={isAuthenticated ? '/' : '/login'} className="flex items-center gap-3 group">
            <div className="p-1 rounded-xl bg-slate-900/90 border border-crimson/30 group-hover:border-sand/50 transition">
              <CricketAuctionLogo size="sm" />
            </div>
            <div>
              <span className="font-black text-sm sm:text-base tracking-tight text-white font-display block">
                CRICHEROES ARENA
              </span>
              <span className="text-[10px] font-mono text-sand uppercase tracking-wider block">
                Privacy &amp; Data Policy
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? '/' : '/login')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-crimson hover:bg-crimson-hover border border-crimson-hover text-sand text-xs font-mono font-bold transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isAuthenticated ? 'Back to Dashboard' : 'Back to Login'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {/* Hero Card */}
        <div className="rounded-2xl border border-crimson/40 bg-slate-900/90 p-6 sm:p-8 shadow-2xl">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-crimson/20 border border-crimson/40 flex items-center justify-center text-sand shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-crimson/20 border border-crimson/40 text-sand text-[10px] font-mono font-bold uppercase tracking-wider mb-2">
                <FileText className="w-3 h-3" />
                <span>Official Platform Policy</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white font-display tracking-tight">
                Privacy Policy
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 font-mono mt-1.5 leading-relaxed">
                Effective Date: {new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })} • Applies to Cricket Auction Floor, Franchise Console, Player Portal, and CricHeroes Arena Match Scoring.
              </p>
            </div>
          </div>
        </div>

        {/* Policy Sections */}
        <div className="grid grid-cols-1 gap-4">
          {sections.map((sec) => {
            const Icon = sec.icon;
            return (
              <section
                key={sec.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 sm:p-6 shadow-lg hover:border-crimson/40 transition space-y-3"
              >
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-800/80">
                  <div className="w-8 h-8 rounded-xl bg-crimson/15 border border-crimson/30 flex items-center justify-center text-sand shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h2 className="text-base font-bold text-white font-display tracking-tight">
                    {sec.title}
                  </h2>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed pl-1">
                  {sec.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-sand mt-2 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        {/* Contact & Footer Note */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs font-mono text-slate-400">
            Questions about your data or tournament privacy? Contact your League Administrator or Super Admin desk.
          </div>
          <Link
            to={isAuthenticated ? '/' : '/login'}
            className="px-4 py-2 rounded-xl bg-crimson hover:bg-crimson-hover border border-crimson-hover text-sand text-xs font-mono font-bold text-center transition shrink-0"
          >
            {isAuthenticated ? 'Return to Command Center' : 'Return to Sign In'}
          </Link>
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="py-4 px-6 text-center text-[11px] font-mono text-slate-500 border-t border-slate-800/80 bg-slate-950/80">
        Cricket Auction &amp; CricHeroes Arena Platform &copy; {new Date().getFullYear()} • All Rights Reserved
      </footer>
    </div>
  );
};

export default PrivacyPolicyPage;
