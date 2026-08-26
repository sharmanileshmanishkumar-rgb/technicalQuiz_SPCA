import React from 'react';

export interface ArcadeCardProps {
  id?: string;
  title?: string | React.ReactNode;
  subtitle?: string | React.ReactNode;
  headerRight?: React.ReactNode;
  accent?: 'cyan' | 'magenta' | 'yellow' | 'green' | 'gold' | 'red' | 'dark';
  glow?: boolean;
  dialogueBox?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const ArcadeCard: React.FC<ArcadeCardProps> = ({
  id,
  title,
  subtitle,
  headerRight,
  accent = 'cyan',
  glow = true,
  dialogueBox = false,
  className = '',
  children,
}) => {
  const borderColors = {
    cyan: 'border-[#00f3ff] shadow-[0_0_15px_rgba(0,243,255,0.2)]',
    magenta: 'border-[#ff007f] shadow-[0_0_15px_rgba(255,0,127,0.2)]',
    yellow: 'border-[#ffe600] shadow-[0_0_15px_rgba(255,230,0,0.2)]',
    green: 'border-[#00ff66] shadow-[0_0_15px_rgba(0,255,102,0.2)]',
    gold: 'border-[#ffb700] shadow-[0_0_18px_rgba(255,183,0,0.3)]',
    red: 'border-[#ff3344] shadow-[0_0_18px_rgba(255,51,68,0.3)]',
    dark: 'border-[#2d2250] shadow-none',
  };

  const headerBgs = {
    cyan: 'bg-[#00f3ff]/15 border-b border-[#00f3ff]/40 text-[#00f3ff]',
    magenta: 'bg-[#ff007f]/15 border-b border-[#ff007f]/40 text-[#ff007f]',
    yellow: 'bg-[#ffe600]/15 border-b border-[#ffe600]/40 text-[#ffe600]',
    green: 'bg-[#00ff66]/15 border-b border-[#00ff66]/40 text-[#00ff66]',
    gold: 'bg-[#ffb700]/20 border-b border-[#ffb700]/50 text-[#ffb700]',
    red: 'bg-[#ff3344]/20 border-b border-[#ff3344]/50 text-[#ff3344]',
    dark: 'bg-[#181131] border-b border-[#2d2250] text-slate-300',
  };

  return (
    <div
      id={id}
      className={`
        relative bg-[#100a20]/90 backdrop-blur-sm
        border-2 ${borderColors[accent]}
        transition-all duration-200
        ${dialogueBox ? 'p-6 md:p-8 rounded-none' : 'rounded-none'}
        ${className}
      `}
    >
      {/* Corner Pixel Cutouts for authentic arcade cabinet bezel */}
      <span className="absolute -top-1 -left-1 w-2 h-2 bg-[#08050e] border-r-2 border-b-2 border-[#1a1235]" />
      <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#08050e] border-l-2 border-b-2 border-[#1a1235]" />
      <span className="absolute -bottom-1 -left-1 w-2 h-2 bg-[#08050e] border-r-2 border-t-2 border-[#1a1235]" />
      <span className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#08050e] border-l-2 border-t-2 border-[#1a1235]" />

      {/* Optional Card Header */}
      {(title || subtitle || headerRight) && (
        <div
          className={`
            px-4 py-3 sm:px-6 flex items-center justify-between gap-4 flex-wrap
            ${headerBgs[accent]}
          `}
        >
          <div className="flex flex-col">
            {title && (
              <div className="font-arcade text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center gap-2">
                {title}
              </div>
            )}
            {subtitle && (
              <div className="font-tech text-xs opacity-80 uppercase tracking-wider mt-0.5">
                {subtitle}
              </div>
            )}
          </div>

          {headerRight && <div className="flex items-center gap-2">{headerRight}</div>}
        </div>
      )}

      {/* Card Body */}
      <div className={dialogueBox ? '' : 'p-4 sm:p-6'}>{children}</div>
    </div>
  );
};
