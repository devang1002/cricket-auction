import React, { useEffect, useState } from 'react';
import { AuctionResult } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { Trophy, XCircle, FastForward, Pause, Play } from 'lucide-react';

interface SoldCelebrationModalProps {
  soldResult: AuctionResult | null;
  unsoldResult: AuctionResult | null;
  onClose: () => void;
  onAdvanceNext?: () => void;
  autoAdvanceDelay?: number;
}

export const SoldCelebrationModal: React.FC<SoldCelebrationModalProps> = ({
  soldResult,
  unsoldResult,
  onClose,
  onAdvanceNext,
  autoAdvanceDelay = 3
}) => {
  const isSold = !!soldResult;
  const isUnsold = !!unsoldResult && !soldResult;
  const result = soldResult || unsoldResult;

  const [countdown, setCountdown] = useState<number>(autoAdvanceDelay);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  useEffect(() => {
    if (result) {
      setCountdown(autoAdvanceDelay);
      setIsPaused(false);
    }
  }, [result, autoAdvanceDelay]);

  useEffect(() => {
    if (!result || isPaused || countdown <= 0) return;

    const timer = setTimeout(() => {
      if (countdown === 1) {
        if (onAdvanceNext) {
          onAdvanceNext();
        } else {
          onClose();
        }
      } else {
        setCountdown((c) => c - 1);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [result, isPaused, countdown, onAdvanceNext, onClose]);

  if (!result) return null;

  const handleNextNow = () => {
    if (onAdvanceNext) {
      onAdvanceNext();
    } else {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isSold || isUnsold}
      onClose={onClose}
      title={isSold ? '🎉 PLAYER SOLD!' : '❌ PLAYER UNSOLD'}
      maxWidth="md"
    >
      <div className="text-center py-2 space-y-4">
        {/* Animated Badge */}
        <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-amber-500/20 to-yellow-400/20 border border-amber-500/40 text-amber-400 animate-bounce">
          {isSold ? <Trophy className="w-8 h-8" /> : <XCircle className="w-8 h-8 text-rose-400" />}
        </div>

        {/* Player Avatar */}
        <div className="w-24 h-24 mx-auto rounded-2xl overflow-hidden border-2 border-amber-400 p-0.5 shadow-2xl shadow-amber-500/20">
          <img
            src={result.playerImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80'}
            alt={result.playerName}
            className="w-full h-full object-cover rounded-xl"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80';
            }}
          />
        </div>

        <div>
          <h3 className="text-2xl font-black text-white font-display tracking-tight">
            {result.playerName}
          </h3>
          <p className="text-xs text-slate-400">
            {formatPlayerType(result.playerType)} • {result.country}
          </p>
        </div>

        {isSold ? (
          <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/40">
            <div className="text-xs font-mono text-slate-400 uppercase">Acquired by</div>
            <div className="text-xl font-extrabold text-emerald-400 font-display mt-0.5">
              {result.winningTeamName}
            </div>

            <div className="mt-3 pt-3 border-t border-slate-800">
              <div className="text-xs font-mono text-slate-400 uppercase">Final Hammer Price</div>
              <div className="text-3xl font-black text-amber-400 font-mono mt-0.5">
                {formatCurrency(result.finalPrice)}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-slate-950 border border-rose-500/40">
            <p className="text-xs text-rose-400 font-semibold">
              No franchise placed a bid matching the base price of {formatCurrency(result.basePrice)}.
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Moved to the Unsold Pool. Can be queued for Re-Auction in later rounds.
            </p>
          </div>
        )}

        {/* Auto-Advance Countdown Pill */}
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2 text-xs">
            <FastForward className="w-4 h-4 text-cyan-400" />
            <span className="text-slate-300 font-medium">
              {!isPaused ? (
                <>Next player in queue in <span className="font-bold font-mono text-cyan-400 text-sm">{countdown}s</span></>
              ) : (
                <span className="text-amber-400 font-semibold">Auto-advance paused</span>
              )}
            </span>
          </div>

          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={() => setIsPaused(!isPaused)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition"
              title={isPaused ? 'Resume countdown' : 'Pause countdown'}
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleNextNow}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs transition shadow-md shadow-cyan-500/20"
            >
              Next Now
            </button>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider transition"
        >
          Close Celebration
        </button>
      </div>
    </Modal>
  );
};
