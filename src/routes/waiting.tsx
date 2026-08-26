import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ArcadeCard } from '../components/ArcadeCard';
import { StatusPill } from '../components/StatusPill';
import { CommunityLogo } from '../components/CommunityLogo';
import {
  Users,
  Radio,
  Sparkles,
  Zap,
  Trophy,
  ShieldAlert,
} from 'lucide-react';
import { ParticipantViewState, StageId } from '../types';
import { playRetroSound } from '../lib/audio';

interface WaitingScreenProps {
  participantState: ParticipantViewState;
  onNavigate: (route: string) => void;
  onStartDemoStage?: (stage: StageId) => void;
}

export const WaitingScreen: React.FC<WaitingScreenProps> = ({
  participantState,
  onNavigate,
  onStartDemoStage,
}) => {
  const [liveParticipantCount, setLiveParticipantCount] = useState(0);

  // Watch for server stage transitions
  useEffect(() => {
    if (participantState.stageLifecycle === 'RUNNING') {
      if (participantState.currentStage === 'STAGE_1') {
        onNavigate('/stage-1');
      } else if (participantState.currentStage === 'STAGE_2') {
        onNavigate('/stage-2');
      } else if (participantState.currentStage === 'STAGE_3') {
        onNavigate('/stage-3');
      }
    }
  }, [
    participantState.stageLifecycle,
    participantState.currentStage,
    onNavigate,
  ]);

  // LIVE ACTIVE PLAYER COUNT
  useEffect(() => {
    const roomCode = participantState.roomCode;

    if (!roomCode) {
      setLiveParticipantCount(0);
      return;
    }

    const channel = supabase.channel(
      `waiting-room-presence-${roomCode}`,
      {
        config: {
          presence: {
            key: participantState.participantId,
          },
        },
      }
    );

    const updateCount = () => {
      const state = channel.presenceState();

      const uniquePlayers = Object.keys(state).length;

      setLiveParticipantCount(uniquePlayers);
    };

    channel
      .on('presence', { event: 'sync' }, () => {
        updateCount();
      })
      .on('presence', { event: 'join' }, () => {
        updateCount();
      })
      .on('presence', { event: 'leave' }, () => {
        updateCount();
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            participantId: participantState.participantId,
            participantName: participantState.participantName,
            roomCode,
            joinedAt: new Date().toISOString(),
          });

          updateCount();
        }
      });

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
    };
  }, [
    participantState.roomCode,
    participantState.participantId,
    participantState.participantName,
  ]);

  const playerLimit = participantState.playerLimit || 100;

  const percentage = Math.min(
    100,
    Math.max(
      0,
      (liveParticipantCount / playerLimit) * 100
    )
  );

  return (
    <div
      id="waiting-screen-container"
      className="min-h-[85vh] flex flex-col items-center justify-center p-4 py-8 max-w-3xl mx-auto space-y-6"
    >
      {/* Community Logo */}
      <CommunityLogo
        size="lg"
        title="SPCA"
        subtitle="TECHQUIZ // 2026"
      />

      <div className="w-full space-y-6">
        {/* Main Waiting Room Card */}
        <ArcadeCard
          accent="yellow"
          title="PLAYER READY // WAITING ROOM"
          subtitle={`ROOM CODE: ${participantState.roomCode}`}
          headerRight={
            <StatusPill
              status="READY"
              showPulse={true}
            />
          }
        >
          <div className="text-center space-y-6 py-2">

            {/* Pulsing Indicator */}
            <div className="relative inline-flex items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-[#ffe600]/10 border-4 border-[#ffe600] flex items-center justify-center box-glow-yellow animate-pulse">
                <Radio className="w-9 h-9 text-[#ffe600]" />
              </div>

              <div className="absolute -bottom-2 px-3 py-0.5 bg-black border border-[#ffe600] font-arcade text-[10px] text-[#ffe600]">
                STANDBY
              </div>
            </div>

            {/* Participant */}
            <div className="space-y-1">
              <div className="font-arcade text-[11px] text-slate-400">
                CABINET REGISTERED // PARTICIPANT
              </div>

              <h2 className="font-arcade text-xl sm:text-2xl text-[#00f3ff] text-glow-cyan tracking-wider">
                {participantState.participantName}
              </h2>

              <div className="font-tech text-xs text-yellow-300">
                CALLSIGN: {participantState.participantName}
                {' • '}
                STATUS: READY IN LOBBY
              </div>
            </div>

            {/* LIVE ACTIVE PLAYERS */}
            <div className="bg-[#0c071a] p-5 border-2 border-slate-700 max-w-md mx-auto space-y-3">

              <div className="flex items-center justify-between">

                <span className="font-arcade text-xs text-slate-300 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#00ff66]" />
                  LIVE PLAYERS
                </span>

                <span className="font-digital text-3xl text-[#00ff66] text-glow-green font-bold">
                  {liveParticipantCount} / {playerLimit}
                </span>

              </div>

              {/* Progress */}
              <div className="w-full bg-black h-3 border border-slate-700 overflow-hidden p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-[#00f3ff] via-[#00ff66] to-[#ffe600] transition-all duration-500"
                  style={{
                    width: `${percentage}%`,
                  }}
                />
              </div>

              <p className="font-tech text-xs text-slate-300 text-left flex items-center gap-1.5">

                <span className="w-2 h-2 rounded-full bg-green-400 animate-ping inline-block shrink-0" />

                <span>
                  LIVE CONNECTIONS — PLAYER COUNT UPDATES AUTOMATICALLY.
                </span>

              </p>

            </div>

            {/* Tournament Roadmap */}
            <div className="bg-[#120826] border-2 border-slate-700 p-5 space-y-4 text-left">

              <div className="flex items-center gap-2 border-b border-slate-700 pb-2">

                <Sparkles className="w-4 h-4 text-[#ffe600]" />

                <span className="font-arcade text-xs text-[#ffe600] text-glow-yellow">
                  TOURNAMENT ROADMAP BRIEFING
                </span>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">

                {/* Stage 1 */}
                <div className="p-3 bg-[#0a1424] border border-cyan-800/80 text-left">

                  <div className="flex items-center gap-1.5 text-cyan-300 font-arcade text-xs mb-1">
                    <Zap className="w-3.5 h-3.5" />
                    STAGE 1
                  </div>

                  <div className="font-tech text-xs font-bold text-white uppercase">
                    CORE ARCHITECTURE
                  </div>

                  <div className="font-tech text-[11px] text-cyan-400 mt-1">
                    Standard Timer • Top 50% Advance
                  </div>

                </div>

                {/* Stage 2 */}
                <div className="p-3 bg-[#1e1505] border border-yellow-800/80 text-left">

                  <div className="flex items-center gap-1.5 text-yellow-300 font-arcade text-xs mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    STAGE 2
                  </div>

                  <div className="font-tech text-xs font-bold text-white uppercase">
                    SPEED RUN ATTACK
                  </div>

                  <div className="font-tech text-[11px] text-yellow-400 mt-1">
                    20s Per Question • Top 50% Advance
                  </div>

                </div>

                {/* Stage 3 */}
                <div className="p-3 bg-[#240810] border border-red-900/80 text-left">

                  <div className="flex items-center gap-1.5 text-red-400 font-arcade text-xs mb-1">
                    <Trophy className="w-3.5 h-3.5" />
                    STAGE 3
                  </div>

                  <div className="font-tech text-xs font-bold text-white uppercase">
                    FINAL BOSS BATTLE
                  </div>

                  <div className="font-tech text-[11px] text-red-400 mt-1">
                    Negative Marking • Top 3 Win
                  </div>

                </div>

              </div>
            </div>

            {/* Realtime Notice */}
            <div className="flex items-center justify-center gap-2 font-tech text-xs text-yellow-400 pt-2">

              <ShieldAlert className="w-4 h-4 text-yellow-400 animate-pulse" />

              <span>
                REALTIME PRESENCE — CONNECTION IS SYNCHRONIZED
              </span>

            </div>

          </div>
        </ArcadeCard>
      </div>
    </div>
  );
};
