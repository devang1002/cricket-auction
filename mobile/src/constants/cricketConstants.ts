import {
  PlayerType,
  BattingStyle,
  BowlingStyle,
  AuctionStatus,
  PlayerAuctionStatus,
  UserRoleType,
} from '../types';
import { colors } from '../theme/colors';

export const PLAYER_TYPE_CONFIG = {
  [PlayerType.Batsman]: {
    label: 'Batsman',
    shortLabel: 'BAT',
    color: colors.roleBatsman,
    bgColor: '#EFF6FF',
    iconName: 'user',
  },
  [PlayerType.Bowler]: {
    label: 'Bowler',
    shortLabel: 'BOWL',
    color: colors.roleBowler,
    bgColor: '#EFF6FF',
    iconName: 'disc',
  },
  [PlayerType.AllRounder]: {
    label: 'All-Rounder',
    shortLabel: 'ALL',
    color: colors.roleAllRounder,
    bgColor: '#F5F3FF',
    iconName: 'zap',
  },
  [PlayerType.WicketKeeper]: {
    label: 'Wicket Keeper',
    shortLabel: 'WK',
    color: colors.roleWicketKeeper,
    bgColor: '#FFFBEB',
    iconName: 'shield',
  },
};

export const BATTING_STYLE_LABELS: Record<BattingStyle, string> = {
  [BattingStyle.RightHand]: 'Right Hand Bat',
  [BattingStyle.LeftHand]: 'Left Hand Bat',
};

export const BOWLING_STYLE_LABELS: Record<BowlingStyle, string> = {
  [BowlingStyle.RightArmFast]: 'Right Arm Fast',
  [BowlingStyle.LeftArmFast]: 'Left Arm Fast',
  [BowlingStyle.RightArmMedium]: 'Right Arm Medium',
  [BowlingStyle.LeftArmMedium]: 'Left Arm Medium',
  [BowlingStyle.RightArmSpin]: 'Right Arm Spin',
  [BowlingStyle.LeftArmSpin]: 'Left Arm Spin',
  [BowlingStyle.None]: 'None',
};

export const AUCTION_STATUS_CONFIG: Record<
  AuctionStatus,
  { label: string; color: string; bgColor: string }
> = {
  [AuctionStatus.Draft]: { label: 'Draft', color: colors.secondary, bgColor: colors.secondaryMuted },
  [AuctionStatus.Scheduled]: { label: 'Scheduled', color: colors.info, bgColor: colors.infoLight },
  [AuctionStatus.RegistrationOpen]: { label: 'Registration Open', color: colors.accent, bgColor: colors.accentMuted },
  [AuctionStatus.RegistrationClosed]: { label: 'Registration Closed', color: colors.secondaryDark, bgColor: colors.secondaryMuted },
  [AuctionStatus.Ready]: { label: 'Ready', color: colors.goldDark, bgColor: colors.goldLight },
  [AuctionStatus.Live]: { label: 'LIVE NOW', color: colors.liveIndicator, bgColor: colors.dangerLight },
  [AuctionStatus.Paused]: { label: 'Paused', color: colors.warningDark, bgColor: colors.warningLight },
  [AuctionStatus.Completed]: { label: 'Completed', color: colors.successDark, bgColor: colors.successLight },
  [AuctionStatus.Cancelled]: { label: 'Cancelled', color: colors.dangerDark, bgColor: colors.dangerLight },
};

export const PLAYER_AUCTION_STATUS_CONFIG: Record<
  PlayerAuctionStatus,
  { label: string; color: string; bgColor: string }
> = {
  [PlayerAuctionStatus.Pending]: { label: 'Pending', color: colors.secondary, bgColor: colors.secondaryMuted },
  [PlayerAuctionStatus.Queued]: { label: 'In Queue', color: colors.info, bgColor: colors.infoLight },
  [PlayerAuctionStatus.InAuction]: { label: 'UNDER HAMMER', color: colors.goldDark, bgColor: colors.goldLight },
  [PlayerAuctionStatus.Sold]: { label: 'SOLD', color: colors.successDark, bgColor: colors.successLight },
  [PlayerAuctionStatus.Unsold]: { label: 'UNSOLD', color: colors.dangerDark, bgColor: colors.dangerLight },
  [PlayerAuctionStatus.Withdrawn]: { label: 'Withdrawn', color: colors.secondaryDark, bgColor: colors.secondaryMuted },
  [PlayerAuctionStatus.Skipped]: { label: 'Skipped', color: colors.warningDark, bgColor: colors.warningLight },
  [PlayerAuctionStatus.ReAuction]: { label: 'Re-Auction', color: colors.accentDark, bgColor: colors.accentMuted },
};

export const USER_ROLE_LABELS: Record<UserRoleType, string> = {
  [UserRoleType.SuperAdmin]: 'Super Admin',
  [UserRoleType.Admin]: 'League Admin',
  [UserRoleType.Auctioneer]: 'Auctioneer',
  [UserRoleType.TeamManager]: 'Team Owner / Manager',
  [UserRoleType.Viewer]: 'Viewer / Player',
  [UserRoleType.MatchOrganizer]: 'Match Organizer',
};

