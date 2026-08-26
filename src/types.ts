/**
 * @license
 * Retro Arcade Quiz - Type Definitions
 */

export type StageId = 'LOBBY' | 'STAGE_1' | 'STAGE_2' | 'STAGE_3' | 'STATUS';
export type StageLifecycle = 'IDLE' | 'RUNNING' | 'PAUSED' | 'ENDED';
export type ParticipantStatus = 'NOT_JOINED' | 'JOINED' | 'ACTIVE' | 'SUBMITTED' | 'QUALIFIED' | 'ELIMINATED';
export type QualificationOutcome = 'STAGE_CLEAR' | 'YOU_QUALIFY' | 'GAME_OVER' | 'CHAMPION';

export type SecurityViolationType = 'TAB_SWITCH' | 'WINDOW_BLUR' | 'FULLSCREEN_EXIT';

export interface SecurityViolationLog {
  id: string;
  type: SecurityViolationType;
  timestamp: string;
  message: string;
  stage: StageId;
}

/**
 * SANITIZED Participant Question Model:
 * Notice: Zero points, correct answers, or explanation leaks.
 */
export interface ParticipantQuestion {
  id: string;
  stageNumber: 1 | 2 | 3;
  questionNumber: number;
  prompt: string;
  codeSnippet?: string;
  options: [string, string, string, string]; // Exactly 4 menu-style options
  category?: string;
}

/**
 * Participant View State: strictly filtered by the server.
 * No scores, rankings, or cutoff numbers exist in this object.
 */
export interface ParticipantViewState {
  isJoined?: boolean;
  roomCode: string;
  participantId: string;
  participantName: string;
  currentStage: StageId;
  stageLifecycle: StageLifecycle;
  playersJoined: number;
  playerLimit: number;
  isRoomLocked: boolean;
  questions: ParticipantQuestion[];
  currentQuestionIndex: number;
  selectedAnswers: Record<string, number>; // questionId -> option index 0..3
  submittedStages: Record<string, boolean>; // 'STAGE_1' -> true
  serverStageDeadline: number | null; // Unix epoch ms
  serverQuestionDeadline: number | null; // For Stage 2 per-question timer
  qualificationStatus: QualificationOutcome | null;
  statusMessage?: string;
  connectionStatus: 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED';
  securityStrikes: number;
  securityLogs: SecurityViolationLog[];
  isProctoringActive: boolean;
  fullscreenEnforced: boolean;
  serverTimeOffset: number;
}

/**
 * Full Question Model for Admin / Operator View
 */
export interface AdminQuestion {
  id: string;
  stageNumber: 1 | 2 | 3;
  questionNumber: number;
  prompt: string;
  codeSnippet?: string;
  options: [string, string, string, string];
  correctOptionIndex: number; // 0..3
  explanation: string;
  category: string;
  points: number;
  negativePoints: number;
}

/**
 * Stage Configuration Model
 */
export interface StageConfig {
  stageNumber: 1 | 2 | 3;
  title: string;
  subtitle: string;
  mode: 'STANDARD_STAGE' | 'TIME_ATTACK' | 'FINAL_BOSS';
  questionCount: number;
  durationSeconds: number; // For stage 1 & 3: total stage countdown. For stage 2: ignored or total limit.
  perQuestionSeconds?: number; // For stage 2: e.g. 20.0s
  pointsPerCorrect: number;
  negativeMarking: number;
  cutoffDescription: string;
  cutoffLimit: number; // UI compatibility only; S1/S2 are dynamic 50%, S3 is fixed top 3
}

export interface ProctoringConfig {
  enforceFullscreen: boolean;
  detectTabSwitch: boolean;
  detectWindowBlur: boolean;
  maxStrikes: number;
  randomizeQuestionsPerTeam: boolean;
}

/**
 * Participant Record in Operator DB
 */
export interface ParticipantRecord {
  id: string;
  name: string;
  avatarSeed: string;
  status: ParticipantStatus;
  joinedAt: string;
  stage1Score: number;
  stage2Score: number;
  stage3Score: number;
  totalScore: number;
  totalTimeSeconds?: number;
  stage1TimeSeconds?: number;
  stage2TimeSeconds?: number;
  stage3TimeSeconds?: number;
  currentQuestionIndex: number;
  stage1Submitted: boolean;
  stage2Submitted: boolean;
  stage3Submitted: boolean;
  securityStrikes?: number;
  securityLogs?: SecurityViolationLog[];
  recalculatedStage1Score?: number;
  recalculatedStage2Score?: number;
  recalculatedStage3Score?: number;
  recalculatedTotalScore?: number;
  scoreIntegrityValid?: boolean;
  stage1StartedAt?: string;
  stage2StartedAt?: string;
  stage3StartedAt?: string;
  stage1CompletedAt?: string;
  stage2CompletedAt?: string;
  stage3CompletedAt?: string;
  answers: Record<string, {
    selectedOption: number;
    isCorrect: boolean; // DB flag
    actualIsCorrect?: boolean; // Recalculated
    pointsAwarded?: number; // Recalculated
    timeSeconds: number;
    submittedAt: string;
  }>;
  stage1Rank?: number;
  stage2Rank?: number;
  stage3Rank?: number;
  overallRank?: number;
}

