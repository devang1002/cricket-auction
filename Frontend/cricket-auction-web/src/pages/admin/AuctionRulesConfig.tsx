import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Auction, AuctionRule, BidIncrementRule } from '../../types';
import { auctionApi } from '../../api/auctionApi';
import { formatCurrency } from '../../utils/formatters';
import { Sliders, Plus, Trash2, CheckCircle, AlertTriangle, Sparkles, Trophy, ShieldAlert } from 'lucide-react';

// Preset increment templates for common cricket tournament tiers
const PRESETS: { id: string; name: string; description: string; tiers: BidIncrementRule[] }[] = [
  {
    id: 'grassroots',
    name: 'Grassroots / Local (Small Bids)',
    description: 'Perfect for local/box cricket tournaments with ₹500 - ₹1,000 opening bids',
    tiers: [
      { minPrice: 0, maxPrice: 5000, incrementAmount: 500 },
      { minPrice: 5000, maxPrice: 25000, incrementAmount: 1000 },
      { minPrice: 25000, maxPrice: 50000, incrementAmount: 2500 },
      { minPrice: 50000, maxPrice: 100000, incrementAmount: 5000 },
      { minPrice: 100000, maxPrice: 500000, incrementAmount: 10000 },
      { minPrice: 500000, maxPrice: 2000000, incrementAmount: 25000 },
    ]
  },
  {
    id: 'club',
    name: 'Club / Regional League',
    description: 'Balanced increments for standard club tournaments with ₹10,000+ base prices',
    tiers: [
      { minPrice: 0, maxPrice: 25000, incrementAmount: 1000 },
      { minPrice: 25000, maxPrice: 100000, incrementAmount: 5000 },
      { minPrice: 100000, maxPrice: 500000, incrementAmount: 10000 },
      { minPrice: 500000, maxPrice: 2000000, incrementAmount: 25000 },
      { minPrice: 2000000, maxPrice: 10000000, incrementAmount: 50000 },
    ]
  },
  {
    id: 'premier',
    name: 'Premier / IPL High Stakes',
    description: 'High budget multi-crore franchise leagues with ₹10L - ₹1Cr jump tiers',
    tiers: [
      { minPrice: 0, maxPrice: 1000000, incrementAmount: 50000 },
      { minPrice: 1000000, maxPrice: 5000000, incrementAmount: 200000 },
      { minPrice: 5000000, maxPrice: 10000000, incrementAmount: 500000 },
      { minPrice: 10000000, maxPrice: 50000000, incrementAmount: 2500000 },
      { minPrice: 50000000, maxPrice: 200000000, incrementAmount: 5000000 },
    ]
  }
];

