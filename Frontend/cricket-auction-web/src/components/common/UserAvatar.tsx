import React, { useState, useEffect } from 'react';
import { Crown, Shield, Gavel, User as UserIcon } from 'lucide-react';
import { User, UserRoleType } from '../../types';

interface UserAvatarProps {
  user?: Partial<User> | null;
  avatarUrl?: string | null;
  roleType?: UserRoleType;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'circle';
  className?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  user,
  avatarUrl,
  roleType,
  name,
  size = 'md',
  shape = 'rounded',
  className = ''
}) => {
  const effectiveRoleType = roleType ?? user?.roleType ?? UserRoleType.Viewer;
  const rawUrl = avatarUrl ?? user?.avatarUrl;
  const displayName = name ?? user?.fullName ?? user?.username ?? 'User';

  const cleanUrl = typeof rawUrl === 'string' && rawUrl.trim() !== '' && rawUrl !== 'null' && rawUrl !== 'undefined'
    ? rawUrl.trim()
    : null;

  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [cleanUrl]);

  const hasAdmin = effectiveRoleType === UserRoleType.SuperAdmin || effectiveRoleType === UserRoleType.Admin;
  const isTeamManager = effectiveRoleType === UserRoleType.TeamManager;
  const isAuctioneer = effectiveRoleType === UserRoleType.Auctioneer;

  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-10 h-10 text-base',
    xl: 'w-12 h-12 text-lg'
  }[size];

  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';

  const iconSizeClasses = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
    xl: 'w-6 h-6'
  }[size];

  const roleBgGradient = 'bg-gradient-to-br from-crimson via-crimson to-crimson-dark text-sand border border-sand/30 font-black';

  const RoleIcon = hasAdmin
    ? Crown
    : isTeamManager
    ? Shield
    : isAuctioneer
    ? Gavel
    : UserIcon;

  const shouldRenderImage = Boolean(cleanUrl && !hasError);

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center shrink-0 shadow-md ${sizeClasses} ${shapeClass} ${
        shouldRenderImage ? 'bg-slate-900 ring-1 ring-white/10' : roleBgGradient
      } ${className}`}
      title={displayName}
    >
      {shouldRenderImage ? (
        <img
          src={cleanUrl!}
          alt=""
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
          loading="eager"
        />
      ) : (
        <RoleIcon className={`${iconSizeClasses} text-sand`} strokeWidth={2.2} />
      )}
    </div>
  );
};

export default UserAvatar;