/**
 * Standard tournament ranking comparator:
 * 1. Primary: Highest Total Score (descending)
 * 2. Secondary Tie-Breaker: Lowest Total Time Taken (ascending / faster is better)
 */
export function compareParticipants(a: ParticipantRecord, b: ParticipantRecord): number {
  if (b.totalScore !== a.totalScore) {
    return b.totalScore - a.totalScore;
  }
  const timeA = a.totalTimeSeconds ?? 999999;
  const timeB = b.totalTimeSeconds ?? 999999;
  return timeA - timeB;
}

export function compareStage1Participants(a: ParticipantRecord, b: ParticipantRecord): number {
  if (b.stage1Score !== a.stage1Score) {
    return b.stage1Score - a.stage1Score;
  }
  const timeA = a.stage1TimeSeconds ?? 999999;
  const timeB = b.stage1TimeSeconds ?? 999999;
  return timeA - timeB;
}

export function compareStage2Participants(a: ParticipantRecord, b: ParticipantRecord): number {
  if (b.stage2Score !== a.stage2Score) {
    return b.stage2Score - a.stage2Score;
  }
  const timeA = a.stage2TimeSeconds ?? 999999;
  const timeB = b.stage2TimeSeconds ?? 999999;
  return timeA - timeB;
}

export function compareStage3Participants(a: ParticipantRecord, b: ParticipantRecord): number {
  if (b.stage3Score !== a.stage3Score) {
    return b.stage3Score - a.stage3Score;
  }
  const timeA = a.stage3TimeSeconds ?? 999999;
  const timeB = b.stage3TimeSeconds ?? 999999;
  return timeA - timeB;
}

export function compareParticipantsByStage(a: ParticipantRecord, b: ParticipantRecord, stage: StageId | 1 | 2 | 3): number {
  if (stage === 'STAGE_1' || stage === 1) return compareStage1Participants(a, b);
  if (stage === 'STAGE_2' || stage === 2) return compareStage2Participants(a, b);
  if (stage === 'STAGE_3' || stage === 3) return compareStage3Participants(a, b);
  return compareParticipants(a, b);
}

/**
 * Helper to format seconds into MM:SS.s
 */
export function formatDuration(seconds?: number): string {
  if (seconds === undefined || seconds === null || isNaN(seconds)) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}s`;
}

/**
 * Admin Quiz State
 */
export interface AdminQuizState {
  quizName: string;
  roomCode: string;
  isLocked: boolean;
  maxParticipants: number;
  currentStage: StageId;
  stageLifecycle: StageLifecycle;
  stageDeadline: number | null;
  stages: Record<1 | 2 | 3, StageConfig>;
  questions: AdminQuestion[];
  participants: ParticipantRecord[];
  proctoringConfig: ProctoringConfig;
  serverTimeOffset: number;
}

/**
 * Realtime Event Model
 */
export type QuizEvent =
  | {
      type: 'ROOM_UPDATED';
      payload: {
        quizName: string;
        roomCode: string;
        isLocked: boolean;
        maxParticipants: number;
        currentStage: StageId;
        stageLifecycle: StageLifecycle;
        stageDeadline: number | null;
      };
    }
  | {
      type: 'PARTICIPANT_JOINED';
      payload: {
        id: string;
        name: string;
      };
    }
  | {
      type: 'PARTICIPANT_ANSWERED';
      payload: {
        participantId: string;
        questionId: string;
        optionIndex: number;
      };
    }
  | {
      type: 'PARTICIPANT_SUBMITTED';
      payload: {
        participantId: string;
        stage: StageId;
      };
    }
  | {
      type: 'STAGE_STARTED';
      payload: {
        stage: StageId;
        deadline: number;
      };
    }
  | {
      type: 'STAGE_ENDED';
      payload: {
        stage: StageId;
        qualifiedIds: string[];
      };
    }
  | {
      type: 'SECURITY_VIOLATION';
      payload: {
        participantId: string;
        type: SecurityViolationType;
        strikes: number;
        message: string;
        stage: StageId;
        eliminated?: boolean;
        logs?: SecurityViolationLog[];
      };
    }
  | {
      type: 'SIMULATE_DISCONNECT';
      payload: {
        disconnected: boolean;
      };
    }
  | {
      type: 'RESET_QUIZ';
      payload: Record<string, never>;
    };
