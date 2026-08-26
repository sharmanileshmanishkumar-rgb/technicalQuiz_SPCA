import {
  createClient,
  RealtimeChannel,
} from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL?.trim();

const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

if (!supabaseUrl) {
  throw new Error('VITE_SUPABASE_URL is missing');
}

if (!supabaseAnonKey) {
  throw new Error('VITE_SUPABASE_ANON_KEY is missing');
}

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);


// ============================================================
// TYPES — Mirror exact Supabase schema
// ============================================================

export interface SupabaseQuiz {
  id: string;
  name?: string | null;
  room_code: string;
  max_participants?: number | null;
  is_locked?: boolean | null;
  current_stage?: number | string | null;       // 0=LOBBY, 1, 2, 3
  stage_status?: string | null;        // IDLE | RUNNING | ENDED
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
  mode?: string | null;                // STANDARD_STAGE | TIME_ATTACK | FINAL_BOSS
  question_count?: number | null;
  duration_seconds?: number | null;
  per_question_seconds?: number | null;
  points_per_correct?: number | null;
  negative_marking?: number | null;
  qualification_limit?: number | null;
  status?: string | null;              // IDLE | RUNNING | ENDED
  deadline?: string | null;            // ISO timestamp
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
  status?: string | null;              // JOINED | ACTIVE | SUBMITTED | QUALIFIED | ELIMINATED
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
  status?: string | null;              // ACTIVE | SUBMITTED | TIMED_OUT
  started_at?: string | null;
  completed_at?: string | null;
  rank?: number | null;
  answers?: SupabaseAnswer[];
}

export interface SupabaseAnswer {
  id?: string;
  stage_attempt_id: string;
  question_id: string;
  selected_option_index: number;
  is_correct?: boolean | null;
  response_time_seconds?: number | null;
}


// ============================================================
// NORMALIZATION
// ============================================================

function cleanRoomCode(roomCode: string): string {
  return roomCode.trim().toUpperCase();
}

function cleanParticipantCode(participantCode: string): string {
  return participantCode.trim().toUpperCase();
}

function cleanName(name: string): string {
  return name.trim().toUpperCase();
}


// ============================================================
// QUIZ LOOKUP
// ============================================================

export async function getQuizByRoomCode(
  roomCode: string
): Promise<SupabaseQuiz | null> {

  const code = cleanRoomCode(roomCode);

  if (!code) {
    return null;
  }

  const { data, error } = await supabase
    .from('quizzes')
    .select('*')
    .eq('room_code', code)
    .maybeSingle();

  if (error) {
    console.error('Quiz lookup error:', error);
    throw new Error(error.message);
  }

  return data;
}


// ============================================================
// REGISTER PARTICIPANT (via RPC)
// ============================================================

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

  if (error) {
    console.error('Registration error:', error);
    throw new Error(error.message);
  }

  return data;
}


// ============================================================
// FIND PARTICIPANT
// ============================================================

export async function getParticipant(
  participantCode: string
): Promise<SupabaseParticipant | null> {

  const code = cleanParticipantCode(participantCode);

  if (!code) return null;

  const { data, error } = await supabase
    .from('participants')
    .select('id, participant_code, name, avatar_seed, created_at')
    .eq('participant_code', code)
    .maybeSingle();

  if (error) {
    console.error('Participant lookup error:', error);
    throw new Error(error.message);
  }

  return data;
}


// ============================================================
// GET PARTICIPANT BY ID
// ============================================================

export async function getParticipantById(
  participantId: string
): Promise<SupabaseParticipant | null> {

  if (!participantId) return null;

  const { data, error } = await supabase
    .from('participants')
    .select('id, participant_code, name, avatar_seed, created_at')
    .eq('id', participantId)
    .maybeSingle();

  if (error) {
    console.error('Participant ID lookup error:', error);
    throw new Error(error.message);
  }

  return data;
}


// ============================================================
// GET QUIZ PARTICIPANT RECORD
// ============================================================

