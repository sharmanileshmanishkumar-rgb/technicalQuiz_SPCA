import React, { useEffect, useState, useRef } from 'react';
import { playRetroSound } from '../lib/audio';

interface StageHeaderProps {
  quizTitle?: string;
  stageTitle: string;
  stageSubtitle?: string;
  deadline: number | null;
  onExpire?: () => void;
  format?: 'mmss' | 'seconds';
  enableSound?: boolean;
  securityStrikes?: number;
  isProctored?: boolean;
  offset?: number;
}

export const StageHeader: React.FC<StageHeaderProps> = ({
  quizTitle = "SPCA TECHQUIZ",
  stageTitle,
  stageSubtitle = "STAGE 1 — QUALIFIERS",
  deadline,
  onExpire,
  format = 'mmss',
  enableSound = true,
  securityStrikes = 0,
  isProctored = true,
  offset = 0,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (!deadline) return 0;
    return Math.max(0, deadline - (Date.now() + offset));
  });

  const lastSecondTicked = useRef<number | null>(null);
  const expiredReported = useRef<boolean>(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    expiredReported.current = false;
    if (!deadline) {
      setRemainingMs(0);
      return;
    }

    const interval = setInterval(() => {
      const diff = Math.max(0, deadline - (Date.now() + offset));
      setRemainingMs(diff);

      const sec = Math.ceil(diff / 1000);

      // Trigger audio ticks on urgent countdown (last 5 seconds)
      if (enableSound && sec > 0 && sec <= 5 && lastSecondTicked.current !== sec) {
        lastSecondTicked.current = sec;
        playRetroSound(sec <= 3 ? 'urgentTick' : 'tick');
      }

      if (diff <= 0) {
        clearInterval(interval);
        if (!expiredReported.current) {
          expiredReported.current = true;
          onExpireRef.current?.();
        }
      }
    }, 50);

    return () => clearInterval(interval);
  }, [deadline, offset, enableSound]);

  const totalSeconds = Math.max(0, remainingMs / 1000);

  // Format string
  let displayValue = '00:00';
  if (format === 'seconds') {
    const s = Math.floor(totalSeconds);
    const ms = Math.floor((remainingMs % 1000) / 100);
    displayValue = `${String(s).padStart(2, '0')}.${ms}s`;
  } else {
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.floor(totalSeconds % 60);
    displayValue = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  return (
    <header className="w-full border-b border-[#00f3ff]/20 pb-3 pt-2 mb-6 sm:mb-8 flex items-center justify-between select-none">
      {/* Top Left: Logo & Stage Name */}
      <div className="flex items-center gap-3">
        {/* Retro Pixel/CRT icon */}
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#180d2e] border-2 border-[#ff007f] flex items-center justify-center shadow-[0_0_8px_rgba(255,0,127,0.5)] shrink-0">
          <div className="w-3.5 h-3.5 bg-[#ff007f] rounded-full animate-pulse" />
        </div>

        <div className="flex flex-col">
          <span className="font-arcade text-xs sm:text-sm text-[#ff007f] text-glow-magenta tracking-wider uppercase">
            {quizTitle}
          </span>
          <span className="font-arcade text-[10px] sm:text-[11px] text-[#ff007f]/70 tracking-wide uppercase">
            {stageSubtitle || stageTitle}
          </span>
        </div>
      </div>

      {/* Center: Security / Anti-Cheat Indicator */}
      {isProctored && (
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-black/60 border border-slate-800 rounded font-tech text-xs">
          <div className={`w-2 h-2 rounded-full ${securityStrikes > 0 ? 'bg-red-500 animate-ping' : 'bg-emerald-400'}`} />
          <span className="text-slate-400 font-arcade text-[10px]">INTEGRITY:</span>
          {securityStrikes > 0 ? (
            <span className="text-red-400 font-bold">{securityStrikes} STRIKE{securityStrikes > 1 ? 'S' : ''}</span>
          ) : (
            <span className="text-emerald-400 font-bold">SECURED</span>
          )}
        </div>
      )}

      {/* Top Right: TIME LEFT & Digital LED Timer */}
      <div className="flex flex-col items-end">
        <span className="font-arcade text-[10px] sm:text-[11px] text-[#ffe600]/80 tracking-widest uppercase">
          TIME LEFT
        </span>
        <span className="font-digital text-3xl sm:text-4xl text-[#ffe600] text-glow-yellow tracking-widest leading-none mt-0.5">
          {displayValue}
        </span>
      </div>
    </header>
  );
};
