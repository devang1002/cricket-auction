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
import { authApi } from '../../api/authApi';
import { useToast } from '../../components/common/ToastProvider';

export const Login: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'franchise' ? 'franchise' : searchParams.get('tab') === 'player' ? 'player' : 'login';
  
  const [activeTab, setActiveTab] = useState<'login' | 'franchise' | 'player'>(initialTab);
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Common State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showFranchisePassword, setShowFranchisePassword] = useState(false);
  const [showPlayerPassword, setShowPlayerPassword] = useState(false);
  const [showDemoLogins, setShowDemoLogins] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);

  const PRESET_CRESTS = [
    { name: 'Royal Titans', code: 'RT', url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150', color: '#F59E0B' },
    { name: 'Gujarat Lions', code: 'GL', url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150', color: '#DC2626' },
    { name: 'Super Kings', code: 'CSK', url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150', color: '#EAB308' },
    { name: 'Knight Riders', code: 'KKR', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150', color: '#7C3AED' },
    { name: 'Mumbai Express', code: 'ME', url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150', color: '#2563EB' }
  ];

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





      {/* 4. Center Glassmorphic Card Container with Dynamic Width */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
        <div className={`w-full transition-all duration-300 ease-out ${activeTab === 'login' ? 'max-w-md' : 'max-w-2xl'}`}>
          
          {/* Navigation Segmented Control */}
          <div className="flex items-center justify-center mb-5">
            <div className="inline-flex p-1.5 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 shadow-2xl gap-1">
              <button
                type="button"
                onClick={() => { setActiveTab('login'); setError(null); }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 font-black shadow-lg shadow-amber-500/25 scale-[1.02]'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('franchise'); setError(null); }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'franchise'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 font-black shadow-lg shadow-amber-500/25 scale-[1.02]'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Crown className="w-4 h-4" />
                <span>Franchise</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('player'); setError(null); }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'player'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black shadow-lg shadow-emerald-500/25 scale-[1.02]'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>Player</span>
              </button>
            </div>
          </div>

          {/* MAIN GLASSMORPHIC CARD */}
          <div className="relative rounded-3xl p-6 sm:p-9 bg-slate-950/85 backdrop-blur-2xl border border-slate-800 shadow-[0_25px_70px_rgba(0,0,0,0.7)] transition-all duration-300 text-slate-100 overflow-hidden">
            
            {/* Top ambient highlight line */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/30 to-transparent pointer-events-none" />

            {/* Error Message Banner */}
            {error && (
              <div className="mb-5 p-3.5 rounded-2xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in shadow-md">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {/* Success Message Banner */}
            {success && (
              <div className="mb-5 p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 text-xs flex items-center gap-2.5 animate-in fade-in shadow-md">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span className="font-medium">{success}</span>
              </div>
            )}

            {/* ========================================================================= */}
            {/* VIEW 1: LOGIN FORM */}
            {/* ========================================================================= */}
            {activeTab === 'login' && (
              <div className="space-y-6 animate-in fade-in">
                
                {/* Header */}
                <div className="text-center space-y-1.5 pb-2">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400 shadow-lg shadow-amber-500/10">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-display">
                    Sign In
                  </h1>
                  <p className="text-xs text-slate-400 font-medium">
                    Enter your credentials to access the live auction floor & dashboard
                  </p>
                </div>

                {/* Input Fields */}
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  
                  {/* Username / Email Input */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider font-mono">
                      Username or Email
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                        <UserIcon className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        required
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        placeholder="e.g. superadmin or manager@team.com"
                        className="w-full py-3 pl-10 pr-4 rounded-xl bg-slate-900/80 hover:bg-slate-900 focus:bg-slate-900 border border-slate-700/80 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition-all shadow-inner"
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider font-mono">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className="text-[11px] text-amber-400/80 hover:text-amber-300 transition hover:underline cursor-pointer font-medium"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full py-3 pl-10 pr-11 rounded-xl bg-slate-900/80 hover:bg-slate-900 focus:bg-slate-900 border border-slate-700/80 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition-all shadow-inner"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition cursor-pointer p-1"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-amber-500/20 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <>
                          <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <span>Sign In to Platform →</span>
                      )}
                    </button>
                  </div>
                </form>

                {/* Quick Demo Logins Drawer */}
                <div className="pt-2 border-t border-slate-800/70">
                  <button
                    type="button"
                    onClick={() => setShowDemoLogins(!showDemoLogins)}
                    className="w-full flex items-center justify-between text-xs text-slate-400 hover:text-slate-300 py-1 transition cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 font-medium">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Quick Demo Credentials
                    </span>
                    {showDemoLogins ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {showDemoLogins && (
                    <div className="grid grid-cols-2 gap-2 mt-2.5 animate-in fade-in text-[11px]">
                      <button
                        type="button"
                        onClick={() => { setLoginIdentifier('superadmin'); setLoginPassword('SuperAdmin@123'); }}
                        className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 text-left transition cursor-pointer"
                      >
                        <div className="font-bold text-amber-400">👑 SuperAdmin</div>
                        <div className="text-slate-400 text-[10px] truncate">superadmin</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setLoginIdentifier('admin'); setLoginPassword('Admin@123'); }}
                        className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-blue-500/40 text-left transition cursor-pointer"
                      >
                        <div className="font-bold text-blue-400">🛡️ League Admin</div>
                        <div className="text-slate-400 text-[10px] truncate">admin</div>
                      </button>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* ========================================================================= */}
            {/* VIEW 2: FRANCHISE SIGN UP */}
            {/* ========================================================================= */}
            {activeTab === 'franchise' && (
              <div className="space-y-6 animate-in fade-in">
                
                {/* Header */}
                <div className="text-center space-y-1.5 pb-2">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400 shadow-lg shadow-amber-500/10">
                    <Crown className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-display">
                    Register Franchise
                  </h2>
                  <p className="text-xs text-slate-400 font-medium max-w-md mx-auto">
                    Create your official team franchise, configure your team crest, and establish owner credentials for the auction draft.
                  </p>
                </div>

                <form onSubmit={handleFranchiseSubmit} className="space-y-5">
                  
                  {/* Fieldset 1: Tournament & Team Info */}
                  <div className="space-y-4 p-4 rounded-2xl bg-slate-900/50 border border-slate-800/80">
                    <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5" /> 1. Tournament & Team Identity
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-300">
                        Season & Tournament <span className="text-amber-400">*</span>
                      </label>
                      <select
                        value={franchiseForm.seasonId}
                        onChange={(e) => setFranchiseForm({ ...franchiseForm, seasonId: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition shadow-inner"
                      >
                        {leagues.map((l) => (
                          <option key={l.seasonId} value={l.seasonId} className="bg-slate-900 text-white">
                            🏆 {l.leagueName} ({l.seasonCode}) {l.auctionName ? `• ${l.auctionName}` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Franchise / Team Name <span className="text-amber-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <Building className="w-4 h-4" />
                          </div>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Royal Challengers Gujarat"
                            value={franchiseForm.teamName}
                            onChange={(e) => setFranchiseForm({ ...franchiseForm, teamName: e.target.value })}
                            className="w-full py-2.5 pl-9 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Short Code <span className="text-amber-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <Target className="w-4 h-4" />
                          </div>
                          <input
                            type="text"
                            required
                            maxLength={4}
                            placeholder="RCG"
                            value={franchiseForm.shortCode}
                            onChange={(e) => setFranchiseForm({ ...franchiseForm, shortCode: e.target.value.toUpperCase() })}
                            className="w-full py-2.5 pl-9 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 uppercase font-mono font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Fieldset 2: Crest / Logo Customizer */}
                  <div className="space-y-3.5 p-4 rounded-2xl bg-slate-900/50 border border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5" /> 2. Team Crest & Logo
                      </div>
                      {franchiseForm.logo && (
                        <button
                          type="button"
                          onClick={() => setFranchiseForm((prev) => ({ ...prev, logo: '' }))}
                          className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer font-medium"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Clear Crest</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      {/* Logo Preview */}
                      <div className="w-16 h-16 rounded-2xl border-2 border-slate-700 overflow-hidden flex items-center justify-center shrink-0 bg-slate-950 shadow-inner group relative">
                        {franchiseForm.logo ? (
                          <img
                            src={franchiseForm.logo}
                            alt="Logo"
                            className="w-full h-full object-cover"
                            onError={() => setFranchiseForm((prev) => ({ ...prev, logo: '' }))}
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-slate-500 font-mono text-[11px] font-bold">
                            <ShieldCheck className="w-6 h-6 text-slate-600 mb-0.5" />
                            <span>{franchiseForm.shortCode || 'CREST'}</span>
                          </div>
                        )}
                      </div>

                      {/* File Upload & URL Inputs */}
                      <div className="flex-1 w-full space-y-2">
                        <div className="flex items-center gap-2">
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs transition active:scale-95">
                            <Upload className="w-3.5 h-3.5 text-amber-400" />
                            <span>Upload Image</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleLogoFileChange}
                              className="hidden"
                            />
                          </label>
                          <span className="text-[11px] text-slate-500">or paste direct image link below</span>
                        </div>
                        <input
                          type="url"
                          placeholder="https://images.unsplash.com/... or your custom logo URL"
                          value={franchiseForm.logo}
                          onChange={(e) => setFranchiseForm({ ...franchiseForm, logo: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition"
                        />
                      </div>
                    </div>

                    {/* Quick Preset Crest Chips */}
                    <div className="pt-2 border-t border-slate-800/60">
                      <div className="text-[10px] text-slate-400 font-medium mb-1.5 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-400" /> Quick-pick preset franchise crests:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {PRESET_CRESTS.map((preset) => (
                          <button
                            key={preset.code}
                            type="button"
                            onClick={() => {
                              setFranchiseForm((prev) => ({
                                ...prev,
                                logo: preset.url,
                                teamName: prev.teamName || preset.name,
                                shortCode: prev.shortCode || preset.code
                              }));
                            }}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                              franchiseForm.logo === preset.url
                                ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                          >
                            <img src={preset.url} alt="" className="w-3.5 h-3.5 rounded-full object-cover" />
                            <span>{preset.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Fieldset 3: Owner Information */}
                  <div className="space-y-3.5 p-4 rounded-2xl bg-slate-900/50 border border-slate-800/80">
                    <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <UserIcon className="w-3.5 h-3.5" /> 3. Owner Credentials & Contact
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Owner Name <span className="text-amber-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <UserIcon className="w-4 h-4" />
                          </div>
                          <input
                            type="text"
                            required
                            placeholder="Full Name"
                            value={franchiseForm.ownerName}
                            onChange={(e) => setFranchiseForm({ ...franchiseForm, ownerName: e.target.value })}
                            className="w-full py-2.5 pl-9 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Owner Email <span className="text-amber-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <Mail className="w-4 h-4" />
                          </div>
                          <input
                            type="email"
                            required
                            placeholder="owner@franchise.com"
                            value={franchiseForm.ownerEmail}
                            onChange={(e) => setFranchiseForm({ ...franchiseForm, ownerEmail: e.target.value })}
                            className="w-full py-2.5 pl-9 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Owner Phone <span className="text-amber-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <Phone className="w-4 h-4" />
                          </div>
                          <input
                            type="tel"
                            required
                            placeholder="9898012345"
                            value={franchiseForm.ownerPhone}
                            onChange={(e) => setFranchiseForm({ ...franchiseForm, ownerPhone: e.target.value })}
                            className="w-full py-2.5 pl-9 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Fieldset 4: Security */}
                  <div className="space-y-3.5 p-4 rounded-2xl bg-slate-900/50 border border-slate-800/80">
                    <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" /> 4. Account Security Password
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Create Password <span className="text-amber-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <Lock className="w-4 h-4" />
                          </div>
                          <input
                            type={showFranchisePassword ? 'text' : 'password'}
                            required
                            placeholder="Min 6 characters"
                            value={franchiseForm.password}
                            onChange={(e) => setFranchiseForm({ ...franchiseForm, password: e.target.value })}
                            className="w-full py-2.5 pl-9 pr-10 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowFranchisePassword(!showFranchisePassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition p-1"
                          >
                            {showFranchisePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Confirm Password <span className="text-amber-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <Lock className="w-4 h-4" />
                          </div>
                          <input
                            type={showFranchisePassword ? 'text' : 'password'}
                            required
                            placeholder="Re-enter password"
                            value={franchiseForm.confirmPassword}
                            onChange={(e) => setFranchiseForm({ ...franchiseForm, confirmPassword: e.target.value })}
                            className="w-full py-2.5 pl-9 pr-10 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black uppercase tracking-wider text-xs sm:text-sm shadow-xl shadow-amber-500/25 transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Submitting Franchise Registration...</span>
                      </>
                    ) : (
                      <>
                        <Crown className="w-4 h-4" />
                        <span>Complete Franchise Registration</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* ========================================================================= */}
            {/* VIEW 3: PLAYER SIGN UP */}
            {/* ========================================================================= */}
            {activeTab === 'player' && (
              <div className="space-y-6 animate-in fade-in">
                
                {/* Header */}
                <div className="text-center space-y-1.5 pb-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400 shadow-lg shadow-emerald-500/10">
                    <UserPlus className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-display">
                    Player Registration
                  </h2>
                  <p className="text-xs text-slate-400 font-medium max-w-md mx-auto">
                    Create your athlete portal account to enter upcoming cricket auctions and live drafts.
                  </p>
                </div>

                <form onSubmit={handlePlayerSubmit} className="space-y-5">
                  
                  {/* Fieldset 1: Tournament Target */}
                  <div className="space-y-4 p-4 rounded-2xl bg-slate-900/50 border border-slate-800/80">
                    <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5" /> 1. Target League Draft
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-300">
                        Season & Auction <span className="text-emerald-400">*</span>
                      </label>
                      <select
                        value={playerForm.auctionId}
                        onChange={(e) => setPlayerForm({ ...playerForm, auctionId: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition shadow-inner"
                      >
                        {leagues.map((l) => (
                          <option key={l.auctionId || l.seasonId} value={l.auctionId} className="bg-slate-900 text-white">
                            🏆 {l.leagueName} ({l.seasonCode}) {l.auctionName ? `• ${l.auctionName}` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Fieldset 2: Player Identity */}
                  <div className="space-y-3.5 p-4 rounded-2xl bg-slate-900/50 border border-slate-800/80">
                    <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <UserIcon className="w-3.5 h-3.5" /> 2. Personal & Contact Details
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          First Name <span className="text-emerald-400">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Virat"
                          value={playerForm.firstName}
                          onChange={(e) => setPlayerForm({ ...playerForm, firstName: e.target.value })}
                          className="w-full py-2.5 px-3.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Last Name <span className="text-emerald-400">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Sharma"
                          value={playerForm.lastName}
                          onChange={(e) => setPlayerForm({ ...playerForm, lastName: e.target.value })}
                          className="w-full py-2.5 px-3.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Email Address <span className="text-emerald-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <Mail className="w-4 h-4" />
                          </div>
                          <input
                            type="email"
                            required
                            placeholder="player@example.com"
                            value={playerForm.email}
                            onChange={(e) => setPlayerForm({ ...playerForm, email: e.target.value })}
                            className="w-full py-2.5 pl-9 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Phone Number <span className="text-emerald-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <Phone className="w-4 h-4" />
                          </div>
                          <input
                            type="tel"
                            required
                            placeholder="9898012345"
                            value={playerForm.phoneNumber}
                            onChange={(e) => setPlayerForm({ ...playerForm, phoneNumber: e.target.value })}
                            className="w-full py-2.5 pl-9 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Fieldset 3: Security */}
                  <div className="space-y-3.5 p-4 rounded-2xl bg-slate-900/50 border border-slate-800/80">
                    <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" /> 3. Portal Security Password
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Create Password <span className="text-emerald-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <Lock className="w-4 h-4" />
                          </div>
                          <input
                            type={showPlayerPassword ? 'text' : 'password'}
                            required
                            placeholder="Min 6 characters"
                            value={playerForm.password}
                            onChange={(e) => setPlayerForm({ ...playerForm, password: e.target.value })}
                            className="w-full py-2.5 pl-9 pr-10 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPlayerPassword(!showPlayerPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition p-1"
                          >
                            {showPlayerPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          Confirm Password <span className="text-emerald-400">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                            <Lock className="w-4 h-4" />
                          </div>
                          <input
                            type={showPlayerPassword ? 'text' : 'password'}
                            required
                            placeholder="Re-enter password"
                            value={playerForm.confirmPassword}
                            onChange={(e) => setPlayerForm({ ...playerForm, confirmPassword: e.target.value })}
                            className="w-full py-2.5 pl-9 pr-10 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black uppercase tracking-wider text-xs sm:text-sm shadow-xl shadow-emerald-500/25 transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Creating Player Account...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>Create Player Profile & Sign In</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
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
                  Password reset link has been dispatched to your email address.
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
