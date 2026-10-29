import { colors } from '../theme/colors';

export interface HeroTierInfo {
  name: string;
  tier: string;
  color: string;
  bg: string;
}

export function getHeroTier(score?: number): HeroTierInfo {
  const val = score || 0;
  if (val >= 90) {
    return { name: 'Legendary', tier: 'S+', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.18)' };
  }
  if (val >= 80) {
    return { name: 'Elite', tier: 'S', color: '#2563EB', bg: 'rgba(37, 99, 235, 0.18)' };
  }
  if (val >= 70) {
    return { name: 'Star', tier: 'A', color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.18)' };
  }
  if (val >= 60) {
    return { name: 'Veteran', tier: 'B', color: '#A855F7', bg: 'rgba(168, 85, 247, 0.18)' };
  }
  return { name: 'Rising', tier: 'C', color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.18)' };
}

export interface RoleInfo {
  label: string;
  color: string;
  bg: string;
}

export function getRoleColor(role?: string): RoleInfo {
  const normalized = (role || '').toLowerCase().replace(/[-_ ]/g, '');
  if (normalized.includes('bat')) {
    return { label: 'Batsman', color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.15)' };
  }
  if (normalized.includes('bowl')) {
    return { label: 'Bowler', color: '#2563EB', bg: 'rgba(37, 99, 235, 0.15)' };
  }
  if (normalized.includes('all')) {
    return { label: 'All-Rounder', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' };
  }
  if (normalized.includes('keep') || normalized.includes('wk')) {
    return { label: 'Wicket-Keeper', color: '#EC4899', bg: 'rgba(236, 72, 153, 0.15)' };
  }
  return { label: role || 'Player', color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.15)' };
}

export interface MatchStatusInfo {
  label: string;
  color: string;
  bg: string;
  isLive: boolean;
}

export function getMatchStatusInfo(status?: string): MatchStatusInfo {
  const norm = (status || '').toLowerCase();
  if (norm === 'live' || norm === 'inprogress') {
    return { label: 'LIVE', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.18)', isLive: true };
  }
  if (norm === 'inningsbreak') {
    return { label: 'INNINGS BREAK', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.18)', isLive: true };
  }
  if (norm === 'completed' || norm === 'finished') {
    return { label: 'COMPLETED', color: '#2563EB', bg: 'rgba(37, 99, 235, 0.18)', isLive: false };
  }
  if (norm === 'abandoned' || norm === 'cancelled') {
    return { label: 'ABANDONED', color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.18)', isLive: false };
  }
  return { label: 'UPCOMING', color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.18)', isLive: false };
}

export function formatDate(dateString?: string, options?: { showTime?: boolean }): string {
  if (!dateString) return 'TBD';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    if (options?.showTime) {
      return d.toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    return d.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString?: string): string {
  return formatDate(dateString, { showTime: true });
}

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

export function formatPlayerType(type: any): string {
  if (typeof type === 'string') return type;
  switch (type) {
    case 1:
      return 'Batsman';
    case 2:
      return 'Bowler';
    case 3:
      return 'All-Rounder';
    case 4:
      return 'Wicket-Keeper';
    default:
      return 'Player';
  }
}

export function formatNumber(val?: number): string {
  if (val === undefined || val === null || isNaN(val)) return '0';
  return val.toLocaleString('en-IN');
}

export function formatRoleType(role: any): string {
  if (typeof role === 'string') return role;
  switch (role) {
    case 1:
      return 'SuperAdmin';
    case 2:
      return 'Admin';
    case 3:
      return 'Auctioneer';
    case 4:
      return 'TeamManager';
    case 5:
      return 'Viewer';
    case 6:
      return 'MatchOrganizer';
    default:
      return 'User';
  }
}