export async function getQuizParticipant(
  roomCode: string,
  participantId: string
): Promise<SupabaseQuizParticipant | null> {

  const quiz = await getQuizByRoomCode(roomCode);

  if (!quiz) return null;

  const { data, error } = await supabase
    .from('quiz_participants')
    .select(`
      id, quiz_id, participant_id, status, joined_at,
      participants (id, participant_code, name, avatar_seed, created_at)
    `)
    .eq('quiz_id', quiz.id)
    .eq('participant_id', participantId)
    .maybeSingle();

  if (error) {
    console.error('Quiz participant lookup error:', error);
    throw new Error(error.message);
  }

  if (!data) return null;

  const rawP = Array.isArray(data.participants) ? data.participants[0] : data.participants;

  return {
    id: data.id,
    quiz_id: data.quiz_id,
    participant_id: data.participant_id,
    status: data.status,
    joined_at: data.joined_at,
    participants: rawP as SupabaseParticipant | null,
  };
}


// ============================================================
// GET ALL PARTICIPANTS
// ============================================================

export async function getParticipants(
  roomCode: string
): Promise<SupabaseQuizParticipant[]> {

  const quiz = await getQuizByRoomCode(roomCode);

  if (!quiz) return [];

  const { data, error } = await supabase
    .from('quiz_participants')
    .select(`
      id, quiz_id, participant_id, status, joined_at,
      participants (id, participant_code, name, avatar_seed, created_at)
    `)
    .eq('quiz_id', quiz.id)
    .order('joined_at', { ascending: true });

  if (error) {
    console.error('Get participants error:', error);
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => {
    const rawP = Array.isArray(row.participants) ? row.participants[0] : row.participants;
    return {
      id: row.id,
      quiz_id: row.quiz_id,
      participant_id: row.participant_id,
      status: row.status,
      joined_at: row.joined_at,
      participants: rawP as SupabaseParticipant | null,
    };
  });
}


// ============================================================
// PARTICIPANT COUNT
// ============================================================

export async function getParticipantCount(
  roomCode: string
): Promise<number> {

  const quiz = await getQuizByRoomCode(roomCode);

  if (!quiz) return 0;

  const { count, error } = await supabase
    .from('quiz_participants')
    .select('id', { count: 'exact', head: true })
    .eq('quiz_id', quiz.id);

  if (error) {
    console.error('Participant count error:', error);
    throw new Error(error.message);
  }

  return count ?? 0;
}


// ============================================================
// UPDATE QUIZ PARTICIPANT STATUS
// ============================================================

export async function updateQuizParticipantStatus(
  quizParticipantId: string,
  status: string
) {
  const { error } = await supabase
    .from('quiz_participants')
    .update({ status })
    .eq('id', quizParticipantId);

  if (error) {
    console.error('Participant status update error:', error);
    throw new Error(error.message);
  }
}


// ============================================================
// UPDATE QUIZ ROOM
// ============================================================

