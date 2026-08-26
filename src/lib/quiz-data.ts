import { AdminQuestion, StageConfig, ParticipantRecord } from '../types';

export const INITIAL_STAGE_CONFIGS: Record<1 | 2 | 3, StageConfig> = {
  1: {
    stageNumber: 1,
    title: 'STAGE 1: SYSTEM BOOT',
    subtitle: 'CORE ARCHITECTURE (30 MIN // FREE NAV)',
    mode: 'STANDARD_STAGE',
    questionCount: 30,
    durationSeconds: 1800, // 30 minutes
    pointsPerCorrect: 1,
    negativeMarking: 0,
    cutoffDescription: 'TOP 50% OPERATORS ADVANCE',
    cutoffLimit: 0,
  },
  2: {
    stageNumber: 2,
    title: 'STAGE 2: SPEED RUN',
    subtitle: 'TIME-ATTACK MATRIX (20.0s PER NODE // NO BACK)',
    mode: 'TIME_ATTACK',
    questionCount: 30,
    durationSeconds: 600, // 30 questions x 20s
    perQuestionSeconds: 20.0,
    pointsPerCorrect: 1,
    negativeMarking: 0,
    cutoffDescription: 'TOP 50% SURVIVORS ADVANCE',
    cutoffLimit: 0,
  },
  3: {
    stageNumber: 3,
    title: 'STAGE 3: FINAL BOSS',
    subtitle: 'MAINFRAME OVERLOAD (NEGATIVE MARKING: -1 PER WRONG)',
    mode: 'FINAL_BOSS',
    questionCount: 25,
    durationSeconds: 1800, // 30 minutes
    pointsPerCorrect: 2,
    negativeMarking: 1,
    cutoffDescription: 'TOP 3 PODIUM CHAMPIONS',
    cutoffLimit: 3,
  },
};

