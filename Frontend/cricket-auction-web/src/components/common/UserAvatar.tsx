import React, { useState, useEffect } from 'react';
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

  const roleBgGradient = hasAdmin
    ? 'bg-gradient-to-tr from-amber-400 via-yellow-500 to-amber-600 text-slate-950 font-black'
    : isTeamManager
    ? 'bg-gradient-to-tr from-amber-500 to-orange-500 text-slate-950 font-black'
    : isAuctioneer
    ? 'bg-gradient-to-tr from-rose-600 to-pink-500 text-white font-black'
    : 'bg-gradient-to-tr from-cyan-500 to-emerald-400 text-slate-950 font-black';

  const roleEmoji = hasAdmin ? '👑' : isTeamManager ? '💼' : isAuctioneer ? '🔨' : '🏏';

  const shouldRenderImage = Boolean(cleanUrl && !hasError);

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center shrink-0 shadow-md ring-1 ring-white/10 ${sizeClasses} ${shapeClass} ${
        shouldRenderImage ? 'bg-slate-900' : roleBgGradient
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
        <span className="select-none leading-none drop-shadow-sm">{roleEmoji}</span>
      )}
    </div>
  );
};

export default UserAvatar;