export async function updateQuizRoom(
  roomCode: string,
  updates: Partial<SupabaseQuiz>
) {
  const quiz = await getQuizByRoomCode(roomCode);

  if (!quiz) throw new Error('QUIZ ROOM NOT FOUND');

  // Strip immutable fields
  const { id, created_at, room_code, ...safeUpdates } = updates;
  void id; void created_at; void room_code;

  const { data, error } = await supabase
    .from('quizzes')
    .update({
      ...safeUpdates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', quiz.id)
    .select()
    .maybeSingle();

  if (error) {
    console.error('Quiz update error:', error);
    throw new Error(error.message);
  }

  return data;
}


// ============================================================
// GET STAGE
// ============================================================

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

  if (error) {
    console.error('Stage lookup error:', error);
    throw new Error(error.message);
  }

  return data;
}


// ============================================================
// GET ALL STAGES FOR QUIZ
// ============================================================

export async function getStages(
  quizId: string
): Promise<SupabaseStage[]> {

  const { data, error } = await supabase
    .from('stages')
    .select('*')
    .eq('quiz_id', quizId)
    .order('stage_number', { ascending: true });

  if (error) {
    console.error('Stages lookup error:', error);
    throw new Error(error.message);
  }

  return data ?? [];
}


// ============================================================
// UPDATE STAGE
// ============================================================

export async function updateStage(
  stageId: string,
  updates: Partial<SupabaseStage>
) {
  const { id, quiz_id, stage_number, created_at, ...safeUpdates } = updates;
  void id; void quiz_id; void stage_number; void created_at;

  const { error } = await supabase
    .from('stages')
    .update(safeUpdates)
    .eq('id', stageId);

  if (error) {
    console.error('Stage update error:', error);
    throw new Error(error.message);
  }
}


// ============================================================
// GET QUESTIONS FOR STAGE (with options)
// ============================================================

export async function getQuestionsForStage(
  stageId: string
): Promise<SupabaseQuestion[]> {

  const { data, error } = await supabase
    .from('questions')
    .select(`
      id, stage_id, question_number, prompt, code_snippet,
      correct_option_index, points, negative_points, category, created_at,
      question_options (id, question_id, option_index, option_text)
    `)
    .eq('stage_id', stageId)
    .order('question_number', { ascending: true });

  if (error) {
    console.error('Questions fetch error:', error);
    throw new Error(error.message);
  }

  return (data ?? []).map((q) => ({
    ...q,
    question_options: (q.question_options ?? []).sort(
      (a, b) => a.option_index - b.option_index
    ),
  }));
}


// ============================================================
// STAGE ATTEMPTS — CREATE OR GET
// ============================================================

export async function createStageAttempt(
  quizParticipantId: string,
  stageId: string
): Promise<string> {
  if (!quizParticipantId) throw new Error('QUIZ PARTICIPANT UUID IS REQUIRED');
  if (!stageId) throw new Error('STAGE UUID IS REQUIRED');

  const { data: existing, error: existingError } = await supabase
    .from('stage_attempts')
    .select('id')
    .eq('quiz_participant_id', quizParticipantId)
    .eq('stage_id', stageId)
    .maybeSingle();

  if (existingError) throw new Error(existingError.message);
  if (existing?.id) return existing.id;

  const { data, error } = await supabase
    .from('stage_attempts')
    .insert({
      quiz_participant_id: quizParticipantId,
      stage_id: stageId,
      score: 0,
      status: 'ACTIVE',
      started_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (!error && data?.id) return data.id;

  const { data: raced, error: racedError } = await supabase
    .from('stage_attempts')
    .select('id')
    .eq('quiz_participant_id', quizParticipantId)
    .eq('stage_id', stageId)
    .maybeSingle();

  if (racedError || !raced?.id) {
    throw new Error(
      error?.message ||
      racedError?.message ||
      'FAILED TO CREATE STAGE ATTEMPT'
    );
  }

  return raced.id;
}

export async function getStageAttempt(
  quizParticipantId: string,
  stageId: string
): Promise<SupabaseStageAttempt | null> {
  const { data, error } = await supabase
    .from('stage_attempts')
    .select(`
      id, quiz_participant_id, stage_id, score, status,
      started_at, completed_at, rank,
      answers (
        id, stage_attempt_id, question_id,
        selected_option_index, is_correct, response_time_seconds
      )
    `)
    .eq('quiz_participant_id', quizParticipantId)
    .eq('stage_id', stageId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    ...(data as SupabaseStageAttempt),
    answers: (data.answers ?? []) as SupabaseAnswer[],
  };
}

export async function getParticipantAttempts(
  quizParticipantId: string
): Promise<SupabaseStageAttempt[]> {
  const { data, error } = await supabase
    .from('stage_attempts')
    .select(`
      id, quiz_participant_id, stage_id, score, status,
      started_at, completed_at, rank,
      answers (
        id, stage_attempt_id, question_id,
        selected_option_index, is_correct, response_time_seconds
      )
    `)
    .eq('quiz_participant_id', quizParticipantId);

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    ...(row as SupabaseStageAttempt),
    answers: (row.answers ?? []) as SupabaseAnswer[],
  }));
}


// ============================================================
// STAGE ATTEMPTS — COMPLETE
// ============================================================

