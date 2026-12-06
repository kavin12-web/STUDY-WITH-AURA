export type ThemeId =
  | 'aura-sage'
  | 'forest-classic'
  | 'warm-ivory'
  | 'lavender-mist'
  | 'ocean-calm'
  | 'sunset-sand'
  | 'dark-forest'
  // Legacy theme aliases kept for safe migration
  | 'sage-garden'
  | 'warm-cream'
  | 'soft-lavender'
  | 'ocean-breeze'
  | 'minimal-light';

export type NavRoute =
  | 'dashboard'
  | 'command-centre'
  | 'daily-briefing'
  | 'study-space'
  | 'focus-zone'
  | 'exam-centre'
  | 'memory-lab'
  | 'timetable'
  | 'revision-planner'
  | 'task-manager'
  | 'student-tools'
  | 'workspace'
  | 'extra-studio'
  | 'brain-games'
  | 'achievements'
  | 'aura-world'
  | 'progress-centre'
  | 'aura-connect'
  | 'feedback'
  | 'doubt-bridge'
  | 'settings';

export type ExtraStudioTab =
  | 'smart-day-planner'
  | 'daily-reflection'
  | 'digital-locker'
  | 'document-corner'
  | 'formula-vault'
  | 'project-manager'
  | 'homework-inbox'
  | 'school-bell'
  | 'marks-tracker'
  | 'reading-tracker'
  | 'expense-tracker'
  | 'knowledge-graph'
  | 'weak-topics'
  | 'mind-maps'
  | 'quiz-arena';

export type ProfileVisibility = 'public' | 'friends' | 'private';

export interface StudentProfile {
  id: string;
  auraUid?: string;
  name: string;
  initials: string;
  avatarDataUrl?: string;
  grade: string;
  schoolName: string;
  bio?: string;
  preferredLanguage: string;
  learningPreferences: string;
  dailyStudyGoalMinutes: number;
  preferredSessionMinutes: number;
  customGreeting?: string;
  featuredBadges?: string[];
  profileVisibility?: ProfileVisibility;
  shareWeeklyStats?: boolean;
  updatedAt: string;
}

export interface Subject {
  id: string;
  name: string;
  color: string;
  code?: string;
  targetHoursPerWeek: number;
  createdAt: string;
}

export interface Chapter {
  id: string;
  subjectId: string;
  title: string;
  battleRead: boolean;
  battleUnderstand: boolean;
  battlePractise: boolean;
  battleRevise: boolean;
  notesSummary?: string;
  createdAt: string;
}

export interface Notebook {
  id: string;
  title: string;
  subjectId: string;
  description?: string;
  createdAt: string;
}

