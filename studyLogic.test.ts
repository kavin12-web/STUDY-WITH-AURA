import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySpacedRepetition,
  buildDoubtPrompt,
  calculateChapterProgressPercent,
  calculateExamReadiness,
  calculateStudyHealth,
  calculateStudyStreak,
  canAwardXp,
  computeLevel,
  computeNextRecurrenceDate,
  computeReminderTriggerIso,
  computeSnoozeTargetIso,
  evaluateLinearOrQuadratic,
  findFreeSlotsForDay,
  generateSmartBriefing,
  getDueRemindersToFire,
  getForgettingRadarCards,
  safeEvaluateMathExpression,
  validateBackupPayload,
} from './studyLogic';
import type { Chapter, Flashcard, StudyNote, StudyTask } from '../types/study';

test('computeLevel computes accurate level tiers and progress', () => {
  assert.equal(computeLevel(0).name, 'Beginner');
  assert.equal(computeLevel(0).nextXp, 100);
  assert.equal(computeLevel(50).progressPercent, 50);
  assert.equal(computeLevel(100).name, 'Explorer');
  assert.equal(computeLevel(500).name, 'Scholar');
  assert.equal(computeLevel(2600).name, 'Legend');
  assert.equal(computeLevel(2600).nextXp, null);
});

test('canAwardXp prevents duplicate XP for the same source key', () => {
  const history = [
    {
      id: '1',
      sourceKey: 'task:t1',
      reason: 'Completed task',
      amount: 10,
      earnedAt: '2026-12-05T10:00:00Z',
    },
  ];
  assert.equal(canAwardXp(history, 'task:t1'), false);
  assert.equal(canAwardXp(history, 'task:t2'), true);
});

test('applySpacedRepetition schedules remember vs need practice accurately', () => {
  const card: Flashcard = {
    id: 'c1',
    deckId: 'd1',
    subjectId: 's1',
    front: 'What is F = ma?',
    back: 'Newton second law',
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 0,
    lapses: 0,
    nextReviewDate: '2026-12-05',
    createdAt: '2026-12-01T10:00:00Z',
  };

  const r1 = applySpacedRepetition(card, 'remember', '2026-12-05');
  assert.equal(r1.repetitions, 1);
  assert.equal(r1.intervalDays, 1);
  assert.equal(r1.nextReviewDate, '2026-12-06');

  const r2 = applySpacedRepetition(r1, 'remember', '2026-12-06');
  assert.equal(r2.repetitions, 2);
  assert.equal(r2.intervalDays, 3);
  assert.equal(r2.nextReviewDate, '2026-12-09');

  const lapsed = applySpacedRepetition(r2, 'practice', '2026-12-09');
  assert.equal(lapsed.repetitions, 0);
  assert.equal(lapsed.lapses, 1);
  assert.equal(lapsed.intervalDays, 1);
  assert.equal(lapsed.nextReviewDate, '2026-12-10');
});

test('getForgettingRadarCards identifies overdue and high-lapse cards', () => {
  const cards: Flashcard[] = [
    {
      id: 'c1',
      deckId: 'd1',
      subjectId: 's1',
      front: 'Fresh card',
      back: 'A',
      intervalDays: 3,
      easeFactor: 2.5,
      repetitions: 2,
      lapses: 0,
      nextReviewDate: '2026-12-08',
      lastReviewedAt: '2026-12-04T09:00:00Z',
      createdAt: '2026-12-01T09:00:00Z',
    },
    {
      id: 'c2',
      deckId: 'd1',
      subjectId: 's1',
      front: 'Overdue card',
      back: 'B',
      intervalDays: 1,
      easeFactor: 2.1,
      repetitions: 0,
      lapses: 3,
      nextReviewDate: '2026-12-02',
      lastReviewedAt: '2026-12-01T09:00:00Z',
      createdAt: '2026-11-28T09:00:00Z',
    },
  ];
  const radar = getForgettingRadarCards(cards, '2026-12-05');
  assert.equal(radar.length, 1);
  assert.equal(radar[0].card.id, 'c2');
  assert.equal(radar[0].urgency, 'High');
});