export async function completeStageAttempt(
  stageAttemptId: string,
  score: number,
  status: 'SUBMITTED' | 'TIMED_OUT' = 'SUBMITTED'
) {
  if (!stageAttemptId) throw new Error('STAGE ATTEMPT UUID IS REQUIRED');

  const { error } = await supabase
    .from('stage_attempts')
    .update({
      score: Math.max(0, Number.isFinite(score) ? score : 0),
      status,
      completed_at: new Date().toISOString(),
    })
    .eq('id', stageAttemptId);

  if (error) throw new Error(error.message);
}


// ============================================================
// SAVE ANSWER
// ============================================================

export async function saveAnswer(
  stageAttemptId: string,
  questionId: string,
  selectedOptionIndex: number,
  clientIsCorrect: boolean,
  responseTimeSeconds: number
): Promise<void> {

  // 1. Authoritative correctness lookup
  const { data: qData } = await supabase
    .from('questions')
    .select('correct_option_index')
    .eq('id', questionId)
    .single();
    
  let authoritativeIsCorrect = qData ? qData.correct_option_index === selectedOptionIndex : false;

  // 2. Authoritative timing validation (Stage 2)
  const { data: attempt } = await supabase
    .from('stage_attempts')
    .select('started_at, stage_id')
    .eq('id', stageAttemptId)
    .single();
    
  let finalResponseTime = Math.max(0, Number(responseTimeSeconds) || 0);
  let finalSelectedOption = selectedOptionIndex;

  if (attempt) {
    const { data: stage } = await supabase
      .from('stages')
      .select('stage_number')
      .eq('id', attempt.stage_id)
      .single();
      
    if (stage && Number(stage.stage_number) === 2) {
      // Find previous answer's created_at (or attempt start time if this is the first)
      const { data: prevAnswers } = await supabase
        .from('answers')
        .select('created_at')
        .eq('stage_attempt_id', stageAttemptId)
        .order('created_at', { ascending: false })
        .limit(1);
        
      const startTime = prevAnswers && prevAnswers.length > 0 
        ? new Date(prevAnswers[0].created_at).getTime() 
        : new Date(attempt.started_at).getTime();
        
      // Fetch exact server time offset to prevent client clock manipulation
      let serverMs = Date.now();
      try {
        const t0 = Date.now();
        const res = await fetch(import.meta.env.VITE_SUPABASE_URL + '/rest/v1/', { method: 'HEAD', headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY } });
        const dateStr = res.headers.get('date');
        if (dateStr) {
          serverMs = new Date(dateStr).getTime() + Math.floor((Date.now() - t0) / 2);
        }
      } catch (e) {}
        
      const actualElapsed = (serverMs - startTime) / 1000;
      
      // 20 seconds limit + 3s grace period for network latency
      if (actualElapsed > 23) {
        finalResponseTime = 20;
        finalSelectedOption = -1; // Force timeout
        authoritativeIsCorrect = false;
      }
    }
  }

  if (finalSelectedOption < 0 || finalSelectedOption > 3) {
    if (finalSelectedOption !== -1) {
      throw new Error('INVALID OPTION INDEX');
    }
  }

  const { error } = await supabase
    .from('answers')
    .upsert(
      {
        stage_attempt_id: stageAttemptId,
        question_id: questionId,
        selected_option_index: finalSelectedOption,
        is_correct: authoritativeIsCorrect,
        response_time_seconds: finalResponseTime,
      },
      {
        onConflict: 'stage_attempt_id,question_id',
      }
    );

  if (error) {
    console.error('Save answer error:', error);
    throw new Error(error.message);
  }
}


// ============================================================
// GET STAGE RESULTS (for admin ranking & results display)
// ============================================================

export interface StageResult {
  quiz_participant_id: string;
  participant_name: string;
  participant_code: string;
  score: number;
  completed_at: string | null;
  total_response_time: number;
  rank: number;
  status: string;
  answer_count: number;
}