export const AuctionRulesConfig: React.FC = () => {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState<number>(1);
  const [rules, setRules] = useState<AuctionRule | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Fetch auction list
  useEffect(() => {
    const fetchAuctions = async () => {
      try {
        const list = await auctionApi.getAuctions();
        setAuctions(list);
        if (list.length > 0) {
          setSelectedAuctionId(list[0].id);
        }
      } catch (err) {
        console.error('Failed to fetch auctions:', err);
      }
    };
    fetchAuctions();
  }, []);

  // Fetch rules whenever selectedAuctionId changes
  useEffect(() => {
    if (!selectedAuctionId) return;
    const fetchRule = async () => {
      setLoading(true);
      setSaveError(null);
      try {
        const data = await auctionApi.getAuctionRule(selectedAuctionId);
        // If data has no bid increment rules, populate with grassroots default
        if (!data.bidIncrementRules || data.bidIncrementRules.length === 0) {
          data.bidIncrementRules = PRESETS[0].tiers;
        }
        setRules(data);
      } catch (e: any) {
        console.error('Error fetching auction rule:', e);
        // Fallback default structure
        setRules({
          id: 0,
          auctionId: selectedAuctionId,
          defaultTeamPurse: 1000000,
          maxTeamPurse: 1000000,
          minSquadSize: 11,
          maxSquadSize: 15,
          maxForeignPlayers: 4,
          minDomesticPlayers: 7,
          defaultBidTimerSeconds: 30,
          lowPurseWarningThreshold: 100000,
          allowAutoSellOnTimeout: true,
          bidIncrementRules: PRESETS[0].tiers
        });
      } finally {
        setLoading(false);
      }
    };
    fetchRule();
  }, [selectedAuctionId]);

  const handleApplyPreset = (presetId: string) => {
    if (!rules) return;
    const preset = PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    setRules({
      ...rules,
      bidIncrementRules: [...preset.tiers]
    });
  };

  const handleAddIncrement = () => {
    if (!rules) return;
    const lastTier = rules.bidIncrementRules[rules.bidIncrementRules.length - 1];
    const newMin = lastTier ? lastTier.maxPrice : 100000;
    const newMax = newMin * 2;
    const newInc = lastTier ? lastTier.incrementAmount * 2 : 10000;

    const newTier: BidIncrementRule = {
      minPrice: newMin,
      maxPrice: newMax,
      incrementAmount: newInc
    };

    setRules({
      ...rules,
      bidIncrementRules: [...rules.bidIncrementRules, newTier]
    });
  };

  const handleUpdateIncrement = (index: number, field: keyof BidIncrementRule, value: number) => {
    if (!rules) return;
    const updated = [...rules.bidIncrementRules];
    updated[index] = {
      ...updated[index],
      [field]: value
    };
    setRules({
      ...rules,
      bidIncrementRules: updated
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
    setSaveError(null);
    try {
      await auctionApi.saveAuctionRule(rules);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err: any) {
      console.error(err);
      setSaveError(err.message || 'Failed to save auction rules');
    }
  };

  if (loading && !rules) {
    return (
      <div className="p-8 text-center text-slate-400 font-mono animate-pulse">
        Loading auction rules configuration...
      </div>
    );
  }

  if (!rules) return null;

  return (
    <div className="space-y-6 animate-in fade-in w-full max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Auction Rules & Increment Engine"
        subtitle="Configure dynamic purse limits, squad quotas, and custom bid increment brackets"
        badge="CONFIG"
      >
        <div className="flex items-center gap-3">
          {savedSuccess && (
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center space-x-1.5 animate-in fade-in">
              <CheckCircle className="w-4 h-4" />
              <span>Rules Saved & Applied to Floor!</span>
            </div>
          )}
          {saveError && (
            <div className="px-3.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 text-xs font-bold flex items-center space-x-1.5 animate-in fade-in">
              <AlertTriangle className="w-4 h-4" />
              <span>{saveError}</span>
            </div>
          )}
        </div>
      </PageHeader>

      {/* Auction Selector Bar */}
      {auctions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center space-x-3">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono">
              Active Tournament / Auction:
            </span>
          </div>
          <select
            value={selectedAuctionId}
            onChange={(e) => setSelectedAuctionId(Number(e.target.value))}
            className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-display text-sm focus:border-amber-400 focus:outline-none"
          >
            {auctions.map((auc) => (
              <option key={auc.id} value={auc.id}>
                {auc.name || auc.auctionName || `Auction #${auc.id}`} ({auc.auctionType || 'Player Auction'})
              </option>
            ))}
          </select>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Dynamic Bid Increment Brackets & Presets */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white font-display flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Dynamic Bid Increment Engine</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Controls the step increment (e.g. +₹500, +₹1,000) when managers click Quick Bid or raise the current player price
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddIncrement}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold flex items-center space-x-1.5 transition border border-slate-700 hover:border-amber-400"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Tier</span>
            </button>
          </div>

          {/* Quick Apply Presets */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              Load Preset Templates:
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleApplyPreset(p.id)}
                  className="p-3.5 rounded-2xl bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/60 text-left transition-all group"
                >
                  <div className="font-bold text-xs text-white group-hover:text-amber-400 flex items-center justify-between font-display">
                    <span>{p.name}</span>
                    <span className="text-[10px] text-amber-400 font-mono opacity-80">Apply</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {p.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Tier List */}
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-12 gap-3 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
              <span className="col-span-1">Tier</span>
              <span className="col-span-3">Min Bid (₹)</span>
              <span className="col-span-3">Max Bid (₹)</span>
              <span className="col-span-4">Step Increment (₹)</span>
              <span className="col-span-1 text-right">Action</span>
            </div>

            {rules.bidIncrementRules.map((inc, index) => (
              <div
                key={index}
                className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 grid grid-cols-12 gap-3 items-center text-xs font-mono transition"
              >
                <div className="col-span-1 font-bold text-slate-400">
                  #{index + 1}
                </div>

                {/* Min Price */}
                <div className="col-span-3">
                  <input
                    type="number"
                    value={inc.minPrice}
                    onChange={(e) => handleUpdateIncrement(index, 'minPrice', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 text-white font-mono text-xs focus:outline-none"
                    placeholder="Min Price"
                  />
                  <span className="text-[10px] text-slate-500 block mt-0.5 font-sans">
                    {formatCurrency(inc.minPrice)}
                  </span>
                </div>

                {/* Max Price */}
                <div className="col-span-3">
                  <input
                    type="number"
                    value={inc.maxPrice}
                    onChange={(e) => handleUpdateIncrement(index, 'maxPrice', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 text-white font-mono text-xs focus:outline-none"
                    placeholder="Max Price"
                  />
                  <span className="text-[10px] text-slate-500 block mt-0.5 font-sans">
                    {formatCurrency(inc.maxPrice)}
                  </span>
                </div>

                {/* Increment Amount */}
                <div className="col-span-4">
                  <div className="flex items-center gap-1.5">
                    <span className="text-amber-400 font-bold">+₹</span>
                    <input
                      type="number"
                      value={inc.incrementAmount}
                      onChange={(e) => handleUpdateIncrement(index, 'incrementAmount', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 focus:border-amber-400 text-amber-300 font-mono text-xs font-bold focus:outline-none"
                      placeholder="Increment"
                    />
                  </div>
                  <span className="text-[10px] text-amber-400/80 block mt-0.5 font-sans">
                    Step: +{formatCurrency(inc.incrementAmount)}
                  </span>
                </div>

                {/* Remove Tier */}
                <div className="col-span-1 text-right">
                  <button
                    type="button"
                    onClick={() => handleRemoveIncrement(index)}
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                    title="Delete tier"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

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
                onChange={(e) => setRules({ ...rules, defaultTeamPurse: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:border-amber-400 focus:outline-none"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                {formatCurrency(rules.defaultTeamPurse)}
              </span>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Max Franchise Purse (₹)</label>
              <input
                type="number"
                value={rules.maxTeamPurse}
                onChange={(e) => setRules({ ...rules, maxTeamPurse: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:border-amber-400 focus:outline-none"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                {formatCurrency(rules.maxTeamPurse)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
            <div>
              <label className="block text-slate-300 font-semibold mb-1 font-sans">Min Squad Size</label>
              <input
                type="number"
                value={rules.minSquadSize}
                onChange={(e) => setRules({ ...rules, minSquadSize: parseInt(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 font-sans">Max Squad Size</label>
              <input
                type="number"
                value={rules.maxSquadSize}
                onChange={(e) => setRules({ ...rules, maxSquadSize: parseInt(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 font-sans">Max Overseas (Foreign)</label>
              <input
                type="number"
                value={rules.maxForeignPlayers}
                onChange={(e) => setRules({ ...rules, maxForeignPlayers: parseInt(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-amber-400 focus:border-amber-400 focus:outline-none font-bold"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 font-sans">Min Domestic</label>
              <input
                type="number"
                value={rules.minDomesticPlayers}
                onChange={(e) => setRules({ ...rules, minDomesticPlayers: parseInt(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="submit"
            className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-xs uppercase tracking-wider shadow-xl shadow-amber-500/25 transition hover:scale-[1.01]"
          >
            Save All Auction Rules & Apply
          </button>
        </div>
      </form>
    </div>
  );
};
