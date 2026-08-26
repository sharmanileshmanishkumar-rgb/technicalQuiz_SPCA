import React from 'react';
import { CommunityLogo } from './CommunityLogo';
import { User, ShieldAlert } from 'lucide-react';

interface HudBarProps {
  isAdmin?: boolean;
  currentPath?: string;
  participantHomePath?: string;
  operatorHomePath?: string;
  onNavigate?: (route: string) => void;
}

export const HudBar: React.FC<HudBarProps> = ({
  isAdmin = false,
  currentPath = '/join',
  participantHomePath = '/join',
  operatorHomePath = '/admin/login',
  onNavigate,
}) => {
  const isOperatorActive = isAdmin || (currentPath && currentPath.startsWith('/admin'));

  const handleToggle = (targetMode: 'participant' | 'operator') => {
    if (!onNavigate) return;
    if (targetMode === 'operator') {
      onNavigate(operatorHomePath);
    } else {
      onNavigate(participantHomePath);
    }
  };

  return (
    <header
      id="arcade-hud-header"
      className="sticky top-0 z-40 w-full bg-[#0c0818]/95 backdrop-blur-md border-b-2 border-[#1f1638] px-4 py-2.5 sm:px-6 select-none"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left: SPCA TECHQUIZ Logo */}
        <button
          type="button"
          onClick={() => onNavigate?.(isOperatorActive ? operatorHomePath : participantHomePath)}
          className="flex items-center gap-3 cursor-pointer bg-transparent border-0 p-0 text-left"
          title={isOperatorActive ? 'Operator home' : 'Participant home'}
        >
          <CommunityLogo size="sm" title="SPCA" subtitle="TECHQUIZ" />
        </button>

        {/* Right: Clean Mode Toggle between Participant and Operator */}
        <div className="flex items-center gap-1 bg-[#120a26] p-1 border-2 border-slate-700 shadow-[0_0_10px_rgba(0,0,0,0.5)]">
          {/* Participant Tab Button */}
          <button
            onClick={() => handleToggle('participant')}
            title="Switch to Participant Terminal"
            className={`flex items-center gap-1.5 px-3 py-1.5 font-arcade text-[10px] sm:text-xs transition-all cursor-pointer ${
              !isOperatorActive
                ? 'bg-[#00f3ff]/20 text-[#00f3ff] border border-[#00f3ff] text-glow-cyan shadow-[0_0_8px_rgba(0,243,255,0.4)]'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>PARTICIPANT</span>
          </button>

          {/* Operator Tab Button */}
          <button
            onClick={() => handleToggle('operator')}
            title="Switch to Operator Mission Control"
            className={`flex items-center gap-1.5 px-3 py-1.5 font-arcade text-[10px] sm:text-xs transition-all cursor-pointer ${
              isOperatorActive
                ? 'bg-[#ff007f]/20 text-[#ff007f] border border-[#ff007f] text-glow-magenta shadow-[0_0_8px_rgba(255,0,127,0.4)]'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>OPERATOR</span>
          </button>
        </div>
      </div>
    </header>
  );
};