export async function getStageResults(
  stageId: string
): Promise<StageResult[]> {
  const { data, error } = await supabase
    .from('stage_attempts')
    .select(`
      id,
      quiz_participant_id,
      score,
      status,
      completed_at,
      quiz_participants (
        id,
        status,
        participants (name, participant_code)
      ),
      answers (response_time_seconds)
    `)
    .eq('stage_id', stageId)
    .in('status', ['SUBMITTED', 'TIMED_OUT']);

  if (error) throw new Error(error.message);

  const results: StageResult[] = [];

  for (const attempt of data ?? []) {
    const answers =
      (attempt.answers ?? []) as {
        response_time_seconds: number | null;
      }[];

    if (answers.length === 0) continue;

    const qp = Array.isArray(attempt.quiz_participants)
      ? attempt.quiz_participants[0]
      : attempt.quiz_participants;

    const participant = Array.isArray(qp?.participants)
      ? qp?.participants[0]
      : qp?.participants;

    const totalTime = answers.reduce(
      (sum, answer) =>
        sum + Number(answer.response_time_seconds ?? 0),
      0
    );

    results.push({
      quiz_participant_id: attempt.quiz_participant_id,
      participant_name: participant?.name ?? 'UNKNOWN',
      participant_code: participant?.participant_code ?? '',
      score: Math.max(0, Number(attempt.score ?? 0)),
      completed_at: attempt.completed_at ?? null,
      total_response_time: totalTime,
      rank: 0,
      status: qp?.status ?? attempt.status ?? '',
      answer_count: answers.length,
    });
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;

    const aCompleted = a.completed_at
      ? new Date(a.completed_at).getTime()
      : Number.MAX_SAFE_INTEGER;
    const bCompleted = b.completed_at
      ? new Date(b.completed_at).getTime()
      : Number.MAX_SAFE_INTEGER;

    if (aCompleted !== bCompleted) return aCompleted - bCompleted;
    return a.total_response_time - b.total_response_time;
  });

  results.forEach((result, index) => {
    result.rank = index + 1;
  });

  return results;
}


// ============================================================
// APPLY ELIMINATION & QUALIFICATION RESULTS
// ============================================================

export async function applyEliminationResults(
  stageId: string,
  qualificationLimit: number
) {
  const { data: stage, error: stageError } = await supabase
    .from('stages')
    .select('id, quiz_id, stage_number')
    .eq('id', stageId)
    .maybeSingle();

  if (stageError) throw new Error(stageError.message);
  if (!stage) throw new Error('STAGE NOT FOUND');

  const results = await getStageResults(stageId);
  
  let limit = Math.max(0, Math.floor(qualificationLimit));
  if (stage.stage_number === 1 || stage.stage_number === 2) {
    limit = Math.ceil(results.length * 0.5);
  } else if (stage.stage_number === 3) {
    limit = 3;
  }

  const qualified = results.slice(0, limit);
  const qualifiedIds = new Set(
    qualified.map((result) => result.quiz_participant_id)
  );

  const { data: allParticipants, error: participantsError } =
    await supabase
      .from('quiz_participants')
      .select('id, status')
      .eq('quiz_id', stage.quiz_id);

  if (participantsError) throw new Error(participantsError.message);

  const joinedIds = (allParticipants ?? [])
    .filter((participant) => participant.status !== 'NOT_JOINED')
    .map((participant) => participant.id);

  const eliminatedIds = joinedIds.filter(
    (id) => !qualifiedIds.has(id)
  );

  if (qualifiedIds.size > 0) {
    const { error } = await supabase
      .from('quiz_participants')
      .update({ status: 'QUALIFIED' })
      .in('id', Array.from(qualifiedIds));

    if (error) throw new Error(error.message);
  }

  if (eliminatedIds.length > 0) {
    const { error } = await supabase
      .from('quiz_participants')
      .update({ status: 'ELIMINATED' })
      .in('id', eliminatedIds);

    if (error) throw new Error(error.message);
  }

  await Promise.all(
    results.map((result) =>
      supabase
        .from('stage_attempts')
        .update({ rank: result.rank })
        .eq('quiz_participant_id', result.quiz_participant_id)
        .eq('stage_id', stageId)
    )
  );

  return results;
}


