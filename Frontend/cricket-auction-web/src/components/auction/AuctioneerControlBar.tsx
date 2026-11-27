import React, { useState, useMemo, useRef, useEffect } from 'react';
import { AuctionStatus, LiveAuctionState, PlayerType, AuctionQueueItem, PlayerAuctionStatus } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { biddingApi } from '../../api/biddingApi';
import { auctionApi } from '../../api/auctionApi';
import {
  Play,
  Pause,
  FastForward,
  CheckCircle2,
  XCircle,
  SkipForward,
  AlertCircle,
  Sparkles,
  Search,
  UserCheck,
  Zap,
  StopCircle,
  Clock,
  RotateCcw,
  Radio
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { ConfirmModal } from '../common/ConfirmModal';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { useLiveAuction } from '../../contexts/LiveAuctionContext';

interface AuctioneerControlBarProps {
  auctionId: number;
  state: LiveAuctionState;
  onRefresh: () => Promise<void>;
}

export const AuctioneerControlBar: React.FC<AuctioneerControlBarProps> = ({
  auctionId,
  state,
  onRefresh
}) => {
  const {
    timerSeconds,
    isTimerPaused,
    isTimerDisabled,
    autoAdvanceOnExpire,
    updateTimerDuration,
    toggleTimerDisabled,
    toggleTimerPaused,
    toggleAutoAdvance
  } = useLiveAuction();

  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [confirmSoldOpen, setConfirmSoldOpen] = useState<boolean>(false);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState<boolean>(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState<boolean>(false);
  const [timerModalOpen, setTimerModalOpen] = useState<boolean>(false);
  const [customTimerInput, setCustomTimerInput] = useState<string>('20');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);

  const handleSyncToCricHeroes = async () => {
    setLoadingAction('SYNC');
    setErrorMsg(null);
    setSyncSuccessMsg(null);
    try {
      const res = await auctionApi.syncToCricketHeroes(auctionId);
      setSyncSuccessMsg(res?.message || 'Squads and sold players published to CricHeroes successfully!');
      await onRefresh();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Failed to publish squads to CricHeroes.');
    } finally {
      setLoadingAction(null);
    }
  };

  // Auto-advance after SOLD or UNSOLD
  const [autoAdvanceCountdown, setAutoAdvanceCountdown] = useState<number | null>(null);
  const [autoAdvanceEnabled, setAutoAdvanceEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('cricket_auction_auto_advance');
    return saved !== null ? saved === 'true' : true;
  });
  const [autoAdvanceDelay, setAutoAdvanceDelay] = useState<number>(() => {
    const saved = localStorage.getItem('cricket_auction_auto_advance_seconds');
    return saved ? Number(saved) : 3;
  });
  const autoAdvanceIntervalRef = useRef<any>(null);

  const cancelAutoAdvance = () => {
    if (autoAdvanceIntervalRef.current) {
      clearInterval(autoAdvanceIntervalRef.current);
      autoAdvanceIntervalRef.current = null;
    }
    setAutoAdvanceCountdown(null);
  };

  const triggerNextNow = async () => {
    cancelAutoAdvance();
    await executeAction('NEXT_PLAYER', () => biddingApi.nextPlayer(auctionId));
  };

  const startAutoAdvance = () => {
    if (!autoAdvanceEnabled) return;
    cancelAutoAdvance();
    let current = autoAdvanceDelay;
    setAutoAdvanceCountdown(current);

    autoAdvanceIntervalRef.current = setInterval(async () => {
      current -= 1;
      if (current <= 0) {
        cancelAutoAdvance();
        try {
          await executeAction('NEXT_PLAYER', () => biddingApi.nextPlayer(auctionId));
        } catch (e) {
          console.error('Auto-advance failed', e);
        }
      } else {
        setAutoAdvanceCountdown(current);
      }
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (autoAdvanceIntervalRef.current) {
        clearInterval(autoAdvanceIntervalRef.current);
      }
    };
  }, []);

  // Spotlight Specific Player Modal State
  const [spotlightModalOpen, setSpotlightModalOpen] = useState(false);
  const [playerSearchText, setPlayerSearchText] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<number | undefined>(undefined);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'ALL' | 'AVAILABLE' | 'SOLD' | 'UNSOLD'>('ALL');
  const [queuePlayers, setQueuePlayers] = useState<AuctionQueueItem[]>([]);
  const [selectedQueueItem, setSelectedQueueItem] = useState<AuctionQueueItem | null>(null);
  const [isLoadingQueue, setIsLoadingQueue] = useState(false);

  const handleOpenSpotlightModal = async () => {
    setPlayerSearchText('');
    setSelectedRoleFilter(undefined);
    setSelectedStatusFilter('ALL');
    setSpotlightModalOpen(true);
    setIsLoadingQueue(true);
    try {
      const items = await auctionApi.getAuctionQueue(auctionId);
      const queueList = Array.isArray(items) ? items : [];
      setQueuePlayers(queueList);
      if (queueList.length > 0) {
        setSelectedQueueItem(queueList[0]);
      } else {
        setSelectedQueueItem(null);
      }
    } catch (err) {
      console.error('Failed to load auction queue', err);
    } finally {
      setIsLoadingQueue(false);
    }
  };

  const isPlayerSold = (item?: AuctionQueueItem | null): boolean => {
    if (!item) return false;
    return (
      item.status === PlayerAuctionStatus.Sold ||
      (item.status as any) === 4 ||
      (item.status as any) === 'Sold' ||
      !!item.winningTeamName ||
      (item.soldPrice !== undefined && item.soldPrice !== null && item.soldPrice > 0)
    );
  };

  const isPlayerUnsold = (item?: AuctionQueueItem | null): boolean => {
    if (!item) return false;
    if (isPlayerSold(item)) return false;
    return (
      item.status === PlayerAuctionStatus.Unsold ||
      (item.status as any) === 5 ||
      (item.status as any) === 'Unsold'
    );
  };

  const isPlayerInAuction = (item?: AuctionQueueItem | null): boolean => {
    if (!item) return false;
    if (isPlayerSold(item) || isPlayerUnsold(item)) return false;
    return (
      item.status === PlayerAuctionStatus.InAuction ||
      (item.status as any) === 3 ||
      (item.status as any) === 'InAuction'
    );
  };

  const statusCounts = useMemo(() => {
    const sold = queuePlayers.filter(q => isPlayerSold(q)).length;
    const unsold = queuePlayers.filter(q => isPlayerUnsold(q)).length;
    const available = queuePlayers.length - sold;
    return { all: queuePlayers.length, sold, unsold, available };
  }, [queuePlayers]);

  const filteredQueuePlayers = useMemo(() => {
    return queuePlayers.filter((q) => {
      const name = q.playerName || '';
      const country = q.country || '';
      const matchesSearch =
        !playerSearchText ||
        name.toLowerCase().includes(playerSearchText.toLowerCase()) ||
        country.toLowerCase().includes(playerSearchText.toLowerCase());
      const matchesRole =
        selectedRoleFilter === undefined || q.playerType === selectedRoleFilter;

      const sold = isPlayerSold(q);
      const unsold = isPlayerUnsold(q);
      const available = !sold;

      let matchesStatus = true;
      if (selectedStatusFilter === 'SOLD') matchesStatus = sold;
      else if (selectedStatusFilter === 'UNSOLD') matchesStatus = unsold;
      else if (selectedStatusFilter === 'AVAILABLE') matchesStatus = available;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [queuePlayers, playerSearchText, selectedRoleFilter, selectedStatusFilter]);

  const handleSpotlightSubmit = async () => {
    if (!selectedQueueItem) return;
    if (isPlayerSold(selectedQueueItem)) {
      setErrorMsg('This player is already SOLD and cannot be auctioned again.');
      return;
    }
    setSpotlightModalOpen(false);
    await executeAction('SPOTLIGHT', () =>
      biddingApi.nextPlayer(auctionId, selectedQueueItem.playerId)
    );
  };

  const executeAction = async (actionName: string, actionFn: () => Promise<unknown>) => {
    setErrorMsg(null);
    setLoadingAction(actionName);
    try {
      await actionFn();
      await onRefresh();
      if (actionName === 'SOLD' || actionName === 'UNSOLD') {
        startAutoAdvance();
      }
    } catch (err: any) {
      const msg = err.message || `Failed to execute ${actionName}`;
      setErrorMsg(msg);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSoldConfirm = async () => {
    setConfirmSoldOpen(false);
    await executeAction('SOLD', () => biddingApi.markSold(auctionId));
  };

  const handleCompleteConfirm = async () => {
    setConfirmCompleteOpen(false);
    await executeAction('COMPLETE', () => biddingApi.completeAuction(auctionId));
  };

  const handleResetConfirm = async () => {
    setConfirmResetOpen(false);
    await executeAction('RESET', () => biddingApi.resetAuction(auctionId));
  };

  const handleUpdateTimer = async (seconds: number) => {
    await executeAction('TIMER', () => biddingApi.updateTimer(auctionId, seconds, false));
  };

  const isCompleted = state.status === AuctionStatus.Completed || (state.status as any) === 8 || (state.status as any) === 'Completed';
  const isLive = state.status === AuctionStatus.Live;
  const isPaused = state.status === AuctionStatus.Paused;
  const hasPlayer = !!state.currentPlayer;
  const hasWinningBid = !!state.currentWinningTeamId;

  return (
    <div className="glass-panel rounded-2xl p-4 border border-slate-800 bg-slate-900/80 shadow-xl">
      <div className="flex flex-col md:flex-row items-center justify-between gap-3">

        {/* Auctioneer Badge */}
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-blue-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-black text-white font-display uppercase tracking-wide">
              Official Auctioneer Console
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              Status: <span className={isCompleted ? "text-blue-400 font-bold" : "text-slate-300 font-bold"}>
                {isCompleted ? 'COMPLETED' : AuctionStatus[state.status]}
              </span>
            </div>
          </div>
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div className="text-xs text-red-400 bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/30 flex items-center space-x-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Sync Success Notification */}
        {syncSuccessMsg && (
          <div className="text-xs text-cyan-300 bg-cyan-500/15 px-3.5 py-2 rounded-xl border border-cyan-500/30 flex items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-400" />
              <span className="font-bold">{syncSuccessMsg}</span>
            </div>
            <a
              href="/heroes/admin/matches"
              className="underline text-white hover:text-cyan-300 font-mono text-[11px] shrink-0"
            >
              Go to Match Scheduler →
            </a>
          </div>
        )}

        {/* Action Buttons Bar */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Auto-Advance Active Countdown Indicator */}
          {autoAdvanceCountdown !== null && !isCompleted && (
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold animate-pulse">
              <FastForward className="w-3.5 h-3.5 text-sand animate-spin" />
              <span>Next in queue in {autoAdvanceCountdown}s...</span>
              <button
                type="button"
                onClick={triggerNextNow}
                className="px-2 py-0.5 rounded-lg bg-crimson hover:bg-crimson-hover text-sand text-[10px] font-black uppercase tracking-wider transition border border-crimson-hover"
              >
                Advance Now
              </button>
              <button
                type="button"
                onClick={cancelAutoAdvance}
                className="px-1.5 py-0.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 text-[10px] transition"
                title="Cancel auto-advance"
              >
                ✕
              </button>
            </div>
          )}

          {/* Completed State Indicator & Restart Button */}
          {isCompleted ? (
              <div className="flex items-center flex-wrap gap-2">
                <div className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-200 font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4 text-sand" />
                  <span>AUCTION CONCLUDED (All Players Completed)</span>
                </div>
                <button
                  type="button"
                  onClick={handleSyncToCricHeroes}
                  disabled={!!loadingAction}
                  className="px-4 py-2 rounded-xl bg-crimson hover:bg-crimson-hover text-sand border border-crimson-hover font-black text-xs flex items-center space-x-1.5 transition shadow-md shadow-crimson/20 cursor-pointer"
                  title="Publish squads and sold players to CricHeroes for match scoring"
                >
                  <Radio className="w-3.5 h-3.5 text-sand" />
                  <span>{loadingAction === 'SYNC' ? 'PUBLISHING TO CRICHEROES...' : 'PUBLISH TO CRICHEROES'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  disabled={!!loadingAction}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs flex items-center space-x-1.5 transition shadow-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESET AUCTION</span>
                </button>
              </div>
              ) : (
              <>
                {/* Start / Pause / Resume */}
                {state.status !== AuctionStatus.Live ? (
                  <button
                    onClick={() => executeAction('START', () => isPaused ? biddingApi.resumeAuction(auctionId) : biddingApi.startAuction(auctionId))}
                    disabled={!!loadingAction}
                    className="px-4 py-2 rounded-xl bg-crimson hover:bg-crimson-hover text-sand font-bold text-xs flex items-center space-x-1.5 transition shadow-md shadow-sm border border-crimson-hover cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current text-sand" />
                    <span>{isPaused ? 'RESUME AUCTION' : 'START AUCTION'}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => executeAction('PAUSE', () => biddingApi.pauseAuction(auctionId))}
                    disabled={!!loadingAction}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center space-x-1.5 transition cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>PAUSE</span>
                  </button>
                )}

                {/* Next Player in Queue */}
                <button
                  onClick={() => {
                    cancelAutoAdvance();
                    executeAction('NEXT_PLAYER', () => biddingApi.nextPlayer(auctionId));
                  }}
                  disabled={!!loadingAction}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs flex items-center space-x-1.5 transition cursor-pointer"
                  title="Bring next player in scheduled queue"
                >
                  <FastForward className="w-3.5 h-3.5 text-sand" />
                  <span>NEXT IN QUEUE</span>
                </button>

                {/* Spotlight Specific Player */}
                <button
                  onClick={handleOpenSpotlightModal}
                  disabled={!!loadingAction}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center space-x-1.5 transition cursor-pointer"
                  title="Search & select any player from pool to bring directly to live table"
                >
                  <Zap className="w-3.5 h-3.5 text-sand" />
                  <span>SPOTLIGHT PLAYER</span>
                </button>

                {/* Floor & Bidding Action Controls - Visible only when Live or Paused */}
                {(isLive || isPaused) && (
                  <>
                    {/* SOLD (Primary High Impact Action) */}
                    <button
                      onClick={() => setConfirmSoldOpen(true)}
                      disabled={!!loadingAction || !hasPlayer || !hasWinningBid}
                      className="px-5 py-2 rounded-xl bg-crimson hover:bg-crimson-hover text-sand font-bold text-xs tracking-wider uppercase flex items-center space-x-1.5 transition shadow-sm disabled:opacity-40 border border-crimson-hover cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-sand" />
                      <span>HAMMER DOWN (SOLD)</span>
                    </button>

                    {/* UNSOLD */}
                    <button
                      onClick={() => executeAction('UNSOLD', () => biddingApi.markUnsold(auctionId))}
                      disabled={!!loadingAction || !hasPlayer}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center space-x-1.5 transition disabled:opacity-40"
                    >
                      <XCircle className="w-3.5 h-3.5 text-slate-400" />
                      <span>UNSOLD</span>
                    </button>

                    {/* SKIP */}
                    <button
                      onClick={() => executeAction('SKIP', () => biddingApi.skipPlayer(auctionId))}
                      disabled={!!loadingAction || !hasPlayer}
                      className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs flex items-center space-x-1 transition disabled:opacity-40"
                      title="Skip current player and move to next"
                    >
                      <SkipForward className="w-3.5 h-3.5 text-slate-400" />
                      <span className="hidden sm:inline">Skip</span>
                    </button>

                    {/* Quick Timer Suite & Settings */}
                    <div className="flex items-center space-x-1.5 pl-2 border-l border-slate-800">
                      {/* Timer Enable / Disable (Manual Mode Toggle) */}
                      <button
                        onClick={() => toggleTimerDisabled()}
                        disabled={!!loadingAction}
                        className={`px-3 py-2 rounded-xl border font-bold text-xs flex items-center space-x-1.5 transition ${isTimerDisabled
                          ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-blue-500/40'
                          }`}
                        title={isTimerDisabled ? "Timer is currently Disabled (Manual Mode). Click to Enable Timer." : "Timer is Active. Click to Disable Timer (Manual Mode)."}
                      >
                        <Clock className={`w-3.5 h-3.5 ${isTimerDisabled ? 'text-slate-400' : 'text-blue-400'}`} />
                        <span>{isTimerDisabled ? 'ENABLE TIMER' : 'DISABLE TIMER'}</span>
                      </button>

                      {/* Pause / Resume Button (when timer is enabled) */}
                      {!isTimerDisabled && (
                        <button
                          onClick={() => toggleTimerPaused()}
                          disabled={!!loadingAction || !isLive}
                          className={`px-2.5 py-2 rounded-xl border font-bold text-xs flex items-center space-x-1 transition ${isTimerPaused
                            ? 'bg-slate-800 border-slate-700 text-blue-400 hover:bg-slate-700'
                            : 'bg-slate-800 border-slate-700 hover:border-blue-500/40 text-slate-200'
                            }`}
                          title={isTimerPaused ? "Resume countdown timer" : "Pause countdown timer"}
                        >
                          {isTimerPaused ? (
                            <>
                              <Play className="w-3 h-3 fill-current" />
                              <span>RESUME</span>
                            </>
                          ) : (
                            <>
                              <Pause className="w-3 h-3 fill-current" />
                              <span>PAUSE</span>
                            </>
                          )}
                        </button>
                      )}

                      {/* Quick Presets */}
                      {!isTimerDisabled && (
                        <>
                          <button
                            onClick={() => handleUpdateTimer(state.remainingTimerSeconds + 10)}
                            disabled={!!loadingAction || !isLive}
                            className="px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-700 hover:border-blue-500/40 text-slate-200 font-mono font-bold text-xs flex items-center space-x-1 transition disabled:opacity-40"
                            title="Add 10 seconds to current countdown"
                          >
                            <span>+10s</span>
                          </button>
                          <button
                            onClick={() => handleUpdateTimer(20)}
                            disabled={!!loadingAction || !isLive}
                            className="px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-700 hover:border-slate-600 text-slate-300 font-mono font-bold text-xs transition disabled:opacity-40"
                            title="Reset countdown to 20 seconds"
                          >
                            20s
                          </button>
                          <button
                            onClick={() => handleUpdateTimer(30)}
                            disabled={!!loadingAction || !isLive}
                            className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 font-mono font-bold text-xs transition disabled:opacity-40"
                            title="Set countdown to 30 seconds"
                          >
                            30s
                          </button>
                        </>
                      )}

                      {/* Timer Settings Modal Trigger */}
                      <button
                        onClick={() => {
                          setCustomTimerInput(String(state.remainingTimerSeconds || 20));
                          setTimerModalOpen(true);
                        }}
                        className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-400 hover:text-white text-xs flex items-center space-x-1 transition"
                        title="Configure countdown timer duration and auto-pass settings"
                      >
                        <Clock className="w-3 h-3 text-blue-400" />
                        <span className="hidden sm:inline">Settings</span>
                      </button>
                    </div>

                    {/* Reset Auction */}
                    <button
                      type="button"
                      onClick={() => setConfirmResetOpen(true)}
                      disabled={!!loadingAction}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 font-bold text-xs flex items-center space-x-1.5 transition ml-1"
                      title="Reset auction state back to Ready and restore player queue"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                      <span>RESET</span>
                    </button>

                    {/* End Auction */}
                    <button
                      onClick={() => setConfirmCompleteOpen(true)}
                      disabled={!!loadingAction}
                      className="px-3 py-2 rounded-xl bg-red-500/15 border border-red-500/40 hover:bg-red-500/25 text-red-400 font-bold text-xs flex items-center space-x-1.5 transition ml-1"
                      title="Officially conclude and close this auction"
                    >
                      <StopCircle className="w-3.5 h-3.5" />
                      <span>END AUCTION</span>
                    </button>
                  </>
                )}
              </>
          )}
            </div>
      </div>

        {/* Modern Full-Screen Centered Spotlight Modal */}
        <Modal
          isOpen={spotlightModalOpen}
          onClose={() => setSpotlightModalOpen(false)}
          title="Spotlight Player on Live Auction Table"
          subtitle="Search and bring any player directly to the live bidding floor with real-time sync"
          maxWidth="3xl"
        >
          <div className="space-y-4 text-xs">

            {/* Search Bar & Role Filters */}
            <div className="space-y-2">
              <div className="flex items-center space-x-2 bg-slate-950 border border-slate-700/80 rounded-2xl px-4 py-3 shadow-inner focus-within:border-crimson transition">
                <Search className="w-4 h-4 text-sand shrink-0" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Type player name (e.g. Yatin Patel, Rohit, Kohli)..."
                  value={playerSearchText}
                  onChange={(e) => setPlayerSearchText(e.target.value)}
                  className="w-full bg-transparent text-white focus:outline-none text-sm font-medium placeholder:text-slate-500"
                />
                {playerSearchText && (
                  <button
                    type="button"
                    onClick={() => setPlayerSearchText('')}
                    className="text-slate-500 hover:text-white text-xs px-2 py-0.5 rounded bg-slate-800"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Filter Pills: Status & Roles */}
              <div className="space-y-1.5">
                {/* Status Filter Tabs */}
                <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => setSelectedStatusFilter('ALL')}
                    className={`px-3 py-1 rounded-xl font-bold transition whitespace-nowrap ${selectedStatusFilter === 'ALL'
                      ? 'bg-crimson text-white shadow-md shadow-sm'
                      : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                  >
                    All Players ({statusCounts.all})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStatusFilter('AVAILABLE')}
                    className={`px-3 py-1 rounded-xl font-bold transition whitespace-nowrap ${selectedStatusFilter === 'AVAILABLE'
                      ? 'bg-crimson text-sand shadow-md shadow-sm'
                      : 'bg-slate-950 border border-slate-800 text-sand/80 hover:text-sand'
                      }`}
                  >
                    Available ({statusCounts.available})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStatusFilter('SOLD')}
                    className={`px-3 py-1 rounded-xl font-bold transition whitespace-nowrap ${selectedStatusFilter === 'SOLD'
                      ? 'bg-crimson text-sand shadow-md shadow-sm'
                      : 'bg-slate-950 border border-slate-800 text-sand hover:text-sand'
                      }`}
                  >
                    🟢 Sold ({statusCounts.sold})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStatusFilter('UNSOLD')}
                    className={`px-3 py-1 rounded-xl font-bold transition whitespace-nowrap ${selectedStatusFilter === 'UNSOLD'
                      ? 'bg-red-500 text-white shadow-md shadow-red-500/20'
                      : 'bg-slate-950 border border-slate-800 text-red-400 hover:text-red-300'
                      }`}
                  >
                    🔴 Unsold ({statusCounts.unsold})
                  </button>
                </div>

                {/* Quick Role Filters */}
                <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSelectedRoleFilter(undefined)}
                    className={`px-2.5 py-0.5 rounded-lg font-semibold transition whitespace-nowrap text-[10px] ${selectedRoleFilter === undefined
                      ? 'bg-slate-800 text-blue-400 border border-blue-500/40'
                      : 'bg-slate-950/60 border border-slate-800/80 text-slate-400 hover:text-white'
                      }`}
                  >
                    All Roles
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRoleFilter(PlayerType.Batsman)}
                    className={`px-2.5 py-0.5 rounded-lg font-semibold transition whitespace-nowrap text-[10px] ${selectedRoleFilter === PlayerType.Batsman
                      ? 'bg-slate-800 text-blue-400 border border-blue-500/40'
                      : 'bg-slate-950/60 border border-slate-800/80 text-slate-400 hover:text-white'
                      }`}
                  >
                    Batsmen
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRoleFilter(PlayerType.Bowler)}
                    className={`px-2.5 py-0.5 rounded-lg font-semibold transition whitespace-nowrap text-[10px] ${selectedRoleFilter === PlayerType.Bowler
                      ? 'bg-slate-800 text-blue-400 border border-blue-500/40'
                      : 'bg-slate-950/60 border border-slate-800/80 text-slate-400 hover:text-white'
                      }`}
                  >
                    Bowlers
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRoleFilter(PlayerType.AllRounder)}
                    className={`px-2.5 py-0.5 rounded-lg font-semibold transition whitespace-nowrap text-[10px] ${selectedRoleFilter === PlayerType.AllRounder
                      ? 'bg-slate-800 text-blue-400 border border-blue-500/40'
                      : 'bg-slate-950/60 border border-slate-800/80 text-slate-400 hover:text-white'
                      }`}
                  >
                    All-Rounders
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRoleFilter(PlayerType.WicketKeeper)}
                    className={`px-2.5 py-0.5 rounded-lg font-semibold transition whitespace-nowrap text-[10px] ${selectedRoleFilter === PlayerType.WicketKeeper
                      ? 'bg-slate-800 text-blue-400 border border-blue-500/40'
                      : 'bg-slate-950/60 border border-slate-800/80 text-slate-400 hover:text-white'
                      }`}
                  >
                    Wicket-Keepers
                  </button>
                </div>
              </div>
            </div>

            {/* Two-Column Grid: List on Left, Selected Preview on Right */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">

              {/* Player Search Result List */}
              <div className="md:col-span-6 max-h-80 overflow-y-auto space-y-1.5 pr-1.5 scrollbar-thin">
                {isLoadingQueue ? (
                  <div className="text-center text-slate-400 py-10 font-mono">Loading auction pool...</div>
                ) : filteredQueuePlayers.length > 0 ? (
                  filteredQueuePlayers.map((q) => {
                    const isSelected = selectedQueueItem?.id === q.id;
                    const isSold = isPlayerSold(q);
                    const isUnsold = isPlayerUnsold(q);
                    const isInAuction = isPlayerInAuction(q);

                    return (
                      <div
                        key={q.id}
                        onClick={() => setSelectedQueueItem(q)}
                        className={`p-2.5 rounded-2xl border transition cursor-pointer flex items-center justify-between ${isSelected
                          ? 'bg-blue-600/20 border-blue-400 text-white shadow-lg'
                          : isSold
                            ? 'bg-blue-950/20 border-blue-500/30 hover:border-blue-500/50 text-slate-300'
                            : isUnsold
                              ? 'bg-red-950/20 border-red-500/30 hover:border-red-500/50 text-slate-300'
                              : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60 text-slate-300'
                          }`}
                      >
                        <div className="flex items-center space-x-3 overflow-hidden">
                          <div className="relative shrink-0 flex items-center justify-center">
                            <PlayerAvatar
                              name={q.playerName}
                              imageUrl={q.playerImage || q.profileImage}
                              role={formatPlayerType(q.playerType)}
                              size="md"
                              shape="rounded"
                            />
                            {isSold && (
                              <span className="absolute inset-0 bg-blue-950/80 flex items-center justify-center text-blue-300 font-black text-[9px] font-mono tracking-wider rounded-2xl">
                                SOLD
                              </span>
                            )}
                          </div>
                          <div className="truncate">
                            <div className="font-bold text-white text-xs truncate flex items-center space-x-1.5">
                              <span>{q.playerName}</span>
                              {q.isOverseas && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700">
                                  OS
                                </span>
                              )}
                            </div>

                            {/* Per-Player Status / Details */}
                            {isSold ? (
                              <div className="text-[10px] text-blue-400 flex items-center space-x-1 mt-0.5 truncate font-mono">
                                <span className="font-bold">✓ {q.winningTeamName || 'Sold'}</span>
                                <span>•</span>
                                <span>{formatCurrency(q.soldPrice || q.basePrice)}</span>
                              </div>
                            ) : isUnsold ? (
                              <div className="text-[10px] text-red-400 flex items-center space-x-1 mt-0.5 font-mono">
                                <span className="font-bold">✕ Unsold in Round 1</span>
                                <span>•</span>
                                <span>{formatCurrency(q.basePrice)}</span>
                              </div>
                            ) : (
                              <div className="text-[10px] text-slate-400 flex items-center space-x-1 mt-0.5">
                                <span className="text-slate-300 font-semibold">{formatPlayerType(q.playerType)}</span>
                                <span>•</span>
                                <span>{q.country}</span>
                                <span>•</span>
                                <span className="font-mono text-slate-300 font-bold">{formatCurrency(q.basePrice)}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right Status Badge */}
                        <div className="shrink-0 flex flex-col items-end">
                          {isSold ? (
                            <span className="px-2 py-0.5 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/40 text-[9px] font-black font-mono">
                              SOLD
                            </span>
                          ) : isUnsold ? (
                            <span className="px-2 py-0.5 rounded-lg bg-red-500/20 text-red-400 border border-red-500/40 text-[9px] font-black font-mono">
                              UNSOLD
                            </span>
                          ) : isInAuction ? (
                            <span className="px-2 py-0.5 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/40 text-[9px] font-black font-mono animate-pulse">
                              LIVE
                            </span>
                          ) : isSelected ? (
                            <span className="px-2 py-0.5 rounded-lg bg-blue-600 text-white font-black text-[9px]">
                              SELECTED
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500 font-mono">
                              #{q.orderIndex || q.id}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center text-slate-500 py-10 bg-slate-950/40 rounded-2xl border border-slate-800/60">
                    <p className="font-semibold text-slate-400">No players match filter</p>
                    <p className="text-[10px] mt-1">Try switching status or role filter</p>
                  </div>
                )}
              </div>

              {/* Selected Player Detailed Spotlight Preview Card */}
              <div className="md:col-span-6 bg-slate-950 rounded-2xl border border-slate-800 p-4 flex flex-col justify-between">
                {selectedQueueItem ? (
                  <div>
                    <div className="flex items-start space-x-3 pb-3 border-b border-slate-800/80">
                      <PlayerAvatar
                        name={selectedQueueItem.playerName}
                        imageUrl={selectedQueueItem.playerImage || selectedQueueItem.profileImage}
                        role={formatPlayerType(selectedQueueItem.playerType)}
                        size="xl"
                        shape="rounded"
                      />
                      <div>
                        <span className="px-2 py-0.5 rounded-md bg-blue-600/15 text-blue-300 border border-blue-500/30 text-[10px] font-bold uppercase font-mono">
                          {formatPlayerType(selectedQueueItem.playerType)}
                        </span>
                        <h4 className="text-base font-black text-white font-display mt-1">
                          {selectedQueueItem.playerName}
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          {selectedQueueItem.country} {selectedQueueItem.isOverseas ? '• Overseas Player' : '• Domestic Player'}
                        </p>
                      </div>
                    </div>

                    {/* Status Banner */}
                    {isPlayerSold(selectedQueueItem) ? (
                      <div className="my-3 p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-center space-y-1">
                        <div className="text-[10px] uppercase font-mono font-bold text-blue-400 tracking-wider">
                          ✓ AUCTION RESULT: SOLD
                        </div>
                        <div className="text-xs font-semibold text-slate-300">
                          Acquired by: <strong className="text-blue-400">{selectedQueueItem.winningTeamName || 'Franchise Team'}</strong>
                        </div>
                        <div className="text-lg font-black text-white font-mono">
                          {formatCurrency(selectedQueueItem.soldPrice || selectedQueueItem.basePrice)}
                        </div>
                      </div>
                    ) : isPlayerUnsold(selectedQueueItem) ? (
                      <div className="my-3 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-center space-y-1">
                        <div className="text-[10px] uppercase font-mono font-bold text-red-400 tracking-wider">
                          ✕ AUCTION RESULT: UNSOLD
                        </div>
                        <p className="text-xs text-slate-300">
                          Player went unsold in initial round. Eligible for re-auction.
                        </p>
                        <div className="text-sm font-black text-white font-mono">
                          Base Price: {formatCurrency(selectedQueueItem.basePrice)}
                        </div>
                      </div>
                    ) : (
                      /* Queue Details Grid */
                      <div className="grid grid-cols-2 gap-2 py-3">
                        <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 text-center">
                          <div className="text-[10px] text-slate-400 uppercase font-mono">Set / Bracket</div>
                          <div className="text-sm font-black text-white font-mono mt-0.5">
                            {selectedQueueItem.categoryName || `Set ${selectedQueueItem.setNumber || 1}`}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 text-center">
                          <div className="text-[10px] text-slate-400 uppercase font-mono">Queue Position</div>
                          <div className="text-sm font-black text-blue-400 font-mono mt-0.5">
                            #{selectedQueueItem.orderIndex || selectedQueueItem.id}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 font-medium">Initial Base Price:</span>
                      <span className="font-mono font-bold text-slate-200 text-xs">
                        {formatCurrency(selectedQueueItem.basePrice)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-500 text-center py-8">
                    <UserCheck className="w-10 h-10 mb-2 text-slate-700" />
                    <p>Select a player from the list</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-end space-x-2 mt-3">
                  <button
                    type="button"
                    onClick={() => setSpotlightModalOpen(false)}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 text-xs transition"
                  >
                    Close
                  </button>
                  {selectedQueueItem && isPlayerSold(selectedQueueItem) ? (
                    <button
                      disabled
                      className="px-5 py-2 rounded-xl bg-slate-800 text-slate-500 font-bold uppercase tracking-wider flex items-center space-x-1.5 text-xs cursor-not-allowed border border-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-blue-400" />
                      <span>ALREADY SOLD</span>
                    </button>
                  ) : selectedQueueItem && isPlayerUnsold(selectedQueueItem) ? (
                    <button
                      type="button"
                      onClick={handleSpotlightSubmit}
                      disabled={!!loadingAction}
                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold uppercase tracking-wider shadow-sm flex items-center space-x-1.5 transition text-xs"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>RE-AUCTION ON LIVE TABLE</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSpotlightSubmit}
                      disabled={!selectedQueueItem || !!loadingAction}
                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold uppercase tracking-wider shadow-sm disabled:opacity-40 flex items-center space-x-1.5 transition text-xs"
                    >
                      <Zap className="w-4 h-4 fill-current" />
                      <span>SET ON LIVE TABLE NOW</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Modal>

        {/* Confirmation Modal for SOLD */}
        <Modal
          isOpen={confirmSoldOpen}
          onClose={() => setConfirmSoldOpen(false)}
          title="Confirm Player Purchase"
          subtitle="This will atomically deduct the franchise purse and assign the player to the squad."
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-blue-500/30 text-center">
              <div className="text-xs text-slate-400 uppercase font-mono">Spotlight Player</div>
              <div className="text-xl font-bold text-white mt-0.5">{state.currentPlayer?.displayName}</div>

              <div className="my-3 py-3 border-y border-slate-800">
                <div className="text-xs text-slate-400 uppercase font-mono">Final Sale Price</div>
                <div className="text-3xl font-black text-white font-mono mt-1">
                  {formatCurrency(state.currentBid)}
                </div>
              </div>

              <div className="text-xs text-slate-400 uppercase font-mono">Winning Franchise</div>
              <div className="text-base font-extrabold text-blue-400 mt-0.5">
                {state.currentWinningTeamName}
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setConfirmSoldOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSoldConfirm}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm"
              >
                CONFIRM SOLD 🔨
              </button>
            </div>
          </div>
        </Modal>

        {/* Confirmation Modal for END AUCTION */}
        <Modal
          isOpen={confirmCompleteOpen}
          onClose={() => setConfirmCompleteOpen(false)}
          title="Conclude Live Auction Event"
          subtitle="This will officially mark the auction as COMPLETED, lock bidding, and finalize all squads."
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-center">
              <div className="text-xs text-red-400 uppercase font-mono font-bold">Auction Event</div>
              <div className="text-lg font-bold text-white mt-1">{state.auctionName || 'Mega Auction'}</div>
              <p className="text-xs text-slate-400 mt-2">
                Are you sure you want to officially end this auction? All sold player allocations and purse balances will be finalized.
              </p>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setConfirmCompleteOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCompleteConfirm}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-rose-400 text-white font-black text-xs uppercase tracking-wider transition shadow-sm"
              >
                END AUCTION NOW
              </button>
            </div>
          </div>
        </Modal>

        {/* Confirmation Modal for RESET AUCTION */}
        <ConfirmModal
          isOpen={confirmResetOpen}
          onClose={() => setConfirmResetOpen(false)}
          onConfirm={handleResetConfirm}
          title="Reset & Restart Auction?"
          message="This will reset the auction back to Ready status, restore all players back to the queue (Round 1), refund player purchase costs back to franchise purse balances, and remove auction squad assignments. Are you sure you want to proceed?"
          confirmText="Yes, Reset Auction"
          confirmVariant="warning"
          isLoading={loadingAction === 'RESET'}
        />

        {/* Live Timer Settings Modal */}
        <Modal
          isOpen={timerModalOpen}
          onClose={() => setTimerModalOpen(false)}
          title="Live Auction Timer & Pacing Settings"
          subtitle="Configure countdown timer behavior, manual mode, duration presets, and auto-pass rules for the floor"
        >
          <div className="space-y-5 text-xs">
            {/* Mode Switch Card */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div>
                <div className="font-bold text-white text-sm flex items-center space-x-2">
                  <span>Countdown Timer Mode</span>
                  <span className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-full ${isTimerDisabled ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                    }`}>
                    {isTimerDisabled ? 'DISABLED (MANUAL AUCTION)' : 'ENABLED (TIMED AUCTION)'}
                  </span>
                </div>
                <p className="text-slate-400 text-xs mt-1">
                  {isTimerDisabled
                    ? 'Manual Mode: No timer countdown. Auctioneer controls SOLD/UNSOLD manually at their own pace.'
                    : 'Timed Mode: Countdown timer ticks down per bid. Allows rapid live floor pacing.'}
                </p>
              </div>
              <button
                onClick={() => toggleTimerDisabled()}
                className={`px-4 py-2 rounded-xl font-bold text-xs transition ${isTimerDisabled
                  ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                  }`}
              >
                {isTimerDisabled ? 'ENABLE TIMER' : 'DISABLE TIMER'}
              </button>
            </div>

            {/* Quick Presets & Custom Duration */}
            <div className="space-y-2">
              <label className="text-slate-300 font-bold block">
                Set Countdown Duration (Seconds):
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {[10, 15, 20, 30, 45, 60].map((sec) => (
                  <button
                    key={sec}
                    onClick={() => {
                      handleUpdateTimer(sec);
                      setTimerModalOpen(false);
                    }}
                    className={`py-2 rounded-xl font-mono font-bold text-xs border transition ${state.remainingTimerSeconds === sec
                      ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-sm'
                      : 'bg-slate-950 border-slate-700 hover:border-slate-700 text-slate-300'
                      }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="number"
                  min="5"
                  max="300"
                  value={customTimerInput}
                  onChange={(e) => setCustomTimerInput(e.target.value)}
                  placeholder="Custom seconds (e.g. 45)..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={() => {
                    const val = parseInt(customTimerInput, 10);
                    if (!isNaN(val) && val > 0) {
                      handleUpdateTimer(val);
                      setTimerModalOpen(false);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shrink-0 transition"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Auto Advance on Timer Expiry Rule */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div>
                <div className="font-bold text-white text-xs">
                  Auto-Advance on 00:00 Expiry
                </div>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  {autoAdvanceOnExpire
                    ? 'Active: When 00:00 is reached, system automatically finalizes player as SOLD/UNSOLD.'
                    : 'Safe Mode (Recommended): Timer stops at 00:00 and alerts auctioneer to strike gavel manually.'}
                </p>
              </div>
              <button
                onClick={() => toggleAutoAdvance()}
                className={`px-3 py-1.5 rounded-xl font-mono font-bold text-xs border transition ${autoAdvanceOnExpire
                  ? 'bg-red-500/20 border-red-500/50 text-red-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
              >
                {autoAdvanceOnExpire ? 'AUTO-PASS: ON' : 'AUTO-PASS: OFF'}
              </button>
            </div>

            {/* Auto Advance After SOLD / UNSOLD */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-white text-xs">
                    Auto-Advance After Player SOLD / UNSOLD
                  </div>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    Automatically brings the next queued player to the stage after a player is marked SOLD or UNSOLD.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = !autoAdvanceEnabled;
                    setAutoAdvanceEnabled(nextVal);
                    localStorage.setItem('cricket_auction_auto_advance', String(nextVal));
                  }}
                  className={`px-3 py-1.5 rounded-xl font-mono font-bold text-xs border transition ${autoAdvanceEnabled
                    ? 'bg-blue-600/15 border-blue-600/50 text-blue-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                >
                  {autoAdvanceEnabled ? 'AUTO-ADVANCE: ON' : 'AUTO-ADVANCE: OFF'}
                </button>
              </div>

              {autoAdvanceEnabled && (
                <div className="flex items-center space-x-2 pt-2 border-t border-slate-800/80">
                  <span className="text-[11px] text-slate-400 font-mono">Transition Delay:</span>
                  {[1, 2, 3, 5].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        setAutoAdvanceDelay(sec);
                        localStorage.setItem('cricket_auction_auto_advance_seconds', String(sec));
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition ${autoAdvanceDelay === sec
                        ? 'bg-blue-600 text-black border-blue-500 shadow-sm'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>
      </div>
      );
};
