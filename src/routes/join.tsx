import React, { useState } from 'react';

import { ArcadeButton } from '../components/ArcadeButton';
import { ArcadeCard } from '../components/ArcadeCard';
import { CommunityLogo } from '../components/CommunityLogo';

import {
  Play,
  Sparkles,
  KeyRound,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

import { playRetroSound } from '../lib/audio';
import { registerParticipant } from '../lib/supabase';

interface JoinRouteProps {
  onJoin: (
    roomCode: string,
    id: string,
    name: string
  ) => void | Promise<void>;

  onNavigate: (route: string) => void;

  currentRoomCode: string;

  isLocked: boolean;

  currentStage: string;
}

export const JoinScreen: React.FC<JoinRouteProps> = ({
  onJoin,
  onNavigate,
  currentRoomCode,
  isLocked,
  currentStage,
}) => {
  const [roomCode, setRoomCode] = useState(
    currentRoomCode || 'ARCADE-88'
  );

  const [participantId, setParticipantId] = useState('');
  const [teamName, setTeamName] = useState('');

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const [isSuccess, setIsSuccess] =
    useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);


  // ============================================================
  // SUBMIT
  // ============================================================

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (isSubmitting) {
      return;
    }

    setErrorMessage(null);

    const cleanCode =
      roomCode
        .trim()
        .toUpperCase();

    const cleanParticipantId = participantId.trim().toUpperCase();
    const cleanTeamName = teamName.trim().toUpperCase();


    // ==========================================================
    // VALIDATION
    // ==========================================================

    if (!cleanCode) {
      setErrorMessage(
        'ERROR: PLEASE ENTER ROOM CODE'
      );

      playRetroSound('error');

      return;
    }


    if (!cleanParticipantId) {
      setErrorMessage('ERROR: PARTICIPANT ID IS REQUIRED');
      playRetroSound('error');
      return;
    }

    if (!cleanTeamName) {
      setErrorMessage('ERROR: PARTICIPANT NAME IS REQUIRED');
      playRetroSound('error');
      return;
    }


    if (
      cleanCode !==
      currentRoomCode
        .trim()
        .toUpperCase()
    ) {
      setErrorMessage(
        `INVALID ROOM CODE [${cleanCode}]. HOST ROOM IS '${currentRoomCode}'`
      );

      playRetroSound('error');

      return;
    }


    if (isLocked) {
      setErrorMessage(
        'CABINET LOCKED: OPERATOR HAS SEALED REGISTRATION'
      );

      playRetroSound('error');

      return;
    }


    // ==========================================================
    // START REGISTRATION
    // ==========================================================

    try {
      await Promise.resolve(
        onJoin(
          cleanCode,
          cleanParticipantId,
          cleanTeamName
        )
      );

      setIsSuccess(true);
      playRetroSound('coin');

      onNavigate('/waiting');
    } catch (err: unknown) {

      console.error(
        'JOIN / REGISTRATION ERROR:',
        err
      );


      const msg =
        err instanceof Error
          ? err.message
          : 'FAILED TO CONNECT TO CABINET';


      setErrorMessage(msg);

      setIsSuccess(false);

      playRetroSound('error');

    } finally {

      setIsSubmitting(false);

    }
  };


  // ============================================================
  // UI
  // ============================================================

  return (
    <div
      id="join-screen-container"
      className="min-h-[85vh] flex flex-col items-center justify-center p-4 py-8 max-w-xl mx-auto"
    >

      {/* COMMUNITY LOGO */}

      <div className="mb-6 text-center">

        <CommunityLogo
          size="lg"
          title="SPCA"
          subtitle="TECHQUIZ // 2026"
        />

      </div>


      <div className="w-full">

        <ArcadeCard
          accent="cyan"
          title="ENTER ARENA"
          subtitle="PARTICIPANT TERMINAL // PLAYER REGISTRATION"
          headerRight={
            <div className="flex items-center gap-1 text-[10px] font-arcade text-yellow-300">

              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-ping" />

              COIN READY

            </div>
          }
        >

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            {/* =================================================
                ROOM CODE
            ================================================= */}

            <div className="space-y-1.5">

              <label
                htmlFor="room-code-input"
                className="font-arcade text-xs text-cyan-300 flex items-center gap-2"
              >

                <KeyRound className="w-3.5 h-3.5 text-[#00f3ff]" />

                1. ROOM CODE

              </label>


              <input
                id="room-code-input"
                type="text"
                value={roomCode}
                onChange={(e) =>
                  setRoomCode(
                    e.target.value.toUpperCase()
                  )
                }
                placeholder="E.G. ARCADE-88"
                maxLength={12}
                disabled={isSubmitting}
                className="w-full bg-black/70 border-2 border-cyan-500/70 focus:border-[#00f3ff] focus:outline-none focus:ring-2 focus:ring-[#00f3ff]/40 text-[#00f3ff] font-arcade text-sm sm:text-base px-4 py-3 tracking-widest uppercase transition-all disabled:opacity-50"
                required
              />


              <span className="font-tech text-xs text-slate-400">

                Active host room:{' '}

                <strong className="text-yellow-300">
                  {currentRoomCode}
                </strong>

              </span>

            </div>


            {/* =================================================
                PARTICIPANT ID
            ================================================= */}
            <div className="space-y-1.5">
              <label htmlFor="participant-id-input" className="font-arcade text-xs text-cyan-300 flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5 text-[#00f3ff]" />
                2. PARTICIPANT ID
              </label>
              <input
                id="participant-id-input"
                type="text"
                value={participantId}
                onChange={(e) => setParticipantId(e.target.value.toUpperCase())}
                placeholder="E.G. P-001"
                maxLength={24}
                disabled={isSubmitting}
                className="w-full bg-black/70 border-2 border-slate-700 focus:border-[#00f3ff] focus:outline-none text-cyan-300 font-tech font-bold text-base px-4 py-3 uppercase transition-all disabled:opacity-50"
                required
              />
            </div>

            {/* =================================================
                PARTICIPANT NAME
            ================================================= */}

            <div className="space-y-1.5">

              <label
                htmlFor="team-name-input"
                className="font-arcade text-xs text-cyan-300 flex items-center gap-2"
              >

                <Sparkles className="w-3.5 h-3.5 text-[#ffe600]" />

                3. PARTICIPANT NAME

              </label>


              <input
                id="team-name-input"
                type="text"
                value={teamName}
                onChange={(e) =>
                  setTeamName(
                    e.target.value.toUpperCase()
                  )
                }
                placeholder="ENTER YOUR NAME"
                maxLength={30}
                disabled={isSubmitting}
                className="w-full bg-black/70 border-2 border-slate-700 focus:border-[#00f3ff] focus:outline-none text-yellow-300 font-tech font-bold text-base px-4 py-3 uppercase transition-all disabled:opacity-50"
                required
              />


              <span className="font-tech text-xs text-slate-400">

                Enter your participant name manually.

              </span>

            </div>


            {/* =================================================
                ERROR
            ================================================= */}

            {errorMessage && (

              <div className="p-3 bg-red-950/80 border-2 border-[#ff3344] text-[#ff3344] font-tech text-xs sm:text-sm font-bold flex items-center gap-2 animate-shake">

                <AlertCircle className="w-4 h-4 shrink-0" />

                <span>
                  {errorMessage}
                </span>

              </div>

            )}


            {/* =================================================
                SUCCESS
            ================================================= */}

            {isSuccess && (

              <div className="p-3 bg-green-950/80 border-2 border-[#00ff66] text-[#00ff66] font-tech text-xs sm:text-sm font-bold flex items-center gap-2">

                <CheckCircle2 className="w-4 h-4 shrink-0" />

                <span>
                  TEAM REGISTERED // ENTERING WAITING ROOM...
                </span>

              </div>

            )}


            {/* =================================================
                START BUTTON
            ================================================= */}

            <div className="pt-3">

              <ArcadeButton
                variant="cyan"
                size="lg"
                fullWidth
                type="submit"
                sound="coin"
                disabled={isSubmitting}
              >

                <Play className="w-5 h-5 fill-current" />

                {isSubmitting
                  ? 'CONNECTING TO ARENA...'
                  : 'PRESS 1P START (ENTER)'}

              </ArcadeButton>

            </div>

          </form>

        </ArcadeCard>

      </div>

    </div>
  );
};