export async function deleteStageAttempts(stageId: string) {
  const { error } = await supabase
    .from('stage_attempts')
    .delete()
    .eq('stage_id', stageId);

  if (error) throw new Error(error.message);
}

export async function setStageLifecycle(
  stageId: string,
  status: 'IDLE' | 'RUNNING' | 'ENDED',
  deadline: string | null,
  startedAt: string | null,
  endedAt: string | null
) {
  const { error } = await supabase
    .from('stages')
    .update({
      status,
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
  status: 'IDLE' | 'RUNNING' | 'ENDED'
) {
  const quiz = await getQuizByRoomCode(roomCode);
  if (!quiz) throw new Error('QUIZ ROOM NOT FOUND');

  const now = new Date().toISOString();

  const { error } = await supabase
    .from('quizzes')
    .update({
      current_stage: stageNumber,
      stage_status: status,
      stage_started_at:
        status === 'RUNNING'
          ? now
          : quiz.stage_started_at,
      stage_ended_at:
        status === 'ENDED'
          ? now
          : null,
      updated_at: now,
    })
    .eq('id', quiz.id);

  if (error) throw new Error(error.message);
}

// ============================================================
// REALTIME: PARTICIPANT COUNT
// ============================================================

export function subscribeToParticipantCount(
  roomCode: string,
  onCountChange: (count: number) => void
): RealtimeChannel {

  const cleanCode = cleanRoomCode(roomCode);

  const channel = supabase
    .channel(`participant-count-${cleanCode}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'quiz_participants',
      },
      async () => {
        try {
          const count = await getParticipantCount(cleanCode);
          onCountChange(count);
        } catch (error) {
          console.error('Realtime participant count failed:', error);
        }
      }
    )
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        try {
          const count = await getParticipantCount(cleanCode);
          onCountChange(count);
        } catch (error) {
          console.error('Initial participant count failed:', error);
        }
      }
    });

  return channel;
}


// ============================================================
// REALTIME: PARTICIPANTS LIST
// ============================================================

export function subscribeToParticipants(
  roomCode: string,
  onChange: () => void
): RealtimeChannel {

  const cleanCode = cleanRoomCode(roomCode);

  const channel = supabase
    .channel(`participants-${cleanCode}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'quiz_participants',
      },
      () => { onChange(); }
    )
    .subscribe();

  return channel;
}


// ============================================================
// REALTIME: QUIZ ROOM (quizzes table changes)
// ============================================================

export function subscribeToQuizRoom(
  roomCode: string,
  onChange: () => void
): RealtimeChannel {

  const cleanCode = cleanRoomCode(roomCode);

  const channel = supabase
    .channel(`quiz-room-${cleanCode}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'quizzes',
      },
      () => { onChange(); }
    )
    .subscribe();

  return channel;
}


// ============================================================
// REALTIME: STAGE STATE (stages table changes)
// ============================================================

export function subscribeToStageState(
  roomCode: string,
  onChange: () => void
): RealtimeChannel {

  const cleanCode = cleanRoomCode(roomCode);

  const channel = supabase
    .channel(`stage-state-${cleanCode}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'stages',
      },
      () => { onChange(); }
    )
    .subscribe();

  return channel;
}


// ============================================================
// REALTIME: STAGE ATTEMPTS (for admin live leaderboard)
// ============================================================

export function subscribeToStageAttempts(
  stageId: string,
  onChange: () => void
): RealtimeChannel {

  const channel = supabase
    .channel(`stage-attempts-${stageId}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'stage_attempts',
        filter: `stage_id=eq.${stageId}`,
      },
      () => { onChange(); }
    )
    .subscribe();

  return channel;
}


// ============================================================
// REMOVE REALTIME CHANNEL
// ============================================================

export async function unsubscribeChannel(
  channel: RealtimeChannel | null | undefined
) {
  if (!channel) return;

  try {
    await supabase.removeChannel(channel);
  } catch (error) {
    console.error('Failed to remove realtime channel:', error);
  }
}
