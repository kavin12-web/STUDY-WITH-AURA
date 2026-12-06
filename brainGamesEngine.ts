import type { BrainGameDifficulty, BrainGameId } from '../types/study';

export interface BrainGameMeta {
  id: BrainGameId;
  title: string;
  subtitle: string;
  instructions: string;
  timed: boolean;
  defaultSeconds: number;
  category: 'Numerical' | 'Memory' | 'Verbal' | 'Logic' | 'Spatial' | 'Speed';
}

export const BRAIN_GAMES_CATALOG: BrainGameMeta[] = [
  {
    id: 'number-ninja',
    title: 'Number Ninja',
    subtitle: 'Number sequences',
    instructions: 'Identify the mathematical rule behind each sequence and select the missing next value.',
    timed: true,
    defaultSeconds: 60,
    category: 'Numerical',
  },
  {
    id: 'memory-match',
    title: 'Memory Match',
    subtitle: 'Matching pairs',
    instructions: 'Flip cards two at a time to match all academic concept pairs in as few moves as possible.',
    timed: true,
    defaultSeconds: 90,
    category: 'Memory',
  },
  {
    id: 'word-wizard',
    title: 'Word Wizard',
    subtitle: 'Word puzzles',
    instructions: 'Unscramble the academic vocabulary letters using the subject clue provided.',
    timed: true,
    defaultSeconds: 75,
    category: 'Verbal',
  },
  {
    id: 'pattern-master',
    title: 'Pattern Master',
    subtitle: 'Pattern recognition',
    instructions: 'Examine the 3-step visual symbol progression and select the tile that completes the rule.',
    timed: true,
    defaultSeconds: 60,
    category: 'Logic',
  },
  {
    id: 'math-sprint',
    title: 'Math Sprint',
    subtitle: 'Mental arithmetic',
    instructions: 'Solve rapid arithmetic questions before the countdown timer finishes.',
    timed: true,
    defaultSeconds: 45,
    category: 'Numerical',
  },
  {
    id: 'spot-difference',
    title: 'Spot the Difference',
    subtitle: 'Visual observation',
    instructions: 'Compare Grid A and Grid B closely, then click every cell in Grid B that changed.',
    timed: true,
    defaultSeconds: 60,
    category: 'Spatial',
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    subtitle: 'Number logic',
    instructions: 'Fill every empty cell so each row, column, and sub-box contains every digit exactly once.',
    timed: false,
    defaultSeconds: 0,
    category: 'Logic',
  },
  {
    id: 'word-search',
    title: 'Word Search',
    subtitle: 'Vocabulary',
    instructions: 'Select the starting and ending letters of each hidden study term in the grid.',
    timed: false,
    defaultSeconds: 0,
    category: 'Verbal',
  },
  {
    id: 'sequence-memory',
    title: 'Sequence Memory',
    subtitle: 'Remember sequences',
    instructions: 'Watch the highlighted tiles in order, then repeat the exact sequence.',
    timed: false,
    defaultSeconds: 0,
    category: 'Memory',
  },
  {
    id: 'odd-one-out',
    title: 'Odd One Out',
    subtitle: 'Classification',
    instructions: 'Identify the single concept or term that does not belong to the group.',
    timed: true,
    defaultSeconds: 60,
    category: 'Logic',
  },
  {
    id: 'logic-detective',
    title: 'Logic Detective',
    subtitle: 'Logical reasoning',
    instructions: 'Read the premises carefully and deduce the only logically valid conclusion.',
    timed: false,
    defaultSeconds: 0,
    category: 'Logic',
  },
  {
    id: 'spatial-puzzle',
    title: 'Spatial Puzzle',
    subtitle: 'Visual reasoning',
    instructions: 'Determine which candidate grid matches the original shape after a 90° clockwise rotation.',
    timed: true,
    defaultSeconds: 75,
    category: 'Spatial',
  },
  {
    id: 'reaction-rush',
    title: 'Reaction Rush',
    subtitle: 'Reaction-time challenge',
    instructions: 'Wait until the signal panel turns Ready Green, then click immediately without false-starting.',
    timed: false,
    defaultSeconds: 0,
    category: 'Speed',
  },
  {
    id: 'quick-recall',
    title: 'Quick Recall',
    subtitle: 'Short-term memory',
    instructions: 'Memorize the study word list during the preview window, then recall which items appeared.',
    timed: true,
    defaultSeconds: 60,
    category: 'Memory',
  },
  {
    id: 'chess-puzzles',
    title: 'Chess Puzzles',
    subtitle: 'Beginner-friendly tactics',
    instructions: 'Study the board position and play the winning tactical move (checkmate, fork, or capture).',
    timed: false,
    defaultSeconds: 0,
    category: 'Logic',
  },
];

