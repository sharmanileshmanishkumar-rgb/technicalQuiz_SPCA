import React from 'react';

interface ScanlineOverlayProps {
  isAnswering?: boolean;
  enabled?: boolean;
}

export const ScanlineOverlay: React.FC<ScanlineOverlayProps> = ({
  isAnswering = false,
  enabled = true,
}) => {
  if (!enabled) return null;

  return (
    <>
      {/* CRT Scanline Layer */}
      <div
        id="crt-scanlines-layer"
        className={`
          fixed inset-0 pointer-events-none z-30 crt-scanlines transition-opacity duration-300
          ${isAnswering ? 'opacity-30' : 'opacity-70'}
        `}
      />

      {/* CRT Vignette Layer */}
      <div
        id="crt-vignette-layer"
        className={`
          fixed inset-0 pointer-events-none z-30 crt-vignette transition-opacity duration-300
          ${isAnswering ? 'opacity-40' : 'opacity-80'}
        `}
      />

      {/* Subtle CRT screen flicker */}
      <div
        id="crt-flicker-layer"
        className={`
          fixed inset-0 pointer-events-none z-20 animate-crt-flicker
          ${isAnswering ? 'opacity-10' : 'opacity-25'}
        `}
      />
    </>
  );
};
