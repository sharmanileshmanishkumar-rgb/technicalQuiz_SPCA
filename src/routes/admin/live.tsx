import React, { useState } from 'react';
import { ArcadeCard } from '../../components/ArcadeCard';
import { ArcadeButton } from '../../components/ArcadeButton';
import { NeonTimer } from '../../components/NeonTimer';
import { StatusPill } from '../../components/StatusPill';
import { ConfirmModal } from '../../components/ConfirmModal';
import {
  Play,
  Square,
  Users,
  CheckCircle2,
  BarChart2,
  AlertTriangle,
  RotateCcw,
  FastForward,
  Sparkles,
  Layers,
  ShieldAlert,
  Eye
} from 'lucide-react';
import { AdminQuizState, StageId } from '../../types';

interface AdminLiveProps {
  adminState: AdminQuizState;
  onStartStage: (stage: StageId) => void;
  onEndStage: (stage: StageId) => void;
  onResetQuiz: () => void;
  onNavigate: (route: string) => void;
}

export const AdminLiveScreen: React.FC<AdminLiveProps> = ({
  adminState,
  onStartStage,
  onEndStage,
  onResetQuiz,
  onNavigate,
}) => {
  const [selectedStageToTrigger, setSelectedStageToTrigger] = useState<StageId>('STAGE_1');
  const [confirmModalAction, setConfirmModalAction] = useState<
    'START' | 'END' | 'RESET' | null
  >(null);

  const participants = adminState.participants;
  const isRunning = adminState.stageLifecycle === 'RUNNING';

  const joinedCount = participants.filter((p) => p.status !== 'NOT_JOINED').length;
  const activeCount = participants.filter((p) => p.status === 'ACTIVE').length;
  const submittedCount = participants.filter(
    (p) =>
      p.status === 'SUBMITTED' ||
      (adminState.currentStage === 'STAGE_1' && p.stage1Submitted) ||
      (adminState.currentStage === 'STAGE_2' && p.stage2Submitted) ||
      (adminState.currentStage === 'STAGE_3' && p.stage3Submitted)
  ).length;

  const handleExecuteModalAction = () => {
    if (confirmModalAction === 'START') {
      onStartStage(selectedStageToTrigger);
    } else if (confirmModalAction === 'END') {
      onEndStage(adminState.currentStage);
    } else if (confirmModalAction === 'RESET') {
      onResetQuiz();
    }
    setConfirmModalAction(null);
  };

  return (
    <div id="admin-live-mission-control" className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 pb-16">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-[#140b28] border-2 border-cyan-400 p-5 box-glow-cyan">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-arcade text-xl sm:text-2xl text-[#00f3ff] text-glow-cyan">
              MISSION CONTROL // OPERATOR DESK
            </span>
            {isRunning ? (
              <StatusPill status="LIVE" size="md" showPulse />
            ) : (
              <StatusPill status="READY" size="md" />
            )}
          </div>
          <p className="font-tech text-xs sm:text-sm text-slate-300 mt-1">
            BROADCAST STAGE LIFECYCLE • REALTIME SYNC WITH PARTICIPANT CABINETS
          </p>
        </div>

        {/* Quick Reset Room */}
        <ArcadeButton
          variant="dark"
          size="sm"
          onClick={() => setConfirmModalAction('RESET')}
        >
          <RotateCcw className="w-3.5 h-3.5 mr-1" />
          RESET TO LOBBY
        </ArcadeButton>
      </div>

      {/* Main Mission Control Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Stage Selector & Broadcast Controls */}
        <div className="space-y-6">
          <ArcadeCard
            accent="magenta"
            title="1. STAGE SELECTION"
            subtitle="SELECT STAGE TO LAUNCH"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {(['STAGE_1', 'STAGE_2', 'STAGE_3'] as StageId[]).map((stg) => {
                  const isSelected = selectedStageToTrigger === stg;
                  const isCurrent = adminState.currentStage === stg;

                  return (
                    <button
                      key={stg}
                      onClick={() => setSelectedStageToTrigger(stg)}
                      className={`
                        p-3 border-2 font-arcade text-xs text-center transition-all cursor-pointer
                        ${
                          isSelected
                            ? 'border-[#ff007f] bg-[#ff007f]/20 text-[#ff007f] box-glow-magenta'
                            : 'border-slate-700 bg-[#120c24] text-slate-400 hover:border-slate-500'
                        }
                      `}
                    >
                      <div className="font-bold">{stg.replace('_', ' ')}</div>
                      {isCurrent && (
                        <span className="text-[10px] text-yellow-300 block font-tech mt-1">
                          [ACTIVE]
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Stage Specs */}
              <div className="bg-black/60 p-4 border border-magenta-900/60 font-tech text-xs space-y-1.5 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">TARGET MODE:</span>
                  <strong className="text-yellow-300">
                    {selectedStageToTrigger === 'STAGE_1' && 'Standard Architecture'}
                    {selectedStageToTrigger === 'STAGE_2' && 'Time Attack (20s Auto-Lock)'}
                    {selectedStageToTrigger === 'STAGE_3' && 'Final Boss (+2 / -1)'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">CUTOFF GATE:</span>
                  <strong className="text-cyan-300">
                    {selectedStageToTrigger === 'STAGE_1' && 'Top 50% Qualify'}
                    {selectedStageToTrigger === 'STAGE_2' && 'Top 50% Qualify'}
                    {selectedStageToTrigger === 'STAGE_3' && 'Top 3 Podium Champions'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">DURATION:</span>
                  <strong className="text-green-300">
                    {selectedStageToTrigger === 'STAGE_1' && '30:00 Minutes'}
                    {selectedStageToTrigger === 'STAGE_2' && '30 Nodes x 20.0s (10:00 Total)'}
                    {selectedStageToTrigger === 'STAGE_3' && '30:00 Minutes'}
                  </strong>
                </div>
              </div>

              {/* Stage Action Triggers */}
              <div className="space-y-2 pt-2">
                <ArcadeButton
                  variant="green"
                  size="lg"
                  fullWidth
                  onClick={() => setConfirmModalAction('START')}
                  disabled={isRunning && adminState.currentStage === selectedStageToTrigger}
                  sound="powerup"
                >
                  <Play className="w-5 h-5 mr-2 fill-current" />
                  START {selectedStageToTrigger.replace('_', ' ')}
                </ArcadeButton>

                <ArcadeButton
                  variant="red"
                  size="md"
                  fullWidth
                  onClick={() => setConfirmModalAction('END')}
                  disabled={!isRunning}
                  sound="gameover"
                >
                  <Square className="w-4 h-4 mr-1.5 fill-current" />
                  END STAGE & CALCULATE CUTOFF
                </ArcadeButton>
              </div>
            </div>
          </ArcadeCard>

          {/* Realtime Stats */}
          <ArcadeCard
            accent="cyan"
            title="ARENA STATS"
            subtitle="REALTIME TRANSMISSION METRICS"
          >
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-[#150f2c] p-3 border border-slate-700">
                <div className="font-digital text-3xl text-cyan-300 font-bold">
                  {joinedCount}
                </div>
                <div className="font-tech text-xs text-slate-400 uppercase">
                  PLAYERS READY
                </div>
              </div>

              <div className="bg-[#150f2c] p-3 border border-slate-700">
                <div className="font-digital text-3xl text-green-400 font-bold">
                  {submittedCount}
                </div>
                <div className="font-tech text-xs text-slate-400 uppercase">
                  LOCKED SUBMISSIONS
                </div>
              </div>
            </div>
          </ArcadeCard>
        </div>

        {/* Center/Right Column: Giant Glowing Timer & Stage 2 Matrix */}
        <div className="lg:col-span-2 space-y-6">
          {/* Giant Mission Timer Panel */}
          <ArcadeCard
            accent="yellow"
            title="LIVE MASTER COUNTDOWN"
            subtitle={`HOST SYNC: ${adminState.currentStage}`}
            headerRight={
              <div className="font-tech text-xs text-yellow-300">
                STATUS: {adminState.stageLifecycle}
              </div>
            }
          >
            <div className="text-center py-6 space-y-4">
              <NeonTimer
                deadline={adminState.stageDeadline}
                format="mmss"
                label="STAGE TIMER REMAINING"
                size="giant"
                accent="auto"
                offset={adminState.serverTimeOffset}
                className="scale-110"
              />

              <p className="font-tech text-xs text-slate-300">
                ● Master timer is authoritative. Participant screens automatically sync to this deadline.
              </p>
            </div>
          </ArcadeCard>

          {/* Active Stage & Participant Telemetry Monitor */}
          <ArcadeCard
            accent="cyan"
            title="LIVE ARENA TELEMETRY & SUBMISSION LOCK STATUS"
            subtitle="SYNCHRONIZED TERMINAL MONITORS"
            headerRight={
              <div className="font-arcade text-[10px] text-cyan-300 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {submittedCount}/{joinedCount || 1} SUBMITTED
              </div>
            }
          >
            <div className="space-y-4">
              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between font-tech text-xs text-slate-300">
                  <span>SUBMISSION LOCK-IN PROGRESS</span>
                  <span className="text-cyan-300 font-bold">
                    {Math.round((submittedCount / (joinedCount || 1)) * 100)}%
                  </span>
                </div>
                <div className="w-full bg-black h-3 border border-slate-700">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-green-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, (submittedCount / (joinedCount || 1)) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Real-time participant mini-grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-2">
                {participants.filter(p => p.status !== 'NOT_JOINED').slice(0, 12).map((p) => {
                  const isSubmitted =
                    p.status === 'SUBMITTED' ||
                    (adminState.currentStage === 'STAGE_1' && p.stage1Submitted) ||
                    (adminState.currentStage === 'STAGE_2' && p.stage2Submitted) ||
                    (adminState.currentStage === 'STAGE_3' && p.stage3Submitted);
                  const strikes = p.securityStrikes || 0;

                  return (
                    <div
                      key={p.id}
                      className={`p-2 border text-xs font-tech flex flex-col justify-between gap-1 ${
                        strikes > 0
                          ? 'bg-red-950/30 border-red-500/70 text-red-200'
                          : isSubmitted
                          ? 'bg-green-950/40 border-green-500/60 text-green-300'
                          : p.status === 'ACTIVE'
                          ? 'bg-cyan-950/30 border-cyan-500/40 text-cyan-200'
                          : 'bg-black/40 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="truncate font-bold">
                          {p.name}
                        </div>
                        <span className={`text-[10px] font-arcade shrink-0 ml-1 ${isSubmitted ? 'text-green-400' : 'text-slate-500'}`}>
                          {isSubmitted ? 'LOCKED' : 'BUSY'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[9px] font-arcade text-slate-400">
                        <span>{p.id}</span>
                        {strikes > 0 ? (
                          <span className="text-red-400 font-bold flex items-center gap-0.5">
                            <ShieldAlert className="w-2.5 h-2.5" />
                            {strikes} STRK
                          </span>
                        ) : (
                          <span className="text-emerald-400">0 STRK</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Real-time Anti-Cheat Integrity Feed */}
              {participants.some(p => (p.securityStrikes || 0) > 0) && (
                <div className="bg-red-950/40 border border-red-800/80 p-3 space-y-2 mt-3">
                  <div className="flex items-center justify-between font-arcade text-[10px] text-red-300">
                    <span className="flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3 text-red-400" />
                      ACTIVE INTEGRITY ALERTS & STRIKES
                    </span>
                    <button
                      onClick={() => onNavigate('/admin/participants')}
                      className="text-yellow-300 hover:underline"
                    >
                      VIEW AUDIT LOG →
                    </button>
                  </div>
                  <div className="max-h-24 overflow-y-auto space-y-1 text-xs">
                    {participants
                      .filter(p => (p.securityLogs || []).length > 0)
                      .flatMap(p => (p.securityLogs || []).map(log => ({ ...log, participantName: p.name })))
                      .slice(-4)
                      .reverse()
                      .map((log) => (
                        <div key={log.id} className="text-[11px] text-slate-300 flex items-center justify-between border-b border-red-900/40 pb-0.5">
                          <span>
                            <strong className="text-yellow-300">{log.participantName}</strong>: {log.type}
                          </span>
                          <span className="text-[10px] text-slate-400 font-arcade">{log.timestamp}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 font-tech text-xs text-slate-400">
                <span>
                  CRITERIA: <strong className="text-yellow-300">SCORE FIRST</strong> • <strong className="text-cyan-300">TIMING TIE-BREAKER</strong>
                </span>
                <button
                  onClick={() => onNavigate('/admin/results')}
                  className="text-cyan-400 hover:text-cyan-300 underline font-tech cursor-pointer"
                >
                  VIEW FULL LEADERBOARD →
                </button>
              </div>
            </div>
          </ArcadeCard>
        </div>
      </div>

      {/* Confirmation Modals for High-Impact Actions */}
      <ConfirmModal
        isOpen={confirmModalAction === 'START'}
        variant="green"
        title={`LAUNCH ${selectedStageToTrigger.replace('_', ' ')}?`}
        subtitle="GLOBAL BROADCAST INITIATION"
        description={
          <div className="space-y-2">
            <p>
              This will broadcast the <strong>{selectedStageToTrigger.replace('_', ' ')}</strong> starting signal to all connected participant cabinets.
            </p>
            <p className="text-yellow-300">
              Timers will start immediately and participant screens will automatically transition to the answering interface.
            </p>
          </div>
        }
        confirmText="CONFIRM & BROADCAST"
        cancelText="ABORT"
        onConfirm={handleExecuteModalAction}
        onCancel={() => setConfirmModalAction(null)}
      />

      <ConfirmModal
        isOpen={confirmModalAction === 'END'}
        variant="red"
        title="TERMINATE STAGE & EXECUTE CUTOFF?"
        subtitle="STAGE CONCLAVE"
        description={
          <div className="space-y-2">
            <p>
              Ending the stage will lock all in-flight submissions and apply the qualification cutoff limit.
            </p>
            <p className="text-red-400">
              Top qualifying participants will advance to the next stage, while others will receive GAME OVER bumpers.
            </p>
          </div>
        }
        confirmText="END STAGE NOW"
        cancelText="KEEP STAGE RUNNING"
        onConfirm={handleExecuteModalAction}
        onCancel={() => setConfirmModalAction(null)}
      />

      <ConfirmModal
        isOpen={confirmModalAction === 'RESET'}
        variant="yellow"
        title="RESET TO LOBBY STATE?"
        subtitle="FLUSH CURRENT MATCH"
        description="This resets the stage lifecycle to IDLE LOBBY and clears active timer deadlines."
        confirmText="RESET ROOM"
        cancelText="CANCEL"
        onConfirm={handleExecuteModalAction}
        onCancel={() => setConfirmModalAction(null)}
      />
    </div>
  );
};
