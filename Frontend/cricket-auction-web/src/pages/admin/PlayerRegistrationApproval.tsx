import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { PlayerRegistration, PlayerCategory, RegistrationStatus, Player, Auction } from '../../types';
import { playerApi } from '../../api/playerApi';
import { auctionApi } from '../../api/auctionApi';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { CheckCircle2, XCircle, Clock, ShieldCheck, Filter, Sparkles, Plus, Search, UserCheck, RefreshCw } from 'lucide-react';
import { Modal } from '../../components/common/Modal';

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
  
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | ''>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | ''>('');
  const [customBasePrice, setCustomBasePrice] = useState<number>(5000000);
  const [setNumber, setSetNumber] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      const [auctionsData, catsData, playersData] = await Promise.all([
        auctionApi.getAuctions(),
        playerApi.getCategories(),
        playerApi.getPlayers({ pageSize: 200 })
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

      const regsData = await playerApi.getRegistrations(currentAuctionId, { status: filterStatus });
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
  }, [filterStatus, selectedAuctionId, searchParams]);

  const handleApprove = async (id: number, status: number) => {
    try {
      await playerApi.approveRegistration({
        registrationId: id,
        isApproved: status === RegistrationStatus.Approved
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenRegisterModal = () => {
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
        jerseyNumber: setNumber
      });
      // Auto approve to ensure they are ready for the auction queue
      if (res && res.id) {
        await playerApi.approveRegistration({ registrationId: res.id, isApproved: true });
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
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      reg.playerName?.toLowerCase().includes(term) ||
      reg.country?.toLowerCase().includes(term) ||
      reg.categoryName?.toLowerCase().includes(term)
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
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-amber-500/40 text-xs font-bold text-amber-300 focus:outline-none"
          >
            {auctions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.seasonName || 'Season'})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleBulkRegisterAll}
            disabled={isBulkRegistering}
            className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 text-xs font-bold flex items-center space-x-1.5 transition disabled:opacity-50"
            title="Register all master pool players to the current auction in one click"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isBulkRegistering ? 'animate-spin' : ''}`} />
            <span>{isBulkRegistering ? 'Registering...' : '⚡ Bulk Register All Players'}</span>
          </button>

          <button
            onClick={handleOpenRegisterModal}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center space-x-1.5 transition shadow-lg shadow-amber-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Register Player</span>
          </button>

          <select
            value={filterStatus === undefined ? '' : filterStatus}
            onChange={(e) => setFilterStatus(e.target.value === '' ? undefined : parseInt(e.target.value))}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          >
            <option value="">All Registrations</option>
            <option value={RegistrationStatus.Pending}>Pending Only</option>
            <option value={RegistrationStatus.Approved}>Approved Only</option>
            <option value={RegistrationStatus.Rejected}>Rejected</option>
          </select>
        </div>
      </PageHeader>

      {/* Season / Auction Filter Active Notification */}
      {(searchParams.get('seasonId') || searchParams.get('auctionId')) && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-between text-xs text-emerald-300 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <Filter className="w-4 h-4 text-emerald-400" />
            <span>
              Showing Player Registrations for Tournament: <strong>{auctions.find(a => a.id === selectedAuctionId)?.name || `Tournament #${selectedAuctionId}`}</strong>
            </span>
          </div>
          <button 
            onClick={() => setSearchParams({})}
            className="px-3 py-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
          >
            <span>Show All</span>
          </button>
        </div>
      )}

      {/* Dynamic Player Categories Strip */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/60">
        <div className="text-xs font-bold text-slate-400 font-mono uppercase mb-3 flex items-center space-x-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Active Auction Categories & Base Price Brackets</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {categories.map((cat) => (
            <div key={cat.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-xs font-bold text-amber-300 font-display">{cat.name}</div>
              <div className="text-sm font-black text-white font-mono mt-1">
                {formatCurrency(cat.defaultBasePrice)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Search and Table Filter */}
      <div className="glass-panel p-3.5 rounded-2xl border border-slate-800 bg-slate-900/60 flex items-center space-x-2">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Filter registered players by name, category, or country..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
        />
      </div>

      {/* Registrations Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800 bg-slate-950/60 font-mono uppercase">
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Base Price</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredRegistrations.map((reg) => (
                <tr key={reg.id} className="hover:bg-slate-800/40 transition">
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
                          {reg.country} {reg.isOverseas && <span className="text-amber-400 font-bold">• Overseas</span>}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 font-semibold text-slate-300">
                    {formatPlayerType(reg.playerType)}
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-bold">
                      {reg.categoryName}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right font-mono font-bold text-amber-400 text-sm">
                    {formatCurrency(reg.basePrice)}
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    {reg.registrationStatus === RegistrationStatus.Approved && (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase font-mono">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Approved</span>
                      </span>
                    )}
                    {reg.registrationStatus === RegistrationStatus.Pending && (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-bold uppercase font-mono">
                        <Clock className="w-3 h-3" />
                        <span>Pending</span>
                      </span>
                    )}
                    {reg.registrationStatus === RegistrationStatus.Rejected && (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[10px] font-bold uppercase font-mono">
                        <XCircle className="w-3 h-3" />
                        <span>Rejected</span>
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      {reg.registrationStatus !== RegistrationStatus.Approved && (
                        <button
                          onClick={() => handleApprove(reg.id, RegistrationStatus.Approved)}
                          className="px-3 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/40 text-xs font-bold transition"
                        >
                          Approve
                        </button>
                      )}
                      {reg.registrationStatus !== RegistrationStatus.Rejected && (
                        <button
                          onClick={() => handleApprove(reg.id, RegistrationStatus.Rejected)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 text-xs font-bold transition"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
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
            <label className="block text-slate-300 font-semibold mb-1">Select Player from Pool</label>
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(Number(e.target.value))}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
            >
              {allPlayers.map((p) => (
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
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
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
                step={500000}
                min={1000000}
                required
                value={customBasePrice}
                onChange={(e) => setCustomBasePrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none font-mono"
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none font-mono"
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
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold uppercase tracking-wider shadow-lg shadow-amber-500/20 disabled:opacity-50"
            >
              {submitting ? 'Registering...' : 'Register & Approve'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
