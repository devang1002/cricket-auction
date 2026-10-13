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
  Shield,
  Zap,
  Flame,
  Radio,
  Target,
  Users,
  Crown
} from 'lucide-react';
import { playerApi } from '../../api/playerApi';
import { teamApi } from '../../api/teamApi';
import { CricketAuctionLogo } from '../../components/common/CricketAuctionLogo';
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
    { username: 'superadmin', password: 'Admin@123', label: 'Super Admin', icon: Crown, role: 'Full System Control', badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40', glow: 'hover:border-amber-400 hover:shadow-amber-500/20' },
    { username: 'organizer', password: 'Admin@123', label: 'Match Organizer', icon: Target, role: 'Scorer & Match Master', badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', glow: 'hover:border-emerald-400 hover:shadow-emerald-500/20' },
    { username: 'yatin', password: 'Admin@123', label: 'YATIN_11', icon: Trophy, role: 'Franchise Owner', badgeBg: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40', glow: 'hover:border-yellow-400 hover:shadow-yellow-500/20' },
    { username: 'praharsh', password: 'Admin@123', label: 'Praharsh_11', icon: Trophy, role: 'Franchise Owner', badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/40', glow: 'hover:border-blue-400 hover:shadow-blue-500/20' },
    { username: 'ishan', password: 'Admin@123', label: 'Ishan (Player)', icon: UserIcon, role: 'All-Rounder Portal', badgeBg: 'bg-teal-500/20 text-teal-300 border-teal-500/40', glow: 'hover:border-teal-400 hover:shadow-teal-500/20' },
    { username: 'prem', password: 'Admin@123', label: 'Prem (Player)', icon: UserIcon, role: 'Player Portal', badgeBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40', glow: 'hover:border-cyan-400 hover:shadow-cyan-500/20' },
    { username: 'devangprajapati055', password: 'Admin@123', label: 'Devang (Player)', icon: UserIcon, role: 'Player Portal', badgeBg: 'bg-violet-500/20 text-violet-300 border-violet-500/40', glow: 'hover:border-violet-400 hover:shadow-violet-500/20' }
  ];

  return (
    <div className="min-h-screen relative flex flex-col justify-between overflow-x-hidden text-slate-100 selection:bg-amber-500 selection:text-black">
      
      {/* 1. Epic Panoramic Cricket Stadium Background Image */}
      <div 
        className="fixed inset-0 bg-cover bg-center bg-no-repeat z-0 transform scale-105 transition-transform duration-1000 ease-out"
        style={{ backgroundImage: `url('/images/cricket_arena_bg.jpg')` }}
      />

      {/* 2. Broadcast Lighting & Stadium Fog Vignette Layers */}
      <div className="fixed inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-slate-950/50 z-0 backdrop-blur-[1.5px]" />
      
      {/* Dynamic Stadium Floodlight Beams */}
      <div className="fixed top-0 left-1/4 -translate-x-1/2 w-[700px] h-[550px] bg-amber-400/15 rounded-full blur-[150px] pointer-events-none z-0" />
      <div className="fixed top-0 right-1/4 translate-x-1/2 w-[700px] h-[550px] bg-blue-500/15 rounded-full blur-[150px] pointer-events-none z-0" />
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-[900px] h-[400px] bg-emerald-500/10 rounded-full blur-[130px] pointer-events-none z-0" />


      {/* 4. Main Showcase & Login Terminal Container */}
      <main className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          
          {/* ========================================================================= */}
          {/* LEFT COLUMN: 3D CRICKET HERO COMPOSITION & ARENA SHOWCASE */}
          {/* ========================================================================= */}
          <div className="lg:col-span-6 xl:col-span-6 space-y-5 text-left">
            
            {/* Header Badge & Title */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-amber-500/30 backdrop-blur-md shadow-lg">
                <CricketAuctionLogo size="sm" />
                <span className="text-[11px] font-mono font-bold tracking-widest text-amber-400 uppercase">
                  OFFICIAL CRICHEROES ARENA ENGINE
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              </div>

              <div>
                <h1 className="text-3xl sm:text-4xl xl:text-5xl font-black tracking-tight uppercase font-display leading-tight text-white drop-shadow-md">
                  CRICHEROES <span className="gold-gradient-text drop-shadow-[0_2px_15px_rgba(245,158,11,0.6)]">ARENA</span>
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-xl font-sans leading-relaxed">
                  The unified real-time cricket platform: live auction bidding, franchise purse war-rooms, and CricHeroes ball-by-ball tournament match scoring.
                </p>
              </div>
            </div>

            {/* 🔥 3D UNIQUE CRICKET HERO SHOWCASE CARD */}
            <div className="relative rounded-3xl overflow-hidden border border-amber-500/40 shadow-[0_15px_50px_rgba(245,158,11,0.25)] bg-slate-950/80 backdrop-blur-xl group transition-all duration-500 hover:border-amber-400/70 hover:shadow-[0_20px_60px_rgba(245,158,11,0.35)]">
              
              {/* 3D Image Canvas */}
              <div className="relative h-64 sm:h-72 w-full overflow-hidden">
                <img 
                  src="/images/cricket_3d_hero.jpg" 
                  alt="3D Cricket Auction Trophy, Bat, Ball and Gavel" 
                  className="w-full h-full object-cover object-center transform group-hover:scale-105 transition-transform duration-700 ease-out"
                />

                {/* Ambient Glow Gradient Over 3D image */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/40 via-transparent to-slate-950/40" />

                {/* Floating 3D Sports Badges */}
                <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/80 border border-amber-500/50 backdrop-blur-md text-[10px] font-mono font-bold text-amber-300 shadow-md">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                  <span>PREMIER TROPHY & GAVEL</span>
                </div>

                <div className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-950/80 border border-red-500/50 backdrop-blur-md text-[10px] font-mono font-bold text-red-300 shadow-md">
                  <Flame className="w-3 h-3 text-red-400" />
                  <span>3D ARENA LIVE</span>
                </div>

                {/* Bottom Overlay Label */}
                <div className="absolute bottom-3 left-3 right-3 p-3 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-white/10 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Championship Trophy & Auction Gavel</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Real-Time Purce Engine • SignalR Live Floor
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-[10px] font-mono">
                      SEASON VIII
                    </span>
                  </div>
                </div>
              </div>

            </div>

            {/* 4 Feature Mini Cards */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              
              {/* Feature 1 */}
              <div className="p-3 rounded-2xl bg-slate-900/70 border border-slate-800/80 backdrop-blur-md hover:border-amber-500/40 hover:bg-slate-900/90 transition-all duration-300 group">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 group-hover:scale-105 group-hover:bg-amber-500 group-hover:text-black transition shrink-0">
                    <Gavel className="w-4 h-4" />
                  </div>
                  <div className="overflow-hidden">
                    <h3 className="font-bold text-xs text-white group-hover:text-amber-300 transition truncate">
                      Live Auction Floor
                    </h3>
                    <p className="text-[10px] text-slate-400 truncate">
                      Hammer bids & alerts
                    </p>
                  </div>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="p-3 rounded-2xl bg-slate-900/70 border border-slate-800/80 backdrop-blur-md hover:border-emerald-500/40 hover:bg-slate-900/90 transition-all duration-300 group">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 group-hover:scale-105 group-hover:bg-emerald-500 group-hover:text-black transition shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="overflow-hidden">
                    <h3 className="font-bold text-xs text-white group-hover:text-emerald-300 transition truncate">
                      CricHeroes Scoring
                    </h3>
                    <p className="text-[10px] text-slate-400 truncate">
                      Ball-by-ball updates
                    </p>
                  </div>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="p-3 rounded-2xl bg-slate-900/70 border border-slate-800/80 backdrop-blur-md hover:border-blue-500/40 hover:bg-slate-900/90 transition-all duration-300 group">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 group-hover:scale-105 group-hover:bg-blue-500 group-hover:text-white transition shrink-0">
                    <Building className="w-4 h-4" />
                  </div>
                  <div className="overflow-hidden">
                    <h3 className="font-bold text-xs text-white group-hover:text-blue-300 transition truncate">
                      Franchise War-Room
                    </h3>
                    <p className="text-[10px] text-slate-400 truncate">
                      Budget & RTM controls
                    </p>
                  </div>
                </div>
              </div>

              {/* Feature 4 */}
              <div className="p-3 rounded-2xl bg-slate-900/70 border border-slate-800/80 backdrop-blur-md hover:border-purple-500/40 hover:bg-slate-900/90 transition-all duration-300 group">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 group-hover:scale-105 group-hover:bg-purple-500 group-hover:text-white transition shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="overflow-hidden">
                    <h3 className="font-bold text-xs text-white group-hover:text-purple-300 transition truncate">
                      Player Draft Hub
                    </h3>
                    <p className="text-[10px] text-slate-400 truncate">
                      Catalogs & stats
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {/* Stadium Quick Stats Ribbon */}
            <div className="pt-1 flex flex-wrap items-center gap-5 text-[11px] text-slate-400 font-mono">
              <div className="flex items-center gap-1.5">
                <span className="text-amber-400 font-bold text-sm font-sans">₹100 Cr+</span>
                <span>Purse Cap</span>
              </div>
              <div className="h-3 w-px bg-slate-700 hidden sm:block" />
              <div className="flex items-center gap-1.5">
                <span className="text-emerald-400 font-bold text-sm font-sans">100%</span>
                <span>Real-Time Sync</span>
              </div>
              <div className="h-3 w-px bg-slate-700 hidden sm:block" />
              <div className="flex items-center gap-1.5">
                <span className="text-blue-400 font-bold text-sm font-sans">10+</span>
                <span>Franchises</span>
              </div>
            </div>

          </div>

          {/* ========================================================================= */}
          {/* RIGHT COLUMN: GLASSMORPHIC AUTHENTICATION CONSOLE */}
          {/* ========================================================================= */}
          <div className="lg:col-span-6 xl:col-span-6 w-full">
            <div className="relative rounded-3xl p-6 sm:p-7 bg-slate-900/85 backdrop-blur-2xl border border-white/10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.9)] overflow-hidden">
              
              {/* Subtle top card neon highlight */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-blue-500" />
              
              {/* Main Navigation Tabs */}
              <div className="flex rounded-2xl bg-slate-950/80 p-1.5 border border-slate-800/90 mb-5 shadow-inner">
                <button
                  type="button"
                  onClick={() => { setActiveTab('login'); setError(null); }}
                  className={`flex-1 py-2.5 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer ${
                    activeTab === 'login'
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-lg shadow-amber-500/25 scale-[1.02]'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Sign In</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setActiveTab('franchise'); setError(null); }}
                  className={`flex-1 py-2.5 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer ${
                    activeTab === 'franchise'
                      ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25 scale-[1.02]'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                  }`}
                >
                  <Building className="w-3.5 h-3.5 shrink-0" />
                  <span>Franchise Sign Up</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setActiveTab('player'); setError(null); }}
                  className={`flex-1 py-2.5 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer ${
                    activeTab === 'player'
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/25 scale-[1.02]'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>Player / Account</span>
                </button>
              </div>

              {/* Success Message Banner */}
              {success && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center space-x-2.5 animate-in fade-in shadow-md">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>{success}</span>
                </div>
              )}

              {/* Error Message Banner */}
              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs flex items-center space-x-2.5 animate-in fade-in shadow-md">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{error}</span>
                </div>
              )}

              {/* ========================================================================= */}
              {/* TAB 1: SIGN IN (LOGIN) */}
              {/* ========================================================================= */}
              {activeTab === 'login' && (
                <div className="space-y-5 animate-in fade-in">
                  <form onSubmit={handleLoginSubmit} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1 flex items-center justify-between">
                        <span>Username or Registered Email</span>
                        <span className="text-[10px] text-slate-500 font-mono">e.g. superadmin / owner</span>
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-amber-500/70 absolute left-3.5 top-3" />
                        <input
                          type="text"
                          required
                          value={loginIdentifier}
                          onChange={(e) => setLoginIdentifier(e.target.value)}
                          placeholder="superadmin / organizer / yatin"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700/80 text-white placeholder:text-slate-600 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 focus:outline-none transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-300 mb-1 flex items-center justify-between">
                        <span>Password</span>
                        <span className="text-[10px] text-slate-500 font-mono">Demo: Admin@123</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-amber-500/70 absolute left-3.5 top-3" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Enter your account password"
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700/80 text-white placeholder:text-slate-600 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 focus:outline-none transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-3 text-slate-500 hover:text-slate-300 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-xs uppercase tracking-wider transition shadow-lg shadow-amber-500/30 disabled:opacity-50 flex items-center justify-center space-x-2 cursor-pointer transform hover:-translate-y-0.5"
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <span className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                          Authenticating Credentials...
                        </span>
                      ) : (
                        <>
                          <LogIn className="w-4 h-4" />
                          <span>Enter Arena Console</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>

                  {/* One-Click Demo Personas */}
                  <div className="pt-4 border-t border-slate-800">
                    <div className="flex items-center justify-between mb-2.5 text-[10px] font-mono uppercase tracking-wider">
                      <span className="text-slate-400 font-bold flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        One-Click Demo Personas
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold">
                        PASS: Admin@123
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                      {personas.map((p) => {
                        const IconComponent = p.icon;
                        return (
                          <button
                            key={p.username}
                            type="button"
                            disabled={loading}
                            onClick={() => handleQuickDemoLogin(p.username, p.password)}
                            className={`p-2 rounded-xl bg-slate-950/70 border border-slate-800 text-left transition-all duration-200 cursor-pointer disabled:opacity-40 group ${p.glow} hover:bg-slate-900/90 shadow-sm`}
                          >
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className={`p-1 rounded-md border ${p.badgeBg}`}>
                                <IconComponent className="w-3 h-3" />
                              </span>
                              <span className="font-bold text-slate-200 group-hover:text-white truncate">
                                {p.label}
                              </span>
                            </div>
                            <div className="text-[9px] text-slate-500 font-mono truncate pl-1">
                              {p.role}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* TAB 2: FRANCHISE SIGN UP */}
              {/* ========================================================================= */}
              {activeTab === 'franchise' && (
                <div className="space-y-4 animate-in fade-in text-xs max-h-[540px] overflow-y-auto pr-1">
                  <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-200 text-xs flex items-start gap-2.5">
                    <Building className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <span>Register your new cricket franchise for upcoming tournaments. Set your team logo, colors, purse budget, and owner login.</span>
                  </div>

                  <form onSubmit={handleFranchiseSubmit} className="space-y-3">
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
                    <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4 text-blue-400" />
                          <span>Franchise Team Logo (Upload Image)</span>
                        </label>
                        {franchiseForm.logo && (
                          <button
                            type="button"
                            onClick={() => setFranchiseForm((prev) => ({ ...prev, logo: '' }))}
                            className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-3.5">
                        {/* Live Logo Preview Box */}
                        <div
                          className="w-13 h-13 rounded-2xl border-2 border-slate-700 overflow-hidden flex items-center justify-center shrink-0 shadow-inner"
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
                            <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition">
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
                        <label className="block font-semibold text-slate-300 mb-1">Short Code (2-4) *</label>
                        <input
                          type="text"
                          required
                          maxLength={4}
                          placeholder="RCG"
                          value={franchiseForm.shortCode}
                          onChange={(e) => setFranchiseForm({ ...franchiseForm, shortCode: e.target.value.toUpperCase() })}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono placeholder:text-slate-600 focus:border-blue-400 focus:outline-none uppercase"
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
                        <label className="block font-semibold text-slate-300 mb-1">Owner Email (Username) *</label>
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
                          placeholder="Set login password"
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
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white font-black text-xs uppercase tracking-wider transition shadow-lg shadow-blue-500/25 disabled:opacity-50 cursor-pointer"
                    >
                      {loading ? 'Submitting Registration...' : 'Complete Franchise Sign Up'}
                    </button>
                  </form>
                </div>
              )}

              {/* ========================================================================= */}
              {/* TAB 3: PLAYER / CREATE USER ACCOUNT */}
              {/* ========================================================================= */}
              {activeTab === 'player' && (
                <div className="space-y-4 animate-in fade-in text-xs max-h-[540px] overflow-y-auto pr-1">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-2.5">
                    <UserPlus className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Create your player or viewer account. Once signed up, apply for tournaments, view live player catalogs, and submit draft profiles with 1 click.</span>
                  </div>

                  <form onSubmit={handlePlayerSubmit} className="space-y-3">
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
                        <label className="block font-semibold text-slate-300 mb-1">Email Address (Login ID) *</label>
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
                          placeholder="Set account password"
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
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-black text-xs uppercase tracking-wider transition shadow-lg shadow-emerald-500/25 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{loading ? 'Creating Account...' : 'Create Account & Sign In'}</span>
                    </button>
                  </form>
                </div>
              )}

              {/* Guest Floor Entrance Link */}
              <div className="text-center pt-4 mt-4 border-t border-slate-800">
                <Link 
                  to="/" 
                  onClick={() => localStorage.setItem('guest_mode', 'true')}
                  className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-amber-400 font-mono transition group"
                >
                  <span>Enter Live Auction Floor as Guest Viewer</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>

            </div>
          </div>

        </div>
      </main>

      {/* 5. Minimalistic Sports Broadcast Footer */}
      <footer className="relative z-10 w-full border-t border-white/5 bg-slate-950/80 backdrop-blur-md px-4 py-2.5 text-center">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 font-mono">
          <div className="flex items-center gap-2">
            <CricketAuctionLogo size="sm" />
            <span>CricHeroes Arena Portal &copy; {new Date().getFullYear()} • Powered by SignalR Live Hub</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Low-Latency Auction Floor
            </span>
            <span>•</span>
            <span>CricHeroes Scoring Engine</span>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default Login;
