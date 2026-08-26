import React from 'react';
import {
  Circle,
  CheckCircle2,
  XCircle,
  Clock,
  Flame,
  Zap,
  Lock,
  Radio,
  Sparkles,
  Trophy
} from 'lucide-react';
import { ParticipantStatus } from '../types';

export type StatusPillType =
  | ParticipantStatus
  | 'LIVE'
  | 'TIME_ATTACK'
  | 'FINAL_BOSS'
  | 'LOCKED'
  | 'READY'
  | 'CHAMPION';

interface StatusPillProps {
  status: StatusPillType | string;
  size?: 'sm' | 'md' | 'lg';
  showPulse?: boolean;
  className?: string;
}

export const StatusPill: React.FC<StatusPillProps> = ({
  status,
  size = 'md',
  showPulse = false,
  className = '',
}) => {
  const norm = status.toUpperCase();

  let label = norm;
  let icon = <Circle className="w-3.5 h-3.5" />;
  let colorStyle = 'bg-slate-800/80 text-slate-300 border-slate-600';
  let pulseColor = 'bg-slate-400';

  switch (norm) {
    case 'LIVE':
      label = '● LIVE';
      icon = <Radio className="w-3.5 h-3.5 text-[#00ff66]" />;
      colorStyle = 'bg-[#00ff66]/15 text-[#00ff66] border-[#00ff66] shadow-[0_0_8px_rgba(0,255,102,0.3)]';
      pulseColor = 'bg-[#00ff66]';
      break;

    case 'ACTIVE':
      label = 'ACTIVE IN ARENA';
      icon = <Zap className="w-3.5 h-3.5 text-[#00f3ff]" />;
      colorStyle = 'bg-[#00f3ff]/15 text-[#00f3ff] border-[#00f3ff] shadow-[0_0_8px_rgba(0,243,255,0.3)]';
      pulseColor = 'bg-[#00f3ff]';
      break;

    case 'JOINED':
    case 'READY':
      label = 'PLAYER READY';
      icon = <Sparkles className="w-3.5 h-3.5 text-[#ffe600]" />;
      colorStyle = 'bg-[#ffe600]/15 text-[#ffe600] border-[#ffe600] shadow-[0_0_8px_rgba(255,230,0,0.3)]';
      pulseColor = 'bg-[#ffe600]';
      break;

    case 'SUBMITTED':
      label = 'SUBMITTED';
      icon = <CheckCircle2 className="w-3.5 h-3.5 text-[#00f3ff]" />;
      colorStyle = 'bg-[#00f3ff]/15 text-[#00f3ff] border-[#00f3ff]';
      pulseColor = 'bg-[#00f3ff]';
      break;

    case 'QUALIFIED':
      label = 'QUALIFIED';
      icon = <Trophy className="w-3.5 h-3.5 text-[#00ff66]" />;
      colorStyle = 'bg-[#00ff66]/20 text-[#00ff66] border-[#00ff66] shadow-[0_0_10px_rgba(0,255,102,0.4)]';
      pulseColor = 'bg-[#00ff66]';
      break;

    case 'ELIMINATED':
      label = 'ELIMINATED';
      icon = <XCircle className="w-3.5 h-3.5 text-[#ff3344]" />;
      colorStyle = 'bg-[#ff3344]/15 text-[#ff3344] border-[#ff3344]';
      pulseColor = 'bg-[#ff3344]';
      break;

    case 'NOT_JOINED':
      label = 'NOT JOINED';
      icon = <Circle className="w-3.5 h-3.5 text-slate-500" />;
      colorStyle = 'bg-slate-900/60 text-slate-400 border-slate-700';
      pulseColor = 'bg-slate-500';
      break;

    case 'TIME_ATTACK':
      label = 'TIME ATTACK';
      icon = <Clock className="w-3.5 h-3.5 text-[#ffe600]" />;
      colorStyle = 'bg-[#ffe600]/15 text-[#ffe600] border-[#ffe600] shadow-[0_0_8px_rgba(255,230,0,0.3)]';
      pulseColor = 'bg-[#ffe600]';
      break;

    case 'FINAL_BOSS':
      label = 'FINAL BOSS';
      icon = <Flame className="w-3.5 h-3.5 text-[#ff3344]" />;
      colorStyle = 'bg-[#ff3344]/20 text-[#ff3344] border-[#ff3344] shadow-[0_0_10px_rgba(255,51,68,0.4)]';
      pulseColor = 'bg-[#ff3344]';
      break;

    case 'LOCKED':
      label = 'ROOM LOCKED';
      icon = <Lock className="w-3.5 h-3.5 text-[#ff007f]" />;
      colorStyle = 'bg-[#ff007f]/15 text-[#ff007f] border-[#ff007f]';
      pulseColor = 'bg-[#ff007f]';
      break;

    case 'CHAMPION':
      label = 'ARCADE CHAMPION';
      icon = <Trophy className="w-3.5 h-3.5 text-[#ffb700]" />;
      colorStyle = 'bg-[#ffb700]/25 text-[#ffb700] border-[#ffb700] shadow-[0_0_12px_rgba(255,183,0,0.5)]';
      pulseColor = 'bg-[#ffb700]';
      break;

    default:
      break;
  }

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px] gap-1.5',
    md: 'px-3 py-1 text-xs gap-2',
    lg: 'px-4 py-1.5 text-sm gap-2.5',
  };

  return (
    <span
      className={`
        inline-flex items-center font-tech font-bold uppercase tracking-wider
        border rounded-none select-none whitespace-nowrap
        ${sizeClasses[size]}
        ${colorStyle}
        ${className}
      `}
    >
      {showPulse && (
        <span className="relative flex h-2 w-2">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${pulseColor}`}
          />
          <span className={`relative inline-flex rounded-full h-2 w-2 ${pulseColor}`} />
        </span>
      )}
      <span className="shrink-0">{icon}</span>
      <span>{label}</span>
    </span>
  );
};
