import React, { useEffect, useState } from 'react';
import { AuctionResult } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { PlayerAvatar } from '../common/PlayerAvatar';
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
        <div className="inline-flex p-3 rounded-2xl bg-crimson/20 border border-crimson/40 text-sand animate-bounce">
          {isSold ? <Trophy className="w-8 h-8" /> : <XCircle className="w-8 h-8 text-slate-400" />}
        </div>

        {/* Player Avatar */}
        <div className="flex justify-center">
          <PlayerAvatar
            name={result.playerName}
            imageUrl={result.playerImage}
            role={formatPlayerType(result.playerType)}
            size="2xl"
            shape="rounded"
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
          <div className="p-4 rounded-2xl bg-slate-950 border border-crimson/40">
            <div className="text-xs font-mono text-slate-400 uppercase">Acquired by</div>
            <div className="text-xl font-extrabold text-sand font-display mt-0.5">
              {result.winningTeamName}
            </div>

            <div className="mt-3 pt-3 border-t border-slate-800">
              <div className="text-xs font-mono text-slate-400 uppercase">Final Hammer Price</div>
              <div className="text-3xl font-black text-white font-mono mt-0.5">
                {formatCurrency(result.finalPrice)}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
            <p className="text-xs text-slate-300 font-semibold">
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
            <FastForward className="w-4 h-4 text-sand" />
            <span className="text-slate-300 font-medium">
              {!isPaused ? (
                <>Next player in queue in <span className="font-bold font-mono text-sand text-sm">{countdown}s</span></>
              ) : (
                <span className="text-slate-400 font-semibold">Auto-advance paused</span>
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
              className="px-3.5 py-1.5 rounded-lg bg-crimson hover:bg-crimson-hover text-sand font-bold text-xs transition shadow-md shadow-sm border border-crimson-hover"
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
