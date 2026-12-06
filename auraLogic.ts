import type {
  AuraRankDivision,
  AuraRankTier,
  BankQuestion,
  MockTestAttempt,
  RevisionPlanItem,
  SeasonRecord,
  StudyTask,
  Subject,
  TimetablePeriod,
  XpHistoryEntry,
  XpRewardsConfig,
} from '../types/study';
import { addDaysToDateKey, diffDaysBetweenKeys, findFreeSlotsForDay, toDateKey } from './studyLogic';

export const DEFAULT_XP_CONFIG: XpRewardsConfig = {
  task: 10,
  focus: 20,
  revision: 15,
  dailyGoal: 30,
  mockTest: 25,
  brainChallenge: 10,
  chapterMastery: 30,
  dailyCap: 600,
};

export const AURA_RANK_TIERS: Array<{
  tier: AuraRankTier;
  label: string;
  color: string;
  bgTint: string;
  basePoints: number;
  stepPerDivision: number;
}> = [
  { tier: 'BRONZE', label: 'Bronze', color: '#9A6338', bgTint: '#F4EAE0', basePoints: 0, stepPerDivision: 60 },
  { tier: 'SILVER', label: 'Silver', color: '#64748B', bgTint: '#ECF0F4', basePoints: 180, stepPerDivision: 80 },
  { tier: 'GOLD', label: 'Gold', color: '#B48324', bgTint: '#F8F1DA', basePoints: 420, stepPerDivision: 100 },
  { tier: 'PLATINUM', label: 'Platinum', color: '#1F7A7A', bgTint: '#E1F2F2', basePoints: 720, stepPerDivision: 130 },
  { tier: 'DIAMOND', label: 'Diamond', color: '#3B6998', bgTint: '#E4EEF7', basePoints: 1110, stepPerDivision: 160 },
  { tier: 'HEROIC', label: 'Heroic', color: '#9E3A64', bgTint: '#F6E6ED', basePoints: 1590, stepPerDivision: 200 },
  { tier: 'MASTER', label: 'Master', color: '#6D4C9E', bgTint: '#ECE6F7', basePoints: 2190, stepPerDivision: 250 },
  { tier: 'GRAND MASTER', label: 'Grand Master', color: '#8C5B18', bgTint: '#F5E7CE', basePoints: 2940, stepPerDivision: 320 },
];

export interface RankDivisionEntry {
  index: number;
  tier: AuraRankTier;
  tierLabel: string;
  division: AuraRankDivision;
  fullLabel: string;
  minPoints: number;
  nextMinPoints: number | null;
  color: string;
  bgTint: string;
}

export const ALL_RANK_DIVISIONS: RankDivisionEntry[] = (() => {
  const divs: AuraRankDivision[] = ['I', 'II', 'III'];
  const list: RankDivisionEntry[] = [];
  for (const tierMeta of AURA_RANK_TIERS) {
    for (let d = 0; d < divs.length; d++) {
      const minPoints = tierMeta.basePoints + d * tierMeta.stepPerDivision;
      list.push({
        index: list.length,
        tier: tierMeta.tier,
        tierLabel: tierMeta.label,
        division: divs[d],
        fullLabel: `${tierMeta.label} ${divs[d]}`,
        minPoints,
        nextMinPoints: null,
        color: tierMeta.color,
        bgTint: tierMeta.bgTint,
      });
    }
  }
  for (let i = 0; i < list.length - 1; i++) {
    list[i].nextMinPoints = list[i + 1].minPoints;
  }
  return list;
})();

export interface ComputedRankInfo {
  tier: AuraRankTier;
  tierLabel: string;
  division: AuraRankDivision;
  fullLabel: string;
  rankPoints: number;
  divisionMinPoints: number;
  nextDivisionPoints: number | null;
  nextDivisionLabel: string | null;
  progressPercent: number;
  pointsToNext: number;
  color: string;
  bgTint: string;
}

export function computeAuraRank(rankPoints: number): ComputedRankInfo {
  const safePts = Math.max(0, Math.floor(rankPoints));
  let current = ALL_RANK_DIVISIONS[0];
  for (const div of ALL_RANK_DIVISIONS) {
    if (safePts >= div.minPoints) {
      current = div;
    }
  }
  const next = ALL_RANK_DIVISIONS[current.index + 1] ?? null;
  if (!next) {
    return {
      tier: current.tier,
      tierLabel: current.tierLabel,
      division: current.division,
      fullLabel: current.fullLabel,
      rankPoints: safePts,
      divisionMinPoints: current.minPoints,
      nextDivisionPoints: null,
      nextDivisionLabel: null,
      progressPercent: 100,
      pointsToNext: 0,
      color: current.color,
      bgTint: current.bgTint,
    };
  }
  const span = Math.max(1, next.minPoints - current.minPoints);
  const gained = safePts - current.minPoints;
  return {
    tier: current.tier,
    tierLabel: current.tierLabel,
    division: current.division,
    fullLabel: current.fullLabel,
    rankPoints: safePts,
    divisionMinPoints: current.minPoints,
    nextDivisionPoints: next.minPoints,
    nextDivisionLabel: next.fullLabel,
    progressPercent: Math.min(100, Math.max(0, Math.round((gained / span) * 100))),
    pointsToNext: Math.max(0, next.minPoints - safePts),
    color: current.color,
    bgTint: current.bgTint,
  };
}

