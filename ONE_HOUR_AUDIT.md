# SPCA TechQuiz — One-Hour Audit & Fix Notes

## What was reviewed

The uploaded export contains 50 project files (README, Vite/TypeScript config, React screens/components, quiz state, Supabase integration, scoring, routing, and admin/participant routes).

## Fixed in this build

1. Stage rules now match the requested scoring:
   - Stage 1: 30 questions, 30 minutes, +1 / 0.
   - Stage 2: 30 questions, 20 seconds/question, +1 / 0.
   - Stage 3: 25 questions, 30 minutes, +2 / -1.
2. Official Supabase stage scoring now uses the stage configuration instead of stale per-question point values.
3. Negative Stage 3 scores are no longer clamped to zero.
4. The stage-submit call was passing the score where `stageId` was required; this is corrected.
5. Stage 2 timeout/skip now advances the question instead of being rejected as an invalid option.
6. Participant mode now loads questions without `correct_option_index` or admin scoring fields.
7. Participant mode does not load the full admin participant-attempt/score data into its state.
8. Admin room-code editing is no longer silently discarded by `updateQuizRoom`.
9. Admin max-participant configuration is capped at 100.
10. README/env documentation was corrected for Supabase Auth and the requested scoring.

## Important limitation

The uploaded export does **not** contain the actual Supabase project URL/key, SQL schema/migrations, or a live Supabase connection. Therefore the database itself could not be verified from this export.

The export also contains only 17 local fallback questions (6 + 6 + 5), while the configured tournament requires 85 questions (30 + 30 + 25). If the live Supabase database does not already contain all 85 questions, the quiz cannot satisfy the requested counts.

## Production-security gap to verify in Supabase

The frontend uses the Supabase anon key. Real enforcement of the following must be done with Supabase RLS/database functions, not only React code:

- Participants must not be able to read `correct_option_index`.
- Participants must not be able to write arbitrary scores/statuses.
- Answer correctness and scoring should be authoritative in a database RPC/transaction.
- Proctoring strikes/logs should be persisted server-side if they must survive refreshes/devices.
- Admin-only question editing must have authenticated/RLS-protected writes.

The patch reduces the participant-side answer-key exposure in normal application state, but database RLS/RPC policies are still required for a production anti-cheat system.

## Verification

TypeScript syntax was checked with the installed TypeScript compiler. Full type/build verification requires the project's npm dependencies; dependency installation was not available in the execution environment.

## Fastest final verification on the actual machine

1. Put the real `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`.
2. Run `npm install`.
3. Run `npm run lint`.
4. Run `npm run build`.
5. Open one admin window and two participant windows.
6. Verify: join -> start Stage 1 -> answer -> submit -> end Stage 1 -> qualification -> Stage 2 -> timeout/answer -> Stage 3 -> results.
7. Verify the Supabase Realtime tables/events are enabled and RLS allows exactly the intended operations.


## Second-pass fixes from live test screenshots

- Added a Supabase hydration gate so participant routing cannot race the default lobby state; this prevents `/status` ↔ `/stage-*` flicker on login/refresh.
- Participant stage completion is restored from Supabase attempts on reload instead of trusting localStorage.
- Admin dashboard load was changed from N+1 participant/attempt/answer queries to a joined attempts query, substantially reducing refresh latency at 100 participants.
- Realtime now watches quiz, stage, participant, attempt, answer, question, and option changes with a small debounce.
- Participant mode no longer loads the full participant list/scores into its frontend state; it loads only the current participant record/attempt status needed for routing.
- Participant registration UI now asks for a distinct Participant ID and Participant Name.
- Stage 2 total duration is derived from `question_count * per_question_seconds` for TIME_ATTACK, so 30 × 20s = 10 minutes even if a stale duration is present.
- Stage end now finalizes active attempts as TIMED_OUT before qualification, so answers submitted before the global deadline can still be ranked.
- Stage leaderboard accepts both SUBMITTED and TIMED_OUT completed attempts.
- Admin result stage tabs now display the selected stage's time, not cumulative total time.
- Reset Room now clears stage attempts and resets all stage rows as well as the quiz row, preventing a previous RUNNING stage from surviving an admin refresh.
- Removed stale +500/-150 and old 5-minute/4-minute UI labels; Stage 3 is +2/-1 and Stage 1/3 are 30 minutes.

## Remaining external dependency

The real Supabase RLS policies and RPC implementation are still outside the uploaded project. Official anti-cheat scoring should be enforced server-side; the browser must never be trusted for `is_correct`, score, qualification, or strike writes.