export interface StudyNote {
  id: string;
  notebookId: string;
  subjectId: string;
  chapterId?: string;
  title: string;
  htmlContent: string;
  plainText: string;
  tags: string[];
  pinned: boolean;
  favourite: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';
export type TaskCategory =
  | 'Homework'
  | 'Assignment'
  | 'Project'
  | 'Revision'
  | 'Exam'
  | 'Reading'
  | 'Personal'
  | 'Other';
export type TaskRecurrence = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'custom';
export type TaskKanbanStatus = 'todo' | 'in-progress' | 'completed';
export type ReminderPreset = 'at-due' | '5m' | '15m' | '30m' | '1h' | '1d' | 'custom';

export interface TaskReminder {
  id: string;
  preset: ReminderPreset;
  triggerAt: string;
  deliveredAt?: string | null;
  snoozedUntil?: string | null;
}

export interface TaskNotificationLog {
  id: string;
  message: string;
  triggeredAt: string;
  action: 'delivered' | 'snoozed';
}

export interface StudyTask {
  id: string;
  title: string;
  description?: string;
  notes?: string;
  subjectId?: string;
  category: TaskCategory;
  priority: TaskPriority;
  status?: TaskKanbanStatus;
  dueDate: string;
  dueTime?: string;
  recurrence: TaskRecurrence;
  recurrenceIntervalDays?: number;
  important?: boolean;
  myDay?: boolean;
  myDayDate?: string;
  sortOrder?: number;
  reminders?: TaskReminder[];
  notificationHistory?: TaskNotificationLog[];
  completed: boolean;
  completedAt?: string | null;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  taskId?: string;
  reminderId?: string;
  title: string;
  message: string;
  kind: 'reminder' | 'overdue' | 'briefing' | 'system' | 'achievement' | 'rank';
  read: boolean;
  createdAt: string;
}

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export interface Examination {
  id: string;
  title: string;
  examDate: string;
  examTime?: string;
  subjectIds: string[];
  venue?: string;
  notes?: string;
  createdAt: string;
}

export type QuestionMarks = 1 | 2 | 3 | 5;
export type QuestionType = 'mcq' | 'short' | 'long';

export interface BankQuestion {
  id: string;
  subjectId: string;
  chapterId?: string;
  prompt: string;
  type: QuestionType;
  marks: QuestionMarks;
  options?: string[];
  correctOptionIndex?: number;
  answerText: string;
  explanation?: string;
  important: boolean;
  createdAt: string;
}

export interface MockTestAttempt {
  id: string;
  examId?: string;
  title: string;
  subjectId?: string;
  questionIds: string[];
  answers: Record<string, number | string>;
  manualMarks: Record<string, number>;
  flaggedIds: string[];
  totalMarks: number;
  earnedMarks: number;
  durationSeconds: number;
  mode: 'exam' | 'quiz';
  completedAt: string;
}

export interface FlashcardDeck {
  id: string;
  title: string;
  subjectId: string;
  chapterId?: string;
  dailyGoal: number;
  createdAt: string;
}

export interface Flashcard {
  id: string;
  deckId: string;
  subjectId: string;
  chapterId?: string;
  front: string;
  back: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  nextReviewDate: string;
  lastReviewedAt?: string | null;
  createdAt: string;
}

export interface RevisionHistoryEntry {
  id: string;
  cardId: string;
  deckId: string;
  outcome: 'remember' | 'practice';
  reviewedAt: string;
}

export interface RevisionPlanItem {
  id: string;
  subjectId: string;
  chapterId?: string;
  topicTitle: string;
  examId?: string;
  lastRevisedDate?: string;
  nextRevisionDate: string;
  intervalDays: number;
  confidence: 1 | 2 | 3 | 4 | 5;
  notes?: string;
  revisionCount: number;
  createdAt: string;
}

export type Weekday =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type PeriodKind = 'School' | 'Tuition' | 'Study' | 'Break';

export interface TimetablePeriod {
  id: string;
  day: Weekday;
  startTime: string;
  endTime: string;
  subjectId?: string;
  title: string;
  kind: PeriodKind;
  notes?: string;
}

export interface FocusSession {
  id: string;
  subjectId?: string;
  mode: 'pomodoro' | 'custom' | 'stopwatch';
  durationMinutes: number;
  distractions: number;
  diaryStudied?: string;
  diaryCompleted?: string;
  diaryDifficult?: string;
  diaryContinue?: string;
  completedAt: string;
}

export interface StudyHabit {
  id: string;
  title: string;
  frequency: 'daily' | 'weekly';
  completedDates: string[];
  plantStage: number;
  createdAt: string;
}

export interface AchievementRecord {
  id: string;
  unlockedAt: string;
}

export type AchievementCategory =
  | 'Focus'
  | 'Consistency'
  | 'Tasks'
  | 'Exams'
  | 'Revision'
  | 'Brain Games'
  | 'Study Time'
  | 'Goals'
  | 'Learning'
  | 'Special';

export type AchievementRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';

export interface XpHistoryEntry {
  id: string;
  sourceKey: string;
  reason: string;
  amount: number;
  rankPointsDelta?: number;
  seasonId?: string;
  earnedAt: string;
}

export type AuraRankTier =
  | 'BRONZE'
  | 'SILVER'
  | 'GOLD'
  | 'PLATINUM'
  | 'DIAMOND'
  | 'HEROIC'
  | 'MASTER'
  | 'GRAND MASTER';

export type AuraRankDivision = 'I' | 'II' | 'III';

export interface RankHistoryEntry {
  id: string;
  tier: AuraRankTier;
  division: AuraRankDivision;
  rankPoints: number;
  seasonId: string;
  achievedAt: string;
}

export interface SeasonRecord {
  id: string;
  seasonNumber: number;
  title: string;
  startDate: string;
  endDate: string;
  seasonalXp: number;
  rankPoints: number;
  peakRankLabel: string;
  completed: boolean;
}

export type BrainGameId =
  | 'number-ninja'
  | 'memory-match'
  | 'word-wizard'
  | 'pattern-master'
  | 'math-sprint'
  | 'spot-difference'
  | 'sudoku'
  | 'word-search'
  | 'sequence-memory'
  | 'odd-one-out'
  | 'logic-detective'
  | 'spatial-puzzle'
  | 'reaction-rush'
  | 'quick-recall'
  | 'chess-puzzles';

export type BrainGameDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Expert';

export interface BrainGameScoreRecord {
  id: string;
  gameId: BrainGameId;
  difficulty: BrainGameDifficulty;
  score: number;
  correctCount: number;
  incorrectCount: number;
  durationSeconds: number;
  isDailyChallenge: boolean;
  playedAt: string;
}

export interface ReadingBook {
  id: string;
  title: string;
  author: string;
  subjectId?: string;
  totalPages: number;
  pagesCompleted: number;
  status: 'To Read' | 'Reading' | 'Completed';
  notes: string;
  updatedAt: string;
}

export interface MindMapNode {
  id: string;
  label: string;
  x: number;
  y: number;
  color: string;
}

export interface MindMapEdge {
  id: string;
  from: string;
  to: string;
}

export interface MindMapDocument {
  id: string;
  title: string;
  subjectId?: string;
  nodes: MindMapNode[];
  edges: MindMapEdge[];
  updatedAt: string;
}

export interface DailyReflection {
  id: string;
  date: string;
  wentWell: string;
  learned: string;
  difficult: string;
  improve: string;
  tomorrowGoals: string;
  updatedAt: string;
}

export interface FormulaRecord {
  id: string;
  subjectId?: string;
  title: string;
  expression: string;
  variables?: string;
  notes?: string;
  favourite?: boolean;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  category: 'Books' | 'Stationery' | 'Transport' | 'Snacks' | 'Courses' | 'Other';
  amount: number;
  date: string;
  notes?: string;
  createdAt: string;
}

export interface ProjectStep {
  id: string;
  title: string;
  completed: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  subjectId?: string;
  dueDate: string;
  status: 'Planning' | 'Active' | 'Review' | 'Completed';
  steps: ProjectStep[];
  notes?: string;
  createdAt: string;
}

export interface HomeworkInboxItem {
  id: string;
  subjectId?: string;
  title: string;
  assignedDate: string;
  dueDate: string;
  status: 'New' | 'In Progress' | 'Submitted';
  notes?: string;
  createdAt: string;
}

export interface MarksRecord {
  id: string;
  subjectId?: string;
  assessmentName: string;
  scoredMarks: number;
  maxMarks: number;
  date: string;
  notes?: string;
  createdAt: string;
}

export interface BellPeriod {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  kind: 'Class' | 'Break' | 'Lunch' | 'Study';
}

export type IdeaStatus = 'Suggested' | 'Under Review' | 'Planned' | 'In Development' | 'Released';

export interface FeedbackIdeaItem {
  id: string;
  title: string;
  description: string;
  category: 'Feature' | 'Bug' | 'Improvement';
  status: IdeaStatus;
  createdAt: string;
}

export interface FriendConnection {
  id: string;
  auraUid: string;
  displayName: string;
  grade: string;
  rankLabel: string;
  level: number;
  lifetimeXp: number;
  weeklyMinutes: number;
  featuredBadges: string[];
  bio?: string;
  blocked?: boolean;
  addedAt: string;
}

export interface FriendRequestRecord {
  id: string;
  direction: 'outgoing' | 'incoming';
  targetUid: string;
  targetName: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export type WorkspaceWidgetType =
  | 'clock'
  | 'calendar'
  | 'sticky-notes'
  | 'focus-timer'
  | 'quick-notebook'
  | 'daily-goals'
  | 'subject-progress'
  | 'quote'
  | 'stats'
  | 'quick-tasks';

export interface WorkspaceWidgetConfig {
  id: string;
  type: WorkspaceWidgetType;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  data?: Record<string, string>;
}

export interface WorkspaceLayoutRecord {
  id: string;
  widgets: WorkspaceWidgetConfig[];
  updatedAt: string;
}

export interface DashboardWidgetPref {
  id: string;
  label: string;
  visible: boolean;
  order: number;
  span?: 1 | 2;
}

export type NotificationLanguage = 'en' | 'tanglish';
export type NotificationStyle = 'normal' | 'fun' | 'motivational';

export interface XpRewardsConfig {
  task: number;
  focus: number;
  revision: number;
  dailyGoal: number;
  mockTest: number;
  brainChallenge: number;
  chapterMastery: number;
  dailyCap: number;
}

export interface AppSettingsRecord {
  id: string;
  theme: ThemeId;
  accentOverride?: string;
  sidebarCompact: boolean;
  spacingDensity?: 'comfortable' | 'compact';
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  notificationLanguage?: NotificationLanguage;
  notificationStyle?: NotificationStyle;
  leaveConfirmMode?: 'active-only' | 'always' | 'off';
  googleFeedbackFormUrl?: string;
  favouriteTools?: string[];
  recentTools?: string[];
  xpConfig?: XpRewardsConfig;
  dateFormat: 'MMM DD, YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';
  timeFormat: '12h' | '24h';
  dashboardWidgets: DashboardWidgetPref[];
  visibleStats: {
    focusToday: boolean;
    completedTasks: boolean;
    pendingTasks: boolean;
    streak: boolean;
  };
}

export interface UploadedDocument {
  id: string;
  subjectId?: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  folder?: 'Notes' | 'Certificates' | 'Projects' | 'Past Papers' | 'Other';
  notes?: string;
  uploadedAt: string;
}

export type DoubtExplanationStyle =
  | 'Explain Simply'
  | 'Explain Step by Step'
  | "Explain Like I'm 10"
  | 'Tanglish Explanation'
  | 'Simple English'
  | 'Exam-Ready Answer'
  | 'Give Real-Life Examples'
  | 'Conceptual Explanation'
  | 'Hint Mode'
  | 'Practice Questions';

export interface DoubtPromptRecord {
  id: string;
  title: string;
  doubt: string;
  subjectName: string;
  grade: string;
  chapterName?: string;
  style: DoubtExplanationStyle;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  generatedPrompt: string;
  createdAt: string;
}

export interface QuickReminder {
  id: string;
  kind: 'reminder' | 'idea';
  text: string;
  createdAt: string;
}

export interface FullStudyDatabaseExport {
  version: number;
  exportedAt: string;
  stores: {
    profile: StudentProfile[];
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
    revisionPlans?: RevisionPlanItem[];
    timetable: TimetablePeriod[];
    focusSessions: FocusSession[];
    habits: StudyHabit[];
    achievements: AchievementRecord[];
    xpHistory: XpHistoryEntry[];
    brainGameScores?: BrainGameScoreRecord[];
    seasons?: SeasonRecord[];
    rankHistory?: RankHistoryEntry[];
    friends?: FriendConnection[];
    friendRequests?: FriendRequestRecord[];
    readingBooks: ReadingBook[];
    mindMaps: MindMapDocument[];
    reflections: DailyReflection[];
    formulas?: FormulaRecord[];
    expenses?: ExpenseRecord[];
    projects?: ProjectItem[];
    homeworkItems?: HomeworkInboxItem[];
    marksRecords?: MarksRecord[];
    bellPeriods?: BellPeriod[];
    ideaBoard?: FeedbackIdeaItem[];
    workspaceLayouts: WorkspaceLayoutRecord[];
    settings: AppSettingsRecord[];
    uploadedDocuments: UploadedDocument[];
    doubtPrompts: DoubtPromptRecord[];
    quickItems: QuickReminder[];
    notifications?: AppNotification[];
  };
}
