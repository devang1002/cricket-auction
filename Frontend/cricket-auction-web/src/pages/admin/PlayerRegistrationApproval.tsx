import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { PlayerRegistration, PlayerCategory, RegistrationStatus, Player, Auction } from '../../types';
import { playerApi } from '../../api/playerApi';
import { auctionApi } from '../../api/auctionApi';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { CheckCircle2, XCircle, Clock, ShieldCheck, Filter, Sparkles, Plus, Search, UserCheck, RefreshCw, Sliders, Edit2, Check, DollarSign } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { ConfirmModal } from '../../components/common/ConfirmModal';

export const PlayerRegistrationApproval: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(0);
  const [registrations, setRegistrations] = useState<PlayerRegistration[]>([]);
  const [categories, setCategories] = useState<PlayerCategory[]>([]);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<number | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isBulkRegistering, setIsBulkRegistering] = useState(false);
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

  
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | ''>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | ''>('');
  const [customBasePrice, setCustomBasePrice] = useState<number>(5000000);
  const [setNumber, setSetNumber] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [modalPlayerSearch, setModalPlayerSearch] = useState('');

  const filteredModalPlayers = useMemo(() => {
    if (!modalPlayerSearch.trim()) return allPlayers;
    const term = modalPlayerSearch.trim().toLowerCase();
    return allPlayers.filter(p =>
      (p.displayName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Player').toLowerCase().includes(term) ||
      (p.country || '').toLowerCase().includes(term) ||
      (formatPlayerType(p.playerType) || '').toLowerCase().includes(term)
    );
  }, [allPlayers, modalPlayerSearch]);

  useEffect(() => {
    if (filteredModalPlayers.length > 0 && !filteredModalPlayers.some(p => p.id === selectedPlayerId)) {
      setSelectedPlayerId(filteredModalPlayers[0].id);
    }
  }, [filteredModalPlayers]);

  // Edit Registration Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingReg, setEditingReg] = useState<PlayerRegistration | null>(null);
  const [editCategoryId, setEditCategoryId] = useState<number>(1);
  const [editBasePrice, setEditBasePrice] = useState<number>(5000000);
  const [editSetNumber, setEditSetNumber] = useState<number>(1);

  // Multi-Select and Bulk Update State
  const [selectedRegIds, setSelectedRegIds] = useState<number[]>([]);
  const [isBulkPriceModalOpen, setIsBulkPriceModalOpen] = useState(false);
  const [bulkPriceTargetScope, setBulkPriceTargetScope] = useState<'selected' | 'all' | 'pending' | 'approved'>('selected');
  const [bulkPriceCategoryId, setBulkPriceCategoryId] = useState<number | 'keep'>('keep');
  const [bulkUpdateBasePrice, setBulkUpdateBasePrice] = useState<number>(5000000);
  const [bulkPriceSetNumber, setBulkPriceSetNumber] = useState<number | 'keep'>('keep');
  const [bulkPriceAutoApprove, setBulkPriceAutoApprove] = useState<boolean>(true);

  const fetchData = async () => {
    try {
      const [auctionsData, catsData, playersData] = await Promise.all([
        auctionApi.getAuctions(),
        playerApi.getCategories(),
        playerApi.getPlayers({ pageSize: 1000 })
      ]);
      const auctionsList = Array.isArray(auctionsData) ? auctionsData : [];
      setAuctions(auctionsList);
      
      const querySeasonId = searchParams.get('seasonId');
      const queryAuctionId = searchParams.get('auctionId');
      let currentAuctionId = selectedAuctionId;

      if (queryAuctionId && auctionsList.some(a => a.id === Number(queryAuctionId))) {
        currentAuctionId = Number(queryAuctionId);
        setSelectedAuctionId(currentAuctionId);
      } else if (querySeasonId) {
        const matchAuction = auctionsList.find(a => a.seasonId === Number(querySeasonId));
        if (matchAuction) {
          currentAuctionId = matchAuction.id;
          setSelectedAuctionId(matchAuction.id);
        }
      } else if (!currentAuctionId && auctionsList.length > 0) {
        currentAuctionId = auctionsList[0].id;
        setSelectedAuctionId(auctionsList[0].id);
      }
      currentAuctionId = currentAuctionId || 1;

      const regsData = await playerApi.getRegistrations(currentAuctionId);
      setRegistrations(regsData);
      setCategories(catsData);
      setAllPlayers(playersData.items || []);
      if (catsData.length > 0 && !selectedCategoryId) {
        setSelectedCategoryId(catsData[0].id);
        setCustomBasePrice(catsData[0].defaultBasePrice);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedAuctionId, searchParams]);

  const isPendingStatus = (status: any) =>
    status === RegistrationStatus.Pending || Number(status) === 1 || String(status).toLowerCase() === 'pending';
  const isApprovedStatus = (status: any) =>
    status === RegistrationStatus.Approved || Number(status) === 2 || String(status).toLowerCase() === 'approved';
  const isRejectedStatus = (status: any) =>
    status === RegistrationStatus.Rejected || Number(status) === 3 || String(status).toLowerCase() === 'rejected';

  const pendingCount = registrations.filter(r => isPendingStatus(r.registrationStatus)).length;
  const approvedCount = registrations.filter(r => isApprovedStatus(r.registrationStatus)).length;
  const rejectedCount = registrations.filter(r => isRejectedStatus(r.registrationStatus)).length;

  const handleApprove = async (id: number, status: number) => {
    try {
      setRegistrations(prev => prev.map(r => r.id === id ? { ...r, registrationStatus: status } : r));
      await playerApi.approveRegistration({
        registrationId: id,
        isApproved: status === RegistrationStatus.Approved
      });
      fetchData();
    } catch (err) {
      console.error(err);
      fetchData();
    }
  };

  const handleOpenRegisterModal = () => {
    setModalPlayerSearch('');
    if (allPlayers.length > 0) {
      setSelectedPlayerId(allPlayers[0].id);
    }
    if (categories.length > 0) {
      setSelectedCategoryId(categories[0].id);
      setCustomBasePrice(categories[0].defaultBasePrice);
    }
    setIsRegisterModalOpen(true);
  };

  const handleCategoryChange = (catId: number) => {
    setSelectedCategoryId(catId);
    const matched = categories.find(c => c.id === catId);
    if (matched) {
      setCustomBasePrice(matched.defaultBasePrice);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayerId || !selectedCategoryId) return;
    setSubmitting(true);
    try {
      const res = await playerApi.registerPlayer({
        auctionId: selectedAuctionId,
        playerId: Number(selectedPlayerId),
        categoryId: Number(selectedCategoryId),
        basePrice: customBasePrice,
        customBasePrice: customBasePrice,
        jerseyNumber: setNumber
      });
      // Auto approve to ensure they are ready for the auction queue
      if (res && res.id) {
        await playerApi.approveRegistration({ 
          registrationId: res.id, 
          isApproved: true,
          categoryId: Number(selectedCategoryId),
          finalBasePrice: customBasePrice,
          basePrice: customBasePrice,
          setNumber: setNumber
        });
      }
      setIsRegisterModalOpen(false);
      await fetchData();
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || 'Error registering player');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEditModal = (reg: PlayerRegistration) => {
    setEditingReg(reg);
    setEditCategoryId(reg.categoryId || (categories[0]?.id || 1));
    setEditBasePrice(reg.basePrice || 5000000);
    setEditSetNumber(reg.setNumber || 1);
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReg) return;
    setSubmitting(true);
    try {
      const matchedCat = categories.find(c => c.id === editCategoryId);
      // Optimistic UI update
      setRegistrations(prev =>
        prev.map(r =>
          r.id === editingReg.id
            ? {
                ...r,
                categoryId: editCategoryId,
                categoryName: matchedCat?.name || r.categoryName,
                basePrice: editBasePrice,
                setNumber: editSetNumber,
                registrationStatus: RegistrationStatus.Approved
              }
            : r
        )
      );

      await playerApi.approveRegistration({
        registrationId: editingReg.id,
        isApproved: true,
        categoryId: editCategoryId,
        finalBasePrice: editBasePrice,
        basePrice: editBasePrice,
        setNumber: editSetNumber
      });

      setIsEditModalOpen(false);
      setEditingReg(null);
      await fetchData();
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || 'Failed to update player base price.');
      await fetchData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSelectReg = (id: number) => {
    setSelectedRegIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const handleSelectAllFiltered = (regs: PlayerRegistration[]) => {
    if (selectedRegIds.length === regs.length && regs.length > 0) {
      setSelectedRegIds([]);
    } else {
      setSelectedRegIds(regs.map(r => r.id));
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
    if (!selectedAuctionId) return;

    let targetRegIds: number[] = [];
    if (bulkPriceTargetScope === 'selected') {
      targetRegIds = selectedRegIds;
    } else if (bulkPriceTargetScope === 'pending') {
      targetRegIds = registrations.filter(r => isPendingStatus(r.registrationStatus)).map(r => r.id);
    } else if (bulkPriceTargetScope === 'approved') {
      targetRegIds = registrations.filter(r => isApprovedStatus(r.registrationStatus)).map(r => r.id);
    } else {
      targetRegIds = registrations.map(r => r.id);
    }

    if (targetRegIds.length === 0) {
      alert('No players match the selected scope to update.');
      return;
    }

    setSubmitting(true);
    try {
      const catId = bulkPriceCategoryId === 'keep' ? undefined : Number(bulkPriceCategoryId);
      const setNum = bulkPriceSetNumber === 'keep' ? undefined : Number(bulkPriceSetNumber);
      const matchedCat = catId ? categories.find(c => c.id === catId) : undefined;

      // Optimistic UI update
      setRegistrations(prev =>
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
        auctionId: selectedAuctionId,
        categoryId: catId,
        basePrice: bulkUpdateBasePrice,
        customBasePrice: bulkUpdateBasePrice,
        setNumber: setNum,
        isApproved: bulkPriceAutoApprove ? true : undefined
      });

      setIsBulkPriceModalOpen(false);
      setSelectedRegIds([]);
      await fetchData();
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || 'Failed to bulk update player base prices.');
      await fetchData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkApproveSelected = async () => {
    if (selectedRegIds.length === 0) return;
    setSubmitting(true);
    try {
      setRegistrations(prev =>
        prev.map(r => selectedRegIds.includes(r.id) ? { ...r, registrationStatus: RegistrationStatus.Approved } : r)
      );
      await Promise.all(selectedRegIds.map(id => playerApi.approveRegistration({ registrationId: id, isApproved: true })));
      setSelectedRegIds([]);
      await fetchData();
    } catch (err: any) {
      console.error(err);
      await fetchData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkRejectSelected = () => {
    if (selectedRegIds.length === 0) return;
    setConfirmDialog({
      isOpen: true,
      title: 'Reject Registrations',
      message: `Are you sure you want to reject ${selectedRegIds.length} selected player registration${selectedRegIds.length === 1 ? '' : 's'}?`,
      confirmText: 'Reject Registrations',
      cancelText: 'Cancel',
      confirmVariant: 'danger',
      onConfirm: async () => {
        setSubmitting(true);
        try {
          setRegistrations(prev =>
            prev.map(r => selectedRegIds.includes(r.id) ? { ...r, registrationStatus: RegistrationStatus.Rejected } : r)
          );
          await Promise.all(selectedRegIds.map(id => playerApi.approveRegistration({ registrationId: id, isApproved: false })));
          setSelectedRegIds([]);
          await fetchData();
        } catch (err: any) {
          console.error(err);
          await fetchData();
        } finally {
          setSubmitting(false);
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleBulkRegisterAll = async () => {
    if (!selectedAuctionId || allPlayers.length === 0) return;
    setIsBulkRegistering(true);
    try {
      const defaultCat = categories[0]?.id || 1;
      const defaultBase = categories[0]?.defaultBasePrice || 5000000;
      const playerIds = allPlayers.map(p => p.id);

      await playerApi.bulkRegisterPlayers(selectedAuctionId, playerIds, defaultCat, defaultBase);
      await fetchData();
      alert('All players registered and approved for this auction successfully!');
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || 'Failed to bulk register players');
    } finally {
      setIsBulkRegistering(false);
    }
  };

  const filteredRegistrations = registrations.filter(reg => {
    const isPending = isPendingStatus(reg.registrationStatus);
    const isApproved = isApprovedStatus(reg.registrationStatus);
    const isRejected = isRejectedStatus(reg.registrationStatus);

    if (filterStatus === RegistrationStatus.Pending && !isPending) return false;
    if (filterStatus === RegistrationStatus.Approved && !isApproved) return false;
    if (filterStatus === RegistrationStatus.Rejected && !isRejected) return false;

    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (reg.playerName || '').toLowerCase().includes(term) ||
      (reg.country || '').toLowerCase().includes(term) ||
      (reg.categoryName || '').toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Player Registration & Category Approvals"
        subtitle="Review auction entry requests, set dynamic base prices and approve player pools"
        badge="ADMIN"
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* Auction Selector */}
          <select
            value={selectedAuctionId}
            onChange={(e) => setSelectedAuctionId(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-blue-300 focus:outline-none"
          >
            {auctions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.seasonName || 'Season'})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => handleOpenBulkPriceModal(selectedRegIds.length > 0 ? 'selected' : 'all')}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-extrabold text-xs flex items-center space-x-1.5 transition shadow-sm cursor-pointer"
            title="Bulk update player base prices, categories, and approval status"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>⚡ Bulk Update Base Price</span>
          </button>

          <button
            type="button"
            onClick={handleBulkRegisterAll}
            disabled={isBulkRegistering}
            className="px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-slate-800 text-xs font-bold flex items-center space-x-1.5 transition disabled:opacity-50 cursor-pointer"
            title="Register all master pool players to the current auction in one click"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isBulkRegistering ? 'animate-spin' : ''}`} />
            <span>{isBulkRegistering ? 'Registering...' : 'Bulk Register Pool'}</span>
          </button>

          <button
            onClick={handleOpenRegisterModal}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-bold text-xs flex items-center space-x-1.5 transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register Player</span>
          </button>
        </div>
      </PageHeader>

      {/* Season / Auction Filter Active Notification */}
      {(searchParams.get('seasonId') || searchParams.get('auctionId')) && (
        <div className="p-3.5 bg-blue-600/10 border border-blue-600/30 rounded-2xl flex items-center justify-between text-xs text-blue-300 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <Filter className="w-4 h-4 text-blue-400" />
            <span>
              Showing Player Registrations for Tournament: <strong>{auctions.find(a => a.id === selectedAuctionId)?.name || `Tournament #${selectedAuctionId}`}</strong>
            </span>
          </div>
          <button 
            onClick={() => setSearchParams({})}
            className="px-3 py-1 rounded-xl bg-blue-600/15 hover:bg-blue-600/30 text-blue-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
          >
            <span>Show All</span>
          </button>
        </div>
      )}

      {/* Dynamic Player Categories Strip */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60">
        <div className="text-xs font-bold text-slate-400 font-mono uppercase mb-3 flex items-center space-x-2">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>Active Auction Categories & Base Price Brackets</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {categories.map((cat) => (
            <div key={cat.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-xs font-bold text-blue-300 font-display">{cat.name}</div>
              <div className="text-sm font-black text-white font-mono mt-1">
                {formatCurrency(cat.defaultBasePrice)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Search and Status Filter Tabs */}
      <div className="glass-panel p-3.5 rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter registered players by name, category, or country..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Multi-Selection Floating Action Bar */}
        {selectedRegIds.length > 0 && (
          <div className="p-3 rounded-xl bg-blue-950/80 border border-blue-500/40 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2 text-xs text-blue-200">
              <CheckCircle2 className="w-4 h-4 text-blue-400" />
              <span className="font-bold">{selectedRegIds.length}</span> players selected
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
                onClick={handleBulkApproveSelected}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-400 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-sm"
              >
                <Check className="w-3.5 h-3.5" /> Approve Selected
              </button>
              <button
                type="button"
                onClick={handleBulkRejectSelected}
                className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject Selected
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

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
          <button
            type="button"
            onClick={() => setFilterStatus(undefined)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              filterStatus === undefined
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>All</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-700/80 text-slate-300 font-mono">
              {registrations.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus(RegistrationStatus.Pending)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              filterStatus === RegistrationStatus.Pending
                ? 'bg-blue-600/20 text-blue-300 border border-slate-800 shadow-sm'
                : 'text-slate-400 hover:text-blue-300'
            }`}
          >
            <Clock className="w-3 h-3 text-blue-400" />
            <span>Pending</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-600/20 text-blue-300 font-mono font-bold">
              {pendingCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus(RegistrationStatus.Approved)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              filterStatus === RegistrationStatus.Approved
                ? 'bg-blue-600/15 text-blue-300 border border-blue-600/30 shadow-sm'
                : 'text-slate-400 hover:text-blue-300'
            }`}
          >
            <CheckCircle2 className="w-3 h-3 text-blue-400" />
            <span>Approved</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-600/15 text-blue-300 font-mono font-bold">
              {approvedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus(RegistrationStatus.Rejected)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              filterStatus === RegistrationStatus.Rejected
                ? 'bg-red-500/20 text-red-300 border border-red-500/40 shadow-sm'
                : 'text-slate-400 hover:text-red-300'
            }`}
          >
            <XCircle className="w-3 h-3 text-red-400" />
            <span>Rejected</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-red-500/20 text-red-300 font-mono font-bold">
              {rejectedCount}
            </span>
          </button>
        </div>
      </div>

      {/* Registrations Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800 bg-slate-950/60 font-mono uppercase">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={filteredRegistrations.length > 0 && filteredRegistrations.every(r => selectedRegIds.includes(r.id))}
                    onChange={() => handleSelectAllFiltered(filteredRegistrations)}
                    className="w-3.5 h-3.5 rounded border-slate-700 text-blue-400 focus:ring-blue-500/20 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Base Price</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredRegistrations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                    {filterStatus === RegistrationStatus.Pending && 'No pending player registrations.'}
                    {filterStatus === RegistrationStatus.Approved && 'No approved player registrations.'}
                    {filterStatus === RegistrationStatus.Rejected && 'No rejected player registrations.'}
                    {filterStatus === undefined && 'No player registrations match your filter/search.'}
                  </td>
                </tr>
              ) : (
                filteredRegistrations.map((reg) => {
                  const isPending = isPendingStatus(reg.registrationStatus);
                  const isApproved = isApprovedStatus(reg.registrationStatus);
                  const isRejected = isRejectedStatus(reg.registrationStatus);
                  const isSelected = selectedRegIds.includes(reg.id);

                  return (
                    <tr key={reg.id} className={`transition ${isSelected ? 'bg-blue-950/30' : 'hover:bg-slate-800/40'}`}>
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectReg(reg.id)}
                          className="w-3.5 h-3.5 rounded border-slate-700 text-blue-400 focus:ring-blue-500/20 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-950 border border-slate-700 shrink-0">
                            <img
                              src={reg.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80'}
                              alt={reg.playerName}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=80&auto=format&fit=crop&q=80';
                              }}
                            />
                          </div>
                          <div>
                            <div className="font-bold text-white text-sm">{reg.playerName}</div>
                            <div className="text-[10px] text-slate-400">
                              {reg.country} {reg.isOverseas && <span className="text-blue-400 font-bold">• Overseas</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-slate-300">
                        {formatPlayerType(reg.playerType)}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-md bg-blue-600/15 text-blue-300 border border-slate-800 text-[11px] font-bold">
                          {reg.categoryName}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-blue-400 text-sm">
                        {formatCurrency(reg.basePrice)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {isApproved && (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-blue-600/15 text-blue-400 text-[10px] font-bold uppercase font-mono">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Approved in Pool</span>
                          </span>
                        )}
                        {isPending && (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-blue-600/20 text-blue-400 text-[10px] font-bold uppercase font-mono">
                            <Clock className="w-3 h-3" />
                            <span>Pending Review</span>
                          </span>
                        )}
                        {isRejected && (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-bold uppercase font-mono">
                            <XCircle className="w-3 h-3" />
                            <span>Rejected</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(reg)}
                            className="px-2.5 py-1 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border border-blue-500/30 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                            title="Change Player Base Price & Tier"
                          >
                            <Sliders className="w-3 h-3 text-blue-400" /> Edit Price
                          </button>

                          {isPending ? (
                            <>
                              <button
                                onClick={() => handleApprove(reg.id, RegistrationStatus.Approved)}
                                className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-400 text-slate-950 text-xs font-bold transition shadow-sm cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleApprove(reg.id, RegistrationStatus.Rejected)}
                                className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-bold transition cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          ) : isApproved ? (
                            <button
                              onClick={() => handleApprove(reg.id, RegistrationStatus.Rejected)}
                              className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-bold transition cursor-pointer"
                              title="Reject registration"
                            >
                              Reject
                            </button>
                          ) : (
                            <button
                              onClick={() => handleApprove(reg.id, RegistrationStatus.Approved)}
                              className="px-3 py-1 rounded-lg bg-blue-600/15 hover:bg-blue-600/30 text-blue-300 border border-blue-600/30 text-xs font-bold transition cursor-pointer"
                              title="Re-approve registration"
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Register Player for Auction */}
      <Modal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        title="Register Player for Auction Event"
        subtitle="Assign player to an auction tier, set base price and approve for live bidding"
      >
        <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-300 font-semibold">Select Player from Pool</label>
              <span className="text-[10px] text-slate-400 font-mono">{filteredModalPlayers.length} available</span>
            </div>
            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search player name, country or role (e.g. devang)..."
                value={modalPlayerSearch}
                onChange={(e) => setModalPlayerSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(Number(e.target.value))}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
            >
              {filteredModalPlayers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayName} ({p.country} • {formatPlayerType(p.playerType)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Auction Category / Bracket</label>
            <select
              value={selectedCategoryId}
              onChange={(e) => handleCategoryChange(Number(e.target.value))}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Default: {formatCurrency(c.defaultBasePrice)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Base Price (INR ₹)</label>
              <input
                type="number"
                step="any"
                min={0}
                required
                value={customBasePrice}
                onChange={(e) => setCustomBasePrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Queue Set Number</label>
              <input
                type="number"
                min={1}
                max={20}
                value={setNumber}
                onChange={(e) => setSetNumber(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsRegisterModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-bold uppercase tracking-wider shadow-sm disabled:opacity-50"
            >
              {submitting ? 'Registering...' : 'Register & Approve'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Base Price & Tier for Registered Player */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Edit Base Price: ${editingReg?.playerName}`}
        subtitle="Update auction tier category, base price and queue set number for this player"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Player:</span>
              <strong className="text-white">{editingReg?.playerName}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Country / Role:</span>
              <strong className="text-slate-300">{editingReg?.country || 'India'}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Current Base Price:</span>
              <strong className="text-blue-400">{formatCurrency(editingReg?.basePrice || 0)}</strong>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Auction Category / Bracket</label>
            <select
              value={editCategoryId}
              onChange={(e) => {
                const catId = Number(e.target.value);
                setEditCategoryId(catId);
                const matched = categories.find(c => c.id === catId);
                if (matched) setEditBasePrice(matched.defaultBasePrice);
              }}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-400 focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Default: {formatCurrency(c.defaultBasePrice)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Base Price (INR ₹) *</label>
              <input
                type="number"
                step="any"
                min={0}
                required
                value={editBasePrice}
                onChange={(e) => setEditBasePrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-400 focus:outline-none font-mono"
              />
              <p className="text-[10px] text-blue-400 font-mono mt-1">
                {editBasePrice >= 10000000 
                  ? `₹${(editBasePrice / 10000000).toFixed(2)} Crore`
                  : `₹${(editBasePrice / 100000).toFixed(2)} Lakh`}
              </p>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Queue Set Number</label>
              <input
                type="number"
                min={1}
                max={20}
                value={editSetNumber}
                onChange={(e) => setEditSetNumber(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-400 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end space-x-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold uppercase tracking-wider shadow-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              {submitting ? 'Saving...' : 'Save & Update Base Price'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Bulk Update Base Price & Tier for Registered Players */}
      <Modal
        isOpen={isBulkPriceModalOpen}
        onClose={() => setIsBulkPriceModalOpen(false)}
        title={`Bulk Update Player Base Prices (${auctions.find(a => a.id === selectedAuctionId)?.name || 'Auction'})`}
        subtitle="Batch update auction bracket categories and base prices for players"
      >
        <form onSubmit={handleExecuteBulkPriceUpdate} className="space-y-4 text-xs">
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
                <div className="text-[10px] font-mono opacity-80">({registrations.length})</div>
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
                <div>Pending</div>
                <div className="text-[10px] font-mono opacity-80">({pendingCount})</div>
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
                <div>Approved</div>
                <div className="text-[10px] font-mono opacity-80">({approvedCount})</div>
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
                <option value="keep">Keep Current Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Default: {formatCurrency(c.defaultBasePrice)})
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

          <div className="pt-3 flex justify-end space-x-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsBulkPriceModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-extrabold uppercase tracking-wider shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {submitting ? 'Updating...' : `Apply Bulk Price (${formatCurrency(bulkUpdateBasePrice)})`}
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
        isLoading={submitting}
      />
    </div>
  );
};