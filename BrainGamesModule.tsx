import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Gamepad2,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ModuleIconBadge } from '../components/ModuleIconBadge';
import type { BrainGameDifficulty, BrainGameId } from '../types/study';
import {
  BRAIN_GAMES_CATALOG,
  CHESS_TACTICS_PUZZLES,
  LOGIC_DETECTIVE_BANK,
  ODD_ONE_OUT_BANK,
  WORD_PUZZLE_BANK,
  generateMathSprintQuestion,
  generateNumberSequenceQuestion,
  generateWordSearchPuzzle,
  getDailyChallengeGameId,
  getSudokuPuzzle,
  rotateGridCW,
  validateSudokuBoard,
  type BrainGameMeta,
  type QuizQuestionItem,
} from '../utils/brainGamesEngine';
import { toDateKey } from '../utils/studyLogic';

const PIECE_GLYPH: Record<string, string> = {
  K: '♔',
  Q: '♕',
  R: '♖',
  B: '♗',
  N: '♘',
  P: '♙',
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
};

const PATTERN_SEQUENCES: Array<{
  steps: string[];
  options: string[];
  correct: number;
  explanation: string;
}> = [
  { steps: ['▲', '▲▲', '▲▲▲', '?'], options: ['▲▲▲▲', '■■', '●', '▲'], correct: 0, explanation: 'Adds 1 triangle each step.' },
  { steps: ['● ○ ○', '○ ● ○', '○ ○ ●', '?'], options: ['● ○ ○', '● ● ●', '○ ○ ○', '○ ● ●'], correct: 0, explanation: 'Filled circle shifts right by 1 and wraps around.' },
  { steps: ['2■', '4■', '8■', '?'], options: ['10■', '12■', '16■', '6■'], correct: 2, explanation: 'Each step doubles the value.' },
  { steps: ['◆ 1', '◇ 3', '◆ 5', '?'], options: ['◇ 7', '◆ 7', '◇ 6', '◆ 9'], correct: 0, explanation: 'Alternates filled/hollow diamond while adding +2.' },
];