export const INITIAL_QUESTIONS: AdminQuestion[] = [
  // Stage 1 Questions (Standard)
  {
    id: 's1_q1',
    stageNumber: 1,
    questionNumber: 1,
    prompt: 'In JavaScript event-loop mechanics, which execution phase resolves Promise.then() microtasks?',
    codeSnippet: `console.log('1');
setTimeout(() => console.log('2'), 0);
Promise.resolve().then(() => console.log('3'));
console.log('4');`,
    options: [
      'Immediately before the next rendering frame',
      'After the current synchronous execution before macrotask queue',
      'Inside the Web Worker thread pool',
      'At the start of the next CPU tick'
    ],
    correctOptionIndex: 1,
    explanation: 'Microtasks (Promises, queueMicrotask) are drained immediately after synchronous script execution completes, before timers (setTimeout macrotasks).',
    category: 'RUNTIME ARCHITECTURE',
    points: 1,
    negativePoints: 0,
  },
  {
    id: 's1_q2',
    stageNumber: 1,
    questionNumber: 2,
    prompt: 'Which Git command replaces the tip of the current branch with a rebased series without creating a merge commit?',
    options: [
      'git merge --no-ff origin/main',
      'git checkout -b temp && git reset',
      'git pull --rebase origin main',
      'git cherry-pick --abort'
    ],
    correctOptionIndex: 2,
    explanation: 'git pull --rebase replays your local commits on top of the fetched branch, keeping linear history without generating an extraneous merge commit.',
    category: 'VCS & DEVOPS',
    points: 1,
    negativePoints: 0,
  },
  {
    id: 's1_q3',
    stageNumber: 1,
    questionNumber: 3,
    prompt: 'What is the computed CSS specificity value of the selector: `div.card#hero:hover`?',
    options: [
      '(0, 1, 2, 1) -> 121',
      '(0, 1, 1, 1) -> 111',
      '(0, 1, 2, 0) -> 120',
      '(1, 0, 1, 1) -> 1011'
    ],
    correctOptionIndex: 0,
    explanation: '#hero is 1 ID (0,1,0,0), .card + :hover are 2 classes/pseudo-classes (0,0,2,0), div is 1 element (0,0,0,1). Sum = 0,1,2,1.',
    category: 'CSS ENGINE',
    points: 1,
    negativePoints: 0,
  },
  {
    id: 's1_q4',
    stageNumber: 1,
    questionNumber: 4,
    prompt: 'What HTTP status code is returned when a client makes a conditional GET with If-None-Match and the ETag has not changed?',
    options: [
      '200 OK (Full Payload)',
      '204 No Content',
      '304 Not Modified',
      '412 Precondition Failed'
    ],
    correctOptionIndex: 2,
    explanation: '304 Not Modified signals that the cached resource is still valid, conserving network bandwidth without re-sending the body.',
    category: 'HTTP PROTOCOLS',
    points: 1,
    negativePoints: 0,
  },
  {
    id: 's1_q5',
    stageNumber: 1,
    questionNumber: 5,
    prompt: 'In SQL database engines, what index structure provides O(log N) search and efficient range queries?',
    options: [
      'Hash Index',
      'B+ Tree Index',
      'Bloom Filter Table',
      'Bitmap Index'
    ],
    correctOptionIndex: 1,
    explanation: 'B+ Trees store records in linked leaf pages, making them ideal for both point lookups (O(log N)) and sequential range scans.',
    category: 'DATABASE INTERNALS',
    points: 1,
    negativePoints: 0,
  },
  {
    id: 's1_q6',
    stageNumber: 1,
    questionNumber: 6,
    prompt: 'Which Linux signal cannot be intercepted, ignored, or caught by an application process?',
    options: [
      'SIGINT (2)',
      'SIGTERM (15)',
      'SIGKILL (9)',
      'SIGHUP (1)'
    ],
    correctOptionIndex: 2,
    explanation: 'SIGKILL (9) and SIGSTOP cannot be trapped or blocked by any user process; the kernel immediately terminates the PID.',
    category: 'OPERATING SYSTEMS',
    points: 1,
    negativePoints: 0,
  },

  // Stage 2 Questions (Time Attack 20s)
  {
    id: 's2_q1',
    stageNumber: 2,
    questionNumber: 1,
    prompt: 'FAST! What does `[1, 2, 3].map(parseInt)` produce in JavaScript?',
    codeSnippet: `[1, 2, 3].map(parseInt);`,
    options: [
      '[1, 2, 3]',
      '[1, NaN, NaN]',
      '[NaN, NaN, NaN]',
      '[1, 0, 0]'
    ],
    correctOptionIndex: 1,
    explanation: 'parseInt receives (element, index). parseInt("1", 0) -> 1; parseInt("2", 1) -> NaN (radix 1 invalid); parseInt("3", 2) -> NaN.',
    category: 'RAPID JAVASCRIPT',
    points: 1,
    negativePoints: 0,
  },
  {
    id: 's2_q2',
    stageNumber: 2,
    questionNumber: 2,
    prompt: 'FAST! What is the Big-O time complexity of searching a value in an unsorted array of size N?',
    options: [
      'O(1) Constant',
      'O(log N) Logarithmic',
      'O(N) Linear',
      'O(N log N)'
    ],
    correctOptionIndex: 2,
    explanation: 'Without sorting or hashing, an unsorted array requires scanning every element in the worst case: O(N).',
    category: 'ALGORITHM SPEED',
    points: 1,
    negativePoints: 0,
  },
  {
    id: 's2_q3',
    stageNumber: 2,
    questionNumber: 3,
    prompt: 'FAST! In TypeScript, what keyword removes the mutable properties modifier from a type?',
    codeSnippet: `type Mutable<T> = { -readonly [P in keyof T]: T[P] };`,
    options: [
      '-readonly',
      'remove readonly',
      '!readonly',
      'mutable'
    ],
    correctOptionIndex: 0,
    explanation: 'The `-readonly` prefix strips the readonly modifier in mapped types.',
    category: 'TYPESCRIPT KERNEL',
    points: 1,
    negativePoints: 0,
  },
  {
    id: 's2_q4',
    stageNumber: 2,
    questionNumber: 4,
    prompt: 'FAST! Which HTTP protocol uses UDP underneath instead of TCP?',
    options: [
      'HTTP/1.1',
      'HTTP/2',
      'HTTP/3 (QUIC)',
      'WebSockets (RFC 6455)'
    ],
    correctOptionIndex: 2,
    explanation: 'HTTP/3 runs over QUIC, which is built on top of UDP to eliminate Head-of-Line blocking and accelerate 0-RTT handshakes.',
    category: 'NETWORKING',
    points: 1,
    negativePoints: 0,
  },
  {
    id: 's2_q5',
    stageNumber: 2,
    questionNumber: 5,
    prompt: 'FAST! What is the bitwise result of `0b1010 ^ 0b1100`?',
    options: [
      '0b1000 (8)',
      '0b0110 (6)',
      '0b1110 (14)',
      '0b0010 (2)'
    ],
    correctOptionIndex: 1,
    explanation: 'XOR yields 1 where bits differ: 1010 ^ 1100 = 0110 = decimal 6.',
    category: 'BIT MATRIX',
    points: 1,
    negativePoints: 0,
  },
  {
    id: 's2_q6',
    stageNumber: 2,
    questionNumber: 6,
    prompt: 'FAST! In Docker, what layer caching directive invalidates subsequent layers upon source file modification?',
    options: [
      'ENV NODE_ENV=production',
      'WORKDIR /app',
      'COPY . .',
      'EXPOSE 3000'
    ],
    correctOptionIndex: 2,
    explanation: 'COPY . . calculates checksums of the transferred directory files; any change busts the Docker build cache for all steps below.',
    category: 'CONTAINERS',
    points: 1,
    negativePoints: 0,
  },

  // Stage 3 Questions (Final Boss with Negative Marking!)
  {
    id: 's3_q1',
    stageNumber: 3,
    questionNumber: 1,
    prompt: 'FINAL BOSS: In distributed consensus (Raft), when a Leader detects network partition and loses quorum, what happens when it tries to commit logs?',
    codeSnippet: `// Raft Cluster: 5 Nodes (Partition: [L1, F2] vs [F3, F4, F5])
Leader1 receives WriteRequest(X = 42);`,
    options: [
      'Leader1 applies write to state machine locally without heartbeat',
      'Leader1 logs uncommitted entries, but CANNOT commit without majority (3 nodes)',
      'Leader1 automatically forces consensus using Byzantine Fault tolerance',
      'Leader1 self-destructs and drops connection to client immediately'
    ],
    correctOptionIndex: 1,
    explanation: 'Raft requires a quorum of (N/2)+1 = 3 nodes for log commit. The isolated leader (only 2 nodes) writes to log but never commits until rejoined.',
    category: 'DISTRIBUTED CONSENSUS',
    points: 2,
    negativePoints: 1,
  },
  {
    id: 's3_q2',
    stageNumber: 3,
    questionNumber: 2,
    prompt: 'FINAL BOSS: What is "False Sharing" in multi-threaded CPU architectures?',
    options: [
      'Multiple threads allocating memory from the same OS page',
      'Two threads on different CPU cores modifying independent variables that reside on the same 64-byte Cache Line',
      'Race conditions occurring during mutex release locks',
      'Virtual memory translation buffer miss in the MMU'
    ],
    correctOptionIndex: 1,
    explanation: 'False sharing causes CPU cores to repeatedly invalidate each other\'s L1/L2 cache lines because independent variables share the same hardware cache line.',
    category: 'CPU HARDWARE ARCHITECTURE',
    points: 2,
    negativePoints: 1,
  },
  {
    id: 's3_q3',
    stageNumber: 3,
    questionNumber: 3,
    prompt: 'FINAL BOSS: In Rust memory safety semantics, why is `&mut T` called an "Exclusive Reference"?',
    options: [
      'It cannot be cloned or moved across OS threads',
      'No other reference (&T or &mut T) to the same memory can exist concurrently during its lifetime',
      'It locks the heap memory via POSIX spinlock',
      'It forces the compiler to allocate exclusively on stack'
    ],
    correctOptionIndex: 1,
    explanation: 'Rust enforces the Aliasing XOR Mutability rule: you may have either any number of immutable references (&T) OR exactly one exclusive mutable reference (&mut T).',
    category: 'MEMORY & SYSTEMS',
    points: 2,
    negativePoints: 1,
  },
  {
    id: 's3_q4',
    stageNumber: 3,
    questionNumber: 4,
    prompt: 'FINAL BOSS: In cryptography, what property of Zero-Knowledge Proofs (ZKP) prevents the verifier from learning the underlying witness data?',
    options: [
      'Soundness',
      'Completeness',
      'Zero-Knowledge (Simulator Indistinguishability)',
      'Deterministic Nonce Entropy'
    ],
    correctOptionIndex: 2,
    explanation: 'Zero-knowledge guarantees that the verifier learns nothing other than the validity of the assertion (demonstrated by a polynomial simulator).',
    category: 'APPLIED CRYPTOGRAPHY',
    points: 2,
    negativePoints: 1,
  },
  {
    id: 's3_q5',
    stageNumber: 3,
    questionNumber: 5,
    prompt: 'FINAL BOSS: What happens during a TCP Connection Reset (RST) packet arrival?',
    options: [
      'The TCP stack executes a 4-way FIN/ACK teardown handshake with 2MSL wait',
      'The socket immediately transitions to CLOSED and discards all pending unread receive buffers',
      'The packet triggers an automatic retransmission of SYN',
      'The receiver pauses socket polling for 30 seconds'
    ],
    correctOptionIndex: 1,
    explanation: 'A TCP RST abruptly tears down the connection without the orderly FIN/ACK handshake, immediately releasing the TCB and discarding unread queue data.',
    category: 'NETWORK CORE INTERNALS',
    points: 2,
    negativePoints: 1,
  },
];

export const INITIAL_PARTICIPANTS: ParticipantRecord[] = [];
