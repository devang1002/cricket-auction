import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { DateInput } from '../../components/common/DateInput';
import { Auction, AuctionType, AuctionStatus, Season, AuctionQueueItem, Player, Team } from '../../types';
import { auctionApi } from '../../api/auctionApi';
import { biddingApi } from '../../api/biddingApi';
import { playerApi } from '../../api/playerApi';
import { teamApi } from '../../api/teamApi';
import { formatDate, formatCurrency, formatPlayerType, getAuctionStatusBadge } from '../../utils/formatters';
import { Plus, Play, Layers, ListOrdered, Sparkles, Sliders, Trash2, Edit2, ArrowRight, StopCircle, UserPlus, RefreshCw, CheckCircle2, Trophy, RotateCcw, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export const AuctionManagement: React.FC = () => {
  const { user, isSuperAdmin, isAdmin, isTeamManager, isViewer } = useAuth();
  const hasAdmin = isSuperAdmin || isAdmin;

  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedAuction, setSelectedAuction] = useState<Auction | null>(null);
  const [queue, setQueue] = useState<AuctionQueueItem[]>([]);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [selectedPlayerToAdd, setSelectedPlayerToAdd] = useState<number | ''>('');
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
    onConfirm: () => { },
  });

  const [addSetNumber, setAddSetNumber] = useState<number>(1);
  const [isAddingPlayer, setIsAddingPlayer] = useState(false);
  const [isBulkPopulating, setIsBulkPopulating] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isQueueModalOpen, setIsQueueModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    seasonId: 1,
    name: '',
    auctionType: AuctionType.MegaAuction,
    startDate: new Date().toISOString().split('T')[0],
    status: AuctionStatus.Draft,
    description: '',
    bidTimerSeconds: 20
  });

  const fetchData = async () => {
    try {
      const [auctionsData, seasonsData, teamsData] = await Promise.all([
        auctionApi.getAuctions(),
        auctionApi.getSeasons(),
        teamApi.getTeams()
      ]);
      setAuctions(Array.isArray(auctionsData) ? auctionsData : []);
      setSeasons(Array.isArray(seasonsData) ? seasonsData : []);
      setTeams(Array.isArray(teamsData) ? teamsData : []);
      if (Array.isArray(seasonsData) && seasonsData.length > 0) {
        setFormData((prev) => ({ ...prev, seasonId: seasonsData[0].id }));
      }
    } catch (e) {
      console.error(e);
      setAuctions([]);
      setSeasons([]);
      setTeams([]);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const isSeasonVisible = (season: Season): boolean => {
    if (hasAdmin) return true;
    const isCreatedByUser = Boolean(
      (season.createdBy && user?.username && season.createdBy.toLowerCase() === user.username.toLowerCase()) ||
      (season.createdBy && user?.fullName && season.createdBy.toLowerCase() === user.fullName.toLowerCase()) ||
      (user?.username && localStorage.getItem(`season_creator_${season.id}`) === user.username.toLowerCase()) ||
      (user?.username && localStorage.getItem(`season_created_by_${user.username.toLowerCase()}_${season.id}`) === 'true')
    );
    if (isCreatedByUser) return true;

    return teams.some(t => {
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
  };

  const visibleSeasons = seasons.filter(isSeasonVisible);
  const visibleSeasonIdSet = new Set(visibleSeasons.map(s => s.id));
  const visibleAuctions = auctions.filter(a => hasAdmin || visibleSeasonIdSet.has(a.seasonId));

  const handleOpenCreate = () => {
    setFormData({
      seasonId: visibleSeasons[0]?.id || seasons[0]?.id || 1,
      name: '',
      auctionType: AuctionType.MegaAuction,
      startDate: new Date().toISOString().split('T')[0],
      status: AuctionStatus.Draft,
      description: '',
      bidTimerSeconds: 20
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await auctionApi.createAuction(formData);
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleViewQueue = async (auction: Auction) => {
    setSelectedAuction(auction);
    setIsQueueModalOpen(true);
    try {
      const [data, playersRes] = await Promise.all([
        auctionApi.getAuctionQueue(auction.id),
        playerApi.getPlayers({ pageSize: 1000 })
      ]);
      setQueue(data);
      const players = playersRes.items || [];
      setAllPlayers(players);
      if (players.length > 0) {
        setSelectedPlayerToAdd(players[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateQueue = async () => {
    if (!selectedAuction) return;
    try {
      const data = await auctionApi.generateQueue(selectedAuction.id, 'ByCategory');
      setQueue(data);
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || 'Error generating queue');
    }
  };

  const handleAddPlayerToQueue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAuction || !selectedPlayerToAdd) return;
    setIsAddingPlayer(true);
    try {
      await auctionApi.addPlayerToQueue(selectedAuction.id, Number(selectedPlayerToAdd), addSetNumber);
      const data = await auctionApi.getAuctionQueue(selectedAuction.id);
      setQueue(data);
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || 'Failed to add player to queue');
    } finally {
      setIsAddingPlayer(false);
    }
  };

  const handleRemoveFromQueue = async (playerId: number) => {
    if (!selectedAuction) return;
    try {
      await auctionApi.removePlayerFromQueue(selectedAuction.id, playerId);
      const data = await auctionApi.getAuctionQueue(selectedAuction.id);
      setQueue(data);
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || 'Failed to remove player from queue');
    }
  };

  const handleBulkRegisterAndQueue = async () => {
    if (!selectedAuction) return;
    setIsBulkPopulating(true);
    try {
      const [cats, playersRes] = await Promise.all([
        playerApi.getCategories(),
        playerApi.getPlayers({ pageSize: 1000 })
      ]);
      const defaultCat = cats[0]?.id || 1;
      const defaultBase = cats[0]?.defaultBasePrice || 5000000;
      const playerIds = (playersRes.items || []).map(p => p.id);

      if (playerIds.length > 0) {
        await playerApi.bulkRegisterPlayers(selectedAuction.id, playerIds, defaultCat, defaultBase);
      }

      const queueData = await auctionApi.generateQueue(selectedAuction.id, 'ByCategory');
      setQueue(queueData);
      await fetchData();
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || 'Error auto-populating queue');
    } finally {
      setIsBulkPopulating(false);
    }
  };

  const handleStartAuction = async (auctionId: number) => {
    try {
      await biddingApi.startAuction(auctionId);
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCompleteAuction = (auctionId: number) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Officially End Auction',
      message: 'Are you sure you want to officially end this auction? No further bids will be accepted.',
      confirmText: 'End Auction',
      cancelText: 'Cancel',
      confirmVariant: 'warning',
      onConfirm: async () => {
        try {
          await biddingApi.completeAuction(auctionId);
          await fetchData();
        } catch (err) {
          console.error(err);
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const [syncingAuctionId, setSyncingAuctionId] = useState<number | null>(null);

  const handleSyncToCricketHeroes = async (auctionId: number) => {
    setSyncingAuctionId(auctionId);
    try {
      const res = await auctionApi.syncToCricketHeroes(auctionId);
      if (res?.success) {
        alert(res.message || 'Squads and sold players published to CricHeroes successfully! You can now start match scoring.');
      } else {
        alert('Published squads to CricHeroes successfully!');
      }
      await fetchData();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to sync squads to CricHeroes.');
    } finally {
      setSyncingAuctionId(null);
    }
  };

  const handleResetAuction = (auctionId: number) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Reset & Restart Auction',
      message: 'This will reset the auction back to Ready status, return all players back to the queue (Round 1), refund purchased player costs back to franchise purses, and clear squad allocations for this auction. Are you sure you want to proceed?',
      confirmText: 'Reset Auction',
      cancelText: 'Cancel',
      confirmVariant: 'warning',
      onConfirm: async () => {
        try {
          await biddingApi.resetAuction(auctionId);
          await fetchData();
        } catch (err) {
          console.error(err);
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleDeleteAuction = (auctionId: number) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Auction Event',
      message: 'Are you sure you want to delete this auction event? This cannot be undone.',
      confirmText: 'Delete Auction',
      cancelText: 'Cancel',
      confirmVariant: 'danger',
      onConfirm: async () => {
        try {
          await auctionApi.deleteAuction(auctionId);
          await fetchData();
        } catch (err) {
          console.error(err);
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <PageHeader
        title="Auction Events & Queues"
        subtitle="Schedule auctions, manage participant pools and generate player bidding sets"
        badge={hasAdmin ? 'ADMIN' : isTeamManager ? 'FRANCHISE' : isViewer ? 'PLAYER' : 'AUCTION EVENT'}
      >
        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-bold text-xs flex items-center space-x-2 transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Auction Event</span>
        </button>
      </PageHeader>

      {visibleAuctions.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 border border-slate-800 bg-slate-900/50 text-center flex flex-col items-center justify-center space-y-4 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-blue-600/10 border border-slate-800 flex items-center justify-center text-blue-400">
            <Layers className="w-8 h-8" />
          </div>
          <div className="max-w-md">
            <h3 className="text-lg font-black text-white font-display">No Auction Events Scheduled</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              No auctions found for your accessible tournaments. Click below to schedule a new mega auction or mini auction event.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-extrabold text-xs flex items-center space-x-2 transition shadow-sm cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>+ Schedule New Auction Event</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleAuctions.map((auction) => {
            const badge = getAuctionStatusBadge(auction.status);
            return (
              <div
                key={auction.id}
                className="glass-panel rounded-2xl p-5 border border-slate-800 bg-slate-900/70 flex flex-col justify-between hover:border-slate-700 transition"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-slate-400 font-mono">
                      {auction.seasonName || 'Season 2027'}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border font-mono ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-white font-display mt-2">{auction.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                    {auction.description || 'Official PCL bidding event with dynamic purse rules.'}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-xs font-mono text-slate-400">
                    <div>
                      <span>Date: </span>
                      <span className="text-slate-200 font-bold">{formatDate(auction.startDate)}</span>
                    </div>
                    <div>
                      <span>Timer: </span>
                      <span className="text-blue-400 font-bold">{auction.bidTimerSeconds || 20}s</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => handleViewQueue(auction)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center space-x-1 transition"
                      title="View & generate player queue sets"
                    >
                      <ListOrdered className="w-3.5 h-3.5 text-blue-400" />
                      <span>Queue</span>
                    </button>

                    {auction.status !== AuctionStatus.Live && auction.status !== AuctionStatus.Completed && (
                      <button
                        onClick={() => handleStartAuction(auction.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-600/15 text-blue-400 hover:bg-blue-600/30 border border-blue-600/30 text-xs font-bold flex items-center space-x-1 transition"
                        title="Start live auction"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Start</span>
                      </button>
                    )}

                    {auction.status === AuctionStatus.Completed && (
                      <>
                        <button
                          onClick={() => handleSyncToCricketHeroes(auction.id)}
                          disabled={syncingAuctionId === auction.id}
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 text-cyan-300 hover:bg-cyan-600/30 border border-cyan-500/30 text-xs font-bold flex items-center space-x-1 transition cursor-pointer"
                          title="Publish squads and sold players directly to CricHeroes for match scoring"
                        >
                          <Radio className="w-3.5 h-3.5 text-cyan-400" />
                          <span>{syncingAuctionId === auction.id ? 'Syncing...' : 'Publish to CricHeroes'}</span>
                        </button>
                        <button
                          onClick={() => handleResetAuction(auction.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-600/15 text-blue-400 hover:bg-blue-600/30 border border-blue-600/30 text-xs font-bold flex items-center space-x-1 transition cursor-pointer"
                          title="Reset auction state to Ready and return players to queue"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset</span>
                        </button>
                      </>
                    )}

                    {(auction.status === AuctionStatus.Live || auction.status === AuctionStatus.Paused) && (
                      <button
                        onClick={() => handleCompleteAuction(auction.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/40 text-xs font-bold flex items-center space-x-1 transition"
                        title="Officially end / close this auction"
                      >
                        <StopCircle className="w-3.5 h-3.5" />
                        <span>End</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center space-x-1.5">
                    {isSuperAdmin && (
                      <button
                        onClick={() => handleDeleteAuction(auction.id)}
                        className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition"
                        title="Delete auction"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <Link
                      to={`/auction/${auction.id}`}
                      className="px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 border border-slate-800 text-xs font-bold flex items-center space-x-1 transition"
                    >
                      <span>Floor</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Auction Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Schedule New Auction Event"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">League Season</label>
            <select
              value={formData.seasonId}
              onChange={(e) => setFormData({ ...formData, seasonId: parseInt(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
            >
              {visibleSeasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Auction Event Name</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. PCL 2027 Mega Auction"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Auction Type</label>
              <select
                value={formData.auctionType}
                onChange={(e) => setFormData({ ...formData, auctionType: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
              >
                <option value={AuctionType.MegaAuction}>Mega Auction</option>
                <option value={AuctionType.MiniAuction}>Mini Auction</option>
                <option value={AuctionType.ReplacementAuction}>Replacement Auction</option>
                <option value={AuctionType.SpecialAuction}>Special Auction</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
              >
                <option value={AuctionStatus.Draft}>Draft</option>
                <option value={AuctionStatus.Scheduled}>Scheduled</option>
                <option value={AuctionStatus.RegistrationOpen}>Registration Open</option>
                <option value={AuctionStatus.Ready}>Ready</option>
                <option value={AuctionStatus.Live}>Live</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <DateInput
              label="Start Date"
              required
              value={formData.startDate}
              onChange={(val) => setFormData({ ...formData, startDate: val })}
            />
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Default Bid Timer (Seconds)</label>
              <input
                type="number"
                min={5}
                max={120}
                value={formData.bidTimerSeconds}
                onChange={(e) => setFormData({ ...formData, bidTimerSeconds: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-bold uppercase tracking-wider shadow-sm"
            >
              Save Auction
            </button>
          </div>
        </form>
      </Modal>

      {/* Queue Modal */}
      <Modal
        isOpen={isQueueModalOpen}
        onClose={() => setIsQueueModalOpen(false)}
        title={`Auction Queue Sets: ${selectedAuction?.name}`}
        subtitle="Manage the sequencing of player sets for the live auction floor"
        maxWidth="2xl"
      >
        <div className="space-y-4">
          {/* Quick Add Player to Queue Bar */}
          <form onSubmit={handleAddPlayerToQueue} className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="text-xs font-bold text-slate-200 flex items-center space-x-1.5 font-mono uppercase">
              <UserPlus className="w-4 h-4 text-blue-400" />
              <span>Add Player to Live Queue</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
              <div className="sm:col-span-8">
                <select
                  value={selectedPlayerToAdd}
                  onChange={(e) => setSelectedPlayerToAdd(Number(e.target.value))}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-blue-500 focus:outline-none text-xs"
                >
                  {allPlayers.map((p) => {
                    const isAlreadyQueued = queue.some(q => q.playerId === p.id);
                    return (
                      <option key={p.id} value={p.id}>
                        {p.displayName} ({p.country} • {formatPlayerType(p.playerType)}) {isAlreadyQueued ? '✓ Queued' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="sm:col-span-2">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={addSetNumber}
                  onChange={(e) => setAddSetNumber(Number(e.target.value))}
                  placeholder="Set #"
                  title="Queue Set Number"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-center focus:border-blue-500 focus:outline-none font-mono text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={isAddingPlayer || !selectedPlayerToAdd}
                  className="w-full h-full py-2 rounded-xl bg-blue-600 hover:bg-blue-600 text-white font-bold text-xs flex items-center justify-center space-x-1 transition disabled:opacity-50"
                >
                  <span>{isAddingPlayer ? 'Adding...' : '➕ Add'}</span>
                </button>
              </div>
            </div>
          </form>

          {/* Action Bar & Stats */}
          <div className="flex flex-wrap items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 gap-2">
            <span className="text-xs text-slate-400 font-mono">
              Total Queue Items: <strong className="text-blue-400 font-bold">{queue.length}</strong>
            </span>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleBulkRegisterAndQueue}
                disabled={isBulkPopulating}
                className="px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-300 border border-slate-800 text-xs font-bold hover:bg-blue-600/30 flex items-center space-x-1.5 transition disabled:opacity-50"
                title="Automatically registers all players in the pool and generates sets"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isBulkPopulating ? 'animate-spin' : ''}`} />
                <span>{isBulkPopulating ? 'Populating...' : '⚡ Auto-Queue All Pool Players'}</span>
              </button>

              <button
                type="button"
                onClick={handleGenerateQueue}
                className="px-3 py-1.5 rounded-lg bg-blue-600/15 text-blue-300 border border-blue-600/30 text-xs font-bold hover:bg-blue-600/30 flex items-center space-x-1.5 transition"
                title="Organize registered players into category sets"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Organize Sets</span>
              </button>
            </div>
          </div>

          {/* Queue List */}
          <div className="max-h-96 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
            {queue.length > 0 ? (
              queue.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs hover:border-slate-700 transition"
                >
                  <div className="flex items-center space-x-3">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-blue-400 font-bold font-mono text-[11px]">
                      Set {item.setNumber} • #{item.orderIndex}
                    </span>
                    <div>
                      <div className="font-bold text-white text-sm">{item.playerName}</div>
                      <div className="text-[10px] text-slate-400">
                        {formatPlayerType(item.playerType)} • {item.country} {item.categoryName ? `• ${item.categoryName}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="text-right font-mono font-bold text-blue-400">
                      {formatCurrency(item.basePrice)}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFromQueue(item.playerId)}
                      className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition"
                      title="Remove player from queue"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-xs text-slate-500 py-8 text-center font-mono">
                No players currently in queue. Use "Add Player to Live Queue" above or click "⚡ Auto-Queue All Pool Players".
              </div>
            )}
          </div>
        </div>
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
      />
    </div>
  );
};