import React from 'react';
import { ShieldCheck, Users } from 'lucide-react';

import { ArcadeCard } from '../components/ArcadeCard';
import { ArcadeButton } from '../components/ArcadeButton';

interface LandingScreenProps {
  onNavigate: (route: string) => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({
  onNavigate,
}) => {
  return (
    <div className="min-h-[90vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl">
        <div className="flex justify-center mb-10">
          <button
            type="button"
            aria-label="SPCA Computer Engineering home"
            title="GO TO HOME"
            onClick={() => onNavigate('/')}
            className="cursor-pointer rounded-full focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
          >
            <img
              src="/spca-logo.png"
              alt="Sophisticated and Perpetual Coders Association — Department of Computer Engineering"
              className="w-44 h-44 sm:w-52 sm:h-52 object-contain drop-shadow-[0_0_18px_rgba(0,243,255,0.35)]"
            />
          </button>
        </div>

        <div className="text-center mb-10">
          <div className="font-arcade text-xs sm:text-sm text-cyan-300 mb-3">
            SECURE QUIZ ARENA
          </div>

          <h1 className="font-arcade text-2xl sm:text-4xl text-white">
            SELECT TERMINAL
          </h1>

          <p className="font-tech text-slate-400 mt-4">
            Choose your access mode to enter the arena.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <ArcadeCard
            accent="cyan"
            title="PARTICIPANT TERMINAL"
            subtitle="ENTER THE QUIZ ARENA"
          >
            <div className="space-y-5">
              <Users className="w-12 h-12 text-cyan-300" />

              <p className="font-tech text-sm text-slate-400">
                Join the active quiz using your room code and
                participant identity.
              </p>

              <ArcadeButton
                onClick={() => onNavigate('/join')}
              >
                ENTER AS PARTICIPANT
              </ArcadeButton>
            </div>
          </ArcadeCard>

          <ArcadeCard
            accent="magenta"
            title="ADMIN MISSION CONTROL"
            subtitle="AUTHORIZED OPERATORS ONLY"
          >
            <div className="space-y-5">
              <ShieldCheck className="w-12 h-12 text-[#ff007f]" />

              <p className="font-tech text-sm text-slate-400">
                Manage stages, participants, scoring, rankings,
                telemetry and security.
              </p>

              <ArcadeButton
                onClick={() => onNavigate('/admin/login')}
              >
                ENTER ADMIN CONSOLE
              </ArcadeButton>
            </div>
          </ArcadeCard>
        </div>
      </div>
    </div>
  );
};
