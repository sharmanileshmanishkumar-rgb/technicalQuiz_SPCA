import React, { useState, useEffect, useCallback } from 'react';
import { StageHeader } from '../components/StageHeader';
import { ConfirmModal } from '../components/ConfirmModal';
import { Code2 } from 'lucide-react';
import { ParticipantViewState } from '../types';
import { playRetroSound } from '../lib/audio';

interface Stage1Props {
  participantState: ParticipantViewState;
  onSelectOption: (questionId: string, optionIndex: number) => void;
  onSubmitStage: (stage: 'STAGE_1') => void;
  onNavigate: (route: string) => void;
  quizTitle?: string;
}

export const Stage1Screen: React.FC<Stage1Props> = ({
  participantState,
  onSelectOption,
  onSubmitStage,
  onNavigate,
  quizTitle,
}) => {
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  const questions = participantState.questions;
  const currentQ = questions[activeQuestionIndex] || questions[0];
  const selectedOption = currentQ ? participantState.selectedAnswers[currentQ.id] : undefined;

  const answeredCount = questions.filter(
    (q) => participantState.selectedAnswers[q.id] !== undefined
  ).length;

  const isSubmitted = !!participantState.submittedStages['STAGE_1'];

  // Handle keyboard shortcuts (1-4 / A-D for options; Arrow keys for navigation)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isConfirmModalOpen || isSubmitted) return;

      if (['1', '2', '3', '4'].includes(e.key) && currentQ) {
        const optIdx = parseInt(e.key, 10) - 1;
        onSelectOption(currentQ.id, optIdx);
        playRetroSound('select');
      } else if (['a', 'A', 'b', 'B', 'c', 'C', 'd', 'D'].includes(e.key) && currentQ) {
        const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3 };
        const optIdx = map[e.key.toLowerCase()];
        if (optIdx !== undefined) {
          onSelectOption(currentQ.id, optIdx);
          playRetroSound('select');
        }
      } else if (e.key === 'ArrowLeft') {
        setActiveQuestionIndex((prev) => Math.max(0, prev - 1));
        playRetroSound('select');
      } else if (e.key === 'ArrowRight') {
        setActiveQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1));
        playRetroSound('select');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentQ, isConfirmModalOpen, isSubmitted, onSelectOption, questions.length]);

  const handleConfirmSubmit = () => {
    setIsConfirmModalOpen(false);
    onSubmitStage('STAGE_1');
    playRetroSound('clear');
    onNavigate('/status');
  };

  const handleTimerExpire = useCallback(() => {
    if (!isSubmitted) {
      void onSubmitStage('STAGE_1');
      // Stay on STATUS while the operator closes/reviews the stage.
      onNavigate('/status');
    }
  }, [isSubmitted, onSubmitStage, onNavigate]);

  if (!currentQ) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <h2 className="font-arcade text-lg text-yellow-300">INITIALIZING STAGE 1 NODES...</h2>
      </div>
    );
  }

  return (
    <div id="stage-1-screen" className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex flex-col min-h-[90vh] justify-between pb-12 select-none">
      {/* Top Header: Logo, Stage Name, TIME LEFT */}
      <StageHeader
        quizTitle={quizTitle || "BYTE BLITZ '86"}
        stageTitle="STAGE 1"
        stageSubtitle="STAGE 1 — QUALIFIERS"
        deadline={participantState.serverStageDeadline}
        onExpire={handleTimerExpire}
        format="mmss"
        securityStrikes={participantState.securityStrikes || 0}
        isProctored={participantState.isProctoringActive}
        offset={participantState.serverTimeOffset}
      />

      <div className="space-y-6 sm:space-y-8 flex-1 flex flex-col justify-center">
        {/* Main Center Question Box (Glowing Cyan Border Box) */}
        <div className="w-full border-2 border-[#00f3ff] shadow-[0_0_16px_rgba(0,243,255,0.4),inset_0_0_16px_rgba(0,243,255,0.05)] bg-[#090417]/85 p-6 sm:p-8 space-y-6">
          {/* Question Counter */}
          <div className="font-arcade text-xs text-slate-400 tracking-widest uppercase">
            QUESTION {activeQuestionIndex + 1} / {questions.length}
          </div>

          {/* Question Prompt */}
          <h2 className="font-sans text-lg sm:text-xl font-normal text-slate-100 leading-relaxed">
            {currentQ.prompt}
          </h2>

          {/* Code Snippet if present */}
          {currentQ.codeSnippet && (
            <div className="bg-[#05030a] border border-cyan-900/80 p-4 rounded-none overflow-x-auto">
              <div className="flex items-center gap-2 text-xs font-arcade text-cyan-400 mb-2 border-b border-cyan-900/50 pb-1">
                <Code2 className="w-3.5 h-3.5" />
                MAINFRAME_SNIPPET
              </div>
              <pre className="font-mono text-xs sm:text-sm text-green-400 leading-relaxed">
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
                  onClick={() => {
                    onSelectOption(currentQ.id, optIdx);
                    playRetroSound('select');
                  }}
                  disabled={isSubmitted}
                  className={`
                    w-full text-left p-3.5 sm:p-4 border transition-all flex items-center gap-4 cursor-pointer select-none
                    ${
                      isSelected
                        ? 'border-2 border-[#00f3ff] bg-[#00f3ff]/20 text-white shadow-[0_0_12px_rgba(0,243,255,0.4)] translate-x-0.5'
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

        {/* Navigation Controls: PREV, Number Nodes, NEXT */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 sm:gap-4 max-w-2xl mx-auto w-full">
            {/* PREV Button */}
            <button
              onClick={() => {
                setActiveQuestionIndex((prev) => Math.max(0, prev - 1));
                playRetroSound('select');
              }}
              disabled={activeQuestionIndex === 0}
              className="px-4 py-2 border border-slate-700 bg-black/60 text-slate-400 font-arcade text-xs hover:border-slate-500 hover:text-slate-200 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed select-none"
            >
              ◄ PREV
            </button>

            {/* Numbered Node Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1">
              {questions.map((q, idx) => {
                const isCurrent = idx === activeQuestionIndex;
                const isAnswered = participantState.selectedAnswers[q.id] !== undefined;

                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      setActiveQuestionIndex(idx);
                      playRetroSound('select');
                    }}
                    className={`
                      w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center font-arcade text-xs transition-all cursor-pointer select-none border-2
                      ${
                        isCurrent
                          ? 'border-[#ffe600] bg-[#ffe600]/15 text-[#ffe600] box-glow-yellow scale-105'
                          : isAnswered
                          ? 'border-[#00ff66]/70 bg-[#00ff66]/10 text-[#00ff66]'
                          : 'border-slate-800 bg-black/50 text-slate-500 hover:border-slate-600'
                      }
                    `}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* NEXT Button */}
            <button
              onClick={() => {
                setActiveQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1));
                playRetroSound('select');
              }}
              disabled={activeQuestionIndex === questions.length - 1}
              className="px-4 py-2 border-2 border-[#00f3ff] bg-[#00f3ff]/10 hover:bg-[#00f3ff]/25 text-[#00f3ff] font-arcade text-xs box-glow-cyan cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed select-none flex items-center gap-1"
            >
              NEXT ►
            </button>
          </div>

          {/* Progress / Status text */}
          <div className="text-center font-arcade text-[10px] sm:text-xs text-slate-400 tracking-wider">
            {answeredCount}/{questions.length} ANSWERED • +10 CORRECT / 0 WRONG
          </div>

          {/* Big Pink/Magenta Submit Stage Button */}
          <div className="flex justify-center pt-2">
            <button
              onClick={() => setIsConfirmModalOpen(true)}
              className="px-8 py-3.5 border-2 border-[#ff007f] bg-[#ff007f]/10 hover:bg-[#ff007f]/25 text-[#ff007f] box-glow-magenta font-arcade text-xs sm:text-sm tracking-widest uppercase cursor-pointer transition-all hover:scale-102 select-none"
            >
              GO — SUBMIT STAGE
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        variant="magenta"
        title="SUBMIT STAGE 1"
        subtitle="FINAL QUALIFIER TRANSMISSION"
        description={
          <div className="space-y-2 font-tech">
            <p>
              You have answered <strong className="text-[#00ff66]">{answeredCount} of {questions.length}</strong> questions.
            </p>
            {answeredCount < questions.length && (
              <p className="text-yellow-400">
                ⚠️ WARNING: {questions.length - answeredCount} question(s) remain unanswered.
              </p>
            )}
            <p className="text-xs text-slate-400">
              Once submitted, your answers are evaluated for qualification into Stage 2.
            </p>
          </div>
        }
        confirmText="CONFIRM & SUBMIT"
        cancelText="RETURN TO TEST"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setIsConfirmModalOpen(false)}
      />
    </div>
  );
};
