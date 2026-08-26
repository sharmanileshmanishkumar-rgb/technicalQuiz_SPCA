import { ParticipantQuestion } from '../types';

/**
 * Fast 32-bit integer string hash for reproducible seeding
 */
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Mulberry32 PRNG generator for deterministic shuffling
 */
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministically randomizes the question order for a specific team/participant in a stage.
 * Because the seed is derived from (participantId + stageNumber), the order is unique
 * to each team but remains completely stable across page reloads/reconnects.
 */
export function randomizeQuestionsForTeam(
  questions: ParticipantQuestion[],
  participantId: string,
  stageNumber: number
): ParticipantQuestion[] {
  if (!questions || questions.length <= 1) return questions;

  const seed = hashString(`${participantId || 'TEAM-DEFAULT'}_STAGE_${stageNumber}_SEEDED_V1`);
  const rng = mulberry32(seed);

  const shuffled = [...questions];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}
