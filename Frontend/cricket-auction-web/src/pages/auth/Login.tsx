import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Gavel, Lock, User, AlertCircle, Sparkles, Shield, ArrowRight } from 'lucide-react';

export const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoUser: string, demoPass: string = 'Admin@123') => {
    setError(null);
    setLoading(true);
    setUsername(demoUser);
    setPassword(demoPass);
    try {
      await login(demoUser, demoPass);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const personas = [
    { username: 'superadmin', password: 'Admin@123', label: '👑 Super Admin', role: 'Full System Control', color: 'border-amber-500/40 text-amber-400' },
    { username: 'admin', password: 'Admin@123', label: '⚙️ League Admin', role: 'Seasons & Players Admin', color: 'border-purple-500/40 text-purple-400' },
    { username: 'auctioneer', password: 'Admin@123', label: '🔨 Auctioneer', role: 'Live Floor Gavel Control', color: 'border-red-500/40 text-red-400' },
    { username: 'manager_ishan', password: 'Admin@123', label: '🏏 Ishan Super King', role: 'Franchise Manager (Ishu)', color: 'border-yellow-500/40 text-yellow-400' },
    { username: 'manager_devu', password: 'Admin@123', label: '🏏 Devu Super King', role: 'Franchise Manager (Devu)', color: 'border-blue-500/40 text-blue-400' },
    { username: 'manager_prem', password: 'Admin@123', label: '⭐ Prem Star 11', role: 'Franchise Manager (Prem)', color: 'border-emerald-500/40 text-emerald-400' },
    { username: 'manager_vanjara', password: 'Admin@123', label: '🏏 Vanjara 11', role: 'Franchise Manager (Praharsh)', color: 'border-rose-500/40 text-rose-400' }
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-amber-500 selection:text-black">
      
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 p-0.5 shadow-2xl shadow-amber-500/30 mb-4">
          <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
            <Gavel className="w-8 h-8 text-amber-400" />
          </div>
        </div>
        <h2 className="text-3xl font-black tracking-tight text-white font-display">
          PCL AUCTION SYSTEM
        </h2>
        <p className="mt-2 text-xs text-slate-400 font-mono">
          Premier Cricket League Live Bidding & Management Portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl relative z-10">
        <div className="glass-panel py-8 px-6 sm:px-10 rounded-3xl border border-slate-800 bg-slate-900/80 shadow-2xl space-y-6">
          
          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-400 text-xs flex items-center space-x-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Username or Email</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. superadmin / manager_mum / auctioneer"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-wider transition shadow-lg shadow-amber-500/20 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In To Console'}
            </button>
          </form>

          {/* Quick Demo Login Personas */}
          <div className="pt-4 border-t border-slate-800">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono mb-2 flex items-center justify-between">
              <span>Demo Personas (Default Password: <span className="text-amber-400">Admin@123</span>)</span>
              <span className="text-amber-400">One-Click Login</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              {personas.map((p) => (
                <button
                  key={p.username}
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickDemoLogin(p.username, p.password)}
                  className={`p-2 rounded-xl bg-slate-950 border border-slate-800 hover:${p.color} text-left text-slate-300 hover:text-white transition disabled:opacity-40 group`}
                >
                  <div className="font-bold text-white group-hover:text-amber-400 truncate">
                    {p.label}
                  </div>
                  <div className="text-[9px] text-slate-500 font-mono truncate">{p.username}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="text-center pt-2 text-[11px] text-slate-400">
            <Link to="/" className="hover:text-amber-400 underline font-mono">
              Continue to Live Auction as Guest Viewer &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
