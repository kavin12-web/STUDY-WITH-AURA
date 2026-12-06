import type {
  BankQuestion,
  Chapter,
  DoubtExplanationStyle,
  Examination,
  Flashcard,
  FocusSession,
  FullStudyDatabaseExport,
  MockTestAttempt,
  ReminderPreset,
  RevisionHistoryEntry,
  StudentProfile,
  StudyNote,
  StudyTask,
  Subject,
  TaskPriority,
  TaskRecurrence,
  TaskReminder,
  TimetablePeriod,
  Weekday,
  XpHistoryEntry,
} from '../types/study';

export const XP_RULES = {
  COMPLETE_TASK: 10,
  COMPLETE_FOCUS_SESSION: 20,
  COMPLETE_REVISION_SESSION: 15,
  COMPLETE_CHAPTER: 30,
  COMPLETE_MOCK_TEST: 25,
} as const;

export interface LevelInfo {
  name: string;
  minXp: number;
  nextXp: number | null;
  progressPercent: number;
}

export const LEVELS: Array<{ name: string; minXp: number }> = [
  { name: 'Beginner', minXp: 0 },
  { name: 'Explorer', minXp: 100 },
  { name: 'Learner', minXp: 250 },
  { name: 'Scholar', minXp: 500 },
  { name: 'Achiever', minXp: 900 },
  { name: 'Master', minXp: 1500 },
  { name: 'Legend', minXp: 2500 },
];

export function computeLevel(totalXp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let currentIdx = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (safeXp >= LEVELS[i].minXp) {
      currentIdx = i;
    }
  }
  const current = LEVELS[currentIdx];
  const next = LEVELS[currentIdx + 1] ?? null;
  if (!next) {
    return {
      name: current.name,
      minXp: current.minXp,
      nextXp: null,
      progressPercent: 100,
    };
  }
  const span = next.minXp - current.minXp;
  const gained = safeXp - current.minXp;
  return {
    name: current.name,
    minXp: current.minXp,
    nextXp: next.minXp,
    progressPercent: Math.min(100, Math.max(0, Math.round((gained / span) * 100))),
  };
}

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return toDateKey(dt);
}

