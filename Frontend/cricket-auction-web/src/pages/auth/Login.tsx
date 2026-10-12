import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Gavel, 
  Lock, 
  User as UserIcon, 
  Mail, 
  Phone, 
  Building, 
  DollarSign, 
  Trophy, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Sparkles, 
  ShieldCheck, 
  ArrowRight,
  UserPlus,
  LogIn,
  Activity,
  Award,
  Upload,
  Image as ImageIcon,
  Trash2,
  Shield
} from 'lucide-react';
import { playerApi } from '../../api/playerApi';
import { teamApi } from '../../api/teamApi';
import { authApi } from '../../api/authApi';

export const Login: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'franchise' ? 'franchise' : searchParams.get('tab') === 'player' ? 'player' : 'login';
  
  const [activeTab, setActiveTab] = useState<'login' | 'franchise' | 'player'>(initialTab);
  const { login } = useAuth();
  const navigate = useNavigate();

  // Common State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Active Leagues & Categories for Public Registration
  const [leagues, setLeagues] = useState<any[]>([]);

  // 1. Login State
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // 2. Franchise Sign Up State
  const [franchiseForm, setFranchiseForm] = useState({
    seasonId: '',
    teamName: '',
    shortCode: '',
    logo: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    managerName: '',
    totalBudget: 10000000,
    primaryColor: '#F59E0B',
    secondaryColor: '#1E40AF',
    password: '',
    confirmPassword: ''
  });

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 3 * 1024 * 1024) {
        setError('Image file is too large. Please select an image under 3MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const result = uploadEvent.target?.result as string;
        setFranchiseForm((prev) => ({ ...prev, logo: result }));
      };
      reader.readAsDataURL(file);
    }
  };

  // 3. Player Sign Up State
  const [playerForm, setPlayerForm] = useState({
    auctionId: '',
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    country: 'India',
    city: '',
    playerType: 3, // AllRounder
    battingStyle: 1, // RightHand
    bowlingStyle: 1, // RightArmMedium
    requestedBasePrice: 2000000,
    password: '',
    confirmPassword: ''
  });

  useEffect(() => {
    loadLeagues();
  }, []);

  const loadLeagues = async () => {
    try {
      const data = await playerApi.getActiveLeagues();
      setLeagues(data || []);
      if (data && data.length > 0) {
        setFranchiseForm(prev => ({ ...prev, seasonId: data[0].seasonId.toString() }));
        setPlayerForm(prev => ({ ...prev, auctionId: data[0].auctionId.toString() }));
      }
    } catch (err) {
      console.error('Failed to load active leagues', err);
    }
  };

  // --- Handlers ---
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      await login(loginIdentifier, loginPassword);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoUser: string, demoPass: string = 'Admin@123') => {
    setError(null);
    setSuccess(null);
    setLoading(true);
    setLoginIdentifier(demoUser);
    setLoginPassword(demoPass);
    try {
      await login(demoUser, demoPass);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleFranchiseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!franchiseForm.teamName || !franchiseForm.shortCode || !franchiseForm.ownerName || !franchiseForm.ownerEmail || !franchiseForm.password) {
      setError('Please fill in all mandatory franchise fields.');
      return;
    }

    if (franchiseForm.password !== franchiseForm.confirmPassword) {
      setError('Passwords do not match. Please verify.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        seasonId: Number(franchiseForm.seasonId) || 1,
        teamName: franchiseForm.teamName,
        shortCode: franchiseForm.shortCode.toUpperCase(),
        teamCode: franchiseForm.shortCode.toUpperCase(),
        logo: franchiseForm.logo || undefined,
        ownerName: franchiseForm.ownerName,
        ownerEmail: franchiseForm.ownerEmail,
        ownerPhone: franchiseForm.ownerPhone,
        managerName: franchiseForm.managerName || franchiseForm.ownerName,
        requestedPurse: Number(franchiseForm.totalBudget) || 10000000,
        totalBudget: Number(franchiseForm.totalBudget) || 10000000,
        primaryColor: franchiseForm.primaryColor,
        secondaryColor: franchiseForm.secondaryColor,
        password: franchiseForm.password
      };

      await teamApi.publicRegisterFranchise(payload);
      
      // Auto-login immediately with newly created credentials
      try {
        await login(franchiseForm.ownerEmail, franchiseForm.password);
        navigate('/');
      } catch {
        setSuccess('Franchise registered successfully! Please sign in using your Owner Email and Password.');
        setLoginIdentifier(franchiseForm.ownerEmail);
        setLoginPassword(franchiseForm.password);
        setActiveTab('login');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to submit franchise registration.');
    } finally {
      setLoading(false);
    }
  };

  const handlePlayerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!playerForm.firstName || !playerForm.lastName || !playerForm.email || !playerForm.phoneNumber || !playerForm.password) {
      setError('Please fill in all mandatory fields.');
      return;
    }

    if (playerForm.password !== playerForm.confirmPassword) {
      setError('Passwords do not match. Please verify.');
      return;
    }

    setLoading(true);
    try {
      const fullName = `${playerForm.firstName} ${playerForm.lastName}`.trim();
      await authApi.registerUser({
        fullName,
        email: playerForm.email.trim().toLowerCase(),
        phoneNumber: playerForm.phoneNumber.trim(),
        password: playerForm.password
      });

      // Auto-login immediately with newly created credentials
      try {
        await login(playerForm.email.trim(), playerForm.password);
        navigate('/tournaments/register');
      } catch {
        setSuccess('Account created successfully! Please sign in using your Email and Password.');
        setLoginIdentifier(playerForm.email);
        setLoginPassword(playerForm.password);
        setActiveTab('login');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create account.');
    } finally {
      setLoading(false);
    }
  };

  const personas = [
    { username: 'superadmin', password: 'Admin@123', label: '👑 Super Admin', role: 'Full Access', color: 'border-amber-500/40 text-amber-400' },
    { username: 'organizer', password: 'Admin@123', label: '🎯 Match Organizer', role: 'Scorer & Creator', color: 'border-emerald-500/40 text-emerald-400' },
    { username: 'yatin', password: 'Admin@123', label: '🏏 YATIN_11', role: 'Franchise Manager', color: 'border-yellow-500/40 text-yellow-400' },
    { username: 'praharsh', password: 'Admin@123', label: '🏏 Praharsh_11', role: 'Franchise Manager', color: 'border-blue-500/40 text-blue-400' },
    { username: 'ishan', password: 'Admin@123', label: '👤 Ishan (Player)', role: 'Player Portal', color: 'border-teal-500/40 text-teal-400' },
    { username: 'prem', password: 'Admin@123', label: '👤 Prem (Player)', role: 'Player Portal', color: 'border-cyan-500/40 text-cyan-400' },
    { username: 'devangprajapati055', password: 'Admin@123', label: '👤 Devang (Player)', role: 'Player Portal', color: 'border-violet-500/40 text-violet-400' }
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-10 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-amber-500 selection:text-black">
      
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-10 left-10 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Logo */}
      <div className="sm:mx-auto sm:w-full sm:max-w-2xl relative z-10 text-center mb-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 p-0.5 shadow-2xl shadow-amber-500/30 mb-3">
          <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
            <Gavel className="w-8 h-8 text-amber-400" />
          </div>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white font-display">
          CRICKIO AUCTION <span className="text-amber-400">PRO</span>
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-400 font-mono">
          Unified Cricket Auction Engine & Real-time Live Bidding Portal
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-2xl relative z-10 px-3">
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 bg-slate-900/90 shadow-2xl backdrop-blur-2xl">
          
          {/* Main Navigation Tabs */}
          <div className="flex rounded-2xl bg-slate-950/80 p-1.5 border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => { setActiveTab('login'); setError(null); }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
                activeTab === 'login'
                  ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-lg shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('franchise'); setError(null); }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
                activeTab === 'franchise'
                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Building className="w-4 h-4" />
              <span>Franchise Sign Up</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('player'); setError(null); }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
                activeTab === 'player'
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Sign Up / Create Account</span>
            </button>
          </div>

          {/* Success Message */}
          {success && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs flex items-center space-x-2.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-400 text-xs flex items-center space-x-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 1: SIGN IN (LOGIN) */}
          {/* ========================================================================= */}
          {activeTab === 'login' && (
            <div className="space-y-6 animate-in fade-in">
              <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1.5">Username or Registered Email</label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="e.g. superadmin / owner@mumbai.com / manager_ishan"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-amber-400 focus:outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-amber-400 focus:outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3 text-slate-500 hover:text-slate-300"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-wider transition shadow-lg shadow-amber-500/20 disabled:opacity-50 flex items-center justify-center space-x-2"
                >
                  {loading ? (
                    <span>Authenticating...</span>
                  ) : (
                    <>
                      <span>Sign In To Console</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* One-Click Demo Personas */}
              <div className="pt-4 border-t border-slate-800">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono mb-2.5 flex items-center justify-between">
                  <span>One-Click Demo Personas</span>
                  <span className="text-amber-400">Password: Admin@123</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  {personas.map((p) => (
                    <button
                      key={p.username}
                      type="button"
                      disabled={loading}
                      onClick={() => handleQuickDemoLogin(p.username, p.password)}
                      className={`p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:${p.color} text-left text-slate-300 hover:text-white transition disabled:opacity-40 group`}
                    >
                      <div className="font-bold text-white group-hover:text-amber-400 truncate">
                        {p.label}
                      </div>
                      <div className="text-[9px] text-slate-500 font-mono truncate">{p.username}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 2: FRANCHISE SIGN UP */}
          {/* ========================================================================= */}
          {activeTab === 'franchise' && (
            <div className="space-y-4 animate-in fade-in text-xs">
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs">
                🏢 Register your new cricket team franchise for the upcoming league auction. You can set your own owner password to sign in anytime.
              </div>

              <form onSubmit={handleFranchiseSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Target League / Season *</label>
                    <select
                      value={franchiseForm.seasonId}
                      onChange={(e) => setFranchiseForm({ ...franchiseForm, seasonId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-400 focus:outline-none"
                    >
                      {leagues.map((l) => (
                        <option key={l.seasonId} value={l.seasonId}>
                          {l.leagueName} ({l.seasonCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Franchise / Team Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Royal Challengers Gujarat"
                      value={franchiseForm.teamName}
                      onChange={(e) => setFranchiseForm({ ...franchiseForm, teamName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Franchise Logo Upload Section */}
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-blue-400" />
                      <span>Franchise Team Logo (Upload Image)</span>
                    </label>
                    {franchiseForm.logo && (
                      <button
                        type="button"
                        onClick={() => setFranchiseForm((prev) => ({ ...prev, logo: '' }))}
                        className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3.5">
                    {/* Live Logo Preview Box */}
                    <div
                      className="w-14 h-14 rounded-2xl border-2 border-slate-700 overflow-hidden flex items-center justify-center shrink-0 shadow-inner"
                      style={{ backgroundColor: franchiseForm.primaryColor || '#1E40AF' }}
                    >
                      {franchiseForm.logo ? (
                        <img
                          src={franchiseForm.logo}
                          alt="Franchise Logo Preview"
                          className="w-full h-full object-cover"
                          onError={() => setFranchiseForm((prev) => ({ ...prev, logo: '' }))}
                        />
                      ) : (
                        <span className="font-extrabold text-white text-base tracking-wider">
                          {franchiseForm.shortCode || 'LOGO'}
                        </span>
                      )}
                    </div>

                    {/* Upload Actions */}
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Choose Logo Image</span>
                          <input
                            type="file"
                            accept="image/png, image/jpeg, image/webp, image/svg+xml"
                            onChange={handleLogoFileChange}
                            className="hidden"
                          />
                        </label>
                        <span className="text-[11px] text-slate-400">or enter image URL</span>
                      </div>

                      <input
                        type="url"
                        placeholder="https://example.com/team-logo.png"
                        value={franchiseForm.logo}
                        onChange={(e) => setFranchiseForm({ ...franchiseForm, logo: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs placeholder:text-slate-600 focus:border-blue-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Short Code (2-4 chars) *</label>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      placeholder="e.g. RCG"
                      value={franchiseForm.shortCode}
                      onChange={(e) => setFranchiseForm({ ...franchiseForm, shortCode: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono placeholder:text-slate-600 focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Owner Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Full Owner Name"
                      value={franchiseForm.ownerName}
                      onChange={(e) => setFranchiseForm({ ...franchiseForm, ownerName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Owner Phone *</label>
                    <input
                      type="tel"
                      required
                      placeholder="9898012345"
                      value={franchiseForm.ownerPhone}
                      onChange={(e) => setFranchiseForm({ ...franchiseForm, ownerPhone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Owner Email (Login Username) *</label>
                    <input
                      type="email"
                      required
                      placeholder="owner@franchiseteam.com"
                      value={franchiseForm.ownerEmail}
                      onChange={(e) => setFranchiseForm({ ...franchiseForm, ownerEmail: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Purse Budget (₹) *</label>
                    <input
                      type="number"
                      required
                      value={franchiseForm.totalBudget}
                      onChange={(e) => setFranchiseForm({ ...franchiseForm, totalBudget: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono placeholder:text-slate-600 focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Create Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="Set your login password"
                      value={franchiseForm.password}
                      onChange={(e) => setFranchiseForm({ ...franchiseForm, password: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Confirm Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="Confirm password"
                      value={franchiseForm.confirmPassword}
                      onChange={(e) => setFranchiseForm({ ...franchiseForm, confirmPassword: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white font-extrabold text-xs uppercase tracking-wider transition shadow-lg shadow-blue-500/20 disabled:opacity-50"
                >
                  {loading ? 'Submitting Registration...' : 'Complete Franchise Sign Up'}
                </button>
              </form>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 3: PLAYER SIGN UP */}
          {/* ========================================================================= */}
          {/* ========================================================================= */}
          {/* TAB 3: CREATE USER ACCOUNT */}
          {/* ========================================================================= */}
          {activeTab === 'player' && (
            <div className="space-y-4 animate-in fade-in text-xs">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                ✨ Create your player / audience user account. Once registered, you can browse all tournament seasons and apply or nominate with 1 click anytime!
              </div>

              <form onSubmit={handlePlayerSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">First Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Prem"
                      value={playerForm.firstName}
                      onChange={(e) => setPlayerForm({ ...playerForm, firstName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Last Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mistry"
                      value={playerForm.lastName}
                      onChange={(e) => setPlayerForm({ ...playerForm, lastName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Email Address (Login Username) *</label>
                    <input
                      type="email"
                      required
                      placeholder="prem@example.com"
                      value={playerForm.email}
                      onChange={(e) => setPlayerForm({ ...playerForm, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="9898012345"
                      value={playerForm.phoneNumber}
                      onChange={(e) => setPlayerForm({ ...playerForm, phoneNumber: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Create Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="Set your account password"
                      value={playerForm.password}
                      onChange={(e) => setPlayerForm({ ...playerForm, password: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Confirm Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="Confirm password"
                      value={playerForm.confirmPassword}
                      onChange={(e) => setPlayerForm({ ...playerForm, confirmPassword: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-extrabold text-xs uppercase tracking-wider transition shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{loading ? 'Creating Account...' : 'Create Account & Sign In'}</span>
                </button>
              </form>
            </div>
          )}

          {/* Guest Floor link */}
          <div className="text-center pt-5 mt-5 border-t border-slate-800/80">
            <Link 
              to="/" 
              onClick={() => localStorage.setItem('guest_mode', 'true')}
              className="text-xs text-slate-400 hover:text-amber-400 underline font-mono transition"
            >
              Enter Live Auction Floor as Guest Viewer &rarr;
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Login;
