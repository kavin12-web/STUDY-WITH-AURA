import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearStore,
  deleteRecord,
  exportDatabaseSnapshot,
  getAllFromStore,
  loadLightweightPrefs,
  putRecord,
  restoreDatabaseSnapshot,
  saveLightweightPrefs,
  wipeEntireDatabase,
  type StoreName,
} from '../db/indexedDb';
import type {
  AchievementRecord,
  AppNotification,
  AppSettingsRecord,
  BankQuestion,
  BellPeriod,
  BrainGameScoreRecord,
  Chapter,
  DailyReflection,
  DoubtPromptRecord,
  Examination,
  ExpenseRecord,
  ExtraStudioTab,
  FeedbackIdeaItem,
  Flashcard,
  FlashcardDeck,
  FocusSession,
  FormulaRecord,
  FriendConnection,
  FriendRequestRecord,
  FullStudyDatabaseExport,
  HomeworkInboxItem,
  MarksRecord,
  MindMapDocument,
  MockTestAttempt,
  NavRoute,
  Notebook,
  ProjectItem,
  QuickReminder,
  RankHistoryEntry,
  ReadingBook,
  RevisionHistoryEntry,
  RevisionPlanItem,
  SeasonRecord,
  StudentProfile,
  StudyHabit,
  StudyNote,
  StudyTask,
  Subject,
  Subtask,
  TimetablePeriod,
  UploadedDocument,
  WorkspaceLayoutRecord,
  WorkspaceWidgetConfig,
  XpHistoryEntry,
} from '../types/study';
import {
  XP_RULES,
  calculateStudyStreak,
  computeLevel,
  computeNextRecurrenceDate,
  computeReminderTriggerIso,
  computeSnoozeTargetIso,
  getDueRemindersToFire,
  isChapterComplete,
  toDateKey,
  validateBackupPayload,
} from '../utils/studyLogic';
import {
  DEFAULT_XP_CONFIG,
  canAwardXpWithAntiAbuse,
  computeAuraRank,
  createSeasonForDate,
  generateAuraUid,
  getEarnedXpToday,
  type ComputedRankInfo,
} from '../utils/auraLogic';
import { ACHIEVEMENTS_CATALOG, type AchievementEvalContext } from '../data/achievementsCatalog';
import { pickAuraDialogue, type DialogueCategory } from '../data/notificationDialogues';

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface ConfirmState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

export interface LeaveGuardState {
  open: boolean;
  mode: 'exit-break' | 'external-link';
  destinationLabel?: string;
  externalUrl?: string;
}

// Re-export primary achievement items for backwards-compatibility checks
export const ACHIEVEMENT_CATALOG = ACHIEVEMENTS_CATALOG.map((b) => ({
  id: b.id,
  title: b.name,
  description: b.description,
  badgeColor: '#28563F',
}));

export const DEFAULT_DASHBOARD_WIDGETS = [
  { id: 'briefing', label: 'Daily Briefing & Greetings', visible: true, order: 0 },
  { id: 'metrics', label: 'Daily Metrics & Quick Stats', visible: true, order: 1 },
  { id: 'rank-season', label: 'Aura Rank, XP & Season Card', visible: true, order: 2 },
  { id: 'weekly-chart', label: 'Weekly Study Overview', visible: true, order: 3 },
  { id: 'missions', label: "Today's Tasks, Exams & Revision", visible: true, order: 4 },
  { id: 'subjects', label: 'Subject Mastery & Habits', visible: true, order: 5 },
  { id: 'recent-notes', label: 'Recent Notes, Games & Quick Links', visible: true, order: 6 },
];

export const DEFAULT_WORKSPACE_WIDGETS: WorkspaceWidgetConfig[] = [
  { id: 'w-clock', type: 'clock', title: 'Live Clock', x: 24, y: 24, width: 260, height: 150 },
  { id: 'w-goals', type: 'daily-goals', title: 'Daily Study Goal', x: 304, y: 24, width: 280, height: 150 },
  { id: 'w-quote', type: 'quote', title: 'Daily Motivation', x: 604, y: 24, width: 320, height: 150 },
  {
    id: 'w-sticky',
    type: 'sticky-notes',
    title: 'Sticky Note',
    x: 24,
    y: 194,
    width: 280,
    height: 220,
    data: { text: 'Write quick formulas, reminders, or key takeaways here.' },
  },
  { id: 'w-tasks', type: 'quick-tasks', title: 'Quick Tasks', x: 324, y: 194, width: 300, height: 220 },
  { id: 'w-timer', type: 'focus-timer', title: 'Mini Focus Timer', x: 644, y: 194, width: 280, height: 220 },
];

export function createUid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