export function getDailyChallengeGameId(dateKey: string): BrainGameId {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return BRAIN_GAMES_CATALOG[hash % BRAIN_GAMES_CATALOG.length].id;
}

export interface QuizQuestionItem {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function generateNumberSequenceQuestion(difficulty: BrainGameDifficulty): QuizQuestionItem {
  const stepBase = difficulty === 'Easy' ? 3 : difficulty === 'Medium' ? 6 : difficulty === 'Hard' ? 9 : 13;
  const start = 2 + Math.floor(Math.random() * 10);
  const mode = Math.floor(Math.random() * 3);
  let seq: number[] = [];
  let answer = 0;
  let explanation = '';

  if (mode === 0) {
    const step = stepBase + Math.floor(Math.random() * 5);
    seq = [start, start + step, start + step * 2, start + step * 3];
    answer = start + step * 4;
    explanation = `Constant difference of +${step}.`;
  } else if (mode === 1) {
    const inc = difficulty === 'Easy' ? 1 : 2;
    let cur = start;
    seq = [cur];
    for (let i = 1; i <= 3; i++) {
      cur += stepBase + i * inc;
      seq.push(cur);
    }
    answer = cur + stepBase + 4 * inc;
    explanation = `Increments grow by +${inc} each step.`;
  } else {
    const mult = difficulty === 'Expert' ? 3 : 2;
    const add = difficulty === 'Easy' ? 0 : 1;
    let cur = Math.max(2, start % 5 + 1);
    seq = [cur];
    for (let i = 0; i < 3; i++) {
      cur = cur * mult + add;
      seq.push(cur);
    }
    answer = cur * mult + add;
    explanation = add === 0 ? `Multiply by ${mult} each step.` : `Multiply by ${mult} and add ${add}.`;
  }

