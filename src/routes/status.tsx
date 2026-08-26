import React, { useEffect } from 'react';
import { CircularArcadeBadge } from '../components/CircularArcadeBadge';
import confetti from 'canvas-confetti';
import { ParticipantViewState } from '../types';
import { playRetroSound } from '../lib/audio';

interface StatusScreenProps {
  participantState: ParticipantViewState;
  onNavigate: (route: string) => void;
}

export const StatusScreen: React.FC<StatusScreenProps> = ({
  participantState,
  onNavigate,
}) => {
  const outcome = participantState.qualificationStatus || 'STAGE_CLEAR';

  // Determine stage title text
  let stageLabel = 'STAGE 1';
  if (participantState.submittedStages['STAGE_3'] || participantState.currentStage === 'STAGE_3') {
    stageLabel = 'STAGE 3';
  } else if (participantState.submittedStages['STAGE_2'] || participantState.currentStage === 'STAGE_2') {
    stageLabel = 'STAGE 2';
  }

  // Realtime push: If host starts next stage while user is on status screen, auto-advance!
  useEffect(() => {
    if (participantState.stageLifecycle === 'RUNNING') {
      if (participantState.currentStage === 'STAGE_1' && !participantState.submittedStages['STAGE_1'] && outcome !== 'GAME_OVER') {
        onNavigate('/stage-1');
      } else if (participantState.currentStage === 'STAGE_2' && !participantState.submittedStages['STAGE_2'] && outcome !== 'GAME_OVER') {
        onNavigate('/stage-2');
      } else if (participantState.currentStage === 'STAGE_3' && !participantState.submittedStages['STAGE_3'] && outcome !== 'GAME_OVER') {
        onNavigate('/stage-3');
      }
    }
  }, [participantState.stageLifecycle, participantState.currentStage, participantState.submittedStages, outcome, onNavigate]);

  // Trigger sound / celebration effects on mount
  useEffect(() => {
    if (outcome === 'YOU_QUALIFY' || outcome === 'CHAMPION') {
      playRetroSound('clear');
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#00f3ff', '#ff007f', '#ffe600', '#00ff66'],
        });
      } catch (e) {
        // ignore
      }
    } else if (outcome === 'STAGE_CLEAR') {
      playRetroSound('clear');
    } else if (outcome === 'GAME_OVER') {
      playRetroSound('gameover');
    }
  }, [outcome]);

  const isStrikeDisqualification =
    (participantState.securityStrikes || 0) >= 3 ||
    (participantState.statusMessage || '').includes('SECURITY') ||
    (participantState.statusMessage || '').includes('STRIKE');

  return (
    <div
      id="participant-status-screen"
      className="min-h-[85vh] flex flex-col items-center justify-center p-4 sm:p-6 max-w-4xl mx-auto w-full select-none"
    >
      {/* 1. YOU QUALIFY SCREEN (Matching Image 2) */}
      {outcome === 'YOU_QUALIFY' && (
        <div className="flex flex-col items-center w-full max-w-2xl animate-in fade-in zoom-in-95 duration-300">
          {/* Top Circular Emblem */}
          <CircularArcadeBadge size="md" label="COMMUNITY ARCADE" className="mb-8 sm:mb-10" />

          {/* Green Glowing Frame */}
          <div
            id="status-box-qualify"
            className="w-full border-2 border-[#00ff66] rounded-md shadow-[0_0_25px_rgba(0,255,102,0.45),inset_0_0_15px_rgba(0,255,102,0.06)] bg-[#070312]/90 backdrop-blur-md px-6 py-10 sm:px-12 sm:py-14 text-center space-y-4"
          >
            <h1 className="font-arcade text-2xl sm:text-4xl text-[#00ff66] text-glow-green tracking-[0.2em] font-bold uppercase">
              YOU QUALIFY
            </h1>
            <p className="font-arcade text-xs sm:text-sm text-[#ffe600] tracking-[0.2em] uppercase font-bold">
              YOU ADVANCE TO THE NEXT STAGE
            </p>
            <p className="font-sans text-sm sm:text-base text-slate-300 font-normal pt-1">
              Stand by for the next stage to begin.
            </p>
          </div>
        </div>
      )}

      {/* 2. GAME OVER SCREEN (Matching Image 3) */}
      {outcome === 'GAME_OVER' && (
        <div className="flex flex-col items-center w-full max-w-2xl animate-in fade-in zoom-in-95 duration-300">
          {/* Top Circular Emblem */}
          <CircularArcadeBadge
            size="md"
            label={isStrikeDisqualification ? "INTEGRITY CUTOFF" : "COMMUNITY ARCADE"}
            className="mb-8 sm:mb-10"
          />

          {/* Red Glowing Frame */}
          <div
            id="status-box-gameover"
            className="w-full border-2 border-[#ff3344] rounded-md shadow-[0_0_25px_rgba(255,51,68,0.45),inset_0_0_15px_rgba(255,51,68,0.06)] bg-[#070312]/90 backdrop-blur-md px-6 py-10 sm:px-12 sm:py-14 text-center space-y-4"
          >
            <h1 className="font-arcade text-2xl sm:text-4xl text-[#ff3344] text-glow-red tracking-[0.2em] font-bold uppercase">
              GAME OVER
            </h1>
            <p className="font-arcade text-xs sm:text-sm text-[#ffe600] tracking-[0.2em] uppercase font-bold">
              {isStrikeDisqualification
                ? 'SECURITY DISQUALIFICATION // STRIKE LIMIT REACHED'
                : 'CUTOFF NOT MET'}
            </p>
            <p className="font-sans text-sm sm:text-base text-slate-300 font-normal pt-1">
              {participantState.statusMessage || (isStrikeDisqualification
                ? 'Maximum security infractions accumulated. Your tournament run has been terminated.'
                : 'Thanks for playing. Your run ends here.')}
            </p>
            {(participantState.securityStrikes || 0) > 0 && (
              <div className="pt-2 font-mono text-xs text-red-400">
                TOTAL STRIKES RECORDED: <strong className="text-white">{participantState.securityStrikes}</strong>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. STAGE CLEAR SCREEN (Matching Image 1) */}
      {outcome === 'STAGE_CLEAR' && (
        <div className="flex flex-col items-center w-full max-w-2xl animate-in fade-in zoom-in-95 duration-300">
          {/* Cyan Glowing Frame */}
          <div
            id="status-box-clear"
            className="w-full border-2 border-[#00f3ff] rounded-md shadow-[0_0_25px_rgba(0,243,255,0.45),inset_0_0_15px_rgba(0,243,255,0.06)] bg-[#070312]/90 backdrop-blur-md px-6 py-10 sm:px-12 sm:py-14 text-center space-y-4"
          >
            <h1 className="font-arcade text-2xl sm:text-4xl text-[#00f3ff] text-glow-cyan tracking-[0.2em] font-bold uppercase">
              STAGE CLEAR
            </h1>
            <p className="font-arcade text-xs sm:text-sm text-[#ffe600] tracking-[0.2em] uppercase font-bold">
              {stageLabel} COMPLETE — ANSWERS LOCKED IN
            </p>
            <p className="font-sans text-sm sm:text-base text-slate-300 font-normal pt-1">
              Wait for the operator to start the next stage.
            </p>
          </div>
        </div>
      )}

      {/* 4. CHAMPION SCREEN */}
      {outcome === 'CHAMPION' && (
        <div className="flex flex-col items-center w-full max-w-2xl animate-in fade-in zoom-in-95 duration-300">
          <CircularArcadeBadge size="md" label="HALL OF FAME" className="mb-8 sm:mb-10" />

          <div
            id="status-box-champion"
            className="w-full border-2 border-[#ffe600] rounded-md shadow-[0_0_30px_rgba(255,230,0,0.5),inset_0_0_15px_rgba(255,230,0,0.08)] bg-[#070312]/90 backdrop-blur-md px-6 py-10 sm:px-12 sm:py-14 text-center space-y-4"
          >
            <h1 className="font-arcade text-2xl sm:text-4xl text-[#ffe600] text-glow-yellow tracking-[0.2em] font-bold uppercase">
              VICTORY
            </h1>
            <p className="font-arcade text-xs sm:text-sm text-[#00f3ff] tracking-[0.2em] uppercase font-bold">
              TOURNAMENT CHAMPION // PODIUM SECURED
            </p>
            <p className="font-sans text-sm sm:text-base text-slate-300 font-normal pt-1">
              Congratulations! You have conquered the SPCA TechQuiz Arena.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
