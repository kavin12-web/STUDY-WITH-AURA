import React, { useMemo } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  GraduationCap,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ModuleIconBadge } from '../components/ModuleIconBadge';
import {
  diffDaysBetweenKeys,
  findFreeSlotsForDay,
  generateSmartBriefing,
  getGreetingByHour,
  toDateKey,
} from '../utils/studyLogic';

export const DailyBriefingModule: React.FC = () => {
  const {
    profile,
    tasks,
    subjects,
    chapters,
    examinations,
    flashcards,
    revisionPlans,
    focusSessions,
    timetable,
    streakDays,
    setActiveRoute,
    getDialogue,
    formatDateLabel,
  } = useStudy();

  const todayKey = toDateKey();
  const focusMinutesToday = useMemo(
    () =>
      focusSessions
        .filter((s) => s.completedAt.startsWith(todayKey))
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [focusSessions, todayKey]
  );

  const briefingLines = useMemo(
    () =>
      generateSmartBriefing({
        tasks,
        subjects,
        chapters,
        examinations,
        flashcards,
        focusMinutesToday,
        dailyGoalMinutes: profile.dailyStudyGoalMinutes,
        todayKey,
      }),
    [
      tasks,
      subjects,
      chapters,
      examinations,
      flashcards,
      focusMinutesToday,
      profile.dailyStudyGoalMinutes,
      todayKey,
    ]
  );

  const overdueTasks = useMemo(
    () => tasks.filter((t) => !t.completed && t.dueDate < todayKey),
    [tasks, todayKey]
  );
  const dueRevisions = useMemo(
    () => revisionPlans.filter((r) => r.nextRevisionDate <= todayKey),
    [revisionPlans, todayKey]
  );
  const dueFlashcards = useMemo(
    () => flashcards.filter((c) => c.nextReviewDate <= todayKey),
    [flashcards, todayKey]
  );
  const upcomingExams = useMemo(
    () =>
      examinations
        .filter((e) => e.examDate >= todayKey)
        .sort((a, b) => a.examDate.localeCompare(b.examDate))
        .slice(0, 3),
    [examinations, todayKey]
  );

  const weekdayName = (['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const)[
    new Date().getDay()
  ];
  const freeWindows = useMemo(
    () => findFreeSlotsForDay(timetable, weekdayName, '07:00', '21:30', 30).slice(0, 4),
    [timetable, weekdayName]
  );

  const remainingGoalMinutes = Math.max(0, profile.dailyStudyGoalMinutes - focusMinutesToday);
  const recommendedBlocks = Math.ceil(
    remainingGoalMinutes / Math.max(15, profile.preferredSessionMinutes || 25)
  );

  const greeting = getGreetingByHour(new Date().getHours(), profile.customGreeting);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ModuleIconBadge route="daily-briefing" size="lg" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Daily Study Briefing</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {greeting}, {profile.name} · Generated strictly from your real saved schedule & tasks.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveRoute('focus-zone')}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <Clock className="h-4 w-4" />
          Begin {profile.preferredSessionMinutes || 25}m Focus Block
        </button>
      </div>

      {/* Motivational Opening Card */}
      <div
        className="rounded-2xl border p-6"
        style={{
          backgroundColor: 'var(--accent-light-sage)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
          <Sun className="h-4 w-4" />
          Today’s Study Note
        </div>
        <p className="mt-2 text-lg font-extrabold tracking-tight">{getDialogue('focus')}</p>
        <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
          Current streak: {streakDays} day{streakDays === 1 ? '' : 's'} · Remaining today to hit {profile.dailyStudyGoalMinutes}m goal:{' '}
          <strong>{remainingGoalMinutes} minutes</strong> ({recommendedBlocks} focus block{recommendedBlocks === 1 ? '' : 's'}).
        </p>
      </div>

      {/* Focus On Today Priorities */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="aura-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-700" />
              Focus On Today
            </h2>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Live Priorities
            </span>
          </div>
          <div className="space-y-2.5">
            {briefingLines.map((line, idx) => (
              <div
                key={idx}
                className="rounded-xl border px-3.5 py-2.5 text-sm"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                {line}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
            <button
              type="button"
              onClick={() => setActiveRoute('task-manager')}
              className="rounded-xl border p-2.5 hover:bg-black/5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="text-lg font-extrabold tabular-nums">{overdueTasks.length}</div>
              <div style={{ color: 'var(--text-secondary)' }}>Overdue Tasks</div>
            </button>
            <button
              type="button"
              onClick={() => setActiveRoute('revision-planner')}
              className="rounded-xl border p-2.5 hover:bg-black/5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="text-lg font-extrabold tabular-nums">{dueRevisions.length}</div>
              <div style={{ color: 'var(--text-secondary)' }}>Chapters Due</div>
            </button>
            <button
              type="button"
              onClick={() => setActiveRoute('memory-lab')}
              className="rounded-xl border p-2.5 hover:bg-black/5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="text-lg font-extrabold tabular-nums">{dueFlashcards.length}</div>
              <div style={{ color: 'var(--text-secondary)' }}>Flashcards Due</div>
            </button>
          </div>
        </section>

        {/* Free Time Recommendations & Upcoming Exams */}
        <section className="space-y-5">
          <div className="aura-card rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-emerald-700" />
                Recommended Study Windows ({weekdayName})
              </h2>
              <button
                type="button"
                onClick={() => setActiveRoute('extra-studio')}
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-secondary)' }}
              >
                Open Day Planner
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {freeWindows.map((win, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)' }}
                >
                  <span className="font-mono-tabular font-bold">
                    {win.startTime} – {win.endTime}
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {win.durationMinutes} min open window
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="aura-card rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-amber-700" />
                Exam Countdown Radar
              </h2>
              <button
                type="button"
                onClick={() => setActiveRoute('exam-centre')}
                className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-secondary)' }}
              >
                Exam Centre <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            {upcomingExams.length === 0 ? (
              <p className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                No upcoming exams entered. Add an examination in Exam Centre to include countdowns here.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {upcomingExams.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between rounded-xl p-3 text-xs"
                    style={{ backgroundColor: 'var(--accent-peach)' }}
                  >
                    <div>
                      <div className="font-bold text-sm">{ex.title}</div>
                      <div className="opacity-80">{formatDateLabel(ex.examDate)}</div>
                    </div>
                    <div className="text-right font-mono-tabular">
                      <span className="text-base font-extrabold">
                        {diffDaysBetweenKeys(todayKey, ex.examDate)}d
                      </span>
                      <div className="opacity-75">remaining</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Quick Action Bar */}
      <div className="aura-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>Ready to execute today’s plan?</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveRoute('revision-planner')}
            className="rounded-xl border px-3.5 py-2 text-xs font-semibold hover:bg-black/5"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            Review Chapters
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('memory-lab')}
            className="rounded-xl border px-3.5 py-2 text-xs font-semibold hover:bg-black/5"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            Memory Lab Cards
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('focus-zone')}
            className="rounded-xl px-4 py-2 text-xs font-bold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Flame className="inline h-3.5 w-3.5 mr-1" />
            Launch Focus Timer
          </button>
        </div>
      </div>
    </div>
  );
};
