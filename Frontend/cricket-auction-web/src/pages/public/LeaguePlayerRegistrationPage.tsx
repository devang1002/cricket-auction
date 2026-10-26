import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  User, 
  Trophy, 
  Mail, 
  Phone, 
  MapPin, 
  DollarSign, 
  CheckCircle, 
  ArrowLeft, 
  AlertCircle, 
  Activity, 
  Sparkles, 
  Shield, 
  Lock, 
  Eye, 
  EyeOff, 
  Key,
  Calendar,
  Users,
  Coins,
  ArrowRight,
  Filter,
  Search,
  CheckCircle2,
  Clock,
  Layers,
  Zap,
  Check,
  X,
  FileCheck,
  RefreshCw
} from 'lucide-react';
import { playerApi } from '../../api/playerApi';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { Modal } from '../../components/common/Modal';

export const LeaguePlayerRegistrationPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const isUserLoggedIn = Boolean(user || isAuthenticated || localStorage.getItem('token'));

  const [activeTab, setActiveTab] = useState<'events' | 'form'>('events');
  const [leagues, setLeagues] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [myRegistrations, setMyRegistrations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [eventFilter, setEventFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Already Registered Pop-Up Modal State
  const [isAlreadyAppliedModalOpen, setIsAlreadyAppliedModalOpen] = useState(false);
  const [alreadyAppliedLeague, setAlreadyAppliedLeague] = useState<any | null>(null);
  const [alreadyAppliedRegistration, setAlreadyAppliedRegistration] = useState<any | null>(null);

  // 1-Click Direct Application Modal State
  const [isQuickNominateModalOpen, setIsQuickNominateModalOpen] = useState(false);
  const [selectedLeagueForModal, setSelectedLeagueForModal] = useState<any | null>(null);
  const [quickNominateData, setQuickNominateData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    playerType: 3,
    battingStyle: 1,
    bowlingStyle: 1,
    bowlingType: 'Right-arm Fast Medium',
    wicketKeeper: false,
    jerseyNumber: '',
    requestedBasePrice: 20000000,
    country: 'India',
    profileImage: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150'
  });

  const [formData, setFormData] = useState({
    auctionId: '',
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    country: 'India',
    city: '',
    dateOfBirth: '',
    playerType: 3, // AllRounder
    battingStyle: 1, // RightHand
    bowlingStyle: 1, // RightArmMedium
    bowlingType: 'Right-arm Fast Medium',
    wicketKeeper: false,
    jerseyNumber: '',
    requestedBasePrice: 20000000,
    profileImage: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150',
    biography: '',
    paymentTransactionId: '',
    registrationFeePaid: 0,
    notes: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  // Autofill details from logged-in user session
  useEffect(() => {
    if (user) {
      const parts = (user.fullName || user.username || '').trim().split(' ');
      const fName = parts[0] || '';
      const lName = parts.slice(1).join(' ') || '';
      setFormData(prev => ({
        ...prev,
        firstName: prev.firstName || fName,
        lastName: prev.lastName || lName,
        email: prev.email || user.email || '',
        phoneNumber: prev.phoneNumber || user.phoneNumber || '',
        profileImage: user.avatarUrl || prev.profileImage
      }));
    }
  }, [user]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [leaguesData, catData, regsData] = await Promise.all([
        playerApi.getActiveLeagues(),
        playerApi.getCategories(),
        playerApi.getRegistrations().catch(() => [])
      ]);
      const activeList = leaguesData || [];
      setLeagues(activeList);
      setCategories(catData || []);
      setMyRegistrations(Array.isArray(regsData) ? regsData : []);

      const qAuctionId = searchParams.get('auctionId');
      const openLeagues = activeList.filter((l: any) => l.status === 'RegistrationOpen');
      
      if (qAuctionId) {
        setFormData(prev => ({ ...prev, auctionId: qAuctionId }));
        setActiveTab('form');
      } else if (openLeagues.length > 0) {
        setFormData(prev => ({
          ...prev,
          auctionId: openLeagues[0].auctionId.toString()
        }));
      } else if (activeList.length > 0) {
        setFormData(prev => ({
          ...prev,
          auctionId: activeList[0].auctionId.toString()
        }));
      }
    } catch (err) {
      console.error('Failed to load active leagues/categories', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Clean up any stale legacy nomination caches
  useEffect(() => {
    try {
      localStorage.removeItem('nominated_auction_ids');
      localStorage.removeItem('applied_auction_ids');
      localStorage.removeItem('nominated_auction_ids_guest');
      // Clean up any legacy wildcards
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('nominated_auction_ids_') || key.startsWith('applied_auction_ids_'))) {
          localStorage.removeItem(key);
        }
      }
    } catch {}
  }, [user]);

  // Helper to check if the current user already applied for this league from REAL backend registrations
  const getExistingRegistration = (league: any) => {
    const auctionId = Number(league.auctionId || league.seasonId);
    if (!auctionId) return null;

    const userAny = user as any;
    const userFullName = (user?.fullName || userAny?.name || '').trim().toLowerCase();
    const userEmail = (user?.email || '').trim().toLowerCase();

    // If user is not logged in or has no identity info, they have not applied
    if (!userFullName && !userEmail && !userAny?.playerId) {
      return null;
    }

    const matched = myRegistrations.find((r: any) => {
      const matchAuction = r.auctionId === auctionId || r.seasonId === auctionId;
      if (!matchAuction) return false;

      const regName = (r.playerName || '').trim().toLowerCase();
      const regEmail = (r.playerEmail || '').trim().toLowerCase();

      // 1. Direct PlayerId link
      if (userAny?.playerId && r.playerId && userAny.playerId === r.playerId) {
        return true;
      }

      // 2. Exact match by player email if available
      if (userEmail && regEmail && userEmail === regEmail) {
        return true;
      }

      // 3. Exact match by full name only if user is logged in with that exact name
      if (userFullName && regName && userFullName === regName) {
        if (userEmail && regEmail) {
          return userEmail === regEmail;
        }
        return Boolean(user?.id);
      }

      return false;
    });

    return matched || null;
  };

  // Open 1-Click Application Modal or navigate to form
  const handleOpenApplyModal = (league: any, isReapply: boolean = false) => {
    if (league.status !== 'RegistrationOpen') {
      return;
    }

    const existing = getExistingRegistration(league);
    const isRejected = existing && (
      existing.registrationStatus === 3 || 
      existing.registrationStatus === 'Rejected' || 
      existing.registrationStatus === 4 || 
      existing.registrationStatus === 'Withdrawn'
    );

    if (existing && !isRejected && !isReapply) {
      setAlreadyAppliedLeague(league);
      setAlreadyAppliedRegistration(existing);
      setIsAlreadyAppliedModalOpen(true);
      return;
    }

    const targetAuctionId = (league.auctionId || league.seasonId).toString();
    setSelectedLeagueForModal(league);

    const parts = (user?.fullName || user?.username || `${formData.firstName} ${formData.lastName}`).trim().split(' ');
    const fName = parts[0] || formData.firstName || 'Player';
    const lName = parts.slice(1).join(' ') || formData.lastName || '';

    setQuickNominateData({
      firstName: fName,
      lastName: lName,
      email: user?.email || formData.email || '',
      phoneNumber: user?.phoneNumber || formData.phoneNumber || '+91 9876543210',
      playerType: formData.playerType || 3,
      battingStyle: formData.battingStyle || 1,
      bowlingStyle: formData.bowlingStyle || 1,
      bowlingType: formData.bowlingType || 'Right-arm Fast Medium',
      wicketKeeper: formData.wicketKeeper || false,
      jerseyNumber: formData.jerseyNumber || '',
      requestedBasePrice: league.registrationFee || formData.requestedBasePrice || 20000000,
      country: formData.country || 'India',
      profileImage: user?.avatarUrl || formData.profileImage || 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150'
    });

    if (isUserLoggedIn) {
      setIsQuickNominateModalOpen(true);
    } else {
      setFormData(prev => ({ ...prev, auctionId: targetAuctionId }));
      setActiveTab('form');
      setSuccessMessage(null);
      setErrorMessage(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Submit 1-Click Quick Nomination
  const handleConfirmQuickNomination = async () => {
    if (!selectedLeagueForModal) return;
    try {
      setIsSubmitting(true);
      const targetAuctionId = Number(selectedLeagueForModal.auctionId || selectedLeagueForModal.seasonId);
      
      const res = await playerApi.selfNominatePlayer({
        ...quickNominateData,
        auctionId: targetAuctionId,
        jerseyNumber: quickNominateData.jerseyNumber ? Number(quickNominateData.jerseyNumber) : null,
        requestedBasePrice: quickNominateData.requestedBasePrice
      });

      if (res) {
        setMyRegistrations(prev => [
          ...prev.filter((r: any) => (r.auctionId || r.seasonId) !== targetAuctionId),
          res
        ]);
      }

      setIsQuickNominateModalOpen(false);
      setSuccessMessage('Application Submitted Successfully! Your profile is nominated for the league and is waiting for administrator approval.');

      // Refresh data from server
      await loadData();
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = (typeof errData === 'string' ? errData : errData?.message || errData?.title || err.message || '').toString();
      setErrorMessage(msg || 'Failed to submit player nomination request.');
      setIsQuickNominateModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectTournamentToRegister = (league: any) => {
    handleOpenApplyModal(league);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const { checked } = e.target as HTMLInputElement;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: (name === 'playerType' || name === 'battingStyle' || name === 'bowlingStyle' || name === 'requestedBasePrice')
          ? Number(value)
          : value
      }));
    }
  };

  const selectedLeagueObj = leagues.find(l => (l.auctionId?.toString() === formData.auctionId || l.seasonId?.toString() === formData.auctionId));
  const isSelectedLeagueOpen = selectedLeagueObj?.status === 'RegistrationOpen';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!selectedLeagueObj || selectedLeagueObj.status !== 'RegistrationOpen') {
      if (selectedLeagueObj?.status === 'RegistrationClosed') {
        setErrorMessage('Registration is closed for this tournament. New nominations cannot be submitted.');
      } else if (selectedLeagueObj?.status === 'RegistrationUpcoming') {
        setErrorMessage(`Registration has not opened yet. It starts on ${selectedLeagueObj.registrationStartDate ? new Date(selectedLeagueObj.registrationStartDate).toLocaleDateString() : 'the scheduled date'}.`);
      } else {
        setErrorMessage('This tournament is not currently accepting registrations.');
      }
      return;
    }

    if (!formData.auctionId || !formData.firstName || !formData.lastName || !formData.email || !formData.phoneNumber) {
      setErrorMessage('Please fill in all mandatory fields.');
      return;
    }

    if (!isUserLoggedIn) {
      if (formData.password && formData.password.length < 6) {
        setErrorMessage('Password must be at least 6 characters long.');
        return;
      }

      if (formData.password && formData.password !== formData.confirmPassword) {
        setErrorMessage('Passwords do not match. Please verify your password confirmation.');
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const targetAuctionId = Number(formData.auctionId);
      const res = await playerApi.selfNominatePlayer({
        ...formData,
        auctionId: targetAuctionId,
        jerseyNumber: formData.jerseyNumber ? Number(formData.jerseyNumber) : null,
        dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth).toISOString() : null
      });

      if (res) {
        setMyRegistrations(prev => [
          ...prev.filter((r: any) => (r.auctionId || r.seasonId) !== targetAuctionId),
          res
        ]);
      }

      setSuccessMessage('Application Submitted Successfully! Your profile is now registered for the league and is waiting for organizer review and auction pool assignment.');
      
      // Refresh registrations
      await loadData();
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = (typeof errData === 'string' ? errData : errData?.message || errData?.title || err.message || '').toString();
      
      if (
        msg.toLowerCase().includes('already applied') || 
        msg.toLowerCase().includes('already registered') ||
        msg.toLowerCase().includes('already exists') ||
        msg.toLowerCase().includes('duplicate')
      ) {
        // Show the clean Pop-Up Modal on duplicate registration (NO RAW ALERTS)
        setAlreadyAppliedLeague(selectedLeagueObj);
        setAlreadyAppliedRegistration({
          playerName: `${formData.firstName} ${formData.lastName}`.trim() || user?.fullName || 'Registered Player',
          playerEmail: formData.email || user?.email || '',
          playerType: formData.playerType,
          basePrice: formData.requestedBasePrice,
          registrationStatus: 'Pending'
        });
        setIsAlreadyAppliedModalOpen(true);
      } else {
        setErrorMessage(msg || 'Failed to submit player nomination. Please check details and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredLeagues = leagues.filter(l => {
    const matchesSearch = 
      (l.leagueName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (l.seasonCode || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;
    if (eventFilter === 'all') return true;
    if (eventFilter === 'open') return l.status === 'RegistrationOpen';
    if (eventFilter === 'upcoming') return l.status === 'RegistrationUpcoming';
    if (eventFilter === 'closed') return l.status === 'RegistrationClosed' || l.status === 'Completed' || l.status === 'Finished';
    return true;
  });

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/" className="hover:text-white transition">Dashboard</Link>
            <span>/</span>
            <span className="text-emerald-400 font-semibold">Player Portal</span>
            <span>/</span>
            <span className="text-slate-200">Tournament Registration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-amber-400" />
            <span>Tournaments & Player Registration</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Browse upcoming tournaments, view entry terms, and nominate yourself for live auction bidding.
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center p-1 bg-slate-900 border border-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'events'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Upcoming Tournaments ({leagues.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'form'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Registration Form</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VIEW 1: UPCOMING TOURNAMENTS & EVENTS SHOWCASE */}
      {/* ========================================================================= */}
      {activeTab === 'events' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search tournaments or season..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              {[
                { id: 'all', label: 'All Tournaments' },
                { id: 'open', label: 'Open for Registration' },
                { id: 'upcoming', label: 'Upcoming Window' },
                { id: 'closed', label: 'Closed / Concluded' }
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setEventFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                    eventFilter === f.id
                      ? 'bg-slate-800 text-white border border-slate-700 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tournaments Grid */}
          {isLoading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400">Loading tournaments list...</p>
            </div>
          ) : filteredLeagues.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800 space-y-3">
              <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-white">No Tournaments Found</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No active or upcoming tournaments match your current filter. Check back soon for new league announcements!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLeagues.map((league) => {
                const isCompleted = league.status === 'Completed' || league.status === 'Finished';
                const isClosed = league.status === 'RegistrationClosed';
                const isUpcoming = league.status === 'RegistrationUpcoming';
                const isOpen = league.status === 'RegistrationOpen';
                const existingReg = getExistingRegistration(league);

                const getStatusBadge = () => {
                  if (isCompleted) {
                    return (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1.5 bg-slate-800 text-slate-400 border border-slate-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                        Concluded
                      </span>
                    );
                  }
                  if (isClosed) {
                    return (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1.5 bg-rose-500/20 text-rose-300 border border-rose-500/40">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                        Registration Closed
                      </span>
                    );
                  }
                  if (isUpcoming) {
                    return (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                        Registration Upcoming
                      </span>
                    );
                  }
                  return (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Registration Open
                    </span>
                  );
                };

                const isRejected = existingReg && (
                  existingReg.registrationStatus === 3 || 
                  existingReg.registrationStatus === 'Rejected' || 
                  existingReg.registrationStatus === 4 || 
                  existingReg.registrationStatus === 'Withdrawn'
                );
                const isApproved = existingReg && (
                  existingReg.registrationStatus === 2 || 
                  existingReg.registrationStatus === 'Approved'
                );
                const isPending = existingReg && !isRejected && !isApproved;

                return (
                  <div
                    key={league.auctionId}
                    className={`rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden group ${
                      isApproved
                        ? 'bg-gradient-to-b from-slate-900/90 to-slate-950/90 border-emerald-500/50 shadow-lg shadow-emerald-500/10'
                        : isRejected
                        ? 'bg-gradient-to-b from-slate-900/90 to-slate-950/90 border-rose-500/40 shadow-lg shadow-rose-500/5'
                        : isPending
                        ? 'bg-gradient-to-b from-slate-900/90 to-slate-950/90 border-amber-500/40 shadow-lg shadow-amber-500/5'
                        : isOpen
                        ? 'bg-gradient-to-b from-slate-900/90 to-slate-950/90 border-slate-800 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-500/5'
                        : isUpcoming
                        ? 'bg-slate-900/70 border-slate-800/80 hover:border-amber-500/40'
                        : 'bg-slate-900/40 border-slate-800/60 opacity-85'
                    }`}
                  >
                    {/* Card Top Banner */}
                    <div className="p-5 pb-4 border-b border-slate-800/80">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono text-[10px] font-bold uppercase">
                            {league.seasonCode || 'LEAGUE'}
                          </span>
                          {isApproved && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-[9px] font-mono flex items-center gap-1">
                              <Check className="w-3 h-3 text-emerald-400" />
                              IN AUCTION POOL
                            </span>
                          )}
                          {isPending && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-[9px] font-mono flex items-center gap-1">
                              <Clock className="w-3 h-3 text-amber-400" />
                              UNDER REVIEW
                            </span>
                          )}
                          {isRejected && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold text-[9px] font-mono flex items-center gap-1">
                              <X className="w-3 h-3 text-rose-400" />
                              REJECTED
                            </span>
                          )}
                        </div>
                        {getStatusBadge()}
                      </div>

                      <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition line-clamp-1">
                        {league.leagueName}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        {league.description || 'Official T20 Cricket Franchise Auction & Championship.'}
                      </p>
                    </div>

                    {/* Card Details Body */}
                    <div className="p-5 space-y-4 flex-1">
                      {/* Stats Pills */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-left">
                          <span className="text-[10px] font-semibold text-slate-500 uppercase block">Franchise Purse</span>
                          <span className="text-xs font-bold text-amber-400 font-mono">
                            {formatCurrency(league.franchiseDefaultPurse || league.defaultPurse || 1000000000)}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-left">
                          <span className="text-[10px] font-semibold text-slate-500 uppercase block">Enrolled Teams</span>
                          <span className="text-xs font-bold text-slate-200 font-mono">
                            {league.registeredTeamsCount || 0} Teams
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 text-xs text-slate-300">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-500" /> Start Date:
                          </span>
                          <span className="font-semibold text-slate-200">
                            {league.startDate ? new Date(league.startDate).toLocaleDateString() : 'TBA'}
                          </span>
                        </div>

                        {league.registrationStartDate && league.registrationEndDate && (
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-400 flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-500" /> Reg. Window:
                            </span>
                            <span className="font-semibold text-amber-300 font-mono text-[10px]">
                              {new Date(league.registrationStartDate).toLocaleDateString()} - {new Date(league.registrationEndDate).toLocaleDateString()}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Coins className="w-3.5 h-3.5 text-slate-500" /> Registration Fee:
                          </span>
                          <span className="font-bold text-emerald-400 font-mono">
                            {league.registrationFee ? `₹${league.registrationFee}` : 'Free Entry'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card Action Button */}
                    <div className="p-4 bg-slate-950/80 border-t border-slate-800/80">
                      {isRejected ? (
                        <button
                          type="button"
                          onClick={() => handleOpenApplyModal(league, true)}
                          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-bold text-xs shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
                        >
                          <RefreshCw className="w-4 h-4" />
                          <span>Application Rejected - Click to Re-Apply</span>
                        </button>
                      ) : isApproved ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAlreadyAppliedLeague(league);
                            setAlreadyAppliedRegistration(existingReg);
                            setIsAlreadyAppliedModalOpen(true);
                          }}
                          className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span>Approved & In Auction - View Details</span>
                        </button>
                      ) : isPending ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAlreadyAppliedLeague(league);
                            setAlreadyAppliedRegistration(existingReg);
                            setIsAlreadyAppliedModalOpen(true);
                          }}
                          className="w-full py-2.5 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                        >
                          <Clock className="w-4 h-4 text-amber-400" />
                          <span>Under Review - View Details</span>
                        </button>
                      ) : isOpen ? (
                        <button
                          type="button"
                          onClick={() => handleOpenApplyModal(league)}
                          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>{isUserLoggedIn ? '1-Click Nominate & Apply' : 'Register / Nominate for League'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : isUpcoming ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed opacity-90"
                          title={`Registration opens on ${league.registrationStartDate ? new Date(league.registrationStartDate).toLocaleDateString() : 'soon'}`}
                        >
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          <span>Registration Starts {league.registrationStartDate ? new Date(league.registrationStartDate).toLocaleDateString() : 'Soon'}</span>
                        </button>
                      ) : isClosed ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-xl bg-slate-900/80 border border-rose-950/60 text-slate-500 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed opacity-80"
                          title="Registration deadline has passed"
                        >
                          <Lock className="w-3.5 h-3.5 text-rose-400/60" />
                          <span>Registration Closed</span>
                        </button>
                      ) : (
                        <div className="w-full py-2.5 px-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-500 font-bold text-xs flex items-center justify-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                          <span>Tournament Concluded</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1-CLICK QUICK NOMINATION CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {isQuickNominateModalOpen && selectedLeagueForModal && (
        <Modal
          isOpen={isQuickNominateModalOpen}
          onClose={() => setIsQuickNominateModalOpen(false)}
          title="Confirm Player Nomination"
          subtitle="Directly submit your player application to the tournament organizer"
          maxWidth="lg"
        >
          <div className="space-y-5 animate-in fade-in">
            {/* Target Tournament Summary Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-950 to-slate-900 border border-amber-500/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-amber-400 font-mono uppercase">TOURNAMENT</span>
                  <h4 className="text-base font-black text-white">{selectedLeagueForModal.leagueName}</h4>
                  <span className="text-xs text-slate-400 font-mono">Season Code: {selectedLeagueForModal.seasonCode || 'LEAGUE'}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Entry Fee</span>
                <span className="text-sm font-black text-emerald-400 font-mono">
                  {selectedLeagueForModal.registrationFee ? `₹${selectedLeagueForModal.registrationFee}` : 'Free Entry'}
                </span>
              </div>
            </div>

            {/* Quick Nomination Form Fields */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3.5 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                <span className="text-slate-400 font-bold uppercase text-[10px] tracking-wider font-mono">
                  Player Application Profile
                </span>
                {user && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-[10px] font-bold font-mono text-emerald-300 border border-emerald-500/30">
                    LOGGED IN: {user.fullName || user.username}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 text-[11px] mb-1 font-semibold">First Name *</label>
                  <input
                    type="text"
                    value={quickNominateData.firstName}
                    onChange={(e) => setQuickNominateData(prev => ({ ...prev, firstName: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Last Name</label>
                  <input
                    type="text"
                    value={quickNominateData.lastName}
                    onChange={(e) => setQuickNominateData(prev => ({ ...prev, lastName: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500 font-semibold"
                  />
                </div>
              </div>

              {/* Role & Role-Specific Styles Selection */}
              {quickNominateData.playerType === 3 ? (
                /* ⚡ All-Rounder: Show Role, and BOTH Batting Style + Bowling Style */
                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Playing Role *</label>
                    <select
                      value={quickNominateData.playerType}
                      onChange={(e) => {
                        const newType = Number(e.target.value);
                        setQuickNominateData(prev => ({
                          ...prev,
                          playerType: newType,
                          bowlingStyle: newType === 2 || newType === 3 ? (prev.bowlingStyle === 7 ? 1 : prev.bowlingStyle) : 7,
                          wicketKeeper: newType === 4
                        }));
                      }}
                      className="w-full bg-slate-900 border border-amber-500/50 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 font-bold"
                    >
                      <option value={1}>🏏 Pure Batsman</option>
                      <option value={2}>🎯 Pure Bowler</option>
                      <option value={3}>⚡ All-Rounder (Dual Threat)</option>
                      <option value={4}>🧤 Wicket Keeper</option>
                    </select>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/25 space-y-2 animate-in fade-in">
                    <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <span>⚡ All-Rounder Specialization (Batting & Bowling)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-300 text-[11px] mb-1 font-semibold">🏏 Batting Style *</label>
                        <select
                          value={quickNominateData.battingStyle}
                          onChange={(e) => setQuickNominateData(prev => ({ ...prev, battingStyle: Number(e.target.value) }))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500 font-semibold"
                        >
                          <option value={1}>Right Hand Bat</option>
                          <option value={2}>Left Hand Bat</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-300 text-[11px] mb-1 font-semibold">🎯 Bowling Style *</label>
                        <select
                          value={quickNominateData.bowlingStyle === 7 ? 1 : quickNominateData.bowlingStyle}
                          onChange={(e) => setQuickNominateData(prev => ({ ...prev, bowlingStyle: Number(e.target.value) }))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500 font-semibold"
                        >
                          <option value={1}>Right Arm Fast</option>
                          <option value={2}>Left Arm Fast</option>
                          <option value={3}>Right Arm Medium</option>
                          <option value={4}>Left Arm Medium</option>
                          <option value={5}>Right Arm Spin</option>
                          <option value={6}>Left Arm Spin</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* 🏏 Batsman, 🎯 Bowler, or 🧤 Wicket Keeper */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Playing Role *</label>
                    <select
                      value={quickNominateData.playerType}
                      onChange={(e) => {
                        const newType = Number(e.target.value);
                        setQuickNominateData(prev => ({
                          ...prev,
                          playerType: newType,
                          bowlingStyle: newType === 2 || newType === 3 ? (prev.bowlingStyle === 7 ? 1 : prev.bowlingStyle) : 7,
                          wicketKeeper: newType === 4
                        }));
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500 font-semibold"
                    >
                      <option value={1}>🏏 Pure Batsman</option>
                      <option value={2}>🎯 Pure Bowler</option>
                      <option value={3}>⚡ All-Rounder</option>
                      <option value={4}>🧤 Wicket Keeper</option>
                    </select>
                  </div>

                  {/* Pure Bowler: Shows Bowling Style */}
                  {quickNominateData.playerType === 2 && (
                    <div className="animate-in fade-in">
                      <label className="block text-amber-400 text-[11px] mb-1 font-semibold flex items-center gap-1">
                        <span>🎯 Bowling Style *</span>
                      </label>
                      <select
                        value={quickNominateData.bowlingStyle === 7 ? 1 : quickNominateData.bowlingStyle}
                        onChange={(e) => setQuickNominateData(prev => ({ ...prev, bowlingStyle: Number(e.target.value) }))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500 font-semibold"
                      >
                        <option value={1}>Right Arm Fast</option>
                        <option value={2}>Left Arm Fast</option>
                        <option value={3}>Right Arm Medium</option>
                        <option value={4}>Left Arm Medium</option>
                        <option value={5}>Right Arm Spin</option>
                        <option value={6}>Left Arm Spin</option>
                      </select>
                    </div>
                  )}

                  {/* Pure Batsman or Wicket Keeper: Shows Batting Style */}
                  {(quickNominateData.playerType === 1 || quickNominateData.playerType === 4) && (
                    <div className="animate-in fade-in">
                      <label className="block text-amber-400 text-[11px] mb-1 font-semibold flex items-center gap-1">
                        <span>🏏 Batting Style *</span>
                      </label>
                      <select
                        value={quickNominateData.battingStyle}
                        onChange={(e) => setQuickNominateData(prev => ({ ...prev, battingStyle: Number(e.target.value) }))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500 font-semibold"
                      >
                        <option value={1}>Right Hand</option>
                        <option value={2}>Left Hand</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* Admin Decision Notice for Base Price */}
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>Auction Base Price:</strong> Evaluated & assigned by League Administrator during application review.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Email *</label>
                  <input
                    type="email"
                    value={quickNominateData.email}
                    onChange={(e) => setQuickNominateData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Phone Number *</label>
                  <input
                    type="tel"
                    value={quickNominateData.phoneNumber}
                    onChange={(e) => setQuickNominateData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsQuickNominateModalOpen(false);
                  setFormData(prev => ({ ...prev, auctionId: (selectedLeagueForModal.auctionId || selectedLeagueForModal.seasonId).toString() }));
                  setActiveTab('form');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition"
              >
                Fill Full Registration Form Instead
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setIsQuickNominateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 font-semibold text-xs transition"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleConfirmQuickNomination}
                  disabled={isSubmitting || !quickNominateData.firstName || !quickNominateData.email}
                  className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>⚡ 1-Click Confirm & Nominate</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* ALREADY APPLIED POP-UP MODAL (CLEAN POP-UP INSTEAD OF BROWSER ALERT) */}
      {/* ========================================================================= */}
      {isAlreadyAppliedModalOpen && alreadyAppliedLeague && (
        <Modal
          isOpen={isAlreadyAppliedModalOpen}
          onClose={() => setIsAlreadyAppliedModalOpen(false)}
          title="Nomination Already Submitted"
          subtitle="You are already registered for this tournament auction"
          maxWidth="lg"
        >
          <div className="space-y-5 animate-in fade-in">
            {/* Target Tournament Summary Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-slate-950 to-slate-900 border border-emerald-500/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-emerald-400 font-mono uppercase">REGISTERED TOURNAMENT</span>
                  <h4 className="text-base font-black text-white">{alreadyAppliedLeague.leagueName}</h4>
                  <span className="text-xs text-slate-400 font-mono">Season Code: {alreadyAppliedLeague.seasonCode || 'LEAGUE'}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[10px] border border-emerald-500/40">
                  ● ACTIVE NOMINATION
                </span>
              </div>
            </div>

            {/* Registration Summary Details */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400 font-bold uppercase text-[10px]">REGISTERED PROFILE DETAILS</span>
                <span className="text-amber-400 text-[10px] font-bold">STATUS: PENDING REVIEW</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-slate-300">
                <div>
                  <span className="text-slate-500 text-[10px] block">PLAYER NAME:</span>
                  <span className="font-bold text-white text-sm font-sans">{alreadyAppliedRegistration?.playerName || user?.fullName || `${formData.firstName} ${formData.lastName}`}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">CONTACT EMAIL:</span>
                  <span className="font-semibold text-slate-200 truncate block">{alreadyAppliedRegistration?.playerEmail || user?.email || formData.email}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">PLAYING ROLE:</span>
                  <span className="font-semibold text-amber-300">{formatPlayerType(alreadyAppliedRegistration?.playerType || formData.playerType)}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">REQUESTED BASE PRICE:</span>
                  <span className="font-bold text-emerald-400">{formatCurrency(alreadyAppliedRegistration?.basePrice || formData.requestedBasePrice)}</span>
                </div>
              </div>
            </div>

            {/* Explanation Note */}
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3 text-xs text-emerald-200">
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-white font-bold mb-0.5">Application is Confirmed in Database</strong>
                <span className="text-emerald-300/90 text-[11px]">
                  You have already nominated yourself for <strong>{alreadyAppliedLeague.leagueName}</strong>. The league organizer will review your registration and place you in the auction player pool.
                </span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsAlreadyAppliedModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition"
              >
                Close
              </button>

              <Link
                to="/player/my-hub"
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2"
              >
                <span>Go to My Team & Profile</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* VIEW 2: REGISTRATION FORM */}
      {/* ========================================================================= */}
      {activeTab === 'form' && (
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Active Tournament Highlight Header */}
          <div className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
            isSelectedLeagueOpen
              ? 'bg-gradient-to-r from-amber-500/10 via-slate-900 to-emerald-500/10 border-amber-500/30'
              : selectedLeagueObj?.status === 'RegistrationClosed'
              ? 'bg-gradient-to-r from-rose-950/30 via-slate-900 to-rose-950/20 border-rose-800/40'
              : 'bg-gradient-to-r from-amber-950/30 via-slate-900 to-amber-950/20 border-amber-800/40'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                isSelectedLeagueOpen 
                  ? 'bg-amber-500/20 border-amber-500/30 text-amber-400' 
                  : selectedLeagueObj?.status === 'RegistrationClosed'
                  ? 'bg-rose-500/20 border-rose-500/30 text-rose-400'
                  : 'bg-amber-500/20 border-amber-500/30 text-amber-400'
              }`}>
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <span className={`text-[10px] font-bold uppercase tracking-wider font-mono ${
                  isSelectedLeagueOpen ? 'text-amber-400' : selectedLeagueObj?.status === 'RegistrationClosed' ? 'text-rose-400' : 'text-amber-400'
                }`}>
                  Selected Tournament
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-white">
                  {selectedLeagueObj?.leagueName || 'Cricket Championship League'} ({selectedLeagueObj?.seasonCode || 'SEASON'})
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to All Tournaments
            </button>
          </div>

          {/* Success Message View */}
          {successMessage ? (
            <div className="p-8 sm:p-12 text-center bg-emerald-950/30 border border-emerald-800/50 rounded-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
                <CheckCircle className="w-9 h-9" />
              </div>
              <h2 className="text-2xl font-black text-white">Nomination Submitted Successfully!</h2>
              <p className="text-slate-300 text-sm max-w-md mx-auto">
                {successMessage}
              </p>
              <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setSuccessMessage(null);
                    setActiveTab('events');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition"
                >
                  Explore Other Tournaments
                </button>
                <Link
                  to="/player/my-hub"
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2"
                >
                  <span>Go to My Team & Profile</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl">
              {/* Autofilled Account Notification */}
              {user && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs text-emerald-300">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>Autofilled from active account: <strong>{user.fullName || user.username}</strong> ({user.email})</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-[10px] font-bold font-mono text-emerald-300 border border-emerald-500/40">
                    LOGGED IN
                  </span>
                </div>
              )}

              {/* Status Warning Banners */}
              {selectedLeagueObj?.status === 'RegistrationClosed' && (
                <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-3">
                  <Lock className="w-5 h-5 text-rose-400 shrink-0" />
                  <div>
                    <strong className="block text-sm text-rose-200 font-bold mb-0.5">Registration is Closed</strong>
                    <span>The registration deadline for <strong>{selectedLeagueObj.leagueName}</strong> ended on {selectedLeagueObj.registrationEndDate ? new Date(selectedLeagueObj.registrationEndDate).toLocaleDateString() : 'the scheduled date'}. New player nominations cannot be submitted for this season.</span>
                  </div>
                </div>
              )}

              {selectedLeagueObj?.status === 'RegistrationUpcoming' && (
                <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs flex items-center gap-3">
                  <Clock className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <strong className="block text-sm text-amber-200 font-bold mb-0.5">Registration Window Has Not Started</strong>
                    <span>Registration for <strong>{selectedLeagueObj.leagueName}</strong> will open on {selectedLeagueObj.registrationStartDate ? new Date(selectedLeagueObj.registrationStartDate).toLocaleDateString() : 'the announced start date'}. Please return once registration opens.</span>
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="p-4 bg-red-950/50 border border-red-800/60 rounded-xl flex items-center gap-3 text-red-300 text-xs">
                  <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Tournament Selector Dropdown */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Select Target Tournament / League *
                </label>
                <select
                  name="auctionId"
                  value={formData.auctionId}
                  onChange={(e) => setFormData(prev => ({ ...prev, auctionId: e.target.value }))}
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-amber-500 transition text-sm font-semibold"
                >
                  <option value="" disabled>-- Select Tournament --</option>
                  {leagues.map((l: any) => {
                    const isClosed = l.status === 'RegistrationClosed';
                    const isUpcoming = l.status === 'RegistrationUpcoming';
                    const isSelectable = l.status === 'RegistrationOpen';

                    return (
                      <option 
                        key={l.auctionId} 
                        value={l.auctionId}
                        disabled={!isSelectable}
                        className={
                          isSelectable 
                            ? 'text-emerald-400 font-bold bg-slate-900' 
                            : isClosed 
                            ? 'text-rose-400/80 font-normal bg-slate-950' 
                            : isUpcoming 
                            ? 'text-amber-400/80 font-normal bg-slate-950' 
                            : 'text-slate-600 bg-slate-950'
                        }
                      >
                        {isSelectable ? '🟢 [Open]' : isClosed ? '🔴 [Closed]' : isUpcoming ? '🟡 [Upcoming]' : '⚪ [Concluded]'} {l.leagueName} ({l.seasonCode})
                        {isUpcoming && l.registrationStartDate ? ` - Opens ${new Date(l.registrationStartDate).toLocaleDateString()}` : ''}
                        {isClosed && l.registrationEndDate ? ` - Ended ${new Date(l.registrationEndDate).toLocaleDateString()}` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Personal Details */}
              <div className="space-y-4 pt-2 border-t border-slate-800">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">1. Personal & Contact Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">First Name *</label>
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="e.g. Rohit"
                      required
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Last Name *</label>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="e.g. Sharma"
                      required
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Email Address *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="rohit@example.com"
                      required
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Phone / WhatsApp Number *</label>
                    <input
                      type="tel"
                      name="phoneNumber"
                      value={formData.phoneNumber}
                      onChange={handleChange}
                      placeholder="+91 9876543210"
                      required
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">City / Hometown</label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="e.g. Mumbai, Ahmedabad"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Date of Birth</label>
                    <input
                      type="date"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleChange}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Cricket Role Specialization */}
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">2. Cricket Skills & Specialization</h4>

                {/* Role Picker Visual Cards */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Primary Playing Role *</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { id: 1, label: 'Batsman', icon: '🏏', desc: 'Top/Middle Order' },
                      { id: 2, label: 'Bowler', icon: '⚡', desc: 'Pace or Spin Specialist' },
                      { id: 3, label: 'All-Rounder', icon: '🌟', desc: 'Bat & Bowl' },
                      { id: 4, label: 'Wicket Keeper', icon: '🧤', desc: 'Keeper-Batsman' }
                    ].map((r) => (
                      <div
                        key={r.id}
                        onClick={() => setFormData(prev => ({ ...prev, playerType: r.id }))}
                        className={`p-3.5 rounded-xl border text-center cursor-pointer transition-all ${
                          formData.playerType === r.id
                            ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400'
                        }`}
                      >
                        <span className="text-2xl block mb-1">{r.icon}</span>
                        <span className="text-xs font-bold block">{r.label}</span>
                        <span className="text-[10px] text-slate-500">{r.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Dynamic Role-Specific Styles */}
                {formData.playerType === 3 ? (
                  /* ⚡ All-Rounder: Both Batting and Bowling */
                  <div className="space-y-3 p-4 rounded-xl bg-slate-950/80 border border-emerald-500/30 animate-in fade-in">
                    <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <span>⚡ All-Rounder Skills (Both Batting & Bowling Required)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">🏏 Batting Style *</label>
                        <select
                          name="battingStyle"
                          value={formData.battingStyle}
                          onChange={handleChange}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs font-semibold"
                        >
                          <option value={1}>Right Handed Bat</option>
                          <option value={2}>Left Handed Bat</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">🎯 Bowling Style *</label>
                        <select
                          name="bowlingStyle"
                          value={formData.bowlingStyle === 7 ? 1 : formData.bowlingStyle}
                          onChange={handleChange}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs font-semibold"
                        >
                          <option value={1}>Right-arm Fast</option>
                          <option value={2}>Left-arm Fast</option>
                          <option value={3}>Right-arm Medium</option>
                          <option value={4}>Left-arm Medium</option>
                          <option value={5}>Right-arm Spin</option>
                          <option value={6}>Left-arm Spin</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ) : formData.playerType === 2 ? (
                  /* 🎯 Bowler: Shows Bowling Style as primary */
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in">
                    <div>
                      <label className="block text-xs font-semibold text-amber-400 mb-1.5 flex items-center gap-1">
                        <span>🎯 Bowling Style (Primary Skill) *</span>
                      </label>
                      <select
                        name="bowlingStyle"
                        value={formData.bowlingStyle === 7 ? 1 : formData.bowlingStyle}
                        onChange={handleChange}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs font-semibold"
                      >
                        <option value={1}>Right-arm Fast</option>
                        <option value={2}>Left-arm Fast</option>
                        <option value={3}>Right-arm Medium</option>
                        <option value={4}>Left-arm Medium</option>
                        <option value={5}>Right-arm Spin</option>
                        <option value={6}>Left-arm Spin</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Batting Hand (Tailender / Lower Order)</label>
                      <select
                        name="battingStyle"
                        value={formData.battingStyle}
                        onChange={handleChange}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs font-semibold"
                      >
                        <option value={1}>Right Handed Bat</option>
                        <option value={2}>Left Handed Bat</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  /* 🏏 Batsman or 🧤 Wicket Keeper: Shows Batting Style */
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in">
                    <div>
                      <label className="block text-xs font-semibold text-amber-400 mb-1.5 flex items-center gap-1">
                        <span>🏏 Batting Style *</span>
                      </label>
                      <select
                        name="battingStyle"
                        value={formData.battingStyle}
                        onChange={handleChange}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs font-semibold"
                      >
                        <option value={1}>Right Handed Bat</option>
                        <option value={2}>Left Handed Bat</option>
                      </select>
                    </div>

                    <div className="flex items-center">
                      <div className="w-full p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-400 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{formData.playerType === 4 ? '🧤 Designated Wicket Keeper-Batsman' : '🏏 Pure Top/Middle Order Batsman'}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Preferred Jersey Number</label>
                    <input
                      type="number"
                      name="jerseyNumber"
                      value={formData.jerseyNumber}
                      onChange={handleChange}
                      placeholder="e.g. 18, 45, 7"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Auction Base Price</label>
                    <div className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-2.5 text-amber-400 text-xs font-mono flex items-center gap-2">
                      <Shield className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Assigned by League Admin upon Approval</span>
                    </div>
                  </div>
                </div>

                {/* Biography / Notes */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Playing Experience & Biography</label>
                  <textarea
                    name="biography"
                    value={formData.biography}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Briefly state your playing experience, previous leagues, best performances, and awards..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                  />
                </div>
              </div>

              {/* Submit Button with Validation State */}
              <div className="pt-4 border-t border-slate-800">
                <button
                  type="submit"
                  disabled={isSubmitting || !isSelectedLeagueOpen}
                  className={`w-full py-3.5 px-6 rounded-xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition ${
                    isSelectedLeagueOpen
                      ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-xl shadow-emerald-500/25 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-75'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>Submitting Player Application...</span>
                    </>
                  ) : !selectedLeagueObj ? (
                    <span>Please Select a Tournament</span>
                  ) : selectedLeagueObj.status === 'RegistrationClosed' ? (
                    <>
                      <Lock className="w-5 h-5 text-rose-400" />
                      <span>Registration Closed for {selectedLeagueObj.leagueName}</span>
                    </>
                  ) : selectedLeagueObj.status === 'RegistrationUpcoming' ? (
                    <>
                      <Clock className="w-5 h-5 text-amber-400" />
                      <span>Registration Upcoming - Opens {selectedLeagueObj.registrationStartDate ? new Date(selectedLeagueObj.registrationStartDate).toLocaleDateString() : 'Soon'}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Submit Nomination for {selectedLeagueObj.leagueName}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
