import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { StageHeader } from '../components/StageHeader';
import { Code2 } from 'lucide-react';
import { ParticipantViewState, ParticipantQuestion } from '../types';
import { playRetroSound } from '../lib/audio';

interface Stage2Props {
  participantState: ParticipantViewState;
  onSelectOption: (questionId: string, optionIndex: number) => void;
  onSubmitStage: (stage: 'STAGE_2') => void;
  onNavigate: (route: string) => void;
  quizTitle?: string;
}

const QUESTION_TIME_SECONDS = 20.0;
const DEADLINE_STORAGE_PREFIX = 'retro_q_deadline_';

/**
 * Clean up stale deadline keys from localStorage to prevent unbounded growth
 */
function cleanupStaleDeadlines(activeQuestionId?: string) {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(DEADLINE_STORAGE_PREFIX)) {
        if (!activeQuestionId || key !== `${DEADLINE_STORAGE_PREFIX}${activeQuestionId}`) {
          keysToRemove.push(key);
        }
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}

/**
 * Remove a specific question deadline
 */
function removeQuestionDeadline(questionId: string) {
  try {
    localStorage.removeItem(`${DEADLINE_STORAGE_PREFIX}${questionId}`);
  } catch {
    // ignore
  }
}

/**
 * Get or initialize persistent deadline for a specific question
 */
function getOrInitQuestionDeadline(questionId: string): number {
  const key = `${DEADLINE_STORAGE_PREFIX}${questionId}`;
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = parseInt(stored, 10);
      if (!isNaN(parsed) && parsed > 0) {
        return parsed;
      }
    }
    const newDeadline = Date.now() + QUESTION_TIME_SECONDS * 1000;
    localStorage.setItem(key, String(newDeadline));
    return newDeadline;
  } catch {
    return Date.now() + QUESTION_TIME_SECONDS * 1000;
  }
}

