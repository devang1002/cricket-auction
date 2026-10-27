import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Shield, 
  Trophy, 
  Building, 
  Mail, 
  Phone, 
  User, 
  DollarSign, 
  Image as ImageIcon, 
  Palette, 
  CheckCircle, 
  ArrowLeft, 
  AlertCircle, 
  Lock, 
  Eye, 
  EyeOff, 
  Key, 
  Sparkles,
  Calendar,
  Clock,
  Coins,
  Search,
  ArrowRight,
  MapPin,
  CheckCircle2,
  Users,
  HelpCircle,
  Check,
  X,
  Award,
  Globe,
  Upload,
  Trash2
} from 'lucide-react';
import { teamApi } from '../../api/teamApi';
import { playerApi } from '../../api/playerApi';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { Modal } from '../../components/common/Modal';

export const RegisterFranchisePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const isUserLoggedIn = Boolean(user || isAuthenticated || localStorage.getItem('token'));

  const [activeTab, setActiveTab] = useState<'events' | 'form'>('events');
  const [leagues, setLeagues] = useState<any[]>([]);
  const [isLoadingLeagues, setIsLoadingLeagues] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submittedTeamSummary, setSubmittedTeamSummary] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [eventFilter, setEventFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Confirmation Dialog State
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [selectedLeagueForModal, setSelectedLeagueForModal] = useState<any | null>(null);
  const [confirmDirectData, setConfirmDirectData] = useState({
    teamName: '',
    shortCode: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    homeCity: 'India',
    requestedPurse: 1000000000
  });

  // Already Applied Franchise Pop-Up Modal State
  const [isAlreadyAppliedModalOpen, setIsAlreadyAppliedModalOpen] = useState(false);
  const [alreadyAppliedLeague, setAlreadyAppliedLeague] = useState<any | null>(null);
  const [alreadyAppliedFranchise, setAlreadyAppliedFranchise] = useState<any | null>(null);

  // Squad Inspection Modal State
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [selectedSquadLeague, setSelectedSquadLeague] = useState<any | null>(null);
  const [squadModalTeams, setSquadModalTeams] = useState<any[]>([]);
  const [selectedModalTeamId, setSelectedModalTeamId] = useState<number | null>(null);
  const [modalSquad, setModalSquad] = useState<any[]>([]);
  const [isLoadingSquad, setIsLoadingSquad] = useState(false);

  const [formData, setFormData] = useState({
    seasonId: '',
    teamName: '',
    shortCode: '',
    logo: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150',
    primaryColor: '#1E40AF',
    secondaryColor: '#F59E0B',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    managerName: '',
    homeCity: '',
    requestedPurse: 1000000000,
    password: '',
    confirmPassword: '',
    applicationNotes: ''
  });

  const [appliedFranchises, setAppliedFranchises] = useState<any[]>([]);
  const [userFranchises, setUserFranchises] = useState<any[]>([]);

  // Clean up any stale legacy franchise nomination caches
  useEffect(() => {
    try {
      localStorage.removeItem('applied_franchise_season_ids');
      localStorage.removeItem('applied_franchise_season_ids_guest');
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('applied_franchise_season_ids_') || key.startsWith('nominated_franchise_'))) {
          localStorage.removeItem(key);
        }
      }
    } catch {}
  }, [user]);

  const markFranchiseSeasonAsApplied = (seasonId: number, details?: any) => {
    setAppliedFranchises(prev => [
      ...prev.filter(f => Number(f.seasonId) !== seasonId),
      {
        seasonId,
        teamName: details?.teamName || formData.teamName || user?.teamName || `${user?.fullName || 'My'} Franchise`,
        shortCode: (details?.shortCode || formData.shortCode || (user?.teamName ? user.teamName.slice(0, 3) : 'FRN')).toUpperCase(),
        ownerName: details?.ownerName || user?.fullName || formData.ownerName || 'Franchise Owner',
        ownerEmail: details?.ownerEmail || user?.email || formData.ownerEmail || '',
        requestedPurse: details?.requestedPurse || formData.requestedPurse || 1000000000,
        status: 'Pending Review'
      }
    ]);
  };

  const getExistingFranchise = (league: any) => {
    const seasonId = Number(league.seasonId || league.auctionId);
    if (!seasonId) return null;

    // 1. Check if user has an existing team specifically registered for THIS season
    const matchedTeam = userFranchises.find(t => Number(t.seasonId) === seasonId);
    if (matchedTeam) {
      return {
        seasonId,
        teamId: matchedTeam.id,
        teamName: matchedTeam.teamName,
        shortCode: (matchedTeam.shortCode || (matchedTeam.teamName ? matchedTeam.teamName.slice(0, 3) : 'FRN')).toUpperCase(),
        ownerName: matchedTeam.ownerName || user?.fullName || 'Franchise Owner',
        ownerEmail: matchedTeam.ownerEmail || user?.email || '',
        requestedPurse: matchedTeam.initialPurse || league.franchiseDefaultPurse || 1000000000,
        status: matchedTeam.status ? 'Active Team' : 'Pending Approval'
      };
    }

    // 2. Check active in-memory / session applications for THIS specific season
    const match = appliedFranchises.find(f => Number(f.seasonId) === seasonId);
    if (match) {
      return match;
    }

    return null;
  };

  useEffect(() => {
    loadLeagues();
  }, [user]);

  // Autofill owner details from active login session
  useEffect(() => {
    if (user) {
      const defaultTeamName = user.teamName || (user.fullName ? `${user.fullName} XI` : 'My Franchise');
      const defaultShortCode = user.teamName 
        ? user.teamName.slice(0, 3).toUpperCase() 
        : (user.fullName ? user.fullName.slice(0, 3).toUpperCase() : 'FRN');

      setFormData(prev => ({
        ...prev,
        teamName: prev.teamName || defaultTeamName,
        shortCode: prev.shortCode || defaultShortCode,
        ownerName: prev.ownerName || user.fullName || user.username || '',
        ownerEmail: prev.ownerEmail || user.email || '',
        ownerPhone: prev.ownerPhone || user.phoneNumber || '',
        managerName: prev.managerName || user.fullName || user.username || ''
      }));
    }
  }, [user]);

  const loadLeagues = async () => {
    try {
      setIsLoadingLeagues(true);
      const [data, allTeams] = await Promise.all([
        playerApi.getActiveLeagues(),
        teamApi.getTeams().catch(() => [])
      ]);
      const leagueList = Array.isArray(data) ? data : [];
      setLeagues(leagueList);

      const teamsList = Array.isArray(allTeams) ? allTeams : [];
      let myTeams: any[] = [];
      if (user) {
        const userEmail = (user.email || '').trim().toLowerCase();
        const userFull = (user.fullName || '').trim().toLowerCase();
        const userName = (user.username || '').trim().toLowerCase();
        const userTeamName = (user.teamName || '').trim().toLowerCase();

        myTeams = teamsList.filter((t: any) => {
          if (user.teamId && Number(t.id) === Number(user.teamId)) return true;
          if (userEmail && t.ownerEmail && t.ownerEmail.trim().toLowerCase() === userEmail) return true;
          if (userFull && t.ownerName && t.ownerName.trim().toLowerCase() === userFull) return true;
          if (userName && t.ownerName && t.ownerName.trim().toLowerCase() === userName) return true;
          if (userTeamName && t.teamName && t.teamName.trim().toLowerCase() === userTeamName) return true;
          return false;
        });

        // Also fetch by specific ID if user has teamId not found in paginated teams
        if (user.teamId && !myTeams.some(t => Number(t.id) === Number(user.teamId))) {
          try {
            const specific = await teamApi.getTeamById(Number(user.teamId));
            if (specific && specific.id) {
              myTeams.push(specific);
            }
          } catch {}
        }
      }
      setUserFranchises(myTeams);

      // Check URL query param e.g. ?seasonId=1 or ?auctionId=1
      const querySeasonId = searchParams.get('seasonId') || searchParams.get('auctionId');
      if (querySeasonId && leagueList.some((l: any) => (l.seasonId?.toString() === querySeasonId || l.auctionId?.toString() === querySeasonId))) {
        const found = leagueList.find((l: any) => (l.seasonId?.toString() === querySeasonId || l.auctionId?.toString() === querySeasonId));
        setFormData(prev => ({
          ...prev,
          seasonId: found?.seasonId?.toString() || found?.auctionId?.toString() || querySeasonId,
          requestedPurse: found?.franchiseDefaultPurse || found?.defaultPurse || 1000000000
        }));
        setActiveTab('form');
      } else {
        // Default to first open league
        const firstOpen = leagueList.find((l: any) => l.status === 'RegistrationOpen');
        if (firstOpen) {
          setFormData(prev => ({
            ...prev,
            seasonId: (firstOpen.seasonId || firstOpen.auctionId).toString(),
            requestedPurse: firstOpen.franchiseDefaultPurse || firstOpen.defaultPurse || 1000000000
          }));
        } else if (leagueList.length > 0) {
          setFormData(prev => ({
            ...prev,
            seasonId: (leagueList[0].seasonId || leagueList[0].auctionId).toString(),
            requestedPurse: leagueList[0].franchiseDefaultPurse || leagueList[0].defaultPurse || 1000000000
          }));
        }
      }
    } catch (err) {
      console.error('Failed to load active leagues', err);
    } finally {
      setIsLoadingLeagues(false);
    }
  };

  // Open confirmation modal when clicking Apply Now from tournament card
  const handleOpenApplyModal = (league: any) => {
    if (league.status !== 'RegistrationOpen') {
      return;
    }

    const existing = getExistingFranchise(league);
    if (existing) {
      setAlreadyAppliedLeague(league);
      setAlreadyAppliedFranchise(existing);
      setIsAlreadyAppliedModalOpen(true);
      return;
    }

    const targetSeasonId = (league.seasonId || league.auctionId).toString();
    setSelectedLeagueForModal(league);

    const defaultTeamName = user?.teamName || formData.teamName || (user?.fullName ? `${user.fullName} XI` : 'Premier Franchise');
    const defaultShortCode = formData.shortCode || (user?.teamName ? user.teamName.slice(0, 3).toUpperCase() : (user?.fullName ? user.fullName.slice(0, 3).toUpperCase() : 'FRN'));

    setConfirmDirectData({
      teamName: defaultTeamName,
      shortCode: defaultShortCode,
      ownerName: user?.fullName || user?.username || formData.ownerName || 'Franchise Owner',
      ownerEmail: user?.email || formData.ownerEmail || '',
      ownerPhone: user?.phoneNumber || formData.ownerPhone || '+91 9876543210',
      homeCity: formData.homeCity || 'India',
      requestedPurse: league.franchiseDefaultPurse || league.defaultPurse || 1000000000
    });

    setFormData(prev => ({
      ...prev,
      seasonId: targetSeasonId,
      teamName: defaultTeamName,
      shortCode: defaultShortCode,
      requestedPurse: league.franchiseDefaultPurse || league.defaultPurse || 1000000000
    }));

    setIsConfirmModalOpen(true);
  };

  // Open squad inspection modal
  const handleOpenSquadModal = async (league: any) => {
    setSelectedSquadLeague(league);
    setIsSquadModalOpen(true);
    setIsLoadingSquad(true);
    try {
      const targetSeasonId = Number(league.seasonId || league.auctionId);
      const teamsList = await teamApi.getTeams(targetSeasonId);
      const list = Array.isArray(teamsList) ? teamsList : [];
      setSquadModalTeams(list);

      // Select user's team or the first team
      let targetTeam = list.find((t: any) => 
        (user?.teamId && t.id === user.teamId) || 
        (Boolean(user?.teamName && t.teamName) && (t.teamName || '').toLowerCase() === (user!.teamName || '').toLowerCase()) ||
        (Boolean(user?.fullName && t.ownerName) && (t.ownerName || '').toLowerCase().includes((user!.fullName || '').toLowerCase())) ||
        (Boolean(user?.email && t.ownerEmail) && (t.ownerEmail || '').toLowerCase() === (user!.email || '').toLowerCase())
      ) || list[0];

      if (targetTeam) {
        setSelectedModalTeamId(targetTeam.id);
        const squadData = await teamApi.getTeamSquad(targetTeam.id);
        setModalSquad(Array.isArray(squadData) ? squadData : []);
      } else {
        setSelectedModalTeamId(null);
        setModalSquad([]);
      }
    } catch (e) {
      console.error('Failed to load team squad', e);
      setSquadModalTeams([]);
      setModalSquad([]);
    } finally {
      setIsLoadingSquad(false);
    }
  };

  // Switch team inside squad modal
  const handleSelectSquadTeam = async (teamId: number) => {
    setSelectedModalTeamId(teamId);
    setIsLoadingSquad(true);
    try {
      const squadData = await teamApi.getTeamSquad(teamId);
      setModalSquad(Array.isArray(squadData) ? squadData : []);
    } catch (e) {
      console.error(e);
      setModalSquad([]);
    } finally {
      setIsLoadingSquad(false);
    }
  };

  // When clicking YES on confirmation modal: directly add team for franchise
  const handleConfirmDirectApplication = async () => {
    if (!selectedLeagueForModal) return;

    try {
      setIsSubmitting(true);
      const targetSeasonId = Number(selectedLeagueForModal.seasonId || selectedLeagueForModal.auctionId || formData.seasonId);
      
      const payload = {
        seasonId: targetSeasonId,
        teamName: confirmDirectData.teamName.trim() || formData.teamName || `${user?.fullName || 'My'} Franchise`,
        shortCode: (confirmDirectData.shortCode.trim() || formData.shortCode || 'FRN').toUpperCase(),
        logo: formData.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150',
        primaryColor: formData.primaryColor || '#1E40AF',
        secondaryColor: formData.secondaryColor || '#F59E0B',
        ownerName: confirmDirectData.ownerName.trim() || user?.fullName || 'Owner',
        ownerEmail: confirmDirectData.ownerEmail.trim() || user?.email || 'owner@example.com',
        ownerPhone: confirmDirectData.ownerPhone.trim() || user?.phoneNumber || '+91 9876543210',
        managerName: user?.fullName || confirmDirectData.ownerName || 'Manager',
        homeCity: confirmDirectData.homeCity || formData.homeCity || 'India',
        requestedPurse: confirmDirectData.requestedPurse || selectedLeagueForModal.franchiseDefaultPurse || 1000000000,
        applicationNotes: 'Direct application request submitted via Tournament Portal'
      };

      let directTeam: any = null;
      let isDirect = false;
      if (user) {
        try {
          directTeam = await teamApi.createTeam({
            seasonId: targetSeasonId,
            teamName: payload.teamName,
            shortCode: payload.shortCode,
            logo: payload.logo,
            primaryColor: payload.primaryColor,
            secondaryColor: payload.secondaryColor,
            ownerName: payload.ownerName,
            managerName: payload.managerName,
            homeCity: payload.homeCity,
            initialPurse: payload.requestedPurse,
            currentPurse: payload.requestedPurse,
            maxSquadSize: 25,
            minSquadSize: 15,
            maxForeignPlayers: 8,
            minDomesticPlayers: 7,
            status: true
          });
          isDirect = true;
        } catch (directErr: any) {
          console.warn('Direct create team failed, fallback to public registration', directErr);
          directTeam = await teamApi.publicRegisterFranchise(payload);
        }
      } else {
        directTeam = await teamApi.publicRegisterFranchise(payload);
      }

      markFranchiseSeasonAsApplied(targetSeasonId, directTeam || payload);
      await loadLeagues();

      setSubmittedTeamSummary({
        teamName: payload.teamName,
        shortCode: payload.shortCode,
        ownerName: payload.ownerName,
        ownerEmail: payload.ownerEmail,
        ownerPhone: payload.ownerPhone,
        homeCity: payload.homeCity,
        requestedPurse: payload.requestedPurse,
        leagueName: selectedLeagueForModal.leagueName,
        seasonCode: selectedLeagueForModal.seasonCode
      });

      setSuccessMessage(
        isDirect
          ? `Your franchise team "${payload.teamName}" has been directly registered and added to ${selectedLeagueForModal.leagueName}!`
          : 'Franchise application request has been sent to the tournament administrator! Your nomination is now under review.'
      );
      setIsConfirmModalOpen(false);
      setActiveTab('events');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = (typeof errData === 'string' ? errData : errData?.message || errData?.title || err.message || '').toString();

      if (
        msg.toLowerCase().includes('already') ||
        msg.toLowerCase().includes('duplicate') ||
        msg.toLowerCase().includes('taken') ||
        msg.toLowerCase().includes('exists')
      ) {
        const targetSeasonId = Number(selectedLeagueForModal.seasonId || selectedLeagueForModal.auctionId);
        markFranchiseSeasonAsApplied(targetSeasonId);

        setAlreadyAppliedLeague(selectedLeagueForModal);
        setAlreadyAppliedFranchise({
          seasonId: targetSeasonId,
          teamName: confirmDirectData.teamName || formData.teamName,
          shortCode: (confirmDirectData.shortCode || formData.shortCode || 'FRN').toUpperCase(),
          ownerName: confirmDirectData.ownerName || user?.fullName || 'Franchise Owner',
          ownerEmail: confirmDirectData.ownerEmail || user?.email || '',
          requestedPurse: confirmDirectData.requestedPurse || selectedLeagueForModal.franchiseDefaultPurse,
          status: 'Pending Review'
        });
        setIsConfirmModalOpen(false);
        setIsAlreadyAppliedModalOpen(true);
        return;
      }

      setErrorMessage(msg || 'Failed to submit franchise application request. Please check details and try again.');
      setIsConfirmModalOpen(false);
      setActiveTab('form');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'requestedPurse' ? Number(value) : value
    }));
  };

  const selectedLeagueObj = leagues.find(
    (l: any) => (l.seasonId?.toString() === formData.seasonId || l.auctionId?.toString() === formData.seasonId)
  );
  const isSelectedLeagueOpen = selectedLeagueObj?.status === 'RegistrationOpen';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!selectedLeagueObj || selectedLeagueObj.status !== 'RegistrationOpen') {
      if (selectedLeagueObj?.status === 'RegistrationClosed') {
        setErrorMessage(`Registration is closed for "${selectedLeagueObj.leagueName}". New franchise requests cannot be submitted.`);
      } else if (selectedLeagueObj?.status === 'RegistrationUpcoming') {
        const startStr = selectedLeagueObj.registrationStartDate 
          ? new Date(selectedLeagueObj.registrationStartDate).toLocaleDateString() 
          : 'the scheduled date';
        setErrorMessage(`Registration has not opened yet for "${selectedLeagueObj.leagueName}". It starts on ${startStr}.`);
      } else {
        setErrorMessage('This tournament is not currently accepting franchise registrations.');
      }
      return;
    }

    if (!formData.seasonId || !formData.teamName || !formData.shortCode || !formData.ownerName || !formData.ownerEmail || !formData.ownerPhone) {
      setErrorMessage('Please fill in all mandatory fields.');
      return;
    }

    if (!isUserLoggedIn) {
      if (!formData.password || formData.password.length < 6) {
        setErrorMessage('Please set an account password of at least 6 characters.');
        return;
      }

      if (formData.password !== formData.confirmPassword) {
        setErrorMessage('Passwords do not match. Please verify your password confirmation.');
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const targetSeasonId = Number(selectedLeagueObj.seasonId || selectedLeagueObj.auctionId || formData.seasonId);
      await teamApi.publicRegisterFranchise({
        ...formData,
        seasonId: targetSeasonId,
        shortCode: formData.shortCode.trim().toUpperCase()
      });

      markFranchiseSeasonAsApplied(targetSeasonId);

      setSubmittedTeamSummary({
        teamName: formData.teamName,
        shortCode: formData.shortCode.trim().toUpperCase(),
        ownerName: formData.ownerName,
        ownerEmail: formData.ownerEmail,
        ownerPhone: formData.ownerPhone,
        homeCity: formData.homeCity || 'N/A',
        requestedPurse: formData.requestedPurse,
        leagueName: selectedLeagueObj.leagueName,
        seasonCode: selectedLeagueObj.seasonCode
      });

      setSuccessMessage(
        isUserLoggedIn
          ? 'Franchise application request has been sent to the administrator! Your request is waiting for review and auction approval.'
          : 'Franchise application submitted successfully! Your account credentials have been created. You can log into your Franchise Console once approved.'
      );
    } catch (err: any) {
      const errData = err.response?.data;
      const msg = (typeof errData === 'string' ? errData : errData?.message || errData?.title || err.message || '').toString();

      if (
        msg.toLowerCase().includes('already') ||
        msg.toLowerCase().includes('duplicate') ||
        msg.toLowerCase().includes('taken') ||
        msg.toLowerCase().includes('exists')
      ) {
        const targetSeasonId = Number(selectedLeagueObj?.seasonId || selectedLeagueObj?.auctionId);
        markFranchiseSeasonAsApplied(targetSeasonId);

        setAlreadyAppliedLeague(selectedLeagueObj);
        setAlreadyAppliedFranchise({
          seasonId: targetSeasonId,
          teamName: formData.teamName,
          shortCode: formData.shortCode.toUpperCase(),
          ownerName: formData.ownerName,
          ownerEmail: formData.ownerEmail,
          requestedPurse: formData.requestedPurse,
          status: 'Pending Review'
        });
        setIsAlreadyAppliedModalOpen(true);
        return;
      }

      setErrorMessage(msg || 'Failed to submit franchise application. Please verify details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter tournaments
  const filteredLeagues = leagues.filter((league) => {
    const matchesSearch = 
      (league.leagueName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (league.seasonCode || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (league.description || '').toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (eventFilter === 'all') return true;
    if (eventFilter === 'open') return league.status === 'RegistrationOpen';
    if (eventFilter === 'upcoming') return league.status === 'RegistrationUpcoming';
    if (eventFilter === 'closed') return league.status === 'RegistrationClosed' || league.status === 'Completed' || league.status === 'Finished';
    return true;
  });

  const activeModalTeam = squadModalTeams.find(t => t.id === selectedModalTeamId);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/" className="hover:text-white transition">Dashboard</Link>
            <span>/</span>
            <span className="text-blue-400 font-semibold">Franchise Portal</span>
            <span>/</span>
            <span className="text-slate-200">Tournament Franchise Registration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-amber-400" />
            <span>Tournaments & Franchise Registration</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Browse upcoming tournaments, inspect enrolled team squads, view purse caps, and apply for franchise squad ownership.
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
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Franchise Application Form</span>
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
          {isLoadingLeagues ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400">Loading tournaments and franchise slots...</p>
            </div>
          ) : filteredLeagues.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800 space-y-3">
              <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-white">No Tournaments Found</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No active or upcoming tournaments match your current filter. Check back soon for new franchise entry announcements!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLeagues.map((league) => {
                const isCompleted = league.status === 'Completed' || league.status === 'Finished';
                const isClosed = league.status === 'RegistrationClosed';
                const isUpcoming = league.status === 'RegistrationUpcoming';
                const isOpen = league.status === 'RegistrationOpen';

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

                const existingFranchise = getExistingFranchise(league);

                return (
                  <div
                    key={league.seasonId || league.auctionId}
                    className={`rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden group ${
                      existingFranchise
                        ? 'bg-gradient-to-b from-slate-900/90 to-slate-950/90 border-emerald-500/40 shadow-lg shadow-emerald-500/5'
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
                          {existingFranchise && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-[9px] font-mono flex items-center gap-1">
                              <Check className="w-3 h-3 text-emerald-400" />
                              APPLIED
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
                            {league.franchiseRegistrationFee > 0 
                              ? `₹${league.franchiseRegistrationFee.toLocaleString('en-IN')}` 
                              : league.registrationFee 
                              ? `₹${league.registrationFee}` 
                              : 'Free Entry'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card Action Buttons (Apply Button + My Team Squad Button) */}
                    <div className="p-4 bg-slate-950/80 border-t border-slate-800/80">
                      {existingFranchise ? (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenSquadModal(league)}
                            className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 hover:border-blue-500/50 text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-sm hover:shadow-blue-500/10"
                            title="Inspect My Team Squad and Roster"
                          >
                            <Users className="w-4 h-4 text-blue-400" />
                            <span>My Team Squad</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setAlreadyAppliedLeague(league);
                              setAlreadyAppliedFranchise(existingFranchise);
                              setIsAlreadyAppliedModalOpen(true);
                            }}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <span>Already Applied - View Details</span>
                          </button>
                        </div>
                      ) : isOpen ? (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenSquadModal(league)}
                            className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 hover:border-blue-500/50 text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-sm hover:shadow-blue-500/10"
                            title="Inspect Enrolled Team Squads"
                          >
                            <Users className="w-4 h-4 text-blue-400" />
                            <span>Inspect Squads</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenApplyModal(league)}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition cursor-pointer"
                          >
                            <span>Apply Now for Franchise Request</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenSquadModal(league)}
                            className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                            title="Inspect Enrolled Team Squads"
                          >
                            <Users className="w-4 h-4 text-blue-400" />
                            <span>Inspect Squads</span>
                          </button>

                          {isUpcoming ? (
                            <button
                              type="button"
                              disabled
                              className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed opacity-90"
                              title={`Franchise registration opens on ${league.registrationStartDate ? new Date(league.registrationStartDate).toLocaleDateString() : 'soon'}`}
                            >
                              <Clock className="w-3.5 h-3.5 text-amber-400" />
                              <span className="truncate">Starts {league.registrationStartDate ? new Date(league.registrationStartDate).toLocaleDateString() : 'Soon'}</span>
                            </button>
                          ) : isClosed ? (
                            <button
                              type="button"
                              disabled
                              className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900/80 border border-rose-950/60 text-slate-500 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed opacity-80"
                            >
                              <Lock className="w-3.5 h-3.5 text-rose-400/60" />
                              <span>Closed</span>
                            </button>
                          ) : (
                            <div className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-500 font-bold text-xs flex items-center justify-center gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                              <span>Concluded</span>
                            </div>
                          )}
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
      {/* SQUAD INSPECTION MODAL: MY TEAM SQUAD & ROSTER */}
      {/* ========================================================================= */}
      {isSquadModalOpen && selectedSquadLeague && (
        <Modal
          isOpen={isSquadModalOpen}
          onClose={() => setIsSquadModalOpen(false)}
          title={`Team Squad & Roster - ${selectedSquadLeague.leagueName}`}
          subtitle={`Inspect squad members and player allocations (${selectedSquadLeague.seasonCode || 'SEASON'})`}
          maxWidth="2xl"
        >
          <div className="space-y-5 animate-in fade-in">
            {/* Team Selection Tabs */}
            {squadModalTeams.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                {squadModalTeams.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectSquadTeam(t.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap border shrink-0 ${
                      selectedModalTeamId === t.id
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-900'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: t.primaryColor || '#F59E0B' }}
                    />
                    <span>{t.teamName}</span>
                    <span className="text-[10px] opacity-75 font-mono">({t.shortCode})</span>
                  </button>
                ))}
              </div>
            )}

            {/* Selected Team Financial & Squad Metrics Summary */}
            {activeModalTeam && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-bold">FRANCHISE</span>
                  <strong className="text-white text-sm font-sans">{activeModalTeam.teamName}</strong>
                  <span className="text-slate-400 text-[11px] block">Owner: {activeModalTeam.ownerName || 'N/A'}</span>
                </div>

                <div className="flex items-center gap-5">
                  <div>
                    <span className="text-slate-500 text-[10px] block">REMAINING PURSE</span>
                    <strong className="text-emerald-400 text-sm">{formatCurrency(activeModalTeam.currentPurse)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">SPENT AMOUNT</span>
                    <strong className="text-slate-300 text-sm">{formatCurrency(activeModalTeam.spentAmount || 0)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">SQUAD SIZE</span>
                    <strong className="text-amber-400 text-sm">{modalSquad.length}/{activeModalTeam.maxSquadSize || 25}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Squad Members List */}
            {isLoadingSquad ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-8 h-8 border-3 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mx-auto" />
                <p className="text-xs text-slate-400">Loading squad roster...</p>
              </div>
            ) : modalSquad.length === 0 ? (
              <div className="p-10 rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 text-center space-y-3">
                <Users className="w-10 h-10 text-slate-600 mx-auto" />
                <h4 className="text-sm font-bold text-white">No Players Signed Yet</h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {squadModalTeams.length === 0 
                    ? 'No teams registered yet for this tournament. Use "Apply Now" to register your franchise squad.' 
                    : 'Players will be added to this franchise squad during the live auction bidding session.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center justify-between">
                  <span>Signed Cricketers ({modalSquad.length})</span>
                  <span>✈️ Overseas: {modalSquad.filter(p => p.isOverseas).length}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1 scrollbar-thin">
                  {modalSquad.map((player) => (
                    <div
                      key={player.id || player.playerId}
                      className="p-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <img
                          src={player.profileImage || player.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80'}
                          alt={player.playerName}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80';
                          }}
                        />
                        <div className="overflow-hidden">
                          <div className="font-bold text-white flex items-center gap-1.5 truncate">
                            <span>{player.playerName}</span>
                            {player.isCaptain && <span className="px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 font-black text-[9px]">C</span>}
                            {player.isViceCaptain && <span className="px-1.5 py-0.2 rounded bg-slate-700 text-white font-black text-[9px]">VC</span>}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {formatPlayerType(player.playerType)} • {player.country || 'India'} {player.isOverseas && <span className="text-amber-400 font-bold">• (O)</span>}
                          </div>
                        </div>
                      </div>

                      <div className="text-right font-mono shrink-0">
                        <div className="font-bold text-amber-400 text-xs">{formatCurrency(player.boughtPrice || player.retentionPrice || 0)}</div>
                        <div className="text-[9px] text-slate-500">{player.isRetained ? 'Retained' : 'Auction Buy'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Modal Footer Actions */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsSquadModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition"
              >
                Close Squad Viewer
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsSquadModalOpen(false);
                  handleOpenApplyModal(selectedSquadLeague);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow transition flex items-center gap-1.5"
              >
                <span>Apply for this Tournament</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* CONFIRMATION MODAL: YES / NO DIRECT REQUEST TO ADMIN */}
      {/* ========================================================================= */}
      {isConfirmModalOpen && selectedLeagueForModal && (
        <Modal
          isOpen={isConfirmModalOpen}
          onClose={() => setIsConfirmModalOpen(false)}
          title={user ? "Directly Add Franchise Team to Tournament" : "Confirm Franchise Application Request"}
          subtitle={user ? "Your franchise team will be immediately enrolled and active in this tournament" : "Directly submit your franchise nomination to the tournament administrator"}
          maxWidth="lg"
        >
          <div className="space-y-5 animate-in fade-in">
            {/* Target Tournament Summary Pill */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-950 to-slate-900 border border-amber-500/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-amber-400 font-mono uppercase">TARGET TOURNAMENT</span>
                  <h4 className="text-base font-black text-white">{selectedLeagueForModal.leagueName}</h4>
                  <span className="text-xs text-slate-400 font-mono">Season Code: {selectedLeagueForModal.seasonCode || 'LEAGUE'}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Default Purse</span>
                <span className="text-sm font-black text-amber-400 font-mono">
                  {formatCurrency(selectedLeagueForModal.franchiseDefaultPurse || selectedLeagueForModal.defaultPurse || 1000000000)}
                </span>
              </div>
            </div>

            {/* Franchise Request Form Details */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3.5 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                <span className="text-slate-400 font-bold uppercase text-[10px] tracking-wider font-mono">
                  Franchise Nomination Details
                </span>
                {user && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-[10px] font-bold font-mono text-emerald-300 border border-emerald-500/30">
                    LOGGED IN: {user.username || user.fullName}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Franchise / Team Name *</label>
                  <input
                    type="text"
                    value={confirmDirectData.teamName}
                    onChange={(e) => setConfirmDirectData(prev => ({ ...prev, teamName: e.target.value }))}
                    placeholder="Enter team name"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Short Code (3-4 Letters) *</label>
                  <input
                    type="text"
                    value={confirmDirectData.shortCode}
                    onChange={(e) => setConfirmDirectData(prev => ({ ...prev, shortCode: e.target.value.toUpperCase() }))}
                    maxLength={4}
                    placeholder="Enter short code"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs uppercase focus:outline-none focus:border-amber-500 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Owner Full Name *</label>
                  <input
                    type="text"
                    value={confirmDirectData.ownerName}
                    onChange={(e) => setConfirmDirectData(prev => ({ ...prev, ownerName: e.target.value }))}
                    placeholder="Enter owner full name"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Owner Email Address *</label>
                  <input
                    type="email"
                    value={confirmDirectData.ownerEmail}
                    onChange={(e) => setConfirmDirectData(prev => ({ ...prev, ownerEmail: e.target.value }))}
                    placeholder="Enter owner email"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Contact Phone Number *</label>
                  <input
                    type="tel"
                    value={confirmDirectData.ownerPhone}
                    onChange={(e) => setConfirmDirectData(prev => ({ ...prev, ownerPhone: e.target.value }))}
                    placeholder="Enter phone number"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-[11px] mb-1 font-semibold">Home City / Region</label>
                  <input
                    type="text"
                    value={confirmDirectData.homeCity}
                    onChange={(e) => setConfirmDirectData(prev => ({ ...prev, homeCity: e.target.value }))}
                    placeholder="Enter home city / region"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* Direct Admin Request Confirmation Box */}
            <div className={`p-3.5 rounded-xl border flex items-start gap-3 text-xs ${user ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-blue-500/10 border-blue-500/30 text-blue-200'}`}>
              <HelpCircle className={`w-5 h-5 shrink-0 mt-0.5 ${user ? 'text-emerald-400' : 'text-blue-400'}`} />
              <div>
                <strong className="block text-white font-bold mb-0.5">
                  {user ? "Directly add your team to this tournament?" : "Ready to submit franchise request to Administrator?"}
                </strong>
                <span className={`text-[11px] ${user ? 'text-emerald-300/90' : 'text-blue-300/90'}`}>
                  {user 
                    ? `Clicking "Directly Add Team" will immediately register and activate your franchise into ${selectedLeagueForModal.leagueName}.`
                    : `Clicking "Send Request to Admin" will register your nomination for ${selectedLeagueForModal.leagueName} and alert the organizer for auction review.`
                  }
                </span>
              </div>
            </div>

            {/* Confirmation Action Buttons (YES / NO) */}
            <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsConfirmModalOpen(false);
                  setActiveTab('form');
                }}
                className="text-xs text-slate-400 hover:text-amber-400 font-semibold transition"
              >
                Need to add logo & colors? Open full form ↗
              </button>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setIsConfirmModalOpen(false)}
                  className="w-1/2 sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition flex items-center justify-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>No, Cancel</span>
                </button>

                <button
                  type="button"
                  onClick={handleConfirmDirectApplication}
                  disabled={isSubmitting}
                  className="w-1/2 sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>{user ? 'Adding Team...' : 'Sending Request...'}</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{user ? 'Yes, Directly Add My Team' : 'Yes, Send Request to Admin'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* ALREADY APPLIED FRANCHISE POP-UP MODAL (CLEAN POP-UP INSTEAD OF ALERT) */}
      {/* ========================================================================= */}
      {isAlreadyAppliedModalOpen && alreadyAppliedLeague && (
        <Modal
          isOpen={isAlreadyAppliedModalOpen}
          onClose={() => setIsAlreadyAppliedModalOpen(false)}
          title="Franchise Application Already Submitted"
          subtitle="Your franchise nomination is already registered for this tournament"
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
                  ● ACTIVE FRANCHISE
                </span>
              </div>
            </div>

            {/* Franchise Summary Details */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400 font-bold uppercase text-[10px]">FRANCHISE NOMINATION DETAILS</span>
                <span className="text-amber-400 text-[10px] font-bold">STATUS: PENDING REVIEW</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-slate-300">
                <div>
                  <span className="text-slate-500 text-[10px] block">TEAM NAME:</span>
                  <span className="font-bold text-white text-sm font-sans">{alreadyAppliedFranchise?.teamName || formData.teamName}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">SHORT CODE:</span>
                  <span className="font-bold text-amber-400 text-sm">{(alreadyAppliedFranchise?.shortCode || formData.shortCode || 'FRN').toUpperCase()}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">OWNER / MANAGER:</span>
                  <span className="font-semibold text-slate-200">{alreadyAppliedFranchise?.ownerName || user?.fullName || formData.ownerName}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">CONTACT EMAIL:</span>
                  <span className="font-semibold text-slate-200 truncate block">{alreadyAppliedFranchise?.ownerEmail || user?.email || formData.ownerEmail}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">REQUESTED PURSE:</span>
                  <span className="font-bold text-emerald-400">{formatCurrency(alreadyAppliedFranchise?.requestedPurse || formData.requestedPurse)}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">SUBMISSION:</span>
                  <span className="font-bold text-blue-400">Direct Portal Request</span>
                </div>
              </div>
            </div>

            {/* Explanation Note */}
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3 text-xs text-emerald-200">
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-white font-bold mb-0.5">Application is Confirmed in Database</strong>
                <span className="text-emerald-300/90 text-[11px]">
                  Your franchise nomination has been sent to the administrator for <strong>{alreadyAppliedLeague.leagueName}</strong>. You can inspect squads and manage your purse once approved.
                </span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsAlreadyAppliedModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition cursor-pointer"
              >
                Close
              </button>

              <Link
                to="/admin/seasons"
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>View Seasons & Tournaments</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* VIEW 2: FRANCHISE APPLICATION FORM */}
      {/* ========================================================================= */}
      {activeTab === 'form' && (
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Active Tournament Highlight Header */}
          <div className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
            isSelectedLeagueOpen
              ? 'bg-gradient-to-r from-amber-500/10 via-slate-900 to-blue-500/10 border-amber-500/30'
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
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <span className={`text-[10px] font-bold uppercase tracking-wider font-mono ${
                  isSelectedLeagueOpen ? 'text-amber-400' : selectedLeagueObj?.status === 'RegistrationClosed' ? 'text-rose-400' : 'text-amber-400'
                }`}>
                  Selected Tournament For Franchise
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

          {/* Success / Confirmation Page View */}
          {successMessage ? (
            <div className="p-8 sm:p-12 text-center bg-slate-900/90 border border-emerald-500/30 rounded-2xl space-y-6 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mx-auto shadow-lg shadow-emerald-500/10">
                <CheckCircle className="w-9 h-9" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-white">Franchise Application Submitted!</h2>
                <p className="text-slate-300 text-sm max-w-lg mx-auto mt-2">
                  {successMessage}
                </p>
              </div>

              {/* Submitted Details Confirmation Summary Card */}
              {submittedTeamSummary && (
                <div className="p-5 rounded-xl bg-slate-950/80 border border-slate-800 text-left max-w-lg mx-auto space-y-3 font-mono text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-slate-400 uppercase text-[10px] font-bold">APPLICATION DETAILS</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      PENDING REVIEW
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-slate-300">
                    <div>
                      <span className="text-slate-500 text-[10px] block">FRANCHISE NAME:</span>
                      <span className="font-bold text-white text-sm">{submittedTeamSummary.teamName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">SHORT CODE:</span>
                      <span className="font-bold text-amber-400 text-sm">{submittedTeamSummary.shortCode}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">TARGET LEAGUE:</span>
                      <span className="font-semibold text-slate-200">{submittedTeamSummary.leagueName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">REQUESTED PURSE:</span>
                      <span className="font-bold text-emerald-400">{formatCurrency(submittedTeamSummary.requestedPurse)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">OWNER / APPLICANT:</span>
                      <span className="font-semibold text-slate-200">{submittedTeamSummary.ownerName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">CONTACT EMAIL:</span>
                      <span className="font-semibold text-slate-200 truncate block">{submittedTeamSummary.ownerEmail}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setSuccessMessage(null);
                    setSubmittedTeamSummary(null);
                    setFormData(prev => ({
                      ...prev,
                      teamName: '',
                      shortCode: '',
                      applicationNotes: ''
                    }));
                    setActiveTab('events');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition"
                >
                  Explore Other Tournaments
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matchedLeague = leagues.find(l => (l.seasonId?.toString() === formData.seasonId || l.auctionId?.toString() === formData.seasonId)) || leagues[0];
                    if (matchedLeague) {
                      handleOpenSquadModal(matchedLeague);
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  <span>Inspect Team Squad & Rosters</span>
                </button>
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
                    <strong className="block text-sm text-rose-200 font-bold mb-0.5">Franchise Registration is Closed</strong>
                    <span>The registration deadline for <strong>{selectedLeagueObj.leagueName}</strong> ended on {selectedLeagueObj.registrationEndDate ? new Date(selectedLeagueObj.registrationEndDate).toLocaleDateString() : 'the scheduled date'}. New franchise requests cannot be submitted for this season.</span>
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
                  name="seasonId"
                  value={formData.seasonId}
                  onChange={(e) => {
                    const selId = e.target.value;
                    const selected = leagues.find((l: any) => (l.seasonId?.toString() === selId || l.auctionId?.toString() === selId));
                    setFormData(prev => ({
                      ...prev,
                      seasonId: selId,
                      requestedPurse: selected?.franchiseDefaultPurse || selected?.defaultPurse || 1000000000
                    }));
                  }}
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-amber-500 transition text-sm font-semibold"
                >
                  <option value="" disabled>-- Select Tournament --</option>
                  {leagues.map((l: any) => {
                    const isClosed = l.status === 'RegistrationClosed';
                    const isUpcoming = l.status === 'RegistrationUpcoming';
                    const isSelectable = l.status === 'RegistrationOpen';
                    const targetId = (l.seasonId || l.auctionId).toString();

                    return (
                      <option 
                        key={targetId} 
                        value={targetId}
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
                        {isSelectable ? '🟢 [Open]' : isClosed ? '🔴 [Closed]' : isUpcoming ? '🟡 [Upcoming]' : '⚪ [Concluded]'} {l.leagueName} ({l.seasonCode}) - Purse: {formatCurrency(l.franchiseDefaultPurse || l.defaultPurse || 1000000000)}
                      </option>
                    );
                  })}
                </select>

                {/* Selected League Financial Summary Card */}
                {selectedLeagueObj && (
                  <div className="mt-3 p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs font-mono">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-semibold uppercase text-[10px]">Tournament Financial Rules & Purse Cap</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {selectedLeagueObj.seasonCode}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <span className="text-slate-500 text-[10px] block">FRANCHISE ENTRY FEE:</span>
                        <span className="text-emerald-400 font-bold text-sm">
                          {selectedLeagueObj.franchiseRegistrationFee > 0
                            ? `₹${selectedLeagueObj.franchiseRegistrationFee.toLocaleString('en-IN')}`
                            : 'Free Entry'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[10px] block">DEFAULT PURSE BUDGET:</span>
                        <span className="text-amber-400 font-bold text-sm">
                          {formatCurrency(selectedLeagueObj.franchiseDefaultPurse || selectedLeagueObj.defaultPurse || 1000000000)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Franchise & Team Identity */}
              <div className="space-y-4 pt-2 border-t border-slate-800">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">1. Franchise & Team Identity</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Franchise / Team Name *</label>
                    <div className="relative">
                      <Building className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        name="teamName"
                        value={formData.teamName}
                        onChange={handleChange}
                        placeholder="Enter team name"
                        required
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Team Short Code (3-4 Letters) *</label>
                    <input
                      type="text"
                      name="shortCode"
                      value={formData.shortCode}
                      onChange={handleChange}
                      placeholder="Enter short code"
                      maxLength={4}
                      required
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white uppercase focus:outline-none focus:border-emerald-500 text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Home City / Region</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        name="homeCity"
                        value={formData.homeCity}
                        onChange={handleChange}
                        placeholder="Enter home city / region"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Primary Team Color</label>
                    <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
                      <input
                        type="color"
                        name="primaryColor"
                        value={formData.primaryColor}
                        onChange={handleChange}
                        className="w-7 h-7 rounded border-none bg-transparent cursor-pointer"
                      />
                      <span className="text-xs font-mono text-slate-300">{formData.primaryColor}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Secondary Color</label>
                    <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
                      <input
                        type="color"
                        name="secondaryColor"
                        value={formData.secondaryColor}
                        onChange={handleChange}
                        className="w-7 h-7 rounded border-none bg-transparent cursor-pointer"
                      />
                      <span className="text-xs font-mono text-slate-300">{formData.secondaryColor}</span>
                    </div>
                  </div>
                </div>

                {/* Logo Upload & URL */}
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-emerald-400" />
                      <span>Team Franchise Logo (Upload Image)</span>
                    </label>
                    {formData.logo && (
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, logo: '' }))}
                        className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div 
                      className="w-14 h-14 rounded-2xl border-2 border-slate-700 overflow-hidden shrink-0 flex items-center justify-center shadow-inner"
                      style={{ backgroundColor: formData.primaryColor || '#1E40AF' }}
                    >
                      {formData.logo ? (
                        <img 
                          src={formData.logo} 
                          alt="Logo Preview" 
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.target as any).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150'; }}
                        />
                      ) : (
                        <span className="font-extrabold text-white text-base">
                          {formData.shortCode || 'LOGO'}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Image</span>
                          <input
                            type="file"
                            accept="image/png, image/jpeg, image/webp, image/svg+xml"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = (uploadEvent) => {
                                  const result = uploadEvent.target?.result as string;
                                  setFormData((prev) => ({ ...prev, logo: result }));
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                        <span className="text-[11px] text-slate-400">or enter image URL</span>
                      </div>

                      <input
                        type="url"
                        name="logo"
                        value={formData.logo}
                        onChange={handleChange}
                        placeholder="https://example.com/logo.png"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Ownership & Contact Details */}
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">2. Ownership & Contact Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Owner Full Name *</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        name="ownerName"
                        value={formData.ownerName}
                        onChange={handleChange}
                        placeholder="Enter owner full name"
                        required
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Owner Email Address *</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        name="ownerEmail"
                        value={formData.ownerEmail}
                        onChange={handleChange}
                        placeholder="Enter owner email"
                        required
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Contact Phone / WhatsApp *</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="tel"
                        name="ownerPhone"
                        value={formData.ownerPhone}
                        onChange={handleChange}
                        placeholder="Enter phone number"
                        required
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Team Manager / Co-Owner Name</label>
                    <input
                      type="text"
                      name="managerName"
                      value={formData.managerName}
                      onChange={handleChange}
                      placeholder="Enter manager or co-owner name"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Financials & Requested Purse */}
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">3. Financials & Auction Budget</h4>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    Requested Purse Budget (₹)
                  </label>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="number"
                      name="requestedPurse"
                      value={formData.requestedPurse}
                      onChange={handleChange}
                      min="0"
                      step="any"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 text-xs font-mono"
                    />
                  </div>
                  <p className="text-[11px] text-amber-400 font-mono mt-1">
                    Requested Budget: {formatCurrency(formData.requestedPurse)}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    Additional Notes / Sponsor Information
                  </label>
                  <textarea
                    name="applicationNotes"
                    value={formData.applicationNotes}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Mention any sponsor details, past achievements, or special requests..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500 text-xs"
                  />
                </div>
              </div>

              {/* Manager Portal Login Account (If not logged in) */}
              {!isUserLoggedIn && (
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-4 pt-4 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-400 font-mono uppercase">
                      <Key className="w-4 h-4 text-amber-400" />
                      <span>Manager Account Password *</span>
                    </div>
                    <span className="text-[11px] text-slate-500">Used for Team Manager Login</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Set a password to log into your franchise console and participate in live bidding once approved.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Account Password *</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          value={formData.password}
                          onChange={handleChange}
                          placeholder="••••••••"
                          required
                          minLength={6}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-white focus:outline-none focus:border-amber-500 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-3 text-slate-400 hover:text-white"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">Confirm Password *</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          placeholder="••••••••"
                          required
                          minLength={6}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-amber-500 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting || !isSelectedLeagueOpen}
                className={`w-full py-3.5 rounded-xl font-bold text-sm shadow-lg transition flex items-center justify-center gap-2 ${
                  !isSelectedLeagueOpen
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-emerald-500/20 cursor-pointer'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    Submitting Application...
                  </>
                ) : !isSelectedLeagueOpen ? (
                  <>
                    <Lock className="w-4 h-4" /> Franchise Registration Unavailable for this League
                  </>
                ) : (
                  <>
                    <Trophy className="w-4 h-4" /> Submit Franchise Application
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