export function generateAuraUid(seedNum?: number): string {
  const num =
    typeof seedNum === 'number'
      ? Math.abs(Math.floor(seedNum)) % 900000 + 100000
      : Math.floor(100000 + Math.random() * 900000);
  return `AURA-${num}`;
}

export function getEarnedXpToday(
  xpHistory: XpHistoryEntry[],
  todayKey: string = toDateKey()
): number {
  return xpHistory
    .filter((entry) => entry.earnedAt.slice(0, 10) === todayKey)
    .reduce((sum, entry) => sum + entry.amount, 0);
}

export function canAwardXpWithAntiAbuse(params: {
  xpHistory: XpHistoryEntry[];
  sourceKey: string;
  amount: number;
  todayKey?: string;
  dailyCap?: number;
}): { allowed: boolean; grantedAmount: number; reason?: string } {
  if (params.amount <= 0) {
    return { allowed: false, grantedAmount: 0, reason: 'XP amount must be positive.' };
  }
  if (params.xpHistory.some((x) => x.sourceKey === params.sourceKey)) {
    return { allowed: false, grantedAmount: 0, reason: 'Duplicate action already rewarded.' };
  }
  const cap = params.dailyCap ?? DEFAULT_XP_CONFIG.dailyCap;
  const todayEarned = getEarnedXpToday(params.xpHistory, params.todayKey ?? toDateKey());
  if (todayEarned >= cap) {
    return { allowed: false, grantedAmount: 0, reason: 'Daily XP reward limit reached.' };
  }
  const grantedAmount = Math.min(params.amount, cap - todayEarned);
  return { allowed: true, grantedAmount };
}

export function createSeasonForDate(
  seasonNumber: number,
  startDateKey: string = toDateKey()
): SeasonRecord {
  const endDate = addDaysToDateKey(startDateKey, 29);
  return {
    id: `season_${seasonNumber}_${startDateKey}`,
    seasonNumber,
    title: `Season ${seasonNumber}: Focus & Mastery`,
    startDate: startDateKey,
    endDate,
    seasonalXp: 0,
    rankPoints: 0,
    peakRankLabel: 'Bronze I',
    completed: false,
  };
}

export function getSeasonProgressStats(
  season: SeasonRecord,
  todayKey: string = toDateKey()
): { daysElapsed: number; daysRemaining: number; percentComplete: number; expired: boolean } {
  const totalDays = 30;
  const elapsed = Math.max(1, diffDaysBetweenKeys(season.startDate, todayKey) + 1);
  const remaining = Math.max(0, diffDaysBetweenKeys(todayKey, season.endDate));
  return {
    daysElapsed: Math.min(totalDays, elapsed),
    daysRemaining: remaining,
    percentComplete: Math.min(100, Math.round((Math.min(totalDays, elapsed) / totalDays) * 100)),
    expired: todayKey > season.endDate,
  };
}

export interface WeakTopicInsight {
  subjectId: string;
  subjectName: string;
  attemptsCount: number;
  averagePercent: number;
  lowScoreCount: number;
}

export function analyzeWeakTopics(params: {
  subjects: Subject[];
  mockTests: MockTestAttempt[];
  questions: BankQuestion[];
}): WeakTopicInsight[] {
  const bySubject = new Map<string, number[]>();
  for (const test of params.mockTests) {
    if (!test.subjectId || test.totalMarks <= 0) continue;
    const pct = Math.round((test.earnedMarks / test.totalMarks) * 100);
    const arr = bySubject.get(test.subjectId) ?? [];
    arr.push(pct);
    bySubject.set(test.subjectId, arr);
  }
  const insights: WeakTopicInsight[] = [];
  for (const [subjectId, scores] of bySubject.entries()) {
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const lowCount = scores.filter((s) => s < 65).length;
    if (avg < 75 || lowCount > 0) {
      const subj = params.subjects.find((s) => s.id === subjectId);
      insights.push({
        subjectId,
        subjectName: subj?.name ?? 'General',
        attemptsCount: scores.length,
        averagePercent: avg,
        lowScoreCount: lowCount,
      });
    }
  }
  return insights.sort((a, b) => a.averagePercent - b.averagePercent);
}

export interface PlannedDayBlock {
  slotStart: string;
  slotEnd: string;
  durationMinutes: number;
  suggestedTitle: string;
  kind: 'task' | 'revision';
  priorityLabel: string;
}

