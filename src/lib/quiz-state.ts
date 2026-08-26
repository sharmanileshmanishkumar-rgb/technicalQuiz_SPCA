import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';

import {
  AdminQuizState,
  ParticipantViewState,
  ParticipantQuestion,
  StageId,
  StageLifecycle,
  ParticipantRecord,
  QuizEvent,
  AdminQuestion,
  StageConfig,
  ProctoringConfig,
  SecurityViolationType,
  SecurityViolationLog,
  compareParticipants,
  compareStage1Participants,
  compareStage2Participants,
  compareStage3Participants,
} from '../types';

import {
  INITIAL_QUESTIONS,
  INITIAL_STAGE_CONFIGS,
  // INITIAL_PARTICIPANTS,
} from './quiz-data';

import { randomizeQuestionsForTeam } from './randomizer';
import { playRetroSound } from './audio';

import {
  supabase,
  getParticipantCount,
  getQuizByRoomCode,
  getStages,
  getQuestionsForStage,
  getParticipantQuestionsForStage,
  getParticipants,
  getQuizParticipant,
  createStageAttempt,
  getStageAttempt,
  getParticipantAttempts,
  getAllQuizAttempts,
  finalizeActiveStageAttempts,
  completeStageAttempt,
  saveAnswer,
  applyEliminationResults,
  deleteStageAttempts,
  updateStage as updateSupabaseStage,
  updateQuizRoom,
  updateQuizParticipantStatus,
  registerParticipant as registerParticipantRpc,
} from './supabase';

const STORAGE_KEY_PARTICIPANT_ID = 'retro_p_id';
const STORAGE_KEY_PARTICIPANT_NAME = 'retro_p_name';
const STORAGE_KEY_QP_ID = 'retro_qp_id';
const STORAGE_KEY_ANSWERS = 'retro_p_answers';
const STORAGE_KEY_SUBMITTED = 'retro_p_submitted';
const STORAGE_KEY_STAGE2_DEADLINE_PREFIX = 'retro_q_deadline_';

function clearStage2QuestionDeadlines() {
  if (typeof window === 'undefined') return;
  try {
    const remove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STORAGE_KEY_STAGE2_DEADLINE_PREFIX)) remove.push(key);
    }
    remove.forEach((key) => localStorage.removeItem(key));
  } catch {}
}

function clearSecurityStorage() {
  if (typeof window === 'undefined') return;
  try {
    const remove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('retro_strikes_') || key.startsWith('retro_logs_'))) {
        remove.push(key);
      }
    }
    remove.forEach((key) => localStorage.removeItem(key));
  } catch {}
}

const defaultProctoringConfig: ProctoringConfig = {
  enforceFullscreen: true,
  detectTabSwitch: true,
  detectWindowBlur: true,
  maxStrikes: 3,
  randomizeQuestionsPerTeam: true,
};

const defaultAdminState: AdminQuizState = {
  quizName: 'SPCA TECHQUIZ 2026',
  roomCode: 'ARCADE-88',
  isLocked: false,
  maxParticipants: 100,
  currentStage: 'LOBBY',
  stageLifecycle: 'IDLE',
  stageDeadline: null,
  stages: INITIAL_STAGE_CONFIGS,
  questions: [],
  participants: [],
  proctoringConfig: defaultProctoringConfig,
  serverTimeOffset: 0,
};

let globalAdminState: AdminQuizState = defaultAdminState;
let globalStageDbIds: Record<number, string> = {};

function getStageNumber(stageId: StageId): 1 | 2 | 3 | 0 {
  if (stageId === 'STAGE_1') return 1;
  if (stageId === 'STAGE_2') return 2;
  if (stageId === 'STAGE_3') return 3;
  return 0;
}

type PublicQuizState = Pick<
  AdminQuizState,
  | 'quizName'
  | 'roomCode'
  | 'isLocked'
  | 'maxParticipants'
  | 'currentStage'
  | 'stageLifecycle'
  | 'stageDeadline'
  | 'serverTimeOffset'
>;

type EventCallback = (event: QuizEvent) => void;

const subscribers = new Set<EventCallback>();

let broadcastChannel: BroadcastChannel | null = null;
let supabaseRealtimeChannel: ReturnType<typeof supabase.channel> | null = null;

function getSupabaseRealtimeChannel(roomCode?: string) {
  if (typeof window === 'undefined') return null;

  const code = (
    roomCode ||
    globalAdminState.roomCode ||
    'ARCADE-88'
  )
    .trim()
    .toUpperCase();

  if (!supabaseRealtimeChannel) {
    try {
      supabaseRealtimeChannel = supabase.channel(
        `quiz-realtime-bus-${code}`,
        {
          config: {
            broadcast: {
              self: false,
            },
          },
        }
      );

      supabaseRealtimeChannel
        .on(
          'broadcast',
          { event: 'QUIZ_EVENT' },
          ({ payload }) => {
            if (payload) {
              notifySubscribers(
                payload as QuizEvent,
                false
              );
            }
          }
        )
        .subscribe();
    } catch (e) {
      console.error(
        'Failed to init Supabase realtime channel:',
        e
      );
    }
  }

  return supabaseRealtimeChannel;
}

function createBroadcastChannel() {
  if (
    typeof window === 'undefined' ||
    !('BroadcastChannel' in window)
  ) {
    return null;
  }

  try {
    const channel = new BroadcastChannel(
      'retro_arcade_quiz_public_channel'
    );

    channel.onmessage = (event) => {
      if (!event.data) return;
      notifySubscribers(event.data, false);
    };

    return channel;
  } catch {
    return null;
  }
}

if (typeof window !== 'undefined') {
  broadcastChannel = createBroadcastChannel();
  getSupabaseRealtimeChannel();
}

function getPublicQuizState(
  state: AdminQuizState
): PublicQuizState {
  return {
    quizName: state.quizName,
    roomCode: state.roomCode,
    isLocked: state.isLocked,
    maxParticipants: state.maxParticipants,
    currentStage: state.currentStage,
    stageLifecycle: state.stageLifecycle,
    stageDeadline: state.stageDeadline,
    serverTimeOffset: state.serverTimeOffset,
  };
}

function notifySubscribers(
  event: QuizEvent,
  broadcast = true
) {
  subscribers.forEach((callback) => {
    try {
      callback(event);
    } catch (error) {
      console.error(
        'Quiz subscriber error:',
        error
      );
    }
  });

  if (broadcast) {
    if (broadcastChannel) {
      try {
        broadcastChannel.postMessage(event);
      } catch {}
    }

    const sbChannel =
      getSupabaseRealtimeChannel();

    if (sbChannel) {
      try {
        sbChannel.send({
          type: 'broadcast',
          event: 'QUIZ_EVENT',
          payload: event,
        });
      } catch (err) {
        console.error(
          'Supabase broadcast send failed:',
          err
        );
      }
    }
  }
}

function updateAdminState(
  updater: (
    previous: AdminQuizState
  ) => AdminQuizState
) {
  globalAdminState = updater(
    globalAdminState
  );

  notifySubscribers({
    type: 'ROOM_UPDATED',
    payload: getPublicQuizState(
      globalAdminState
    ),
  });
}

function sanitizeQuestionsForParticipant(
  questions: AdminQuestion[],
  stageNumber: 1 | 2 | 3
): ParticipantQuestion[] {
  return questions
    .filter(
      (question) =>
        question.stageNumber === stageNumber
    )
    .map((question) => ({
      id: question.id,
      stageNumber: question.stageNumber,
      questionNumber:
        question.questionNumber,
      prompt: question.prompt,
      codeSnippet:
        question.codeSnippet,
      options: question.options,
      category: question.category,
    }));
}

async function fetchLiveParticipantCount(
  roomCode: string
): Promise<number> {
  try {
    const count =
      await getParticipantCount(roomCode);

    return Number(count) || 0;
  } catch (error) {
    console.error(
      'Failed to fetch participant count:',
      error
    );

    return 0;
  }
}

function calculateOverallRanks(
  participants: ParticipantRecord[]
): ParticipantRecord[] {
  const sorted = [...participants].sort(
    compareParticipants
  );

  const rankMap = new Map<
    string,
    number
  >();

  sorted.forEach((participant, index) => {
    rankMap.set(
      participant.id,
      index + 1
    );
  });

  return participants.map(
    (participant) => ({
      ...participant,
      overallRank:
        rankMap.get(participant.id),
    })
  );
}

