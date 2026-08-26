import React, { useEffect } from 'react';
import { ArcadeCard } from '../../components/ArcadeCard';
import { ArcadeButton } from '../../components/ArcadeButton';
import { CommunityLogo } from '../../components/CommunityLogo';
import { Trophy, Crown, Sparkles, Medal, ArrowLeft, RotateCcw, Clock, Timer } from 'lucide-react';
import confetti from 'canvas-confetti';
import { AdminQuizState, compareParticipants, formatDuration } from '../../types';
import { playRetroSound } from '../../lib/audio';

interface AdminWinnersProps {
  adminState: AdminQuizState;
  onNavigate: (route: string) => void;
  onResetQuiz: () => void;
}

export const AdminWinnersScreen: React.FC<AdminWinnersProps> = ({
  adminState,
  onNavigate,
  onResetQuiz,
}) => {
  // Sort participants by highest score, breaking ties by fastest total time
  const sorted = [...adminState.participants].sort(compareParticipants);
  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];

  useEffect(() => {
    playRetroSound('clear');
    try {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.5 },
        colors: ['#ffe600', '#00f3ff', '#ff007f', '#00ff66', '#ffb700'],
      });
    } catch (e) {
      // ignore
    }
  }, []);

  return (
    <div id="admin-winners-podium" className="max-w-6xl mx-auto p-4 sm:p-6 space-y-8 pb-16">
      {/* Header */}
      <div className="text-center space-y-3">
        <CommunityLogo size="lg" />
        <h1 className="font-arcade text-2xl sm:text-4xl text-[#ffe600] text-glow-yellow tracking-wider">
          TOURNAMENT PODIUM // CHAMPIONS
        </h1>
        <p className="font-tech text-sm sm:text-base text-cyan-300 uppercase tracking-widest">
          SPCA TECHQUIZ 2026 OFFICIAL TOURNAMENT VICTORS
        </p>
        <div className="inline-flex items-center gap-2 bg-[#120826] border border-yellow-500/40 px-3 py-1 font-tech text-xs text-yellow-300">
          <Timer className="w-3.5 h-3.5" />
          RANKED BY SCORE • TIMING TIE-BREAKER VERIFIED
        </div>
      </div>

      {/* 3-Step Podium Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end pt-4">
        {/* 2nd Place (Silver) */}
        {second && (
          <div className="order-2 md:order-1">
            <ArcadeCard
              accent="cyan"
              title="2ND PLACE // SILVER"
              className="text-center bg-[#0d1326]/90 border-slate-300"
            >
              <div className="space-y-4 py-4">
                <div className="inline-flex p-4 rounded-full bg-slate-500/20 border-2 border-slate-300 text-slate-200">
                  <Medal className="w-10 h-10" />
                </div>
                <div>
                  <h3 className="font-arcade text-lg text-white font-bold">{second.name}</h3>
                  <span className="font-tech text-xs text-slate-400">ID: {second.id}</span>
                </div>
                <div className="font-digital text-4xl text-cyan-300 font-bold">
                  {second.totalScore} PTS
                </div>
                <div className="font-tech text-xs text-cyan-400 flex items-center justify-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  TIME: {formatDuration(second.totalTimeSeconds)}
                </div>
              </div>
            </ArcadeCard>
          </div>
        )}

        {/* 1st Place (Gold - Taller!) */}
        {first && (
          <div className="order-1 md:order-2">
            <ArcadeCard
              accent="gold"
              title="1ST PLACE // GRAND CHAMPION"
              className="text-center bg-[#1e1503]/95 border-[#ffb700] box-glow-gold scale-105"
            >
              <div className="space-y-4 py-6">
                <div className="inline-flex p-5 rounded-full bg-[#ffb700]/20 border-4 border-[#ffb700] text-[#ffb700] animate-bounce">
                  <Crown className="w-12 h-12" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-center gap-1.5 font-arcade text-xs text-yellow-300">
                    <Sparkles className="w-4 h-4" />
                    SPCA GRAND MASTER
                  </div>
                  <h2 className="font-arcade text-xl sm:text-2xl text-yellow-300 font-bold text-glow-yellow">
                    {first.name}
                  </h2>
                  <span className="font-tech text-xs text-yellow-400">ID: {first.id}</span>
                </div>
                <div className="font-digital text-5xl text-[#ffb700] font-bold text-glow-gold">
                  {first.totalScore} PTS
                </div>
                <div className="font-tech text-sm text-yellow-300 flex items-center justify-center gap-1 font-bold">
                  <Clock className="w-4 h-4 text-yellow-400" />
                  TIME: {formatDuration(first.totalTimeSeconds)}
                </div>
              </div>
            </ArcadeCard>
          </div>
        )}

        {/* 3rd Place (Bronze) */}
        {third && (
          <div className="order-3">
            <ArcadeCard
              accent="yellow"
              title="3RD PLACE // BRONZE"
              className="text-center bg-[#190e05]/90 border-amber-600"
            >
              <div className="space-y-4 py-4">
                <div className="inline-flex p-4 rounded-full bg-amber-700/20 border-2 border-amber-600 text-amber-400">
                  <Trophy className="w-10 h-10" />
                </div>
                <div>
                  <h3 className="font-arcade text-lg text-white font-bold">{third.name}</h3>
                  <span className="font-tech text-xs text-slate-400">ID: {third.id}</span>
                </div>
                <div className="font-digital text-4xl text-amber-400 font-bold">
                  {third.totalScore} PTS
                </div>
                <div className="font-tech text-xs text-amber-300 flex items-center justify-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  TIME: {formatDuration(third.totalTimeSeconds)}
                </div>
              </div>
            </ArcadeCard>
          </div>
        )}
      </div>

      {/* Action Controls */}
      <div className="flex flex-wrap justify-center gap-4 pt-4">
        <ArcadeButton variant="cyan" size="md" onClick={() => onNavigate('/admin/results')}>
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          FULL LEADERBOARD
        </ArcadeButton>

        <ArcadeButton
          variant="magenta"
          size="md"
          onClick={() => {
            onResetQuiz();
            onNavigate('/admin/live');
          }}
          sound="powerup"
        >
          <RotateCcw className="w-4 h-4 mr-1.5" />
          RESET TOURNAMENT ROOM
        </ArcadeButton>
      </div>
    </div>
  );
};
