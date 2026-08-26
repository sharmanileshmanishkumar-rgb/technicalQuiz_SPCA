import React from 'react';
import { playRetroSound, RetroSoundType } from '../lib/audio';

export interface ArcadeButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'cyan' | 'magenta' | 'yellow' | 'green' | 'gold' | 'red' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  sound?: RetroSoundType | 'none';
  fullWidth?: boolean;
  glow?: boolean;
  children: React.ReactNode;
}

export const ArcadeButton: React.FC<ArcadeButtonProps> = ({
  variant = 'cyan',
  size = 'md',
  sound = 'select',
  fullWidth = false,
  glow = true,
  className = '',
  onClick,
  onMouseEnter,
  disabled = false,
  children,
  ...props
}) => {
  const sizeStyles = {
    sm: 'px-3 py-2 text-xs min-h-[40px]',
    md: 'px-5 py-2.5 text-sm min-h-[44px]',
    lg: 'px-7 py-3.5 text-base min-h-[50px]',
    xl: 'px-8 py-4 text-lg min-h-[56px]',
  };

  const variantStyles = {
    cyan: 'bg-[#00f3ff]/10 hover:bg-[#00f3ff]/25 text-[#00f3ff] border-2 border-[#00f3ff] shadow-[0_0_10px_rgba(0,243,255,0.3)] hover:shadow-[0_0_20px_rgba(0,243,255,0.6)] active:translate-y-0.5',
    magenta: 'bg-[#ff007f]/10 hover:bg-[#ff007f]/25 text-[#ff007f] border-2 border-[#ff007f] shadow-[0_0_10px_rgba(255,0,127,0.3)] hover:shadow-[0_0_20px_rgba(255,0,127,0.6)] active:translate-y-0.5',
    yellow: 'bg-[#ffe600]/10 hover:bg-[#ffe600]/25 text-[#ffe600] border-2 border-[#ffe600] shadow-[0_0_10px_rgba(255,230,0,0.3)] hover:shadow-[0_0_20px_rgba(255,230,0,0.6)] active:translate-y-0.5',
    green: 'bg-[#00ff66]/10 hover:bg-[#00ff66]/25 text-[#00ff66] border-2 border-[#00ff66] shadow-[0_0_10px_rgba(0,255,102,0.3)] hover:shadow-[0_0_20px_rgba(0,255,102,0.6)] active:translate-y-0.5',
    gold: 'bg-[#ffb700]/15 hover:bg-[#ffb700]/30 text-[#ffb700] border-2 border-[#ffb700] shadow-[0_0_12px_rgba(255,183,0,0.4)] hover:shadow-[0_0_22px_rgba(255,183,0,0.7)] active:translate-y-0.5',
    red: 'bg-[#ff3344]/15 hover:bg-[#ff3344]/30 text-[#ff3344] border-2 border-[#ff3344] shadow-[0_0_12px_rgba(255,51,68,0.4)] hover:shadow-[0_0_22px_rgba(255,51,68,0.7)] active:translate-y-0.5',
    dark: 'bg-[#181131] hover:bg-[#231846] text-slate-300 border-2 border-slate-700 hover:border-slate-500 shadow-none active:translate-y-0.5',
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled && sound && sound !== 'none') {
      playRetroSound(sound as RetroSoundType);
    }
    if (onClick) {
      onClick(e);
    }
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled) {
      // light blip on hover
    }
    if (onMouseEnter) {
      onMouseEnter(e);
    }
  };

  return (
    <button
      className={`
        relative inline-flex items-center justify-center gap-2
        font-arcade uppercase tracking-wider font-bold
        transition-all duration-150 cursor-pointer select-none
        focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#08050e] focus-visible:ring-[#00f3ff]
        ${sizeStyles[size]}
        ${variantStyles[variant]}
        ${fullWidth ? 'w-full' : ''}
        ${disabled ? 'opacity-40 cursor-not-allowed pointer-events-none filter grayscale' : ''}
        ${className}
      `}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      disabled={disabled}
      {...props}
    >
      {/* Corner Pixel Cutouts */}
      <span className="absolute top-0 left-0 w-1 h-1 bg-[#08050e]" />
      <span className="absolute top-0 right-0 w-1 h-1 bg-[#08050e]" />
      <span className="absolute bottom-0 left-0 w-1 h-1 bg-[#08050e]" />
      <span className="absolute bottom-0 right-0 w-1 h-1 bg-[#08050e]" />

      {/* Button Content */}
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
};
