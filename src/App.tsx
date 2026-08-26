/**
 * @license
 * Retro Arcade Quiz Arena — Participant + Admin Frontend
 * Theme: Geometric Balance
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useQuizChannel } from './lib/quiz-state';
import { supabase } from './lib/supabase';

import { HudBar } from './components/HudBar';
import { AdminNav } from './components/AdminNav';
import { ScanlineOverlay } from './components/ScanlineOverlay';
import { ConnectionLostOverlay } from './components/ConnectionLostOverlay';
import { ProctoringGuard } from './components/ProctoringGuard';

// Participant Route Screens
import { JoinScreen } from './routes/join';
import { WaitingScreen } from './routes/waiting';
import { Stage1Screen } from './routes/stage1';
import { Stage2Screen } from './routes/stage2';
import { Stage3Screen } from './routes/stage3';
import { StatusScreen } from './routes/status';

// Admin Route Screens
import { AdminLoginScreen } from './routes/admin/login';
import { AdminDashboardScreen } from './routes/admin/dashboard';
import { AdminLiveScreen } from './routes/admin/live';
import { AdminQuizScreen } from './routes/admin/quiz';
import { AdminStagesScreen } from './routes/admin/stages';
import { AdminQuestionsScreen } from './routes/admin/questions';
import { AdminParticipantsScreen } from './routes/admin/participants';
import { AdminResultsScreen } from './routes/admin/results';
import { AdminWinnersScreen } from './routes/admin/winners';
import { AdminInspectScreen } from './routes/admin/inspect';

import { StageId } from './types';

import {
  getRedirectForPath,
  deriveParticipantRoute,
  resolveLocationPath,
  normalizeAppPath,
  KNOWN_APP_PATHS,
  isKnownAppPath,
} from './lib/routeGuards';

import { LandingScreen } from './routes/landing';
import { testSupabaseConnection } from './lib/supabase-test';


export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const hash = window.location.hash.replace(/^#/, '');
      if (hash) return hash;
    }
    return '/';
  });

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const {
    adminState,
    participantState,
    participantId,
    simulatedDisconnect,
    startStage,
    endStage,
    joinParticipant,
    selectOption,
    submitStage,
    reportSecurityViolation,
    updateProctoringConfig,
    updateQuizInfo,
    updateStageConfig,
    updateQuestionsList,
    resetAllState,
    toggleSimulatedDisconnect,
    quizHydrated,
  } = useQuizChannel(currentPath.startsWith('/admin'));


  const [scanlinesEnabled, setScanlinesEnabled] = useState<boolean>(true);

  const pendingAdminPathRef = useRef<string | null>(null);

  const navigateTo = useCallback((path: string) => {
    const clean = normalizeAppPath(path) || '/join';

    setCurrentPath((prev) => (prev === clean ? prev : clean));

    if (typeof window !== 'undefined') {
      const desiredHash = `#${clean}`;

      if (window.location.hash !== desiredHash) {
        window.location.hash = clean;
      }

      if (window.location.pathname !== '/') {
        window.history.replaceState(null, '', `/${desiredHash}`);
      }

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    }
  }, []);

  /*
   * Supabase connection test
   */
  useEffect(() => {
    testSupabaseConnection();
  }, []);

  /*
   * Restore admin authentication from Supabase.
   *
   * IMPORTANT:
   * Do not use localStorage as the source of truth for admin authentication.
   * Supabase session is the source of truth.
   */
  useEffect(() => {
  let mounted = true;

  const loadSession = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!mounted) {
      return;
    }

    setIsAdminLoggedIn(Boolean(session?.user));
    setAuthLoading(false);
  };

  loadSession();

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(
    (_event, session) => {
      if (!mounted) {
        return;
      }

      setIsAdminLoggedIn(Boolean(session?.user));
      setAuthLoading(false);
    }
  );

  return () => {
    mounted = false;
    subscription.unsubscribe();
  };
}, []);

  /*
   * Keep URL state synchronized with browser navigation.
   */
  useEffect(() => {
    const syncFromLocation = () => {
      const next = resolveLocationPath();

      setCurrentPath((prev) =>
        prev === next ? prev : next
      );
    };

    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);

    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  /*
   * Admin logout.
   */
  const handleAdminLogout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Admin logout failed:', error);
    }

    setIsAdminLoggedIn(false);
    pendingAdminPathRef.current = null;

    navigateTo('/admin/login');
  }, [navigateTo]);

  /*
   * Admin login success.
   *
   * Supabase has already authenticated the user.
   * We only update the UI state here.
   */
  const handleAdminLoginSuccess = useCallback(() => {
    setIsAdminLoggedIn(true);

    const destination =
      pendingAdminPathRef.current || '/admin';

    pendingAdminPathRef.current = null;

    navigateTo(destination);
  }, [navigateTo]);

  const isAdminRoute = currentPath.startsWith('/admin');

  /*
   * Route protection and participant redirects.
   */
  useEffect(() => {
    if (authLoading) {
    return;
  }
    if (isAdminRoute) {
      /*
       * User is trying to access an admin page without
       * a valid Supabase admin session.
       */
      if (
        !isAdminLoggedIn &&
        currentPath !== '/admin/login'
      ) {
        if (isKnownAppPath(currentPath)) {
          pendingAdminPathRef.current = currentPath;
        }

        navigateTo('/admin/login');
        return;
      }

      /*
       * Already logged in but currently on login page.
       */
      if (
        isAdminLoggedIn &&
        currentPath === '/admin/login'
      ) {
        const destination =
          pendingAdminPathRef.current || '/admin';

        pendingAdminPathRef.current = null;

        navigateTo(destination);
        return;
      }

      /*
       * Invalid admin path.
       */
      if (
        isAdminLoggedIn &&
        !isKnownAppPath(currentPath)
      ) {
        navigateTo('/admin');
      }

      return;
    }

    /*
     * Participant route protection.
     * Do not make a routing decision until Supabase has hydrated the room.
     * This removes the /status <-> /stage flicker caused by the default lobby
     * state racing the database state.
     */
    if (!quizHydrated) {
      return;
    }

    const redirectPath = getRedirectForPath(
      currentPath,
      participantState
    );

    if (
      redirectPath &&
      redirectPath !== currentPath
    ) {
      navigateTo(redirectPath);
    }
  }, [
    currentPath,
    participantState,
    isAdminRoute,
    isAdminLoggedIn,
    navigateTo,
    quizHydrated,
  ]);

  const isAnsweringScreen =
    currentPath === '/stage-1' ||
    currentPath === '/stage-2' ||
    currentPath === '/stage-3';

  return (
    <div
      id="retro-arcade-app"
      className="min-h-screen bg-[#08050e] text-[#e2e8f0] relative flex flex-col font-sans arcade-grid selection:bg-[#ff007f] selection:text-white"
    >
      {/* CRT Scanline & Screen Vignette Overlay */}
      <ScanlineOverlay
        isAnswering={isAnsweringScreen}
        enabled={scanlinesEnabled}
      />

      {/* Top HUD Bar */}
      {!isAnsweringScreen && (
        <HudBar
          isAdmin={isAdminRoute}
          currentPath={currentPath}
          participantHomePath={deriveParticipantRoute(
            participantState
          )}
          operatorHomePath="/admin/live"
          onNavigate={navigateTo}
        />
      )}

      {/* Admin Navigation */}
      {isAdminRoute &&
        isAdminLoggedIn &&
        currentPath !== '/admin/login' && (
          <AdminNav
            currentPath={currentPath}
            onNavigate={navigateTo}
            onLogout={handleAdminLogout}
            stageLifecycle={adminState.stageLifecycle}
            currentStage={adminState.currentStage}
          />
        )}

      {/* Main Router */}
      <main className="flex-1 relative z-10 w-full">
        {!quizHydrated && !isAdminRoute ? (
          <div className="min-h-[75vh] flex items-center justify-center p-6">
            <div className="border-2 border-cyan-400 bg-black/70 px-8 py-10 text-center shadow-[0_0_24px_rgba(0,243,255,0.25)]">
              <div className="font-arcade text-cyan-300 text-lg animate-pulse">SYSTEM BOOT...</div>
              <div className="font-tech text-slate-400 text-xs mt-3">SYNCING ARENA STATE WITH SUPABASE</div>
            </div>
          </div>
        ) : (
          <>
        {/* LANDING PAGE */}
{currentPath === '/' && (
  <LandingScreen onNavigate={navigateTo} />
)}

{/* PARTICIPANT ROUTES */}

        {/* ================= PARTICIPANT ROUTES ================= */}

        {currentPath === '/join' && (
          <JoinScreen
            onJoin={joinParticipant}
            onNavigate={navigateTo}
            currentRoomCode={adminState.roomCode}
            isLocked={adminState.isLocked}
            currentStage={adminState.currentStage}
          />
        )}

        {currentPath === '/waiting' && (
          <WaitingScreen
            participantState={participantState}
            onNavigate={navigateTo}
            onStartDemoStage={startStage}
          />
        )}

        {currentPath === '/stage-1' && (
          <Stage1Screen
            participantState={participantState}
            onSelectOption={selectOption}
            onSubmitStage={(stage) =>
              submitStage(stage as StageId)
            }
            onNavigate={navigateTo}
            quizTitle={adminState.quizName}
          />
        )}

        {currentPath === '/stage-2' && (
          <Stage2Screen
            participantState={participantState}
            onSelectOption={selectOption}
            onSubmitStage={(stage) =>
              submitStage(stage as StageId)
            }
            onNavigate={navigateTo}
            quizTitle={adminState.quizName}
          />
        )}

        {currentPath === '/stage-3' && (
          <Stage3Screen
            participantState={participantState}
            onSelectOption={selectOption}
            onSubmitStage={(stage) =>
              submitStage(stage as StageId)
            }
            onNavigate={navigateTo}
            quizTitle={adminState.quizName}
          />
        )}

        {currentPath === '/status' && (
          <StatusScreen
            participantState={participantState}
            onNavigate={navigateTo}
          />
        )}

        {/* ================= ADMIN ROUTES ================= */}

        {currentPath === '/admin/login' && (
          <AdminLoginScreen
            onLoginSuccess={handleAdminLoginSuccess}
            onNavigate={navigateTo}
          />
        )}

        {currentPath === '/admin' &&
          (isAdminLoggedIn ? (
            <AdminDashboardScreen
              adminState={adminState}
              onNavigate={navigateTo}
            />
          ) : (
            <AdminLoginScreen
              onLoginSuccess={handleAdminLoginSuccess}
              onNavigate={navigateTo}
            />
          ))}

        {currentPath === '/admin/live' &&
          (isAdminLoggedIn ? (
            <AdminLiveScreen
              adminState={adminState}
              onStartStage={startStage}
              onEndStage={endStage}
              onResetQuiz={resetAllState}
              onNavigate={navigateTo}
            />
          ) : (
            <AdminLoginScreen
              onLoginSuccess={handleAdminLoginSuccess}
              onNavigate={navigateTo}
            />
          ))}

        {currentPath === '/admin/quiz' &&
          (isAdminLoggedIn ? (
            <AdminQuizScreen
              adminState={adminState}
              onUpdateQuizInfo={updateQuizInfo}
              onUpdateProctoringConfig={
                updateProctoringConfig
              }
              onNavigate={navigateTo}
            />
          ) : (
            <AdminLoginScreen
              onLoginSuccess={handleAdminLoginSuccess}
              onNavigate={navigateTo}
            />
          ))}

        {currentPath === '/admin/stages' &&
          (isAdminLoggedIn ? (
            <AdminStagesScreen
              adminState={adminState}
              onUpdateStageConfig={updateStageConfig}
              onNavigate={navigateTo}
            />
          ) : (
            <AdminLoginScreen
              onLoginSuccess={handleAdminLoginSuccess}
              onNavigate={navigateTo}
            />
          ))}

        {currentPath === '/admin/questions' &&
          (isAdminLoggedIn ? (
            <AdminQuestionsScreen
              adminState={adminState}
              onUpdateQuestionsList={updateQuestionsList}
              onNavigate={navigateTo}
            />
          ) : (
            <AdminLoginScreen
              onLoginSuccess={handleAdminLoginSuccess}
              onNavigate={navigateTo}
            />
          ))}

        {currentPath === '/admin/participants' &&
          (isAdminLoggedIn ? (
            <AdminParticipantsScreen
              adminState={adminState}
              onNavigate={navigateTo}
            />
          ) : (
            <AdminLoginScreen
              onLoginSuccess={handleAdminLoginSuccess}
              onNavigate={navigateTo}
            />
          ))}

        {currentPath === '/admin/results' &&
          (isAdminLoggedIn ? (
            <AdminResultsScreen
              adminState={adminState}
              onNavigate={navigateTo}
            />
          ) : (
            <AdminLoginScreen
              onLoginSuccess={handleAdminLoginSuccess}
              onNavigate={navigateTo}
            />
          ))}

        {currentPath === '/admin/winners' &&
          (isAdminLoggedIn ? (
            <AdminWinnersScreen
              adminState={adminState}
              onNavigate={navigateTo}
              onResetQuiz={resetAllState}
            />
          ) : (
            <AdminLoginScreen
              onLoginSuccess={handleAdminLoginSuccess}
              onNavigate={navigateTo}
            />
          ))}

        {currentPath.startsWith('/admin/inspect/') &&
          (isAdminLoggedIn ? (
            <AdminInspectScreen
              adminState={adminState}
              onNavigate={navigateTo}
              participantId={currentPath.replace('/admin/inspect/', '')}
            />
          ) : (
            <AdminLoginScreen
              onLoginSuccess={handleAdminLoginSuccess}
              onNavigate={navigateTo}
            />
          ))}

        {/* ================= FALLBACK ================= */}

        {!isKnownAppPath(currentPath) && (
          <JoinScreen
            onJoin={joinParticipant}
            onNavigate={navigateTo}
            currentRoomCode={adminState.roomCode}
            isLocked={adminState.isLocked}
            currentStage={adminState.currentStage}
          />
        )}
          </>
        )}

      </main>

      {/* Simulated Disconnect */}
      <ConnectionLostOverlay
        isDisconnected={simulatedDisconnect}
        onRetry={() =>
          toggleSimulatedDisconnect(false)
        }
      />

      {/* Security & Anti-Cheat */}
      <ProctoringGuard
        isActive={
          isAnsweringScreen &&
          participantState.isProctoringActive &&
          !isAdminRoute
        }
        participantId={participantId}
        stageName={participantState.currentStage.replace(
          '_',
          ' '
        )}
        onViolation={reportSecurityViolation}
        enforceFullscreen={
          adminState.proctoringConfig
            ?.enforceFullscreen !== false
        }
        detectTabSwitch={
          adminState.proctoringConfig
            ?.detectTabSwitch !== false
        }
        detectWindowBlur={
          adminState.proctoringConfig
            ?.detectWindowBlur !== false
        }
        maxStrikes={
          adminState.proctoringConfig?.maxStrikes || 3
        }
        currentStrikes={
          participantState.securityStrikes || 0
        }
      />

      {/* Footer */}
      {!isAnsweringScreen && (
        <footer className="relative z-10 w-full border-t border-slate-900 bg-[#06030b] px-4 py-3 text-center font-tech text-xs text-slate-500 select-none">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>
              SPCA TECHQUIZ ARENA // OPERATIONAL 2026
            </span>

            <span className="font-mono text-[10px] text-slate-600">
              LOW-LATENCY REALTIME BUS ACTIVE
            </span>
          </div>
        </footer>
      )}
    </div>
  );
}