export function diffDaysBetweenKeys(fromKey: string, toKey: string): number {
  const [y1, m1, d1] = fromKey.split('-').map(Number);
  const [y2, m2, d2] = toKey.split('-').map(Number);
  const utc1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const utc2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

export function getGreetingByHour(hour: number, customGreeting?: string): string {
  if (customGreeting && customGreeting.trim().length > 0) {
    return customGreeting.trim();
  }
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Late night study';
}

export function calculateChapterProgressPercent(chapter: Chapter): number {
  const done =
    (chapter.battleRead ? 1 : 0) +
    (chapter.battleUnderstand ? 1 : 0) +
    (chapter.battlePractise ? 1 : 0) +
    (chapter.battleRevise ? 1 : 0);
  return Math.round((done / 4) * 100);
}

export function isChapterComplete(chapter: Chapter): boolean {
  return (
    chapter.battleRead &&
    chapter.battleUnderstand &&
    chapter.battlePractise &&
    chapter.battleRevise
  );
}

export function calculateStudyStreak(
  focusSessions: FocusSession[],
  revisionHistory: RevisionHistoryEntry[],
  tasks: StudyTask[],
  todayKey: string = toDateKey()
): number {
  const activeDates = new Set<string>();
  for (const s of focusSessions) {
    activeDates.add(s.completedAt.slice(0, 10));
  }
  for (const r of revisionHistory) {
    activeDates.add(r.reviewedAt.slice(0, 10));
  }
  for (const t of tasks) {
    if (t.completed && t.completedAt) {
      activeDates.add(t.completedAt.slice(0, 10));
    }
  }
  if (activeDates.size === 0) return 0;

  let cursor = activeDates.has(todayKey)
    ? todayKey
    : addDaysToDateKey(todayKey, -1);

  if (!activeDates.has(cursor)) {
    return 0;
  }

  let streak = 0;
  while (activeDates.has(cursor)) {
    streak++;
    cursor = addDaysToDateKey(cursor, -1);
  }
  return streak;
}

export function calculateStudyHealth(params: {
  focusMinutesToday: number;
  dailyGoalMinutes: number;
  completedTasksToday: number;
  pendingTasksCount: number;
  dueCardsReviewedToday: number;
  streak: number;
}): number {
  const goalRatio =
    params.dailyGoalMinutes > 0
      ? Math.min(1, params.focusMinutesToday / params.dailyGoalMinutes)
      : 0;
  const focusScore = goalRatio * 45;
  const totalTaskSignal = params.completedTasksToday + params.pendingTasksCount;
  const taskScore =
    totalTaskSignal > 0
      ? (params.completedTasksToday / Math.max(1, params.completedTasksToday + Math.min(params.pendingTasksCount, 5))) * 25
      : 0;
  const revisionScore = Math.min(15, params.dueCardsReviewedToday * 3);
  const streakScore = Math.min(15, params.streak * 2.5);
  return Math.min(100, Math.round(focusScore + taskScore + revisionScore + streakScore));
}

export function generateSmartBriefing(params: {
  tasks: StudyTask[];
  subjects: Subject[];
  chapters: Chapter[];
  examinations: Examination[];
  flashcards: Flashcard[];
  focusMinutesToday: number;
  dailyGoalMinutes: number;
  todayKey?: string;
}): string[] {
  const todayKey = params.todayKey ?? toDateKey();
  const tomorrowKey = addDaysToDateKey(todayKey, 1);
  const messages: string[] = [];

  const pendingTasks = params.tasks.filter((t) => !t.completed);
  const dueToday = pendingTasks.filter((t) => t.dueDate === todayKey);
  const dueTomorrow = pendingTasks.filter((t) => t.dueDate === tomorrowKey);
  const overdue = pendingTasks.filter((t) => t.dueDate < todayKey);

  if (overdue.length > 0) {
    messages.push(
      `You have ${overdue.length} overdue ${overdue.length === 1 ? 'task' : 'tasks'} needing attention.`
    );
  }
  if (dueToday.length > 0) {
    messages.push(
      `You have ${dueToday.length} ${dueToday.length === 1 ? 'task' : 'tasks'} scheduled for today.`
    );
  } else if (pendingTasks.length > 0) {
    messages.push(
      `You have ${pendingTasks.length} pending ${pendingTasks.length === 1 ? 'task' : 'tasks'} in your planner.`
    );
  }

  if (dueTomorrow.length > 0) {
    const firstTomorrow = dueTomorrow[0];
    const subj = params.subjects.find((s) => s.id === firstTomorrow.subjectId);
    if (subj) {
      messages.push(`Your ${subj.name} task "${firstTomorrow.title}" is due tomorrow.`);
    } else {
      messages.push(`"${firstTomorrow.title}" is due tomorrow.`);
    }
  }

  const upcomingExams = params.examinations
    .filter((e) => e.examDate >= todayKey)
    .sort((a, b) => a.examDate.localeCompare(b.examDate));

  if (upcomingExams.length > 0) {
    const nextExam = upcomingExams[0];
    const daysLeft = diffDaysBetweenKeys(todayKey, nextExam.examDate);
    if (daysLeft === 0) {
      messages.push(`Your examination "${nextExam.title}" is today.`);
    } else if (daysLeft <= 7) {
      messages.push(
        `Your next examination "${nextExam.title}" is in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}.`
      );
    } else {
      messages.push(
        `Next examination "${nextExam.title}" is ${daysLeft} days away.`
      );
    }
  }

  for (const subject of params.subjects) {
    const subjChapters = params.chapters.filter((c) => c.subjectId === subject.id);
    if (subjChapters.length > 0) {
      const avg = Math.round(
        subjChapters.reduce((sum, ch) => sum + calculateChapterProgressPercent(ch), 0) /
          subjChapters.length
      );
      if (avg > 0 && avg < 100) {
        messages.push(`Your ${subject.name} syllabus is ${avg}% complete.`);
        break;
      } else if (avg === 100) {
        messages.push(`Your ${subject.name} syllabus is 100% complete.`);
        break;
      }
    }
  }

  const dueCards = params.flashcards.filter((c) => c.nextReviewDate <= todayKey);
  if (dueCards.length > 0) {
    messages.push(
      `${dueCards.length} ${dueCards.length === 1 ? 'flashcard is' : 'flashcards are'} waiting in your Memory Lab queue.`
    );
  }

  if (params.dailyGoalMinutes > 0 && params.focusMinutesToday < params.dailyGoalMinutes) {
    const remaining = params.dailyGoalMinutes - params.focusMinutesToday;
    messages.push(`${remaining} minutes remaining to reach today's focus goal.`);
  } else if (params.focusMinutesToday > 0) {
    messages.push(`You completed today's ${params.dailyGoalMinutes}-minute study goal.`);
  }

  if (messages.length === 0) {
    messages.push('Add your first subject, task, or focus session to generate your daily study briefing.');
  }

  return messages.slice(0, 5);
}

/**
 * Local SM-2 inspired spaced repetition schedule.
 */
export function applySpacedRepetition(
  card: Flashcard,
  outcome: 'remember' | 'practice',
  todayKey: string = toDateKey()
): Flashcard {
  let repetitions = card.repetitions;
  let intervalDays = card.intervalDays;
  let easeFactor = card.easeFactor || 2.5;
  let lapses = card.lapses;

  if (outcome === 'practice') {
    repetitions = 0;
    intervalDays = 1;
    lapses += 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.max(2, Math.round(intervalDays * easeFactor));
    }
    repetitions += 1;
    easeFactor = Math.min(3.0, Number((easeFactor + 0.08).toFixed(2)));
  }

  return {
    ...card,
    repetitions,
    intervalDays,
    easeFactor,
    lapses,
    nextReviewDate: addDaysToDateKey(todayKey, intervalDays),
    lastReviewedAt: new Date().toISOString(),
  };
}

