import { ParticipantViewState } from '../types';

export const PARTICIPANT_PATHS = [
  '/join',
  '/waiting',
  '/stage-1',
  '/stage-2',
  '/stage-3',
  '/status',
] as const;

export const ADMIN_PATHS = [
  '/admin/login',
  '/admin',
  '/admin/live',
  '/admin/quiz',
  '/admin/stages',
  '/admin/questions',
  '/admin/participants',
  '/admin/results',
  '/admin/winners',
] as const;

export const KNOWN_APP_PATHS: readonly string[] = ['/', ...PARTICIPANT_PATHS, ...ADMIN_PATHS];

export function isKnownAppPath(path: string): boolean {
  if (path === '/') return true;
  if (KNOWN_APP_PATHS.includes(path as any)) return true;
  if (path.startsWith('/admin/inspect/')) return true;
  return false;
}

export function normalizeAppPath(raw: string | null | undefined): string {
  let path = (raw || '').replace(/^#/, '').trim();
  if (!path) return '';
  path = path.split('?')[0].split('#')[0];
  if (!path.startsWith('/')) path = `/${path}`;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return path;
}

export function resolveLocationPath(): string {
  if (typeof window === 'undefined') return '/';

  const fromHash = normalizeAppPath(window.location.hash);
  if (fromHash && isKnownAppPath(fromHash)) {
    return fromHash;
  }

  const fromPathname = normalizeAppPath(window.location.pathname);
  if (fromPathname && isKnownAppPath(fromPathname)) {
    return fromPathname;
  }

  if (fromHash) return fromHash;
  if (fromPathname) return fromPathname;
  return '/';
}

export function isParticipantJoined(participantState: ParticipantViewState): boolean {
  if (participantState.isJoined !== undefined) {
    return participantState.isJoined;
  }
  return Boolean(
    participantState.participantId &&
    participantState.participantId.trim().length > 0 &&
    participantState.participantId !== 'GUEST'
  );
}

/**
 * Evaluates route security for participant screens based on participantState.
 */
export function getRedirectForPath(
  path: string,
  participantState: ParticipantViewState
): string | null {
  const cleanPath = normalizeAppPath(path) || '/';

  if (cleanPath.startsWith('/admin')) {
    return null;
  }

  if (cleanPath === '/') {
    return null;
  }

  const joined = isParticipantJoined(participantState);
  const canonical = deriveParticipantRoute(participantState);

  if (!KNOWN_APP_PATHS.includes(cleanPath)) {
    return canonical;
  }

  if (cleanPath === '/join') {
    return joined ? canonical : null;
  }

  if (cleanPath === '/waiting') {
    if (!joined) return '/join';
    return canonical !== '/waiting' ? canonical : null;
  }

  if (cleanPath === '/stage-1' || cleanPath === '/stage-2' || cleanPath === '/stage-3') {
    if (!joined) return '/join';

    if (
      participantState.qualificationStatus === 'GAME_OVER' ||
      participantState.qualificationStatus === 'CHAMPION'
    ) {
      return '/status';
    }

    const targetStage =
      cleanPath === '/stage-1'
        ? 'STAGE_1'
        : cleanPath === '/stage-2'
          ? 'STAGE_2'
          : 'STAGE_3';

    if (participantState.submittedStages && participantState.submittedStages[targetStage]) {
      return '/status';
    }

    if (
      participantState.currentStage !== targetStage ||
      participantState.stageLifecycle !== 'RUNNING'
    ) {
      return canonical;
    }

    return null;
  }

  if (cleanPath === '/status') {
    if (!joined) return '/join';
    if (canonical !== '/status') return canonical;
    return null;
  }

  return null;
}

/**
 * State-driven participant route:
 * - Not joined -> '/join'
 * - Current stage submitted -> '/status'
 * - Stage is running -> '/stage-1' | '/stage-2' | '/stage-3'
 * - Otherwise -> '/waiting'
 */
export function deriveParticipantRoute(participantState: ParticipantViewState): string {
  const joined = isParticipantJoined(participantState);
  if (!joined) return '/join';

  if (
    participantState.qualificationStatus === 'GAME_OVER' ||
    participantState.qualificationStatus === 'CHAMPION'
  ) {
    return '/status';
  }

  const currentStage = participantState.currentStage;
  const isRunning = participantState.stageLifecycle === 'RUNNING';
  const isSubmitted = Boolean(
    participantState.submittedStages && participantState.submittedStages[currentStage]
  );

  // A participant may submit/timeout while the operator is still reviewing
  // the stage. In that case STATUS is intentional. The important rule is that
  // stale submittedStages from an earlier run must never win over a live RUNNING
  // stage; loadQuizFromDatabase filters those stale attempts by started_at.
  if (isSubmitted) return '/status';
  if (isRunning) {
    if (currentStage === 'STAGE_1') return '/stage-1';
    if (currentStage === 'STAGE_2') return '/stage-2';
    if (currentStage === 'STAGE_3') return '/stage-3';
  }

  return '/waiting';
}