test('generateSmartBriefing builds personalized briefing from real user data', () => {
  const tasks: StudyTask[] = [
    {
      id: 't1',
      title: 'Algebra sheet',
      subjectId: 'math',
      category: 'Homework',
      priority: 'high',
      dueDate: '2026-12-05',
      recurrence: 'none',
      completed: false,
      createdAt: '2026-12-04T10:00:00Z',
    },
    {
      id: 't2',
      title: 'Cell diagram',
      subjectId: 'sci',
      category: 'Assignment',
      priority: 'medium',
      dueDate: '2026-12-06',
      recurrence: 'none',
      completed: false,
      createdAt: '2026-12-04T10:00:00Z',
    },
  ];
  const chapters: Chapter[] = [
    {
      id: 'ch1',
      subjectId: 'math',
      title: 'Quadratics',
      battleRead: true,
      battleUnderstand: true,
      battlePractise: true,
      battleRevise: false,
      createdAt: '2026-12-01T10:00:00Z',
    },
  ];
  const lines = generateSmartBriefing({
    tasks,
    subjects: [
      { id: 'math', name: 'Mathematics', color: '#28563F', targetHoursPerWeek: 5, createdAt: '' },
      { id: 'sci', name: 'Science', color: '#4A7C59', targetHoursPerWeek: 4, createdAt: '' },
    ],
    chapters,
    examinations: [
      {
        id: 'e1',
        title: 'Midterm Finals',
        examDate: '2026-12-08',
        subjectIds: ['math'],
        createdAt: '',
      },
    ],
    flashcards: [],
    focusMinutesToday: 30,
    dailyGoalMinutes: 120,
    todayKey: '2026-12-05',
  });

  assert.ok(lines.some((l) => l.includes('1 task scheduled for today')));
  assert.ok(lines.some((l) => l.includes('Science task "Cell diagram" is due tomorrow')));
  assert.ok(lines.some((l) => l.includes('Mathematics syllabus is 75% complete')));
  assert.ok(lines.some((l) => l.includes('Midterm Finals') && l.includes('3 days')));
});

test('findFreeSlotsForDay identifies gaps accurately', () => {
  const slots = findFreeSlotsForDay(
    [
      {
        id: 'p1',
        day: 'Monday',
        startTime: '08:00',
        endTime: '12:00',
        title: 'Morning School',
        kind: 'School',
      },
      {
        id: 'p2',
        day: 'Monday',
        startTime: '14:00',
        endTime: '15:30',
        title: 'Physics Tuition',
        kind: 'Tuition',
      },
    ],
    'Monday',
    '06:00',
    '22:00',
    30
  );
  assert.equal(slots.length, 3);
  assert.deepEqual(slots[0], {
    day: 'Monday',
    startTime: '06:00',
    endTime: '08:00',
    durationMinutes: 120,
  });
  assert.deepEqual(slots[1], {
    day: 'Monday',
    startTime: '12:00',
    endTime: '14:00',
    durationMinutes: 120,
  });
  assert.deepEqual(slots[2], {
    day: 'Monday',
    startTime: '15:30',
    endTime: '22:00',
    durationMinutes: 390,
  });
});

test('calculateStudyStreak & calculateStudyHealth & calculateExamReadiness', () => {
  const streak = calculateStudyStreak(
    [
      { id: '1', mode: 'pomodoro', durationMinutes: 25, distractions: 0, completedAt: '2026-12-05T10:00:00Z' },
      { id: '2', mode: 'pomodoro', durationMinutes: 25, distractions: 0, completedAt: '2026-12-04T10:00:00Z' },
      { id: '3', mode: 'pomodoro', durationMinutes: 25, distractions: 0, completedAt: '2026-12-03T10:00:00Z' },
    ],
    [],
    [],
    '2026-12-05'
  );
  assert.equal(streak, 3);

  const health = calculateStudyHealth({
    focusMinutesToday: 60,
    dailyGoalMinutes: 60,
    completedTasksToday: 2,
    pendingTasksCount: 2,
    dueCardsReviewedToday: 5,
    streak: 4,
  });
  assert.ok(health >= 70 && health <= 100);

  const ch: Chapter = {
    id: 'ch1',
    subjectId: 's1',
    title: 'Optics',
    battleRead: true,
    battleUnderstand: true,
    battlePractise: false,
    battleRevise: false,
    createdAt: '',
  };
  assert.equal(calculateChapterProgressPercent(ch), 50);

  const readiness = calculateExamReadiness({
    exam: { id: 'e1', title: 'Physics', examDate: '2026-12-10', subjectIds: ['s1'], createdAt: '' },
    chapters: [ch],
    questions: [],
    mockTests: [],
  });
  assert.equal(readiness, Math.round(50 * 0.55));
});

test('equation solver and math evaluator handle valid and invalid inputs', () => {
  const lin = evaluateLinearOrQuadratic('2x + 4 = 10');
  assert.equal(lin.valid, true);
  assert.equal(lin.summary, 'x = 3');

  const quad = evaluateLinearOrQuadratic('x^2 - 5x + 6 = 0');
  assert.equal(quad.valid, true);
  assert.ok(quad.summary.includes('3') && quad.summary.includes('2'));

  const expr = safeEvaluateMathExpression('sqrt(144) + 2^3');
  assert.equal(expr.ok, true);
  assert.equal(expr.result, 20);

  const badExpr = safeEvaluateMathExpression('alert(1)');
  assert.equal(badExpr.ok, false);
});

