import React from 'react';

interface CircularArcadeBadgeProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
}

export const CircularArcadeBadge: React.FC<CircularArcadeBadgeProps> = ({
  size = 'md',
  className = '',
  label = 'COMMUNITY ARCADE',
}) => {
  const dimensionClasses = {
    sm: 'w-16 h-16',
    md: 'w-20 h-20',
    lg: 'w-24 h-24',
  };

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      {/* Glowing Neon Circular Ring */}
      <div
        className={`relative ${dimensionClasses[size]} rounded-full p-1 flex items-center justify-center bg-[#0d061c] border-2 border-[#ff007f] shadow-[0_0_20px_#ff007f,inset_0_0_15px_#00f3ff] transition-transform duration-500`}
      >
        {/* Outer subtle cyan halo */}
        <div className="absolute inset-0 rounded-full border border-cyan-400/40 animate-pulse pointer-events-none" />

        {/* Retro 8-bit Controller / Joystick SVG Emblem */}
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-4/5 h-4/5 filter drop-shadow-[0_0_6px_rgba(0,243,255,0.8)]"
        >
          {/* Top Microchip */}
          <rect x="26" y="8" width="12" height="8" rx="1" fill="#1b1130" stroke="#00f3ff" strokeWidth="1.5" />
          <line x1="28" y1="5" x2="28" y2="8" stroke="#ff007f" strokeWidth="1.5" />
          <line x1="32" y1="5" x2="32" y2="8" stroke="#00f3ff" strokeWidth="1.5" />
          <line x1="36" y1="5" x2="36" y2="8" stroke="#ffe600" strokeWidth="1.5" />

          {/* Controller Console Body */}
          <path
            d="M10 24C10 21.7909 11.7909 20 14 20H50C52.2091 20 54 21.7909 54 24V46C54 48.2091 52.2091 50 50 50H14C11.7909 50 10 48.2091 10 46V24Z"
            fill="#120824"
            stroke="#00f3ff"
            strokeWidth="2"
          />
          {/* Neon Magenta Inner Inset */}
          <rect x="14" y="24" width="36" height="22" rx="2" fill="#1b0c33" stroke="#ff007f" strokeWidth="1.5" />

          {/* Left Joystick */}
          <circle cx="23" cy="30" r="4" fill="#ff007f" />
          <rect x="22" y="32" width="2" height="6" fill="#ffe600" />
          <ellipse cx="23" cy="39" rx="5" ry="2" fill="#00f3ff" />

          {/* Right Action Buttons */}
          <circle cx="41" cy="32" r="3" fill="#ffe600" />
          <circle cx="47" cy="32" r="3" fill="#00ff66" />
          <circle cx="44" cy="38" r="3" fill="#ff007f" />

          {/* "8-BIT" or Arcade Screen Plate Text */}
          <text
            x="32"
            y="43"
            fill="#00f3ff"
            fontSize="5"
            fontFamily="monospace"
            fontWeight="bold"
            textAnchor="middle"
            letterSpacing="0.5"
          >
            8-BIT
          </text>
        </svg>
      </div>

      {/* Emblem Sub-Title Text */}
      {label && (
        <span className="font-arcade text-[10px] sm:text-xs text-[#00f3ff] text-glow-cyan tracking-[0.25em] uppercase font-bold mt-2.5">
          {label}
        </span>
      )}
    </div>
  );
};
