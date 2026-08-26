import React from 'react';
import {
  LayoutDashboard,
  Radio,
  Settings,
  Sliders,
  HelpCircle,
  Users,
  BarChart3,
  Trophy,
  LogOut,
  ExternalLink
} from 'lucide-react';
import { StatusPill } from './StatusPill';
import { StageLifecycle } from '../types';

interface AdminNavProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  stageLifecycle: StageLifecycle;
  currentStage: string;
}

export const AdminNav: React.FC<AdminNavProps> = ({
  currentPath,
  onNavigate,
  onLogout,
  stageLifecycle,
  currentStage,
}) => {
  const baseNavItems = [
    { path: '/admin', label: 'OVERVIEW', icon: LayoutDashboard },
    {
      path: '/admin/live',
      label: 'MISSION CONTROL',
      icon: Radio,
      badge: stageLifecycle === 'RUNNING' ? 'LIVE' : undefined,
    },
    { path: '/admin/quiz', label: 'QUIZ SETUP', icon: Settings },
    { path: '/admin/stages', label: 'STAGES', icon: Sliders },
    { path: '/admin/questions', label: 'QUESTIONS', icon: HelpCircle },
    { path: '/admin/participants', label: 'PARTICIPANTS', icon: Users },
    { path: '/admin/results', label: 'RESULTS', icon: BarChart3 },
  ];

  // High Scores/Podium only appears in navbar when operator navigated there via Podium button in Result
  const navItems = currentPath === '/admin/winners'
    ? [...baseNavItems, { path: '/admin/winners', label: 'PODIUM', icon: Trophy }]
    : baseNavItems;

  return (
    <div className="w-full bg-[#0a0614] border-b-2 border-magenta-500/40 px-4 py-2 select-none">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 overflow-x-auto">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 sm:gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.path;

            return (
              <button
                key={item.path}
                onClick={() => onNavigate(item.path)}
                className={`
                  flex items-center gap-2 px-3 py-2 text-xs font-arcade transition-all cursor-pointer whitespace-nowrap border-b-2
                  ${
                    isActive
                      ? 'border-[#ff007f] bg-[#ff007f]/15 text-[#ff007f] text-glow-magenta'
                      : 'border-transparent text-slate-400 hover:text-cyan-300 hover:bg-[#181030]'
                  }
                `}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
                {item.badge && <StatusPill status="LIVE" size="sm" showPulse />}
              </button>
            );
          })}
        </div>

        {/* Right quick actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onLogout}
            className="flex items-center gap-1 px-3 py-1.5 bg-red-950/60 hover:bg-red-900 border border-red-500/60 text-red-300 font-tech text-xs uppercase cursor-pointer"
            title="Lock operator terminal"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden md:inline">LOGOUT</span>
          </button>
        </div>
      </div>
    </div>
  );
};
