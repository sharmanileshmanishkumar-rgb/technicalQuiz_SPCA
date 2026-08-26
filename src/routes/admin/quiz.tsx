import React, { useState } from 'react';
import { ArcadeCard } from '../../components/ArcadeCard';
import { ArcadeButton } from '../../components/ArcadeButton';
import {
  RefreshCw,
  Save,
  Lock,
  Unlock,
  KeyRound,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  Shuffle,
  Maximize2,
  Layers
} from 'lucide-react';
import { AdminQuizState, ProctoringConfig } from '../../types';
import { playRetroSound } from '../../lib/audio';

interface AdminQuizProps {
  adminState: AdminQuizState;
  onUpdateQuizInfo: (name: string, code: string, maxP: number, locked: boolean) => void;
  onUpdateProctoringConfig?: (config: Partial<ProctoringConfig>) => void;
  onNavigate: (route: string) => void;
}

export const AdminQuizScreen: React.FC<AdminQuizProps> = ({
  adminState,
  onUpdateQuizInfo,
  onUpdateProctoringConfig,
  onNavigate,
}) => {
  const [quizName, setQuizName] = useState(adminState.quizName);
  const [roomCode, setRoomCode] = useState(adminState.roomCode);
  const [maxParticipants, setMaxParticipants] = useState(adminState.maxParticipants);
  const [isLocked, setIsLocked] = useState(adminState.isLocked);

  // Proctoring state
  const [enforceFullscreen, setEnforceFullscreen] = useState(
    adminState.proctoringConfig?.enforceFullscreen !== false
  );
  const [detectTabSwitch, setDetectTabSwitch] = useState(
    adminState.proctoringConfig?.detectTabSwitch !== false
  );
  const [detectWindowBlur, setDetectWindowBlur] = useState(
    adminState.proctoringConfig?.detectWindowBlur !== false
  );
  const [randomizeQuestions, setRandomizeQuestions] = useState(
    adminState.proctoringConfig?.randomizeQuestionsPerTeam !== false
  );
  const [maxStrikes, setMaxStrikes] = useState(
    adminState.proctoringConfig?.maxStrikes || 3
  );

  const [savedSuccess, setSavedSuccess] = useState(false);

  const generateNewRoomCode = () => {
    const prefixes = ['ARCADE', 'NEON', 'CYBER', 'PIXEL', 'RETRO', 'MATRIX', 'TURBO', 'VECTOR'];
    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomNum = Math.floor(10 + Math.random() * 90);
    const newCode = `${randomPrefix}-${randomNum}`;
    setRoomCode(newCode);
    playRetroSound('select');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateQuizInfo(quizName, roomCode, maxParticipants, isLocked);
    if (onUpdateProctoringConfig) {
      onUpdateProctoringConfig({
        enforceFullscreen,
        detectTabSwitch,
        detectWindowBlur,
        randomizeQuestionsPerTeam: randomizeQuestions,
        maxStrikes,
      });
    }
    setSavedSuccess(true);
    playRetroSound('powerup');
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div id="admin-quiz-setup" className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6 pb-16">
      <ArcadeCard
        accent="cyan"
        title="QUIZ CREATION & ROOM PARAMETERS"
        subtitle="MASTER TOURNAMENT CONFIGURATION"
      >
        <form onSubmit={handleSave} className="space-y-6">
          {/* Quiz Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="quiz-title-input"
              className="font-arcade text-xs text-cyan-300 flex items-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#00f3ff]" />
              EVENT TITLE
            </label>
            <input
              id="quiz-title-input"
              type="text"
              value={quizName}
              onChange={(e) => setQuizName(e.target.value)}
              placeholder="RETRO TECH ARCADE 2026"
              className="w-full bg-black/80 border-2 border-cyan-500/70 focus:border-[#00f3ff] focus:outline-none text-[#00f3ff] font-arcade text-sm sm:text-base px-4 py-3 uppercase"
              required
            />
          </div>

          {/* Room Code with Generator */}
          <div className="space-y-1.5">
            <label
              htmlFor="room-code-config-input"
              className="font-arcade text-xs text-cyan-300 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5 text-[#ffe600]" />
                ROOM CODE (PARTICIPANT ENTRY KEY)
              </span>
              <button
                type="button"
                onClick={generateNewRoomCode}
                className="font-tech text-xs text-yellow-300 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                AUTO-GENERATE CODE
              </button>
            </label>
            <div className="flex gap-2">
              <input
                id="room-code-config-input"
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="ARCADE-88"
                maxLength={12}
                className="flex-1 bg-black/80 border-2 border-yellow-500/70 focus:border-[#ffe600] focus:outline-none text-[#ffe600] font-arcade text-sm sm:text-base px-4 py-3 uppercase tracking-widest"
                required
              />
              <ArcadeButton
                variant="yellow"
                size="md"
                type="button"
                onClick={generateNewRoomCode}
                title="Randomize Code"
              >
                REROLL
              </ArcadeButton>
            </div>
          </div>

          {/* Participant Limit & Room Lock */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label
                htmlFor="max-participants-input"
                className="font-arcade text-xs text-cyan-300"
              >
                MAX PARTICIPANT LIMIT
              </label>
              <input
                id="max-participants-input"
                type="number"
                min={2}
                max={256}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(parseInt(e.target.value, 10) || 64)}
                className="w-full bg-black/80 border-2 border-slate-700 focus:border-[#00f3ff] focus:outline-none text-white font-arcade text-sm px-4 py-2.5"
                required
              />
              <span className="font-tech text-xs text-slate-400">
                Recommended cap: 64 simultaneous players per cabinet cluster
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="font-arcade text-xs text-cyan-300">
                CABINET ENTRANCE LOCK
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsLocked(!isLocked);
                  playRetroSound('select');
                }}
                className={`
                  w-full p-2.5 border-2 flex items-center justify-center gap-2 font-arcade text-xs cursor-pointer transition-all
                  ${
                    isLocked
                      ? 'bg-[#ff007f]/20 border-[#ff007f] text-[#ff007f] box-glow-magenta'
                      : 'bg-[#00ff66]/15 border-[#00ff66] text-[#00ff66]'
                  }
                `}
              >
                {isLocked ? (
                  <>
                    <Lock className="w-4 h-4" />
                    LOCKED (NEW ENTRANTS BLOCKED)
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4" />
                    OPEN (NEW ENTRANTS PERMITTED)
                  </>
                )}
              </button>
              <span className="font-tech text-xs text-slate-400">
                Toggle to prevent late joiners once tournament begins
              </span>
            </div>
          </div>

          {/* ANTI-CHEAT & PROCTORING CONFIGURATION SECTION */}
          <div className="pt-4 border-t border-cyan-900/60 space-y-4">
            <div className="flex items-center gap-2 font-arcade text-sm text-[#ff007f]">
              <ShieldAlert className="w-4 h-4" />
              <span>ANTI-CHEAT & PROCTORING PROTOCOLS</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Randomize Questions For Each Team */}
              <div className="p-3.5 bg-black/60 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-arcade text-xs text-yellow-300 flex items-center gap-1.5">
                    <Shuffle className="w-3.5 h-3.5" />
                    RANDOMIZE QUESTIONS
                  </span>
                  <input
                    type="checkbox"
                    checked={randomizeQuestions}
                    onChange={(e) => setRandomizeQuestions(e.target.checked)}
                    className="accent-[#00f3ff] w-4 h-4 cursor-pointer"
                  />
                </div>
                <p className="font-sans text-xs text-slate-400">
                  Each team/participant receives a unique pseudo-random question sequence to prevent shoulder surfing.
                </p>
              </div>

              {/* Fullscreen Enforced */}
              <div className="p-3.5 bg-black/60 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-arcade text-xs text-cyan-300 flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5" />
                    ENFORCE FULL SCREEN
                  </span>
                  <input
                    type="checkbox"
                    checked={enforceFullscreen}
                    onChange={(e) => setEnforceFullscreen(e.target.checked)}
                    className="accent-[#00f3ff] w-4 h-4 cursor-pointer"
                  />
                </div>
                <p className="font-sans text-xs text-slate-400">
                  Prompts participants to enter full screen and logs a violation if they exit.
                </p>
              </div>

              {/* Tab Switching Detection */}
              <div className="p-3.5 bg-black/60 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-arcade text-xs text-red-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    DETECT TAB SWITCHING
                  </span>
                  <input
                    type="checkbox"
                    checked={detectTabSwitch}
                    onChange={(e) => setDetectTabSwitch(e.target.checked)}
                    className="accent-[#ff007f] w-4 h-4 cursor-pointer"
                  />
                </div>
                <p className="font-sans text-xs text-slate-400">
                  Monitors browser visibility state and flags any attempt to navigate to another tab.
                </p>
              </div>

              {/* Window Focus Loss Detection */}
              <div className="p-3.5 bg-black/60 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-arcade text-xs text-red-400 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    DETECT WINDOW BLUR
                  </span>
                  <input
                    type="checkbox"
                    checked={detectWindowBlur}
                    onChange={(e) => setDetectWindowBlur(e.target.checked)}
                    className="accent-[#ff007f] w-4 h-4 cursor-pointer"
                  />
                </div>
                <p className="font-sans text-xs text-slate-400">
                  Detects clicking out of window, multi-monitor window switching, or application switching.
                </p>
              </div>
            </div>

            {/* Max Strikes Config */}
            <div className="p-3.5 bg-black/60 border border-slate-800 flex items-center justify-between gap-4">
              <div>
                <span className="font-arcade text-xs text-slate-200 block">
                  MAX SECURITY STRIKES BEFORE DISQUALIFICATION ALERT
                </span>
                <span className="font-sans text-xs text-slate-400">
                  Number of infractions logged before highlighting in red on Operator live terminal.
                </span>
              </div>
              <select
                value={maxStrikes}
                onChange={(e) => setMaxStrikes(parseInt(e.target.value, 10))}
                className="bg-black border-2 border-slate-700 text-yellow-300 font-arcade text-xs px-3 py-1.5 focus:border-cyan-400"
              >
                <option value={1}>1 STRIKE</option>
                <option value={2}>2 STRIKES</option>
                <option value={3}>3 STRIKES (DEFAULT)</option>
                <option value={5}>5 STRIKES</option>
              </select>
            </div>
          </div>

          {savedSuccess && (
            <div className="p-3 bg-green-950/80 border-2 border-[#00ff66] text-[#00ff66] font-tech text-xs sm:text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>CONFIGURATION & PROCTORING PROTOCOLS COMMITTED TO RETRO MAINFRAME</span>
            </div>
          )}

          <div className="pt-4 flex justify-end">
            <ArcadeButton variant="cyan" size="lg" type="submit" sound="powerup">
              <Save className="w-4 h-4 mr-2" />
              SAVE ARENA SETTINGS
            </ArcadeButton>
          </div>
        </form>
      </ArcadeCard>
    </div>
  );
};
