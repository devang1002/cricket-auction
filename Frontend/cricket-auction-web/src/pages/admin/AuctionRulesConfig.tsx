import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { AuctionRule, BidIncrementRule } from '../../types';
import { auctionApi } from '../../api/auctionApi';
import { formatCurrency } from '../../utils/formatters';
import { Sliders, Plus, Trash2, CheckCircle, ShieldAlert } from 'lucide-react';

export const AuctionRulesConfig: React.FC = () => {
  const [rules, setRules] = useState<AuctionRule | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    const fetchRule = async () => {
      try {
        const data = await auctionApi.getAuctionRule(1);
        setRules(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchRule();
  }, []);

  const handleAddIncrement = () => {
    if (!rules) return;
    const newInc: BidIncrementRule = {
      minPrice: 100000000,
      maxPrice: 200000000,
      incrementAmount: 10000000
    };
    setRules({
      ...rules,
      bidIncrementRules: [...rules.bidIncrementRules, newInc]
    });
  };

  const handleRemoveIncrement = (index: number) => {
    if (!rules) return;
    setRules({
      ...rules,
      bidIncrementRules: rules.bidIncrementRules.filter((_, i) => i !== index)
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rules) return;
    try {
      await auctionApi.saveAuctionRule(rules);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  if (!rules) return null;

  return (
    <div className="space-y-6 animate-in fade-in w-full">
      <PageHeader
        title="Auction Rules & Increment Engine"
        subtitle="Configure dynamic purse limits, squad quotas, overseas ceilings, and bidding tiers"
        badge="CONFIG"
      >
        {savedSuccess && (
          <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center space-x-1.5 animate-in fade-in">
            <CheckCircle className="w-4 h-4" />
            <span>Rules Applied Successfully!</span>
          </div>
        )}
      </PageHeader>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Purse & Squad Caps */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
          <h3 className="text-base font-bold text-white font-display flex items-center space-x-2">
            <Sliders className="w-4 h-4 text-amber-400" />
            <span>Franchise Financial & Squad Quotas</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Default Franchise Purse (₹)</label>
              <input
                type="number"
                value={rules.defaultTeamPurse}
                onChange={(e) => setRules({ ...rules, defaultTeamPurse: parseFloat(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Max Franchise Purse (₹)</label>
              <input
                type="number"
                value={rules.maxTeamPurse}
                onChange={(e) => setRules({ ...rules, maxTeamPurse: parseFloat(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
            <div>
              <label className="block text-slate-300 font-semibold mb-1 font-sans">Min Squad Size</label>
              <input
                type="number"
                value={rules.minSquadSize}
                onChange={(e) => setRules({ ...rules, minSquadSize: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 font-sans">Max Squad Size</label>
              <input
                type="number"
                value={rules.maxSquadSize}
                onChange={(e) => setRules({ ...rules, maxSquadSize: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 font-sans">Max Overseas (Foreign)</label>
              <input
                type="number"
                value={rules.maxForeignPlayers}
                onChange={(e) => setRules({ ...rules, maxForeignPlayers: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-amber-400"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 font-sans">Min Domestic</label>
              <input
                type="number"
                value={rules.minDomesticPlayers}
                onChange={(e) => setRules({ ...rules, minDomesticPlayers: parseInt(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
          </div>
        </div>

        {/* Dynamic Bid Increment Brackets */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white font-display">
                Dynamic Bid Increment Rules
              </h3>
              <p className="text-xs text-slate-400">Enforce step minimums based on active player price bracket</p>
            </div>
            <button
              type="button"
              onClick={handleAddIncrement}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold flex items-center space-x-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Tier</span>
            </button>
          </div>

          <div className="space-y-2">
            {rules.bidIncrementRules.map((inc, index) => (
              <div
                key={index}
                className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs font-mono"
              >
                <div className="flex items-center space-x-2">
                  <span className="text-slate-500 font-bold">Tier {index + 1}:</span>
                  <span className="text-white font-bold">{formatCurrency(inc.minPrice)}</span>
                  <span className="text-slate-500">to</span>
                  <span className="text-white font-bold">{formatCurrency(inc.maxPrice)}</span>
                </div>

                <div className="flex items-center space-x-3">
                  <span className="text-slate-400">Increment:</span>
                  <span className="text-amber-400 font-black text-sm">{formatCurrency(inc.incrementAmount)}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveIncrement(index)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-8 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-xs uppercase tracking-wider shadow-xl shadow-amber-500/25 transition"
          >
            Save All Auction Rules
          </button>
        </div>
      </form>
    </div>
  );
};
