import { createClient, RealtimeChannel } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

if (!supabaseUrl) throw new Error('VITE_SUPABASE_URL is missing');
if (!supabaseAnonKey) throw new Error('VITE_SUPABASE_ANON_KEY is missing');

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 20,
    },
  },
});

export interface SupabaseQuiz {
  id: string;
  name?: string | null;
  room_code: string;
  max_participants?: number | null;
  is_locked?: boolean | null;
  current_stage?: number | string | null;
  stage_status?: string | null;
  stage_started_at?: string | null;
  stage_ended_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SupabaseStage {
  id: string;
  quiz_id: string;
  stage_number: number;
  title?: string | null;
  subtitle?: string | null;
  mode?: string | null;
  question_count?: number | null;
  duration_seconds?: number | null;
  per_question_seconds?: number | null;
  points_per_correct?: number | null;
  negative_marking?: number | null;
  qualification_limit?: number | null;
  status?: string | null;
  deadline?: string | null;
  started_at?: string | null;
  ended_at?: string | null;
  created_at?: string;
}

export interface SupabaseParticipant {
  id: string;
  participant_code: string;
  name: string;
  avatar_seed?: string | null;
  created_at?: string;
}

export interface SupabaseQuizParticipant {
  id: string;
  quiz_id: string;
  participant_id: string;
  status?: string | null;
  joined_at?: string;
  participants?: SupabaseParticipant | null;
}

export interface SupabaseQuestion {
  id: string;
  stage_id: string;
  question_number: number;
  prompt: string;
  code_snippet?: string | null;
  correct_option_index: number;
  points?: number | null;
  negative_points?: number | null;
  category?: string | null;
  created_at?: string;
  question_options?: SupabaseQuestionOption[];
}

export interface SupabaseQuestionOption {
  id: string;
  question_id: string;
  option_index: number;
  option_text: string;
}

export interface SupabaseStageAttempt {
  id: string;
  quiz_participant_id: string;
  stage_id: string;
  score?: number | null;
  status?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  rank?: number | null;
}

export interface SupabaseAnswer {
  id?: string;
  stage_attempt_id: string;
  question_id: string;
  selected_option_index: number;
  is_correct?: boolean | null;
  response_time_seconds?: number | null;
}

export interface StageAttemptWithAnswers extends SupabaseStageAttempt {
  answers: SupabaseAnswer[];
}

function cleanRoomCode(value: string): string {
  return value.trim().toUpperCase();
}

function cleanParticipantCode(value: string): string {
  return value.trim().toUpperCase();
}

function cleanName(value: string): string {
  return value.trim().toUpperCase();
}

function unwrap<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export async function getQuizByRoomCode(roomCode: string): Promise<SupabaseQuiz | null> {
  const code = cleanRoomCode(roomCode);
  if (!code) return null;

  const { data, error } = await supabase
    .from('quizzes')
    .select('*')
    .eq('room_code', code)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function registerParticipant(
  roomCode: string,
  participantCode: string,
  name: string
) {
  const cleanCode = cleanRoomCode(roomCode);
  const cleanParticipant = cleanParticipantCode(participantCode);
  const cleanParticipantName = cleanName(name);

  if (!cleanCode) throw new Error('ROOM CODE IS REQUIRED');
  if (!cleanParticipant) throw new Error('PARTICIPANT CODE IS REQUIRED');
  if (!cleanParticipantName) throw new Error('PARTICIPANT NAME IS REQUIRED');

  const { data, error } = await supabase.rpc('register_participant', {
    p_room_code: cleanCode,
    p_participant_code: cleanParticipant,
    p_name: cleanParticipantName,
  });

  if (error) throw new Error(error.message);
  return data;
}

export async function getParticipant(participantCode: string): Promise<SupabaseParticipant | null> {
  const code = cleanParticipantCode(participantCode);
  if (!code) return null;

  const { data, error } = await supabase
    .from('participants')
    .select('id, participant_code, name, avatar_seed, created_at')
    .eq('participant_code', code)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function getParticipantById(participantId: string): Promise<SupabaseParticipant | null> {
  if (!participantId) return null;

  const { data, error } = await supabase
    .from('participants')
    .select('id, participant_code, name, avatar_seed, created_at')
    .eq('id', participantId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function getQuizParticipant(
  roomCode: string,
  participantId: string
): Promise<SupabaseQuizParticipant | null> {
  const quiz = await getQuizByRoomCode(roomCode);
  if (!quiz) return null;

  const { data, error } = await supabase
    .from('quiz_participants')
    .select(`
      id,
      quiz_id,
      participant_id,
      status,
      joined_at,
      participants (
        id,
        participant_code,
        name,
        avatar_seed,
        created_at
      )
    `)
    .eq('quiz_id', quiz.id)
    .eq('participant_id', participantId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    id: data.id,
    quiz_id: data.quiz_id,
    participant_id: data.participant_id,
    status: data.status,
    joined_at: data.joined_at,
    participants: unwrap(data.participants as SupabaseParticipant | SupabaseParticipant[] | null),
  };
}

export async function getParticipants(roomCode: string): Promise<SupabaseQuizParticipant[]> {
  const quiz = await getQuizByRoomCode(roomCode);
  if (!quiz) return [];

  const { data, error } = await supabase
    .from('quiz_participants')
    .select(`
      id,
      quiz_id,
      participant_id,
      status,
      joined_at,
      participants (
        id,
        participant_code,
        name,
        avatar_seed,
        created_at
      )
    `)
    .eq('quiz_id', quiz.id)
    .order('joined_at', { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    id: row.id,
    quiz_id: row.quiz_id,
    participant_id: row.participant_id,
    status: row.status,
    joined_at: row.joined_at,
    participants: unwrap(row.participants as SupabaseParticipant | SupabaseParticipant[] | null),
  }));
}

export async function getParticipantCount(roomCode: string): Promise<number> {
  const quiz = await getQuizByRoomCode(roomCode);
  if (!quiz) return 0;

  const { count, error } = await supabase
    .from('quiz_participants')
    .select('id', { count: 'exact', head: true })
    .eq('quiz_id', quiz.id);

  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function updateQuizParticipantStatus(
  quizParticipantId: string,
  status: string
) {
  const { error } = await supabase
    .from('quiz_participants')
    .update({ status })
    .eq('id', quizParticipantId);

  if (error) throw new Error(error.message);
}

export async function updateQuizRoom(
  roomCode: string,
  updates: Partial<SupabaseQuiz>
) {
  const quiz = await getQuizByRoomCode(roomCode);
  if (!quiz) throw new Error('QUIZ ROOM NOT FOUND');

  const { id, created_at, ...safeUpdates } = updates;
  void id;
  void created_at;

  const { data, error } = await supabase
    .from('quizzes')
    .update({
      ...safeUpdates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', quiz.id)
    .select()
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function getStage(
  quizId: string,
  stageNumber: 1 | 2 | 3
): Promise<SupabaseStage | null> {
  const { data, error } = await supabase
    .from('stages')
    .select('*')
    .eq('quiz_id', quizId)
    .eq('stage_number', stageNumber)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function getStages(quizId: string): Promise<SupabaseStage[]> {
  const { data, error } = await supabase
    .from('stages')
    .select('*')
    .eq('quiz_id', quizId)
    .order('stage_number', { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function updateStage(
  stageId: string,
  updates: Partial<SupabaseStage>
) {
  const { id, quiz_id, stage_number, created_at, ...safeUpdates } = updates;
  void id;
  void quiz_id;
  void stage_number;
  void created_at;

  const { data, error } = await supabase
    .from('stages')
    .update(safeUpdates)
    .eq('id', stageId)
    .select()
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Participant-safe question loader.
 * Deliberately omits correct_option_index and admin scoring fields.
 */
export async function getParticipantQuestionsForStage(
  stageId: string
): Promise<Array<{
  id: string;
  stage_id: string;
  question_number: number;
  prompt: string;
  code_snippet?: string | null;
  category?: string | null;
  question_options: Array<{
    id: string;
    question_id: string;
    option_index: number;
    option_text: string;
  }>;
}>> {
  const { data, error } = await supabase
    .from('questions')
    .select(`
      id,
      stage_id,
      question_number,
      prompt,
      code_snippet,
      category,
      question_options (
        id,
        question_id,
        option_index,
        option_text
      )
    `)
    .eq('stage_id', stageId)
    .order('question_number', { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((question) => ({
    ...question,
    question_options: (question.question_options ?? []).sort(
      (a, b) => a.option_index - b.option_index
    ),
  }));
}

export async function getQuestionsForStage(stageId: string): Promise<SupabaseQuestion[]> {
  const { data, error } = await supabase
    .from('questions')
    .select(`
      id,
      stage_id,
      question_number,
      prompt,
      code_snippet,
      correct_option_index,
      points,
      negative_points,
      category,
      created_at,
      question_options (
        id,
        question_id,
        option_index,
        option_text
      )
    `)
    .eq('stage_id', stageId)
    .order('question_number', { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((question) => ({
    ...question,
    question_options: (question.question_options ?? []).sort(
      (a, b) => a.option_index - b.option_index
    ),
  }));
}

export async function getAllQuestions(quizId: string): Promise<SupabaseQuestion[]> {
  const stages = await getStages(quizId);
  const chunks = await Promise.all(stages.map((stage) => getQuestionsForStage(stage.id)));
  return chunks.flat().sort((a, b) => {
    if (a.stage_id !== b.stage_id) return a.stage_id.localeCompare(b.stage_id);
    return a.question_number - b.question_number;
  });
}

export async function getQuizContent(roomCode: string) {
  const quiz = await getQuizByRoomCode(roomCode);
  if (!quiz) return null;

  const stages = await getStages(quiz.id);
  const questions = (
    await Promise.all(stages.map((stage) => getQuestionsForStage(stage.id)))
  ).flat();

  return { quiz, stages, questions };
}

export async function deleteStageAttempts(stageId: string) {
  const { data: attempts, error: fetchError } = await supabase
    .from('stage_attempts')
    .select('id')
    .eq('stage_id', stageId);

  if (fetchError) throw new Error(fetchError.message);

  const ids = (attempts ?? []).map((item) => item.id);
  if (ids.length > 0) {
    const { error: answerError } = await supabase
      .from('answers')
      .delete()
      .in('stage_attempt_id', ids);

    if (answerError) throw new Error(answerError.message);
  }

  const { error } = await supabase
    .from('stage_attempts')
    .delete()
    .eq('stage_id', stageId);

  if (error) throw new Error(error.message);
}

export async function getStageAttempt(
  quizParticipantId: string,
  stageId: string
): Promise<SupabaseStageAttempt | null> {
  const { data, error } = await supabase
    .from('stage_attempts')
    .select('*')
    .eq('quiz_participant_id', quizParticipantId)
    .eq('stage_id', stageId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function createStageAttempt(
  quizParticipantId: string,
  stageId: string,
  startedAt?: string
): Promise<string> {
  const existing = await getStageAttempt(quizParticipantId, stageId);

  if (existing) {
    if (existing.status === 'ACTIVE') return existing.id;
    if (existing.status === 'SUBMITTED') return existing.id;
    if (existing.status === 'TIMED_OUT') return existing.id;
  }

  const { data, error } = await supabase
    .from('stage_attempts')
    .insert({
      quiz_participant_id: quizParticipantId,
      stage_id: stageId,
      score: 0,
      status: 'ACTIVE',
      started_at: startedAt ?? new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error) throw new Error(error.message);
  return data.id;
}

export async function getStageAttemptAnswers(
  stageAttemptId: string
): Promise<SupabaseAnswer[]> {
  const { data, error } = await supabase
    .from('answers')
    .select('*')
    .eq('stage_attempt_id', stageAttemptId);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getParticipantAttempts(
  quizParticipantId: string
): Promise<StageAttemptWithAnswers[]> {
  const { data, error } = await supabase
    .from('stage_attempts')
    .select('*')
    .eq('quiz_participant_id', quizParticipantId);

  if (error) throw new Error(error.message);

  const attempts = data ?? [];
  const withAnswers = await Promise.all(
    attempts.map(async (attempt) => ({
      ...attempt,
      answers: await getStageAttemptAnswers(attempt.id),
    }))
  );

  return withAnswers;
}

export async function getAllQuizAttempts(
  quizId: string
): Promise<StageAttemptWithAnswers[]> {
  // One joined query for the admin dashboard. The old implementation did
  // one query per participant plus one query per attempt's answers, which
  // becomes painfully slow with 100 participants.
  const { data, error } = await supabase
    .from('stage_attempts')
    .select(`
      id,
      quiz_participant_id,
      stage_id,
      score,
      status,
      started_at,
      completed_at,
      rank,
      answers (
        id,
        stage_attempt_id,
        question_id,
        selected_option_index,
        is_correct,
        response_time_seconds
      ),
      quiz_participants!inner (
        id,
        quiz_id
      )
    `)
    .eq('quiz_participants.quiz_id', quizId);

  if (error) throw new Error(error.message);

  return (data ?? []).map((attempt: any) => ({
    id: attempt.id,
    quiz_participant_id: attempt.quiz_participant_id,
    stage_id: attempt.stage_id,
    score: attempt.score,
    status: attempt.status,
    started_at: attempt.started_at,
    completed_at: attempt.completed_at,
    rank: attempt.rank,
    answers: (attempt.answers ?? []) as SupabaseAnswer[],
  }));
}

export async function getParticipantsByQuizId(
  quizId: string
): Promise<SupabaseQuizParticipant[]> {
  const { data, error } = await supabase
    .from('quiz_participants')
    .select(`
      id,
      quiz_id,
      participant_id,
      status,
      joined_at,
      participants (
        id,
        participant_code,
        name,
        avatar_seed,
        created_at
      )
    `)
    .eq('quiz_id', quizId)
    .order('joined_at', { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    id: row.id,
    quiz_id: row.quiz_id,
    participant_id: row.participant_id,
    status: row.status,
    joined_at: row.joined_at,
    participants: unwrap(row.participants as SupabaseParticipant | SupabaseParticipant[] | null),
  }));
}

export async function saveAnswer(
  stageAttemptId: string,
  questionId: string,
  selectedOptionIndex: number,
  isCorrect: boolean,
  responseTimeSeconds: number
): Promise<void> {
  if (!Number.isInteger(selectedOptionIndex) || selectedOptionIndex < 0 || selectedOptionIndex > 3) {
    throw new Error('INVALID OPTION INDEX');
  }

  const { error } = await supabase
    .from('answers')
    .upsert(
      {
        stage_attempt_id: stageAttemptId,
        question_id: questionId,
        selected_option_index: selectedOptionIndex,
        is_correct: isCorrect,
        response_time_seconds: Math.max(0, Number(responseTimeSeconds) || 0),
      },
      {
        onConflict: 'stage_attempt_id,question_id',
      }
    );

  if (error) throw new Error(error.message);
}

export async function calculateStageAttemptScore(
  stageAttemptId: string,
  stageId: string
): Promise<{
  score: number;
  answered: number;
  correct: number;
  incorrect: number;
  totalTimeSeconds: number;
}> {
  const [answers, questions] = await Promise.all([
    getStageAttemptAnswers(stageAttemptId),
    getQuestionsForStage(stageId),
  ]);

  const { data: stageRow, error: stageError } = await supabase
    .from('stages')
    .select('points_per_correct, negative_marking')
    .eq('id', stageId)
    .maybeSingle();

  if (stageError) throw new Error(stageError.message);

  // Stage configuration is the scoring authority.
  const pointsPerCorrect = Number(stageRow?.points_per_correct ?? 1);
  const negativeMarking = Math.abs(Number(stageRow?.negative_marking ?? 0));

  const questionMap = new Map(
    questions.map((question) => [question.id, question])
  );

  let score = 0;
  let correct = 0;
  let incorrect = 0;
  let totalTimeSeconds = 0;

  for (const answer of answers) {
    const question = questionMap.get(answer.question_id);
    if (!question) continue;

    const isCorrect =
      answer.selected_option_index === question.correct_option_index;

    score += isCorrect ? pointsPerCorrect : -negativeMarking;
    totalTimeSeconds += Math.max(
      0,
      Number(answer.response_time_seconds ?? 0)
    );

    if (isCorrect) correct += 1;
    else incorrect += 1;
  }

  return {
    score,
    answered: answers.length,
    correct,
    incorrect,
    totalTimeSeconds,
  };
}

export async function completeStageAttempt(
  stageAttemptId: string,
  stageId: string,
  status: 'SUBMITTED' | 'TIMED_OUT' = 'SUBMITTED'
) {
  const result = await calculateStageAttemptScore(stageAttemptId, stageId);

  const { data: attempt, error: attemptError } = await supabase
    .from('stage_attempts')
    .select('started_at')
    .eq('id', stageAttemptId)
    .single();

  if (attemptError) throw new Error(attemptError.message);

  const completedAt = new Date().toISOString();
  const startedAtMs = attempt.started_at
    ? new Date(attempt.started_at).getTime()
    : Date.now();

  const durationSeconds = Math.max(
    result.totalTimeSeconds,
    Math.floor((new Date(completedAt).getTime() - startedAtMs) / 1000)
  );

  const { error } = await supabase
    .from('stage_attempts')
    .update({
      score: result.score,
      status,
      completed_at: completedAt,
    })
    .eq('id', stageAttemptId);

  if (error) throw new Error(error.message);

  return {
    ...result,
    completedAt,
    durationSeconds,
  };
}

export async function finalizeActiveStageAttempts(stageId: string): Promise<void> {
  const { data: activeAttempts, error } = await supabase
    .from('stage_attempts')
    .select('id')
    .eq('stage_id', stageId)
    .eq('status', 'ACTIVE');

  if (error) throw new Error(error.message);

  // Stage end is authoritative: anyone who has not submitted is closed as
  // TIMED_OUT and their answers up to that moment are scored normally.
  await Promise.all(
    (activeAttempts ?? []).map((attempt) =>
      completeStageAttempt(attempt.id, stageId, 'TIMED_OUT')
    )
  );
}

export interface StageResult {
  quiz_participant_id: string;
  participant_name: string;
  participant_code: string;
  score: number;
  completed_at: string | null;
  started_at: string | null;
  total_response_time: number;
  duration_seconds: number;
  rank: number;
  status: string;
}

export async function getStageResults(stageId: string): Promise<StageResult[]> {
  const { data, error } = await supabase
    .from('stage_attempts')
    .select(`
      id,
      quiz_participant_id,
      score,
      status,
      started_at,
      completed_at,
      quiz_participants (
        id,
        status,
        participants (
          name,
          participant_code
        )
      ),
      answers (
        response_time_seconds
      )
    `)
    .eq('stage_id', stageId);

  if (error) throw new Error(error.message);

  const results: StageResult[] = (data ?? []).map((attempt) => {
    const qp = unwrap(
      attempt.quiz_participants as unknown as
        | {
            id: string;
            status: string;
            participants:
              | { name: string; participant_code: string }
              | { name: string; participant_code: string }[]
              | null;
          }
        | {
            id: string;
            status: string;
            participants:
              | { name: string; participant_code: string }
              | { name: string; participant_code: string }[]
              | null;
          }[]
        | null
    );

    const person = qp
      ? unwrap(
          qp.participants as
            | { name: string; participant_code: string }
            | { name: string; participant_code: string }[]
            | null
        )
      : null;

    const answers = (attempt.answers ?? []) as {
      response_time_seconds?: number | null;
    }[];

    const totalResponseTime = answers.reduce(
      (sum, answer) => sum + Math.max(0, Number(answer.response_time_seconds ?? 0)),
      0
    );

    const startedMs = attempt.started_at
      ? new Date(attempt.started_at).getTime()
      : 0;
    const completedMs = attempt.completed_at
      ? new Date(attempt.completed_at).getTime()
      : Date.now();

    return {
      quiz_participant_id: attempt.quiz_participant_id,
      participant_name: person?.name ?? 'UNKNOWN',
      participant_code: person?.participant_code ?? '',
      score: Number(attempt.score ?? 0),
      completed_at: attempt.completed_at ?? null,
      started_at: attempt.started_at ?? null,
      total_response_time: totalResponseTime,
      duration_seconds: startedMs > 0
        ? Math.max(0, Math.floor((completedMs - startedMs) / 1000))
        : totalResponseTime,
      rank: 0,
      status: qp?.status ?? attempt.status ?? '',
    };
  });

  results.sort((a, b) => {
    const aCompleted = a.status === 'SUBMITTED' || a.status === 'TIMED_OUT';
    const bCompleted = b.status === 'SUBMITTED' || b.status === 'TIMED_OUT';
    if (!aCompleted && bCompleted) return 1;
    if (aCompleted && !bCompleted) return -1;
    if (b.score !== a.score) return b.score - a.score;
    if (a.duration_seconds !== b.duration_seconds) {
      return a.duration_seconds - b.duration_seconds;
    }
    return a.total_response_time - b.total_response_time;
  });

  let rank = 0;
  for (const result of results) {
    if (result.status === 'SUBMITTED' || result.status === 'TIMED_OUT') {
      rank += 1;
      result.rank = rank;
    }
  }

  return results;
}

export async function applyEliminationResults(
  stageId: string,
  qualificationLimit: number
) {
  const { data: stage, error: stageError } = await supabase
    .from('stages')
    .select('id, quiz_id, stage_number')
    .eq('id', stageId)
    .single();

  if (stageError) throw new Error(stageError.message);

  const { data: participants, error: participantsError } =
    await supabase
      .from('quiz_participants')
      .select('id, participant_id, status')
      .eq('quiz_id', stage.quiz_id);

  if (participantsError) {
    throw new Error(participantsError.message);
  }

  const results = await getStageResults(stageId);
  const submitted = results.filter(
    (result) => result.status === 'SUBMITTED' || result.status === 'TIMED_OUT'
  );

  const stageNum = Number(stage.stage_number || 1);

  // IMPORTANT: qualification is based on the number of participants eligible
  // for this stage, NOT on the number who happened to submit. This keeps the
  // cutoff at exactly the requested 50% rule for any participant count.
  // Example: 51 eligible participants => ceil(51 / 2) = 26 qualify.
  const eligibleParticipantCount = (participants ?? []).filter(
    (participant) => participant.status !== 'ELIMINATED' && participant.status !== 'NOT_JOINED'
  ).length;

  let limit = Math.max(0, Math.floor(qualificationLimit));

  if (stageNum === 1 || stageNum === 2) {
    limit = Math.max(1, Math.ceil(eligibleParticipantCount * 0.5));
  } else if (stageNum === 3) {
    limit = 3;
  }

  const qualified = submitted.slice(0, limit);
  const qualifiedIds = new Set(
    qualified.map(
      (result) => result.quiz_participant_id
    )
  );

  const eligibleParticipantIds = (
    participants ?? []
  )
    .filter(
      (participant) =>
        participant.status !== 'ELIMINATED'
    )
    .map(
      (participant) => participant.id
    );

  if (eligibleParticipantIds.length > 0) {
    const { error } = await supabase
      .from('quiz_participants')
      .update({ status: 'ELIMINATED' })
      .in(
        'id',
        eligibleParticipantIds
      );

    if (error) {
      throw new Error(error.message);
    }
  }

  const qualifiedParticipantIds =
    [...qualifiedIds];

  if (qualifiedParticipantIds.length > 0) {
    const { error } = await supabase
      .from('quiz_participants')
      .update({ status: 'QUALIFIED' })
      .in(
        'id',
        qualifiedParticipantIds
      );

    if (error) {
      throw new Error(error.message);
    }
  }

  const qualifiedParticipantUserIds =
    (participants ?? [])
      .filter((participant) =>
        qualifiedIds.has(participant.id)
      )
      .map((participant) =>
        participant.participant_id
      );

  for (const result of results) {
    const { error } = await supabase
      .from('stage_attempts')
      .update({
        rank:
          result.rank > 0
            ? result.rank
            : null,
      })
      .eq(
        'quiz_participant_id',
        result.quiz_participant_id
      )
      .eq(
        'stage_id',
        stageId
      );

    if (error) {
      throw new Error(error.message);
    }
  }

  return {
    results,
    qualifiedIds:
      qualifiedParticipantUserIds,
  };
}

export async function setStageLifecycle(
  stageId: string,
  lifecycle: 'IDLE' | 'RUNNING' | 'ENDED',
  deadline: string | null,
  startedAt: string | null,
  endedAt: string | null
) {
  const { error } = await supabase
    .from('stages')
    .update({
      status: lifecycle,
      deadline,
      started_at: startedAt,
      ended_at: endedAt,
    })
    .eq('id', stageId);

  if (error) throw new Error(error.message);
}

export async function setQuizLifecycle(
  roomCode: string,
  stageNumber: number,
  lifecycle: 'IDLE' | 'RUNNING' | 'ENDED'
) {
  const quiz = await getQuizByRoomCode(roomCode);
  if (!quiz) throw new Error('QUIZ ROOM NOT FOUND');

  const { error } = await supabase
    .from('quizzes')
    .update({
      current_stage: stageNumber,
      stage_status: lifecycle,
      updated_at: new Date().toISOString(),
    })
    .eq('id', quiz.id);

  if (error) throw new Error(error.message);
}

export async function subscribeToParticipantCount(
  roomCode: string,
  onCountChange: (count: number) => void
): Promise<RealtimeChannel> {
  const code = cleanRoomCode(roomCode);
  const channel = supabase
    .channel(`participant-count-${code}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'quiz_participants',
      },
      async () => {
        try {
          onCountChange(await getParticipantCount(code));
        } catch {}
      }
    )
    .subscribe();

  return channel;
}

export function subscribeToParticipants(
  roomCode: string,
  onChange: () => void
): RealtimeChannel {
  const code = cleanRoomCode(roomCode);
  return supabase
    .channel(`participants-${code}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'quiz_participants',
      },
      onChange
    )
    .subscribe();
}

export function subscribeToQuizRoom(
  roomCode: string,
  onChange: () => void
): RealtimeChannel {
  const code = cleanRoomCode(roomCode);
  return supabase
    .channel(`quiz-room-${code}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'quizzes',
      },
      onChange
    )
    .subscribe();
}

export function subscribeToStageState(
  roomCode: string,
  onChange: () => void
): RealtimeChannel {
  const code = cleanRoomCode(roomCode);
  return supabase
    .channel(`stage-state-${code}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'stages',
      },
      onChange
    )
    .subscribe();
}

export function subscribeToStageAttempts(
  stageId: string,
  onChange: () => void
): RealtimeChannel {
  return supabase
    .channel(`stage-attempts-${stageId}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'stage_attempts',
        filter: `stage_id=eq.${stageId}`,
      },
      onChange
    )
    .subscribe();
}

export function subscribeToAnswers(
  onChange: () => void
): RealtimeChannel {
  return supabase
    .channel(`answers-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'answers',
      },
      onChange
    )
    .subscribe();
}

export async function unsubscribeChannel(
  channel: RealtimeChannel | null | undefined
) {
  if (!channel) return;
  try {
    await supabase.removeChannel(channel);
  } catch {}
}
