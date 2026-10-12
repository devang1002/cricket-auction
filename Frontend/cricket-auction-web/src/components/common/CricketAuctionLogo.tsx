import React from 'react';

interface CricketAuctionLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
}

export const CricketAuctionLogo: React.FC<CricketAuctionLogoProps> = ({
  className = '',
  size = 'md',
  showText = false,
}) => {
  const sizeMap = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
    xl: 'w-20 h-20',
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Premium Vector Sports Crest Icon */}
      <div className={`relative ${currentSize} shrink-0 group-hover:scale-105 transition-transform duration-300`}>
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-[0_0_12px_rgba(245,158,11,0.35)]"
        >
          <defs>
            {/* Outer Shield Gold Gradient */}
            <linearGradient id="shieldGold" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="40%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>

            {/* Inner Shield Royal Dark Gradient */}
            <linearGradient id="shieldDark" x1="32" y1="4" x2="32" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>

            {/* Metallic Gavel Gold */}
            <linearGradient id="gavelGold" x1="12" y1="12" x2="30" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>

            {/* Willow Cricket Bat */}
            <linearGradient id="batWillow" x1="48" y1="14" x2="20" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="60%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>

            {/* Glowing Red Cricket Ball */}
            <radialGradient id="redBall" cx="38%" cy="36%" r="65%">
              <stop offset="0%" stopColor="#FCA5A5" />
              <stop offset="35%" stopColor="#EF4444" />
              <stop offset="85%" stopColor="#991B1B" />
              <stop offset="100%" stopColor="#450A0A" />
            </radialGradient>

            {/* Neon Aura Filter */}
            <filter id="ballNeon" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#EF4444" floodOpacity="0.8" />
            </filter>
          </defs>

          {/* 1. Shield Background Crest */}
          <path
            d="M32 4L54 13V33C54 46.5 44.5 56.5 32 60C19.5 56.5 10 46.5 10 33V13L32 4Z"
            fill="url(#shieldDark)"
            stroke="url(#shieldGold)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Inner Shield Inset Stroke */}
          <path
            d="M32 8L50 15.5V32C50 43.5 42 52.5 32 55.5C22 52.5 14 43.5 14 32V15.5L32 8Z"
            fill="none"
            stroke="#1E293B"
            strokeWidth="1.2"
            opacity="0.8"
          />

          {/* 2. Crossed Cricket Bat (Diagonal: Top-Right to Bottom-Left) */}
          <g transform="rotate(42 32 32)">
            {/* Bat Handle */}
            <rect x="30" y="10" width="4" height="14" rx="2" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1" />
            <line x1="30" y1="14" x2="34" y2="14" stroke="#0F172A" strokeWidth="0.8" />
            <line x1="30" y1="18" x2="34" y2="18" stroke="#0F172A" strokeWidth="0.8" />
            {/* Bat Blade */}
            <path
              d="M29 24C28 25 28 47 28 48C28 50 36 50 36 48C36 47 36 25 35 24Z"
              fill="url(#batWillow)"
              stroke="#0F172A"
              strokeWidth="1"
            />
          </g>

          {/* 3. Crossed Auction Gavel (Diagonal: Top-Left to Bottom-Right) */}
          <g transform="rotate(-42 32 32)">
            {/* Gavel Handle */}
            <rect x="30.5" y="12" width="3" height="38" rx="1.5" fill="url(#gavelGold)" stroke="#0F172A" strokeWidth="0.8" />
            {/* Gavel Head */}
            <rect x="23" y="14" width="18" height="9" rx="2.5" fill="url(#gavelGold)" stroke="#FFFBEB" strokeWidth="0.8" />
            {/* Gavel Head Rim Accents */}
            <line x1="26" y1="14" x2="26" y2="23" stroke="#78350F" strokeWidth="1" />
            <line x1="38" y1="14" x2="38" y2="23" stroke="#78350F" strokeWidth="1" />
          </g>

          {/* 4. Center 3D Cricket Ball with White Seam */}
          <g filter="url(#ballNeon)">
            <circle cx="32" cy="32" r="10.5" fill="url(#redBall)" stroke="#FEF08A" strokeWidth="0.8" />
            {/* Ball Seam (Curved Arc with Stitches) */}
            <path
              d="M24 28C27 34 37 34 40 28"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeDasharray="1.5 1"
            />
            {/* Specular Highlight on Ball */}
            <ellipse cx="29" cy="27" rx="3.5" ry="2" transform="rotate(-25 29 27)" fill="#FFFFFF" opacity="0.5" />
          </g>
        </svg>
      </div>

      {/* Brand Text (Optional) */}
      {showText && (
        <div>
          <span className="font-black text-lg tracking-tight text-white font-display block">
            CRICKET AUCTION
          </span>
          <p className="text-[11px] text-slate-400 font-mono">Live Bidding & Player Management Portal</p>
        </div>
      )}
    </div>
  );
};

export default CricketAuctionLogo;
