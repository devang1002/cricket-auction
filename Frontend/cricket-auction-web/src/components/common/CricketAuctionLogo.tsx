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
    <div className={`inline-flex items-center gap-3 ${className}`}>
      {/* Premium Sports Crest & Auction Gavel Vector Emblem */}
      <div className={`relative ${currentSize} shrink-0 transition-transform duration-300 group-hover:scale-105`}>
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-[0_4px_12px_rgba(245,158,11,0.22)]"
        >
          <defs>
            {/* Outer Shield Chamfered Metallic Gold Border */}
            <linearGradient id="crestGoldGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="30%" stopColor="#F59E0B" />
              <stop offset="70%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>

            {/* Inner Shield Royal Dark Gradient */}
            <linearGradient id="crestDarkBg" x1="32" y1="3" x2="32" y2="61" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="45%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>

            {/* Option A Heritage Crimson & Sand Speed Inset Streak */}
            <linearGradient id="blueAccentGrad" x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--color-sand)" />
              <stop offset="100%" stopColor="var(--color-crimson)" />
            </linearGradient>

            {/* Polished Metallic Gavel Gradient */}
            <linearGradient id="gavelMetallic" x1="20" y1="13" x2="36" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="40%" stopColor="#FBBF24" />
              <stop offset="80%" stopColor="#B45309" />
              <stop offset="100%" stopColor="#451A03" />
            </linearGradient>

            {/* English Willow Cricket Bat Gradient */}
            <linearGradient id="batWillowGrad" x1="48" y1="14" x2="20" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="40%" stopColor="#F59E0B" />
              <stop offset="80%" stopColor="#B45309" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>

            {/* 3D Radiant Red Cricket Ball Radial Gradient */}
            <radialGradient id="cricketBallRadial" cx="35%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#FCA5A5" />
              <stop offset="25%" stopColor="#EF4444" />
              <stop offset="65%" stopColor="#B91C1C" />
              <stop offset="90%" stopColor="#7F1D1D" />
              <stop offset="100%" stopColor="#450A0A" />
            </radialGradient>

            {/* Ball Ambient Glow Filter */}
            <filter id="ballGlowFilter" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1.5" stdDeviation="2" floodColor="#EF4444" floodOpacity="0.6" />
            </filter>

            {/* Gold Star Glow Filter */}
            <filter id="starGlowFilter" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="1" stdDeviation="1" floodColor="#F59E0B" floodOpacity="0.5" />
            </filter>
          </defs>

          {/* 1. Shield Background Crest */}
          <path
            d="M32 3.5L54 11.5V32C54 45.8 44.5 55.8 32 60.5C19.5 55.8 10 45.8 10 32V11.5L32 3.5Z"
            fill="url(#crestDarkBg)"
            stroke="url(#crestGoldGrad)"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* 2. Inner Decorative Tech Inset Border */}
          <path
            d="M32 7.5L49.5 14V31.5C49.5 42.5 41.8 51.5 32 55.5C22.2 51.5 14.5 42.5 14.5 31.5V14L32 7.5Z"
            fill="none"
            stroke="url(#blueAccentGrad)"
            strokeWidth="1.2"
            strokeOpacity="0.45"
          />

          {/* 3. Top Championship Star (Symbol of Excellence) */}
          <path
            d="M32 10.5L33.2 13.5H36.5L33.8 15.4L34.8 18.5L32 16.6L29.2 18.5L30.2 15.4L27.5 13.5H30.8L32 10.5Z"
            fill="#FDE68A"
            stroke="#B45309"
            strokeWidth="0.4"
            filter="url(#starGlowFilter)"
          />

          {/* 4. Crossed Cricket Bat (Diagonal: Top-Right to Bottom-Left) */}
          <g transform="rotate(40 32 33)">
            {/* Grip / Handle */}
            <rect x="30" y="11" width="4" height="13" rx="2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="0.8" />
            <line x1="30" y1="14" x2="34" y2="14" stroke="var(--color-crimson)" strokeWidth="0.8" />
            <line x1="30" y1="17" x2="34" y2="17" stroke="var(--color-crimson)" strokeWidth="0.8" />
            <line x1="30" y1="20" x2="34" y2="20" stroke="var(--color-crimson)" strokeWidth="0.8" />
            {/* Bat Blade */}
            <path
              d="M29.5 24C28 25 27.5 45 28 47.5C28.3 49 35.7 49 36 47.5C36.5 45 36 25 34.5 24Z"
              fill="url(#batWillowGrad)"
              stroke="#78350F"
              strokeWidth="0.9"
            />
            {/* Bat Spine Highlight */}
            <line x1="32" y1="25" x2="32" y2="47" stroke="#FEF3C7" strokeWidth="0.75" strokeOpacity="0.7" />
          </g>

          {/* 5. Crossed Auction Gavel (Diagonal: Top-Left to Bottom-Right) */}
          <g transform="rotate(-40 32 33)">
            {/* Gavel Handle */}
            <rect x="30.5" y="13" width="3" height="36" rx="1.5" fill="url(#crestGoldGrad)" stroke="#451A03" strokeWidth="0.8" />
            {/* Gavel Head */}
            <rect x="23" y="15" width="18" height="9" rx="2.5" fill="url(#gavelMetallic)" stroke="#FEF08A" strokeWidth="0.8" />
            {/* Metallic Ring Insets on Gavel Head */}
            <line x1="26" y1="15" x2="26" y2="24" stroke="#78350F" strokeWidth="1" />
            <line x1="38" y1="15" x2="38" y2="24" stroke="#78350F" strokeWidth="1" />
          </g>

          {/* 6. Center 3D Cricket Ball with Curved White Seam Stitches */}
          <g filter="url(#ballGlowFilter)">
            <circle cx="32" cy="33" r="10.5" fill="url(#cricketBallRadial)" stroke="#FEF08A" strokeWidth="0.9" />
            
            {/* Primary Curved Seam */}
            <path
              d="M23.5 29C27 36 37 36 40.5 29"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.4"
              strokeDasharray="2 1"
            />
            {/* Secondary Shadow Seam */}
            <path
              d="M24 30C27.5 37 36.5 37 40 30"
              fill="none"
              stroke="#7F1D1D"
              strokeWidth="0.6"
              strokeDasharray="1.5 1.5"
              strokeOpacity="0.8"
            />

            {/* Specular 3D Gloss Light Flare */}
            <ellipse cx="28.5" cy="27.5" rx="3.5" ry="1.8" transform="rotate(-30 28.5 27.5)" fill="#FFFFFF" fillOpacity="0.65" />
            <circle cx="34" cy="26" r="1" fill="#FFFFFF" fillOpacity="0.4" />
          </g>
        </svg>
      </div>

      {/* Brand Text (Optional) */}
      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-base sm:text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent font-display">
              CRICHEROES ARENA
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CricketAuctionLogo;