export function getForgettingRadarCards(
  cards: Flashcard[],
  todayKey: string = toDateKey()
): Array<{ card: Flashcard; staleDays: number; urgency: 'High' | 'Medium' }> {
  const results: Array<{ card: Flashcard; staleDays: number; urgency: 'High' | 'Medium' }> = [];
  for (const card of cards) {
    const overdueDays = diffDaysBetweenKeys(card.nextReviewDate, todayKey);
    const daysSinceLast = card.lastReviewedAt
      ? diffDaysBetweenKeys(card.lastReviewedAt.slice(0, 10), todayKey)
      : diffDaysBetweenKeys(card.createdAt.slice(0, 10), todayKey);

    if (overdueDays >= 1 || daysSinceLast >= 5 || card.lapses >= 2) {
      results.push({
        card,
        staleDays: Math.max(overdueDays, daysSinceLast),
        urgency: overdueDays >= 2 || card.lapses >= 3 ? 'High' : 'Medium',
      });
    }
  }
  return results.sort((a, b) => b.staleDays - a.staleDays);
}

export function calculateExamReadiness(params: {
  exam: Examination;
  chapters: Chapter[];
  questions: BankQuestion[];
  mockTests: MockTestAttempt[];
}): number {
  const relevantChapters = params.chapters.filter((c) =>
    params.exam.subjectIds.includes(c.subjectId)
  );
  const syllabusAvg =
    relevantChapters.length > 0
      ? relevantChapters.reduce((sum, c) => sum + calculateChapterProgressPercent(c), 0) /
        relevantChapters.length
      : 0;

  const relevantTests = params.mockTests.filter(
    (t) =>
      t.examId === params.exam.id ||
      (t.subjectId && params.exam.subjectIds.includes(t.subjectId))
  );
  const testAvg =
    relevantTests.length > 0
      ? relevantTests.reduce(
          (sum, t) => sum + (t.totalMarks > 0 ? (t.earnedMarks / t.totalMarks) * 100 : 0),
          0
        ) / relevantTests.length
      : 0;

  const relevantQuestions = params.questions.filter((q) =>
    params.exam.subjectIds.includes(q.subjectId)
  );
  const bankFactor = Math.min(100, relevantQuestions.length * 10);

  if (relevantChapters.length === 0 && relevantTests.length === 0 && relevantQuestions.length === 0) {
    return 0;
  }

  return Math.min(
    100,
    Math.round(syllabusAvg * 0.55 + testAvg * 0.3 + bankFactor * 0.15)
  );
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMins: number): string {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface FreeSlot {
  day: Weekday;
  startTime: string;
  endTime: string;
  durationMinutes: number;
}

export function findFreeSlotsForDay(
  periods: TimetablePeriod[],
  day: Weekday,
  dayStart: string = '06:00',
  dayEnd: string = '22:00',
  minMinutes: number = 30
): FreeSlot[] {
  const startMin = timeToMinutes(dayStart);
  const endMin = timeToMinutes(dayEnd);
  const dayPeriods = periods
    .filter((p) => p.day === day)
    .map((p) => ({
      start: Math.max(startMin, timeToMinutes(p.startTime)),
      end: Math.min(endMin, timeToMinutes(p.endTime)),
    }))
    .filter((p) => p.end > p.start)
    .sort((a, b) => a.start - b.start);

  const slots: FreeSlot[] = [];
  let cursor = startMin;

  for (const period of dayPeriods) {
    if (period.start - cursor >= minMinutes) {
      slots.push({
        day,
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(period.start),
        durationMinutes: period.start - cursor,
      });
    }
    cursor = Math.max(cursor, period.end);
  }

  if (endMin - cursor >= minMinutes) {
    slots.push({
      day,
      startTime: minutesToTime(cursor),
      endTime: minutesToTime(endMin),
      durationMinutes: endMin - cursor,
    });
  }

  return slots;
}

export interface DoubtPromptInput {
  doubt: string;
  subjectName: string;
  grade: string;
  chapterName?: string;
  style: DoubtExplanationStyle;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  additionalInstructions?: string;
  includeNotes: boolean;
  selectedNotes: StudyNote[];
  includeLearningPrefs: boolean;
  profile?: StudentProfile;
}

const STYLE_INSTRUCTIONS: Record<DoubtExplanationStyle, string> = {
  'Explain Simply':
    'Use clear, everyday wording and short sentences so the core idea is immediately intuitive.',
  'Explain Step by Step':
    'Break the explanation into numbered logical steps, showing why each step follows from the previous one.',
  "Explain Like I'm 10":
    'Use friendly analogies and playful comparisons suitable for a 10-year-old while staying factually accurate.',
  'Tanglish Explanation':
    'Explain in natural Tanglish (a helpful mix of everyday Tamil written in English script and simple English technical terms) so it feels conversational and easy to remember.',
  'Simple English':
    'Use plain, beginner-friendly English without heavy academic jargon. Define any unavoidable technical term immediately.',
  'Exam-Ready Answer':
    'Structure the response cleanly with a concise definition, key points, formula/diagram description if applicable, and conclusion formatted for full exam marks.',
  'Give Real-Life Examples':
    'Anchor every abstract idea in relatable real-world examples from daily student life, nature, or technology.',
  'Conceptual Explanation':
    'Focus deeply on the underlying principles, cause-and-effect relationships, and why the concept works rather than rote memorization.',
  'Hint Mode':
    'Do NOT give away the final answer right away. Provide progressive hints and guiding questions so I can solve it myself.',
  'Practice Questions':
    'Briefly clarify the concept, then generate 5 graded practice questions with hidden or separated solutions for self-testing.',
};

export function buildDoubtPrompt(input: DoubtPromptInput): string {
  const lines: string[] = [];
  lines.push('You are a patient, accurate academic tutor helping a student understand a topic.');
  lines.push('');
  lines.push('=== STUDENT CONTEXT ===');
  if (input.includeLearningPrefs && input.profile?.name) {
    lines.push(`Student Name: ${input.profile.name}`);
  }
  lines.push(`Academic Level / Grade: ${input.grade || 'Not specified'}`);
  lines.push(`Subject: ${input.subjectName || 'General Studies'}`);
  if (input.chapterName && input.chapterName.trim()) {
    lines.push(`Chapter / Topic: ${input.chapterName.trim()}`);
  }
  lines.push(`Target Difficulty: ${input.difficulty}`);
  if (input.includeLearningPrefs && input.profile) {
    if (input.profile.preferredLanguage) {
      lines.push(`Preferred Language: ${input.profile.preferredLanguage}`);
    }
    if (input.profile.learningPreferences) {
      lines.push(`Learning Preferences: ${input.profile.learningPreferences}`);
    }
  }

  lines.push('');
  lines.push('=== STUDENT QUESTION / DOUBT ===');
  lines.push(input.doubt.trim());

  if (input.includeNotes && input.selectedNotes.length > 0) {
    lines.push('');
    lines.push('=== MY STUDY NOTES (USE AS REFERENCE) ===');
    for (const note of input.selectedNotes) {
      const excerpt = note.plainText.trim().slice(0, 1200);
      lines.push(`--- Note: ${note.title} ---`);
      lines.push(excerpt || '(Empty note)');
    }
  }

  lines.push('');
  lines.push(`=== EXPLANATION STYLE: ${input.style.toUpperCase()} ===`);
  lines.push(STYLE_INSTRUCTIONS[input.style]);

  if (input.additionalInstructions && input.additionalInstructions.trim()) {
    lines.push('');
    lines.push('=== ADDITIONAL INSTRUCTIONS ===');
    lines.push(input.additionalInstructions.trim());
  }

  lines.push('');
  lines.push('=== TUTORING GUIDELINES ===');
  lines.push(`1. Tailor your explanation strictly to ${input.grade || 'the stated'} academic level.`);
  lines.push('2. Use simple, clear language and avoid unnecessary advanced terminology.');
  lines.push('3. Include concrete examples and walk through difficult steps carefully.');
  lines.push('4. Highlight common misunderstandings or traps students make on this topic.');
  lines.push('5. Never fabricate textbook page numbers, quotes, or edition-specific claims.');
  lines.push('6. If a textbook-specific answer is requested and the excerpt is not provided above, ask me to paste the textbook text instead of guessing.');
  lines.push('7. If any detail is ambiguous or information is insufficient, clearly state your uncertainty and ask a clarifying question.');

  return lines.join('\n');
}

export function canAwardXp(
  xpHistory: XpHistoryEntry[],
  sourceKey: string
): boolean {
  return !xpHistory.some((entry) => entry.sourceKey === sourceKey);
}

export function evaluateLinearOrQuadratic(equationRaw: string): {
  valid: boolean;
  summary: string;
  steps: string[];
} {
  const cleaned = equationRaw.replace(/\s+/g, '').toLowerCase();
  if (!cleaned || !cleaned.includes('=')) {
    return {
      valid: false,
      summary: 'Enter an equation with "=" (e.g. 2x + 4 = 10 or x^2 - 5x + 6 = 0).',
      steps: [],
    };
  }
  const parts = cleaned.split('=');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, summary: 'Invalid equation format.', steps: [] };
  }

  const parseSide = (expr: string): { a: number; b: number; c: number } | null => {
    const normalized = expr.replace(/-/g, '+-');
    const tokens = normalized.split('+').filter(Boolean);
    let a = 0;
    let b = 0;
    let c = 0;
    for (const token of tokens) {
      if (token.includes('x^2')) {
        const coeff = token.replace('x^2', '');
        const val = coeff === '' ? 1 : coeff === '-' ? -1 : Number(coeff);
        if (Number.isNaN(val)) return null;
        a += val;
      } else if (token.includes('x')) {
        const coeff = token.replace('x', '');
        const val = coeff === '' ? 1 : coeff === '-' ? -1 : Number(coeff);
        if (Number.isNaN(val)) return null;
        b += val;
      } else {
        const val = Number(token);
        if (Number.isNaN(val)) return null;
        c += val;
      }
    }
    return { a, b, c };
  };

  const lhs = parseSide(parts[0]);
  const rhs = parseSide(parts[1]);
  if (!lhs || !rhs) {
    return {
      valid: false,
      summary: 'Only terms with x^2, x, and numbers are supported (e.g. 3x - 7 = 8).',
      steps: [],
    };
  }

  const a = lhs.a - rhs.a;
  const b = lhs.b - rhs.b;
  const c = lhs.c - rhs.c;

  if (a === 0) {
    if (b === 0) {
      return {
        valid: true,
        summary: c === 0 ? 'Infinite solutions (identity).' : 'No solution (contradiction).',
        steps: [`Simplified form: ${c} = 0`],
      };
    }
    const x = -c / b;
    return {
      valid: true,
      summary: `x = ${Number(x.toFixed(4))}`,
      steps: [
        `Standard form: ${b}x + (${c}) = 0`,
        `${b}x = ${-c}`,
        `x = ${-c} / ${b} = ${Number(x.toFixed(4))}`,
      ],
    };
  }

  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) {
    return {
      valid: true,
      summary: 'No real roots (discriminant < 0).',
      steps: [
        `Standard form: ${a}x^2 + (${b})x + (${c}) = 0`,
        `Discriminant D = ${b}^2 - 4(${a})(${c}) = ${discriminant}`,
      ],
    };
  }
  if (discriminant === 0) {
    const x = -b / (2 * a);
    return {
      valid: true,
      summary: `x = ${Number(x.toFixed(4))} (repeated root)`,
      steps: [
        `Standard form: ${a}x^2 + (${b})x + (${c}) = 0`,
        `Discriminant D = 0`,
        `x = -(${b}) / (2 * ${a}) = ${Number(x.toFixed(4))}`,
      ],
    };
  }

  const sqrtD = Math.sqrt(discriminant);
  const x1 = (-b + sqrtD) / (2 * a);
  const x2 = (-b - sqrtD) / (2 * a);
  return {
    valid: true,
    summary: `x₁ = ${Number(x1.toFixed(4))}, x₂ = ${Number(x2.toFixed(4))}`,
    steps: [
      `Standard form: ${a}x^2 + (${b})x + (${c}) = 0`,
      `Discriminant D = ${discriminant}`,
      `x = (-b ± √D) / 2a`,
    ],
  };
}

