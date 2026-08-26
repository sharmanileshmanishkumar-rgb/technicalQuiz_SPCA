import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SecurityViolationType } from '../types';
import { playRetroSound } from '../lib/audio';
import { ShieldAlert, Maximize2, AlertOctagon } from 'lucide-react';

interface ProctoringGuardProps {
  isActive: boolean;
  participantId: string;
  stageName: string;
  onViolation: (type: SecurityViolationType, message: string) => void;
  enforceFullscreen?: boolean;
  detectTabSwitch?: boolean;
  detectWindowBlur?: boolean;
  maxStrikes?: number;
  currentStrikes?: number;
}

export const ProctoringGuard: React.FC<ProctoringGuardProps> = ({
  isActive,
  participantId,
  stageName,
  onViolation,
  enforceFullscreen = true,
  detectTabSwitch = true,
  detectWindowBlur = true,
  maxStrikes = 3,
  currentStrikes = 0,
}) => {
  const [activeViolation, setActiveViolation] = useState<{
    type: SecurityViolationType;
    message: string;
    strikes: number;
  } | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(true);
  const [showFullscreenPrompt, setShowFullscreenPrompt] = useState(false);
  const lastViolationTimeRef = useRef<number>(0);

  // Check fullscreen state
  const checkFullscreen = useCallback(() => {
    return !!(
      document.fullscreenElement ||
      (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement ||
      (document as unknown as { mozFullScreenElement?: Element }).mozFullScreenElement ||
      (document as unknown as { msFullscreenElement?: Element }).msFullscreenElement
    );
  }, []);

  const requestFullscreen = async () => {
    try {
      const docEl = document.documentElement as unknown as {
        requestFullscreen?: () => Promise<void>;
        webkitRequestFullscreen?: () => Promise<void>;
        mozRequestFullScreen?: () => Promise<void>;
        msRequestFullscreen?: () => Promise<void>;
      };
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      } else if (docEl.mozRequestFullScreen) {
        await docEl.mozRequestFullScreen();
      }
      setIsFullscreen(true);
      setShowFullscreenPrompt(false);
      setActiveViolation(null);
      playRetroSound('select');
    } catch (e) {
      // In iframes or browser restrictions, handle gracefully
      console.warn('Fullscreen request blocked or in iframe:', e);
      setIsFullscreen(true);
      setShowFullscreenPrompt(false);
      setActiveViolation(null);
    }
  };

  const handleTriggerViolation = useCallback(
    (type: SecurityViolationType, msg: string) => {
      if (!isActive) return;

      const now = Date.now();
      // Throttle rapid repeated triggers within 1.5s
      if (now - lastViolationTimeRef.current < 1500) return;
      lastViolationTimeRef.current = now;

      const newStrikes = currentStrikes + 1;
      playRetroSound('error');

      setActiveViolation({
        type,
        message: msg,
        strikes: newStrikes,
      });

      onViolation(type, msg);
    },
    [isActive, currentStrikes, onViolation]
  );

  // 1. Tab Switching Detection
  useEffect(() => {
    if (!isActive || !detectTabSwitch) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleTriggerViolation(
          'TAB_SWITCH',
          `Tab switch detected: Participant navigated away from ${stageName}.`
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isActive, detectTabSwitch, stageName, handleTriggerViolation]);

  // 2. Window Losing Focus Detection
  useEffect(() => {
    if (!isActive || !detectWindowBlur) return;

    let blurTimeout: ReturnType<typeof setTimeout> | null = null;

    const handleBlur = () => {
      // Small debounce to avoid immediate click-focus glitches
      blurTimeout = setTimeout(() => {
        if (!document.hasFocus() && !document.hidden) {
          handleTriggerViolation(
            'WINDOW_BLUR',
            `Window focus lost: Participant clicked outside quiz application or switched windows.`
          );
        }
      }, 300);
    };

    const handleFocus = () => {
      if (blurTimeout) clearTimeout(blurTimeout);
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      if (blurTimeout) clearTimeout(blurTimeout);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isActive, detectWindowBlur, handleTriggerViolation]);

  // 3. Fullscreen Exit Detection
  useEffect(() => {
    if (!isActive || !enforceFullscreen) return;

    const handleFullscreenChange = () => {
      const isFs = checkFullscreen();
      setIsFullscreen(isFs);

      if (!isFs) {
        handleTriggerViolation(
          'FULLSCREEN_EXIT',
          `Full-screen exited: Participant left dedicated secure testing viewport.`
        );
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
    };
  }, [isActive, enforceFullscreen, checkFullscreen, handleTriggerViolation]);

  // If stage just became active, prompt for fullscreen if not currently active
  useEffect(() => {
    if (isActive && enforceFullscreen) {
      const isFs = checkFullscreen();
      if (!isFs) {
        // Can offer initial entrance
        setShowFullscreenPrompt(true);
      }
    }
  }, [isActive, enforceFullscreen, checkFullscreen]);

  if (!isActive) return null;

  return (
    <>
      {/* Live Proctoring HUD Indicator in Bottom Left */}
      <div className="fixed bottom-3 left-3 z-40 flex items-center gap-2 bg-[#0d071d]/90 border border-slate-700/80 px-2.5 py-1 rounded shadow-lg backdrop-blur text-[10px] font-tech text-slate-300 pointer-events-none select-none">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
        <span className="font-arcade text-[#00f3ff]">PROCTOR ACTIVE</span>
        <span className="text-slate-500">|</span>
        <span>
          STRIKES:{' '}
          <strong className={currentStrikes > 0 ? 'text-red-400 font-bold' : 'text-emerald-400'}>
            {currentStrikes}/{maxStrikes}
          </strong>
        </span>
      </div>

      {/* Initial Fullscreen Activation Prompt */}
      {showFullscreenPrompt && !activeViolation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in select-none">
          <div className="max-w-md w-full border-2 border-cyan-400 bg-[#090417] p-6 text-center space-y-4 shadow-[0_0_30px_rgba(0,243,255,0.3)]">
            <div className="w-12 h-12 rounded-full border border-cyan-400/50 bg-cyan-950/40 mx-auto flex items-center justify-center text-cyan-300">
              <Maximize2 className="w-6 h-6 animate-pulse" />
            </div>
            <h3 className="font-arcade text-base text-cyan-300 text-glow-cyan tracking-wider uppercase font-bold">
              SECURE ARENA PROTOCOL
            </h3>
            <p className="font-sans text-xs text-slate-300 leading-relaxed">
              This stage requires <strong>Full-Screen Mode</strong>. Tab switching, window minimization,
              and losing window focus are monitored in real time by the operator desk.
            </p>
            <button
              onClick={requestFullscreen}
              className="w-full py-3 px-4 bg-cyan-400 hover:bg-cyan-300 text-black font-arcade text-xs font-bold tracking-widest uppercase transition-all shadow-[0_0_15px_#00f3ff] cursor-pointer"
            >
              ENTER FULL-SCREEN & BEGIN
            </button>
          </div>
        </div>
      )}

      {/* Retro Warning Modal Overlay on Security Infraction */}
      {activeViolation && (
        <div
          id="proctoring-violation-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-red-950/85 backdrop-blur-lg animate-in fade-in select-none"
        >
          <div className="max-w-lg w-full border-2 border-[#ff3344] bg-[#0c0410] p-6 sm:p-8 text-center space-y-5 shadow-[0_0_40px_rgba(255,51,68,0.6)]">
            {/* Warning Icon with Pulsing Halo */}
            <div className="w-14 h-14 rounded-full border-2 border-[#ff3344] bg-red-950/50 mx-auto flex items-center justify-center text-[#ff3344] shadow-[0_0_20px_#ff3344]">
              <ShieldAlert className="w-8 h-8 animate-bounce" />
            </div>

            {/* Title */}
            <div>
              <h2 className="font-arcade text-xl sm:text-2xl text-[#ff3344] text-glow-red tracking-widest uppercase font-bold">
                {activeViolation.strikes >= maxStrikes ? 'SECURITY DISQUALIFICATION' : 'SECURITY INFRACTION'}
              </h2>
              <div className="font-arcade text-xs sm:text-sm text-yellow-300 tracking-wider uppercase mt-1 font-bold">
                {activeViolation.strikes >= maxStrikes
                  ? 'MAXIMUM SECURITY STRIKES REACHED'
                  : (activeViolation.type === 'TAB_SWITCH' && 'TAB SWITCHING DETECTED') ||
                    (activeViolation.type === 'WINDOW_BLUR' && 'WINDOW FOCUS LOST') ||
                    (activeViolation.type === 'FULLSCREEN_EXIT' && 'FULL-SCREEN VIEWPORT EXITED')}
              </div>
            </div>

            {/* Violation Details */}
            <div className="bg-red-950/30 border border-red-900/60 p-4 text-xs font-sans text-slate-300 space-y-2">
              <p className="leading-relaxed">
                {activeViolation.message}
              </p>
              <div className="flex items-center justify-center gap-2 font-arcade text-xs text-red-300 pt-1">
                <AlertOctagon className="w-4 h-4" />
                <span>
                  STRIKE <strong className="text-white text-sm">{activeViolation.strikes}</strong> OF {maxStrikes} LOGGED TO OPERATOR TERMINAL
                </span>
              </div>
            </div>

            <p className="font-sans text-[11px] text-slate-400">
              {activeViolation.strikes >= maxStrikes
                ? 'Your tournament run has been terminated due to repeated anti-cheat infractions.'
                : 'Please maintain your attention strictly within the active quiz terminal. Repeated strikes will result in immediate disqualification.'}
            </p>

            {/* Re-enter or Disqualification Acknowledge Button */}
            {activeViolation.strikes >= maxStrikes ? (
              <button
                onClick={() => {
                  setActiveViolation(null);
                }}
                className="w-full py-3.5 px-4 bg-[#ff3344] hover:bg-red-500 text-white font-arcade text-xs font-bold tracking-widest uppercase transition-all shadow-[0_0_20px_rgba(255,51,68,0.8)] cursor-pointer"
              >
                PROCEED TO STATUS SCREEN
              </button>
            ) : (
              <button
                onClick={() => {
                  requestFullscreen();
                  setActiveViolation(null);
                }}
                className="w-full py-3.5 px-4 bg-[#ff3344] hover:bg-red-500 text-white font-arcade text-xs font-bold tracking-widest uppercase transition-all shadow-[0_0_20px_rgba(255,51,68,0.8)] cursor-pointer"
              >
                RETURN TO ARENA & RE-ENTER FULL SCREEN
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};
