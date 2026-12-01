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
      {/* Option 2: Seam & Crown Monogram Vector Emblem */}
      <div className={`relative ${currentSize} shrink-0 transition-transform duration-300 group-hover:scale-105`}>
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          <defs>
            <clipPath id="hexClip">
              <polygon points="32,4 56,18 56,46 32,60 8,46 8,18" />
            </clipPath>
          </defs>

          {/* 1. Faceted Hexagonal Base (Primary + Dark Shade Split) */}
          <g clipPath="url(#hexClip)">
            <polygon
              points="32,4 56,18 8,46 8,18"
              style={{ fill: 'var(--color-crimson)' }}
            />
            <polygon
              points="56,18 56,46 32,60 8,46"
              style={{ fill: 'var(--color-crimson-dark)' }}
            />
            {/* Diagonal Split Accent Line */}
            <line
              x1="8"
              y1="46"
              x2="56"
              y2="18"
              style={{ stroke: 'var(--color-sand)' }}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>

          {/* 2. Championship Crown (Top Center) */}
          <path
            d="M21 24.5 L18.5 16.5 L25.5 20.5 L31.5 11.5 L37.5 20.5 L44.5 16.5 L42 24.5"
            fill="none"
            style={{ stroke: 'var(--color-sand)' }}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* 3. Cricket Ball Seam Curve (Left Quadrant) */}
          <path
            d="M14.5 41.5 A17 17 0 0 1 36.5 24.5"
            fill="none"
            style={{ stroke: 'var(--color-sand)' }}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M17.5 43 A14 14 0 0 1 38 27"
            fill="none"
            style={{ stroke: 'var(--color-sand)' }}
            strokeWidth="1.3"
            strokeDasharray="2.2 2.2"
            strokeLinecap="round"
          />
          <path
            d="M12.5 39.5 A19 19 0 0 1 34 22.5"
            fill="none"
            style={{ stroke: 'var(--color-sand)' }}
            strokeWidth="1.2"
            strokeDasharray="2.2 2.2"
            strokeLinecap="round"
          />

          {/* 4. Auction Gavel (Bottom-Right Quadrant) */}
          <g transform="rotate(-38 39 40)">
            {/* Gavel Handle */}
            <rect
              x="25"
              y="38.5"
              width="17"
              height="3.2"
              rx="1.6"
              style={{ fill: 'var(--color-sand)' }}
            />
            {/* Gavel Head */}
            <rect
              x="41"
              y="33.5"
              width="7.5"
              height="13"
              rx="1.8"
              style={{ fill: 'var(--color-sand)' }}
            />
            {/* Gavel End Caps */}
            <rect
              x="39.8"
              y="32.2"
              width="9.9"
              height="2.2"
              rx="1.1"
              style={{ fill: 'var(--color-sand)' }}
            />
            <rect
              x="39.8"
              y="45.6"
              width="9.9"
              height="2.2"
              rx="1.1"
              style={{ fill: 'var(--color-sand)' }}
            />
          </g>

          {/* 5. Outer Hexagon Border */}
          <polygon
            points="32,4 56,18 56,46 32,60 8,46 8,18"
            fill="none"
            style={{ stroke: 'var(--color-sand)' }}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Brand Text (Optional) */}
      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-base sm:text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-sand bg-clip-text text-transparent font-display">
              CRICHEROES ARENA
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CricketAuctionLogo;
