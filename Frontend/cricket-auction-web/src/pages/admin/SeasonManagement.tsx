import React, { useState, useEffect, useMemo } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { DateInput } from '../../components/common/DateInput';
import { Season, SeasonStatus, Team, Auction, PlayerRegistration, RegistrationStatus, Player, PlayerCategory, PlayerType } from '../../types';
import { auctionApi } from '../../api/auctionApi';
import { teamApi } from '../../api/teamApi';
import { playerApi } from '../../api/playerApi';
import { formatDate, formatCurrency, formatPlayerType } from '../../utils/formatters';
import { 
  Plus, Calendar, Edit2, Trash2, CheckCircle, AlertCircle, 
  Clock, Coins, Shield, CheckCircle2, AlertTriangle, X, XCircle,
  Users, UserCheck, Eye, ArrowRight, ExternalLink, Sparkles, Filter, Check,
  Layers, ChevronRight, RefreshCw, Mail, Phone, Building, DollarSign, Search,
  Sliders, UserPlus, Image as ImageIcon, MapPin, Trophy
} from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';

interface SeasonFormState {
  name: string;
  code: string;
  description: string;
  startDate: string;
  endDate: string;
  registrationStartDate: string;
  registrationEndDate: string;
  franchiseRegistrationFee: number | string;
  franchiseDefaultPurse: number | string;
  status: SeasonStatus;
}

