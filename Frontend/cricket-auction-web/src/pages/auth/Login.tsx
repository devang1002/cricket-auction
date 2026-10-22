import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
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
  ArrowRight,
  UserPlus,
  LogIn,
  Upload,
  Image as ImageIcon,
  Trash2,
  Target,
  Users,
  Crown,
  KeyRound,
  X,
  ShieldCheck,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { playerApi } from '../../api/playerApi';
import { teamApi } from '../../api/teamApi';
import { CricketAuctionLogo } from '../../components/common/CricketAuctionLogo';
import { authApi } from '../../api/authApi';

// Floating IPL Team Logos Configuration
const FLOATING_TEAMS = [
  { id: 'rcb', name: 'Royal Challengers Bengaluru', file: '/images/teams/rcb.svg', style: 'top-[12%] left-[8%] w-14 sm:w-16 animate-float-slow' },
  { id: 'kkr', name: 'Kolkata Knight Riders', file: '/images/teams/kkr.svg', style: 'top-[9%] left-[23%] w-12 sm:w-14 animate-float-reverse' },
  { id: 'rr', name: 'Rajasthan Royals', file: '/images/teams/rr.svg', style: 'top-[8%] right-[16%] w-14 sm:w-16 animate-float-drift' },
  { id: 'mi', name: 'Mumbai Indians', file: '/images/teams/mi.svg', style: 'top-[44%] right-[8%] w-14 sm:w-16 animate-float-slow' },
  { id: 'srh', name: 'Sunrisers Hyderabad', file: '/images/teams/srh.svg', style: 'top-[46%] left-[10%] w-13 sm:w-15 animate-float-reverse' },
  { id: 'csk', name: 'Chennai Super Kings', file: '/images/teams/csk.svg', style: 'bottom-[14%] left-[9%] w-15 sm:w-18 animate-float-slow' },
  { id: 'dc', name: 'Delhi Capitals', file: '/images/teams/dc.svg', style: 'bottom-[12%] right-[10%] w-13 sm:w-15 animate-float-reverse' },
  { id: 'gt', name: 'Gujarat Titans', file: '/images/teams/gt.svg', style: 'top-[26%] right-[24%] w-9 sm:w-11 opacity-60 animate-float-drift' },
  { id: 'lsg', name: 'Lucknow Super Giants', file: '/images/teams/lsg.svg', style: 'bottom-[24%] right-[22%] w-10 sm:w-12 opacity-70 animate-float-slow' },
  { id: 'pbks', name: 'Punjab Kings', file: '/images/teams/pbks.svg', style: 'top-[28%] left-[22%] w-9 sm:w-11 opacity-60 animate-float-reverse' },
];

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
  const [showDemoPersonas, setShowDemoPersonas] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);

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
    { username: 'superadmin', password: 'Admin@123', label: 'Super Admin', icon: Crown, role: 'Full System Control', badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
    { username: 'organizer', password: 'Admin@123', label: 'Match Organizer', icon: Target, role: 'Scorer & Master', badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
    { username: 'yatin', password: 'Admin@123', label: 'YATIN_11', icon: Trophy, role: 'Franchise Owner', badgeBg: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' },
    { username: 'praharsh', password: 'Admin@123', label: 'Praharsh_11', icon: Trophy, role: 'Franchise Owner', badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
    { username: 'ishan', password: 'Admin@123', label: 'Ishan (Player)', icon: UserIcon, role: 'All-Rounder', badgeBg: 'bg-teal-500/20 text-teal-300 border-teal-500/30' },
    { username: 'prem', password: 'Admin@123', label: 'Prem (Player)', icon: UserIcon, role: 'Player Portal', badgeBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' },
    { username: 'devangprajapati055', password: 'Admin@123', label: 'Devang (Super Admin)', icon: Crown, role: 'Full System Control', badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/30' }
  ];

  return (
    <div className="min-h-screen relative flex flex-col justify-between overflow-x-hidden bg-[#080c14] text-slate-100 selection:bg-amber-400 selection:text-slate-950">
      
      {/* 1. Photorealistic Cricket Stadium Arena Background */}
      <div 
        className="fixed inset-0 bg-cover bg-center bg-no-repeat z-0"
        style={{ backgroundImage: `url('/images/stadium_login_bg.jpg')` }}
      />

      {/* 2. Atmospheric Stadium Vignette & Contrast Overlay */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#080c14]/70 via-[#080c14]/30 to-[#080c14]/85 z-0 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_30%,_rgba(8,12,20,0.65)_80%,_rgba(8,12,20,0.92)_100%)] z-0 pointer-events-none" />

      {/* Ambient Stadium Floodlight Warm & Cool Accents */}
      <div className="fixed top-0 left-1/4 -translate-x-1/2 w-[600px] h-[300px] bg-amber-500/10 rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="fixed bottom-0 right-1/4 translate-x-1/2 w-[600px] h-[300px] bg-blue-500/10 rounded-full blur-[140px] pointer-events-none z-0" />

      {/* 3. Floating IPL Team Logos In Background (Interactive Hover) */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
        {FLOATING_TEAMS.map((team) => (
          <div
            key={team.id}
            title={team.name}
            className={`absolute transition-all duration-700 pointer-events-auto filter drop-shadow-[0_8px_25px_rgba(0,0,0,0.85)] hover:scale-125 cursor-pointer ${team.style}`}
          >
            <img 
              src={team.file} 
              alt={team.name} 
              className="w-full h-auto object-contain max-h-18" 
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        ))}
      </div>

      {/* Top Bar Branding */}
      <header className="relative z-10 w-full px-6 py-4 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-900/80 backdrop-blur-md border border-slate-800 shadow-xl text-slate-100 hover:bg-slate-800 transition group">
          <CricketAuctionLogo size="sm" />
          <span className="font-bold text-xs uppercase tracking-wider text-amber-400 font-display">
            Cricket Auction & Arena
          </span>
        </Link>

        {/* Quick Guest Mode Link */}
        <Link
          to="/"
          onClick={() => localStorage.setItem('guest_mode', 'true')}
          className="text-xs font-semibold px-4 py-2 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-200 backdrop-blur-md border border-slate-800 shadow-xl transition flex items-center gap-1.5"
        >
          <span>Live Arena Guest</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
        </Link>
      </header>

      {/* 4. Center Glassmorphic Card Container */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-[440px]">
          
          {/* Navigation Pill Switcher */}
          <div className="flex rounded-full bg-slate-900/90 backdrop-blur-md p-1 border border-slate-800 mb-4 shadow-2xl">
            <button
              type="button"
              onClick={() => { setActiveTab('login'); setError(null); }}
              className={`flex-1 py-2 px-3 rounded-full text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'login'
                  ? 'bg-amber-400 text-slate-950 shadow-md scale-[1.02]'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('franchise'); setError(null); }}
              className={`flex-1 py-2 px-3 rounded-full text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'franchise'
                  ? 'bg-amber-400 text-slate-950 shadow-md scale-[1.02]'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              <span>Franchise</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('player'); setError(null); }}
              className={`flex-1 py-2 px-3 rounded-full text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'player'
                  ? 'bg-emerald-500 text-white shadow-md scale-[1.02]'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Player</span>
            </button>
          </div>

          {/* MAIN GLASSMORPHIC CARD (Stadium Dark Mode) */}
          <div className="relative rounded-[36px] p-7 sm:p-9 bg-slate-950/85 backdrop-blur-2xl border border-slate-800/80 shadow-[0_25px_65px_rgba(0,0,0,0.65)] transition-all duration-300 text-slate-100">
            
            {/* Ambient Inner Glow */}
            <div className="absolute inset-0 rounded-[36px] bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

            {/* Error Message Banner */}
            {error && (
              <div className="mb-4 p-3 rounded-2xl bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-center gap-2 animate-in fade-in shadow-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Success Message Banner */}
            {success && (
              <div className="mb-4 p-3 rounded-2xl bg-emerald-950/50 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in shadow-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{success}</span>
              </div>
            )}

            {/* ========================================================================= */}
            {/* VIEW 1: LOGIN FORM */}
            {/* ========================================================================= */}
            {activeTab === 'login' && (
              <div className="space-y-6 animate-in fade-in">
                
                {/* 1. Header: "Login" */}
                <div className="text-center pb-1">
                  <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-display">
                    Login
                  </h1>
                </div>

                {/* 3. Input Fields (Pill Shaped Capsules) */}
                <form onSubmit={handleLoginSubmit} className="space-y-4 pt-2">
                  
                  {/* Username / Email Input */}
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="Username"
                      className="w-full py-3.5 px-6 rounded-full bg-slate-900/90 hover:bg-slate-900 focus:bg-slate-900 border border-slate-700/80 text-white placeholder-slate-500 text-sm backdrop-blur-md shadow-inner focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 transition-all"
                    />
                  </div>

                  {/* Password Input */}
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full py-3.5 pl-6 pr-12 rounded-full bg-slate-900/90 hover:bg-slate-900 focus:bg-slate-900 border border-slate-700/80 text-white placeholder-slate-500 text-sm backdrop-blur-md shadow-inner focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition cursor-pointer p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* 4. Action Button (Cricket Leather Ball Maroon Capsule) */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 px-8 rounded-full bg-gradient-to-r from-[#7b2229] via-[#9e2a2b] to-[#7b2229] hover:from-[#8c2830] hover:to-[#b0303b] text-white font-bold text-sm tracking-wide shadow-md shadow-[#7b2229]/25 border border-white/30 transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <>
                          <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <span>Login</span>
                      )}
                    </button>
                  </div>

                  {/* 5. Forgot Password Link */}
                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(true)}
                      className="text-xs text-slate-400 hover:text-amber-400 transition hover:underline cursor-pointer font-medium tracking-wide"
                    >
                      Forgot password
                    </button>
                  </div>

                </form>

              </div>
            )}

            {/* ========================================================================= */}
            {/* VIEW 2: FRANCHISE SIGN UP */}
            {/* ========================================================================= */}
            {activeTab === 'franchise' && (
              <div className="space-y-4 animate-in fade-in text-xs max-h-[500px] overflow-y-auto pr-1">
                <div className="text-center space-y-1 pb-1">
                  <h2 className="text-2xl font-black text-white uppercase tracking-tight font-display">
                    Register Franchise
                  </h2>
                  <p className="text-slate-400 text-[11px]">
                    Create your team franchise, upload crest, set purse budget & owner login.
                  </p>
                </div>

                <form onSubmit={handleFranchiseSubmit} className="space-y-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Season & Tournament *</label>
                    <select
                      value={franchiseForm.seasonId}
                      onChange={(e) => setFranchiseForm({ ...franchiseForm, seasonId: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-full bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    >
                      {leagues.map((l) => (
                        <option key={l.seasonId} value={l.seasonId} className="bg-slate-900 text-white">
                          {l.leagueName} ({l.seasonCode}) {l.auctionName ? `• ${l.auctionName}` : ''}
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
                      className="w-full px-4 py-2.5 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    />
                  </div>

                  {/* Logo Upload Box */}
                  <div className="p-3 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                        <span>Team Logo Image</span>
                      </span>
                      {franchiseForm.logo && (
                        <button
                          type="button"
                          onClick={() => setFranchiseForm((prev) => ({ ...prev, logo: '' }))}
                          className="text-[10px] text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-xl border border-slate-700 overflow-hidden flex items-center justify-center shrink-0 shadow-inner bg-slate-950"
                      >
                        {franchiseForm.logo ? (
                          <img
                            src={franchiseForm.logo}
                            alt="Logo"
                            className="w-full h-full object-cover"
                            onError={() => setFranchiseForm((prev) => ({ ...prev, logo: '' }))}
                          />
                        ) : (
                          <span className="font-bold text-slate-400 text-xs">
                            {franchiseForm.shortCode || 'LOGO'}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 space-y-1">
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] shadow-xs">
                          <Upload className="w-3 h-3" />
                          <span>Choose File</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoFileChange}
                            className="hidden"
                          />
                        </label>
                        <input
                          type="url"
                          placeholder="or paste logo URL"
                          value={franchiseForm.logo}
                          onChange={(e) => setFranchiseForm({ ...franchiseForm, logo: e.target.value })}
                          className="w-full px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-200 text-[11px] placeholder-slate-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Short Code (2-4) *</label>
                      <input
                        type="text"
                        required
                        maxLength={4}
                        placeholder="RCG"
                        value={franchiseForm.shortCode}
                        onChange={(e) => setFranchiseForm({ ...franchiseForm, shortCode: e.target.value.toUpperCase() })}
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500 uppercase font-mono"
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
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Owner Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="owner@franchise.com"
                        value={franchiseForm.ownerEmail}
                        onChange={(e) => setFranchiseForm({ ...franchiseForm, ownerEmail: e.target.value })}
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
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
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Password *</label>
                      <input
                        type="password"
                        required
                        placeholder="Create password"
                        value={franchiseForm.password}
                        onChange={(e) => setFranchiseForm({ ...franchiseForm, password: e.target.value })}
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Confirm Password *</label>
                      <input
                        type="password"
                        required
                        placeholder="Confirm"
                        value={franchiseForm.confirmPassword}
                        onChange={(e) => setFranchiseForm({ ...franchiseForm, confirmPassword: e.target.value })}
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black uppercase tracking-wider text-xs shadow-md transition cursor-pointer"
                  >
                    {loading ? 'Submitting Registration...' : 'Complete Franchise Sign Up'}
                  </button>
                </form>
              </div>
            )}

            {/* ========================================================================= */}
            {/* VIEW 3: PLAYER SIGN UP */}
            {/* ========================================================================= */}
            {activeTab === 'player' && (
              <div className="space-y-4 animate-in fade-in text-xs max-h-[500px] overflow-y-auto pr-1">
                <div className="text-center space-y-1 pb-1">
                  <h2 className="text-2xl font-black text-white uppercase tracking-tight font-display">
                    Player Registration
                  </h2>
                  <p className="text-slate-400 text-[11px]">
                    Create your athlete portal account to participate in upcoming cricket drafts.
                  </p>
                </div>

                <form onSubmit={handlePlayerSubmit} className="space-y-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Season & Tournament *</label>
                    <select
                      value={playerForm.auctionId}
                      onChange={(e) => setPlayerForm({ ...playerForm, auctionId: e.target.value })}
                      className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    >
                      {leagues.map((l) => (
                        <option key={l.auctionId || l.seasonId} value={l.auctionId} className="bg-slate-900 text-white">
                          {l.leagueName} ({l.seasonCode}) {l.auctionName ? `• ${l.auctionName}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">First Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Prem"
                        value={playerForm.firstName}
                        onChange={(e) => setPlayerForm({ ...playerForm, firstName: e.target.value })}
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Last Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Mistry"
                        value={playerForm.lastName}
                        onChange={(e) => setPlayerForm({ ...playerForm, lastName: e.target.value })}
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        placeholder="prem@example.com"
                        value={playerForm.email}
                        onChange={(e) => setPlayerForm({ ...playerForm, email: e.target.value })}
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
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
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Password *</label>
                      <input
                        type="password"
                        required
                        placeholder="Create password"
                        value={playerForm.password}
                        onChange={(e) => setPlayerForm({ ...playerForm, password: e.target.value })}
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Confirm *</label>
                      <input
                        type="password"
                        required
                        placeholder="Confirm password"
                        value={playerForm.confirmPassword}
                        onChange={(e) => setPlayerForm({ ...playerForm, confirmPassword: e.target.value })}
                        className="w-full px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black uppercase tracking-wider text-xs shadow-md transition cursor-pointer"
                  >
                    {loading ? 'Registering Player...' : 'Create Account & Sign In'}
                  </button>
                </form>
              </div>
            )}

          </div>

          {/* QUICK DEMO PERSONAS DRAWER (Collapsible For Instant Developer / User Testing) */}
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowDemoPersonas(!showDemoPersonas)}
              className="w-full py-2 px-4 rounded-full bg-slate-900/85 hover:bg-slate-800 backdrop-blur-md border border-slate-800 text-slate-200 text-xs font-semibold flex items-center justify-between shadow-lg transition cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>One-Click Demo Personas (Admin • Owner • Player)</span>
              </span>
              {showDemoPersonas ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>

            {showDemoPersonas && (
              <div className="mt-2.5 p-3 rounded-2xl bg-slate-950/90 backdrop-blur-xl border border-slate-800/90 shadow-2xl grid grid-cols-2 sm:grid-cols-3 gap-2 animate-in fade-in">
                {personas.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.username}
                      type="button"
                      disabled={loading}
                      onClick={() => handleQuickDemoLogin(p.username, p.password)}
                      className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800/80 text-left transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className={`p-1 rounded-md border ${p.badgeBg}`}>
                          <Icon className="w-3 h-3" />
                        </span>
                        <span className="font-bold text-white text-[11px] truncate">
                          {p.label}
                        </span>
                      </div>
                      <div className="text-[9px] text-slate-400 font-mono truncate pl-1">
                        {p.role}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </main>

      {/* 5. Minimalistic Broadcast Footer (Stadium Dark Mode) */}
      <footer className="relative z-10 w-full py-3 px-6 text-center text-[11px] text-slate-400 backdrop-blur-md bg-slate-950/80 border-t border-slate-800/80 shadow-xl">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Cricket Auction & Arena Platform &copy; {new Date().getFullYear()}</span>
          <div className="flex items-center gap-3 text-slate-400">
            <span>Live Floor Engine</span>
            <span>•</span>
            <span>CricHeroes Integration</span>
            <span>•</span>
            <span className="text-emerald-400 font-bold">SignalR Low Latency</span>
          </div>
        </div>
      </footer>

      {/* Forgot Password Modal (Stadium Dark Mode) */}
      {showForgotPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm rounded-[32px] p-6 bg-slate-950 border border-slate-800 shadow-2xl backdrop-blur-xl relative text-slate-100">
            <button
              type="button"
              onClick={() => { setShowForgotPassword(false); setForgotSubmitted(false); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2 mb-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400">
                <KeyRound className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Reset Password</h3>
              <p className="text-xs text-slate-400">
                Enter your registered username or email to receive password reset instructions.
              </p>
            </div>

            {forgotSubmitted ? (
              <div className="space-y-4">
                <div className="p-3 rounded-2xl bg-emerald-950/50 border border-emerald-800 text-emerald-300 text-xs text-center">
                  Password reset link has been dispatched to your email address (or use default demo credentials <strong className="text-white">Admin@123</strong>).
                </div>
                <button
                  type="button"
                  onClick={() => { setShowForgotPassword(false); setForgotSubmitted(false); }}
                  className="w-full py-2.5 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs shadow-xs cursor-pointer"
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setForgotSubmitted(true);
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  required
                  placeholder="Username or Email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="w-full py-2.5 px-4 rounded-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#7b2229] via-[#9e2a2b] to-[#7b2229] text-white font-bold text-xs shadow-md border border-white/20 cursor-pointer"
                >
                  Send Recovery Link
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default Login;
