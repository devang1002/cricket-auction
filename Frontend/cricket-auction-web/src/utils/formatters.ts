import { PlayerType, BattingStyle, BowlingStyle, AuctionStatus, PlayerAuctionStatus, UserRoleType } from '../types';

/**
 * Format Indian Cricket Currencies (e.g. ₹2.50 Cr, ₹75 Lakh)
 */
export function formatCurrency(amount?: number | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) return '₹0';
  if (amount === 0) return '₹0';

  const absAmount = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (absAmount >= 10000000) {
    const crores = absAmount / 10000000;
    return `${sign}₹${crores.toFixed(crores % 1 === 0 ? 0 : 2)} Cr`;
  }

  if (absAmount >= 100000) {
    const lakhs = absAmount / 100000;
    return `${sign}₹${lakhs.toFixed(lakhs % 1 === 0 ? 0 : 2)} L`;
  }

  return `${sign}₹${absAmount.toLocaleString('en-IN')}`;
}

export function formatPlayerType(type: PlayerType): string {
  switch (type) {
    case PlayerType.Batsman:
      return 'Batsman';
    case PlayerType.Bowler:
      return 'Bowler';
    case PlayerType.AllRounder:
      return 'All-Rounder';
    case PlayerType.WicketKeeper:
      return 'Wicket-Keeper';
    default:
      return 'Player';
  }
}

export function formatBattingStyle(style: BattingStyle): string {
  switch (style) {
    case BattingStyle.RightHand:
      return 'Right-Hand Bat';
    case BattingStyle.LeftHand:
      return 'Left-Hand Bat';
    default:
      return 'N/A';
  }
}

export function formatBowlingStyle(style: BowlingStyle): string {
  switch (style) {
    case BowlingStyle.RightArmFast:
      return 'Right-Arm Fast';
    case BowlingStyle.LeftArmFast:
      return 'Left-Arm Fast';
    case BowlingStyle.RightArmMedium:
      return 'Right-Arm Medium';
    case BowlingStyle.LeftArmMedium:
      return 'Left-Arm Medium';
    case BowlingStyle.RightArmSpin:
      return 'Right-Arm Spin';
    case BowlingStyle.LeftArmSpin:
      return 'Left-Arm Spin';
    case BowlingStyle.None:
    default:
      return 'None';
  }
}

export function getAuctionStatusBadge(status: AuctionStatus): { label: string; color: string } {
  switch (status) {
    case AuctionStatus.Live:
      return { label: 'LIVE AUCTION', color: 'bg-red-500/20 text-red-400 border-red-500/50' };
    case AuctionStatus.Paused:
      return { label: 'PAUSED', color: 'bg-amber-500/20 text-amber-400 border-amber-500/50' };
    case AuctionStatus.Completed:
      return { label: 'COMPLETED', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' };
    case AuctionStatus.Ready:
      return { label: 'READY', color: 'bg-blue-500/20 text-blue-400 border-blue-500/50' };
    case AuctionStatus.Scheduled:
      return { label: 'SCHEDULED', color: 'bg-purple-500/20 text-purple-400 border-purple-500/50' };
    case AuctionStatus.RegistrationOpen:
      return { label: 'REGISTRATION OPEN', color: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50' };
    default:
      return { label: 'DRAFT', color: 'bg-slate-500/20 text-slate-400 border-slate-500/50' };
  }
}

export function getPlayerAuctionStatusBadge(status: PlayerAuctionStatus): { label: string; color: string } {
  switch (status) {
    case PlayerAuctionStatus.Sold:
      return { label: 'SOLD', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' };
    case PlayerAuctionStatus.Unsold:
      return { label: 'UNSOLD', color: 'bg-rose-500/20 text-rose-400 border-rose-500/50' };
    case PlayerAuctionStatus.InAuction:
      return { label: 'ON FLOOR', color: 'bg-amber-500/20 text-amber-400 border-amber-500/50 animate-pulse' };
    case PlayerAuctionStatus.Queued:
      return { label: 'QUEUED', color: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50' };
    case PlayerAuctionStatus.ReAuction:
      return { label: 'RE-AUCTION', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50' };
    case PlayerAuctionStatus.Skipped:
      return { label: 'SKIPPED', color: 'bg-slate-500/20 text-slate-400 border-slate-500/50' };
    default:
      return { label: 'PENDING', color: 'bg-slate-500/20 text-slate-400 border-slate-500/50' };
  }
}

export function formatRoleType(role: UserRoleType): string {
  switch (role) {
    case UserRoleType.SuperAdmin:
      return 'Super Admin';
    case UserRoleType.Admin:
      return 'Admin';
    case UserRoleType.Auctioneer:
      return 'Auctioneer / Match Organizer';
    case UserRoleType.MatchOrganizer:
      return 'Match Organizer';
    case UserRoleType.TeamManager:
      return 'Franchise Manager';
    case UserRoleType.Viewer:
      return 'Player / Viewer';
    default:
      return 'User';
  }
}

export function formatDate(dateString?: string): string {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString?: string): string {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch {
    return dateString;
  }
}