export const SeasonManagement: React.FC = () => {
  const { user, isSuperAdmin, isAdmin, isTeamManager, isViewer } = useAuth();
  const hasAdmin = isSuperAdmin || isAdmin;
  const [adminViewScope, setAdminViewScope] = useState<'all' | 'mine'>('all');

  const [seasons, setSeasons] = useState<Season[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [activeLeagues, setActiveLeagues] = useState<any[]>([]);
  const [categories, setCategories] = useState<PlayerCategory[]>([]);
  const [allMasterPlayers, setAllMasterPlayers] = useState<Player[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSeason, setEditingSeason] = useState<Season | null>(null);
  // Custom Confirmation Dialog State
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    confirmVariant?: 'danger' | 'warning' | 'primary';
    onConfirm: () => Promise<void> | void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  
  // ==========================================
  // In-Page Tournament Season Hub Modal State
  // ==========================================
  const [selectedSeasonForHub, setSelectedSeasonForHub] = useState<Season | null>(null);
  const [hubTab, setHubTab] = useState<'franchises' | 'players'>('franchises');
  const [hubRegistrations, setHubRegistrations] = useState<PlayerRegistration[]>([]);
  const [isLoadingHub, setIsLoadingHub] = useState(false);
  const [hubSearchTerm, setHubSearchTerm] = useState('');
  const [hubPlayerStatusFilter, setHubPlayerStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const isPendingStatus = (status: any) =>
    status === RegistrationStatus.Pending || Number(status) === 1 || String(status).toLowerCase() === 'pending';
  const isApprovedStatus = (status: any) =>
    status === RegistrationStatus.Approved || Number(status) === 2 || String(status).toLowerCase() === 'approved';
  const isRejectedStatus = (status: any) =>
    status === RegistrationStatus.Rejected || Number(status) === 3 || String(status).toLowerCase() === 'rejected';

  // Player multi-selection for tournament list
  const [selectedRegIds, setSelectedRegIds] = useState<number[]>([]);

  // Bulk Register Modal State (for enrolling unassigned talent pool players)
  const [isBulkRegisterModalOpen, setIsBulkRegisterModalOpen] = useState(false);
  const [bulkSelectedPlayerIds, setBulkSelectedPlayerIds] = useState<number[]>([]);
  const [bulkCategoryId, setBulkCategoryId] = useState<number>(1);
  const [bulkBasePrice, setBulkBasePrice] = useState<number>(5000000);
  const [bulkSearchTerm, setBulkSearchTerm] = useState('');

  // Hub Sub-Modals
  const [isAddTeamModalOpen, setIsAddTeamModalOpen] = useState(false);
  const [isAddExistingTeamModalOpen, setIsAddExistingTeamModalOpen] = useState(false);
  const [selectedExistingTeamIds, setSelectedExistingTeamIds] = useState<number[]>([]);
  const [existingTeamSearchTerm, setExistingTeamSearchTerm] = useState('');
  const [customPurseForExisting, setCustomPurseForExisting] = useState<number | string>('');
  const [isEnrollingExistingTeams, setIsEnrollingExistingTeams] = useState(false);
  const [editingTeamInHub, setEditingTeamInHub] = useState<Team | null>(null);
  const [adjustingTeamInHub, setAdjustingTeamInHub] = useState<Team | null>(null);
  const [isRegisterPlayerModalOpen, setIsRegisterPlayerModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isApproveTeamModalOpen, setIsApproveTeamModalOpen] = useState(false);
  const [teamToApprove, setTeamToApprove] = useState<Team | null>(null);

  // Franchise Form State
  const [teamFormData, setTeamFormData] = useState({
    teamName: '',
    shortCode: '',
    logo: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150',
    primaryColor: '#1E40AF',
    secondaryColor: '#2563eb',
    ownerName: '',
    managerName: '',
    homeCity: '',
    initialPurse: 1000000000,
    currentPurse: 1000000000,
    maxSquadSize: 25,
    minSquadSize: 18,
    maxForeignPlayers: 8,
    minDomesticPlayers: 10,
    status: true
  });

  // Purse Adjust State
  const [purseAdjustData, setPurseAdjustData] = useState({
    amount: 10000000,
    transactionType: 6, // Adjustment
    description: 'Purse adjustment'
  });

  // Team Approve State
  const [teamApproveData, setTeamApproveData] = useState({
    approvedPurse: 1000000000,
    maxSquadSize: 25,
    minSquadSize: 18,
    maxForeignPlayers: 8,
    isApproved: true
  });

  // Register Player State
  const [playerRegisterData, setPlayerRegisterData] = useState({
    playerId: 0,
    categoryId: 1,
    basePrice: 5000000,
    jerseyNumber: ''
  });
  const [singlePlayerSearchTerm, setSinglePlayerSearchTerm] = useState('');

  const filteredMasterPlayers = useMemo(() => {
    if (!singlePlayerSearchTerm.trim()) return allMasterPlayers;
    const term = singlePlayerSearchTerm.trim().toLowerCase();
    return allMasterPlayers.filter(p =>
      (p.displayName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Player').toLowerCase().includes(term) ||
      (p.country || '').toLowerCase().includes(term) ||
      (formatPlayerType(p.playerType) || '').toLowerCase().includes(term)
    );
  }, [allMasterPlayers, singlePlayerSearchTerm]);

  useEffect(() => {
    if (filteredMasterPlayers.length > 0 && !filteredMasterPlayers.some(p => p.id === playerRegisterData.playerId)) {
      setPlayerRegisterData(prev => ({ ...prev, playerId: filteredMasterPlayers[0].id }));
    }
  }, [filteredMasterPlayers]);

  // Edit Player Registration State (Change Base Price, Tier, Set Number)
  const [isEditRegModalOpen, setIsEditRegModalOpen] = useState(false);
  const [editingRegInHub, setEditingRegInHub] = useState<PlayerRegistration | null>(null);
  const [editRegFormData, setEditRegFormData] = useState({
    categoryId: 1,
    basePrice: 5000000,
    setNumber: 1
  });

  // Bulk Update Base Price Modal State
  const [isBulkPriceModalOpen, setIsBulkPriceModalOpen] = useState(false);
  const [bulkPriceTargetScope, setBulkPriceTargetScope] = useState<'selected' | 'all' | 'pending' | 'approved'>('selected');
  const [bulkPriceCategoryId, setBulkPriceCategoryId] = useState<number | 'keep'>('keep');
  const [bulkUpdateBasePrice, setBulkUpdateBasePrice] = useState<number>(20000);
  const [bulkPriceSetNumber, setBulkPriceSetNumber] = useState<number | 'keep'>('keep');
  const [bulkPriceAutoApprove, setBulkPriceAutoApprove] = useState<boolean>(true);
  
  const [formData, setFormData] = useState<SeasonFormState>({
    name: '',
    code: '',
    description: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    registrationStartDate: new Date().toISOString().split('T')[0],
    registrationEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    franchiseRegistrationFee: 0,
    franchiseDefaultPurse: 1000000000,
    status: SeasonStatus.Active
  });

  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const ensureMasterPlayersLoaded = async () => {
    if (allMasterPlayers.length > 0) return allMasterPlayers;
    try {
      const playersData = await playerApi.getPlayers({ pageSize: 1000 });
      const items = Array.isArray(playersData?.items) ? playersData.items : [];
      setAllMasterPlayers(items);
      return items;
    } catch (e) {
      console.error('Failed to load master players:', e);
      return [];
    }
  };

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [seasonsData, teamsData, auctionsData, leaguesData, catsData] = await Promise.all([
        auctionApi.getSeasons(),
        teamApi.getTeams(),
        auctionApi.getAuctions(),
        playerApi.getActiveLeagues(),
        playerApi.getCategories()
      ]);
      setSeasons(Array.isArray(seasonsData) ? seasonsData : []);
      setTeams(Array.isArray(teamsData) ? teamsData : []);
      setAuctions(Array.isArray(auctionsData) ? auctionsData : []);
      setActiveLeagues(Array.isArray(leaguesData) ? leaguesData : []);
      setCategories(Array.isArray(catsData) ? catsData : []);
    } catch (e) {
      console.error(e);
      setSeasons([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
    if (selectedSeasonForHub) {
      loadHubData(selectedSeasonForHub);
    }
  }, [selectedSeasonForHub]);

  const loadHubData = async (season: Season) => {
    setIsLoadingHub(true);
    try {
      let currentAuctions = auctions;
      if (!currentAuctions || currentAuctions.length === 0) {
        const auctionsData = await auctionApi.getAuctions();
        currentAuctions = Array.isArray(auctionsData) ? auctionsData : [];
        setAuctions(currentAuctions);
      }
      let seasonAuction = currentAuctions.find(a => a.seasonId === season.id);
      if (!seasonAuction) {
        const auctionsData = await auctionApi.getAuctions();
        currentAuctions = Array.isArray(auctionsData) ? auctionsData : [];
        setAuctions(currentAuctions);
        seasonAuction = currentAuctions.find(a => a.seasonId === season.id);
      }

      if (seasonAuction) {
        const regs = await playerApi.getRegistrations(seasonAuction.id);
        setHubRegistrations(Array.isArray(regs) ? regs : []);
      } else {
        setHubRegistrations([]);
      }
    } catch (err) {
      console.error('Failed to load hub registrations', err);
      setHubRegistrations([]);
    } finally {
      setIsLoadingHub(false);
    }
  };

  const openSeasonHub = (season: Season, tab: 'franchises' | 'players' = 'franchises') => {
    setSelectedSeasonForHub(season);
    setHubTab(tab);
    setHubSearchTerm('');
    setHubPlayerStatusFilter('all');
    setSelectedRegIds([]);
  };

  const unregisteredMasterPlayers = React.useMemo(() => {
    const registeredPlayerIdSet = new Set(hubRegistrations.map(r => r.playerId));
    return allMasterPlayers.filter(p => !registeredPlayerIdSet.has(p.id));
  }, [allMasterPlayers, hubRegistrations]);

  const unenrolledExistingTeams = React.useMemo(() => {
    if (!selectedSeasonForHub) return [];
    const enrolledCodes = new Set(
      teams.filter(t => t.seasonId === selectedSeasonForHub.id).map(t => (t.shortCode || '').toUpperCase().trim())
    );
    const enrolledNames = new Set(
      teams.filter(t => t.seasonId === selectedSeasonForHub.id).map(t => (t.teamName || '').toLowerCase().trim())
    );

    // Extract unique master franchises from other seasons
    const uniqueMap = new Map<string, Team>();
    teams.forEach(t => {
      const code = (t.shortCode || '').toUpperCase().trim();
      const name = (t.teamName || '').toLowerCase().trim();
      if (!code && !name) return;
      if (enrolledCodes.has(code) || enrolledNames.has(name)) return;
      const key = code || name;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, t);
      }
    });

    return Array.from(uniqueMap.values());
  }, [teams, selectedSeasonForHub]);

  const filteredUnenrolledTeams = React.useMemo(() => {
    if (!existingTeamSearchTerm.trim()) return unenrolledExistingTeams;
    const term = existingTeamSearchTerm.toLowerCase().trim();
    return unenrolledExistingTeams.filter(t =>
      (t.teamName || '').toLowerCase().includes(term) ||
      (t.shortCode || '').toLowerCase().includes(term) ||
      (t.ownerName || '').toLowerCase().includes(term) ||
      (t.homeCity || '').toLowerCase().includes(term)
    );
  }, [unenrolledExistingTeams, existingTeamSearchTerm]);

  // ==========================================
  // Franchise Management Handlers in Hub
  // ==========================================
  const handleEnrollExistingTeams = async (teamsToEnroll: Team[]) => {
    if (!selectedSeasonForHub || teamsToEnroll.length === 0) return;
    try {
      setIsEnrollingExistingTeams(true);
      const defaultPurse = customPurseForExisting && Number(customPurseForExisting) > 0
        ? Number(customPurseForExisting)
        : (selectedSeasonForHub.franchiseDefaultPurse || 1000000000);

      let successCount = 0;
      const errors: string[] = [];

      for (const t of teamsToEnroll) {
        try {
          await teamApi.createTeam({
            seasonId: selectedSeasonForHub.id,
            teamName: t.teamName,
            shortCode: t.shortCode,
            logo: t.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150',
            primaryColor: t.primaryColor || '#1E40AF',
            secondaryColor: t.secondaryColor || '#2563eb',
            ownerName: t.ownerName || user?.fullName || user?.username || 'Franchise Owner',
            managerName: t.managerName || '',
            homeCity: t.homeCity || '',
            initialPurse: defaultPurse,
            currentPurse: defaultPurse,
            maxSquadSize: t.maxSquadSize || 25,
            minSquadSize: t.minSquadSize || 18,
            maxForeignPlayers: t.maxForeignPlayers || 8,
            minDomesticPlayers: t.minDomesticPlayers || 10,
            status: true
          });
          successCount++;
        } catch (err: any) {
          errors.push(`${t.teamName}: ${err.response?.data?.message || err.message}`);
        }
      }

      if (successCount > 0) {
        setActionSuccess(`✅ Successfully enrolled ${successCount} franchise(s) into ${selectedSeasonForHub.name}!`);
        setIsAddExistingTeamModalOpen(false);
        setSelectedExistingTeamIds([]);
        await fetchAllData();
      }
      if (errors.length > 0) {
        setActionError(`Some franchises could not be added: ${errors.join(', ')}`);
      }
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to enroll existing franchises.');
    } finally {
      setIsEnrollingExistingTeams(false);
    }
  };

  const handleOpenAddTeamInHub = () => {
    if (!selectedSeasonForHub) return;
    setEditingTeamInHub(null);
    setTeamFormData({
      teamName: '',
      shortCode: '',
      logo: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150',
      primaryColor: '#1E40AF',
      secondaryColor: '#2563eb',
      ownerName: '',
      managerName: '',
      homeCity: '',
      initialPurse: selectedSeasonForHub.franchiseDefaultPurse || 1000000000,
      currentPurse: selectedSeasonForHub.franchiseDefaultPurse || 1000000000,
      maxSquadSize: 25,
      minSquadSize: 18,
      maxForeignPlayers: 8,
      minDomesticPlayers: 10,
      status: true
    });
    setIsAddTeamModalOpen(true);
  };

  const handleOpenEditTeamInHub = (team: Team) => {
    setEditingTeamInHub(team);
    setTeamFormData({
      teamName: team.teamName,
      shortCode: team.shortCode,
      logo: team.logo || '',
      primaryColor: team.primaryColor || '#1E40AF',
      secondaryColor: team.secondaryColor || '#2563eb',
      ownerName: team.ownerName || '',
      managerName: team.managerName || '',
      homeCity: team.homeCity || '',
      initialPurse: team.initialPurse,
      currentPurse: team.currentPurse,
      maxSquadSize: team.maxSquadSize,
      minSquadSize: team.minSquadSize,
      maxForeignPlayers: team.maxForeignPlayers,
      minDomesticPlayers: team.minDomesticPlayers,
      status: team.status
    });
    setIsAddTeamModalOpen(true);
  };

  const handleSaveTeamInHub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeasonForHub) return;
    try {
      setIsSubmitting(true);
      if (editingTeamInHub) {
        await teamApi.updateTeam(editingTeamInHub.id, {
          ...teamFormData,
          seasonId: selectedSeasonForHub.id
        });
        setActionSuccess(`✅ Franchise '${teamFormData.teamName}' updated successfully!`);
      } else {
        await teamApi.createTeam({
          ...teamFormData,
          seasonId: selectedSeasonForHub.id
        });
        setActionSuccess(`✅ Franchise '${teamFormData.teamName}' created successfully!`);
      }
      setIsAddTeamModalOpen(false);
      await fetchAllData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to save franchise.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenApproveModal = (team: Team) => {
    setTeamToApprove(team);
    setTeamApproveData({
      approvedPurse: team.initialPurse || selectedSeasonForHub?.franchiseDefaultPurse || 1000000000,
      maxSquadSize: team.maxSquadSize || 25,
      minSquadSize: team.minSquadSize || 18,
      maxForeignPlayers: team.maxForeignPlayers || 8,
      isApproved: true
    });
    setIsApproveTeamModalOpen(true);
  };

  const handleConfirmApproveFranchise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamToApprove) return;
    try {
      setIsSubmitting(true);
      await teamApi.approveFranchise(teamToApprove.id, teamApproveData);
      setActionSuccess(`✅ Franchise '${teamToApprove.teamName}' approved with purse of ${formatCurrency(teamApproveData.approvedPurse)}!`);
      setIsApproveTeamModalOpen(false);
      setTeamToApprove(null);
      await fetchAllData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to approve franchise.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectFranchiseInHub = (team: Team) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Reject Franchise Application',
      message: `Are you sure you want to reject franchise application for '${team.teamName}'?`,
      confirmText: 'Reject Franchise',
      cancelText: 'Cancel',
      confirmVariant: 'danger',
      onConfirm: async () => {
        try {
          setIsSubmitting(true);
          await teamApi.deleteTeam(team.id);
          setActionSuccess(`Franchise application for '${team.teamName}' was rejected.`);
          await fetchAllData();
        } catch (err: any) {
          setActionError(err.response?.data?.message || err.message || 'Failed to reject franchise.');
        } finally {
          setIsSubmitting(false);
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleRevertFranchiseToPending = (team: Team) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Move to Pending Requests',
      message: `Move '${team.teamName}' back to Pending Requests awaiting approval?`,
      confirmText: 'Move to Pending',
      cancelText: 'Cancel',
      confirmVariant: 'warning',
      onConfirm: async () => {
        try {
          setIsSubmitting(true);
          await teamApi.approveFranchise(team.id, {
            isApproved: false,
            approvedPurse: team.initialPurse,
            maxSquadSize: team.maxSquadSize || 25,
            minSquadSize: team.minSquadSize || 18,
            maxForeignPlayers: team.maxForeignPlayers || 8
          });
          setActionSuccess(`Franchise '${team.teamName}' moved to Pending Requests.`);
          await fetchAllData();
        } catch (err: any) {
          setActionError(err.response?.data?.message || err.message || 'Failed to update franchise status.');
        } finally {
          setIsSubmitting(false);
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleOpenAdjustPurse = (team: Team) => {
    setAdjustingTeamInHub(team);
    setPurseAdjustData({
      amount: 10000000,
      transactionType: 6,
      description: `Administrative purse adjustment for ${team.teamName}`
    });
    setIsAdjustModalOpen(true);
  };

  const handleSavePurseAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingTeamInHub) return;
    try {
      setIsSubmitting(true);
      await teamApi.adjustPurse(adjustingTeamInHub.id, purseAdjustData);
      setActionSuccess(`Purse adjusted for ${adjustingTeamInHub.teamName} by ${formatCurrency(purseAdjustData.amount)}.`);
      setIsAdjustModalOpen(false);
      setAdjustingTeamInHub(null);
      await fetchAllData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to adjust purse.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // Player Management Handlers in Hub
  // ==========================================
  const handleOpenRegisterPlayerModal = async () => {
    const players = await ensureMasterPlayersLoaded();
    setSinglePlayerSearchTerm('');
    if (players.length > 0) {
      setPlayerRegisterData({
        playerId: players[0].id,
        categoryId: categories[0]?.id || 1,
        basePrice: categories[0]?.defaultBasePrice || 5000000,
        jerseyNumber: ''
      });
    }
    setIsRegisterPlayerModalOpen(true);
  };

  const handleRegisterPlayerInHub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeasonForHub || !playerRegisterData.playerId) return;
    const seasonAuction = auctions.find(a => a.seasonId === selectedSeasonForHub.id);
    if (!seasonAuction) {
      setActionError('Auction not found for this tournament season.');
      return;
    }

    try {
      setIsSubmitting(true);
      await playerApi.registerPlayer({
        auctionId: seasonAuction.id,
        playerId: playerRegisterData.playerId,
        categoryId: playerRegisterData.categoryId,
        basePrice: playerRegisterData.basePrice,
        customBasePrice: playerRegisterData.basePrice,
        jerseyNumber: playerRegisterData.jerseyNumber ? Number(playerRegisterData.jerseyNumber) : undefined
      });
      setActionSuccess('✅ Player base price & registration updated in tournament auction pool!');
      setIsRegisterPlayerModalOpen(false);
      await loadHubData(selectedSeasonForHub);
      await fetchAllData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to register/update player.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEditRegInHub = (reg: PlayerRegistration) => {
    setEditingRegInHub(reg);
    setEditRegFormData({
      categoryId: reg.categoryId || (categories[0]?.id || 1),
      basePrice: reg.basePrice || 5000000,
      setNumber: reg.setNumber || 1
    });
    setIsEditRegModalOpen(true);
  };

  const handleSaveEditRegInHub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRegInHub) return;

    try {
      setIsSubmitting(true);
      const matchedCat = categories.find(c => c.id === editRegFormData.categoryId);
      // Optimistic update
      setHubRegistrations(prev =>
        prev.map(r =>
          r.id === editingRegInHub.id
            ? {
                ...r,
                categoryId: editRegFormData.categoryId,
                categoryName: matchedCat?.name || r.categoryName,
                basePrice: editRegFormData.basePrice,
                setNumber: editRegFormData.setNumber,
                registrationStatus: RegistrationStatus.Approved
              }
            : r
        )
      );

      await playerApi.approveRegistration({
        registrationId: editingRegInHub.id,
        isApproved: true,
        categoryId: editRegFormData.categoryId,
        finalBasePrice: editRegFormData.basePrice,
        basePrice: editRegFormData.basePrice,
        setNumber: editRegFormData.setNumber
      });

      setActionSuccess(`✅ Base price for ${editingRegInHub.playerName} updated to ${formatCurrency(editRegFormData.basePrice)}!`);
      setIsEditRegModalOpen(false);
      setEditingRegInHub(null);
      if (selectedSeasonForHub) await loadHubData(selectedSeasonForHub);
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to update player base price.');
      if (selectedSeasonForHub) await loadHubData(selectedSeasonForHub);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenBulkPriceModal = (defaultScope: 'selected' | 'all' | 'pending' | 'approved' = 'selected') => {
    if (defaultScope === 'selected' && selectedRegIds.length === 0) {
      setBulkPriceTargetScope('all');
    } else {
      setBulkPriceTargetScope(defaultScope);
    }
    setBulkPriceCategoryId('keep');
    setBulkUpdateBasePrice(categories[0]?.defaultBasePrice || 5000000);
    setBulkPriceSetNumber('keep');
    setBulkPriceAutoApprove(true);
    setIsBulkPriceModalOpen(true);
  };

  const handleExecuteBulkPriceUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeasonForHub) return;
    const seasonAuction = auctions.find(a => a.seasonId === selectedSeasonForHub.id);
    if (!seasonAuction) {
      setActionError('Auction not found for this tournament.');
      return;
    }

    let targetRegIds: number[] = [];
    if (bulkPriceTargetScope === 'selected') {
      targetRegIds = selectedRegIds;
    } else if (bulkPriceTargetScope === 'pending') {
      targetRegIds = hubRegistrations.filter(r => isPendingStatus(r.registrationStatus)).map(r => r.id);
    } else if (bulkPriceTargetScope === 'approved') {
      targetRegIds = hubRegistrations.filter(r => isApprovedStatus(r.registrationStatus)).map(r => r.id);
    } else {
      targetRegIds = hubRegistrations.map(r => r.id);
    }

    if (targetRegIds.length === 0) {
      setActionError('No players match the chosen scope to update.');
      return;
    }

    try {
      setIsSubmitting(true);
      const catId = bulkPriceCategoryId === 'keep' ? undefined : Number(bulkPriceCategoryId);
      const setNum = bulkPriceSetNumber === 'keep' ? undefined : Number(bulkPriceSetNumber);
      const matchedCat = catId ? categories.find(c => c.id === catId) : undefined;

      // Optimistic update
      setHubRegistrations(prev =>
        prev.map(r => {
          if (!targetRegIds.includes(r.id)) return r;
          return {
            ...r,
            basePrice: bulkUpdateBasePrice,
            categoryId: catId || r.categoryId,
            categoryName: matchedCat?.name || r.categoryName,
            setNumber: setNum || r.setNumber,
            registrationStatus: bulkPriceAutoApprove ? RegistrationStatus.Approved : r.registrationStatus
          };
        })
      );

      await playerApi.bulkUpdateRegistrations({
        registrationIds: targetRegIds,
        auctionId: seasonAuction.id,
        categoryId: catId,
        basePrice: bulkUpdateBasePrice,
        customBasePrice: bulkUpdateBasePrice,
        setNumber: setNum,
        isApproved: bulkPriceAutoApprove ? true : undefined
      });

      setActionSuccess(`✅ Bulk updated base price to ${formatCurrency(bulkUpdateBasePrice)} for ${targetRegIds.length} players!`);
      setIsBulkPriceModalOpen(false);
      setSelectedRegIds([]);
      if (selectedSeasonForHub) await loadHubData(selectedSeasonForHub);
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to bulk update player prices.');
      if (selectedSeasonForHub) await loadHubData(selectedSeasonForHub);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleSelectReg = (regId: number) => {
    setSelectedRegIds(prev => 
      prev.includes(regId) ? prev.filter(id => id !== regId) : [...prev, regId]
    );
  };

  const handleSelectAllFilteredRegs = (regs: PlayerRegistration[]) => {
    if (selectedRegIds.length === regs.length && regs.length > 0) {
      setSelectedRegIds([]);
    } else {
      setSelectedRegIds(regs.map(r => r.id));
    }
  };

  const handleBulkApproveSelectedInHub = async () => {
    if (selectedRegIds.length === 0) return;
    try {
      setIsLoadingHub(true);
      // Instant optimistic UI update
      setHubRegistrations(prev =>
        prev.map(r => selectedRegIds.includes(r.id) ? { ...r, registrationStatus: RegistrationStatus.Approved } : r)
      );
      await Promise.all(selectedRegIds.map(id => playerApi.approveRegistration({ registrationId: id, isApproved: true })));
      setActionSuccess(`✅ Approved ${selectedRegIds.length} players into the tournament auction pool!`);
      setSelectedRegIds([]);
      if (selectedSeasonForHub) await loadHubData(selectedSeasonForHub);
      await fetchAllData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to approve selected players.');
      if (selectedSeasonForHub) await loadHubData(selectedSeasonForHub);
    } finally {
      setIsLoadingHub(false);
    }
  };

  const handleBulkRejectSelectedInHub = () => {
    if (selectedRegIds.length === 0) return;
    setConfirmDialog({
      isOpen: true,
      title: 'Reject Player Nominations',
      message: `Are you sure you want to reject ${selectedRegIds.length} player nomination${selectedRegIds.length === 1 ? '' : 's'}?`,
      confirmText: 'Reject Nominations',
      cancelText: 'Cancel',
      confirmVariant: 'danger',
      onConfirm: async () => {
        try {
          setIsLoadingHub(true);
          setHubRegistrations(prev =>
            prev.map(r => selectedRegIds.includes(r.id) ? { ...r, registrationStatus: RegistrationStatus.Rejected } : r)
          );
          await Promise.all(selectedRegIds.map(id => playerApi.approveRegistration({ registrationId: id, isApproved: false })));
          setActionSuccess(`Rejected ${selectedRegIds.length} player nominations.`);
          setSelectedRegIds([]);
          if (selectedSeasonForHub) await loadHubData(selectedSeasonForHub);
          await fetchAllData();
        } catch (err: any) {
          setActionError(err.response?.data?.message || err.message || 'Failed to reject selected players.');
        } finally {
          setIsLoadingHub(false);
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleBulkApproveAllPendingInHub = async (pendingRegs: PlayerRegistration[]) => {
    if (pendingRegs.length === 0) return;
    try {
      setIsLoadingHub(true);
      const pendingIds = pendingRegs.map(r => r.id);
      // Instant optimistic UI update
      setHubRegistrations(prev =>
        prev.map(r => pendingIds.includes(r.id) ? { ...r, registrationStatus: RegistrationStatus.Approved } : r)
      );
      await Promise.all(pendingRegs.map(r => playerApi.approveRegistration({ registrationId: r.id, isApproved: true })));
      setActionSuccess(`✅ Approved all ${pendingRegs.length} pending players into the auction pool!`);
      setSelectedRegIds([]);
      if (selectedSeasonForHub) await loadHubData(selectedSeasonForHub);
      await fetchAllData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to bulk approve pending players.');
      if (selectedSeasonForHub) await loadHubData(selectedSeasonForHub);
    } finally {
      setIsLoadingHub(false);
    }
  };

  const handleOpenBulkRegisterModal = async () => {
    const players = await ensureMasterPlayersLoaded();
    if (categories.length > 0) {
      setBulkCategoryId(categories[0].id);
      setBulkBasePrice(categories[0].defaultBasePrice || 5000000);
    }
    const registeredPlayerIdSet = new Set(hubRegistrations.map(r => r.playerId));
    const unregistered = players.filter(p => !registeredPlayerIdSet.has(p.id));
    setBulkSelectedPlayerIds(unregistered.map(p => p.id));
    setBulkSearchTerm('');
    setIsBulkRegisterModalOpen(true);
  };

  const handleExecuteBulkRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeasonForHub || bulkSelectedPlayerIds.length === 0) return;
    const seasonAuction = auctions.find(a => a.seasonId === selectedSeasonForHub.id);
    if (!seasonAuction) {
      setActionError('Auction not found for this tournament season.');
      return;
    }

    try {
      setIsSubmitting(true);
      await playerApi.bulkRegisterPlayers(seasonAuction.id, bulkSelectedPlayerIds, bulkCategoryId, bulkBasePrice);
      setActionSuccess(`✅ Successfully enrolled ${bulkSelectedPlayerIds.length} players into ${selectedSeasonForHub.name}!`);
      setIsBulkRegisterModalOpen(false);
      setBulkSelectedPlayerIds([]);
      await loadHubData(selectedSeasonForHub);
      await fetchAllData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to bulk register players.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprovePlayerInHub = async (regId: number) => {
    try {
      // Instant optimistic UI update so player immediately reflects Approved status
      setHubRegistrations(prev =>
        prev.map(r => r.id === regId ? { ...r, registrationStatus: RegistrationStatus.Approved } : r)
      );
      await playerApi.approveRegistration({
        registrationId: regId,
        isApproved: true
      });
      setActionSuccess('✅ Player nomination approved into auction pool!');
      if (selectedSeasonForHub) {
        await loadHubData(selectedSeasonForHub);
      }
      await fetchAllData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to approve player.');
      if (selectedSeasonForHub) {
        await loadHubData(selectedSeasonForHub);
      }
    }
  };

  const handleRejectPlayerInHub = async (regId: number) => {
    try {
      // Instant optimistic UI update so player immediately reflects Rejected status
      setHubRegistrations(prev =>
        prev.map(r => r.id === regId ? { ...r, registrationStatus: RegistrationStatus.Rejected } : r)
      );
      await playerApi.approveRegistration({
        registrationId: regId,
        isApproved: false
      });
      setActionSuccess('Player nomination rejected.');
      if (selectedSeasonForHub) {
        await loadHubData(selectedSeasonForHub);
      }
      await fetchAllData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || err.message || 'Failed to reject player.');
      if (selectedSeasonForHub) {
        await loadHubData(selectedSeasonForHub);
      }
    }
  };

  // ==========================================
  // Season CRUD Handlers
  // ==========================================
  const handleOpenCreate = () => {
    setEditingSeason(null);
    setValidationErrors([]);
    setFormData({
      name: '',
      code: '',
      description: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      registrationStartDate: new Date().toISOString().split('T')[0],
      registrationEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      franchiseRegistrationFee: 0,
      franchiseDefaultPurse: 1000000000,
      status: SeasonStatus.Active
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (season: Season) => {
    setEditingSeason(season);
    setValidationErrors([]);
    setFormData({
      name: season.name || '',
      code: season.code || '',
      description: season.description || '',
      startDate: season.startDate ? season.startDate.split('T')[0] : new Date().toISOString().split('T')[0],
      endDate: season.endDate ? season.endDate.split('T')[0] : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      registrationStartDate: season.registrationStartDate ? season.registrationStartDate.split('T')[0] : '',
      registrationEndDate: season.registrationEndDate ? season.registrationEndDate.split('T')[0] : '',
      franchiseRegistrationFee: season.franchiseRegistrationFee !== undefined && season.franchiseRegistrationFee !== null ? season.franchiseRegistrationFee : 0,
      franchiseDefaultPurse: season.franchiseDefaultPurse || 1000000000,
      status: season.status ?? SeasonStatus.Active
    });
    setIsModalOpen(true);
  };

  const validateForm = (): boolean => {
    const errors: string[] = [];

    if (!formData.name.trim()) {
      errors.push('Season Name is required.');
    } else if (formData.name.trim().length < 2) {
      errors.push('Season Name must be at least 2 characters long.');
    }

    if (!formData.code.trim()) {
      errors.push('Short Code is required.');
    } else if (formData.code.trim().length < 2) {
      errors.push('Short Code must be at least 2 characters long.');
    }

    if (!formData.startDate) {
      errors.push('Tournament Start Date is required.');
    }

    if (!formData.endDate) {
      errors.push('Tournament End Date is required.');
    }

    if (formData.startDate && formData.endDate && formData.endDate < formData.startDate) {
      errors.push('Tournament End Date cannot be earlier than Tournament Start Date.');
    }

    if (formData.registrationStartDate && formData.registrationEndDate) {
      if (formData.registrationEndDate < formData.registrationStartDate) {
        errors.push('Registration End Date cannot be earlier than Registration Start Date.');
      }
      if (formData.endDate && formData.registrationEndDate > formData.endDate) {
        errors.push('Registration End Date cannot be later than the Tournament End Date.');
      }
    }

    const feeNum = formData.franchiseRegistrationFee === '' ? 0 : Number(formData.franchiseRegistrationFee);
    if (isNaN(feeNum) || feeNum < 0) {
      errors.push('Franchise Registration Fee must be a valid number (0 or positive).');
    }

    const purseNum = formData.franchiseDefaultPurse === '' ? 0 : Number(formData.franchiseDefaultPurse);
    if (isNaN(purseNum) || purseNum <= 0) {
      errors.push('Default Franchise Purse Budget must be greater than 0.');
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setActionError(null);

    try {
      const feeNum = formData.franchiseRegistrationFee === '' ? 0 : Math.max(0, Number(formData.franchiseRegistrationFee));
      const purseNum = formData.franchiseDefaultPurse === '' ? 1000000000 : Math.max(1, Number(formData.franchiseDefaultPurse));

      const payload = {
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase(),
        description: formData.description.trim() || undefined,
        startDate: formData.startDate,
        endDate: formData.endDate,
        registrationStartDate: formData.registrationStartDate || undefined,
        registrationEndDate: formData.registrationEndDate || undefined,
        franchiseRegistrationFee: feeNum,
        franchiseDefaultPurse: purseNum,
        status: formData.status,
        createdBy: user?.username || user?.fullName || 'User'
      };

      if (editingSeason) {
        await auctionApi.updateSeason(editingSeason.id, payload);
        setActionSuccess(`✅ Season '${payload.name}' updated! Franchise Entry Fee: ${feeNum > 0 ? formatCurrency(feeNum) : 'Free Entry (₹0)'}`);
      } else {
        const created = await auctionApi.createSeason(payload);
        if (created?.id && user?.username) {
          localStorage.setItem(`season_creator_${created.id}`, user.username.toLowerCase());
          localStorage.setItem(`season_created_by_${user.username.toLowerCase()}_${created.id}`, 'true');
        }
        setActionSuccess(`✅ Season '${payload.name}' created! Franchise Entry Fee: ${feeNum > 0 ? formatCurrency(feeNum) : 'Free Entry (₹0)'}`);
      }

      setIsModalOpen(false);
      await fetchAllData();
    } catch (err: any) {
      console.error(err);
      setActionError(err.response?.data?.message || err.message || 'Failed to save season.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (id: number) => {
    const s = seasons.find(item => item.id === id);
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Tournament Season',
      message: `Are you sure you want to delete season '${s?.name || id}'? This action cannot be undone.`,
      confirmText: 'Delete Season',
      cancelText: 'Cancel',
      confirmVariant: 'danger',
      onConfirm: async () => {
        try {
          await auctionApi.deleteSeason(id);
          setActionSuccess(`Season deleted successfully.`);
          fetchAllData();
        } catch (err: any) {
          setActionError(err.response?.data?.message || 'Failed to delete season.');
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const getRegistrationStatusBadge = (regStart?: string, regEnd?: string) => {
    if (!regStart || !regEnd) return null;
    const now = new Date();
    const start = new Date(regStart);
    const end = new Date(regEnd);

    if (now < start) {
      return (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-blue-500/20 text-blue-300 border border-blue-500/30">
          ⏳ REGISTRATION UPCOMING
        </span>
      );
    } else if (now >= start && now <= end) {
      return (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-blue-600/15 text-blue-400 border border-blue-600/30 animate-pulse">
          🟢 REGISTRATION OPEN
        </span>
      );
    } else {
      return (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-slate-800 text-slate-400 border border-slate-700">
          🔴 REGISTRATION CLOSED
        </span>
      );
    }
  };

  // Visibility Filter for Tournaments:
  // "je ne create karelu hoy te tournament te j potane view thava joiaaa"
  const isSeasonVisibleToUser = (season: Season): boolean => {
    // 1. SuperAdmin / Admin view scope
    if (hasAdmin) {
      if (adminViewScope === 'mine') {
        const creatorMatches = 
          (season.createdBy && user?.username && season.createdBy.toLowerCase() === user.username.toLowerCase()) ||
          (season.createdBy && user?.fullName && season.createdBy.toLowerCase() === user.fullName.toLowerCase()) ||
          (user?.username && localStorage.getItem(`season_creator_${season.id}`) === user.username.toLowerCase()) ||
          (user?.username && localStorage.getItem(`season_created_by_${user.username.toLowerCase()}_${season.id}`) === 'true');
        return Boolean(creatorMatches);
      }
      return true;
    }

    // 2. Non-Admins (Franchise Managers & Players)
    // Strictly filter so user only views what they created OR where their franchise/player is registered
    const isCreatedByUser = Boolean(
      (season.createdBy && user?.username && season.createdBy.toLowerCase() === user.username.toLowerCase()) ||
      (season.createdBy && user?.fullName && season.createdBy.toLowerCase() === user.fullName.toLowerCase()) ||
      (user?.username && localStorage.getItem(`season_creator_${season.id}`) === user.username.toLowerCase()) ||
      (user?.username && localStorage.getItem(`season_created_by_${user.username.toLowerCase()}_${season.id}`) === 'true')
    );
    if (isCreatedByUser) return true;

    // Check if user's franchise / team belongs to this tournament
    const isTeamAssociated = teams.some(t => {
      if (t.seasonId !== season.id) return false;
      const teamIdMatch = user?.teamId && t.id === user.teamId;
      const teamNameMatch = user?.teamName && t.teamName?.toLowerCase() === user.teamName.toLowerCase();
      const ownerMatch = user?.username && (
        t.ownerName?.toLowerCase() === user.username.toLowerCase() ||
        t.managerName?.toLowerCase() === user.username.toLowerCase()
      );
      const fullNameMatch = user?.fullName && (
        t.ownerName?.toLowerCase() === user.fullName.toLowerCase() ||
        t.managerName?.toLowerCase() === user.fullName.toLowerCase()
      );
      return Boolean(teamIdMatch || teamNameMatch || ownerMatch || fullNameMatch);
    });
    if (isTeamAssociated) return true;

    // Check if player is registered in this tournament
    if (isViewer && user?.id) {
      const isPlayerEnrolled = activeLeagues.some(l => 
        l.seasonId === season.id && (
          l.players?.some((p: any) => p.userId === user.id || p.username?.toLowerCase() === user.username?.toLowerCase())
        )
      );
      if (isPlayerEnrolled) return true;
    }

    return false;
  };

  const visibleSeasons = seasons.filter(isSeasonVisibleToUser);

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      <PageHeader
        title="Season & Tournament Operations"
        subtitle="Manage tournaments, franchise applications, purse budgets and player nominations all in one place"
        badge={hasAdmin ? 'ADMIN' : isTeamManager ? 'FRANCHISE' : isViewer ? 'PLAYER' : 'LEAGUE OPERATIONS'}
      >
        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-extrabold text-xs flex items-center space-x-2 transition shadow-sm active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Season</span>
        </button>
      </PageHeader>

      {/* Action Toast Notifications */}
      {actionSuccess && (
        <div className="p-4 rounded-2xl bg-blue-600/10 border border-blue-600/30 text-blue-400 flex items-center justify-between animate-in slide-in-from-top-2">
          <div className="flex items-center space-x-3 text-xs font-semibold">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-blue-400/60 hover:text-blue-300 text-xs cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-between animate-in slide-in-from-top-2">
          <div className="flex items-center space-x-3 text-xs font-semibold">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="text-red-400/60 hover:text-red-300 text-xs cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Scope Navigation & Persona Context Filter */}
      {hasAdmin ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800 backdrop-blur-xl">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setAdminViewScope('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                adminViewScope === 'all'
                  ? 'bg-blue-600 text-white shadow-md shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>All Tournaments</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                adminViewScope === 'all' ? 'bg-black/20 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}>
                {seasons.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setAdminViewScope('mine')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                adminViewScope === 'mine'
                  ? 'bg-blue-600 text-white shadow-md shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>My Created Tournaments</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                adminViewScope === 'mine' ? 'bg-black/20 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}>
                {seasons.filter(s => 
                  (s.createdBy && user?.username && s.createdBy.toLowerCase() === user.username.toLowerCase()) ||
                  (user?.username && localStorage.getItem(`season_creator_${s.id}`) === user.username.toLowerCase())
                ).length}
              </span>
            </button>
          </div>
          <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
            Administrator Master Console • Showing {visibleSeasons.length} of {seasons.length} Tournaments
          </span>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800/90 backdrop-blur-xl">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-blue-600/15 border border-slate-800 flex items-center justify-center text-blue-400 font-bold shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <span>Your Tournaments & Seasons</span>
                <span className="px-2 py-0.2 rounded-full text-[9px] font-mono font-black uppercase bg-blue-600/20 text-blue-300 border border-slate-800">
                  {isTeamManager ? 'Franchise Scope' : 'Player Scope'}
                </span>
              </div>
              <span className="text-slate-400 block text-[11px] mt-0.5">
                Showing tournaments created by you ({user?.username}) or associated with your team.
              </span>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-blue-600/10 text-blue-400 border border-slate-800 shrink-0 self-start sm:self-auto">
            {visibleSeasons.length} {visibleSeasons.length === 1 ? 'Tournament' : 'Tournaments'} Available
          </span>
        </div>
      )}

      {/* Empty State when no tournaments match */}
      {visibleSeasons.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 border border-slate-800 bg-slate-900/50 text-center flex flex-col items-center justify-center space-y-4 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-inner">
            <Trophy className="w-8 h-8" />
          </div>
          <div className="max-w-md">
            <h3 className="text-lg font-black text-white font-display">No Tournaments Created Yet</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              You haven't created any tournaments yet. Click below to create your very own season & tournament with custom purse budgets, registration fees and franchise slots!
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-extrabold text-xs flex items-center space-x-2 transition shadow-sm cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Your First Tournament</span>
          </button>
        </div>
      ) : (
        /* Seasons Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleSeasons.map((season) => {
            const seasonTeams = teams.filter(t => t.seasonId === season.id);
            const pendingSeasonTeams = seasonTeams.filter(t => !t.status);
            const leagueInfo = activeLeagues.find(l => l.seasonId === season.id);
            const playersCount = leagueInfo?.registeredPlayersCount || 0;
            const isMyCreated = Boolean(
              (season.createdBy && user?.username && season.createdBy.toLowerCase() === user.username.toLowerCase()) ||
              (user?.username && localStorage.getItem(`season_creator_${season.id}`) === user.username.toLowerCase())
            );

            return (
              <div
                key={season.id}
                className="glass-panel rounded-2xl p-5 border border-slate-800 bg-slate-900/60 flex flex-col justify-between hover:border-slate-700 transition group shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-1.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono bg-blue-600/20 text-blue-300 border border-slate-800">
                        {season.code}
                      </span>
                      {isMyCreated ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-600/15 text-blue-300 border border-slate-800">
                          👑 Created by You
                        </span>
                      ) : season.createdBy ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700">
                          By {season.createdBy}
                        </span>
                      ) : null}
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                      season.status === SeasonStatus.Active ? 'bg-blue-600/15 text-blue-400' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {SeasonStatus[season.status]}
                    </span>
                  </div>

                  <h3 className="text-lg font-black text-white font-display mt-2">{season.name}</h3>
                  {season.description && (
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{season.description}</p>
                  )}

                  {/* Franchise Financials & Dates */}
                  <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400 space-y-2.5 font-mono">
                    {/* Franchise Entry Amount & Purse */}
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-slate-400">Franchise Entry Fee:</span>
                        <span className="font-bold text-blue-400 font-mono">
                          {season.franchiseRegistrationFee !== undefined && Number(season.franchiseRegistrationFee) > 0
                            ? formatCurrency(Number(season.franchiseRegistrationFee))
                            : 'Free Entry (₹0)'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-slate-400">Default Franchise Purse:</span>
                        <span className="font-bold text-blue-400 font-mono">
                          {formatCurrency(season.franchiseDefaultPurse || 1000000000)}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-400">Tournament Dates:</span>
                      <span className="text-slate-200 font-bold">
                        {formatDate(season.startDate)} - {formatDate(season.endDate)}
                      </span>
                    </div>

                    {/* Registration Window */}
                    <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">Registration Window</span>
                        {getRegistrationStatusBadge(season.registrationStartDate, season.registrationEndDate)}
                      </div>
                      <div className="flex justify-between text-[11px] pt-1 text-slate-300">
                        <span>
                          {season.registrationStartDate ? formatDate(season.registrationStartDate) : 'Not Set'}
                        </span>
                        <span className="text-slate-500">to</span>
                        <span>
                          {season.registrationEndDate ? formatDate(season.registrationEndDate) : 'Not Set'}
                        </span>
                      </div>
                    </div>

                    {/* Operations In-Page Management Buttons (Single Page Modal Opener) */}
                    <div className="grid grid-cols-2 gap-2 pt-1 font-sans">
                      <button
                        type="button"
                        onClick={() => openSeasonHub(season, 'franchises')}
                        className={`p-2.5 rounded-xl border flex flex-col justify-between text-left transition group/btn cursor-pointer ${
                          pendingSeasonTeams.length > 0 
                            ? 'bg-blue-600/10 border-blue-500/40 hover:bg-blue-600/20' 
                            : 'bg-slate-950/90 border-slate-800 hover:border-blue-500/40 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold uppercase">
                          <span className="flex items-center gap-1">
                            <Shield className="w-3 h-3 text-blue-400" /> Franchises
                          </span>
                          {pendingSeasonTeams.length > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-blue-600/20 text-blue-300 border border-slate-800 animate-pulse">
                              {pendingSeasonTeams.length} PENDING
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                          <span className="text-xs font-bold text-white font-mono">{seasonTeams.length} Teams</span>
                          <ArrowRight className="w-3 h-3 text-slate-500 group-hover/btn:text-white transition" />
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => openSeasonHub(season, 'players')}
                        className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-blue-600/30 hover:bg-slate-900 flex flex-col justify-between text-left transition group/btn cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold uppercase">
                          <span className="flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-blue-400" /> Players
                          </span>
                          <span className="text-[9px] font-mono text-slate-500">POOL</span>
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                          <span className="text-xs font-bold text-white font-mono">{playersCount} Players</span>
                          <ArrowRight className="w-3 h-3 text-slate-500 group-hover/btn:text-white transition" />
                        </div>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => openSeasonHub(season, 'franchises')}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600/20 to-indigo-600/20 hover:from-blue-600/30 hover:to-indigo-600/30 border border-blue-500/30 text-blue-300 text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Manage Season Hub</span>
                  </button>

                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => handleOpenEdit(season)}
                      className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition cursor-pointer"
                      title="Edit Season"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {(isSuperAdmin || (user?.username && season.createdBy?.toLowerCase() === user.username.toLowerCase())) && (
                      <button
                        onClick={() => handleDelete(season.id)}
                        className="p-2 rounded-xl bg-slate-800 text-red-400 hover:bg-red-500/20 transition cursor-pointer"
                        title="Delete Season"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ALL-IN-ONE TOURNAMENT SEASON HUB MODAL (MANAGES FRANCHISES & PLAYERS) */}
      {/* ========================================================================= */}
      {selectedSeasonForHub && (
        <Modal
          isOpen={Boolean(selectedSeasonForHub)}
          onClose={() => setSelectedSeasonForHub(null)}
          title={`Tournament Console: ${selectedSeasonForHub.name}`}
          subtitle={`Full in-place management for ${selectedSeasonForHub.code} - Franchises, Applications, Purses & Player Approvals`}
          maxWidth="2xl"
        >
          <div className="space-y-6">
            {/* Season Metrics Summary Bar */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
              <div>
                <span className="text-slate-500 block text-[10px]">FRANCHISE ENTRY FEE</span>
                <span className="font-bold text-blue-400 text-sm">
                  {selectedSeasonForHub.franchiseRegistrationFee !== undefined && Number(selectedSeasonForHub.franchiseRegistrationFee) > 0
                    ? formatCurrency(Number(selectedSeasonForHub.franchiseRegistrationFee))
                    : 'Free Entry (₹0)'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">DEFAULT PURSE</span>
                <span className="font-bold text-blue-400 text-sm">
                  {formatCurrency(selectedSeasonForHub.franchiseDefaultPurse || 1000000000)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">DATES</span>
                <span className="font-bold text-slate-300">
                  {formatDate(selectedSeasonForHub.startDate)} - {formatDate(selectedSeasonForHub.endDate)}
                </span>
              </div>
              <div>
                {getRegistrationStatusBadge(selectedSeasonForHub.registrationStartDate, selectedSeasonForHub.registrationEndDate)}
              </div>
            </div>

            {/* Hub Tabs */}
            <div className="flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => { setHubTab('franchises'); setHubSearchTerm(''); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  hubTab === 'franchises'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Franchises & Applications ({teams.filter(t => t.seasonId === selectedSeasonForHub.id).length})</span>
              </button>
              <button
                type="button"
                onClick={() => { setHubTab('players'); setHubSearchTerm(''); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  hubTab === 'players'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Player Pool & Approvals ({hubRegistrations.length})</span>
              </button>
            </div>

            {/* TAB 1: FRANCHISES & REQUESTS */}
            {hubTab === 'franchises' && (() => {
              const seasonTeams = teams.filter(t => t.seasonId === selectedSeasonForHub.id);
              const pendingTeams = seasonTeams.filter(t => !t.status);
              const approvedTeams = seasonTeams.filter(t => t.status);

              const filteredApproved = approvedTeams.filter(t => 
                !hubSearchTerm || 
                t.teamName.toLowerCase().includes(hubSearchTerm.toLowerCase()) || 
                t.shortCode.toLowerCase().includes(hubSearchTerm.toLowerCase()) ||
                (t.ownerName && t.ownerName.toLowerCase().includes(hubSearchTerm.toLowerCase()))
              );

              return (
                <div className="space-y-6">
                  {/* Action Bar */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Search franchise by name, code..."
                        value={hubSearchTerm}
                        onChange={(e) => setHubSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedExistingTeamIds([]);
                          setExistingTeamSearchTerm('');
                          setCustomPurseForExisting(selectedSeasonForHub.franchiseDefaultPurse || 1000000000);
                          setIsAddExistingTeamModalOpen(true);
                        }}
                        className="w-full sm:w-auto px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-blue-400 border border-blue-500/30 hover:border-blue-400 text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                        title="Add franchises that already exist in the system"
                      >
                        <Layers className="w-3.5 h-3.5 text-blue-400" />
                        <span>Add Existing Franchise ({unenrolledExistingTeams.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenAddTeamInHub}
                        className="w-full sm:w-auto px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-md shadow-sm cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Add Franchise</span>
                      </button>
                    </div>
                  </div>

                  {/* Pending Review Applications */}
                  {pendingTeams.length > 0 && (
                    <div className="space-y-3 p-4 rounded-2xl bg-blue-600/5 border border-slate-800">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-blue-400 uppercase font-mono">
                          <Clock className="w-4 h-4 animate-pulse" />
                          <span>Pending Franchise Requests ({pendingTeams.length})</span>
                        </div>
                        <span className="text-[11px] text-blue-400/80 font-semibold">Action Required</span>
                      </div>
                      
                      <div className="space-y-3">
                        {pendingTeams.map(t => (
                          <div
                            key={t.id}
                            className="p-4 rounded-xl border border-slate-800 bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
                          >
                            <div className="space-y-2 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded text-[10px] font-black text-black font-mono shadow" style={{ backgroundColor: t.primaryColor || '#2563eb' }}>
                                  {t.shortCode || 'TEAM'}
                                </span>
                                <h4 className="font-bold text-white text-sm">{t.teamName}</h4>
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-600/20 text-blue-300 border border-slate-800">
                                  APPLICATION RECEIVED
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-400 font-mono">
                                <div><span className="text-slate-500">Owner:</span> <strong className="text-slate-300">{t.ownerName || 'N/A'}</strong></div>
                                <div><span className="text-slate-500">City:</span> <strong className="text-slate-300">{t.homeCity || 'N/A'}</strong></div>
                                <div><span className="text-slate-500">Requested Purse:</span> <strong className="text-blue-400">{formatCurrency(t.initialPurse)}</strong></div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleOpenApproveModal(t)}
                                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-400 text-slate-950 font-bold text-xs transition flex items-center gap-1 shadow-md shadow-sm cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" /> Approve with Purse
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectFranchiseInHub(t)}
                                className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 font-bold text-xs transition cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Approved Franchises Section */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase font-mono">
                        <CheckCircle2 className="w-4 h-4 text-blue-400" />
                        <span>Enrolled Franchises ({filteredApproved.length})</span>
                      </div>
                    </div>

                    {filteredApproved.length === 0 ? (
                      <div className="p-8 text-center rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-slate-500 text-xs space-y-3">
                        <p>No approved franchises for this tournament season yet. Click "+ Add Franchise" to create one, or enroll from existing franchises.</p>
                        {unenrolledExistingTeams.length > 0 && (
                          <div className="flex items-center justify-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedExistingTeamIds([]);
                                setExistingTeamSearchTerm('');
                                setCustomPurseForExisting(selectedSeasonForHub.franchiseDefaultPurse || 1000000000);
                                setIsAddExistingTeamModalOpen(true);
                              }}
                              className="px-3.5 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border border-blue-500/40 font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                            >
                              <Layers className="w-3.5 h-3.5 text-blue-400" />
                              <span>Select From Existing Franchises ({unenrolledExistingTeams.length})</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleOpenAddTeamInHub}
                              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Create New Franchise</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {filteredApproved.map(t => (
                          <div
                            key={t.id}
                            className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 flex flex-col justify-between gap-3 transition"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shrink-0 flex items-center justify-center">
                                  <img 
                                    src={t.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150'} 
                                    alt={t.teamName}
                                    className="w-full h-full object-cover" 
                                    onError={(e) => { (e.target as any).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150'; }}
                                  />
                                </div>
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <h4 className="font-bold text-white text-xs">{t.teamName}</h4>
                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold text-black" style={{ backgroundColor: t.primaryColor || '#2563eb' }}>
                                      {t.shortCode}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-slate-400 block">Owner: {t.ownerName || 'Owner'}</span>
                                  <span className="text-[10px] text-blue-400 font-mono font-bold block">
                                    Purse: {formatCurrency(t.currentPurse)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Action Buttons for Approved Franchise */}
                            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenAdjustPurse(t)}
                                className="px-2.5 py-1 rounded-lg bg-blue-600/10 hover:bg-blue-600/20 text-blue-300 border border-slate-800 text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer"
                                title="Adjust Purse"
                              >
                                <Coins className="w-3 h-3" /> Adjust Purse
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRevertFranchiseToPending(t)}
                                className="p-1.5 rounded-lg bg-blue-600/10 hover:bg-blue-600/20 text-blue-300 border border-slate-800 transition cursor-pointer"
                                title="Move back to Pending Applications"
                              >
                                <Clock className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditTeamInHub(t)}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
                                title="Edit Team"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectFranchiseInHub(t)}
                                className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 transition cursor-pointer"
                                title="Delete Team"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* TAB 2: PLAYER NOMINATIONS & REGISTRATIONS */}
            {hubTab === 'players' && (() => {
              const pendingRegs = hubRegistrations.filter(r => isPendingStatus(r.registrationStatus));
              const approvedRegs = hubRegistrations.filter(r => isApprovedStatus(r.registrationStatus));
              const rejectedRegs = hubRegistrations.filter(r => isRejectedStatus(r.registrationStatus));

              const filteredHubRegistrations = hubRegistrations.filter((reg) => {
                const isPending = isPendingStatus(reg.registrationStatus);
                const isApproved = isApprovedStatus(reg.registrationStatus);
                const isRejected = isRejectedStatus(reg.registrationStatus);

                if (hubPlayerStatusFilter === 'pending' && !isPending) return false;
                if (hubPlayerStatusFilter === 'approved' && !isApproved) return false;
                if (hubPlayerStatusFilter === 'rejected' && !isRejected) return false;

                if (!hubSearchTerm) return true;
                const term = hubSearchTerm.toLowerCase();
                return (
                  (reg.playerName || '').toLowerCase().includes(term) ||
                  (reg.country || '').toLowerCase().includes(term) ||
                  (reg.categoryName || '').toLowerCase().includes(term)
                );
              });

              const isAllFilteredSelected = filteredHubRegistrations.length > 0 && 
                filteredHubRegistrations.every(r => selectedRegIds.includes(r.id));

              return (
                <div className="space-y-4">
                  {/* Action Bar & Filter Controls */}
                  <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Search player name, country..."
                        value={hubSearchTerm}
                        onChange={(e) => setHubSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {pendingRegs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleBulkApproveAllPendingInHub(pendingRegs)}
                          className="px-3.5 py-1.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/30 text-blue-300 border border-blue-600/30 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                          title="Approve all currently pending player nominations in one click"
                        >
                          <CheckCircle className="w-3.5 h-3.5 text-blue-400" />
                          <span>Bulk Approve Pending ({pendingRegs.length})</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenBulkPriceModal(selectedRegIds.length > 0 ? 'selected' : 'all')}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-600 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-md shadow-sm cursor-pointer"
                        title="Bulk update base prices and categories for tournament players"
                      >
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>Bulk Update Price</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenRegisterPlayerModal}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-600 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-md shadow-sm cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Register Player</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenBulkRegisterModal}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                        title="Select and enroll available talent pool players into this tournament"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                        <span>Bulk Register ({unregisteredMasterPlayers.length} Unassigned)</span>
                      </button>
                    </div>
                  </div>

                  {/* Status Filter Tabs */}
                  <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-slate-950 border border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => setHubPlayerStatusFilter('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                        hubPlayerStatusFilter === 'all'
                          ? 'bg-slate-800 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>All Players</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-700/80 text-slate-300 font-mono">
                        {hubRegistrations.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setHubPlayerStatusFilter('pending')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                        hubPlayerStatusFilter === 'pending'
                          ? 'bg-blue-600/20 text-blue-300 border border-slate-800 shadow-sm'
                          : 'text-slate-400 hover:text-blue-300'
                      }`}
                    >
                      <Clock className="w-3 h-3 text-blue-400" />
                      <span>Pending Review</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-600/20 text-blue-300 font-mono font-bold">
                        {pendingRegs.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setHubPlayerStatusFilter('approved')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                        hubPlayerStatusFilter === 'approved'
                          ? 'bg-blue-600/15 text-blue-300 border border-blue-600/30 shadow-sm'
                          : 'text-slate-400 hover:text-blue-300'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3 text-blue-400" />
                      <span>Approved in Pool</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-600/15 text-blue-300 font-mono font-bold">
                        {approvedRegs.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setHubPlayerStatusFilter('rejected')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                        hubPlayerStatusFilter === 'rejected'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40 shadow-sm'
                          : 'text-slate-400 hover:text-red-300'
                      }`}
                    >
                      <XCircle className="w-3 h-3 text-red-400" />
                      <span>Rejected</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-red-500/20 text-red-300 font-mono font-bold">
                        {rejectedRegs.length}
                      </span>
                    </button>
                  </div>

                  {/* Multi-Selection Floating Action Bar */}
                  {selectedRegIds.length > 0 && (
                    <div className="p-3 rounded-xl bg-blue-950/80 border border-blue-500/40 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-center gap-2 text-xs text-blue-200">
                        <CheckCircle2 className="w-4 h-4 text-blue-400" />
                        <span className="font-bold">{selectedRegIds.length}</span> players selected in this list
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenBulkPriceModal('selected')}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-600 text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-sm"
                        >
                          <DollarSign className="w-3.5 h-3.5" /> Update Price ({selectedRegIds.length})
                        </button>
                        <button
                          type="button"
                          onClick={handleBulkApproveSelectedInHub}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-400 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve Selected
                        </button>
                        <button
                          type="button"
                          onClick={handleBulkRejectSelectedInHub}
                          className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject Selected
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedRegIds([])}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold cursor-pointer"
                        >
                          Clear Selection
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Select All Toggle Header */}
                  {filteredHubRegistrations.length > 0 && (
                    <div className="flex items-center justify-between text-xs px-2 text-slate-400">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isAllFilteredSelected}
                          onChange={() => handleSelectAllFilteredRegs(filteredHubRegistrations)}
                          className="rounded border-slate-700 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 cursor-pointer"
                        />
                        <span className="font-medium">
                          {isAllFilteredSelected ? 'Deselect All in List' : `Select All in List (${filteredHubRegistrations.length})`}
                        </span>
                      </label>
                      <span className="font-mono text-[11px] text-slate-500">
                        Showing {filteredHubRegistrations.length} of {hubRegistrations.length} total players
                      </span>
                    </div>
                  )}

                  {isLoadingHub ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-400" />
                      Loading tournament player registrations...
                    </div>
                  ) : filteredHubRegistrations.length === 0 ? (
                    <div className="p-8 text-center rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-slate-500 text-xs">
                      {hubPlayerStatusFilter === 'pending' && 'No pending player registrations for this tournament.'}
                      {hubPlayerStatusFilter === 'approved' && 'No approved players in pool yet. Click "+ Register Player" or "Bulk Register" to add players.'}
                      {hubPlayerStatusFilter === 'rejected' && 'No rejected player applications.'}
                      {hubPlayerStatusFilter === 'all' && 'No player nominations match your search/filter.'}
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                      {filteredHubRegistrations.map((reg) => {
                        const isPending = isPendingStatus(reg.registrationStatus);
                        const isApproved = isApprovedStatus(reg.registrationStatus);
                        const isRejected = isRejectedStatus(reg.registrationStatus);
                        const isSelected = selectedRegIds.includes(reg.id);

                        return (
                          <div
                            key={reg.id}
                            className={`p-3.5 rounded-xl bg-slate-950 border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              isSelected ? 'border-blue-500/50 bg-blue-950/20 shadow-sm' : 'border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleSelectReg(reg.id)}
                                className="rounded border-slate-700 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer shrink-0"
                              />

                              <div className="w-9 h-9 rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shrink-0 flex items-center justify-center text-blue-400 font-bold">
                                {reg.playerName?.charAt(0) || 'P'}
                              </div>

                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-bold text-white text-xs">{reg.playerName}</h4>
                                  <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-slate-800 text-slate-300">
                                    {reg.country || 'India'}
                                  </span>

                                  {/* PLAYER-WISE STATUS BADGE */}
                                  {isApproved && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold font-mono bg-blue-600/15 text-blue-400 border border-blue-600/30 flex items-center gap-1">
                                      <CheckCircle2 className="w-2.5 h-2.5" /> APPROVED IN POOL
                                    </span>
                                  )}
                                  {isPending && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold font-mono bg-blue-600/20 text-blue-400 border border-slate-800 flex items-center gap-1">
                                      <Clock className="w-2.5 h-2.5" /> PENDING REVIEW
                                    </span>
                                  )}
                                  {isRejected && (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold font-mono bg-red-500/20 text-red-400 border border-red-500/30 flex items-center gap-1">
                                      <XCircle className="w-2.5 h-2.5" /> REJECTED
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono mt-0.5">
                                  <span className="text-slate-300">{reg.categoryName || 'General'}</span>
                                  <span>•</span>
                                  <span className="text-blue-400 font-bold">Base: {formatCurrency(reg.basePrice)}</span>
                                </div>
                              </div>
                            </div>

                            {/* ACTION CONTROLS */}
                            <div className="flex items-center gap-2 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => handleOpenEditRegInHub(reg)}
                                className="px-2.5 py-1 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border border-blue-500/30 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                                title="Change player base price, category tier or set number"
                              >
                                <Sliders className="w-3 h-3 text-blue-400" /> Edit Price
                              </button>

                              {isPending ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApprovePlayerInHub(reg.id)}
                                    className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-400 text-slate-950 font-bold text-xs transition flex items-center gap-1 cursor-pointer shadow-sm"
                                    title="Approve player nomination into auction pool"
                                  >
                                    <Check className="w-3 h-3" /> Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRejectPlayerInHub(reg.id)}
                                    className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                                    title="Reject player nomination"
                                  >
                                    <X className="w-3 h-3" /> Reject
                                  </button>
                                </>
                              ) : isApproved ? (
                                <button
                                  type="button"
                                  onClick={() => handleRejectPlayerInHub(reg.id)}
                                  className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                                  title="Reject player nomination and remove from auction pool"
                                >
                                  <X className="w-3 h-3" /> Reject
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleApprovePlayerInHub(reg.id)}
                                  className="px-3 py-1 rounded-lg bg-blue-600/15 hover:bg-blue-600/30 text-blue-300 border border-blue-600/30 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                                  title="Re-approve player nomination into auction pool"
                                >
                                  <Check className="w-3 h-3" /> Approve
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* SUB-MODAL 1: ADD / EDIT FRANCHISE IN HUB */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isAddTeamModalOpen}
        onClose={() => setIsAddTeamModalOpen(false)}
        title={editingTeamInHub ? `Edit Franchise: ${editingTeamInHub.teamName}` : `Add Franchise to ${selectedSeasonForHub?.name}`}
        subtitle="Configure team name, short code, owner, manager and purse allocation"
        maxWidth="lg"
      >
        <form onSubmit={handleSaveTeamInHub} className="space-y-4 text-xs">
          {/* Quick Pre-fill from Existing Franchise Banner */}
          {!editingTeamInHub && unenrolledExistingTeams.length > 0 && (
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-blue-300">
                <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
                <span className="font-semibold text-xs">Pre-fill from existing franchise:</span>
              </div>
              <select
                onChange={(e) => {
                  const teamId = Number(e.target.value);
                  if (!teamId) return;
                  const picked = unenrolledExistingTeams.find(t => t.id === teamId);
                  if (picked) {
                    setTeamFormData({
                      teamName: picked.teamName,
                      shortCode: picked.shortCode,
                      logo: picked.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150',
                      primaryColor: picked.primaryColor || '#1E40AF',
                      secondaryColor: picked.secondaryColor || '#2563eb',
                      ownerName: picked.ownerName || '',
                      managerName: picked.managerName || '',
                      homeCity: picked.homeCity || '',
                      initialPurse: selectedSeasonForHub?.franchiseDefaultPurse || 1000000000,
                      currentPurse: selectedSeasonForHub?.franchiseDefaultPurse || 1000000000,
                      maxSquadSize: picked.maxSquadSize || 25,
                      minSquadSize: picked.minSquadSize || 18,
                      maxForeignPlayers: picked.maxForeignPlayers || 8,
                      minDomesticPlayers: picked.minDomesticPlayers || 10,
                      status: true
                    });
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                defaultValue=""
              >
                <option value="" disabled>-- Select existing franchise --</option>
                {unenrolledExistingTeams.map(t => (
                  <option key={t.id} value={t.id}>{t.teamName} ({t.shortCode})</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Franchise Name *</label>
              <input
                type="text"
                required
                value={teamFormData.teamName}
                onChange={(e) => setTeamFormData({ ...teamFormData, teamName: e.target.value })}
                placeholder="Enter team name"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Short Code *</label>
              <input
                type="text"
                required
                maxLength={4}
                value={teamFormData.shortCode}
                onChange={(e) => setTeamFormData({ ...teamFormData, shortCode: e.target.value.toUpperCase() })}
                placeholder="e.g. RCM"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white uppercase focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Owner Name *</label>
              <input
                type="text"
                required
                value={teamFormData.ownerName}
                onChange={(e) => setTeamFormData({ ...teamFormData, ownerName: e.target.value })}
                placeholder="Enter owner / manager name"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Manager Name</label>
              <input
                type="text"
                value={teamFormData.managerName}
                onChange={(e) => setTeamFormData({ ...teamFormData, managerName: e.target.value })}
                placeholder="Enter owner / manager name"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Home City</label>
              <input
                type="text"
                value={teamFormData.homeCity}
                onChange={(e) => setTeamFormData({ ...teamFormData, homeCity: e.target.value })}
                placeholder="e.g. Mumbai"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Primary Color</label>
              <input
                type="color"
                value={teamFormData.primaryColor}
                onChange={(e) => setTeamFormData({ ...teamFormData, primaryColor: e.target.value })}
                className="w-full h-9 rounded-xl bg-slate-950 border border-slate-700 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Secondary Color</label>
              <input
                type="color"
                value={teamFormData.secondaryColor}
                onChange={(e) => setTeamFormData({ ...teamFormData, secondaryColor: e.target.value })}
                className="w-full h-9 rounded-xl bg-slate-950 border border-slate-700 cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Purse Budget (₹) *</label>
            <input
              type="number"
              min="0"
              step="any"
              value={teamFormData.initialPurse}
              onChange={(e) => setTeamFormData({ 
                ...teamFormData, 
                initialPurse: Number(e.target.value),
                currentPurse: Number(e.target.value)
              })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500 font-mono"
            />
            <p className="text-[10px] text-blue-400 font-mono mt-1">
              ₹{(teamFormData.initialPurse / 10000000).toFixed(2)} Crore
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsAddTeamModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : editingTeamInHub ? 'Update Franchise' : 'Create Franchise'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* SUB-MODAL: ENROLL EXISTING FRANCHISES FROM MASTER/OTHER SEASONS */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isAddExistingTeamModalOpen}
        onClose={() => setIsAddExistingTeamModalOpen(false)}
        title={`Add From Existing Franchises to ${selectedSeasonForHub?.name || 'Tournament'}`}
        subtitle="Select from franchises already registered in the system to enroll directly into this season"
        maxWidth="2xl"
      >
        <div className="space-y-4 text-xs">
          {/* Header controls: Search & Default Purse Override */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Filter by franchise name, short code, city..."
                value={existingTeamSearchTerm}
                onChange={(e) => setExistingTeamSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 whitespace-nowrap">Initial Purse:</span>
              <input
                type="number"
                value={customPurseForExisting}
                onChange={(e) => setCustomPurseForExisting(e.target.value)}
                placeholder="Purse"
                className="w-32 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-blue-400 font-mono font-bold focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Selection Stats and Select All Checkbox */}
          <div className="flex items-center justify-between px-1 text-slate-400 text-xs font-mono">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={
                  filteredUnenrolledTeams.length > 0 &&
                  filteredUnenrolledTeams.every(t => selectedExistingTeamIds.includes(t.id))
                }
                onChange={(e) => {
                  if (e.target.checked) {
                    const idsToAdd = filteredUnenrolledTeams.map(t => t.id);
                    setSelectedExistingTeamIds(Array.from(new Set([...selectedExistingTeamIds, ...idsToAdd])));
                  } else {
                    const idsToRemove = new Set(filteredUnenrolledTeams.map(t => t.id));
                    setSelectedExistingTeamIds(selectedExistingTeamIds.filter(id => !idsToRemove.has(id)));
                  }
                }}
                className="rounded border-slate-700 text-blue-600 focus:ring-blue-500 bg-slate-950"
              />
              <span className="text-white font-bold">Select All ({filteredUnenrolledTeams.length})</span>
            </label>

            {selectedExistingTeamIds.length > 0 && (
              <span className="text-blue-400 font-bold">
                {selectedExistingTeamIds.length} franchise(s) selected
              </span>
            )}
          </div>

          {/* Existing Franchises List */}
          {filteredUnenrolledTeams.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-slate-950/70 border border-slate-800 text-slate-500 space-y-2">
              <Shield className="w-8 h-8 text-slate-700 mx-auto" />
              <p className="font-semibold text-slate-400">No available existing franchises found</p>
              <p className="text-[11px] text-slate-500">
                All existing franchises are either already enrolled in this tournament season, or no other franchises have been created yet.
              </p>
            </div>
          ) : (
            <div className="max-h-[360px] overflow-y-auto space-y-2.5 pr-1">
              {filteredUnenrolledTeams.map(team => {
                const isSelected = selectedExistingTeamIds.includes(team.id);
                return (
                  <div
                    key={team.id}
                    onClick={() => {
                      setSelectedExistingTeamIds(prev =>
                        prev.includes(team.id) ? prev.filter(id => id !== team.id) : [...prev, team.id]
                      );
                    }}
                    className={`p-3 rounded-2xl border transition flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-500/10 border-blue-500/50 shadow-md '
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="rounded border-slate-700 text-blue-600 focus:ring-blue-500 bg-slate-950 shrink-0"
                      />
                      <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shrink-0 flex items-center justify-center">
                        <img
                          src={team.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150'}
                          alt={team.teamName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-black text-black font-mono shadow shrink-0"
                            style={{ backgroundColor: team.primaryColor || '#1E40AF' }}
                          >
                            {team.shortCode || 'TEAM'}
                          </span>
                          <h4 className="font-bold text-white text-sm truncate">{team.teamName}</h4>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono mt-0.5">
                          {team.ownerName && <span>Owner: <strong className="text-slate-300">{team.ownerName}</strong></span>}
                          {team.homeCity && <span>City: <strong className="text-slate-300">{team.homeCity}</strong></span>}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isEnrollingExistingTeams}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEnrollExistingTeams([team]);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition flex items-center gap-1 shrink-0 shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Enroll</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Modal Footer with Actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsAddExistingTeamModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>

            {selectedExistingTeamIds.length > 0 && (
              <button
                type="button"
                disabled={isEnrollingExistingTeams}
                onClick={() => {
                  const toEnroll = unenrolledExistingTeams.filter(t => selectedExistingTeamIds.includes(t.id));
                  handleEnrollExistingTeams(toEnroll);
                }}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black transition flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isEnrollingExistingTeams ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Enrolling {selectedExistingTeamIds.length} Franchises...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Enroll Selected ({selectedExistingTeamIds.length}) Franchises</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* SUB-MODAL 2: APPROVE PENDING FRANCHISE WITH PURSE */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isApproveTeamModalOpen}
        onClose={() => setIsApproveTeamModalOpen(false)}
        title={`Approve Franchise: ${teamToApprove?.teamName}`}
        subtitle="Confirm franchise purse budget and squad sizes before unlocking live bidding"
        maxWidth="md"
      >
        <form onSubmit={handleConfirmApproveFranchise} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Team Name:</span>
              <strong className="text-white">{teamToApprove?.teamName}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Owner:</span>
              <strong className="text-slate-200">{teamToApprove?.ownerName}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Requested Purse:</span>
              <strong className="text-blue-400">{formatCurrency(teamToApprove?.initialPurse || 0)}</strong>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Approved Franchise Purse (₹) *</label>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={teamApproveData.approvedPurse}
              onChange={(e) => setTeamApproveData({ ...teamApproveData, approvedPurse: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-600 font-mono"
            />
            <p className="text-[10px] text-blue-400 font-mono mt-1">
              ₹{(teamApproveData.approvedPurse / 10000000).toFixed(2)} Crore
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Max Squad Size</label>
              <input
                type="number"
                value={teamApproveData.maxSquadSize}
                onChange={(e) => setTeamApproveData({ ...teamApproveData, maxSquadSize: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Max Overseas Players</label>
              <input
                type="number"
                value={teamApproveData.maxForeignPlayers}
                onChange={(e) => setTeamApproveData({ ...teamApproveData, maxForeignPlayers: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsApproveTeamModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-400 text-slate-950 font-bold transition shadow-sm disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> {isSubmitting ? 'Approving...' : 'Confirm & Approve'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* SUB-MODAL 3: ADJUST PURSE IN HUB */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title={`Adjust Purse: ${adjustingTeamInHub?.teamName}`}
        subtitle="Credit or debit purse budget for this franchise"
        maxWidth="md"
      >
        <form onSubmit={handleSavePurseAdjust} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between font-mono text-[11px]">
            <span className="text-slate-400">Current Balance:</span>
            <strong className="text-blue-400">{formatCurrency(adjustingTeamInHub?.currentPurse || 0)}</strong>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Adjustment Amount (₹) *</label>
            <input
              type="number"
              step="any"
              required
              value={purseAdjustData.amount}
              onChange={(e) => setPurseAdjustData({ ...purseAdjustData, amount: Number(e.target.value) })}
              placeholder="e.g. 50000000 (+5 Cr) or -20000000 (-2 Cr)"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500 font-mono"
            />
            <p className="text-[10px] text-slate-500 mt-1">Use positive value to add purse, negative to deduct.</p>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Reason / Description</label>
            <input
              type="text"
              required
              value={purseAdjustData.description}
              onChange={(e) => setPurseAdjustData({ ...purseAdjustData, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsAdjustModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-bold transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Adjusting...' : 'Save Purse Adjustment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* SUB-MODAL 4: REGISTER PLAYER TO AUCTION POOL IN HUB */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isRegisterPlayerModalOpen}
        onClose={() => setIsRegisterPlayerModalOpen(false)}
        title={`Register Player to ${selectedSeasonForHub?.name}`}
        subtitle="Select a talent pool player, assign auction category and set base price"
        maxWidth="lg"
      >
        <form onSubmit={handleRegisterPlayerInHub} className="space-y-4 text-xs">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-300 font-semibold">Select Player from Master Pool *</label>
              <span className="text-[10px] text-slate-400 font-mono">{filteredMasterPlayers.length} available</span>
            </div>
            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search player name, country or role (e.g. devang)..."
                value={singlePlayerSearchTerm}
                onChange={(e) => setSinglePlayerSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-blue-600"
              />
            </div>
            <select
              value={playerRegisterData.playerId}
              onChange={(e) => setPlayerRegisterData({ ...playerRegisterData, playerId: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-600"
            >
              {filteredMasterPlayers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayName || `${p.firstName} ${p.lastName}`} ({p.country} • {formatPlayerType(p.playerType)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Category *</label>
              <select
                value={playerRegisterData.categoryId}
                onChange={(e) => {
                  const catId = Number(e.target.value);
                  const matched = categories.find(c => c.id === catId);
                  setPlayerRegisterData({
                    ...playerRegisterData,
                    categoryId: catId,
                    basePrice: matched?.defaultBasePrice || playerRegisterData.basePrice
                  });
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-600 font-mono"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Default: ₹{(c.defaultBasePrice / 100000).toFixed(0)} Lakh)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Base Price (₹) *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={playerRegisterData.basePrice}
                onChange={(e) => setPlayerRegisterData({ ...playerRegisterData, basePrice: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-600 font-mono"
              />
              <p className="text-[10px] text-blue-400 font-mono mt-1">
                ₹{(playerRegisterData.basePrice / 100000).toFixed(2)} Lakh
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsRegisterPlayerModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-bold transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Registering...' : 'Register to Auction Pool'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* SUB-MODAL 5: BULK REGISTER TALENT POOL PLAYERS IN HUB */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isBulkRegisterModalOpen}
        onClose={() => setIsBulkRegisterModalOpen(false)}
        title={`Bulk Register Players: ${selectedSeasonForHub?.name}`}
        subtitle="Select available talent pool players to enroll into this tournament auction pool"
        maxWidth="2xl"
      >
        <form onSubmit={handleExecuteBulkRegister} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Assign Category *</label>
              <select
                value={bulkCategoryId}
                onChange={(e) => {
                  const catId = Number(e.target.value);
                  const matched = categories.find(c => c.id === catId);
                  setBulkCategoryId(catId);
                  if (matched) setBulkBasePrice(matched.defaultBasePrice);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500 font-mono"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Default: ₹{(c.defaultBasePrice / 100000).toFixed(0)} Lakh)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Default Base Price (₹) *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={bulkBasePrice}
                onChange={(e) => setBulkBasePrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500 font-mono"
              />
              <p className="text-[10px] text-blue-400 font-mono mt-1">
                ₹{(bulkBasePrice / 100000).toFixed(2)} Lakh
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search available talent pool players..."
                  value={bulkSearchTerm}
                  onChange={(e) => setBulkSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const filtered = unregisteredMasterPlayers.filter(p => 
                    !bulkSearchTerm || 
                    (p.displayName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Player').toLowerCase().includes(bulkSearchTerm.toLowerCase()) ||
                    (p.country || '').toLowerCase().includes(bulkSearchTerm.toLowerCase())
                  );
                  if (bulkSelectedPlayerIds.length === filtered.length) {
                    setBulkSelectedPlayerIds([]);
                  } else {
                    setBulkSelectedPlayerIds(filtered.map(p => p.id));
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer transition shrink-0"
              >
                Toggle Select All
              </button>
            </div>

            <div className="text-[11px] text-slate-400 flex justify-between px-1">
              <span>{unregisteredMasterPlayers.length} unassigned players available</span>
              <span className="text-blue-400 font-bold">{bulkSelectedPlayerIds.length} Selected</span>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1.5 border border-slate-800/80 rounded-xl p-2 bg-slate-950/40">
              {unregisteredMasterPlayers.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-xs">
                  All master talent players are already registered in this tournament!
                </div>
              ) : (
                unregisteredMasterPlayers
                  .filter(p => 
                    !bulkSearchTerm || 
                    (p.displayName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Player').toLowerCase().includes(bulkSearchTerm.toLowerCase()) ||
                    (p.country || '').toLowerCase().includes(bulkSearchTerm.toLowerCase())
                  )
                  .map((player) => {
                    const isChecked = bulkSelectedPlayerIds.includes(player.id);
                    return (
                      <label
                        key={player.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border transition cursor-pointer ${
                          isChecked 
                            ? 'bg-blue-950/30 border-blue-500/40 text-white' 
                            : 'bg-slate-950/60 border-slate-800/60 text-slate-400 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setBulkSelectedPlayerIds(prev =>
                                prev.includes(player.id) ? prev.filter(id => id !== player.id) : [...prev, player.id]
                              );
                            }}
                            className="rounded border-slate-700 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                          />
                          <div>
                            <span className="font-bold text-white text-xs mr-2">
                              {player.displayName || `${player.firstName} ${player.lastName}`}
                            </span>
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-slate-800 text-slate-300">
                              {player.country}
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {formatPlayerType(player.playerType)}
                        </span>
                      </label>
                    );
                  })
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsBulkRegisterModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || bulkSelectedPlayerIds.length === 0}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition shadow-sm disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-blue-300" />
              {isSubmitting ? 'Registering...' : `Enrol Selected (${bulkSelectedPlayerIds.length}) Players`}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* SUB-MODAL 6: EDIT PLAYER BASE PRICE & CATEGORY IN HUB */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isEditRegModalOpen}
        onClose={() => setIsEditRegModalOpen(false)}
        title={`Edit Base Price: ${editingRegInHub?.playerName}`}
        subtitle="Update auction tier category, base price and queue set number for this player"
        maxWidth="md"
      >
        <form onSubmit={handleSaveEditRegInHub} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Player:</span>
              <strong className="text-white">{editingRegInHub?.playerName}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Country / Role:</span>
              <strong className="text-slate-300">{editingRegInHub?.country || 'India'}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Current Base Price:</span>
              <strong className="text-blue-400">{formatCurrency(editingRegInHub?.basePrice || 0)}</strong>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Category / Tier *</label>
            <select
              value={editRegFormData.categoryId}
              onChange={(e) => {
                const catId = Number(e.target.value);
                const matched = categories.find(c => c.id === catId);
                setEditRegFormData({
                  ...editRegFormData,
                  categoryId: catId,
                  basePrice: matched?.defaultBasePrice || editRegFormData.basePrice
                });
              }}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500 font-mono"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Default: ₹{(c.defaultBasePrice / 100000).toFixed(0)} Lakh)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Base Price (₹) *</label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={editRegFormData.basePrice}
                onChange={(e) => setEditRegFormData({ ...editRegFormData, basePrice: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500 font-mono"
              />
              <p className="text-[10px] text-blue-400 font-mono mt-1">
                {editRegFormData.basePrice >= 10000000 
                  ? `₹${(editRegFormData.basePrice / 10000000).toFixed(2)} Crore`
                  : `₹${(editRegFormData.basePrice / 100000).toFixed(2)} Lakh`}
              </p>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Queue Set Number</label>
              <input
                type="number"
                min="1"
                max="20"
                value={editRegFormData.setNumber}
                onChange={(e) => setEditRegFormData({ ...editRegFormData, setNumber: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsEditRegModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition shadow-sm disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> {isSubmitting ? 'Saving...' : 'Save & Update Base Price'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* SUB-MODAL 7: BULK UPDATE BASE PRICE & TIER IN HUB */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isBulkPriceModalOpen}
        onClose={() => setIsBulkPriceModalOpen(false)}
        title={`Bulk Update Player Base Prices: ${selectedSeasonForHub?.name}`}
        subtitle="Batch update auction category tier and base prices for tournament players"
        maxWidth="lg"
      >
        <form onSubmit={handleExecuteBulkPriceUpdate} className="space-y-4 text-xs">
          {/* Target Scope Selection */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Apply Update To *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setBulkPriceTargetScope('selected')}
                disabled={selectedRegIds.length === 0}
                className={`p-2 rounded-xl border text-center font-bold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  bulkPriceTargetScope === 'selected'
                    ? 'bg-blue-600/20 border-blue-500/60 text-blue-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div>Selected</div>
                <div className="text-[10px] font-mono opacity-80">({selectedRegIds.length})</div>
              </button>

              <button
                type="button"
                onClick={() => setBulkPriceTargetScope('all')}
                className={`p-2 rounded-xl border text-center font-bold transition cursor-pointer ${
                  bulkPriceTargetScope === 'all'
                    ? 'bg-blue-600/20 border-blue-500/60 text-blue-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div>All Players</div>
                <div className="text-[10px] font-mono opacity-80">({hubRegistrations.length})</div>
              </button>

              <button
                type="button"
                onClick={() => setBulkPriceTargetScope('pending')}
                className={`p-2 rounded-xl border text-center font-bold transition cursor-pointer ${
                  bulkPriceTargetScope === 'pending'
                    ? 'bg-blue-600/20 border-blue-500/60 text-blue-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div>Pending Review</div>
                <div className="text-[10px] font-mono opacity-80">
                  ({hubRegistrations.filter(r => isPendingStatus(r.registrationStatus)).length})
                </div>
              </button>

              <button
                type="button"
                onClick={() => setBulkPriceTargetScope('approved')}
                className={`p-2 rounded-xl border text-center font-bold transition cursor-pointer ${
                  bulkPriceTargetScope === 'approved'
                    ? 'bg-blue-600/20 border-blue-500/60 text-blue-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div>Approved Pool</div>
                <div className="text-[10px] font-mono opacity-80">
                  ({hubRegistrations.filter(r => isApprovedStatus(r.registrationStatus)).length})
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Set Category / Tier</label>
              <select
                value={bulkPriceCategoryId}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'keep') {
                    setBulkPriceCategoryId('keep');
                  } else {
                    const catId = Number(val);
                    setBulkPriceCategoryId(catId);
                    const matched = categories.find(c => c.id === catId);
                    if (matched) setBulkUpdateBasePrice(matched.defaultBasePrice);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500 font-mono"
              >
                <option value="keep">Keep Current Player Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Default: ₹{(c.defaultBasePrice / 100000).toFixed(0)} Lakh)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">New Base Price (₹) *</label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={bulkUpdateBasePrice}
                onChange={(e) => setBulkUpdateBasePrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-blue-500 font-mono"
              />
              <p className="text-[10px] text-blue-400 font-mono mt-1">
                {bulkUpdateBasePrice >= 10000000 
                  ? `₹${(bulkUpdateBasePrice / 10000000).toFixed(2)} Crore`
                  : `₹${(bulkUpdateBasePrice / 100000).toFixed(2)} Lakh`}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800">
            <div>
              <div className="font-semibold text-white">Auto-Approve Target Players</div>
              <div className="text-[10px] text-slate-400">Ensure all updated players are marked Approved in the live auction pool</div>
            </div>
            <input
              type="checkbox"
              checked={bulkPriceAutoApprove}
              onChange={(e) => setBulkPriceAutoApprove(e.target.checked)}
              className="w-4 h-4 rounded border-slate-700 text-blue-400 focus:ring-blue-500/20 cursor-pointer"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsBulkPriceModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-extrabold transition shadow-sm disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              {isSubmitting ? 'Updating...' : `Apply Bulk Price (${formatCurrency(bulkUpdateBasePrice)})`}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* SEASON CREATE / EDIT MODAL */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSeason ? 'Edit League Season' : 'Create League Season'}
        subtitle="Configure season metadata, franchise entry amount, purse budgets and registration window"
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Validation Alert Box */}
          {validationErrors.length > 0 && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 space-y-1 animate-in fade-in">
              <div className="flex items-center gap-2 font-bold text-xs text-red-400">
                <AlertCircle className="w-4 h-4" />
                <span>Please fix the following issues:</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] pl-1">
                {validationErrors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Season Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Saurashtra Premier League 2027"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Short Code *</label>
              <input
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g. SPL-2027"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white uppercase focus:border-blue-500 focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none font-mono"
              >
                <option value={SeasonStatus.Draft}>Draft</option>
                <option value={SeasonStatus.Active}>Active</option>
                <option value={SeasonStatus.Completed}>Completed</option>
                <option value={SeasonStatus.Archived}>Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Season highlights, details, or sponsor branding..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Franchise Financials */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="text-[11px] font-bold text-blue-400 font-mono uppercase flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5" />
              <span>Franchise Financial Configurations</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 font-semibold mb-1 text-[11px]">
                  Franchise Entry Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={formData.franchiseRegistrationFee}
                  onChange={(e) => setFormData({ ...formData, franchiseRegistrationFee: e.target.value })}
                  placeholder="0 (Free Entry)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-500 focus:outline-none font-mono"
                />
                <p className="text-[10px] text-slate-500 mt-1">Set 0 for Free Entry</p>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1 text-[11px]">
                  Default Team Purse (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={formData.franchiseDefaultPurse}
                  onChange={(e) => setFormData({ ...formData, franchiseDefaultPurse: e.target.value })}
                  placeholder="1000000000 (100 Cr)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-500 focus:outline-none font-mono"
                />
                <p className="text-[10px] text-blue-400 font-mono mt-1">
                  ₹{(Number(formData.franchiseDefaultPurse || 0) / 10000000).toFixed(2)} Crore
                </p>
              </div>
            </div>
          </div>

          {/* Tournament Dates */}
          <div className="grid grid-cols-2 gap-3">
            <DateInput
              label="Tournament Start Date *"
              value={formData.startDate}
              onChange={(val) => setFormData({ ...formData, startDate: val })}
              required
            />
            <DateInput
              label="Tournament End Date *"
              value={formData.endDate}
              onChange={(val) => setFormData({ ...formData, endDate: val })}
              required
            />
          </div>

          {/* Registration Window */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="text-[11px] font-bold text-blue-400 font-mono uppercase flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Public Registration Window (Optional)</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <DateInput
                label="Registration Opens"
                value={formData.registrationStartDate}
                onChange={(val) => setFormData({ ...formData, registrationStartDate: val })}
              />
              <DateInput
                label="Registration Closes"
                value={formData.registrationEndDate}
                onChange={(val) => setFormData({ ...formData, registrationEndDate: val })}
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-extrabold transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : editingSeason ? 'Update Season' : 'Create Season'}
            </button>
          </div>
        </form>
      </Modal>
      {/* Custom Confirmation Popup Dialog */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmText={confirmDialog.confirmText}
        cancelText={confirmDialog.cancelText}
        confirmVariant={confirmDialog.confirmVariant}
        isLoading={isSubmitting}
      />
    </div>
  );
};