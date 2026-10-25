import React from 'react';

// ─── Generic Skeleton Pulse Base ─────────────────────────────────────────────
const Pulse: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`animate-pulse bg-slate-800/70 rounded-xl ${className}`} />
);

// ─── Stat Card Skeleton ───────────────────────────────────────────────────────
export const StatCardSkeleton: React.FC = () => (
  <div className="glass-panel rounded-3xl p-5 border border-slate-800 space-y-3">
    <div className="flex items-center justify-between">
      <Pulse className="h-4 w-24" />
      <Pulse className="h-8 w-8 rounded-xl" />
    </div>
    <Pulse className="h-8 w-32" />
    <Pulse className="h-3 w-20" />
  </div>
);

// ─── Table Row Skeleton ───────────────────────────────────────────────────────
export const TableRowSkeleton: React.FC<{ cols?: number }> = ({ cols = 5 }) => (
  <tr className="border-b border-slate-800/50">
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <Pulse className={`h-4 ${i === 0 ? 'w-32' : 'w-20'}`} />
      </td>
    ))}
  </tr>
);

// ─── Player Card Skeleton ─────────────────────────────────────────────────────
export const PlayerCardSkeleton: React.FC = () => (
  <div className="glass-panel rounded-2xl p-4 border border-slate-800 space-y-3">
    <div className="flex items-center gap-3">
      <Pulse className="h-12 w-12 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <Pulse className="h-4 w-28" />
        <Pulse className="h-3 w-20" />
      </div>
      <Pulse className="h-6 w-14 rounded-full" />
    </div>
    <div className="grid grid-cols-3 gap-2">
      <Pulse className="h-10 rounded-xl" />
      <Pulse className="h-10 rounded-xl" />
      <Pulse className="h-10 rounded-xl" />
    </div>
  </div>
);

// ─── Team Card Skeleton ───────────────────────────────────────────────────────
export const TeamCardSkeleton: React.FC = () => (
  <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
    <div className="flex items-center gap-3">
      <Pulse className="h-14 w-14 rounded-2xl shrink-0" />
      <div className="flex-1 space-y-2">
        <Pulse className="h-5 w-32" />
        <Pulse className="h-3 w-20" />
      </div>
    </div>
    <Pulse className="h-2 w-full rounded-full" />
    <div className="flex justify-between">
      <Pulse className="h-4 w-20" />
      <Pulse className="h-4 w-16" />
    </div>
  </div>
);

// ─── Dashboard Grid Skeleton (4 stat cards + 1 big chart) ────────────────────
export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6 animate-in fade-in">
    {/* Header */}
    <div className="space-y-2">
      <Pulse className="h-8 w-56" />
      <Pulse className="h-4 w-80" />
    </div>

    {/* Stat Cards */}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>

    {/* Big content area */}
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8">
        <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
          <Pulse className="h-5 w-40" />
          <Pulse className="h-64 w-full rounded-2xl" />
        </div>
      </div>
      <div className="lg:col-span-4 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
    </div>
  </div>
);

// ─── Table Skeleton ───────────────────────────────────────────────────────────
export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 6,
  cols = 5,
}) => (
  <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden">
    {/* Header */}
    <div className="px-4 py-3 bg-slate-900/60 border-b border-slate-800 flex gap-4">
      {Array.from({ length: cols }).map((_, i) => (
        <Pulse key={i} className={`h-3 ${i === 0 ? 'w-24' : 'w-16'}`} />
      ))}
    </div>
    {/* Rows */}
    <table className="w-full">
      <tbody>
        {Array.from({ length: rows }).map((_, i) => (
          <TableRowSkeleton key={i} cols={cols} />
        ))}
      </tbody>
    </table>
  </div>
);

// ─── Player Grid Skeleton ─────────────────────────────────────────────────────
export const PlayerGridSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <PlayerCardSkeleton key={i} />
    ))}
  </div>
);

// ─── Auction Spotlight Skeleton ───────────────────────────────────────────────
export const AuctionSpotlightSkeleton: React.FC = () => (
  <div className="glass-panel rounded-3xl p-8 border border-slate-800 space-y-6 animate-in fade-in">
    <div className="flex flex-col items-center space-y-4">
      <Pulse className="h-32 w-32 rounded-3xl" />
      <Pulse className="h-7 w-48" />
      <Pulse className="h-4 w-32" />
    </div>
    <div className="grid grid-cols-3 gap-3">
      <Pulse className="h-16 rounded-2xl" />
      <Pulse className="h-16 rounded-2xl" />
      <Pulse className="h-16 rounded-2xl" />
    </div>
    <Pulse className="h-12 w-full rounded-2xl" />
  </div>
);
