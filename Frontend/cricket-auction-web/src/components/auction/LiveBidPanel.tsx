import React, { useState } from 'react';
import { LiveAuctionState, UserRoleType } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { useAuth } from '../../contexts/AuthContext';
import { useLiveAuction } from '../../contexts/LiveAuctionContext';
import { Gavel, TrendingUp, AlertTriangle, ShieldCheck, Zap, Clock, Settings, Play, Pause } from 'lucide-react';

interface LiveBidPanelProps {
  state: LiveAuctionState;
  onPlaceBid: (bidAmount: number) => Promise<void>;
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

  const canManageTimer = hasAdminPrivileges || isAuctioneer;

  const teamsList = state.allTeams || state.teamPurses || [];
  const currentTeamSummary = (user?.teamId && Number(user.teamId) > 0)
    ? teamsList.find((t: any) => (Number(t.teamId || t.id) === Number(user.teamId)) && (t.status === undefined || t.status === true || t.status === 1))
    : null;
  const isWinning = Boolean(
    user?.teamId &&
    state.currentWinningTeamId &&
    Number(state.currentWinningTeamId) === Number(user.teamId)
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
    setBidError(null);
    setIsSubmitting(true);
    try {
      await onPlaceBid(amount);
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
    <div className="glass-panel rounded-3xl p-6 border border-slate-800 bg-slate-900/90 shadow-2xl flex flex-col justify-between h-full relative overflow-hidden">
      
      {/* Top Section: Live Bid Indicator & Timer */}
      <div>
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            {!isLive ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="text-xs font-bold text-amber-400 tracking-wider font-mono uppercase">
                  Auction Paused by Admin
                </span>
              </>
            ) : isTimerDisabled ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-xs font-bold text-cyan-300 tracking-wider font-mono uppercase">
                  Manual Mode (Timer Disabled)
                </span>
              </>
            ) : isTimerPaused ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="text-xs font-bold text-amber-400 tracking-wider font-mono uppercase">
                  Timer Paused
                </span>
              </>
            ) : isLive && hasPlayer && timerSeconds === 0 ? (
              autoAdvanceOnExpire ? (
                state.currentWinningTeamName ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                    <span className="text-xs font-black text-emerald-400 tracking-wider font-mono uppercase">
                      🔨 SOLD! MOVING TO NEXT PLAYER...
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                    <span className="text-xs font-black text-rose-400 tracking-wider font-mono uppercase">
                      ✕ UNSOLD! MOVING TO NEXT IN QUEUE...
                    </span>
                  </>
                )
              ) : (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                  <span className="text-xs font-black text-amber-400 tracking-wider font-mono uppercase">
                    ⏰ TIME UP! AWAITING HAMMER DOWN...
                  </span>
                </>
              )
            ) : isLive && hasPlayer ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                <span className="text-xs font-bold text-red-400 tracking-wider font-mono uppercase">
                  Live Bidding Active
                </span>
              </>
            ) : (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                <span className="text-xs font-bold text-slate-400 tracking-wider font-mono uppercase">
                  {hasPlayer ? 'Player on Deck' : 'Floor Standby'}
                </span>
              </>
            )}
          </div>

          {/* Real-Time Countdown Timer Badge */}
          <div className="flex items-center space-x-1.5">
            <div
              className={`px-4 py-1.5 rounded-xl font-mono font-black text-base border transition-all select-none ${
                isTimerDisabled
                  ? 'bg-cyan-950/40 text-cyan-300 border-cyan-500/40 shadow-inner'
                  : isTimerPaused
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                  : isLive && hasPlayer && timerSeconds === 0
                  ? 'bg-red-500/30 text-red-400 border-red-500 animate-pulse'
                  : isLive && hasPlayer && timerSeconds <= 5
                  ? 'timer-danger bg-red-500/20 text-red-400 border-red-500/50'
                  : isLive && hasPlayer
                  ? 'bg-slate-950 text-amber-400 border-amber-500/30 shadow-inner'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
            >
              {isTimerDisabled ? (
                <span className="flex items-center space-x-1">
                  <span>♾️</span>
                  <span>MANUAL</span>
                </span>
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
                className={`p-1.5 rounded-xl border text-xs transition ${
                  isTimerDisabled
                    ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/30'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white hover:border-slate-500'
                }`}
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
          <div className="text-4xl sm:text-6xl font-black text-amber-400 font-mono tracking-tight my-2 gold-gradient-text drop-shadow-md">
            {formatCurrency(currentPrice)}
          </div>

          {/* Current Winning Franchise Badge */}
          {state.currentWinningTeamName ? (
            <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-2xl bg-slate-950 border border-amber-500/40 shadow-xl">
              {state.currentWinningTeamLogo ? (
                <img src={state.currentWinningTeamLogo} alt="" className="w-6 h-6 rounded-full object-cover" />
              ) : (
                <div className="w-6 h-6 rounded-full bg-amber-500 text-black font-bold flex items-center justify-center text-xs">
                  {state.currentWinningTeamName.charAt(0)}
                </div>
              )}
              <span className="text-sm font-extrabold text-white font-display">
                {state.currentWinningTeamName}
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-emerald-500/20 text-emerald-300 font-mono">
                LEADING
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-500 italic bg-slate-950/60 inline-block px-4 py-1.5 rounded-xl border border-dashed border-slate-800">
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

      {/* Bottom Section: Team Manager Bidding Controls */}
      <div className="mt-6 pt-6 border-t border-slate-800">
        {isTeamManager && currentTeamSummary ? (
          <div>
            {/* User Franchise Status Bar */}
            <div className="flex items-center justify-between mb-4 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 font-mono">Your Franchise: </span>
                <span className="font-bold text-white">{currentTeamSummary.teamName}</span>
              </div>
              <div>
                <span className="text-slate-400 font-mono">Purse: </span>
                <span className="font-bold text-emerald-400 font-mono">
                  {formatCurrency(currentTeamSummary.currentPurse)}
                </span>
              </div>
            </div>

            {isWinning ? (
              <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-center">
                <div className="flex items-center justify-center space-x-2 text-emerald-400 font-bold text-sm">
                  <ShieldCheck className="w-5 h-5" />
                  <span>YOU ARE CURRENTLY HOLDING THE WINNING BID!</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">Awaiting timer expiration or next counter-bid from other franchises.</p>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                    Quick Bid Increment
                  </div>
                  <div className="text-[11px] font-bold text-amber-400 font-mono">
                    Step: +{formatCurrency(increment)}
                  </div>
                </div>

                {/* Insufficient Purse Balance Warning */}
                {currentTeamSummary.currentPurse < nextMinBid && (
                  <div className="mb-3 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <div>
                      <span className="font-bold">Insufficient Purse: </span>
                      Your franchise has <span className="font-mono text-white font-bold">{formatCurrency(currentTeamSummary.currentPurse)}</span> remaining, but the minimum required bid is <span className="font-mono text-amber-300 font-bold">{formatCurrency(nextMinBid)}</span>.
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
                            ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black border-amber-400 hover:scale-[1.02] shadow-lg shadow-amber-500/20'
                            : isAffordable
                            ? 'bg-slate-950 text-slate-200 border-slate-700 hover:border-amber-400 hover:bg-slate-800'
                            : 'bg-slate-950/60 text-slate-600 border-slate-800/80 cursor-not-allowed opacity-40'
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
                      ? `Insufficient purse: Required ${formatCurrency(nextMinBid)}, but your team only has ${formatCurrency(currentTeamSummary.currentPurse)}`
                      : !isLive
                      ? 'Auction is not live'
                      : !hasPlayer
                      ? 'No player on floor'
                      : `Click to place bid of ${formatCurrency(nextMinBid)}`
                  }
                  className={`w-full py-4 rounded-2xl font-extrabold text-base tracking-wide uppercase transition-all shadow-xl flex items-center justify-center space-x-2 font-display ${
                    currentTeamSummary.currentPurse < nextMinBid
                      ? 'bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed opacity-60'
                      : 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 hover:from-amber-400 hover:to-yellow-200 text-black shadow-amber-500/25 cursor-pointer'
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
                      className="w-full pl-7 pr-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-amber-400 text-white font-mono text-xs placeholder:text-slate-600 focus:outline-none transition"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting || !customBid || parseFloat(customBid) < nextMinBid || parseFloat(customBid) > currentTeamSummary.currentPurse || !isLive || !hasPlayer}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-amber-500 hover:text-black text-amber-400 border border-slate-700 hover:border-amber-400 font-bold text-xs font-mono transition disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                  >
                    Place Custom
                  </button>
                </form>
              </div>
            )}
          </div>
        ) : isTeamManager && !currentTeamSummary ? (
          <div className="text-center py-4 px-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 space-y-1 animate-in fade-in">
            <div className="font-bold flex items-center justify-center gap-1.5 text-amber-400">
              <AlertTriangle className="w-4 h-4" />
              <span>Franchise Not Registered in this Tournament</span>
            </div>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              Your franchise is not registered / approved for <strong>{state.auctionName || 'this tournament'}</strong>. Only registered franchises in this league can place live bids.
            </p>
          </div>
        ) : canManageTimer ? (
          <div className="text-center py-4 px-3 rounded-xl bg-purple-500/10 border border-purple-500/30 text-xs text-purple-300 space-y-1 animate-in fade-in">
            <div className="font-bold flex items-center justify-center gap-1.5 text-purple-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Auction Official / Admin Desk</span>
            </div>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              You are adjudicating the live auction. Real-time bids are submitted exclusively by registered franchise managers.
            </p>
          </div>
        ) : (
          <div className="text-center py-4 px-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
            {user ? (
              <span>Logged in as <strong className="text-slate-200">{user.fullName || user.username}</strong> ({user.roleType}). Only registered & approved Franchise Managers in this auction can submit bids.</span>
            ) : (
              <span>Public Live Viewer mode. Sign in with an approved Franchise Manager account to place real-time bids.</span>
            )}
          </div>
        )}
      </div>

    </div>
  );
};