test('buildDoubtPrompt dynamically includes profile, notes, and style instructions', () => {
  const note: StudyNote = {
    id: 'n1',
    notebookId: 'nb1',
    subjectId: 's1',
    title: 'Ohm Law Notes',
    htmlContent: '<p>V = I * R</p>',
    plainText: 'V = I * R at constant temperature.',
    tags: [],
    pinned: false,
    favourite: false,
    createdAt: '',
    updatedAt: '',
  };

  const prompt = buildDoubtPrompt({
    doubt: 'Why does resistance increase with temperature in metals?',
    subjectName: 'Physics',
    grade: 'Grade 10',
    chapterName: 'Electricity',
    style: 'Tanglish Explanation',
    difficulty: 'Intermediate',
    additionalInstructions: 'Keep it under 150 words',
    includeNotes: true,
    selectedNotes: [note],
    includeLearningPrefs: true,
    profile: {
      id: 'student',
      name: 'Kavin',
      initials: 'K',
      grade: 'Grade 10',
      schoolName: 'Sunrise High',
      preferredLanguage: 'English',
      learningPreferences: 'Visual analogies and short bullets',
      dailyStudyGoalMinutes: 90,
      preferredSessionMinutes: 25,
      updatedAt: '',
    },
  });

  assert.ok(prompt.includes('Student Name: Kavin'));
  assert.ok(prompt.includes('Academic Level / Grade: Grade 10'));
  assert.ok(prompt.includes('Subject: Physics'));
  assert.ok(prompt.includes('Chapter / Topic: Electricity'));
  assert.ok(prompt.includes('Tanglish'));
  assert.ok(prompt.includes('V = I * R at constant temperature.'));
  assert.ok(prompt.includes('Keep it under 150 words'));

  const withoutPrivate = buildDoubtPrompt({
    doubt: 'Explain osmosis',
    subjectName: 'Biology',
    grade: 'Grade 9',
    style: 'Explain Simply',
    difficulty: 'Beginner',
    includeNotes: false,
    selectedNotes: [note],
    includeLearningPrefs: false,
    profile: {
      id: 'student',
      name: 'Secret Name',
      initials: 'S',
      grade: 'Grade 9',
      schoolName: '',
      preferredLanguage: 'English',
      learningPreferences: 'Private pref',
      dailyStudyGoalMinutes: 60,
      preferredSessionMinutes: 25,
      updatedAt: '',
    },
  });

  assert.ok(!withoutPrivate.includes('Secret Name'));
  assert.ok(!withoutPrivate.includes('V = I * R'));
});

test('validateBackupPayload rejects malformed JSON and accepts valid structure', () => {
  assert.equal(validateBackupPayload(null).valid, false);
  assert.equal(validateBackupPayload({ version: 1 }).valid, false);
  const valid = validateBackupPayload({
    version: 1,
    exportedAt: '2026-12-05T00:00:00Z',
    stores: {
      profile: [],
      subjects: [],
      chapters: [],
      notebooks: [],
      notes: [],
      tasks: [],
      focusSessions: [],
      flashcards: [],
    },
  });
  assert.equal(valid.valid, true);
});

test('computeNextRecurrenceDate skips weekends for weekdays and handles monthly/custom', () => {
  // 2026-12-04 is Friday -> next weekday is Monday 2026-12-07
  assert.equal(computeNextRecurrenceDate('2026-12-04', 'weekdays'), '2026-12-07');
  assert.equal(computeNextRecurrenceDate('2026-12-05', 'daily'), '2026-12-06');
  assert.equal(computeNextRecurrenceDate('2026-12-05', 'weekly'), '2026-12-12');
  assert.equal(computeNextRecurrenceDate('2026-12-05', 'monthly'), '2027-01-05');
  assert.equal(computeNextRecurrenceDate('2026-12-05', 'custom', 3), '2026-12-08');
  assert.equal(computeNextRecurrenceDate('2026-12-05', 'none'), null);
});

test('computeReminderTriggerIso, snooze, and getDueRemindersToFire avoid duplicate spam', () => {
  const trigger15 = computeReminderTriggerIso('2026-12-05', '10:00', '15m');
  const dueAt = new Date(2026, 11, 5, 9, 45, 0, 0).toISOString();
  assert.equal(trigger15, dueAt);

  const snoozed = computeSnoozeTargetIso('10m', new Date('2026-12-05T10:00:00.000Z'));
  assert.equal(snoozed, '2026-12-05T10:10:00.000Z');

  const task: StudyTask = {
    id: 't1',
    title: 'Physics Quiz Prep',
    category: 'Homework',
    priority: 'urgent',
    dueDate: '2026-12-05',
    dueTime: '10:00',
    recurrence: 'none',
    completed: false,
    createdAt: '',
    reminders: [
      { id: 'r1', preset: '15m', triggerAt: '2026-12-05T09:45:00.000Z', deliveredAt: null },
      { id: 'r2', preset: '5m', triggerAt: '2026-12-05T09:55:00.000Z', deliveredAt: '2026-12-05T09:55:00.000Z' },
    ],
  };

  const hits = getDueRemindersToFire([task], '2026-12-05T09:56:00.000Z');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].reminder.id, 'r1');
});