export const BrainGamesModule: React.FC = () => {
  const { brainGameScores, recordBrainGameScore, xpHistory, formatDateLabel } = useStudy();

  const todayKey = toDateKey();
  const dailyGameId = useMemo(() => getDailyChallengeGameId(todayKey), [todayKey]);
  const dailyChallengeClaimed = useMemo(
    () => xpHistory.some((x) => x.sourceKey === `brain-daily:${todayKey}`),
    [xpHistory, todayKey]
  );

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedGameId, setSelectedGameId] = useState<BrainGameId>(dailyGameId);
  const [difficulty, setDifficulty] = useState<BrainGameDifficulty>('Medium');
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'results'>('lobby');
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [feedbackBanner, setFeedbackBanner] = useState<string>('');

  // Shared quiz state (Number Ninja, Math Sprint, Odd One Out, Logic Detective, Pattern Master)
  const [quizItem, setQuizItem] = useState<QuizQuestionItem | null>(null);
  const [roundNum, setRoundNum] = useState(1);

  // Word Wizard
  const [wordIndex, setWordIndex] = useState(0);
  const [wordGuess, setWordGuess] = useState('');

  // Memory Match (4x3 or 4x4)
  const [memCards, setMemCards] = useState<Array<{ id: number; label: string; pairId: number; matched: boolean }>>([]);
  const [memFlipped, setMemFlipped] = useState<number[]>([]);

  // Spot the Difference
  const [spotGridA, setSpotGridA] = useState<string[]>([]);
  const [spotGridB, setSpotGridB] = useState<string[]>([]);
  const [spotTargets, setSpotTargets] = useState<number[]>([]);
  const [spotFound, setSpotFound] = useState<number[]>([]);

  // Sudoku
  const [sudokuData, setSudokuData] = useState(() => getSudokuPuzzle('Easy'));
  const [sudokuBoard, setSudokuBoard] = useState<number[][]>([]);
  const [sudokuFixed, setSudokuFixed] = useState<boolean[][]>([]);
  const [sudokuSel, setSudokuSel] = useState<[number, number] | null>(null);

  // Word Search
  const [wsPuzzle, setWsPuzzle] = useState(() => generateWordSearchPuzzle(['ATOM', 'CELL', 'LOGIC', 'WAVE'], 7));
  const [wsStartCell, setWsStartCell] = useState<[number, number] | null>(null);
  const [wsFoundWords, setWsFoundWords] = useState<string[]>([]);

  // Sequence Memory
  const [seqTarget, setSeqTarget] = useState<number[]>([]);
  const [seqUser, setSeqUser] = useState<number[]>([]);
  const [seqActiveTile, setSeqActiveTile] = useState<number | null>(null);
  const [seqShowing, setSeqShowing] = useState(false);

  // Spatial Puzzle
  const [spatialBase, setSpatialBase] = useState<number[][]>([]);
  const [spatialOptions, setSpatialOptions] = useState<number[][][]>([]);
  const [spatialCorrectIdx, setSpatialCorrectIdx] = useState(0);

  // Reaction Rush
  const [reactStage, setReactStage] = useState<'idle' | 'waiting' | 'ready' | 'done'>('idle');
  const [reactMsList, setReactMsList] = useState<number[]>([]);
  const reactStartRef = useRef<number>(0);
  const reactTimerRef = useRef<number | null>(null);

  // Quick Recall
  const [recallPhase, setRecallPhase] = useState<'memorize' | 'answer'>('memorize');
  const [recallTargetWords, setRecallTargetWords] = useState<string[]>([]);
  const [recallPool, setRecallPool] = useState<string[]>([]);
  const [recallPicked, setRecallPicked] = useState<string[]>([]);

  // Chess Puzzles
  const [chessIdx, setChessIdx] = useState(0);
  const [chessFrom, setChessFrom] = useState<[number, number] | null>(null);

  const selectedMeta: BrainGameMeta = useMemo(
    () => BRAIN_GAMES_CATALOG.find((g) => g.id === selectedGameId) ?? BRAIN_GAMES_CATALOG[0],
    [selectedGameId]
  );

  const personalBestMap = useMemo(() => {
    const map = new Map<BrainGameId, number>();
    for (const r of brainGameScores) {
      const prev = map.get(r.gameId) ?? 0;
      if (r.score > prev) map.set(r.gameId, r.score);
    }
    return map;
  }, [brainGameScores]);

  const finishGame = async (finalScore: number, finalCorrect: number, finalIncorrect: number, durationSecs: number) => {
    setPhase('results');
    await recordBrainGameScore({
      gameId: selectedGameId,
      difficulty,
      score: Math.max(0, Math.round(finalScore)),
      correctCount: finalCorrect,
      incorrectCount: finalIncorrect,
      durationSeconds: Math.max(1, durationSecs),
      isDailyChallenge: selectedGameId === dailyGameId,
    });
  };

  // Timer tick during 'playing'
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      if (selectedMeta.timed) {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            void finishGame(score, correctCount, incorrectCount, elapsedSeconds + 1);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, selectedMeta.timed, score, correctCount, incorrectCount, elapsedSeconds]);

  useEffect(() => {
    return () => {
      if (reactTimerRef.current) window.clearTimeout(reactTimerRef.current);
    };
  }, []);

  const setupSpatialRound = () => {
    const base = [
      [1, 0, 1],
      [1, 1, 0],
      [0, 1, 0],
    ];
    const rotated = rotateGridCW(base);
    const fake1 = rotateGridCW(rotated);
    const fake2 = base.map((r) => [...r].reverse());
    const fake3 = [
      [0, 1, 1],
      [1, 0, 1],
      [0, 0, 1],
    ];
    const opts = [rotated, fake1, fake2, fake3];
    const shuffleIdx = Math.floor(Math.random() * 4);
    [opts[0], opts[shuffleIdx]] = [opts[shuffleIdx], opts[0]];
    setSpatialBase(base);
    setSpatialOptions(opts);
    setSpatialCorrectIdx(shuffleIdx);
  };

  const playSequenceTiles = (tiles: number[]) => {
    setSeqShowing(true);
    setSeqUser([]);
    tiles.forEach((tile, i) => {
      window.setTimeout(() => {
        setSeqActiveTile(tile);
      }, i * 520 + 200);
      window.setTimeout(() => {
        setSeqActiveTile(null);
        if (i === tiles.length - 1) setSeqShowing(false);
      }, i * 520 + 500);
    });
  };

  const startGame = (targetId: BrainGameId = selectedGameId) => {
    setSelectedGameId(targetId);
    const meta = BRAIN_GAMES_CATALOG.find((g) => g.id === targetId) ?? BRAIN_GAMES_CATALOG[0];
    setScore(0);
    setCorrectCount(0);
    setIncorrectCount(0);
    setElapsedSeconds(0);
    setSecondsLeft(meta.timed ? meta.defaultSeconds : 0);
    setFeedbackBanner('');
    setRoundNum(1);
    setPhase('playing');

    switch (targetId) {
      case 'number-ninja':
        setQuizItem(generateNumberSequenceQuestion(difficulty));
        break;
      case 'math-sprint':
        setQuizItem(generateMathSprintQuestion(difficulty));
        break;
      case 'odd-one-out':
        setQuizItem(ODD_ONE_OUT_BANK[0]);
        break;
      case 'logic-detective':
        setQuizItem(LOGIC_DETECTIVE_BANK[0]);
        break;
      case 'pattern-master': {
        const p = PATTERN_SEQUENCES[0];
        setQuizItem({
          prompt: `${p.steps.join('  →  ')}`,
          options: p.options,
          correctIndex: p.correct,
          explanation: p.explanation,
        });
        break;
      }
      case 'word-wizard':
        setWordIndex(0);
        setWordGuess('');
        break;
      case 'memory-match': {
        const pairLabels =
          difficulty === 'Easy'
            ? ['Proton', 'Cell', 'Newton', 'Syntax']
            : ['Proton', 'Cell', 'Newton', 'Syntax', 'Vector', 'Mitosis'];
        const deck = [...pairLabels, ...pairLabels]
          .map((label, idx) => ({
            id: idx,
            label,
            pairId: pairLabels.indexOf(label),
            matched: false,
          }))
          .sort(() => Math.random() - 0.5);
        setMemCards(deck);
        setMemFlipped([]);
        break;
      }
      case 'spot-difference': {
        const baseSymbols = ['◆', '●', '▲', '■', '★', '✦', '◉', '❖', '⬟', '⬢', '◈', '⬣'];
        const gridA = Array.from({ length: 12 }, (_, i) => baseSymbols[i % baseSymbols.length]);
        const diffIndices = difficulty === 'Easy' ? [2, 7] : [1, 5, 10];
        const gridB = [...gridA];
        diffIndices.forEach((idx) => {
          gridB[idx] = gridA[idx] === '★' ? '✿' : '★';
        });
        setSpotGridA(gridA);
        setSpotGridB(gridB);
        setSpotTargets(diffIndices);
        setSpotFound([]);
        break;
      }
      case 'sudoku': {
        const sud = getSudokuPuzzle(difficulty);
        setSudokuData(sud);
        setSudokuBoard(sud.puzzle.map((r) => [...r]));
        setSudokuFixed(sud.puzzle.map((r) => r.map((v) => v !== 0)));
        setSudokuSel(null);
        break;
      }
      case 'word-search': {
        const ws = generateWordSearchPuzzle(['ATOM', 'CELL', 'LOGIC', 'WAVE'], 7);
        setWsPuzzle(ws);
        setWsStartCell(null);
        setWsFoundWords([]);
        break;
      }
      case 'sequence-memory': {
        const len = difficulty === 'Easy' ? 3 : difficulty === 'Medium' ? 4 : 5;
        const firstSeq = Array.from({ length: len }, () => Math.floor(Math.random() * 9));
        setSeqTarget(firstSeq);
        playSequenceTiles(firstSeq);
        break;
      }
      case 'spatial-puzzle':
        setupSpatialRound();
        break;
      case 'reaction-rush':
        setReactStage('idle');
        setReactMsList([]);
        break;
      case 'quick-recall': {
        const targets = ['Osmosis', 'Vector', 'Theorem', 'Catalyst'];
        const distractors = ['Friction', 'Proton', 'Clause', 'Ellipse'];
        setRecallTargetWords(targets);
        setRecallPool([...targets, ...distractors].sort(() => Math.random() - 0.5));
        setRecallPicked([]);
        setRecallPhase('memorize');
        window.setTimeout(() => setRecallPhase('answer'), 4000);
        break;
      }
      case 'chess-puzzles':
        setChessIdx(0);
        setChessFrom(null);
        break;
    }
  };

  const handleQuizAnswer = (chosenIdx: number) => {
    if (!quizItem) return;
    const isCorrect = chosenIdx === quizItem.correctIndex;
    const nextScore = score + (isCorrect ? 20 : 0);
    const nextCorrect = correctCount + (isCorrect ? 1 : 0);
    const nextIncorrect = incorrectCount + (isCorrect ? 0 : 1);
    setScore(nextScore);
    setCorrectCount(nextCorrect);
    setIncorrectCount(nextIncorrect);
    setFeedbackBanner(
      isCorrect ? `Correct! ${quizItem.explanation}` : `Not quite — ${quizItem.explanation}`
    );

    const nextRound = roundNum + 1;
    setRoundNum(nextRound);

    if (selectedGameId === 'number-ninja') {
      if (nextRound > 6) {
        void finishGame(nextScore, nextCorrect, nextIncorrect, elapsedSeconds);
      } else {
        setQuizItem(generateNumberSequenceQuestion(difficulty));
      }
    } else if (selectedGameId === 'math-sprint') {
      setQuizItem(generateMathSprintQuestion(difficulty));
    } else if (selectedGameId === 'odd-one-out') {
      if (nextRound > ODD_ONE_OUT_BANK.length) {
        void finishGame(nextScore, nextCorrect, nextIncorrect, elapsedSeconds);
      } else {
        setQuizItem(ODD_ONE_OUT_BANK[nextRound - 1]);
      }
    } else if (selectedGameId === 'logic-detective') {
      if (nextRound > LOGIC_DETECTIVE_BANK.length) {
        void finishGame(nextScore, nextCorrect, nextIncorrect, elapsedSeconds);
      } else {
        setQuizItem(LOGIC_DETECTIVE_BANK[nextRound - 1]);
      }
    } else if (selectedGameId === 'pattern-master') {
      if (nextRound > PATTERN_SEQUENCES.length) {
        void finishGame(nextScore, nextCorrect, nextIncorrect, elapsedSeconds);
      } else {
        const p = PATTERN_SEQUENCES[nextRound - 1];
        setQuizItem({
          prompt: `${p.steps.join('  →  ')}`,
          options: p.options,
          correctIndex: p.correct,
          explanation: p.explanation,
        });
      }
    }
  };

  const renderGameplay = () => {
    switch (selectedGameId) {
      case 'number-ninja':
      case 'math-sprint':
      case 'odd-one-out':
      case 'logic-detective':
      case 'pattern-master':
        return (
          <div className="space-y-4">
            <div className="rounded-2xl border p-5 text-center" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Question {roundNum}
              </div>
              <div className="mt-2 text-xl font-extrabold">{quizItem?.prompt}</div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {quizItem?.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleQuizAnswer(idx)}
                  className="rounded-xl border px-4 py-3 text-sm font-bold transition-colors hover:bg-black/5"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card)' }}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        );

      case 'word-wizard': {
        const current = WORD_PUZZLE_BANK[wordIndex % WORD_PUZZLE_BANK.length];
        const scrambled = current.word
          .split('')
          .sort((a, b) => a.charCodeAt(0) - b.charCodeAt(0))
          .join(' ');
        const checkWord = (e: React.FormEvent) => {
          e.preventDefault();
          const ok = wordGuess.trim().toUpperCase() === current.word;
          const nextS = score + (ok ? 25 : 0);
          const nextC = correctCount + (ok ? 1 : 0);
          const nextI = incorrectCount + (ok ? 0 : 1);
          setScore(nextS);
          setCorrectCount(nextC);
          setIncorrectCount(nextI);
          setFeedbackBanner(ok ? `Matched ${current.word}!` : `Expected ${current.word}`);
          setWordGuess('');
          if (wordIndex + 1 >= 5) {
            void finishGame(nextS, nextC, nextI, elapsedSeconds);
          } else {
            setWordIndex((w) => w + 1);
          }
        };
        return (
          <form onSubmit={checkWord} className="space-y-4">
            <div className="rounded-2xl border p-5 text-center" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
              <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Clue: {current.hint}
              </div>
              <div className="mt-2 font-mono-tabular text-2xl font-extrabold tracking-widest">
                {scrambled}
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={wordGuess}
                onChange={(e) => setWordGuess(e.target.value)}
                placeholder="Type unscrambled word..."
                className="flex-1 rounded-xl border px-3.5 py-2.5 text-sm uppercase"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />
              <button
                type="submit"
                className="rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Submit
              </button>
            </div>
          </form>
        );
      }

      case 'memory-match':
        return (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {memCards.map((card, idx) => {
              const revealed = card.matched || memFlipped.includes(idx);
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={revealed || memFlipped.length >= 2}
                  onClick={() => {
                    const nextFlipped = [...memFlipped, idx];
                    setMemFlipped(nextFlipped);
                    if (nextFlipped.length === 2) {
                      const [a, b] = nextFlipped;
                      const match = memCards[a].pairId === memCards[b].pairId;
                      if (match) {
                        const updated = memCards.map((c, i) =>
                          i === a || i === b ? { ...c, matched: true } : c
                        );
                        setMemCards(updated);
                        setMemFlipped([]);
                        const ns = score + 25;
                        const nc = correctCount + 1;
                        setScore(ns);
                        setCorrectCount(nc);
                        if (updated.every((c) => c.matched)) {
                          void finishGame(ns, nc, incorrectCount, elapsedSeconds);
                        }
                      } else {
                        setIncorrectCount((x) => x + 1);
                        window.setTimeout(() => setMemFlipped([]), 650);
                      }
                    }
                  }}
                  className="h-20 rounded-xl border text-xs font-bold transition-colors"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: card.matched
                      ? 'var(--accent-light-sage)'
                      : revealed
                        ? 'var(--accent-yellow)'
                        : 'var(--bg-sidebar)',
                    color: revealed ? 'var(--text-primary)' : '#F7F6F0',
                  }}
                >
                  {revealed ? card.label : '?'}
                </button>
              );
            })}
          </div>
        );

      case 'spot-difference':
        return (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 text-xs font-bold">Original Grid A</div>
              <div className="grid grid-cols-4 gap-2">
                {spotGridA.map((sym, i) => (
                  <div
                    key={i}
                    className="flex h-12 items-center justify-center rounded-xl border text-lg"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                  >
                    {sym}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-bold">
                Tap Changes in Grid B ({spotFound.length}/{spotTargets.length} found)
              </div>
              <div className="grid grid-cols-4 gap-2">
                {spotGridB.map((sym, i) => {
                  const found = spotFound.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        if (found) return;
                        if (spotTargets.includes(i)) {
                          const nextFound = [...spotFound, i];
                          const ns = score + 30;
                          const nc = correctCount + 1;
                          setSpotFound(nextFound);
                          setScore(ns);
                          setCorrectCount(nc);
                          if (nextFound.length === spotTargets.length) {
                            void finishGame(ns, nc, incorrectCount, elapsedSeconds);
                          }
                        } else {
                          setIncorrectCount((x) => x + 1);
                          setFeedbackBanner('That tile matches Grid A.');
                        }
                      }}
                      className="flex h-12 items-center justify-center rounded-xl border text-lg"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: found ? 'var(--accent-light-sage)' : 'var(--bg-card)',
                      }}
                    >
                      {sym}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'sudoku':
        return (
          <div className="space-y-4">
            <div
              className="mx-auto grid gap-1 w-fit"
              style={{ gridTemplateColumns: `repeat(${sudokuData.size}, minmax(0, 1fr))` }}
            >
              {sudokuBoard.map((row, r) =>
                row.map((val, c) => {
                  const fixed = sudokuFixed[r]?.[c];
                  const selected = sudokuSel?.[0] === r && sudokuSel?.[1] === c;
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      disabled={fixed}
                      onClick={() => setSudokuSel([r, c])}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border text-sm font-bold tabular-nums"
                      style={{
                        borderColor: selected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        backgroundColor: fixed
                          ? 'var(--bg-card-muted)'
                          : selected
                            ? 'var(--accent-light-sage)'
                            : 'var(--bg-card)',
                      }}
                    >
                      {val || ''}
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {Array.from({ length: sudokuData.size }, (_, i) => i + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    if (!sudokuSel) return;
                    const [r, c] = sudokuSel;
                    const copy = sudokuBoard.map((row) => [...row]);
                    copy[r][c] = num;
                    setSudokuBoard(copy);
                  }}
                  className="h-9 w-9 rounded-lg border text-xs font-bold hover:bg-black/5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  if (validateSudokuBoard(sudokuBoard, sudokuData.solution)) {
                    void finishGame(100, 1, incorrectCount, elapsedSeconds);
                  } else {
                    setIncorrectCount((x) => x + 1);
                    setFeedbackBanner('Some cells do not match the Sudoku rules yet.');
                  }
                }}
                className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Check Solution
              </button>
            </div>
          </div>
        );

      case 'word-search':
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <span>Find words (tap first letter, then last letter):</span>
              {wsPuzzle.placedWords.map((pw) => (
                <span
                  key={pw.word}
                  className={`rounded-lg px-2 py-0.5 font-bold ${
                    wsFoundWords.includes(pw.word) ? 'line-through opacity-50 bg-emerald-100' : 'bg-amber-100'
                  }`}
                >
                  {pw.word}
                </span>
              ))}
            </div>
            <div className="mx-auto grid grid-cols-7 gap-1 w-fit">
              {wsPuzzle.grid.map((row, r) =>
                row.map((ch, c) => {
                  const isStart = wsStartCell?.[0] === r && wsStartCell?.[1] === c;
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => {
                        if (!wsStartCell) {
                          setWsStartCell([r, c]);
                          return;
                        }
                        const hit = wsPuzzle.placedWords.find(
                          (pw) =>
                            !wsFoundWords.includes(pw.word) &&
                            pw.start[0] === wsStartCell[0] &&
                            pw.start[1] === wsStartCell[1] &&
                            pw.end[0] === r &&
                            pw.end[1] === c
                        );
                        setWsStartCell(null);
                        if (hit) {
                          const nextFound = [...wsFoundWords, hit.word];
                          const ns = score + 25;
                          const nc = correctCount + 1;
                          setWsFoundWords(nextFound);
                          setScore(ns);
                          setCorrectCount(nc);
                          setFeedbackBanner(`Found ${hit.word}!`);
                          if (nextFound.length === wsPuzzle.placedWords.length) {
                            void finishGame(ns, nc, incorrectCount, elapsedSeconds);
                          }
                        } else {
                          setIncorrectCount((x) => x + 1);
                          setFeedbackBanner('Not a hidden word span—try first & last letters again.');
                        }
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-extrabold"
                      style={{
                        borderColor: isStart ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        backgroundColor: isStart ? 'var(--accent-light-sage)' : 'var(--bg-card)',
                      }}
                    >
                      {ch}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        );

      case 'sequence-memory':
        return (
          <div className="space-y-3 text-center">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {seqShowing ? 'Watch the sequence carefully...' : `Repeat ${seqTarget.length} steps (${seqUser.length}/${seqTarget.length})`}
            </p>
            <div className="mx-auto grid grid-cols-3 gap-2.5 w-60">
              {Array.from({ length: 9 }, (_, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={seqShowing}
                  onClick={() => {
                    const step = seqUser.length;
                    if (seqTarget[step] === idx) {
                      const nextU = [...seqUser, idx];
                      setSeqUser(nextU);
                      if (nextU.length === seqTarget.length) {
                        const ns = score + 40;
                        const nc = correctCount + 1;
                        setScore(ns);
                        setCorrectCount(nc);
                        if (nc >= 3) {
                          void finishGame(ns, nc, incorrectCount, elapsedSeconds);
                        } else {
                          const longer = [...seqTarget, Math.floor(Math.random() * 9)];
                          setSeqTarget(longer);
                          playSequenceTiles(longer);
                        }
                      }
                    } else {
                      void finishGame(score, correctCount, incorrectCount + 1, elapsedSeconds);
                    }
                  }}
                  className="h-16 rounded-xl border transition-colors"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: seqActiveTile === idx ? '#193D32' : 'var(--bg-canvas)',
                  }}
                  aria-label={`Tile ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        );

      case 'spatial-puzzle':
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-4">
              <div className="text-xs font-bold">Original Shape:</div>
              <div className="grid grid-cols-3 gap-1">
                {spatialBase.flat().map((v, i) => (
                  <div
                    key={i}
                    className="h-6 w-6 rounded"
                    style={{ backgroundColor: v ? 'var(--accent-primary)' : 'var(--bg-card-muted)' }}
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {spatialOptions.map((grid, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const ok = idx === spatialCorrectIdx;
                    const ns = score + (ok ? 30 : 0);
                    const nc = correctCount + (ok ? 1 : 0);
                    const ni = incorrectCount + (ok ? 0 : 1);
                    setScore(ns);
                    setCorrectCount(nc);
                    setIncorrectCount(ni);
                    if (roundNum >= 3) {
                      void finishGame(ns, nc, ni, elapsedSeconds);
                    } else {
                      setRoundNum((r) => r + 1);
                      setupSpatialRound();
                    }
                  }}
                  className="flex flex-col items-center rounded-xl border p-3 hover:bg-black/5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="grid grid-cols-3 gap-1">
                    {grid.flat().map((v, j) => (
                      <div
                        key={j}
                        className="h-5 w-5 rounded"
                        style={{ backgroundColor: v ? 'var(--accent-secondary)' : 'var(--bg-card-muted)' }}
                      />
                    ))}
                  </div>
                  <span className="mt-2 text-xs font-bold">Option {idx + 1}</span>
                </button>
              ))}
            </div>
          </div>
        );

      case 'reaction-rush':
        return (
          <div className="space-y-4 text-center">
            <button
              type="button"
              onClick={() => {
                if (reactStage === 'idle' || reactStage === 'done') {
                  setReactStage('waiting');
                  reactTimerRef.current = window.setTimeout(() => {
                    reactStartRef.current = performance.now();
                    setReactStage('ready');
                  }, 1200 + Math.floor(Math.random() * 1400));
                } else if (reactStage === 'waiting') {
                  if (reactTimerRef.current) window.clearTimeout(reactTimerRef.current);
                  setReactStage('idle');
                  setIncorrectCount((x) => x + 1);
                  setFeedbackBanner('Too early! Wait for green before clicking.');
                } else if (reactStage === 'ready') {
                  const ms = Math.round(performance.now() - reactStartRef.current);
                  const nextList = [...reactMsList, ms];
                  setReactMsList(nextList);
                  const pts = Math.max(10, 60 - Math.floor(ms / 15));
                  const ns = score + pts;
                  const nc = correctCount + 1;
                  setScore(ns);
                  setCorrectCount(nc);
                  setFeedbackBanner(`Reaction time: ${ms} ms`);
                  if (nextList.length >= 3) {
                    setReactStage('done');
                    void finishGame(ns, nc, incorrectCount, elapsedSeconds);
                  } else {
                    setReactStage('idle');
                  }
                }
              }}
              className="mx-auto flex h-44 w-full max-w-md items-center justify-center rounded-2xl border text-lg font-extrabold transition-colors"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor:
                  reactStage === 'ready'
                    ? '#166534'
                    : reactStage === 'waiting'
                      ? '#991B1B'
                      : 'var(--accent-light-sage)',
                color: reactStage === 'ready' || reactStage === 'waiting' ? '#FFFFFF' : 'var(--text-primary)',
              }}
            >
              {reactStage === 'idle' && `Round ${reactMsList.length + 1}/3: Click to Arm`}
              {reactStage === 'waiting' && 'Wait for Green...'}
              {reactStage === 'ready' && 'CLICK NOW!'}
              {reactStage === 'done' && 'Complete!'}
            </button>
          </div>
        );

      case 'quick-recall':
        return (
          <div className="space-y-4">
            {recallPhase === 'memorize' ? (
              <div className="rounded-2xl border p-6 text-center" style={{ backgroundColor: 'var(--accent-light-sage)', borderColor: 'var(--border-subtle)' }}>
                <div className="text-xs font-bold uppercase">Memorize These 4 Terms (4 seconds)</div>
                <div className="mt-3 flex flex-wrap justify-center gap-3 text-lg font-extrabold">
                  {recallTargetWords.map((w) => (
                    <span key={w} className="rounded-xl bg-white px-4 py-2">{w}</span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-semibold">Select the 4 terms you just memorized:</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {recallPool.map((w) => {
                    const picked = recallPicked.includes(w);
                    return (
                      <button
                        key={w}
                        type="button"
                        onClick={() =>
                          setRecallPicked((prev) =>
                            prev.includes(w) ? prev.filter((x) => x !== w) : [...prev, w]
                          )
                        }
                        className="rounded-xl border px-3 py-2.5 text-sm font-bold"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          backgroundColor: picked ? 'var(--accent-primary)' : 'var(--bg-card)',
                          color: picked ? '#FFFFFF' : 'var(--text-primary)',
                        }}
                      >
                        {w}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const hits = recallPicked.filter((w) => recallTargetWords.includes(w)).length;
                    const misses = Math.max(0, recallPicked.length - hits);
                    void finishGame(hits * 25, hits, misses, elapsedSeconds);
                  }}
                  className="rounded-xl px-5 py-2 text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Submit Recall ({recallPicked.length} selected)
                </button>
              </div>
            )}
          </div>
        );

      case 'chess-puzzles': {
        const puzzle = CHESS_TACTICS_PUZZLES[chessIdx % CHESS_TACTICS_PUZZLES.length];
        return (
          <div className="space-y-4">
            <div className="rounded-xl p-3 text-xs" style={{ backgroundColor: 'var(--bg-canvas)' }}>
              <strong>{puzzle.title}</strong> ({puzzle.turn} to move): {puzzle.objective}
            </div>
            <div className="mx-auto grid grid-cols-8 w-fit border" style={{ borderColor: 'var(--border-subtle)' }}>
              {puzzle.board.map((row, r) =>
                row.map((piece, c) => {
                  const darkSq = (r + c) % 2 === 1;
                  const isSelected = chessFrom?.[0] === r && chessFrom?.[1] === c;
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => {
                        if (!chessFrom) {
                          if (piece) setChessFrom([r, c]);
                          return;
                        }
                        const isWinningMove =
                          chessFrom[0] === puzzle.from[0] &&
                          chessFrom[1] === puzzle.from[1] &&
                          r === puzzle.to[0] &&
                          c === puzzle.to[1];
                        setChessFrom(null);
                        if (isWinningMove) {
                          const ns = score + 40;
                          const nc = correctCount + 1;
                          setScore(ns);
                          setCorrectCount(nc);
                          setFeedbackBanner(puzzle.explanation);
                          if (chessIdx + 1 >= CHESS_TACTICS_PUZZLES.length) {
                            void finishGame(ns, nc, incorrectCount, elapsedSeconds);
                          } else {
                            setChessIdx((i) => i + 1);
                          }
                        } else {
                          setIncorrectCount((x) => x + 1);
                          setFeedbackBanner('Not the strongest tactic—look for check or fork!');
                        }
                      }}
                      className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center text-xl select-none"
                      style={{
                        backgroundColor: isSelected
                          ? '#FCD34D'
                          : darkSq
                            ? '#8FA996'
                            : '#F7F6F0',
                      }}
                    >
                      {piece ? PIECE_GLYPH[piece] ?? piece : ''}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        );
      }
    }
  };

  const categories = ['All', 'Numerical', 'Memory', 'Verbal', 'Logic', 'Spatial', 'Speed'];
  const visibleCatalog = BRAIN_GAMES_CATALOG.filter(
    (g) => categoryFilter === 'All' || g.category === categoryFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ModuleIconBadge route="brain-games" size="lg" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Brain Games Studio</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              15 engaging cognitive puzzles for pattern fluency, mental calculation, vocabulary, and memory warm-ups.
            </p>
          </div>
        </div>
        <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
          Recreational cognitive training — not a clinical assessment.
        </div>
      </div>

      {/* Daily Brain Challenge Highlight */}
      <div
        className="rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--accent-light-sage)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-3">
          <Trophy className="h-7 w-7 text-amber-700 shrink-0" />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
              Today’s Daily Brain Challenge (+10 XP Bonus)
            </div>
            <div className="text-base font-extrabold">
              {BRAIN_GAMES_CATALOG.find((g) => g.id === dailyGameId)?.title} ·{' '}
              {dailyChallengeClaimed ? 'Completed Today' : 'Ready to Play'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => startGame(dailyGameId)}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <Play className="h-3.5 w-3.5" />
          Play Daily Challenge
        </button>
      </div>

      {/* Active Game Arena OR Catalog Grid */}
      {phase !== 'lobby' ? (
        <section className="aura-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <h2 className="text-lg font-extrabold">{selectedMeta.title}</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {selectedMeta.instructions} · Difficulty: <strong>{difficulty}</strong>
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              {selectedMeta.timed && (
                <span className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-mono-tabular">
                  <Clock className="h-3.5 w-3.5" /> {secondsLeft}s
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-mono-tabular">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" /> {correctCount}
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-mono-tabular">
                <XCircle className="h-3.5 w-3.5 text-red-600" /> {incorrectCount}
              </span>
              <span className="rounded-xl px-3 py-1.5 text-white font-mono-tabular" style={{ backgroundColor: 'var(--accent-primary)' }}>
                Score: {score}
              </span>
              <button
                type="button"
                onClick={() => setPhase('lobby')}
                className="rounded-xl border px-3 py-1.5 font-semibold hover:bg-black/5"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                All Games
              </button>
            </div>
          </div>

          {feedbackBanner && (
            <div className="rounded-xl px-4 py-2 text-xs font-semibold" style={{ backgroundColor: 'var(--accent-yellow)' }}>
              {feedbackBanner}
            </div>
          )}

          {phase === 'playing' ? (
            renderGameplay()
          ) : (
            <div className="py-6 text-center space-y-4">
              <Award className="mx-auto h-12 w-12 text-amber-600" />
              <div>
                <h3 className="text-xl font-extrabold">Session Complete!</h3>
                <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Final Score: <strong className="font-mono-tabular">{score}</strong> · Correct:{' '}
                  <strong>{correctCount}</strong> · Personal Best:{' '}
                  <strong>{Math.max(score, personalBestMap.get(selectedGameId) ?? 0)}</strong>
                </p>
              </div>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startGame(selectedGameId)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Play Again
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('lobby')}
                  className="rounded-xl border px-4 py-2.5 text-xs font-semibold hover:bg-black/5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Back to 15 Games
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    categoryFilter === cat ? 'text-white' : ''
                  }`}
                  style={{
                    backgroundColor: categoryFilter === cat ? 'var(--accent-primary)' : 'var(--bg-card)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold">Difficulty:</span>
              {(['Easy', 'Medium', 'Hard', 'Expert'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold ${
                    difficulty === lvl ? 'text-white' : ''
                  }`}
                  style={{
                    backgroundColor: difficulty === lvl ? 'var(--accent-secondary)' : 'var(--bg-card)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* 15 Games Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleCatalog.map((game) => {
              const best = personalBestMap.get(game.id) ?? 0;
              const isDaily = game.id === dailyGameId;
              return (
                <div key={game.id} className="aura-card rounded-2xl p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-secondary)' }}>
                        {game.category} {isDaily ? '· Daily Challenge' : ''}
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Best: {best}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-extrabold flex items-center gap-2">
                      <Gamepad2 className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                      {game.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {game.instructions}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startGame(game.id)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Start ({difficulty})
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Recent Brain Game History */}
      <section className="aura-card rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-700" />
            Recent Brain Game Runs ({brainGameScores.length})
          </h2>
        </div>
        {brainGameScores.length === 0 ? (
          <p className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
            Play any of the 15 Brain Games above to start building your personal score log.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {brainGameScores.slice(0, 6).map((rec) => {
              const title = BRAIN_GAMES_CATALOG.find((g) => g.id === rec.gameId)?.title ?? rec.gameId;
              return (
                <div
                  key={rec.id}
                  className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                >
                  <div>
                    <div className="font-bold">{title}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>
                      {rec.difficulty} · {formatDateLabel(rec.playedAt)}
                    </div>
                  </div>
                  <div className="font-mono-tabular font-extrabold">{rec.score} pts</div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