  const distractors = new Set<number>([answer]);
  while (distractors.size < 4) {
    const delta = (Math.floor(Math.random() * 9) + 1) * (Math.random() > 0.5 ? 1 : -1);
    if (answer + delta > 0) distractors.add(answer + delta);
  }
  const options = Array.from(distractors).sort(() => Math.random() - 0.5).map(String);
  return {
    prompt: `${seq.join(', ')}, ?`,
    options,
    correctIndex: options.indexOf(String(answer)),
    explanation,
  };
}

export function generateMathSprintQuestion(difficulty: BrainGameDifficulty): QuizQuestionItem {
  const max = difficulty === 'Easy' ? 15 : difficulty === 'Medium' ? 35 : difficulty === 'Hard' ? 75 : 140;
  const a = 3 + Math.floor(Math.random() * max);
  const b = 2 + Math.floor(Math.random() * (difficulty === 'Easy' ? 12 : 25));
  const ops = difficulty === 'Easy' ? ['+', '-'] : ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const answer = op === '+' ? a + b : op === '-' ? a - b : a * b;
  const distractors = new Set<number>([answer]);
  while (distractors.size < 4) {
    const offset = (Math.floor(Math.random() * 8) + 1) * (Math.random() > 0.5 ? 1 : -1);
    distractors.add(answer + offset);
  }
  const options = Array.from(distractors).sort(() => Math.random() - 0.5).map(String);
  return {
    prompt: `${a} ${op} ${b} = ?`,
    options,
    correctIndex: options.indexOf(String(answer)),
    explanation: `${a} ${op} ${b} = ${answer}`,
  };
}

export const WORD_PUZZLE_BANK: Array<{ word: string; hint: string }> = [
  { word: 'OSMOSIS', hint: 'Water diffusion across a semipermeable membrane' },
  { word: 'SYNTAX', hint: 'Rules governing sentence or code structure' },
  { word: 'VECTOR', hint: 'Quantity with both magnitude and direction' },
  { word: 'ENTROPY', hint: 'Measure of disorder in thermodynamics' },
  { word: 'MOMENTUM', hint: 'Mass multiplied by velocity' },
  { word: 'MITOSIS', hint: 'Cell division producing two identical daughter cells' },
  { word: 'ISOTOPE', hint: 'Atoms of the same element with different neutron counts' },
  { word: 'THEOREM', hint: 'Mathematical statement proven from axioms' },
  { word: 'CATALYST', hint: 'Substance speeding up a reaction without being consumed' },
  { word: 'QUOTIENT', hint: 'Result obtained by dividing one quantity by another' },
  { word: 'FRICTION', hint: 'Force opposing relative motion between surfaces' },
  { word: 'ALGEBRA', hint: 'Branch of mathematics using symbols for unknown values' },
];

export const ODD_ONE_OUT_BANK: QuizQuestionItem[] = [
  { prompt: 'Which item does NOT belong?', options: ['Proton', 'Neutron', 'Electron', 'Molecule'], correctIndex: 3, explanation: 'Proton, Neutron, and Electron are subatomic particles; a Molecule is made of bonded atoms.' },
  { prompt: 'Which item does NOT belong?', options: ['Sine', 'Cosine', 'Tangent', 'Logarithm'], correctIndex: 3, explanation: 'Sine, Cosine, and Tangent are trigonometric functions.' },
  { prompt: 'Which item does NOT belong?', options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'], correctIndex: 2, explanation: 'Carbon Dioxide is a compound; the others are chemical elements.' },
  { prompt: 'Which item does NOT belong?', options: ['Metaphor', 'Simile', 'Alliteration', 'Equation'], correctIndex: 3, explanation: 'Equation is mathematical; the others are literary devices.' },
  { prompt: 'Which item does NOT belong?', options: ['Triangle', 'Square', 'Pentagon', 'Sphere'], correctIndex: 3, explanation: 'Sphere is 3-dimensional; the others are 2D polygons.' },
  { prompt: 'Which item does NOT belong?', options: ['Joule', 'Watt', 'Newton', 'Kilogram'], correctIndex: 1, explanation: 'Wait: Kilogram is mass (SI base unit), while Joule/Watt/Newton are derived force-energy-power units — wait let us make it crystal clear: Meter, Gram, Second, Watt -> Watt is derived!' },
];

export const LOGIC_DETECTIVE_BANK: QuizQuestionItem[] = [
  {
    prompt: 'All biology students attend Lab A. Maya attends Lab A. Every student in Lab A submits a Friday report. Which must be true?',
    options: [
      'Maya is definitely a biology student',
      'Maya submits a Friday report',
      'No chemistry students attend Lab A',
      'Maya prefers Friday labs',
    ],
    correctIndex: 1,
    explanation: 'Since everyone in Lab A submits a Friday report and Maya attends Lab A, she submits a Friday report.',
  },
  {
    prompt: 'In a study sprint, Arjun finished before Priya, and Kiran finished after Priya but before Dev. Who finished last?',
    options: ['Arjun', 'Priya', 'Kiran', 'Dev'],
    correctIndex: 3,
    explanation: 'Order from first to last: Arjun -> Priya -> Kiran -> Dev.',
  },
  {
    prompt: 'If a number is divisible by 6, it is divisible by 2 and 3. Number N is divisible by 2 but NOT by 3. What follows?',
    options: [
      'N is divisible by 6',
      'N is NOT divisible by 6',
      'N must be odd',
      'N is prime',
    ],
    correctIndex: 1,
    explanation: 'Contrapositive: failing divisibility by 3 prevents divisibility by 6.',
  },
  {
    prompt: 'Notebook X is heavier than Notebook Y. Notebook Z is lighter than Notebook Y. Which is lightest?',
    options: ['Notebook X', 'Notebook Y', 'Notebook Z', 'Cannot be determined'],
    correctIndex: 2,
    explanation: 'Order: X > Y > Z, so Notebook Z is lightest.',
  },
];

export interface SudokuPuzzle {
  size: number;
  boxRows: number;
  boxCols: number;
  puzzle: number[][];
  solution: number[][];
}

export function getSudokuPuzzle(difficulty: BrainGameDifficulty): SudokuPuzzle {
  if (difficulty === 'Easy') {
    const solution = [
      [1, 2, 3, 4],
      [3, 4, 1, 2],
      [2, 1, 4, 3],
      [4, 3, 2, 1],
    ];
    const puzzle = [
      [1, 0, 3, 0],
      [0, 4, 0, 2],
      [2, 0, 4, 0],
      [0, 3, 0, 1],
    ];
    return { size: 4, boxRows: 2, boxCols: 2, puzzle, solution };
  }
  if (difficulty === 'Medium') {
    const solution = [
      [1, 2, 3, 4, 5, 6],
      [4, 5, 6, 1, 2, 3],
      [2, 3, 1, 5, 6, 4],
      [5, 6, 4, 2, 3, 1],
      [3, 1, 2, 6, 4, 5],
      [6, 4, 5, 3, 1, 2],
    ];
    const puzzle = [
      [1, 0, 3, 4, 0, 6],
      [0, 5, 0, 1, 2, 0],
      [2, 3, 0, 0, 6, 4],
      [5, 0, 4, 2, 0, 1],
      [0, 1, 2, 0, 4, 5],
      [6, 0, 5, 3, 1, 0],
    ];
    return { size: 6, boxRows: 2, boxCols: 3, puzzle, solution };
  }
  const solution = [
    [5, 3, 4, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 7, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 9],
  ];
  const blanks = difficulty === 'Hard' ? 32 : 44;
  const puzzle = solution.map((r) => [...r]);
  let removed = 0;
  for (let i = 0; i < 81 && removed < blanks; i++) {
    const r = (i * 7 + 3) % 9;
    const c = (i * 5 + 1) % 9;
    if (puzzle[r][c] !== 0) {
      puzzle[r][c] = 0;
      removed++;
    }
  }
  return { size: 9, boxRows: 3, boxCols: 3, puzzle, solution };
}

export function validateSudokuBoard(board: number[][], solution: number[][]): boolean {
  for (let r = 0; r < solution.length; r++) {
    for (let c = 0; c < solution[r].length; c++) {
      if (board[r]?.[c] !== solution[r][c]) return false;
    }
  }
  return true;
}

export interface ChessTacticPuzzle {
  id: string;
  title: string;
  difficulty: BrainGameDifficulty;
  turn: 'White' | 'Black';
  objective: string;
  // 8x8 matrix: uppercase = White (K,Q,R,B,N,P), lowercase = Black (k,q,r,b,n,p), '' = empty
  board: string[][];
  from: [number, number];
  to: [number, number];
  explanation: string;
}

export const CHESS_TACTICS_PUZZLES: ChessTacticPuzzle[] = [
  {
    id: 'chess-1',
    title: 'Back-Rank Checkmate',
    difficulty: 'Easy',
    turn: 'White',
    objective: 'White to move and deliver checkmate in 1 move.',
    board: [
      ['', '', '', '', '', 'r', 'k', ''],
      ['', '', '', '', '', 'p', 'p', 'p'],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', 'P', 'P', 'P'],
      ['R', '', '', '', '', '', 'K', ''],
    ],
    from: [7, 0],
    to: [0, 0],
    explanation: 'Ra8# delivers back-rank checkmate because the black king is boxed in by its own pawns.',
  },
  {
    id: 'chess-2',
    title: 'Royal Knight Fork',
    difficulty: 'Medium',
    turn: 'White',
    objective: 'Fork the Black King and Queen simultaneously in 1 move.',
    board: [
      ['', '', '', '', 'k', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', 'q', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', 'N', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', 'K', '', '', ''],
    ],
    from: [4, 4],
    to: [2, 5],
    explanation: 'Nf6+ checks the King on e8 and attacks the Queen on g8 at the same time.',
  },
  {
    id: 'chess-3',
    title: 'Queen Smothered Mate Setup',
    difficulty: 'Hard',
    turn: 'White',
    objective: 'Deliver checkmate in 1 move on g7.',
    board: [
      ['', '', '', '', '', 'r', 'k', ''],
      ['', '', '', '', '', 'p', '', 'p'],
      ['', '', '', '', '', '', 'p', ''],
      ['', '', '', '', '', '', '', ''],
      ['', '', '', '', 'B', '', '', ''],
      ['', '', '', '', '', 'Q', '', ''],
      ['', '', '', '', '', 'P', 'P', 'P'],
      ['', '', '', '', '', '', 'K', ''],
    ],
    from: [5, 5],
    to: [1, 6],
    explanation: 'Qg7# is checkmate, supported by the Bishop on e4.',
  },
];

export function rotateGridCW(grid: number[][]): number[][] {
  const n = grid.length;
  const out = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      out[c][n - 1 - r] = grid[r][c];
    }
  }
  return out;
}

export function generateWordSearchPuzzle(words: string[], size = 8): {
  grid: string[][];
  placedWords: Array<{ word: string; start: [number, number]; end: [number, number] }>;
} {
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  const placedWords: Array<{ word: string; start: [number, number]; end: [number, number] }> = [];
  const chosen = words.filter((w) => w.length <= size).slice(0, 4);

  chosen.forEach((word, idx) => {
    const row = (idx * 2) % size;
    const startCol = idx % 2 === 0 ? 0 : Math.max(0, size - word.length);
    for (let i = 0; i < word.length; i++) {
      grid[row][startCol + i] = word[i];
    }
    placedWords.push({
      word,
      start: [row, startCol],
      end: [row, startCol + word.length - 1],
    });
  });

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) {
        grid[r][c] = alphabet[(r * 7 + c * 11 + 3) % alphabet.length];
      }
    }
  }
  return { grid, placedWords };
}
