import React, { useEffect, useState, useRef } from 'react';
import { playRetroSound } from '../lib/audio';

export interface NeonTimerProps {
  deadline: number | null; // Unix epoch ms provided by server
  format?: 'seconds' | 'mmss' | 'milliseconds';
  label?: string;
  size?: 'sm' | 'md' | 'lg' | 'giant';
  accent?: 'auto' | 'cyan' | 'magenta' | 'yellow' | 'green' | 'gold' | 'red';
  onExpire?: () => void;
  enableSound?: boolean;
  className?: string;
  offset?: number; // server time offset
}

export const NeonTimer: React.FC<NeonTimerProps> = ({
  deadline,
  format = 'seconds',
  label = 'TIME REMAINING',
  size = 'md',
  accent = 'auto',
  onExpire,
  enableSound = true,
  className = '',
  offset = 0,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (!deadline) return 0;
    return Math.max(0, deadline - (Date.now() + offset));
  });

  const lastSecondTicked = useRef<number | null>(null);
  const expiredReported = useRef<boolean>(false);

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
          if (onExpire) {
            onExpire();
          }
        }
      }
    }, 50);

    return () => clearInterval(interval);
  }, [deadline, offset, onExpire, enableSound]);

  const totalSeconds = Math.max(0, remainingMs / 1000);
  const isUrgent = totalSeconds > 0 && totalSeconds <= 5;
  const isWarning = totalSeconds > 5 && totalSeconds <= 15;

  // Auto accent logic
  let activeColor = accent;
  if (accent === 'auto') {
    if (isUrgent) {
      activeColor = 'red';
    } else if (isWarning) {
      activeColor = 'yellow';
    } else {
      activeColor = 'cyan';
    }
  }

  const textColors = {
    cyan: 'text-[#00f3ff] text-glow-cyan',
    magenta: 'text-[#ff007f] text-glow-magenta',
    yellow: 'text-[#ffe600] text-glow-yellow',
    green: 'text-[#00ff66] text-glow-green',
    gold: 'text-[#ffb700] text-glow-gold',
    red: 'text-[#ff3344] text-glow-red',
    dark: 'text-slate-400',
  };

  const sizeClasses = {
    sm: 'text-lg md:text-xl font-digital',
    md: 'text-2xl md:text-3xl font-digital tracking-wider',
    lg: 'text-4xl md:text-5xl font-digital tracking-widest',
    giant: 'text-6xl sm:text-7xl md:text-8xl font-digital tracking-widest',
  };

  // Format string
  let displayValue = '00:00';
  if (format === 'milliseconds' || format === 'seconds') {
    const s = Math.floor(totalSeconds);
    const ms = Math.floor((remainingMs % 1000) / 100);
    displayValue = `${String(s).padStart(2, '0')}.${ms}s`;
  } else if (format === 'mmss') {
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.floor(totalSeconds % 60);
    displayValue = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  return (
    <div
      id="arcade-neon-timer"
      className={`
        inline-flex flex-col items-center justify-center select-none
        ${isUrgent ? 'animate-pulse' : ''}
        ${className}
      `}
    >
      {label && (
        <span className="font-tech text-[10px] md:text-xs font-bold uppercase tracking-widest text-slate-400 mb-0.5">
          {label}
        </span>
      )}
      <div
        className={`
          font-bold tabular-nums leading-none px-3 py-1 bg-black/70 border border-slate-800
          ${sizeClasses[size]}
          ${textColors[activeColor]}
        `}
      >
        {displayValue}
      </div>
    </div>
  );
};