export function deriveParticipantViewState(
  participantId: string,
  participantName: string,
  selectedAnswers: Record<
    string,
    number
  >,
  submittedStages: Record<
    string,
    boolean
  >,
  isSimulatedDisconnect = false,
  liveParticipantCount?: number
): ParticipantViewState {
  const admin = globalAdminState;

  const currentStage =
    admin.currentStage;

  const stageLifecycle =
    admin.stageLifecycle;

  let stageNumber: 1 | 2 | 3 = 1;

  if (currentStage === 'STAGE_2') {
    stageNumber = 2;
  }

  if (currentStage === 'STAGE_3') {
    stageNumber = 3;
  }

  const rawQuestions =
    sanitizeQuestionsForParticipant(
      admin.questions,
      stageNumber
    );

  const sanitizedQuestions =
    admin.proctoringConfig
      .randomizeQuestionsPerTeam !== false
      ? randomizeQuestionsForTeam(
          rawQuestions,
          participantId,
          stageNumber
        )
      : rawQuestions;

  const serverDeadline: number | null =
    admin.stageDeadline;

  let serverQuestionDeadline:
    | number
    | null = null;

  if (
    currentStage === 'STAGE_2' &&
    admin.stageDeadline
  ) {
    serverQuestionDeadline =
      admin.stageDeadline;
  }

  const participantRecord =
    admin.participants.find(
      (participant) =>
        participant.id === participantId
    );

  const maxAllowedStrikes = admin.proctoringConfig?.maxStrikes || 3;
  const isEliminatedByStrikes = (participantRecord?.securityStrikes || 0) >= maxAllowedStrikes;
  const isEliminated = participantRecord?.status === 'ELIMINATED' || isEliminatedByStrikes;

  let qualificationStatus:
    ParticipantViewState['qualificationStatus'] =
    null;

  let statusMessage = '';

  if (participantRecord) {
    if (isEliminated) {
      qualificationStatus = 'GAME_OVER';
      statusMessage = isEliminatedByStrikes
        ? `SECURITY DISQUALIFICATION // STRIKE LIMIT REACHED (${participantRecord.securityStrikes}/${maxAllowedStrikes})`
        : 'THRESHOLD MISSED // INSERT COIN TO RETRY NEXT SEASON';
    } else if (stageLifecycle === 'RUNNING') {
      if (submittedStages[currentStage] || participantRecord.status === 'SUBMITTED') {
        qualificationStatus = 'STAGE_CLEAR';
        statusMessage = 'SUBMISSION RECORDED // WAITING FOR OPERATOR CUTOFF';
      }
    } else if (stageLifecycle === 'ENDED') {
      if (currentStage === 'STAGE_3' && participantRecord.status === 'QUALIFIED') {
        qualificationStatus = 'CHAMPION';
        statusMessage = 'VICTORY ACHIEVED // TOURNAMENT CHAMPION';
      } else if (participantRecord.status === 'QUALIFIED') {
        qualificationStatus = 'YOU_QUALIFY';
        statusMessage = 'TOP 50% ADVANCE // PROCEED TO NEXT STAGE';
      } else if (participantRecord.status === 'SUBMITTED' || participantRecord.status === 'ACTIVE') {
        qualificationStatus = 'STAGE_CLEAR';
        statusMessage = 'STAGE COMPLETE // CALCULATING CUTOFF MATRIX...';
      }
    } else if (stageLifecycle === 'IDLE' && participantRecord.status === 'QUALIFIED') {
      qualificationStatus = 'YOU_QUALIFY';
      statusMessage = 'TOP 50% ADVANCE // STAND BY FOR NEXT STAGE';
    }
  }

  const isJoined = Boolean(
    participantId &&
      participantId.trim() !== ''
  );

  const isProctoringActive =
    isJoined &&
    stageLifecycle === 'RUNNING' &&
    [
      'STAGE_1',
      'STAGE_2',
      'STAGE_3',
    ].includes(currentStage) &&
    !submittedStages[currentStage] &&
    qualificationStatus !== 'GAME_OVER';

  const playersJoined =
    typeof liveParticipantCount ===
    'number'
      ? liveParticipantCount
      : admin.participants.filter(
          (participant) =>
            participant.status !==
            'NOT_JOINED'
        ).length;

  return {
    isJoined,
    roomCode: admin.roomCode,
    participantId:
      participantId || '',
    participantName:
      participantName || '',
    currentStage:
      admin.currentStage,
    stageLifecycle:
      admin.stageLifecycle,
    playersJoined,
    playerLimit:
      admin.maxParticipants,
    isRoomLocked:
      admin.isLocked,
    questions:
      sanitizedQuestions,
    currentQuestionIndex: 0,
    selectedAnswers,
    submittedStages,
    serverStageDeadline:
      serverDeadline,
    serverQuestionDeadline,
    qualificationStatus,
    statusMessage,
    connectionStatus:
      isSimulatedDisconnect
        ? 'DISCONNECTED'
        : 'CONNECTED',
    securityStrikes:
      participantRecord?.securityStrikes ||
      0,
    securityLogs:
      participantRecord?.securityLogs ||
      [],
    isProctoringActive,
    fullscreenEnforced:
      admin.proctoringConfig
        .enforceFullscreen,
    serverTimeOffset: admin.serverTimeOffset,
  };
}

