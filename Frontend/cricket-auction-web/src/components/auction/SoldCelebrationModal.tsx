import React from 'react';
import { AuctionResult, AuctionResultType } from '../../types';
import { formatCurrency, formatPlayerType } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { Trophy, CheckCircle, XCircle } from 'lucide-react';

interface SoldCelebrationModalProps {
  soldResult: AuctionResult | null;
  unsoldResult: AuctionResult | null;
  onClose: () => void;
}

export const SoldCelebrationModal: React.FC<SoldCelebrationModalProps> = ({
  soldResult,
  unsoldResult,
  onClose
}) => {
  const isSold = !!soldResult;
  const isUnsold = !!unsoldResult && !soldResult;
  const result = soldResult || unsoldResult;

  if (!result) return null;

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

        <button
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider transition"
        >
          Continue Live Auction
        </button>
      </div>
    </Modal>
  );
};