export function buildSmartDayPlan(params: {
  tasks: StudyTask[];
  revisionPlans: RevisionPlanItem[];
  timetable: TimetablePeriod[];
  todayKey?: string;
}): PlannedDayBlock[] {
  const todayKey = params.todayKey ?? toDateKey();
  const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
  const [y, m, d] = todayKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const weekday = weekdayNames[dt.getDay()];

  const freeSlots = findFreeSlotsForDay(params.timetable, weekday, '07:00', '21:30', 30);
  const priorityRank = { urgent: 4, high: 3, medium: 2, low: 1 } as const;
  const candidateTasks = params.tasks
    .filter((t) => !t.completed)
    .sort((a, b) => {
      const dueDiff = a.dueDate.localeCompare(b.dueDate);
      if (dueDiff !== 0) return dueDiff;
      return priorityRank[b.priority] - priorityRank[a.priority];
    });

  const dueRevisions = params.revisionPlans
    .filter((r) => r.nextRevisionDate <= todayKey)
    .sort((a, b) => a.confidence - b.confidence);

  const queue: Array<{ title: string; kind: 'task' | 'revision'; priority: string }> = [
    ...candidateTasks.slice(0, 4).map((t) => ({
      title: t.title,
      kind: 'task' as const,
      priority: `${t.priority.toUpperCase()} · Due ${t.dueDate}`,
    })),
    ...dueRevisions.slice(0, 3).map((r) => ({
      title: `Revise: ${r.topicTitle}`,
      kind: 'revision' as const,
      priority: `Confidence ${r.confidence}/5`,
    })),
  ];

  const blocks: PlannedDayBlock[] = [];
  for (let i = 0; i < Math.min(freeSlots.length, queue.length); i++) {
    const slot = freeSlots[i];
    const item = queue[i];
    blocks.push({
      slotStart: slot.startTime,
      slotEnd: slot.endTime,
      durationMinutes: slot.durationMinutes,
      suggestedTitle: item.title,
      kind: item.kind,
      priorityLabel: item.priority,
    });
  }
  return blocks;
}

export interface AuraWorldRegion {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  requirementText: string;
  checkProgress: (metrics: {
    focusMinutes: number;
    notesCount: number;
    reviewsCount: number;
    brainGamesCount: number;
    badgesCount: number;
    lifetimeXp: number;
  }) => { current: number; target: number; unlocked: boolean };
  rewardNote: string;
}

export const AURA_WORLD_REGIONS: AuraWorldRegion[] = [
  {
    id: 'focus-forest',
    name: 'Focus Forest',
    subtitle: 'Quiet Timberland of Deep Concentration',
    x: 130,
    y: 280,
    requirementText: 'Log 60 total focus minutes',
    checkProgress: (m) => ({ current: m.focusMinutes, target: 60, unlocked: m.focusMinutes >= 60 }),
    rewardNote: 'Unlocks First Hour milestone & Focus route mastery',
  },
  {
    id: 'knowledge-valley',
    name: 'Knowledge Valley',
    subtitle: 'Archive of Structured Notes & Formulas',
    x: 290,
    y: 165,
    requirementText: 'Create 5 study notes',
    checkProgress: (m) => ({ current: m.notesCount, target: 5, unlocked: m.notesCount >= 5 }),
    rewardNote: 'Marks your Study Space foundation as established',
  },
  {
    id: 'memory-mountain',
    name: 'Memory Mountain',
    subtitle: 'Ridge of Spaced Repetition & Recall',
    x: 470,
    y: 255,
    requirementText: 'Complete 20 flashcard reviews',
    checkProgress: (m) => ({ current: m.reviewsCount, target: 20, unlocked: m.reviewsCount >= 20 }),
    rewardNote: 'Validates active recall durability',
  },
  {
    id: 'logic-island',
    name: 'Logic Island',
    subtitle: 'Harbor of Cognitive Puzzles & Tactics',
    x: 645,
    y: 145,
    requirementText: 'Complete 5 Brain Game sessions',
    checkProgress: (m) => ({ current: m.brainGamesCount, target: 5, unlocked: m.brainGamesCount >= 5 }),
    rewardNote: 'Unlocks cross-discipline cognitive explorer status',
  },
  {
    id: 'achievement-palace',
    name: 'Achievement Palace',
    subtitle: 'Hall of Earned Honors & Discipline',
    x: 790,
    y: 270,
    requirementText: 'Unlock 15 achievement badges',
    checkProgress: (m) => ({ current: m.badgesCount, target: 15, unlocked: m.badgesCount >= 15 }),
    rewardNote: 'Showcases broad academic & habit mastery',
  },
  {
    id: 'grand-aura-summit',
    name: 'Grand Aura Summit',
    subtitle: 'Apex of Consistent Student Excellence',
    x: 920,
    y: 110,
    requirementText: 'Reach 1,500 Lifetime Study XP',
    checkProgress: (m) => ({ current: m.lifetimeXp, target: 1500, unlocked: m.lifetimeXp >= 1500 }),
    rewardNote: 'Highest landmark on the Aura Progression Atlas',
  },
];