export const Stage2Screen: React.FC<Stage2Props> = ({
  participantState,
  onSelectOption,
  onSubmitStage,
  onNavigate,
  quizTitle,
}) => {
  const questions = participantState.questions;

  // If the operator has ended the stage while this screen is open, do not keep
  // the local 20-second clock alive. The global route guard will move the player
  // to STATUS/WAITING from the authoritative room state.
  const stageIsRunning = participantState.stageLifecycle === 'RUNNING' &&
    participantState.currentStage === 'STAGE_2';

  // Derive current question index from participantState.selectedAnswers
  // Find first question with no saved answer
  const currentIdx = useMemo(() => {
    const firstUnanswered = questions.findIndex(
      (q) => participantState.selectedAnswers[q.id] === undefined
    );
    return firstUnanswered !== -1 ? firstUnanswered : questions.length;
  }, [questions, participantState.selectedAnswers]);

  const isStageComplete = currentIdx >= questions.length && questions.length > 0;
  const currentQ: ParticipantQuestion | undefined = questions[currentIdx];
  const selectedOption = currentQ ? participantState.selectedAnswers[currentQ.id] : undefined;

  const [questionDeadline, setQuestionDeadline] = useState<number>(() => {
    if (!currentQ) return Date.now() + QUESTION_TIME_SECONDS * 1000;
    return getOrInitQuestionDeadline(currentQ.id);
  });

  const [isLockedOnThisQuestion, setIsLockedOnThisQuestion] = useState(false);
  const submittedRef = useRef(false);

  // Auto-submit when all questions are answered
  useEffect(() => {
    if (isStageComplete && !submittedRef.current) {
      submittedRef.current = true;
      cleanupStaleDeadlines();
      onSubmitStage('STAGE_2');
      playRetroSound('clear');
      onNavigate('/status');
    }
  }, [isStageComplete, onSubmitStage, onNavigate]);

  // Sync deadline whenever current question changes (or on mount)
  useEffect(() => {
    if (!currentQ || isStageComplete || !stageIsRunning) return;

    cleanupStaleDeadlines(currentQ.id);
    const localDeadline = getOrInitQuestionDeadline(currentQ.id);
    const stageDeadline = participantState.serverStageDeadline ?? Infinity;
    const deadline = Math.min(localDeadline, stageDeadline);

    // If stored/global deadline exists and is already past, immediately advance
    if (deadline <= Date.now()) {
      removeQuestionDeadline(currentQ.id);
      playRetroSound('urgentTick');
      // Mark as timed out (-1) so derivation advances to next question
      onSelectOption(currentQ.id, -1);
    } else {
      setQuestionDeadline(deadline);
      setIsLockedOnThisQuestion(false);
    }
  }, [currentQ?.id, isStageComplete, stageIsRunning, participantState.serverStageDeadline, onSelectOption]);

  // Handle per-question timer expiration (Auto-Advance on timeout)
  const handleQuestionTimeout = useCallback(() => {
    if (!currentQ || isLockedOnThisQuestion || !stageIsRunning) return;
    removeQuestionDeadline(currentQ.id);
    playRetroSound('urgentTick');
    if (participantState.serverStageDeadline && Date.now() >= participantState.serverStageDeadline) {
      void onSubmitStage('STAGE_2');
      onNavigate('/status');
      return;
    }
    onSelectOption(currentQ.id, -1);
  }, [currentQ, isLockedOnThisQuestion, stageIsRunning, participantState.serverStageDeadline, onSelectOption, onSubmitStage, onNavigate]);

  // Handle option selection
  const handleSelect = (optIdx: number) => {
    if (isLockedOnThisQuestion || !currentQ) return;

    setIsLockedOnThisQuestion(true);
    removeQuestionDeadline(currentQ.id);
    onSelectOption(currentQ.id, optIdx);
    playRetroSound('lockin');

    // Unlock after brief transition
    setTimeout(() => {
      setIsLockedOnThisQuestion(false);
    }, 350);
  };

  // Handle manual skip / next button
  const handleManualNext = () => {
    if (isLockedOnThisQuestion || !currentQ) return;
    removeQuestionDeadline(currentQ.id);
    onSelectOption(currentQ.id, -1);
    playRetroSound('select');
  };

  // Keyboard shortcut listener (1-4 / A-D)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLockedOnThisQuestion || !currentQ) return;

      if (['1', '2', '3', '4'].includes(e.key)) {
        const optIdx = parseInt(e.key, 10) - 1;
        handleSelect(optIdx);
      } else if (['a', 'A', 'b', 'B', 'c', 'C', 'd', 'D'].includes(e.key)) {
        const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3 };
        const optIdx = map[e.key.toLowerCase()];
        if (optIdx !== undefined) {
          handleSelect(optIdx);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLockedOnThisQuestion, currentQ]);

  const answeredCount = questions.filter(
    (q) => participantState.selectedAnswers[q.id] !== undefined
  ).length;

  if (!currentQ || isStageComplete) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <h2 className="font-arcade text-lg text-yellow-300 animate-pulse">
          {isStageComplete ? 'TRANSMITTING STAGE 2 RESULTS...' : 'CALIBRATING SPEED RUN...'}
        </h2>
      </div>
    );
  }

  return (
    <div id="stage-2-screen" className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex flex-col min-h-[90vh] justify-between pb-12 select-none">
      {/* Top Header: Logo, Stage Name, TIME LEFT (Rapid seconds format) */}
      <StageHeader
        quizTitle={quizTitle || "BYTE BLITZ '86"}
        stageTitle="STAGE 2"
        stageSubtitle="STAGE 2 — SPEED RUN"
        deadline={questionDeadline}
        onExpire={handleQuestionTimeout}
        format="seconds"
        securityStrikes={participantState.securityStrikes || 0}
        isProctored={participantState.isProctoringActive}
      />

      <div className="space-y-6 sm:space-y-8 flex-1 flex flex-col justify-center">
        {/* Main Center Question Box */}
        <div className="w-full border-2 border-[#00f3ff] shadow-[0_0_16px_rgba(0,243,255,0.4),inset_0_0_16px_rgba(0,243,255,0.05)] bg-[#090417]/85 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between font-arcade text-xs text-slate-400 tracking-widest uppercase">
            <span>QUESTION {currentIdx + 1} / {questions.length}</span>
            <span className="text-yellow-300 font-tech">20s PER QUESTION • RAPID FIRE</span>
          </div>

          <h2 className="font-sans text-lg sm:text-xl font-normal text-slate-100 leading-relaxed">
            {currentQ.prompt}
          </h2>

          {currentQ.codeSnippet && (
            <div className="bg-[#05030a] border border-cyan-900/80 p-4 rounded-none overflow-x-auto">
              <div className="flex items-center gap-2 text-xs font-arcade text-cyan-400 mb-2 border-b border-cyan-900/50 pb-1">
                <Code2 className="w-3.5 h-3.5" />
                SPEED_SNIPPET
              </div>
              <pre className="font-mono text-xs sm:text-sm text-yellow-300 leading-relaxed">
                {currentQ.codeSnippet}
              </pre>
            </div>
          )}

          {/* 4 Stacked Option Rectangles */}
          <div className="space-y-3 pt-1">
            {currentQ.options.map((optText, optIdx) => {
              const isSelected = selectedOption === optIdx;
              const letter = ['A', 'B', 'C', 'D'][optIdx];

              return (
                <button
                  key={optIdx}
                  onClick={() => handleSelect(optIdx)}
                  disabled={isLockedOnThisQuestion}
                  className={`
                    w-full text-left p-3.5 sm:p-4 border transition-all flex items-center gap-4 cursor-pointer select-none
                    ${
                      isSelected
                        ? 'border-2 border-[#00f3ff] bg-[#00f3ff]/20 text-white shadow-[0_0_12px_rgba(0,243,255,0.4)] translate-x-0.5'
                        : isLockedOnThisQuestion
                        ? 'border-slate-800 bg-black/40 text-slate-500 opacity-60'
                        : 'border border-slate-800 bg-[#0e071f]/80 text-slate-300 hover:border-cyan-500/50 hover:bg-[#140b2b]'
                    }
                  `}
                >
                  <span
                    className={`font-arcade text-sm mr-2 w-5 inline-block ${
                      isSelected ? 'text-[#00f3ff] font-bold' : 'text-cyan-400/80'
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="font-sans text-sm sm:text-base leading-snug">
                    {optText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Navigation Controls: Nodes, Progress, Skip */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 sm:gap-4 max-w-2xl mx-auto w-full">
            <button
              disabled={true}
              className="px-4 py-2 border border-slate-800 bg-black/40 text-slate-600 font-arcade text-xs disabled:opacity-30 disabled:cursor-not-allowed select-none"
            >
              ◄ PREV
            </button>

            {/* Numbered Node Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const isAnswered = participantState.selectedAnswers[q.id] !== undefined;

                return (
                  <div
                    key={q.id}
                    className={`
                      w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center font-arcade text-xs select-none border-2
                      ${
                        isCurrent
                          ? 'border-[#ffe600] bg-[#ffe600]/15 text-[#ffe600] box-glow-yellow scale-105'
                          : isAnswered
                          ? 'border-[#00ff66]/70 bg-[#00ff66]/10 text-[#00ff66]'
                          : 'border-slate-800 bg-black/50 text-slate-500'
                      }
                    `}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleManualNext}
              className="px-4 py-2 border-2 border-[#00f3ff] bg-[#00f3ff]/10 hover:bg-[#00f3ff]/25 text-[#00f3ff] font-arcade text-xs box-glow-cyan cursor-pointer select-none flex items-center gap-1"
            >
              NEXT ►
            </button>
          </div>

          {/* Progress / Status text */}
          <div className="text-center font-arcade text-[10px] sm:text-xs text-slate-400 tracking-wider">
            {answeredCount}/{questions.length} PROCESSED • RAPID-FIRE AUTO-ADVANCE
          </div>

          {/* Submit Stage Button */}
          <div className="flex justify-center pt-2">
            <button
              onClick={() => {
                cleanupStaleDeadlines();
                onSubmitStage('STAGE_2');
                playRetroSound('clear');
                onNavigate('/status');
              }}
              className="px-8 py-3.5 border-2 border-[#ff007f] bg-[#ff007f]/10 hover:bg-[#ff007f]/25 text-[#ff007f] box-glow-magenta font-arcade text-xs sm:text-sm tracking-widest uppercase cursor-pointer transition-all hover:scale-102 select-none"
            >
              GO — SUBMIT STAGE 2
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
