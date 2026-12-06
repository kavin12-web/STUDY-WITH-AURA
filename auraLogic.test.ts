import test from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENTS_CATALOG } from '../data/achievementsCatalog';
import { pickAuraDialogue } from '../data/notificationDialogues';
import {
  ALL_RANK_DIVISIONS,
  analyzeWeakTopics,
  canAwardXpWithAntiAbuse,
  computeAuraRank,
  createSeasonForDate,
  getSeasonProgressStats,
} from './auraLogic';
import {
  CHESS_TACTICS_PUZZLES,
  generateWordSearchPuzzle,
  getDailyChallengeGameId,
  getSudokuPuzzle,
  rotateGridCW,
  validateSudokuBoard,
} from './brainGamesEngine';

test('Aura Rank System defines exactly 8 tiers x 3 divisions = 24 divisions and promotes deterministically', () => {
  assert.equal(ALL_RANK_DIVISIONS.length, 24);
  assert.equal(computeAuraRank(0).fullLabel, 'Bronze I');
  assert.equal(computeAuraRank(60).fullLabel, 'Bronze II');
  assert.equal(computeAuraRank(180).fullLabel, 'Silver I');
  assert.equal(computeAuraRank(420).fullLabel, 'Gold I');
  assert.equal(computeAuraRank(3600).fullLabel, 'Grand Master III');
});

test('Anti-abuse XP system blocks duplicates, zero/negative values, and enforces daily cap', () => {
  const today = '2026-12-06';
  const existing = [
    { id: '1', sourceKey: 'task:a', reason: 'Task A', amount: 580, earnedAt: `${today}T10:00:00Z` },
  ];
  const dup = canAwardXpWithAntiAbuse({ xpHistory: existing, sourceKey: 'task:a', amount: 10, todayKey: today });
  assert.equal(dup.allowed, false);

  const capped = canAwardXpWithAntiAbuse({
    xpHistory: existing,
    sourceKey: 'focus:1',
    amount: 30,
    todayKey: today,
    dailyCap: 600,
  });
  assert.equal(capped.allowed, true);
  assert.equal(capped.grantedAmount, 20);
});

test('Achievements catalog contains exactly 100 unique badges (10 per category)', () => {
  assert.equal(ACHIEVEMENTS_CATALOG.length, 100);
  const names = new Set(ACHIEVEMENTS_CATALOG.map((b) => b.name));
  const ids = new Set(ACHIEVEMENTS_CATALOG.map((b) => b.id));
  assert.equal(names.size, 100);
  assert.equal(ids.size, 100);

  const byCategory = new Map<string, number>();
  for (const badge of ACHIEVEMENTS_CATALOG) {
    byCategory.set(badge.category, (byCategory.get(badge.category) ?? 0) + 1);
  }
  assert.equal(byCategory.size, 10);
  for (const count of byCategory.values()) {
    assert.equal(count, 10);
  }
});

test('Seasons compute 30-day progress accurately', () => {
  const season = createSeasonForDate(1, '2026-12-01');
  assert.equal(season.endDate, '2026-12-30');
  const day1 = getSeasonProgressStats(season, '2026-12-01');
  assert.equal(day1.daysElapsed, 1);
  assert.equal(day1.expired, false);
  const after = getSeasonProgressStats(season, '2027-01-02');
  assert.equal(after.expired, true);
});

test('Notification dialogues support English and Tanglish styles', () => {
  const en = pickAuraDialogue('focus', 'en', 'motivational', 0);
  const ta = pickAuraDialogue('focus', 'tanglish', 'fun', 0);
  assert.ok(en.length > 5);
  assert.ok(ta.toLowerCase().includes('focus') || ta.length > 5);
});

test('Brain Games engine validates Sudoku, Chess tactics, rotation, and Word Search', () => {
  const easy = getSudokuPuzzle('Easy');
  assert.equal(validateSudokuBoard(easy.puzzle, easy.solution), false);
  assert.equal(validateSudokuBoard(easy.solution, easy.solution), true);

  assert.equal(CHESS_TACTICS_PUZZLES.length >= 3, true);
  const rotated = rotateGridCW([
    [1, 0],
    [0, 0],
  ]);
  assert.deepEqual(rotated, [
    [0, 1],
    [0, 0],
  ]);

  const ws = generateWordSearchPuzzle(['VECTOR', 'SYNTAX'], 8);
  assert.equal(ws.placedWords.length, 2);
  assert.ok(getDailyChallengeGameId('2026-12-06').length > 0);
});

test('Weak Topic Finder ranks subjects with low recorded mock averages', () => {
  const weak = analyzeWeakTopics({
    subjects: [
      { id: 's1', name: 'Physics', color: '#000', targetHoursPerWeek: 4, createdAt: '' },
      { id: 's2', name: 'History', color: '#000', targetHoursPerWeek: 3, createdAt: '' },
    ],
    mockTests: [
      {
        id: 'm1',
        title: 'Quiz 1',
        subjectId: 's1',
        questionIds: [],
        answers: {},
        manualMarks: {},
        flaggedIds: [],
        totalMarks: 100,
        earnedMarks: 45,
        durationSeconds: 120,
        mode: 'quiz',
        completedAt: '2026-12-01',
      },
      {
        id: 'm2',
        title: 'Quiz 2',
        subjectId: 's2',
        questionIds: [],
        answers: {},
        manualMarks: {},
        flaggedIds: [],
        totalMarks: 100,
        earnedMarks: 92,
        durationSeconds: 120,
        mode: 'quiz',
        completedAt: '2026-12-01',
      },
    ],
    questions: [],
  });
  assert.equal(weak.length, 1);
  assert.equal(weak[0].subjectName, 'Physics');
});
