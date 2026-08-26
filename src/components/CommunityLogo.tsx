import React from 'react';

interface CommunityLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
  className?: string;
  title?: string;
  subtitle?: string;
}

export const CommunityLogo: React.FC<CommunityLogoProps> = ({
  size = 'md',
  showSubtitle = true,
  className = '',
  title = 'SPCA',
  subtitle = 'TECHQUIZ // 2026',
}) => {
  const iconSizes = {
    sm: 'w-6 h-6',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24',
  };

  const textSizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-lg',
    xl: 'text-2xl',
  };

  return (
    <div id="community-logo-container" className={`inline-flex items-center gap-3 select-none ${className}`}>
      {/* 8-bit Pixelated Shield Vector Logo */}
      <div className={`relative ${iconSizes[size]} shrink-0 flex items-center justify-center`}>
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full filter drop-shadow-[0_0_8px_rgba(0,243,255,0.7)]"
        >
          {/* Outer Pixel Shield */}
          <path
            d="M8 6H40V24L32 36L24 44L16 36L8 24V6Z"
            fill="#120c24"
            stroke="#00f3ff"
            strokeWidth="3"
            strokeLinejoin="miter"
          />
          {/* Neon Magenta Inner Triangle */}
          <path
            d="M14 12H34V22L24 34L14 22V12Z"
            fill="#ff007f"
            fillOpacity="0.25"
            stroke="#ff007f"
            strokeWidth="2"
          />
          {/* Center Pixel JoyStick / Diamond */}
          <rect x="22" y="16" width="4" height="12" fill="#ffe600" />
          <rect x="18" y="20" width="12" height="4" fill="#ffe600" />
          {/* Little Stars */}
          <rect x="12" y="8" width="2" height="2" fill="#00ff66" />
          <rect x="34" y="8" width="2" height="2" fill="#00ff66" />
        </svg>
      </div>

      <div className="flex flex-col text-left">
        <span
          className={`font-arcade font-bold tracking-wider text-cyan-300 text-glow-cyan uppercase ${textSizes[size]}`}
        >
          {title}
        </span>
        {showSubtitle && (
          <span className="font-tech text-xs tracking-widest text-[#ff007f] text-glow-magenta uppercase font-semibold">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};