export function useQuizChannel(isAdminMode = false) {
  const [adminState, setAdminState] =
    useState<AdminQuizState>(
      globalAdminState
    );

  const [
    simulatedDisconnect,
    setSimulatedDisconnect,
  ] = useState(false);

  const [
    liveParticipantCount,
    setLiveParticipantCount,
  ] = useState<number>(0);

  // Never route a participant from the optimistic/default state.
  // The first render must wait for the authoritative Supabase room state.
  const [quizHydrated, setQuizHydrated] = useState(false);
  const hydrationRequestRef = useRef(0);

  const activeAttemptIdRef =
    useRef<string | null>(null);

  const questionStartedAtRef =
    useRef<number>(Date.now());

  const loadQuizFromDatabase =
    useCallback(async () => {
      const requestId = ++hydrationRequestRef.current;
      try {
        const roomCode = (
          globalAdminState.roomCode ||
          'ARCADE-88'
        )
          .trim()
          .toUpperCase();

        const quiz =
          await getQuizByRoomCode(
            roomCode
          );

        if (!quiz) {
          console.error(
            'QUIZ NOT FOUND:',
            roomCode
          );
          return;
        }

        let computedOffset = globalAdminState.serverTimeOffset;
        try {
          const t0 = Date.now();
          const res = await fetch(import.meta.env.VITE_SUPABASE_URL + '/rest/v1/', { method: 'HEAD', headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY } });
          const dateStr = res.headers.get('date');
          if (dateStr) {
            const serverMs = new Date(dateStr).getTime();
            const rtt = Date.now() - t0;
            computedOffset = serverMs + Math.floor(rtt / 2) - Date.now();
          }
        } catch(e) {
          console.error('Failed to sync server time', e);
        }

        const stageMap: Record<
          number,
          StageId
        > = {
          0: 'LOBBY',
          1: 'STAGE_1',
          2: 'STAGE_2',
          3: 'STAGE_3',
        };

        let parsedStage: StageId =
          'LOBBY';

        const rawStage =
          quiz.current_stage;

        if (
          typeof rawStage === 'number'
        ) {
          parsedStage =
            stageMap[rawStage] ||
            'LOBBY';
        } else if (
          typeof rawStage === 'string'
        ) {
          if (
            [
              'LOBBY',
              'STAGE_1',
              'STAGE_2',
              'STAGE_3',
              'STATUS',
            ].includes(rawStage)
          ) {
            parsedStage =
              rawStage as StageId;
          } else {
            const numericStage =
              Number(rawStage);

            parsedStage =
              stageMap[numericStage] ||
              'LOBBY';
          }
        }

        const parsedLifecycle:
          | 'IDLE'
          | 'RUNNING'
          | 'ENDED' =
          String(
            quiz.stage_status ||
              'IDLE'
          ).toUpperCase() === 'RUNNING'
            ? 'RUNNING'
            : String(
                  quiz.stage_status ||
                    'IDLE'
                ).toUpperCase() ===
                'ENDED'
              ? 'ENDED'
              : 'IDLE';

        const dbStages =
          await getStages(quiz.id);

        const stageConfigs: Record<
          1 | 2 | 3,
          StageConfig
        > = {
          ...globalAdminState.stages,
        };

        globalStageDbIds = {
          1: '',
          2: '',
          3: '',
        };

        const allDbQuestions:
          AdminQuestion[] = [];

        for (const stage of dbStages) {
          const stageNumber =
            Number(stage.stage_number);

          if (
            stageNumber < 1 ||
            stageNumber > 3
          ) {
            continue;
          }

          const number =
            stageNumber as 1 | 2 | 3;

          globalStageDbIds[number] =
            stage.id;

          stageConfigs[number] = {
            stageNumber: number,
            title:
              stage.title ||
              globalAdminState
                .stages[number]
                .title ||
              `STAGE ${number}`,
            subtitle:
              stage.subtitle ||
              globalAdminState
                .stages[number]
                .subtitle ||
              '',
            mode:
              (stage.mode as StageConfig['mode']) ||
              globalAdminState
                .stages[number]
                .mode,
            questionCount: Number(
              stage.question_count ??
                globalAdminState
                  .stages[number]
                  .questionCount
            ),
            durationSeconds:
              Number(
                stage.duration_seconds ??
                  globalAdminState
                    .stages[number]
                    .durationSeconds
              ),
            perQuestionSeconds:
              stage.per_question_seconds ==
              null
                ? globalAdminState
                    .stages[number]
                    .perQuestionSeconds
                : Number(
                    stage.per_question_seconds
                  ),
            pointsPerCorrect:
              Number(
                stage.points_per_correct ??
                  globalAdminState
                    .stages[number]
                    .pointsPerCorrect
              ),
            negativeMarking:
              Number(
                stage.negative_marking ??
                  globalAdminState
                    .stages[number]
                    .negativeMarking
              ),
            cutoffDescription:
              globalAdminState
                .stages[number]
                .cutoffDescription,
            // Qualification limits are intentionally NOT read from the
            // database. Stages 1 and 2 always use ceil(eligible / 2);
            // Stage 3 always uses the top 3.
            cutoffLimit: number === 3 ? 3 : 0,
          };

          const activeStageNumber = getStageNumber(parsedStage);
          const shouldLoadQuestions = isAdminMode || stageNumber === activeStageNumber;
          const dbQuestions = !shouldLoadQuestions
            ? []
            : isAdminMode
              ? await getQuestionsForStage(stage.id)
              : await getParticipantQuestionsForStage(stage.id);

          for (const question of dbQuestions) {
            const options = [
              ...(question.question_options ||
                []),
            ].sort(
              (a, b) =>
                a.option_index -
                b.option_index
            );

            allDbQuestions.push({
              id: question.id,
              stageNumber: number,
              questionNumber: Number(
                question.question_number
              ),
              prompt: question.prompt,
              codeSnippet:
                question.code_snippet ||
                undefined,
              options: [
                options[0]?.option_text ||
                  '',
                options[1]?.option_text ||
                  '',
                options[2]?.option_text ||
                  '',
                options[3]?.option_text ||
                  '',
              ],
              // Participant mode deliberately receives no answer key.
              correctOptionIndex: isAdminMode
                ? Number((question as any).correct_option_index)
                : -1,
              explanation: '',
              category:
                question.category ||
                'GENERAL',
              points: isAdminMode
                ? Number((question as any).points ?? 1)
                : Number(stage.points_per_correct ?? 1),
              negativePoints: isAdminMode
                ? Math.abs(Number((question as any).negative_points ?? 0))
                : Math.abs(Number(stage.negative_marking ?? 0)),
            });
          }
        }

        allDbQuestions.sort(
          (a, b) =>
            a.stageNumber ===
            b.stageNumber
              ? a.questionNumber -
                b.questionNumber
              : a.stageNumber -
                b.stageNumber
        );

        let parsedDeadline:
          number | null = null;

        if (
          parsedLifecycle ===
          'RUNNING'
        ) {
          const activeStageNumber =
            getStageNumber(
              parsedStage
            );

          if (activeStageNumber) {
            const currentStage =
              dbStages.find(
                (stage) =>
                  Number(
                    stage.stage_number
                  ) ===
                  activeStageNumber
              );

            if (
              currentStage?.deadline
            ) {
              const value =
                new Date(
                  currentStage.deadline
                ).getTime();

              parsedDeadline =
                Number.isFinite(value)
                  ? value
                  : null;
            } else {
              const startedAt = currentStage?.started_at || quiz.stage_started_at;
              const duration = currentStage?.duration_seconds
                ? Number(currentStage.duration_seconds)
                : Number(stageConfigs[activeStageNumber].durationSeconds);
              if (startedAt && duration > 0) {
                const value = new Date(startedAt).getTime() + duration * 1000;
                parsedDeadline = Number.isFinite(value) ? value : null;
              }
            }
          }
        }

        const hydratedParticipantId = typeof window !== 'undefined'
          ? (localStorage.getItem(STORAGE_KEY_PARTICIPANT_ID) || '')
          : '';
        const liveParticipants = isAdminMode
          ? await getParticipants(roomCode)
          : (hydratedParticipantId
              ? [await getQuizParticipant(roomCode, hydratedParticipantId)].filter(Boolean) as any[]
              : []);
        const allAdminAttempts = isAdminMode
          ? await getAllQuizAttempts(quiz.id)
          : [];
        const attemptsByQuizParticipant = new Map<string, typeof allAdminAttempts>();
        for (const attempt of allAdminAttempts) {
          const list = attemptsByQuizParticipant.get(attempt.quiz_participant_id) ?? [];
          list.push(attempt);
          attemptsByQuizParticipant.set(attempt.quiz_participant_id, list);
        }

        const dbParticipantsList:
          ParticipantRecord[] =
          await Promise.all(
            liveParticipants.map(
              async (qp, index) => {
                const participant = qp.participants;
                const attempts = isAdminMode
                  ? (attemptsByQuizParticipant.get(qp.id) ?? [])
                  : (qp.id === (liveParticipants[0] as any)?.id
                      ? await getParticipantAttempts(qp.id)
                      : []);

                let stage1Score = 0;
                let stage2Score = 0;
                let stage3Score = 0;

                let stage1Time = 0;
                let stage2Time = 0;
                let stage3Time = 0;

                let stage1Submitted = false;
                let stage2Submitted = false;
                let stage3Submitted = false;

                let recalculatedStage1Score = 0;
                let recalculatedStage2Score = 0;
                let recalculatedStage3Score = 0;
                
                let stage1StartedAt: string | undefined;
                let stage2StartedAt: string | undefined;
                let stage3StartedAt: string | undefined;
                
                let stage1CompletedAt: string | undefined;
                let stage2CompletedAt: string | undefined;
                let stage3CompletedAt: string | undefined;

                let stage1Rank:
                  | number
                  | undefined;

                let stage2Rank:
                  | number
                  | undefined;

                let stage3Rank:
                  | number
                  | undefined;

                const answers:
                  ParticipantRecord['answers'] =
                  {};

                for (const attempt of attempts) {
                  const stageNumber =
                    globalStageDbIds[1] ===
                    attempt.stage_id
                      ? 1
                      : globalStageDbIds[2] ===
                          attempt.stage_id
                        ? 2
                        : globalStageDbIds[3] ===
                            attempt.stage_id
                          ? 3
                          : 0;

                  const startTime =
                    attempt.started_at
                      ? new Date(
                          attempt.started_at
                        ).getTime()
                      : 0;

                  const endTime =
                    attempt.completed_at
                      ? new Date(
                          attempt.completed_at
                        ).getTime()
                      : Date.now();

                  const duration =
                    startTime > 0 &&
                    Number.isFinite(
                      endTime
                    )
                      ? Math.max(
                          0,
                          Math.floor(
                            (endTime -
                              startTime) /
                              1000
                          )
                        )
                      : 0;

                  if (stageNumber === 1) {
                    stage1Score = Number(attempt.score ?? 0);
                    stage1Time = duration;
                    stage1Rank = attempt.rank ?? undefined;
                    stage1Submitted = attempt.status === 'SUBMITTED' || attempt.status === 'TIMED_OUT';
                    stage1StartedAt = attempt.started_at || undefined;
                    stage1CompletedAt = attempt.completed_at || undefined;
                  }

                  if (stageNumber === 2) {
                    stage2Score = Number(attempt.score ?? 0);
                    stage2Time = duration;
                    stage2Rank = attempt.rank ?? undefined;
                    stage2Submitted = attempt.status === 'SUBMITTED' || attempt.status === 'TIMED_OUT';
                    stage2StartedAt = attempt.started_at || undefined;
                    stage2CompletedAt = attempt.completed_at || undefined;
                  }

                  if (stageNumber === 3) {
                    stage3Score = Number(attempt.score ?? 0);
                    stage3Time = duration;
                    stage3Rank = attempt.rank ?? undefined;
                    stage3Submitted = attempt.status === 'SUBMITTED' || attempt.status === 'TIMED_OUT';
                    stage3StartedAt = attempt.started_at || undefined;
                    stage3CompletedAt = attempt.completed_at || undefined;
                  }

                  for (const answer of attempt.answers || []) {
                    const questionId = answer.question_id;
                    const selectedOpt = Number(answer.selected_option_index);
                    const dbQuestion = globalAdminState.questions.find(q => q.id === questionId);
                    
                    let actualIsCorrect = false;
                    let pointsAwarded = 0;
                    
                    if (dbQuestion) {
                      actualIsCorrect = selectedOpt === dbQuestion.correctOptionIndex;
                      
                      if (stageNumber === 1 || stageNumber === 2) {
                        pointsAwarded = actualIsCorrect ? 1 : 0;
                      } else if (stageNumber === 3) {
                        pointsAwarded = actualIsCorrect ? 2 : -1;
                      }
                      
                      if (stageNumber === 1) recalculatedStage1Score += pointsAwarded;
                      if (stageNumber === 2) recalculatedStage2Score += pointsAwarded;
                      if (stageNumber === 3) recalculatedStage3Score += pointsAwarded;
                    }

                    answers[questionId] = {
                      selectedOption: selectedOpt,
                      isCorrect: Boolean(answer.is_correct),
                      actualIsCorrect,
                      pointsAwarded,
                      timeSeconds: Number(answer.response_time_seconds ?? 0),
                      submittedAt: attempt.completed_at || attempt.started_at || new Date().toISOString(),
                    };
                  }
                }

                  const totalScore = isAdminMode ? stage1Score + stage2Score + stage3Score : 0;
                  const recalculatedTotalScore = recalculatedStage1Score + recalculatedStage2Score + recalculatedStage3Score;
                  const scoreIntegrityValid = totalScore === recalculatedTotalScore;

                  const existingParticipant = globalAdminState.participants.find(
                    (p) => p.id === qp.participant_id
                  );
                  let participantStrikes = existingParticipant?.securityStrikes || 0;
                  let participantLogs = existingParticipant?.securityLogs || [];

                  if (qp.participant_id === hydratedParticipantId) {
                    try {
                      const cachedStrikes = parseInt(
                        localStorage.getItem(`retro_strikes_${qp.participant_id}`) || '0',
                        10
                      );
                      if (cachedStrikes > participantStrikes) {
                        participantStrikes = cachedStrikes;
                      }
                      const cachedLogs = JSON.parse(
                        localStorage.getItem(`retro_logs_${qp.participant_id}`) || '[]'
                      );
                      if (Array.isArray(cachedLogs) && cachedLogs.length > participantLogs.length) {
                        participantLogs = cachedLogs;
                      }
                    } catch {}
                  }

                  const maxAllowedStrikes = globalAdminState.proctoringConfig?.maxStrikes || 3;
                  const isEliminated =
                    qp.status === 'ELIMINATED' ||
                    existingParticipant?.status === 'ELIMINATED' ||
                    participantStrikes >= maxAllowedStrikes;

                  return {
                    id: qp.participant_id,
                    name: participant?.name || 'OPERATOR',
                    avatarSeed: participant?.avatar_seed || qp.participant_id,
                    status: isEliminated
                      ? 'ELIMINATED'
                      : (qp.status as ParticipantRecord['status']) || 'JOINED',
                    joinedAt: qp.joined_at || participant?.created_at || new Date().toISOString(),
                    stage1Score: isAdminMode ? stage1Score : 0,
                    stage2Score: isAdminMode ? stage2Score : 0,
                    stage3Score: isAdminMode ? stage3Score : 0,
                    totalScore,
                    recalculatedStage1Score,
                    recalculatedStage2Score,
                    recalculatedStage3Score,
                    recalculatedTotalScore,
                    scoreIntegrityValid,
                    stage1StartedAt,
                    stage2StartedAt,
                    stage3StartedAt,
                    stage1CompletedAt,
                    stage2CompletedAt,
                    stage3CompletedAt,
                    totalTimeSeconds: isAdminMode ? stage1Time + stage2Time + stage3Time : 0,
                    stage1TimeSeconds: isAdminMode ? stage1Time : 0,
                    stage2TimeSeconds: isAdminMode ? stage2Time : 0,
                    stage3TimeSeconds: isAdminMode ? stage3Time : 0,
                    currentQuestionIndex: 0,
                    stage1Submitted,
                    stage2Submitted,
                    stage3Submitted,
                    answers: isAdminMode ? answers : {},
                    securityStrikes: participantStrikes,
                    securityLogs: participantLogs,
                    stage1Rank: isAdminMode ? stage1Rank : undefined,
                    stage2Rank: isAdminMode ? stage2Rank : undefined,
                    stage3Rank: isAdminMode ? stage3Rank : undefined,
                    overallRank: isAdminMode ? index + 1 : undefined,
                  };
              }
            )
          );

        // Restore the participant's completed stages from Supabase on every
        // refresh/reconnect. LocalStorage is only a UI cache, never authority.
        if (!isAdminMode && hydratedParticipantId) {
          try {
            const qp = await getQuizParticipant(roomCode, hydratedParticipantId);
            if (qp) {
              const attempts = await getParticipantAttempts(qp.id);
              const dbSubmitted: Record<string, boolean> = {};
              const activeStageNumber = getStageNumber(parsedStage);
              const activeDbStage = activeStageNumber
                ? dbStages.find((stage) => Number(stage.stage_number) === activeStageNumber)
                : null;
              const activeStageStartedAt = activeDbStage?.started_at
                ? new Date(activeDbStage.started_at).getTime()
                : 0;

              // Never let an old attempt from a previous tournament run redirect a
              // newly joined participant to STATUS. Only a completed attempt that
              // belongs to the current stage run is authoritative.
              for (const attempt of attempts) {
                const stageNumber = globalStageDbIds[1] === attempt.stage_id
                  ? 1
                  : globalStageDbIds[2] === attempt.stage_id
                    ? 2
                    : globalStageDbIds[3] === attempt.stage_id
                      ? 3
                      : 0;
                const attemptStartedAt = attempt.started_at
                  ? new Date(attempt.started_at).getTime()
                  : 0;
                const completed = attempt.status === 'SUBMITTED' || attempt.status === 'TIMED_OUT';
                const belongsToCurrentRun =
                  stageNumber === activeStageNumber &&
                  activeStageStartedAt > 0 &&
                  attemptStartedAt >= activeStageStartedAt;

                if (stageNumber && completed && belongsToCurrentRun) {
                  dbSubmitted[`STAGE_${stageNumber}`] = true;
                }
              }
              if (requestId === hydrationRequestRef.current) {
                setSubmittedStages(dbSubmitted);
                try {
                  localStorage.setItem(STORAGE_KEY_SUBMITTED, JSON.stringify(dbSubmitted));
                } catch {}
              }
            }
          } catch (participantLoadError) {
            console.error('Failed to restore participant stage state:', participantLoadError);
          }
        }

        // React StrictMode/dev can start two hydration requests. Never let a
        // slower, older request overwrite the latest authoritative room state.
        if (requestId !== hydrationRequestRef.current) return;

        globalAdminState = {
          ...globalAdminState,
          quizName:
            quiz.name ||
            globalAdminState.quizName,
          roomCode:
            quiz.room_code ||
            globalAdminState.roomCode,
          maxParticipants:
            Number(
              quiz.max_participants ??
                globalAdminState.maxParticipants
            ),
          isLocked: Boolean(
            quiz.is_locked
          ),
          currentStage:
            parsedStage,
          stageLifecycle:
            parsedLifecycle,
          stageDeadline:
            parsedDeadline,
          stages: stageConfigs,

          // Database is authoritative.
          // Never silently fall back to frontend questions.
          questions:
            allDbQuestions,

          participants:
            dbParticipantsList,
          
          serverTimeOffset: computedOffset,
        };

        if (!isAdminMode && hydratedParticipantId) {
          const stillExists = dbParticipantsList.some(p => p.id === hydratedParticipantId);
          if (!stillExists) {
            localStorage.removeItem(STORAGE_KEY_PARTICIPANT_ID);
            localStorage.removeItem(STORAGE_KEY_QP_ID);
            localStorage.removeItem(STORAGE_KEY_ANSWERS);
            localStorage.removeItem(STORAGE_KEY_SUBMITTED);
            localStorage.removeItem(STORAGE_KEY_PARTICIPANT_NAME);
            window.location.reload();
            return;
          }
        }

        setAdminState({
          ...globalAdminState,
        });
        setQuizHydrated(true);
      } catch (error) {
        console.error(
          'Failed to load quiz from database:',
          error
        );
        // Database hydration failed. Do NOT mark the room hydrated: routing from
        // the optimistic/default state is what caused the original screen flicker.
        // The realtime effect will retry after the connection recovers.
        if (requestId === hydrationRequestRef.current) {
          setQuizHydrated(false);
        }
      }
    }, [isAdminMode]);

  useEffect(() => {
    loadQuizFromDatabase();
  }, [loadQuizFromDatabase, isAdminMode]);

  // Realtime listeners on DB tables
  useEffect(() => {
    const roomCode = (
      globalAdminState.roomCode ||
      'ARCADE-88'
    )
      .trim()
      .toUpperCase();

    let reloadTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleReload = () => {
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => {
        void loadQuizFromDatabase();
      }, 150);
    };

    const quizChannel = supabase
      .channel(`quiz-db-sync-${roomCode}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quizzes' }, scheduleReload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stages' }, scheduleReload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quiz_participants' }, scheduleReload);

    // Admin needs stage_attempts updates for live results. Participants do not:
    // their own submit flow already refreshes authoritative state. Avoiding this
    // subscription prevents unnecessary full hydration/re-render cycles while
    // a participant is answering.
    if (isAdminMode) {
      quizChannel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'stage_attempts' },
        scheduleReload
      );
    }

    quizChannel.subscribe();

    return () => {
      if (reloadTimer) clearTimeout(reloadTimer);
      supabase.removeChannel(quizChannel);
    };
  }, [loadQuizFromDatabase]);

  const [participantId, setParticipantId] =
    useState<string>(() => {
      if (
        typeof window === 'undefined'
      ) {
        return '';
      }

      try {
        const stored =
          localStorage.getItem(
            STORAGE_KEY_PARTICIPANT_ID
          ) || '';

        const uuidPattern =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (
          stored &&
          uuidPattern.test(stored)
        ) {
          return stored;
        }

        localStorage.removeItem(
          STORAGE_KEY_PARTICIPANT_ID
        );

        localStorage.removeItem(
          STORAGE_KEY_QP_ID
        );

        localStorage.removeItem(
          STORAGE_KEY_ANSWERS
        );

        localStorage.removeItem(
          STORAGE_KEY_SUBMITTED
        );

        return '';
      } catch {
        return '';
      }
    });

  const [participantName, setParticipantName] =
    useState<string>(() => {
      if (
        typeof window === 'undefined'
      ) {
        return '';
      }

      try {
        return (
          localStorage.getItem(
            STORAGE_KEY_PARTICIPANT_NAME
          ) || ''
        );
      } catch {
        return '';
      }
    });

  const [
    selectedAnswers,
    setSelectedAnswers,
  ] = useState<
    Record<string, number>
  >(() => {
    if (
      typeof window === 'undefined'
    ) {
      return {};
    }

    try {
      const raw =
        localStorage.getItem(
          STORAGE_KEY_ANSWERS
        );

      return raw
        ? JSON.parse(raw)
        : {};
    } catch {
      return {};
    }
  });

  const [
    submittedStages,
    setSubmittedStages,
  ] = useState<
    Record<string, boolean>
  >(() => {
    if (
      typeof window === 'undefined'
    ) {
      return {};
    }

    try {
      const raw =
        localStorage.getItem(
          STORAGE_KEY_SUBMITTED
        );

      return raw
        ? JSON.parse(raw)
        : {};
    } catch {
      return {};
    }
  });

  const refreshParticipantCount =
    useCallback(async () => {
      const roomCode =
        globalAdminState.roomCode;

      const count =
        await fetchLiveParticipantCount(
          roomCode
        );

      setLiveParticipantCount(count);
    }, []);

  useEffect(() => {
    let mounted = true;

    refreshParticipantCount();

    const channel = supabase
      .channel(
        'participants-live-count'
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'quiz_participants',
        },
        async () => {
          if (!mounted) return;

          await refreshParticipantCount();
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(
        channel
      );
    };
  }, [refreshParticipantCount]);

  useEffect(() => {
    const handleEvent = (
      event: QuizEvent
    ) => {
      if (
        event.type ===
        'ROOM_UPDATED'
      ) {
        const publicState =
          event.payload;

        globalAdminState = {
          ...globalAdminState,
          ...publicState,
        };

        setAdminState({
          ...globalAdminState,
        });

        refreshParticipantCount();
      } else if (
        event.type ===
        'PARTICIPANT_JOINED'
      ) {
        setAdminState({
          ...globalAdminState,
        });

        refreshParticipantCount();
      } else if (
        event.type ===
        'STAGE_STARTED'
      ) {
        const startedStage =
          event.payload.stage;

        const deadline =
          event.payload.deadline;

        globalAdminState = {
          ...globalAdminState,
          currentStage:
            startedStage,
          stageLifecycle:
            'RUNNING',
          stageDeadline:
            deadline,
        };

        setAdminState({
          ...globalAdminState,
        });

        playRetroSound(
          'powerup'
        );

        setSubmittedStages(
          (previous) => {
            const updated = {
              ...previous,
              [startedStage]:
                false,
            };

            if (
              startedStage ===
              'STAGE_1'
            ) {
              try {
                localStorage.removeItem(
                  STORAGE_KEY_SUBMITTED
                );

                localStorage.removeItem(
                  STORAGE_KEY_ANSWERS
                );
              } catch {}

              setSelectedAnswers(
                {}
              );

              return {};
            }

            try {
              localStorage.setItem(
                STORAGE_KEY_SUBMITTED,
                JSON.stringify(
                  updated
                )
              );
            } catch {}

            return updated;
          }
        );
      } else if (
        event.type ===
        'STAGE_ENDED'
      ) {
        const endedStage = event.payload.stage;
        const qualifiedIds = event.payload.qualifiedIds || [];

        globalAdminState = {
          ...globalAdminState,
          currentStage:
            endedStage,
          stageLifecycle:
            'ENDED',
          stageDeadline:
            null,
          participants: globalAdminState.participants.map((p) => {
            if (p.status === 'ELIMINATED' || p.status === 'NOT_JOINED') return p;
            const isQual = qualifiedIds.includes(p.id);
            return {
              ...p,
              status: isQual ? 'QUALIFIED' : 'ELIMINATED',
            };
          }),
        };

        setAdminState({
          ...globalAdminState,
        });

        playRetroSound(
          'clear'
        );

        loadQuizFromDatabase();
      } else if (
        event.type ===
        'SIMULATE_DISCONNECT'
      ) {
        setSimulatedDisconnect(
          event.payload
            .disconnected
        );
      } else if (
        event.type ===
        'SECURITY_VIOLATION'
      ) {
        const payload = event.payload;
        const pid = payload.participantId;
        const strikes = payload.strikes;
        const isEliminated = Boolean(payload.eliminated);
        const maxStrikes = globalAdminState.proctoringConfig?.maxStrikes || 3;

        globalAdminState = {
          ...globalAdminState,
          participants: globalAdminState.participants.map((p) => {
            if (p.id !== pid) return p;

            const updatedStrikes = strikes !== undefined ? strikes : (p.securityStrikes || 0) + 1;
            const updatedLogs = payload.logs || [
              ...(p.securityLogs || []),
              {
                id: `sec-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
                type: payload.type,
                timestamp: new Date().toISOString(),
                message: payload.message,
                stage: payload.stage,
              },
            ];

            const eliminated = isEliminated || updatedStrikes >= maxStrikes;

            return {
              ...p,
              securityStrikes: updatedStrikes,
              securityLogs: updatedLogs,
              status: eliminated ? 'ELIMINATED' : p.status,
            };
          }),
        };

        setAdminState({
          ...globalAdminState,
        });

        // If local participant was eliminated, lock their submitted stage & update local cache
        const localPid = localStorage.getItem(STORAGE_KEY_PARTICIPANT_ID);
        if (localPid === pid) {
          try {
            localStorage.setItem(`retro_strikes_${pid}`, String(strikes));
          } catch {}
          if (isEliminated || strikes >= maxStrikes) {
            setSubmittedStages((prev) => {
              const next = { ...prev, [payload.stage]: true };
              try {
                localStorage.setItem(STORAGE_KEY_SUBMITTED, JSON.stringify(next));
              } catch {}
              return next;
            });
          }
        }
      } else if (
        event.type ===
        'RESET_QUIZ'
      ) {
        globalAdminState = {
          ...defaultAdminState,
        };

        setAdminState({
          ...globalAdminState,
        });

        setSelectedAnswers(
          {}
        );

        setSubmittedStages(
          {}
        );

        refreshParticipantCount();

        try {
          clearStage2QuestionDeadlines();
          clearSecurityStorage();
          localStorage.removeItem(
            STORAGE_KEY_ANSWERS
          );

          localStorage.removeItem(
            STORAGE_KEY_SUBMITTED
          );
        } catch {}
      }
    };

    subscribers.add(
      handleEvent
    );

    return () => {
      subscribers.delete(
        handleEvent
      );
    };
  }, [refreshParticipantCount]);

  const saveAnswers =
    useCallback(
      (
        newAnswers: Record<
          string,
          number
        >
      ) => {
        setSelectedAnswers(
          newAnswers
        );

        try {
          localStorage.setItem(
            STORAGE_KEY_ANSWERS,
            JSON.stringify(
              newAnswers
            )
          );
        } catch {}
      },
      []
    );

  const saveSubmissions =
    useCallback(
      (
        newSubmissions: Record<
          string,
          boolean
        >
      ) => {
        setSubmittedStages(
          newSubmissions
        );

        try {
          localStorage.setItem(
            STORAGE_KEY_SUBMITTED,
            JSON.stringify(
              newSubmissions
            )
          );
        } catch {}
      },
      []
    );

  // Helper to ensure stage attempt exists in Supabase
  const ensureStageAttempt =
    useCallback(
      async (
        stageNumber: 1 | 2 | 3
      ): Promise<
        string | null
      > => {
        try {
          const qpId =
            localStorage.getItem(
              STORAGE_KEY_QP_ID
            );

          const stageId =
            globalStageDbIds[
              stageNumber
            ];

          if (!qpId || !stageId) {
            return null;
          }

          const attemptId =
            await createStageAttempt(
              qpId,
              stageId
            );

          activeAttemptIdRef.current =
            attemptId;

          localStorage.setItem(
            `retro_attempt_${stageNumber}`,
            attemptId
          );

          return attemptId;
        } catch (e) {
          console.error(
            'Error creating stage attempt:',
            e
          );

          return null;
        }
      },
      []
    );

  const startStage =
    useCallback(
      async (
        stageId: StageId
      ) => {
        const stageNumber =
          getStageNumber(stageId);

        if (!stageNumber) return;

        const roomCode =
          globalAdminState.roomCode
            .trim()
            .toUpperCase();

        const quiz =
          await getQuizByRoomCode(
            roomCode
          );

        if (!quiz) {
          throw new Error(
            'QUIZ NOT FOUND'
          );
        }

        const stages =
          await getStages(
            quiz.id
          );

        const stage =
          stages.find(
            (item) =>
              Number(
                item.stage_number
              ) ===
              stageNumber
          );

        if (!stage) {
          throw new Error(
            `STAGE ${stageNumber} NOT FOUND`
          );
        }

        const configuredQuestionCount = Math.max(
          1,
          Number(stage.question_count ?? globalAdminState.stages[stageNumber].questionCount)
        );
        const configuredPerQuestion = Number(stage.per_question_seconds ?? globalAdminState.stages[stageNumber].perQuestionSeconds ?? 0);
        const configuredDuration = Number(stage.duration_seconds ?? globalAdminState.stages[stageNumber].durationSeconds);
        const durationSeconds = Math.max(
          1,
          String(stage.mode || '').toUpperCase() === 'TIME_ATTACK' && configuredPerQuestion > 0
            ? configuredQuestionCount * configuredPerQuestion
            : configuredDuration
        );

        const startedAt =
          new Date();

        const deadline =
          new Date(
            startedAt.getTime() +
              durationSeconds *
                1000
          );

        await deleteStageAttempts(
          stage.id
        );

        await updateSupabaseStage(
          stage.id,
          {
            status: 'RUNNING',
            started_at:
              startedAt.toISOString(),
            deadline:
              deadline.toISOString(),
            ended_at: null,
          }
        );

        await updateQuizRoom(
          roomCode,
          {
            current_stage:
              stageNumber,
            stage_status:
              'RUNNING',
            stage_started_at:
              startedAt.toISOString(),
            stage_ended_at: null,
          }
        );

        // Reset the status of all qualified / active participants in Supabase for the new stage
        try {
          await supabase
            .from('quiz_participants')
            .update({ status: 'ACTIVE' })
            .eq('quiz_id', quiz.id)
            .neq('status', 'ELIMINATED')
            .neq('status', 'NOT_JOINED');
        } catch (e) {
          console.error('Failed to reset participant stage status:', e);
        }

        // IMPORTANT:
        // Do NOT create stage_attempts for everyone here.
        // An attempt is created only when a participant answers.
        updateAdminState(
          (previous) => ({
            ...previous,
            currentStage:
              stageId,
            stageLifecycle:
              'RUNNING',
            stageDeadline:
              deadline.getTime(),
            participants:
              previous.participants.map(
                (
                  participant
                ): ParticipantRecord => {
                  if (
                    participant.status ===
                      'NOT_JOINED' ||
                    participant.status ===
                      'ELIMINATED'
                  ) {
                    return participant;
                  }

                  if (
                    stageNumber ===
                    1
                  ) {
                    return {
                      ...participant,
                      status:
                        'ACTIVE',
                      currentQuestionIndex: 0,
                      stage1Submitted:
                        false,
                      stage1Score: 0,
                      stage1TimeSeconds: 0,
                      answers: {},
                    };
                  }

                  if (
                    stageNumber ===
                    2
                  ) {
                    return {
                      ...participant,
                      status:
                        'ACTIVE',
                      currentQuestionIndex: 0,
                      stage2Submitted:
                        false,
                      stage2Score: 0,
                      stage2TimeSeconds: 0,
                    };
                  }

                  return {
                    ...participant,
                    status:
                      'ACTIVE',
                    currentQuestionIndex: 0,
                    stage3Submitted:
                      false,
                    stage3Score: 0,
                    stage3TimeSeconds: 0,
                  };
                }
              ),
          })
        );

        setSelectedAnswers(
          {}
        );

        setSubmittedStages(
          {}
        );

        activeAttemptIdRef.current =
          null;

        try {
          clearStage2QuestionDeadlines();
          localStorage.removeItem(
            STORAGE_KEY_ANSWERS
          );

          localStorage.removeItem(
            STORAGE_KEY_SUBMITTED
          );

          localStorage.removeItem(
            'retro_attempt_1'
          );

          localStorage.removeItem(
            'retro_attempt_2'
          );

          localStorage.removeItem(
            'retro_attempt_3'
          );
        } catch {}

        notifySubscribers({
          type: 'STAGE_STARTED',
          payload: {
            stage: stageId,
            deadline:
              deadline.getTime(),
          },
        });

        await loadQuizFromDatabase();
      },
      [loadQuizFromDatabase]
    );

  const endStage =
    useCallback(
      async (
        stageId: StageId
      ) => {
        const stageNumber =
          getStageNumber(stageId);

        if (!stageNumber) return;

        const roomCode =
          globalAdminState.roomCode
            .trim()
            .toUpperCase();

        const quiz =
          await getQuizByRoomCode(
            roomCode
          );

        if (!quiz) {
          throw new Error(
            'QUIZ NOT FOUND'
          );
        }

        const stages =
          await getStages(
            quiz.id
          );

        const stage =
          stages.find(
            (item) =>
              Number(
                item.stage_number
              ) ===
              stageNumber
          );

        if (!stage) {
          throw new Error(
            `STAGE ${stageNumber} NOT FOUND`
          );
        }

        const cutoff =
          Math.max(
            0,
            Math.floor(
              Number(
                globalAdminState
                  .stages[
                    stageNumber
                  ].cutoffLimit
              ) || 0
            )
          );

        const endedAt =
          new Date();

        // Close all in-flight attempts first. Their answers up to the stage
        // deadline remain valid and are included in the stage leaderboard.
        await finalizeActiveStageAttempts(stage.id);

        const results =
          await applyEliminationResults(
            stage.id,
            cutoff
          );

        await updateSupabaseStage(
          stage.id,
          {
            status: 'ENDED',
            deadline: null,
            ended_at:
              endedAt.toISOString(),
          }
        );

        await updateQuizRoom(
          roomCode,
          {
            stage_status:
              'ENDED',
            stage_ended_at:
              endedAt.toISOString(),
          }
        );

        const qualifiedIds = results.qualifiedIds || [];

        updateAdminState(
          (previous) => ({
            ...previous,
            stageLifecycle:
              'ENDED',
            stageDeadline:
              null,
            participants: previous.participants.map((p) => {
              if (p.status === 'ELIMINATED' || p.status === 'NOT_JOINED') return p;
              const isQual = qualifiedIds.includes(p.id);
              return {
                ...p,
                status: isQual ? 'QUALIFIED' : 'ELIMINATED',
              };
            }),
          })
        );

        notifySubscribers({
          type: 'STAGE_ENDED',
          payload: {
            stage: stageId,
            qualifiedIds,
          },
        });

        await loadQuizFromDatabase();
      },
      [loadQuizFromDatabase]
    );

  const joinParticipant =
    useCallback(
      async (
        roomCode: string,
        id: string,
        name: string
      ) => {
        const cleanRoomCode =
          roomCode
            .trim()
            .toUpperCase();

        const participantCode =
          id.trim().toUpperCase();

        const cleanName =
          name.trim().toUpperCase();

        if (!cleanRoomCode) {
          throw new Error(
            'ROOM CODE IS REQUIRED'
          );
        }

        if (!participantCode) {
          throw new Error(
            'PARTICIPANT CODE IS REQUIRED'
          );
        }

        if (!cleanName) {
          throw new Error(
            'PARTICIPANT NAME IS REQUIRED'
          );
        }

        if (
          cleanRoomCode !==
          globalAdminState.roomCode
            .trim()
            .toUpperCase()
        ) {
          throw new Error(
            'INVALID ROOM CODE // CABINET ACCESS DENIED'
          );
        }

        if (
          globalAdminState.isLocked
        ) {
          throw new Error(
            'ROOM IS LOCKED BY OPERATOR'
          );
        }

        const rpcResult =
          await registerParticipantRpc(
            cleanRoomCode,
            participantCode,
            cleanName
          );

        const registration =
          Array.isArray(rpcResult)
            ? rpcResult[0]
            : rpcResult;

        // NEVER use participantCode ("H", etc.) as a UUID.
        const serverParticipantId =
          registration?.participant_id;

        const quizParticipantId =
          registration?.quiz_participant_id;

        if (!serverParticipantId) {
          throw new Error(
            'PARTICIPANT LOGIN FAILED: RPC DID NOT RETURN participant_id'
          );
        }

        setParticipantId(
          serverParticipantId
        );

        setParticipantName(
          cleanName
        );

        setSelectedAnswers(
          {}
        );

        setSubmittedStages(
          {}
        );

        try {
          localStorage.setItem(
            STORAGE_KEY_PARTICIPANT_ID,
            serverParticipantId
          );

          localStorage.setItem(
            STORAGE_KEY_PARTICIPANT_NAME,
            cleanName
          );

          if (
            quizParticipantId
          ) {
            localStorage.setItem(
              STORAGE_KEY_QP_ID,
              quizParticipantId
            );
          }

          localStorage.removeItem(
            STORAGE_KEY_ANSWERS
          );

          localStorage.removeItem(
            STORAGE_KEY_SUBMITTED
          );
        } catch {}

        await loadQuizFromDatabase();

        await refreshParticipantCount();

        notifySubscribers({
          type: 'PARTICIPANT_JOINED',
          payload: {
            id: serverParticipantId,
            name: cleanName,
          },
        });

        playRetroSound(
          'coin'
        );

        return {
          participant_id:
            serverParticipantId,
          participant_code:
            participantCode,
          quiz_participant_id:
            quizParticipantId,
          name: cleanName,
        };
      },
      [
        loadQuizFromDatabase,
        refreshParticipantCount,
      ]
    );

  const selectOption =
    useCallback(
      async (
        questionId: string,
        optionIndex: number
      ) => {
        if (
          !Number.isInteger(optionIndex) ||
          optionIndex < -1 ||
          optionIndex > 3
        ) {
          return;
        }

        if (!participantId)
          return;

        if (
          globalAdminState
            .stageLifecycle !==
          'RUNNING'
        ) {
          return;
        }

        const stageNumber =
          getStageNumber(
            globalAdminState.currentStage
          );

        if (!stageNumber)
          return;

        const question =
          globalAdminState.questions.find(
            (item) =>
              item.id ===
                questionId &&
              item.stageNumber ===
                stageNumber
          );

        if (!question)
          return;

        // Stage 2 uses -1 as a local timeout/skip sentinel. It advances
        // without inventing an answer in Supabase.
        if (optionIndex === -1) {
          const updatedAnswers = {
            ...selectedAnswers,
            [questionId]: -1,
          };
          saveAnswers(updatedAnswers);
          questionStartedAtRef.current = Date.now();
          return;
        }

        const now =
          Date.now();

        const responseTime =
          Math.max(
            0,
            Math.floor(
              (now -
                questionStartedAtRef.current) /
                1000
            )
          );

        questionStartedAtRef.current =
          now;

        const updatedAnswers = {
          ...selectedAnswers,
          [questionId]:
            optionIndex,
        };

        saveAnswers(
          updatedAnswers
        );

        try {
          const qp =
            await getQuizParticipant(
              globalAdminState.roomCode,
              participantId
            );

          if (!qp) {
            throw new Error(
              'PARTICIPANT IS NOT REGISTERED IN THIS QUIZ'
            );
          }

          const stageId =
            globalStageDbIds[
              stageNumber
            ];

          if (!stageId) {
            throw new Error(
              `STAGE ${stageNumber} NOT FOUND`
            );
          }

          let attempt =
            await getStageAttempt(
              qp.id,
              stageId
            );

          if (!attempt) {
            await createStageAttempt(
              qp.id,
              stageId
            );

            attempt =
              await getStageAttempt(
                qp.id,
                stageId
              );
          }

          if (!attempt) {
            throw new Error(
              'FAILED TO CREATE STAGE ATTEMPT'
            );
          }

          if (
            attempt.status !==
            'ACTIVE'
          ) {
            return;
          }

          activeAttemptIdRef.current =
            attempt.id;

          const isCorrect =
            question.correctOptionIndex ===
            optionIndex;

          await saveAnswer(
            attempt.id,
            questionId,
            optionIndex,
            isCorrect,
            responseTime
          );

          // Local immediate display only.
          // Official score is recalculated from DB answers
          // on submission and after reload.
          updateAdminState(
            (
              previous
            ): AdminQuizState => {
              const updatedParticipants =
                previous.participants.map(
                  (
                    participant
                  ): ParticipantRecord => {
                    if (
                      participant.id !==
                      participantId
                    ) {
                      return participant;
                    }

                    const oldAnswer =
                      participant
                        .answers?.[
                        questionId
                      ];

                    const stageConfig =
                      previous.stages[stageNumber];

                    const correctPoints =
                      Number(stageConfig?.pointsPerCorrect ?? question.points ?? 0);
                    const negativePoints =
                      Math.abs(Number(stageConfig?.negativeMarking ?? question.negativePoints ?? 0));

                    const oldPoints =
                      oldAnswer === undefined
                        ? 0
                        : oldAnswer.isCorrect
                          ? correctPoints
                          : -negativePoints;

                    const newPoints =
                      isCorrect
                        ? correctPoints
                        : -negativePoints;

                    const delta =
                      newPoints -
                      oldPoints;

                    const next = {
                      ...participant,
                      answers: {
                        ...participant.answers,
                        [questionId]: {
                          selectedOption:
                            optionIndex,
                          isCorrect,
                          timeSeconds:
                            responseTime,
                          submittedAt:
                            new Date().toISOString(),
                        },
                      },
                    };

                    if (
                      stageNumber ===
                      1
                    ) {
                      next.stage1Score =
                        participant.stage1Score +
                        delta;
                    }

                    if (
                      stageNumber ===
                      2
                    ) {
                      next.stage2Score =
                        participant.stage2Score +
                        delta;
                    }

                    if (
                      stageNumber ===
                      3
                    ) {
                      next.stage3Score =
                        participant.stage3Score +
                        delta;
                    }

                    next.totalScore =
                      next.stage1Score +
                      next.stage2Score +
                      next.stage3Score;

                    return next;
                  }
                );

              return {
                ...previous,
                participants:
                  calculateOverallRanks(
                    updatedParticipants
                  ),
              };
            }
          );

          notifySubscribers({
            type: 'PARTICIPANT_ANSWERED',
            payload: {
              participantId,
              questionId,
              optionIndex,
            },
          });

          playRetroSound(
            'select'
          );
        } catch (error) {
          console.error(
            'Failed to save answer:',
            error
          );

          // If the DB write failed,
          // discard the optimistic answer.
          await loadQuizFromDatabase();
        }
      },
      [
        participantId,
        selectedAnswers,
        saveAnswers,
        loadQuizFromDatabase,
      ]
    );

  const submitStage =
    useCallback(
      async (
        stageId: StageId
      ) => {
        const stageNumber =
          getStageNumber(stageId);

        if (
          !stageNumber ||
          !participantId
        ) {
          return;
        }

        if (
          submittedStages[stageId]
        ) {
          return;
        }

        try {
          const qp =
            await getQuizParticipant(
              globalAdminState.roomCode,
              participantId
            );

          if (!qp) {
            throw new Error(
              'PARTICIPANT NOT FOUND'
            );
          }

          const stageDbId =
            globalStageDbIds[
              stageNumber
            ];

          if (!stageDbId) {
            throw new Error(
              `STAGE ${stageNumber} NOT FOUND`
            );
          }

          let attempt =
            await getStageAttempt(
              qp.id,
              stageDbId
            );

          // Submitting an untouched stage creates a zero-answer attempt.
          // It is visible as submitted, but it is NOT eligible to qualify.
          if (!attempt) {
            await createStageAttempt(
              qp.id,
              stageDbId
            );

            attempt =
              await getStageAttempt(
                qp.id,
                stageDbId
              );
          }

          if (!attempt) {
            throw new Error(
              'FAILED TO CREATE STAGE ATTEMPT'
            );
          }

          if (
            attempt.status ===
              'SUBMITTED' ||
            attempt.status ===
              'TIMED_OUT'
          ) {
            saveSubmissions({
              ...submittedStages,
              [stageId]: true,
            });

            return;
          }

          const stageQuestions =
            globalAdminState.questions.filter(
              (question) =>
                question.stageNumber ===
                stageNumber
            );

          /*
           * FIX:
           *
           * SupabaseStageAttempt does not expose `answers`.
           * getParticipantAttempts() returns the attempts with
           * their answer records, so fetch those and use the
           * matching attempt.
           */
          const participantAttempts =
            await getParticipantAttempts(
              qp.id
            );

          const attemptWithAnswers =
            participantAttempts.find(
              (item) =>
                item.id === attempt.id
            );

          const answersByQuestion =
            new Map(
              (
                (attemptWithAnswers
                  ?.answers ||
                  []) as any[]
              ).map(
                (answer) => [
                  answer.question_id,
                  answer,
                ]
              )
            );

          let computedScore = 0;

          for (
            const question of
              stageQuestions
          ) {
            const answer =
              answersByQuestion.get(
                question.id
              );

            if (!answer)
              continue;

            if (
              Boolean(
                answer.is_correct
              )
            ) {
              computedScore +=
                Number(
                  question.points ??
                    0
                );
            } else {
              computedScore -=
                Math.abs(
                  Number(
                    question.negativePoints ??
                      0
                  )
                );
            }
          }

          await completeStageAttempt(
            attempt.id,
            stageDbId,
            'SUBMITTED'
          );

          await updateQuizParticipantStatus(
            qp.id,
            'SUBMITTED'
          );

          saveSubmissions({
            ...submittedStages,
            [stageId]: true,
          });

          activeAttemptIdRef.current =
            null;

          try {
            localStorage.removeItem(
              STORAGE_KEY_ANSWERS
            );
          } catch {}

          notifySubscribers({
            type: 'PARTICIPANT_SUBMITTED',
            payload: {
              participantId,
              stage: stageId,
            },
          });

          playRetroSound(
            'lockin'
          );

          await loadQuizFromDatabase();
        } catch (error) {
          console.error(
            'Failed to submit stage:',
            error
          );

          throw error;
        }
      },
      [
        participantId,
        submittedStages,
        saveSubmissions,
        loadQuizFromDatabase,
      ]
    );

  const reportSecurityViolation =
    useCallback(
      async (
        type: SecurityViolationType,
        message: string
      ) => {
        const stage =
          globalAdminState.currentStage;

        const logEntry:
          SecurityViolationLog = {
          id: `sec-${Date.now()}-${Math.random()
            .toString(36)
            .substring(2, 8)}`,
          type,
          timestamp:
            new Date().toISOString(),
          message,
          stage,
        };

        let newStrikes = 0;
        let isEliminated = false;
        let finalLogs: SecurityViolationLog[] = [logEntry];

        updateAdminState(
          (previous) => ({
            ...previous,
            participants:
              previous.participants.map(
                (participant) => {
                  if (
                    participant.id !==
                    participantId
                  ) {
                    return participant;
                  }

                  const updatedStrikes =
                    (participant.securityStrikes ||
                      0) + 1;

                  newStrikes =
                    updatedStrikes;

                  const updatedLogs =
                    [
                      ...(participant.securityLogs ||
                        []),
                      logEntry,
                    ];
                  finalLogs = updatedLogs;

                  const maxStrikes =
                    previous
                      .proctoringConfig
                      .maxStrikes || 3;

                  const eliminated =
                    updatedStrikes >=
                    maxStrikes;
                  isEliminated = eliminated;

                  return {
                    ...participant,
                    securityStrikes:
                      updatedStrikes,
                    securityLogs:
                      updatedLogs,
                    status:
                      eliminated
                        ? 'ELIMINATED'
                        : participant.status,
                  };
                }
              ),
          })
        );

        // updateAdminState broadcasts the change for other clients. Keep the
        // local React state in sync immediately so the participant HUD/header
        // reflects the new strike without waiting for another event cycle.
        setAdminState({ ...globalAdminState });

        // Persist strikes and logs to localStorage
        try {
          localStorage.setItem(`retro_strikes_${participantId}`, String(newStrikes));
          localStorage.setItem(`retro_logs_${participantId}`, JSON.stringify(finalLogs));
        } catch {}

        // If eliminated, update Supabase & complete active attempt
        if (isEliminated) {
          try {
            const qpId = localStorage.getItem(STORAGE_KEY_QP_ID);
            if (qpId) {
              await updateQuizParticipantStatus(qpId, 'ELIMINATED');
            }
            if (activeAttemptIdRef.current) {
  const stageNumber = getStageNumber(stage);
  const stageDbId = stageNumber
    ? globalStageDbIds[stageNumber]
    : '';

  if (stageDbId) {
    await completeStageAttempt(
      activeAttemptIdRef.current,
      stageDbId,
      'TIMED_OUT'
    );
  }
}
          } catch (e) {
            console.error('Failed to sync elimination to Supabase:', e);
          }

          setSubmittedStages((previous) => {
            const updated = {
              ...previous,
              [stage]: true,
            };
            try {
              localStorage.setItem(STORAGE_KEY_SUBMITTED, JSON.stringify(updated));
            } catch {}
            return updated;
          });
        }

        notifySubscribers({
          type: 'SECURITY_VIOLATION',
          payload: {
            participantId,
            type,
            strikes:
              newStrikes,
            message,
            stage,
            eliminated: isEliminated,
            logs: finalLogs,
          },
        });
      },
      [participantId]
    );

  const updateProctoringConfig =
    useCallback(
      (
        config: Partial<ProctoringConfig>
      ) => {
        updateAdminState(
          (previous) => ({
            ...previous,
            proctoringConfig: {
              ...previous.proctoringConfig,
              ...config,
            },
          })
        );
      },
      []
    );

  const updateQuizInfo =
    useCallback(
      async (
        name: string,
        code: string,
        maxParticipants: number,
        locked: boolean
      ) => {
        const cleanName =
          name.trim();

        const cleanCode =
          code.trim().toUpperCase();

        const cleanMaxParticipants =
          Math.min(
            100,
            Math.max(
              1,
              Math.floor(maxParticipants)
            )
          );

        if (!cleanName) {
          throw new Error(
            'QUIZ NAME IS REQUIRED'
          );
        }

        if (!cleanCode) {
          throw new Error(
            'ROOM CODE IS REQUIRED'
          );
        }

        const roomCode =
          globalAdminState.roomCode;

        await updateQuizRoom(
          roomCode,
          {
            name: cleanName,
            room_code: cleanCode,
            max_participants:
              cleanMaxParticipants,
            is_locked: locked,
          }
        );

        updateAdminState(
          (previous) => ({
            ...previous,
            quizName:
              cleanName,
            roomCode:
              cleanCode,
            maxParticipants:
              cleanMaxParticipants,
            isLocked: locked,
          })
        );
      },
      []
    );

  const updateStageConfig =
    useCallback(
      async (
        stageNumber: 1 | 2 | 3,
        config: Partial<StageConfig>
      ) => {
        const stageDbId =
          globalStageDbIds[
            stageNumber
          ];

        if (stageDbId) {
          await updateSupabaseStage(
            stageDbId,
            {
              title:
                config.title,
              subtitle:
                config.subtitle,
              mode:
                config.mode,
              question_count:
                config.questionCount,
              duration_seconds:
                config.durationSeconds,
              per_question_seconds:
                config.perQuestionSeconds,
              points_per_correct:
                config.pointsPerCorrect,
              negative_marking:
                config.negativeMarking,
            }
          );
        }

        updateAdminState(
          (previous) => ({
            ...previous,
            stages: {
              ...previous.stages,
              [stageNumber]: {
                ...previous.stages[
                  stageNumber
                ],
                ...config,
              },
            },
          })
        );
      },
      []
    );

  const updateQuestionsList =
    useCallback(
      async (
        questions: AdminQuestion[]
      ) => {
        updateAdminState(
          (previous) => ({
            ...previous,
            questions,
          })
        );
      },
      []
    );

  const resetAllState =
    useCallback(async () => {
      const roomCode = globalAdminState.roomCode;

      try {
        const quiz = await getQuizByRoomCode(roomCode);
        if (quiz) {
          const stages = await getStages(quiz.id);
          for (const stage of stages) {
            await deleteStageAttempts(stage.id);
            await updateSupabaseStage(stage.id, {
              status: 'IDLE',
              deadline: null,
              started_at: null,
              ended_at: null,
            });
          }

          await updateQuizRoom(roomCode, {
            current_stage: 0,
            stage_status: 'IDLE',
            stage_started_at: null,
            stage_ended_at: null,
          });
        }

        globalAdminState = {
          ...defaultAdminState,
          quizName: globalAdminState.quizName,
          roomCode: globalAdminState.roomCode,
          maxParticipants: globalAdminState.maxParticipants,
          currentStage: 'LOBBY',
          stageLifecycle: 'IDLE',
          stageDeadline: null,
          participants: [],
        };

        setAdminState({ ...globalAdminState });
        setSelectedAnswers({});
        setSubmittedStages({});

        try {
          clearSecurityStorage();
          localStorage.removeItem(STORAGE_KEY_ANSWERS);
          localStorage.removeItem(STORAGE_KEY_SUBMITTED);
          localStorage.removeItem('retro_attempt_1');
          localStorage.removeItem('retro_attempt_2');
          localStorage.removeItem('retro_attempt_3');
        } catch {}

        notifySubscribers({
          type: 'RESET_QUIZ',
          payload: {},
        });

        await loadQuizFromDatabase();
        await refreshParticipantCount();
      } catch (error) {
        console.error('Failed to reset quiz:', error);
        throw error;
      }
    }, [loadQuizFromDatabase, refreshParticipantCount]);

  const toggleSimulatedDisconnect =
    useCallback(
      (value?: boolean) => {
        const nextValue =
          typeof value ===
          'boolean'
            ? value
            : !simulatedDisconnect;

        setSimulatedDisconnect(
          nextValue
        );

        notifySubscribers({
          type: 'SIMULATE_DISCONNECT',
          payload: {
            disconnected:
              nextValue,
          },
        });
      },
      [simulatedDisconnect]
    );

  const participantState =
    deriveParticipantViewState(
      participantId,
      participantName,
      selectedAnswers,
      submittedStages,
      simulatedDisconnect,
      liveParticipantCount
    );

  return {
    adminState,
    participantState,
    participantId,
    participantName,
    selectedAnswers,
    submittedStages,
    simulatedDisconnect,
    liveParticipantCount,
    refreshParticipantCount,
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
    setParticipantId,
    setParticipantName,
    ensureStageAttempt,
    loadQuizFromDatabase,
    quizHydrated,
  };
}
