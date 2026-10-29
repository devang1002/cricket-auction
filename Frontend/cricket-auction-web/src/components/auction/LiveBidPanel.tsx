import React, { useState, useEffect, useMemo } from 'react';
import { LiveAuctionState, UserRoleType, TeamSummary } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { useAuth } from '../../contexts/AuthContext';
import { useLiveAuction } from '../../contexts/LiveAuctionContext';
import { Gavel, TrendingUp, AlertTriangle, ShieldCheck, Zap, Clock, Settings, Play, Pause, ChevronDown, Eye } from 'lucide-react';

interface LiveBidPanelProps {
  state: LiveAuctionState;
  onPlaceBid: (bidAmount: number, teamId?: number) => Promise<void>;
  timerSeconds: number;
  isTimerPaused: boolean;
}

export const LiveBidPanel: React.FC<LiveBidPanelProps> = ({
  state,
  onPlaceBid,
  timerSeconds,
  isTimerPaused
}) => {
  const { user, isTeamManager, hasAdminPrivileges, isAuctioneer } = useAuth();
  const { isTimerDisabled, autoAdvanceOnExpire, toggleTimerDisabled, toggleTimerPaused } = useLiveAuction();
  const [customBid, setCustomBid] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [bidError, setBidError] = useState<string | null>(null);

  // Auto-clear stale bid error when winning bid or spotlight player updates
  React.useEffect(() => {
    setBidError(null);
  }, [state.currentBid, state.currentWinningTeamId, state.currentPlayer?.id]);

  const showBidError = (msg: string) => {
    setBidError(msg);
    setTimeout(() => {
      setBidError((cur) => (cur === msg ? null : cur));
    }, 4000);
  };

  const canManageAuction = hasAdminPrivileges || isAuctioneer;
  const canManageTimer = canManageAuction;

  const rawTeamsList = (state.allTeams || state.teamPurses || []) as (TeamSummary | any)[];
  const teamsList = useMemo(() => {
    return rawTeamsList.filter((t: any) => t.status === undefined || t.status === true || t.status === 1 || t.status === 'Approved');
  }, [rawTeamsList]);

  // Clean up any stale franchise manual selection if user is not a team manager
  useEffect(() => {
    if (!isTeamManager && user) {
      localStorage.removeItem(`selected_franchise_${state.auctionId}_${user.id}`);
    }
  }, [isTeamManager, user, state.auctionId]);

  const [manualTeamId, setManualTeamId] = useState<number | null>(() => {
    if (!user || !isTeamManager) return null;
    const saved = localStorage.getItem(`selected_franchise_${state.auctionId}_${user.id}`);
    return saved ? Number(saved) : null;
  });

  const handleSetManualTeamId = (id: number | null) => {
    setManualTeamId(id);
    if (!user || !isTeamManager) return;
    if (id) {
      localStorage.setItem(`selected_franchise_${state.auctionId}_${user.id}`, String(id));
    } else {
      localStorage.removeItem(`selected_franchise_${state.auctionId}_${user.id}`);
    }
  };

  // ONLY verified Franchise Managers (isTeamManager === true) can bid for their approved franchise
  // Officials (SuperAdmin/Auctioneer/Admin) and Spectators (Players/Viewers) CANNOT bid
  const myFranchise = useMemo(() => {
    if (!isTeamManager || canManageAuction || !user) return null;

    const norm = (s?: string | null) => (s || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
    const userFullName = norm(user.fullName);
    const userUsername = norm(user.username);
    const userEmail = norm(user.email);
    const userTeamId = user.teamId ? Number(user.teamId) : null;

    const matched = teamsList.find((t: any) => {
      const tid = Number(t.teamId || t.id);
      if (userTeamId && tid === userTeamId) return true;

      const ownerName = norm(t.ownerName);
      const managerName = norm(t.managerName);
      const ownerEmail = norm(t.ownerEmail);

      if (ownerEmail && userEmail && ownerEmail === userEmail) return true;
      if (ownerName && (ownerName === userFullName || ownerName === userUsername)) return true;
      if (managerName && (managerName === userFullName || managerName === userUsername)) return true;

      return false;
    });

    if (matched) return matched;

    if (manualTeamId) {
      return teamsList.find((t: any) => Number(t.teamId || t.id) === manualTeamId) || null;
    }

    return null;
  }, [isTeamManager, canManageAuction, user, teamsList, manualTeamId]);

  const currentTeamSummary = myFranchise;
  const currentTeamId = currentTeamSummary ? Number(currentTeamSummary.teamId || currentTeamSummary.id) : null;

  const isWinning = Boolean(
    currentTeamId &&
    state.currentWinningTeamId &&
    Number(state.currentWinningTeamId) === currentTeamId
  );
  
  const basePrice = Number(state.currentPlayerRegistration?.basePrice || state.currentRegistration?.basePrice || state.basePrice || 0);
  const currentPrice = state.currentWinningTeamId
    ? Number(state.currentBid || 0)
    : (basePrice > 0 ? basePrice : Number(state.currentBid || 0));
  
  const getDynamicIncrement = (val: number) => {
    // If auction rule has custom increment tiers, check them first
    const customTiers = (state as any)?.auctionRule?.bidIncrementRules || (state as any)?.bidIncrementRules;
    if (Array.isArray(customTiers) && customTiers.length > 0) {
      const match = customTiers.find((t: any) => val >= Number(t.minPrice) && val < Number(t.maxPrice));
      if (match && Number(match.incrementAmount) > 0) return Number(match.incrementAmount);
      const sorted = [...customTiers].sort((a: any, b: any) => Number(b.minPrice) - Number(a.minPrice));
      if (sorted[0] && val >= Number(sorted[0].minPrice) && Number(sorted[0].incrementAmount) > 0) {
        return Number(sorted[0].incrementAmount);
      }
    }

    if (val < 5000) return 500;              // < ₹5,000 => +₹500 (e.g. ₹1,000 -> ₹1,500)
    if (val < 25000) return 1000;            // ₹5k - ₹25k => +₹1,000 (e.g. ₹11k -> ₹12k)
    if (val < 50000) return 2500;            // ₹25k - ₹50k => +₹2,500
    if (val < 100000) return 5000;           // ₹50k - ₹1 Lakh => +₹5,000
    if (val < 500000) return 10000;          // ₹1 Lakh - ₹5 Lakh => +₹10,000
    if (val < 2000000) return 25000;         // ₹5 Lakh - ₹20 Lakh => +₹25,000
    if (val < 5000000) return 50000;         // ₹20 Lakh - ₹50 Lakh => +₹50,000
    if (val < 10000000) return 100000;       // ₹50 Lakh - 1 Cr => +₹1 Lakh
    if (val < 50000000) return 500000;       // 1-5 Cr => +5 Lakh
    return 1000000;                          // 5+ Cr => +10 Lakh
  };

  const increment = getDynamicIncrement(currentPrice);
  const calculatedNext = state.currentWinningTeamId ? (currentPrice + increment) : currentPrice;
  const nextMinBid = (state.currentWinningTeamId && state.nextValidBid && state.nextValidBid >= calculatedNext)
    ? state.nextValidBid
    : calculatedNext;

  const quickBidOptions = (() => {
    if (state.quickBidOptions && state.quickBidOptions.length > 0) {
      return state.quickBidOptions.map(Number);
    }
    const opts = [nextMinBid];
    let cur = nextMinBid;
    for (let i = 0; i < 3; i++) {
      cur += getDynamicIncrement(cur);
      opts.push(cur);
    }
    return opts;
  })();

  const handleQuickBid = async (amount: number) => {
    if (!currentTeamSummary || !currentTeamId) {
      showBidError('Please select a franchise before placing a bid');
      return;
    }
    setBidError(null);
    setIsSubmitting(true);
    try {
      await onPlaceBid(amount, currentTeamId);
    } catch (err: any) {
      showBidError(err.message || 'Bid was rejected by server');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCustomBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(customBid);
    if (isNaN(amount) || amount < nextMinBid) {
      showBidError(`Bid must be at least ${formatCurrency(nextMinBid)}`);
      return;
    }
    await handleQuickBid(amount);
    setCustomBid('');
  };

  const st: any = state.status;
  const isLive = Boolean(
    st === 6 ||
    st === 'Live' ||
    st === 'live' ||
    (typeof st === 'string' && st.toLowerCase() === 'live')
  );
  const hasPlayer = Boolean(state.currentPlayer);

  return (
    <div className="glass-panel rounded-2xl p-6 border border-slate-800 bg-slate-900/80 shadow-xl flex flex-col justify-between h-full relative overflow-hidden">
      
      {/* Top Section: Live Bid Indicator & Timer */}
      <div>
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            {!isLive ? (
              <>
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                <span className="text-xs font-bold text-slate-300 tracking-wider font-mono uppercase">
                  Auction Paused by Admin
                </span>
              </>
            ) : isTimerDisabled ? (
              <>
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                <span className="text-xs font-bold text-slate-300 tracking-wider font-mono uppercase">
                  Manual Mode (Timer Disabled)
                </span>
              </>
            ) : isTimerPaused ? (
              <>
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                <span className="text-xs font-bold text-slate-300 tracking-wider font-mono uppercase">
                  Timer Paused
                </span>
              </>
            ) : isLive && hasPlayer && timerSeconds === 0 ? (
              autoAdvanceOnExpire ? (
                state.currentWinningTeamName ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                    <span className="text-xs font-bold text-blue-400 tracking-wider font-mono uppercase">
                      SOLD! MOVING TO NEXT PLAYER...
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-slate-400" />
                    <span className="text-xs font-bold text-slate-300 tracking-wider font-mono uppercase">
                      UNSOLD! MOVING TO NEXT IN QUEUE...
                    </span>
                  </>
                )
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-slate-400 animate-pulse" />
                  <span className="text-xs font-bold text-slate-300 tracking-wider font-mono uppercase">
                    TIME UP! AWAITING HAMMER DOWN...
                  </span>
                </>
              )
            ) : isLive && hasPlayer ? (
              <>
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                <span className="text-xs font-bold text-blue-400 tracking-wider font-mono uppercase">
                  Live Bidding Active
                </span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-slate-500" />
                <span className="text-xs font-bold text-slate-400 tracking-wider font-mono uppercase">
                  {hasPlayer ? 'Player on Deck' : 'Floor Standby'}
                </span>
              </>
            )}
          </div>

          {/* Real-Time Countdown Timer Badge */}
          <div className="flex items-center space-x-1.5">
            <div
              className={`px-3.5 py-1 rounded-xl font-mono font-bold text-sm border select-none ${
                isTimerDisabled || isTimerPaused
                  ? 'bg-slate-800 text-slate-300 border-slate-700'
                  : isLive && hasPlayer && timerSeconds <= 5
                  ? 'bg-red-500/20 text-red-400 border-red-500/40 animate-pulse'
                  : isLive && hasPlayer
                  ? 'bg-slate-800 text-blue-400 border-slate-700'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              {isTimerDisabled ? (
                <span>MANUAL</span>
              ) : isTimerPaused ? (
                'PAUSED'
              ) : (
                `00:${timerSeconds.toString().padStart(2, '0')}`
              )}
            </div>

            {/* Quick Admin/Auctioneer Timer Toggle Control */}
            {canManageTimer && (
              <button
                type="button"
                onClick={() => toggleTimerDisabled()}
                className="p-1.5 rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:border-slate-600 text-xs transition"
                title={isTimerDisabled ? "Timer is Disabled (Manual Mode). Click to Enable Timer." : "Timer is Enabled. Click to Disable Timer (Manual Mode)."}
              >
                <Clock className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Current Bid Display */}
        <div className="my-6 text-center">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">
            {state.currentWinningTeamName ? 'CURRENT HIGHEST BID' : 'BASE PRICE / OPENING BID'}
          </div>
          <div className="text-5xl sm:text-7xl font-black text-white font-mono tracking-tight my-2">
            {formatCurrency(currentPrice)}
          </div>

          {/* Current Winning Franchise Badge */}
          {state.currentWinningTeamName ? (
            <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 shadow-md">
              {state.currentWinningTeamLogo ? (
                <img src={state.currentWinningTeamLogo} alt="" className="w-6 h-6 rounded-full object-cover" />
              ) : (
                <div className="w-6 h-6 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center text-xs">
                  {state.currentWinningTeamName.charAt(0)}
                </div>
              )}
              <span className="text-sm font-extrabold text-white font-display">
                {state.currentWinningTeamName}
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-blue-500/10 text-blue-400 border border-blue-500/30 font-mono">
                LEADING
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-400 bg-slate-950/60 inline-block px-4 py-1.5 rounded-xl border border-slate-800 font-mono">
              Awaiting opening bid at base price {formatCurrency(basePrice > 0 ? basePrice : currentPrice)}
            </div>
          )}
        </div>

        {/* Error Alert */}
        {bidError && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-400 text-xs flex items-center justify-between animate-in fade-in">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{bidError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBidError(null)}
              className="text-red-400 hover:text-white ml-2 text-xs font-bold px-1.5 py-0.5 rounded hover:bg-red-500/20 transition"
              title="Dismiss error"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Bottom Section: Role-Based Live Desk / Franchise Controls */}
      <div className="mt-6 pt-6 border-t border-slate-800">
        {canManageAuction ? (
          /* 1. SuperAdmin / Admin / Auctioneer: Auction Official Desk */
          <div className="text-center py-6 px-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400 space-y-2 animate-in fade-in">
            <div className="font-bold flex items-center justify-center gap-2 text-slate-200 text-sm">
              <ShieldCheck className="w-5 h-5 text-blue-400" />
              <span>Auction Official / Admin Desk</span>
            </div>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              You are adjudicating the live auction as <strong className="text-white font-mono">{user?.fullName || user?.username || 'SuperAdmin'}</strong>. Real-time bids are submitted exclusively by registered franchise managers.
            </p>
          </div>
        ) : myFranchise ? (
          /* 2. Registered Franchise Manager: Bids strictly for THEIR OWN franchise */
          <div>
            {/* User Franchise Status Bar */}
            <div className="flex items-center justify-between mb-4 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                {myFranchise.logo ? (
                  <img src={myFranchise.logo} alt="" className="w-5 h-5 rounded-full object-cover" />
                ) : (
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-inner"
                    style={{ backgroundColor: myFranchise.primaryColor || '#1E40AF' }}
                  >
                    {(myFranchise.shortCode || myFranchise.teamName || 'T').charAt(0)}
                  </div>
                )}
                <div>
                  <span className="text-slate-400 font-mono text-[11px]">Your Franchise: </span>
                  <span className="font-bold text-white font-display">{myFranchise.teamName}</span>
                  {myFranchise.shortCode && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">
                      {myFranchise.shortCode}
                    </span>
                  )}
                  {manualTeamId && (
                    <button
                      type="button"
                      onClick={() => handleSetManualTeamId(null)}
                      className="ml-2 text-[10px] text-blue-400 hover:text-blue-300 underline font-mono"
                    >
                      (Switch)
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 font-mono">
                <span className="text-[11px] text-slate-400">Purse: </span>
                <span className="font-extrabold text-blue-400 font-mono text-xs">
                  {formatCurrency(myFranchise.currentPurse ?? 0)}
                </span>
              </div>
            </div>

            {isWinning ? (
              <div className="p-4 rounded-2xl bg-blue-500/15 border border-blue-500/40 text-center animate-in fade-in">
                <div className="flex items-center justify-center space-x-2 text-blue-400 font-bold text-sm">
                  <ShieldCheck className="w-5 h-5" />
                  <span>{currentTeamSummary.teamName.toUpperCase()} CURRENTLY HOLDS THE WINNING BID!</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">Awaiting timer expiration or next counter-bid from other franchises.</p>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                    Quick Bid Increment
                  </div>
                  <div className="text-[11px] font-bold text-blue-400 font-mono">
                    Step: +{formatCurrency(increment)}
                  </div>
                </div>

                {/* Insufficient Purse Balance Warning */}
                {currentTeamSummary.currentPurse < nextMinBid && (
                  <div className="mb-3 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <div>
                      <span className="font-bold">Insufficient Purse: </span>
                      <span className="font-semibold text-white">{currentTeamSummary.teamName}</span> has <span className="font-mono text-white font-bold">{formatCurrency(currentTeamSummary.currentPurse)}</span> remaining, but the minimum required bid is <span className="font-mono text-amber-300 font-bold">{formatCurrency(nextMinBid)}</span>.
                    </div>
                  </div>
                )}
                
                {/* Quick Bid Button Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                  {quickBidOptions.map((opt, index) => {
                    const isAffordable = currentTeamSummary.currentPurse >= opt;
                    return (
                      <button
                        key={index}
                        type="button"
                        disabled={isSubmitting || !isAffordable || !isLive || !hasPlayer}
                        onClick={() => handleQuickBid(opt)}
                        title={!isAffordable ? `Requires ${formatCurrency(opt)} (Purse: ${formatCurrency(currentTeamSummary.currentPurse)})` : `Bid ${formatCurrency(opt)}`}
                        className={`px-3 py-2.5 rounded-xl font-mono font-bold text-xs border transition-all ${
                          index === 0 && isAffordable
                            ? 'bg-blue-600 text-white border-blue-500 hover:bg-blue-500'
                            : isAffordable
                            ? 'bg-slate-800 text-slate-200 border-slate-700 hover:border-blue-500/50 hover:bg-slate-700'
                            : 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed opacity-40'
                        }`}
                      >
                        {formatCurrency(opt)}
                      </button>
                    );
                  })}
                </div>

                {/* Primary Raise Bid Button */}
                <button
                  type="button"
                  disabled={isSubmitting || currentTeamSummary.currentPurse < nextMinBid || !isLive || !hasPlayer}
                  onClick={() => handleQuickBid(nextMinBid)}
                  title={
                    currentTeamSummary.currentPurse < nextMinBid
                      ? `Insufficient purse: Required ${formatCurrency(nextMinBid)}, but team only has ${formatCurrency(currentTeamSummary.currentPurse)}`
                      : !isLive
                      ? 'Auction is not live'
                      : !hasPlayer
                      ? 'No player on floor'
                      : `Click to place bid of ${formatCurrency(nextMinBid)}`
                  }
                  className={`w-full py-3.5 rounded-xl font-extrabold text-base tracking-wide uppercase transition-all shadow-md flex items-center justify-center space-x-2 font-display ${
                    currentTeamSummary.currentPurse < nextMinBid
                      ? 'bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed opacity-60'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm cursor-pointer'
                  }`}
                >
                  <Gavel className="w-5 h-5" />
                  <span>
                    {isSubmitting
                      ? 'PLACING BID...'
                      : currentTeamSummary.currentPurse < nextMinBid
                      ? `INSUFFICIENT PURSE (${formatCurrency(currentTeamSummary.currentPurse)} < ${formatCurrency(nextMinBid)})`
                      : !isLive
                      ? 'AUCTION PAUSED'
                      : !hasPlayer
                      ? 'WAITING FOR PLAYER'
                      : `BID ${formatCurrency(nextMinBid)}`}
                  </span>
                </button>

                {/* Custom Bid Input Form */}
                <form onSubmit={handleCustomBidSubmit} className="mt-3 flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-xs">₹</span>
                    <input
                      type="number"
                      value={customBid}
                      onChange={(e) => setCustomBid(e.target.value)}
                      placeholder={`Custom bid (min ${formatCurrency(nextMinBid)})`}
                      disabled={isSubmitting || !isLive || !hasPlayer || currentTeamSummary.currentPurse < nextMinBid}
                      className="w-full pl-7 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-blue-500 text-white font-mono text-xs placeholder:text-slate-600 focus:outline-none transition"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting || !customBid || parseFloat(customBid) < nextMinBid || parseFloat(customBid) > currentTeamSummary.currentPurse || !isLive || !hasPlayer}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-200 border border-slate-700 font-bold text-xs font-mono transition disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                  >
                    Place Custom
                  </button>
                </form>
              </div>
            )}
          </div>
        ) : !isTeamManager ? (
          /* 2. Registered Player / Guest Spectator: Live Auction Spectator View (NO BIDDING ACCESS) */
          <div className="text-center py-6 px-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 space-y-2 animate-in fade-in">
            <div className="font-bold flex items-center justify-center gap-2 text-blue-400 text-sm">
              <Eye className="w-5 h-5 text-blue-400" />
              <span>Player / Spectator Live Stream</span>
            </div>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              {user ? (
                <>You are tuned in as <strong className="text-white font-mono">{user.fullName || user.username}</strong> ({user.roleName || (Number(user.roleType) === 5 ? 'Registered Player' : user.roleType)}). Real-time bidding is exclusively reserved for approved franchise managers.</>
              ) : (
                <>Viewing live auction in spectator mode. Sign in with an approved Franchise Manager account to place live bids.</>
              )}
            </p>
          </div>
        ) : teamsList.length === 0 ? (
          <div className="text-center py-4 px-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300 space-y-1 animate-in fade-in">
            <div className="font-bold flex items-center justify-center gap-1.5 text-slate-200">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <span>No Approved Franchises Enrolled</span>
            </div>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              There are no approved franchises enrolled in <strong>{state.auctionName || 'this tournament'}</strong> yet. Please enroll and approve franchises in the Tournament Console to place live bids.
            </p>
          </div>
        ) : (
          /* 3. Verified Franchise Manager whose franchise could not be auto-detected */
          <div className="text-center py-5 px-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 space-y-3 animate-in fade-in">
            <div className="font-bold flex items-center justify-center gap-2 text-blue-400 text-sm">
              <ShieldCheck className="w-5 h-5 text-blue-400" />
              <span>Select Your Approved Franchise</span>
            </div>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              You are signed in as Franchise Manager <strong className="text-white font-mono">{user?.fullName || user?.username}</strong>. Choose your franchise in <strong>{state.auctionName || 'this tournament'}</strong> to place live bids:
            </p>
            <div className="max-w-xs mx-auto">
              <select
                value={manualTeamId || ''}
                onChange={(e) => handleSetManualTeamId(Number(e.target.value) || null)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500 font-display cursor-pointer"
              >
                <option value="">-- Choose Your Franchise --</option>
                {teamsList.map((t: any) => {
                  const tid = Number(t.teamId || t.id);
                  return (
                    <option key={tid} value={tid}>
                      {t.teamName} ({t.shortCode}) • Purse: {formatCurrency(t.currentPurse ?? 0)}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