export function safeEvaluateMathExpression(expr: string): { ok: boolean; result?: number; error?: string } {
  const sanitized = expr.trim().replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**');
  if (!sanitized) return { ok: false, error: 'Enter an expression' };
  const stripped = sanitized
    .replace(/\b(sin|cos|tan|sqrt|log|ln|abs|pi|e)\b/gi, '')
    .replace(/[0-9+\-*/().,%\s]/g, '');
  if (stripped.length > 0) {
    return { ok: false, error: 'Unsupported characters in expression' };
  }
  const jsExpr = sanitized
    .replace(/\bpi\b/gi, 'Math.PI')
    .replace(/\be\b/g, 'Math.E')
    .replace(/\bsin\(/gi, 'Math.sin(')
    .replace(/\bcos\(/gi, 'Math.cos(')
    .replace(/\btan\(/gi, 'Math.tan(')
    .replace(/\bsqrt\(/gi, 'Math.sqrt(')
    .replace(/\blog\(/gi, 'Math.log10(')
    .replace(/\bln\(/gi, 'Math.log(')
    .replace(/\babs\(/gi, 'Math.abs(');

  try {
    const fn = new Function(`"use strict"; return (${jsExpr});`);
    const val = fn();
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return { ok: false, error: 'Result is undefined' };
    }
    return { ok: true, result: Number(val.toPrecision(12)) };
  } catch {
    return { ok: false, error: 'Invalid math expression' };
  }
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  data?: FullStudyDatabaseExport;
  error?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file must contain a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.version !== 'number' || !obj.stores || typeof obj.stores !== 'object') {
    return { valid: false, error: 'Invalid STUDY BUDDY backup format.' };
  }
  const stores = obj.stores as Record<string, unknown>;
  const requiredArrays = [
    'profile',
    'subjects',
    'chapters',
    'notebooks',
    'notes',
    'tasks',
    'focusSessions',
    'flashcards',
  ];
  for (const key of requiredArrays) {
    if (!Array.isArray(stores[key])) {
      return { valid: false, error: `Missing or invalid "${key}" store in backup.` };
    }
  }
  return { valid: true, data: raw as FullStudyDatabaseExport };
}

export const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export function computeReminderTriggerIso(
  dueDate: string,
  dueTime: string | undefined,
  preset: ReminderPreset,
  customIso?: string
): string {
  if (preset === 'custom' && customIso) {
    const parsed = new Date(customIso);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  const [y, m, d] = dueDate.split('-').map(Number);
  const [hh, mm] = (dueTime || '09:00').split(':').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1, hh || 9, mm || 0, 0, 0);

  const offsetMinutesMap: Record<Exclude<ReminderPreset, 'custom'>, number> = {
    'at-due': 0,
    '5m': 5,
    '15m': 15,
    '30m': 30,
    '1h': 60,
    '1d': 1440,
  };
  const offsetMins = preset === 'custom' ? 0 : offsetMinutesMap[preset];
  target.setMinutes(target.getMinutes() - offsetMins);
  return target.toISOString();
}

export function computeSnoozeTargetIso(
  option: '5m' | '10m' | '30m' | '1h' | 'tomorrow',
  now: Date = new Date()
): string {
  const next = new Date(now.getTime());
  if (option === '5m') next.setMinutes(next.getMinutes() + 5);
  else if (option === '10m') next.setMinutes(next.getMinutes() + 10);
  else if (option === '30m') next.setMinutes(next.getMinutes() + 30);
  else if (option === '1h') next.setHours(next.getHours() + 1);
  else {
    next.setDate(next.getDate() + 1);
    next.setHours(9, 0, 0, 0);
  }
  return next.toISOString();
}

export function computeNextRecurrenceDate(
  dueDate: string,
  recurrence: TaskRecurrence,
  customIntervalDays?: number
): string | null {
  if (recurrence === 'none') return null;
  const [y, m, d] = dueDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);

  if (recurrence === 'daily') {
    dt.setDate(dt.getDate() + 1);
  } else if (recurrence === 'weekdays') {
    do {
      dt.setDate(dt.getDate() + 1);
    } while (dt.getDay() === 0 || dt.getDay() === 6);
  } else if (recurrence === 'weekly') {
    dt.setDate(dt.getDate() + 7);
  } else if (recurrence === 'monthly') {
    dt.setMonth(dt.getMonth() + 1);
  } else if (recurrence === 'custom') {
    dt.setDate(dt.getDate() + Math.max(1, customIntervalDays || 1));
  }
  return toDateKey(dt);
}

export function getDueRemindersToFire(
  tasks: StudyTask[],
  nowIso: string = new Date().toISOString()
): Array<{ task: StudyTask; reminder: TaskReminder }> {
  const nowMs = new Date(nowIso).getTime();
  const hits: Array<{ task: StudyTask; reminder: TaskReminder }> = [];

  for (const task of tasks) {
    if (task.completed) continue;
    for (const reminder of task.reminders ?? []) {
      if (reminder.deliveredAt) continue;
      const effectiveTrigger = reminder.snoozedUntil || reminder.triggerAt;
      const triggerMs = new Date(effectiveTrigger).getTime();
      if (!Number.isNaN(triggerMs) && triggerMs <= nowMs) {
        hits.push({ task, reminder });
      }
    }
  }
  return hits;
}