const DEFAULT_PROFILE: StudentProfile = {
  id: 'student_primary',
  auraUid: generateAuraUid(),
  name: 'Student',
  initials: 'SA',
  grade: 'High School',
  schoolName: '',
  bio: 'Focused on steady daily learning with STUDY WITH AURA.',
  preferredLanguage: 'English',
  learningPreferences: 'Clear step-by-step explanations with examples',
  dailyStudyGoalMinutes: 90,
  preferredSessionMinutes: 25,
  customGreeting: '',
  featuredBadges: [],
  profileVisibility: 'friends',
  shareWeeklyStats: true,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_SETTINGS: AppSettingsRecord = {
  id: 'settings_primary',
  theme: 'aura-sage',
  accentOverride: '',
  sidebarCompact: false,
  spacingDensity: 'comfortable',
  notificationsEnabled: false,
  soundEnabled: true,
  notificationLanguage: 'en',
  notificationStyle: 'motivational',
  leaveConfirmMode: 'active-only',
  googleFeedbackFormUrl: '',
  favouriteTools: ['quick-note', 'calculator', 'pomodoro-mini', 'dictionary'],
  recentTools: [],
  xpConfig: DEFAULT_XP_CONFIG,
  dateFormat: 'MMM DD, YYYY',
  timeFormat: '12h',
  dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
  visibleStats: {
    focusToday: true,
    completedTasks: true,
    pendingTasks: true,
    streak: true,
  },
};

const STARTER_SUBJECTS: Subject[] = [
  { id: 'subj_math', name: 'Mathematics', color: '#28563F', code: 'MATH', targetHoursPerWeek: 6, createdAt: new Date().toISOString() },
  { id: 'subj_science', name: 'Science', color: '#497B62', code: 'SCI', targetHoursPerWeek: 5, createdAt: new Date().toISOString() },
  { id: 'subj_english', name: 'English', color: '#8C6D1F', code: 'ENG', targetHoursPerWeek: 3, createdAt: new Date().toISOString() },
  { id: 'subj_history', name: 'History', color: '#A15E49', code: 'HIST', targetHoursPerWeek: 3, createdAt: new Date().toISOString() },
];

interface StudyContextValue {
  loading: boolean;
  dbError: string | null;
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;
  extraTab: ExtraStudioTab;
  setExtraTab: (tab: ExtraStudioTab) => void;
  profile: StudentProfile;
  settings: AppSettingsRecord;
  subjects: Subject[];
  chapters: Chapter[];
  notebooks: Notebook[];
  notes: StudyNote[];
  tasks: StudyTask[];
  subtasks: Subtask[];
  examinations: Examination[];
  questions: BankQuestion[];
  mockTests: MockTestAttempt[];
  flashcardDecks: FlashcardDeck[];
  flashcards: Flashcard[];
  revisionHistory: RevisionHistoryEntry[];
  revisionPlans: RevisionPlanItem[];
  timetable: TimetablePeriod[];
  focusSessions: FocusSession[];
  habits: StudyHabit[];
  achievements: AchievementRecord[];
  xpHistory: XpHistoryEntry[];
  brainGameScores: BrainGameScoreRecord[];
  seasons: SeasonRecord[];
  currentSeason: SeasonRecord;
  rankHistory: RankHistoryEntry[];
  friends: FriendConnection[];
  friendRequests: FriendRequestRecord[];
  readingBooks: ReadingBook[];
  mindMaps: MindMapDocument[];
  reflections: DailyReflection[];
  formulas: FormulaRecord[];
  expenses: ExpenseRecord[];
  projects: ProjectItem[];
  homeworkItems: HomeworkInboxItem[];
  marksRecords: MarksRecord[];
  bellPeriods: BellPeriod[];
  ideaBoard: FeedbackIdeaItem[];
  workspaceLayout: WorkspaceLayoutRecord;
  uploadedDocuments: UploadedDocument[];
  doubtPrompts: DoubtPromptRecord[];
  quickItems: QuickReminder[];
  notifications: AppNotification[];
  unreadNotificationCount: number;
  notificationPermission: NotificationPermission | 'unsupported';
  storagePersisted: boolean | null;
  audioUnlocked: boolean;

  totalXp: number;
  lifetimeXp: number;
  seasonalXp: number;
  rankPoints: number;
  xpEarnedToday: number;
  xpDailyCap: number;
  rankInfo: ComputedRankInfo;
  levelInfo: ReturnType<typeof computeLevel>;
  streakDays: number;
  recentLevelUpLabel: string | null;
  dismissLevelUpBanner: () => void;

  toasts: ToastItem[];
  notify: (title: string, message?: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  confirmState: ConfirmState;
  requestConfirm: (opts: Omit<ConfirmState, 'open'>) => void;
  closeConfirm: () => void;

  quickCaptureOpen: boolean;
  setQuickCaptureOpen: (open: boolean) => void;
  toolboxOpen: boolean;
  setToolboxOpen: (open: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  browserAccessOpen: boolean;
  setBrowserAccessOpen: (open: boolean) => void;

  leaveGuardState: LeaveGuardState;
  hasActiveStudySession: boolean;
  setHasActiveStudySession: (active: boolean) => void;
  triggerExitPrompt: () => void;
  openExternalWithGuard: (url: string, label: string) => void;
  confirmLeaveGuard: () => void;
  cancelLeaveGuard: () => void;

  // Domain & utility mutations
  getDialogue: (category: DialogueCategory, seed?: number) => string;
  playGentleChime: () => Promise<boolean>;
  requestStoragePersistence: () => Promise<boolean>;
  toggleFavouriteTool: (toolId: string) => Promise<void>;
  trackRecentTool: (toolId: string) => Promise<void>;
  updateProfile: (patch: Partial<StudentProfile>) => Promise<void>;
  updateSettings: (patch: Partial<AppSettingsRecord>) => Promise<void>;
  upsertRecord: <T extends { id: string }>(store: StoreName, record: T) => Promise<void>;
  removeRecord: (store: StoreName, id: string) => Promise<void>;
  awardXpOnce: (
    sourceKey: string,
    reason: string,
    amount: number,
    rankPointsDelta?: number
  ) => Promise<boolean>;
  toggleTaskComplete: (taskId: string) => Promise<void>;
  snoozeTaskReminder: (
    taskId: string,
    reminderId: string,
    option: '5m' | '10m' | '30m' | '1h' | 'tomorrow'
  ) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  requestBrowserNotifications: () => Promise<NotificationPermission | 'unsupported'>;
  toggleChapterBattle: (
    chapterId: string,
    field: 'battleRead' | 'battleUnderstand' | 'battlePractise' | 'battleRevise'
  ) => Promise<void>;
  recordFocusSession: (session: Omit<FocusSession, 'id' | 'completedAt'>) => Promise<void>;
  recordFlashcardReview: (updatedCard: Flashcard, outcome: 'remember' | 'practice') => Promise<void>;
  recordBrainGameScore: (input: Omit<BrainGameScoreRecord, 'id' | 'playedAt'>) => Promise<void>;
  saveWorkspaceLayout: (widgets: WorkspaceWidgetConfig[]) => Promise<void>;
  exportBackup: () => Promise<FullStudyDatabaseExport>;
  importBackup: (raw: unknown) => Promise<{ ok: boolean; error?: string }>;
  resetApplication: () => Promise<void>;
  formatDateLabel: (dateKey: string) => string;
  formatTimeLabel: (hhmm: string) => string;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialPrefs = useMemo(() => loadLightweightPrefs(), []);

  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [activeRoute, setActiveRouteState] = useState<NavRoute>(
    (initialPrefs.activeRoute as NavRoute) || 'dashboard'
  );
  const [extraTab, setExtraTab] = useState<ExtraStudioTab>('smart-day-planner');

  const [profile, setProfile] = useState<StudentProfile>(DEFAULT_PROFILE);
  const [settings, setSettings] = useState<AppSettingsRecord>(DEFAULT_SETTINGS);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [examinations, setExaminations] = useState<Examination[]>([]);
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [mockTests, setMockTests] = useState<MockTestAttempt[]>([]);
  const [flashcardDecks, setFlashcardDecks] = useState<FlashcardDeck[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [revisionHistory, setRevisionHistory] = useState<RevisionHistoryEntry[]>([]);
  const [revisionPlans, setRevisionPlans] = useState<RevisionPlanItem[]>([]);
  const [timetable, setTimetable] = useState<TimetablePeriod[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [habits, setHabits] = useState<StudyHabit[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [xpHistory, setXpHistory] = useState<XpHistoryEntry[]>([]);
  const [brainGameScores, setBrainGameScores] = useState<BrainGameScoreRecord[]>([]);
  const [seasons, setSeasons] = useState<SeasonRecord[]>([]);
  const [rankHistory, setRankHistory] = useState<RankHistoryEntry[]>([]);
  const [friends, setFriends] = useState<FriendConnection[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequestRecord[]>([]);
  const [readingBooks, setReadingBooks] = useState<ReadingBook[]>([]);
  const [mindMaps, setMindMaps] = useState<MindMapDocument[]>([]);
  const [reflections, setReflections] = useState<DailyReflection[]>([]);
  const [formulas, setFormulas] = useState<FormulaRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [homeworkItems, setHomeworkItems] = useState<HomeworkInboxItem[]>([]);
  const [marksRecords, setMarksRecords] = useState<MarksRecord[]>([]);
  const [bellPeriods, setBellPeriods] = useState<BellPeriod[]>([]);
  const [ideaBoard, setIdeaBoard] = useState<FeedbackIdeaItem[]>([]);
  const [workspaceLayout, setWorkspaceLayout] = useState<WorkspaceLayoutRecord>({
    id: 'workspace_primary',
    widgets: DEFAULT_WORKSPACE_WIDGETS,
    updatedAt: new Date().toISOString(),
  });
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedDocument[]>([]);
  const [doubtPrompts, setDoubtPrompts] = useState<DoubtPromptRecord[]>([]);
  const [quickItems, setQuickItems] = useState<QuickReminder[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));
  const [storagePersisted, setStoragePersisted] = useState<boolean | null>(null);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [recentLevelUpLabel, setRecentLevelUpLabel] = useState<string | null>(null);
  const [toolboxOpen, setToolboxOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [browserAccessOpen, setBrowserAccessOpen] = useState(false);
  const [hasActiveStudySession, setHasActiveStudySession] = useState(false);
  const [leaveGuardState, setLeaveGuardState] = useState<LeaveGuardState>({
    open: false,
    mode: 'exit-break',
  });
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    onConfirm: () => {},
  });

  const previousRankRef = useRef<string | null>(null);

  const notify = useCallback(
    (title: string, message?: string, tone: ToastItem['tone'] = 'info') => {
      const id = createUid('toast');
      setToasts((prev) => [...prev, { id, title, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissLevelUpBanner = useCallback(() => {
    setRecentLevelUpLabel(null);
  }, []);

  const requestConfirm = useCallback((opts: Omit<ConfirmState, 'open'>) => {
    setConfirmState({ ...opts, open: true });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState((prev) => ({ ...prev, open: false }));
  }, []);

  const setActiveRoute = useCallback((route: NavRoute) => {
    setActiveRouteState(route);
    saveLightweightPrefs({ activeRoute: route });
  }, []);

  const getDialogue = useCallback(
    (category: DialogueCategory, seed?: number) => {
      return pickAuraDialogue(
        category,
        settings.notificationLanguage ?? 'en',
        settings.notificationStyle ?? 'motivational',
        seed
      );
    },
    [settings.notificationLanguage, settings.notificationStyle]
  );

  const playGentleChime = useCallback(async (): Promise<boolean> => {
    if (!settings.soundEnabled) return false;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
      setAudioUnlocked(true);
      return true;
    } catch {
      return false;
    }
  }, [settings.soundEnabled]);

  const requestStoragePersistence = useCallback(async (): Promise<boolean> => {
    try {
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        const persisted = await navigator.storage.persist();
        setStoragePersisted(persisted);
        return persisted;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  // Load all IndexedDB stores safely on mount
  const loadAllStores = useCallback(async () => {
    try {
      setLoading(true);
      setDbError(null);

      const [
        profRows,
        subjRows,
        chapRows,
        nbRows,
        noteRows,
        taskRows,
        subtaskRows,
        examRows,
        qRows,
        mockRows,
        deckRows,
        cardRows,
        revRows,
        revPlanRows,
        ttRows,
        focusRows,
        habitRows,
        achRows,
        xpRows,
        gameRows,
        seasonRows,
        rankHistRows,
        friendRows,
        friendReqRows,
        bookRows,
        mmRows,
        refRows,
        formulaRows,
        expenseRows,
        projectRows,
        hwRows,
        marksRows,
        bellRows,
        ideaRows,
        wsRows,
        setRows,
        docRows,
        doubtRows,
        quickRows,
        notifRows,
      ] = await Promise.all([
        getAllFromStore<StudentProfile>('profile'),
        getAllFromStore<Subject>('subjects'),
        getAllFromStore<Chapter>('chapters'),
        getAllFromStore<Notebook>('notebooks'),
        getAllFromStore<StudyNote>('notes'),
        getAllFromStore<StudyTask>('tasks'),
        getAllFromStore<Subtask>('subtasks'),
        getAllFromStore<Examination>('examinations'),
        getAllFromStore<BankQuestion>('questions'),
        getAllFromStore<MockTestAttempt>('mockTests'),
        getAllFromStore<FlashcardDeck>('flashcardDecks'),
        getAllFromStore<Flashcard>('flashcards'),
        getAllFromStore<RevisionHistoryEntry>('revisionHistory'),
        getAllFromStore<RevisionPlanItem>('revisionPlans'),
        getAllFromStore<TimetablePeriod>('timetable'),
        getAllFromStore<FocusSession>('focusSessions'),
        getAllFromStore<StudyHabit>('habits'),
        getAllFromStore<AchievementRecord>('achievements'),
        getAllFromStore<XpHistoryEntry>('xpHistory'),
        getAllFromStore<BrainGameScoreRecord>('brainGameScores'),
        getAllFromStore<SeasonRecord>('seasons'),
        getAllFromStore<RankHistoryEntry>('rankHistory'),
        getAllFromStore<FriendConnection>('friends'),
        getAllFromStore<FriendRequestRecord>('friendRequests'),
        getAllFromStore<ReadingBook>('readingBooks'),
        getAllFromStore<MindMapDocument>('mindMaps'),
        getAllFromStore<DailyReflection>('reflections'),
        getAllFromStore<FormulaRecord>('formulas'),
        getAllFromStore<ExpenseRecord>('expenses'),
        getAllFromStore<ProjectItem>('projects'),
        getAllFromStore<HomeworkInboxItem>('homeworkItems'),
        getAllFromStore<MarksRecord>('marksRecords'),
        getAllFromStore<BellPeriod>('bellPeriods'),
        getAllFromStore<FeedbackIdeaItem>('ideaBoard'),
        getAllFromStore<WorkspaceLayoutRecord>('workspaceLayouts'),
        getAllFromStore<AppSettingsRecord>('settings'),
        getAllFromStore<UploadedDocument>('uploadedDocuments'),
        getAllFromStore<DoubtPromptRecord>('doubtPrompts'),
        getAllFromStore<QuickReminder>('quickItems'),
        getAllFromStore<AppNotification>('notifications'),
      ]);

      let activeProf = profRows[0];
      if (!activeProf) {
        activeProf = { ...DEFAULT_PROFILE, auraUid: generateAuraUid() };
        await putRecord('profile', activeProf);
      } else if (!activeProf.auraUid) {
        activeProf = { ...activeProf, auraUid: generateAuraUid() };
        await putRecord('profile', activeProf);
      }

      let activeSettings = setRows[0];
      if (!activeSettings) {
        activeSettings = DEFAULT_SETTINGS;
        await putRecord('settings', activeSettings);
      } else {
        // Fill missing v2 fields non-destructively
        activeSettings = {
          ...DEFAULT_SETTINGS,
          ...activeSettings,
          xpConfig: { ...DEFAULT_XP_CONFIG, ...(activeSettings.xpConfig ?? {}) },
          dashboardWidgets:
            activeSettings.dashboardWidgets && activeSettings.dashboardWidgets.length > 0
              ? activeSettings.dashboardWidgets
              : DEFAULT_DASHBOARD_WIDGETS,
        };
      }

      let activeSubjects = subjRows;
      if (
        activeSubjects.length === 0 &&
        chapRows.length === 0 &&
        noteRows.length === 0 &&
        taskRows.length === 0
      ) {
        for (const s of STARTER_SUBJECTS) {
          await putRecord('subjects', s);
        }
        activeSubjects = STARTER_SUBJECTS;
      }

      let activeWorkspace = wsRows[0];
      if (!activeWorkspace) {
        activeWorkspace = {
          id: 'workspace_primary',
          widgets: DEFAULT_WORKSPACE_WIDGETS,
          updatedAt: new Date().toISOString(),
        };
        await putRecord('workspaceLayouts', activeWorkspace);
      }

      // Ensure an active 30-day Season exists
      const todayKey = toDateKey();
      const sortedSeasons = [...seasonRows].sort((a, b) => b.seasonNumber - a.seasonNumber);
      let activeSeason = sortedSeasons.find((s) => !s.completed);
      if (!activeSeason) {
        activeSeason = createSeasonForDate((sortedSeasons[0]?.seasonNumber ?? 0) + 1, todayKey);
        await putRecord('seasons', activeSeason);
        sortedSeasons.unshift(activeSeason);
      } else if (todayKey > activeSeason.endDate) {
        const archived: SeasonRecord = { ...activeSeason, completed: true };
        await putRecord('seasons', archived);
        const nextSeason = createSeasonForDate(activeSeason.seasonNumber + 1, todayKey);
        await putRecord('seasons', nextSeason);
        const idx = sortedSeasons.findIndex((s) => s.id === archived.id);
        if (idx >= 0) sortedSeasons[idx] = archived;
        sortedSeasons.unshift(nextSeason);
      }

      setProfile(activeProf);
      setSettings(activeSettings);
      setSubjects(activeSubjects);
      setChapters(chapRows);
      setNotebooks(nbRows);
      setNotes(noteRows);
      setTasks(taskRows);
      setSubtasks(subtaskRows);
      setExaminations(examRows);
      setQuestions(qRows);
      setMockTests(mockRows);
      setFlashcardDecks(deckRows);
      setFlashcards(cardRows);
      setRevisionHistory(revRows);
      setRevisionPlans(revPlanRows);
      setTimetable(ttRows);
      setFocusSessions(focusRows);
      setHabits(habitRows);
      setAchievements(achRows);
      setXpHistory(xpRows);
      setBrainGameScores(gameRows);
      setSeasons(sortedSeasons);
      setRankHistory(rankHistRows);
      setFriends(friendRows);
      setFriendRequests(friendReqRows);
      setReadingBooks(bookRows);
      setMindMaps(mmRows);
      setReflections(refRows);
      setFormulas(formulaRows);
      setExpenses(expenseRows);
      setProjects(projectRows);
      setHomeworkItems(hwRows);
      setMarksRecords(marksRows);
      setBellPeriods(bellRows);
      setIdeaBoard(ideaRows);
      setWorkspaceLayout(activeWorkspace);
      setUploadedDocuments(docRows);
      setDoubtPrompts(doubtRows);
      setQuickItems(quickRows);
      setNotifications(notifRows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));

      if (navigator.storage && typeof navigator.storage.persisted === 'function') {
        try {
          setStoragePersisted(await navigator.storage.persisted());
        } catch {
          setStoragePersisted(null);
        }
      }
    } catch (err) {
      setDbError(
        err instanceof Error
          ? err.message
          : 'Unable to initialize local browser database.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllStores();
  }, [loadAllStores]);

  // Apply theme, spacing density, and accent override cleanly on root
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme || 'aura-sage');
    root.setAttribute('data-density', settings.spacingDensity || 'comfortable');
    if (settings.theme === 'dark-forest') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (settings.accentOverride) {
      root.style.setProperty('--accent-secondary', settings.accentOverride);
    } else {
      root.style.removeProperty('--accent-secondary');
    }
    saveLightweightPrefs({
      theme: settings.theme,
      sidebarCompact: settings.sidebarCompact,
    });
  }, [settings.theme, settings.accentOverride, settings.sidebarCompact, settings.spacingDensity]);

  // Global CTRL+K / CMD+K Quick Launcher shortcut
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Browser leave / tab-close guard (conditional so normal navigation stays frictionless)
  useEffect(() => {
    const mode = settings.leaveConfirmMode ?? 'active-only';
    const shouldWarn = mode === 'always' || (mode === 'active-only' && hasActiveStudySession);
    if (!shouldWarn) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [settings.leaveConfirmMode, hasActiveStudySession]);

  const currentSeason = useMemo(() => {
    const active = seasons.find((s) => !s.completed);
    return active ?? createSeasonForDate(1, toDateKey());
  }, [seasons]);

  const lifetimeXp = useMemo(
    () => xpHistory.reduce((sum, x) => sum + x.amount, 0),
    [xpHistory]
  );

  const seasonalXp = useMemo(
    () =>
      xpHistory
        .filter(
          (x) =>
            x.seasonId === currentSeason.id ||
            (x.earnedAt.slice(0, 10) >= currentSeason.startDate &&
              x.earnedAt.slice(0, 10) <= currentSeason.endDate)
        )
        .reduce((sum, x) => sum + x.amount, 0),
    [xpHistory, currentSeason]
  );

  const rankPoints = useMemo(() => {
    const seasonScoped = xpHistory.filter(
      (x) =>
        x.seasonId === currentSeason.id ||
        (x.earnedAt.slice(0, 10) >= currentSeason.startDate &&
          x.earnedAt.slice(0, 10) <= currentSeason.endDate)
    );
    return seasonScoped.reduce((sum, x) => sum + (x.rankPointsDelta ?? x.amount), 0);
  }, [xpHistory, currentSeason]);

  const xpEarnedToday = useMemo(() => getEarnedXpToday(xpHistory), [xpHistory]);
  const xpDailyCap = settings.xpConfig?.dailyCap ?? DEFAULT_XP_CONFIG.dailyCap;
  const rankInfo = useMemo(() => computeAuraRank(rankPoints), [rankPoints]);
  const levelInfo = useMemo(() => computeLevel(lifetimeXp), [lifetimeXp]);

  const streakDays = useMemo(
    () => calculateStudyStreak(focusSessions, revisionHistory, tasks),
    [focusSessions, revisionHistory, tasks]
  );

  // Track rank promotion automatically and record rankHistory
  useEffect(() => {
    if (loading) return;
    if (previousRankRef.current === null) {
      previousRankRef.current = rankInfo.fullLabel;
      return;
    }
    if (previousRankRef.current !== rankInfo.fullLabel) {
      const prevIdx = rankPoints;
      previousRankRef.current = rankInfo.fullLabel;
      setRecentLevelUpLabel(`Promoted to ${rankInfo.fullLabel}`);
      const rh: RankHistoryEntry = {
        id: createUid('rank'),
        tier: rankInfo.tier,
        division: rankInfo.division,
        rankPoints: prevIdx,
        seasonId: currentSeason.id,
        achievedAt: new Date().toISOString(),
      };
      void putRecord('rankHistory', rh);
      setRankHistory((prev) => [rh, ...prev]);

      const notif: AppNotification = {
        id: createUid('notif'),
        title: `Rank Promoted: ${rankInfo.fullLabel}`,
        message: `You reached ${rankInfo.fullLabel} (${rankPoints} Rank Points) in ${currentSeason.title}.`,
        kind: 'rank',
        read: false,
        createdAt: new Date().toISOString(),
      };
      void putRecord('notifications', notif);
      setNotifications((prev) => [notif, ...prev]);
      notify('Rank Promoted', `Welcome to ${rankInfo.fullLabel}!`, 'success');
    }
  }, [loading, rankInfo, rankPoints, currentSeason.id, currentSeason.title, notify]);

  // Evaluate all 100 achievements automatically when real metrics cross thresholds
  const evaluateAchievements = useCallback(
    async (partialCtx?: Partial<AchievementEvalContext>) => {
      const evalCtx: AchievementEvalContext = {
        focusSessions: partialCtx?.focusSessions ?? focusSessions,
        revisionHistory: partialCtx?.revisionHistory ?? revisionHistory,
        revisionPlans: partialCtx?.revisionPlans ?? revisionPlans,
        tasks: partialCtx?.tasks ?? tasks,
        chapters: partialCtx?.chapters ?? chapters,
        examinations: partialCtx?.examinations ?? examinations,
        mockTests: partialCtx?.mockTests ?? mockTests,
        flashcards: partialCtx?.flashcards ?? flashcards,
        notes: partialCtx?.notes ?? notes,
        books: partialCtx?.books ?? readingBooks,
        reflections: partialCtx?.reflections ?? reflections,
        formulas: partialCtx?.formulas ?? formulas,
        brainScores: partialCtx?.brainScores ?? brainGameScores,
        xpHistory: partialCtx?.xpHistory ?? xpHistory,
        achievements: partialCtx?.achievements ?? achievements,
        dailyGoalMinutes: profile.dailyStudyGoalMinutes,
      };

      const unlocked = new Set(evalCtx.achievements.map((a) => a.id));
      const newlyUnlocked: AchievementRecord[] = [];
      const newNotifs: AppNotification[] = [];

      for (const badge of ACHIEVEMENTS_CATALOG) {
        if (unlocked.has(badge.id)) continue;
        const progress = badge.evaluate(evalCtx);
        if (progress >= badge.target) {
          const rec: AchievementRecord = {
            id: badge.id,
            unlockedAt: new Date().toISOString(),
          };
          await putRecord('achievements', rec);
          newlyUnlocked.push(rec);

          if (newlyUnlocked.length <= 3) {
            const notif: AppNotification = {
              id: createUid('notif'),
              title: `Badge Unlocked: ${badge.name}`,
              message: `${badge.description} (${badge.rarity})`,
              kind: 'achievement',
              read: false,
              createdAt: new Date().toISOString(),
            };
            await putRecord('notifications', notif);
            newNotifs.push(notif);
            notify('Badge Unlocked', `${badge.name} — ${badge.description}`, 'success');
          }
        }
      }

      if (newlyUnlocked.length > 0) {
        setAchievements((prev) => [...prev, ...newlyUnlocked]);
      }
      if (newNotifs.length > 0) {
        setNotifications((prev) => [...newNotifs, ...prev]);
      }
    },
    [
      focusSessions,
      revisionHistory,
      revisionPlans,
      tasks,
      chapters,
      examinations,
      mockTests,
      flashcards,
      notes,
      readingBooks,
      reflections,
      formulas,
      brainGameScores,
      xpHistory,
      achievements,
      profile.dailyStudyGoalMinutes,
      notify,
    ]
  );

  const awardXpOnce = useCallback(
    async (
      sourceKey: string,
      reason: string,
      amount: number,
      rankPointsDelta?: number
    ): Promise<boolean> => {
      const check = canAwardXpWithAntiAbuse({
        xpHistory,
        sourceKey,
        amount,
        dailyCap: settings.xpConfig?.dailyCap ?? DEFAULT_XP_CONFIG.dailyCap,
      });
      if (!check.allowed) {
        return false;
      }
      const entry: XpHistoryEntry = {
        id: createUid('xp'),
        sourceKey,
        reason,
        amount: check.grantedAmount,
        rankPointsDelta: rankPointsDelta ?? check.grantedAmount,
        seasonId: currentSeason.id,
        earnedAt: new Date().toISOString(),
      };
      await putRecord('xpHistory', entry);
      const nextXp = [...xpHistory, entry];
      setXpHistory(nextXp);
      await evaluateAchievements({ xpHistory: nextXp });
      return true;
    },
    [xpHistory, settings.xpConfig?.dailyCap, currentSeason.id, evaluateAchievements]
  );

  const updateProfile = useCallback(
    async (patch: Partial<StudentProfile>) => {
      const next: StudentProfile = {
        ...profile,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      if (patch.name !== undefined && !patch.initials) {
        const parts = patch.name.trim().split(/\s+/).filter(Boolean);
        next.initials =
          parts.length >= 2
            ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
            : (parts[0]?.slice(0, 2) || 'SA').toUpperCase();
      }
      await putRecord('profile', next);
      setProfile(next);
    },
    [profile]
  );

  const updateSettings = useCallback(
    async (patch: Partial<AppSettingsRecord>) => {
      const next: AppSettingsRecord = {
        ...settings,
        ...patch,
      };
      await putRecord('settings', next);
      setSettings(next);
    },
    [settings]
  );

  const toggleFavouriteTool = useCallback(
    async (toolId: string) => {
      const current = settings.favouriteTools ?? [];
      const nextFavs = current.includes(toolId)
        ? current.filter((id) => id !== toolId)
        : [toolId, ...current];
      await updateSettings({ favouriteTools: nextFavs });
    },
    [settings.favouriteTools, updateSettings]
  );

  const trackRecentTool = useCallback(
    async (toolId: string) => {
      const current = settings.recentTools ?? [];
      const nextRecent = [toolId, ...current.filter((id) => id !== toolId)].slice(0, 8);
      await updateSettings({ recentTools: nextRecent });
    },
    [settings.recentTools, updateSettings]
  );

  const upsertRecord = useCallback(
    async <T extends { id: string }>(store: StoreName, record: T) => {
      const updateList = <Item extends { id: string }>(
        setter: React.Dispatch<React.SetStateAction<Item[]>>
      ) => {
        setter((prev) => {
          const idx = prev.findIndex((item) => item.id === record.id);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = record as unknown as Item;
            return copy;
          }
          return [record as unknown as Item, ...prev];
        });
      };

      switch (store) {
        case 'subjects': updateList(setSubjects); break;
        case 'chapters': updateList(setChapters); break;
        case 'notebooks': updateList(setNotebooks); break;
        case 'notes': updateList(setNotes); break;
        case 'tasks': updateList(setTasks); break;
        case 'subtasks': updateList(setSubtasks); break;
        case 'examinations': updateList(setExaminations); break;
        case 'questions': updateList(setQuestions); break;
        case 'mockTests': updateList(setMockTests); break;
        case 'flashcardDecks': updateList(setFlashcardDecks); break;
        case 'flashcards': updateList(setFlashcards); break;
        case 'revisionPlans': updateList(setRevisionPlans); break;
        case 'timetable': updateList(setTimetable); break;
        case 'habits': updateList(setHabits); break;
        case 'readingBooks': updateList(setReadingBooks); break;
        case 'mindMaps': updateList(setMindMaps); break;
        case 'reflections': updateList(setReflections); break;
        case 'formulas': updateList(setFormulas); break;
        case 'expenses': updateList(setExpenses); break;
        case 'projects': updateList(setProjects); break;
        case 'homeworkItems': updateList(setHomeworkItems); break;
        case 'marksRecords': updateList(setMarksRecords); break;
        case 'bellPeriods': updateList(setBellPeriods); break;
        case 'ideaBoard': updateList(setIdeaBoard); break;
        case 'friends': updateList(setFriends); break;
        case 'friendRequests': updateList(setFriendRequests); break;
        case 'uploadedDocuments': updateList(setUploadedDocuments); break;
        case 'doubtPrompts': updateList(setDoubtPrompts); break;
        case 'quickItems': updateList(setQuickItems); break;
        case 'notifications': updateList(setNotifications); break;
        case 'seasons': updateList(setSeasons); break;
        default: break;
      }

      await putRecord(store, record);
      if (store === 'mockTests') {
        const mt = record as unknown as MockTestAttempt;
        const reward = settings.xpConfig?.mockTest ?? XP_RULES.COMPLETE_MOCK_TEST;
        await awardXpOnce(`mock:${mt.id}`, `Completed test: ${mt.title}`, reward, reward + 5);
      } else if (store === 'notes' || store === 'formulas' || store === 'readingBooks' || store === 'reflections' || store === 'flashcards') {
        await evaluateAchievements();
      }
    },
    [awardXpOnce, evaluateAchievements, settings.xpConfig?.mockTest]
  );

  const removeRecord = useCallback(
    async (store: StoreName, id: string) => {
      await deleteRecord(store, id);
      const filterOut = <Item extends { id: string }>(
        setter: React.Dispatch<React.SetStateAction<Item[]>>
      ) => setter((prev) => prev.filter((item) => item.id !== id));

      switch (store) {
        case 'subjects': filterOut(setSubjects); break;
        case 'chapters': filterOut(setChapters); break;
        case 'notebooks': filterOut(setNotebooks); break;
        case 'notes': filterOut(setNotes); break;
        case 'tasks': {
          filterOut(setTasks);
          const linkedNotifs = notifications.filter((n) => n.taskId === id);
          for (const ln of linkedNotifs) {
            await deleteRecord('notifications', ln.id);
          }
          setNotifications((prev) => prev.filter((n) => n.taskId !== id));
          break;
        }
        case 'subtasks': filterOut(setSubtasks); break;
        case 'examinations': filterOut(setExaminations); break;
        case 'questions': filterOut(setQuestions); break;
        case 'mockTests': filterOut(setMockTests); break;
        case 'flashcardDecks': filterOut(setFlashcardDecks); break;
        case 'flashcards': filterOut(setFlashcards); break;
        case 'revisionPlans': filterOut(setRevisionPlans); break;
        case 'timetable': filterOut(setTimetable); break;
        case 'focusSessions': filterOut(setFocusSessions); break;
        case 'habits': filterOut(setHabits); break;
        case 'readingBooks': filterOut(setReadingBooks); break;
        case 'mindMaps': filterOut(setMindMaps); break;
        case 'reflections': filterOut(setReflections); break;
        case 'formulas': filterOut(setFormulas); break;
        case 'expenses': filterOut(setExpenses); break;
        case 'projects': filterOut(setProjects); break;
        case 'homeworkItems': filterOut(setHomeworkItems); break;
        case 'marksRecords': filterOut(setMarksRecords); break;
        case 'bellPeriods': filterOut(setBellPeriods); break;
        case 'ideaBoard': filterOut(setIdeaBoard); break;
        case 'friends': filterOut(setFriends); break;
        case 'friendRequests': filterOut(setFriendRequests); break;
        case 'uploadedDocuments': filterOut(setUploadedDocuments); break;
        case 'doubtPrompts': filterOut(setDoubtPrompts); break;
        case 'quickItems': filterOut(setQuickItems); break;
        case 'notifications': filterOut(setNotifications); break;
        default: break;
      }
    },
    [notifications]
  );

  const requestBrowserNotifications = useCallback(async (): Promise<
    NotificationPermission | 'unsupported'
  > => {
    await playGentleChime();
    if (typeof Notification === 'undefined') {
      setNotificationPermission('unsupported');
      return 'unsupported';
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      if (perm === 'granted') {
        await updateSettings({ notificationsEnabled: true });
        notify(
          'Notifications & Sound Enabled',
          'Browser reminders and gentle sound chimes are ready while STUDY WITH AURA is open.',
          'success'
        );
      } else if (perm === 'denied') {
        await updateSettings({ notificationsEnabled: false });
        notify(
          'Chrome Blocked Notifications',
          'In-app alerts remain active. Open the Browser Access panel to unlock Chrome site notifications.',
          'warning'
        );
      }
      return perm;
    } catch {
      return typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
    }
  }, [playGentleChime, updateSettings, notify]);

  const markNotificationRead = useCallback(
    async (id: string) => {
      const existing = notifications.find((n) => n.id === id);
      if (!existing || existing.read) return;
      const updated = { ...existing, read: true };
      await putRecord('notifications', updated);
      setNotifications((prev) => prev.map((n) => (n.id === id ? updated : n)));
    },
    [notifications]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const nextList = notifications.map((n) => (n.read ? n : { ...n, read: true }));
    for (const n of nextList) {
      if (!notifications.find((orig) => orig.id === n.id)?.read) {
        await putRecord('notifications', n);
      }
    }
    setNotifications(nextList);
  }, [notifications]);

  const clearAllNotifications = useCallback(async () => {
    await clearStore('notifications');
    setNotifications([]);
  }, []);

  const snoozeTaskReminder = useCallback(
    async (
      taskId: string,
      reminderId: string,
      option: '5m' | '10m' | '30m' | '1h' | 'tomorrow'
    ) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      const snoozedUntil = computeSnoozeTargetIso(option);
      const nextReminders = (task.reminders ?? []).map((r) =>
        r.id === reminderId ? { ...r, deliveredAt: null, snoozedUntil } : r
      );
      const nextHistory = [
        ...(task.notificationHistory ?? []),
        {
          id: createUid('nlog'),
          message: `Snoozed (${option}) until ${new Date(snoozedUntil).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}`,
          triggeredAt: new Date().toISOString(),
          action: 'snoozed' as const,
        },
      ];
      const updatedTask: StudyTask = {
        ...task,
        reminders: nextReminders,
        notificationHistory: nextHistory,
      };
      await putRecord('tasks', updatedTask);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)));
      notify('Reminder Snoozed', `"${task.title}" snoozed (${option}).`, 'info');
    },
    [tasks, notify]
  );

  // Foreground + visibility-change reminder scheduler
  const checkAndFireReminders = useCallback(async () => {
    if (loading) return;
    const nowIso = new Date().toISOString();
    const todayKey = toDateKey();
    const hits = getDueRemindersToFire(tasks, nowIso);

    for (const { task, reminder } of hits) {
      const styleLine = getDialogue('tasks');
      const notifMsg = `${styleLine} Due ${task.dueDate}${task.dueTime ? ` at ${task.dueTime}` : ''} · Priority: ${task.priority}`;
      const appNotif: AppNotification = {
        id: createUid('notif'),
        taskId: task.id,
        reminderId: reminder.id,
        title: `Task Reminder: ${task.title}`,
        message: notifMsg,
        kind: 'reminder',
        read: false,
        createdAt: nowIso,
      };
      await putRecord('notifications', appNotif);
      setNotifications((prev) => [appNotif, ...prev]);

      const updatedTask: StudyTask = {
        ...task,
        reminders: (task.reminders ?? []).map((r) =>
          r.id === reminder.id ? { ...r, deliveredAt: nowIso, snoozedUntil: null } : r
        ),
        notificationHistory: [
          ...(task.notificationHistory ?? []),
          {
            id: createUid('nlog'),
            message: `Delivered reminder (${reminder.preset})`,
            triggeredAt: nowIso,
            action: 'delivered',
          },
        ],
      };
      await putRecord('tasks', updatedTask);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updatedTask : t)));

      notify(`Reminder: ${task.title}`, notifMsg, 'info');
      void playGentleChime();

      if (
        settings.notificationsEnabled &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(`STUDY WITH AURA: ${task.title}`, { body: notifMsg });
        } catch {
          // Ignore Notification constructor errors in restricted iframes
        }
      }
    }

    // Overdue daily alert (at most once per task per day)
    const overdueTasks = tasks.filter((t) => !t.completed && t.dueDate < todayKey);
    for (const ot of overdueTasks) {
      const alreadyAlertedToday = notifications.some(
        (n) => n.taskId === ot.id && n.kind === 'overdue' && n.createdAt.startsWith(todayKey)
      );
      if (!alreadyAlertedToday) {
        const overdueNotif: AppNotification = {
          id: createUid('notif'),
          taskId: ot.id,
          title: `Overdue Task: ${ot.title}`,
          message: `Was due on ${ot.dueDate}. ${getDialogue('tasks')}`,
          kind: 'overdue',
          read: false,
          createdAt: nowIso,
        };
        await putRecord('notifications', overdueNotif);
        setNotifications((prev) => [overdueNotif, ...prev]);
      }
    }
  }, [loading, tasks, notifications, notify, settings.notificationsEnabled, getDialogue, playGentleChime]);

  useEffect(() => {
    if (loading) return;
    const initialTimer = window.setTimeout(() => {
      void checkAndFireReminders();
    }, 1500);
    const intervalId = window.setInterval(() => {
      void checkAndFireReminders();
    }, 30000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void checkAndFireReminders();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [loading, checkAndFireReminders]);

  const toggleTaskComplete = useCallback(
    async (taskId: string) => {
      const existing = tasks.find((t) => t.id === taskId);
      if (!existing) return;
      const nextCompleted = !existing.completed;
      const updated: StudyTask = {
        ...existing,
        completed: nextCompleted,
        status: nextCompleted ? 'completed' : 'todo',
        completedAt: nextCompleted ? new Date().toISOString() : null,
      };
      let nextTasks = tasks.map((t) => (t.id === taskId ? updated : t));
      setTasks(nextTasks);
      await putRecord('tasks', updated);

      if (nextCompleted && existing.recurrence && existing.recurrence !== 'none') {
        const nextDue = computeNextRecurrenceDate(
          existing.dueDate,
          existing.recurrence,
          existing.recurrenceIntervalDays
        );
        if (nextDue) {
          const duplicateExists = nextTasks.some(
            (t) =>
              !t.completed &&
              t.title === existing.title &&
              t.dueDate === nextDue &&
              t.recurrence === existing.recurrence
          );
          if (!duplicateExists) {
            const nextOccurrence: StudyTask = {
              ...existing,
              id: createUid('task'),
              dueDate: nextDue,
              status: 'todo',
              completed: false,
              completedAt: null,
              reminders: (existing.reminders ?? []).map((r) => ({
                ...r,
                id: createUid('rem'),
                triggerAt:
                  r.preset === 'custom'
                    ? r.triggerAt
                    : computeReminderTriggerIso(nextDue, existing.dueTime, r.preset),
                deliveredAt: null,
                snoozedUntil: null,
              })),
              notificationHistory: [],
              createdAt: new Date().toISOString(),
            };
            nextTasks = [nextOccurrence, ...nextTasks];
            setTasks(nextTasks);
            await putRecord('tasks', nextOccurrence);
            notify('Recurring Task Scheduled', `Next occurrence created for ${nextDue}.`, 'info');
          }
        }
      }

      if (nextCompleted) {
        const reward = settings.xpConfig?.task ?? XP_RULES.COMPLETE_TASK;
        const awarded = await awardXpOnce(
          `task:${taskId}`,
          `Completed task: ${existing.title}`,
          reward,
          reward
        );
        if (awarded) {
          notify('Task Completed', `+${reward} XP · ${getDialogue('tasks')}`, 'success');
        }
      }
      await evaluateAchievements({ tasks: nextTasks });
    },
    [tasks, awardXpOnce, notify, settings.xpConfig?.task, getDialogue, evaluateAchievements]
  );

  const toggleChapterBattle = useCallback(
    async (
      chapterId: string,
      field: 'battleRead' | 'battleUnderstand' | 'battlePractise' | 'battleRevise'
    ) => {
      const existing = chapters.find((c) => c.id === chapterId);
      if (!existing) return;
      const updated: Chapter = {
        ...existing,
        [field]: !existing[field],
      };
      const nextChapters = chapters.map((c) => (c.id === chapterId ? updated : c));
      setChapters(nextChapters);
      await putRecord('chapters', updated);

      if (isChapterComplete(updated)) {
        const reward = settings.xpConfig?.chapterMastery ?? XP_RULES.COMPLETE_CHAPTER;
        const awarded = await awardXpOnce(
          `chapter:${chapterId}`,
          `Mastered chapter: ${updated.title}`,
          reward,
          reward + 5
        );
        if (awarded) {
          notify(
            'Chapter Mastery Won',
            `+${reward} XP earned for mastering "${updated.title}"`,
            'success'
          );
        }
      }
      await evaluateAchievements({ chapters: nextChapters });
    },
    [chapters, awardXpOnce, notify, settings.xpConfig?.chapterMastery, evaluateAchievements]
  );

  const recordFocusSession = useCallback(
    async (sessionInput: Omit<FocusSession, 'id' | 'completedAt'>) => {
      const session: FocusSession = {
        ...sessionInput,
        id: createUid('focus'),
        completedAt: new Date().toISOString(),
      };
      const nextSessions = [session, ...focusSessions];
      setFocusSessions(nextSessions);
      await putRecord('focusSessions', session);

      const focusXp = settings.xpConfig?.focus ?? XP_RULES.COMPLETE_FOCUS_SESSION;
      const awarded = await awardXpOnce(
        `focus:${session.id}`,
        `Focus session (${session.durationMinutes}m)`,
        focusXp,
        focusXp + 5
      );
      if (awarded) {
        notify(
          'Focus Session Logged',
          `+${focusXp} XP · ${getDialogue('focus')}`,
          'success'
        );
      }

      // Daily goal bonus check (once per day)
      const todayKey = toDateKey();
      const todayFocusMins = nextSessions
        .filter((s) => s.completedAt.startsWith(todayKey))
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      if (todayFocusMins >= profile.dailyStudyGoalMinutes) {
        const dailyBonus = settings.xpConfig?.dailyGoal ?? DEFAULT_XP_CONFIG.dailyGoal;
        const bonusOk = await awardXpOnce(
          `daily-goal:${todayKey}`,
          `Reached daily study goal (${profile.dailyStudyGoalMinutes}m)`,
          dailyBonus,
          dailyBonus
        );
        if (bonusOk) {
          notify('Daily Goal Reached', `+${dailyBonus} XP · ${getDialogue('dailyGoals')}`, 'success');
        }
      }

      void playGentleChime();
      await evaluateAchievements({ focusSessions: nextSessions });

      if (
        settings.notificationsEnabled &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification('STUDY WITH AURA — Focus Complete', {
            body: `Logged ${session.durationMinutes} minutes. ${getDialogue('focus')}`,
          });
        } catch {
          // Ignore Notification errors safely
        }
      }
    },
    [
      focusSessions,
      awardXpOnce,
      notify,
      settings.notificationsEnabled,
      settings.xpConfig?.focus,
      settings.xpConfig?.dailyGoal,
      profile.dailyStudyGoalMinutes,
      getDialogue,
      playGentleChime,
      evaluateAchievements,
    ]
  );

  const recordFlashcardReview = useCallback(
    async (updatedCard: Flashcard, outcome: 'remember' | 'practice') => {
      setFlashcards((prev) => prev.map((c) => (c.id === updatedCard.id ? updatedCard : c)));
      await putRecord('flashcards', updatedCard);

      const entry: RevisionHistoryEntry = {
        id: createUid('rev'),
        cardId: updatedCard.id,
        deckId: updatedCard.deckId,
        outcome,
        reviewedAt: new Date().toISOString(),
      };
      const nextHistory = [entry, ...revisionHistory];
      setRevisionHistory(nextHistory);
      await putRecord('revisionHistory', entry);

      const todayKey = toDateKey();
      const todayReviews = nextHistory.filter((r) => r.reviewedAt.startsWith(todayKey)).length;
      if (todayReviews % 5 === 0) {
        const bucket = Math.floor(todayReviews / 5);
        const revXp = settings.xpConfig?.revision ?? XP_RULES.COMPLETE_REVISION_SESSION;
        await awardXpOnce(
          `revision:${todayKey}:${bucket}`,
          `Completed 5 flashcard reviews (${todayKey})`,
          revXp,
          revXp
        );
      }
      await evaluateAchievements({ revisionHistory: nextHistory });
    },
    [revisionHistory, awardXpOnce, settings.xpConfig?.revision, evaluateAchievements]
  );

  const recordBrainGameScore = useCallback(
    async (input: Omit<BrainGameScoreRecord, 'id' | 'playedAt'>) => {
      const rec: BrainGameScoreRecord = {
        ...input,
        id: createUid('bg'),
        playedAt: new Date().toISOString(),
      };
      const nextScores = [rec, ...brainGameScores];
      setBrainGameScores(nextScores);
      await putRecord('brainGameScores', rec);

      const todayKey = toDateKey();
      if (input.isDailyChallenge) {
        const reward = settings.xpConfig?.brainChallenge ?? DEFAULT_XP_CONFIG.brainChallenge;
        const awarded = await awardXpOnce(
          `brain-daily:${todayKey}`,
          `Completed Daily Brain Challenge (${input.gameId})`,
          reward,
          reward + 5
        );
        if (awarded) {
          notify('Daily Brain Challenge Complete', `+${reward} XP · ${getDialogue('brainGames')}`, 'success');
        }
      } else {
        // Modest capped XP for regular brain play (max 2x/day via unique daily slot keys)
        const todayRegular = nextScores.filter(
          (s) => s.playedAt.startsWith(todayKey) && !s.isDailyChallenge
        ).length;
        if (todayRegular <= 2) {
          await awardXpOnce(
            `brain-practice:${todayKey}:${todayRegular}`,
            `Brain Game warm-up (${input.gameId})`,
            5,
            5
          );
        }
      }
      await evaluateAchievements({ brainScores: nextScores });
    },
    [brainGameScores, awardXpOnce, notify, settings.xpConfig?.brainChallenge, getDialogue, evaluateAchievements]
  );

  const saveWorkspaceLayout = useCallback(async (widgets: WorkspaceWidgetConfig[]) => {
    const next: WorkspaceLayoutRecord = {
      id: 'workspace_primary',
      widgets,
      updatedAt: new Date().toISOString(),
    };
    await putRecord('workspaceLayouts', next);
    setWorkspaceLayout(next);
  }, []);

  const exportBackup = useCallback(async () => {
    return exportDatabaseSnapshot();
  }, []);

  const importBackup = useCallback(
    async (raw: unknown): Promise<{ ok: boolean; error?: string }> => {
      const check = validateBackupPayload(raw);
      if (!check.valid || !check.data) {
        return { ok: false, error: check.error ?? 'Invalid backup payload.' };
      }
      await restoreDatabaseSnapshot(check.data);
      await loadAllStores();
      return { ok: true };
    },
    [loadAllStores]
  );

  const resetApplication = useCallback(async () => {
    await wipeEntireDatabase();
    await loadAllStores();
    notify('Application Reset', 'All local browser data has been cleared and reset.', 'info');
  }, [loadAllStores, notify]);

  const triggerExitPrompt = useCallback(() => {
    setLeaveGuardState({
      open: true,
      mode: 'exit-break',
      destinationLabel: 'Take a mindful break or wrap up today’s study session',
    });
  }, []);

  const openExternalWithGuard = useCallback((url: string, label: string) => {
    setLeaveGuardState({
      open: true,
      mode: 'external-link',
      destinationLabel: label,
      externalUrl: url,
    });
  }, []);

  const confirmLeaveGuard = useCallback(() => {
    const targetUrl = leaveGuardState.externalUrl;
    const mode = leaveGuardState.mode;
    setLeaveGuardState({ open: false, mode: 'exit-break' });
    if (mode === 'external-link' && targetUrl) {
      // Open cleanly in a new tab using temporary anchor click (avoiding window.open warnings)
      const a = document.createElement('a');
      a.href = targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      notify('Session Paused Safely', 'Your progress is saved locally in this browser. Come back anytime!', 'info');
    }
  }, [leaveGuardState, notify]);

  const cancelLeaveGuard = useCallback(() => {
    setLeaveGuardState({ open: false, mode: 'exit-break' });
  }, []);

  const formatDateLabel = useCallback(
    (dateKey: string) => {
      if (!dateKey) return '';
      const clean = dateKey.slice(0, 10);
      const [y, m, d] = clean.split('-').map(Number);
      if (!y || !m || !d) return dateKey;
      if (settings.dateFormat === 'YYYY-MM-DD') return clean;
      if (settings.dateFormat === 'DD/MM/YYYY') {
        return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
      }
      const dt = new Date(y, m - 1, d);
      return dt.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    },
    [settings.dateFormat]
  );

  const formatTimeLabel = useCallback(
    (hhmm: string) => {
      const [hRaw, mRaw] = hhmm.split(':').map(Number);
      if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return hhmm;
      if (settings.timeFormat === '24h') {
        return `${String(hRaw).padStart(2, '0')}:${String(mRaw).padStart(2, '0')}`;
      }
      const period = hRaw >= 12 ? 'PM' : 'AM';
      const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
      return `${h12}:${String(mRaw).padStart(2, '0')} ${period}`;
    },
    [settings.timeFormat]
  );

  const value: StudyContextValue = {
    loading,
    dbError,
    activeRoute,
    setActiveRoute,
    extraTab,
    setExtraTab,
    profile,
    settings,
    subjects,
    chapters,
    notebooks,
    notes,
    tasks,
    subtasks,
    examinations,
    questions,
    mockTests,
    flashcardDecks,
    flashcards,
    revisionHistory,
    revisionPlans,
    timetable,
    focusSessions,
    habits,
    achievements,
    xpHistory,
    brainGameScores,
    seasons,
    currentSeason,
    rankHistory,
    friends,
    friendRequests,
    readingBooks,
    mindMaps,
    reflections,
    formulas,
    expenses,
    projects,
    homeworkItems,
    marksRecords,
    bellPeriods,
    ideaBoard,
    workspaceLayout,
    uploadedDocuments,
    doubtPrompts,
    quickItems,
    notifications,
    unreadNotificationCount: notifications.filter((n) => !n.read).length,
    notificationPermission,
    storagePersisted,
    audioUnlocked,
    totalXp: lifetimeXp,
    lifetimeXp,
    seasonalXp,
    rankPoints,
    xpEarnedToday,
    xpDailyCap,
    rankInfo,
    levelInfo,
    streakDays,
    recentLevelUpLabel,
    dismissLevelUpBanner,
    toasts,
    notify,
    dismissToast,
    confirmState,
    requestConfirm,
    closeConfirm,
    quickCaptureOpen: toolboxOpen,
    setQuickCaptureOpen: setToolboxOpen,
    toolboxOpen,
    setToolboxOpen,
    commandPaletteOpen,
    setCommandPaletteOpen,
    browserAccessOpen,
    setBrowserAccessOpen,
    leaveGuardState,
    hasActiveStudySession,
    setHasActiveStudySession,
    triggerExitPrompt,
    openExternalWithGuard,
    confirmLeaveGuard,
    cancelLeaveGuard,
    getDialogue,
    playGentleChime,
    requestStoragePersistence,
    toggleFavouriteTool,
    trackRecentTool,
    updateProfile,
    updateSettings,
    upsertRecord,
    removeRecord,
    awardXpOnce,
    toggleTaskComplete,
    snoozeTaskReminder,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
    requestBrowserNotifications,
    toggleChapterBattle,
    recordFocusSession,
    recordFlashcardReview,
    recordBrainGameScore,
    saveWorkspaceLayout,
    exportBackup,
    importBackup,
    resetApplication,
    formatDateLabel,
    formatTimeLabel,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
};

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used inside StudyProvider');
  return ctx;
}
