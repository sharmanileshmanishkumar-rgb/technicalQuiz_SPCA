import React from 'react';

interface ConnectionLostOverlayProps {
  isDisconnected: boolean;
  onRetry?: () => void;
}

export const ConnectionLostOverlay: React.FC<ConnectionLostOverlayProps> = ({
  isDisconnected,
}) => {
  if (!isDisconnected) return null;

  return (
    <div
      id="connection-lost-overlay"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-[#04020a]/92 backdrop-blur-md animate-in fade-in select-none"
    >
      {/* Subtle CRT matrix scan overlay */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(#ff007f_1px,transparent_1px)] [background-size:24px_24px] opacity-10" />

      {/* Frame Container */}
      <div className="relative z-10 max-w-xl w-full text-center p-8 sm:p-12 border border-slate-800/80 bg-[#0a0518]/95 shadow-[0_0_40px_rgba(0,0,0,0.8)] rounded-lg">
        {/* Glowing Red Title */}
        <h2 className="font-arcade text-xl sm:text-3xl text-[#ff3344] text-glow-red tracking-[0.15em] font-bold uppercase mb-3">
          CONNECTION LOST
        </h2>

        {/* Yellow Subtitle */}
        <p className="font-arcade text-xs sm:text-sm text-[#ffe600] tracking-[0.2em] uppercase font-bold mb-4">
          RECONNECTING...
        </p>

        {/* Message */}
        <p className="font-sans text-xs sm:text-sm text-slate-300 max-w-md mx-auto mb-6 leading-relaxed">
          Your answers are safe. Stay on this screen — the game resumes automatically.
        </p>

        {/* Reconnecting Progress Bar */}
        <div className="w-full max-w-md mx-auto bg-black/80 border border-slate-800 h-2.5 overflow-hidden p-0.5 rounded-sm">
          <div className="h-full bg-gradient-to-r from-[#ff3344] via-[#ffe600] to-[#00f3ff] animate-pulse w-3/4 rounded-none transition-all duration-300" />
        </div>
      </div>
    </div>
  );
};
