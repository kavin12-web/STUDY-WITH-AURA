import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Command,
  Gamepad2,
  GraduationCap,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ModuleIconBadge } from '../components/ModuleIconBadge';
import { RankEmblem } from '../components/RankEmblem';
import {
  calculateChapterProgressPercent,
  diffDaysBetweenKeys,
  findFreeSlotsForDay,
  toDateKey,
} from '../utils/studyLogic';

export const CommandCentreModule: React.FC = () => {
  const {
    tasks,
    toggleTaskComplete,
    examinations,
    revisionPlans,
    flashcards,
    focusSessions,
    timetable,
    subjects,
    chapters,
    notifications,
    unreadNotificationCount,
    profile,
    rankInfo,
    lifetimeXp,
    streakDays,
    setActiveRoute,
    setToolboxOpen,
    formatDateLabel,
  } = useStudy();

  const todayKey = toDateKey();
  const focusToday = useMemo(
    () =>
      focusSessions
        .filter((s) => s.completedAt.startsWith(todayKey))
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [focusSessions, todayKey]
  );

  const overdueTasks = useMemo(
    () => tasks.filter((t) => !t.completed && t.dueDate < todayKey),
    [tasks, todayKey]
  );
  const dueTodayTasks = useMemo(
    () => tasks.filter((t) => !t.completed && t.dueDate === todayKey),
    [tasks, todayKey]
  );
  const dueFlashcards = useMemo(
    () => flashcards.filter((c) => c.nextReviewDate <= todayKey),
    [flashcards, todayKey]
  );
  const dueRevisions = useMemo(
    () => revisionPlans.filter((r) => r.nextRevisionDate <= todayKey),
    [revisionPlans, todayKey]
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
  const freeSlots = useMemo(
    () => findFreeSlotsForDay(timetable, weekdayName, '07:00', '21:30', 30).slice(0, 3),
    [timetable, weekdayName]
  );

  const goalPct = Math.min(
    100,
    Math.round((focusToday / Math.max(1, profile.dailyStudyGoalMinutes)) * 100)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ModuleIconBadge route="command-centre" size="lg" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Aura Command Centre</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Unified overview of pending work, exam timelines, revision queues, and live study tools.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setToolboxOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold hover:bg-black/5"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <Command className="h-3.5 w-3.5" />
            Open Toolbox
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('focus-zone')}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Clock className="h-3.5 w-3.5" />
            Start Study Block
          </button>
        </div>
      </div>

      {/* Top Unified KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="aura-card rounded-2xl p-4">
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Daily Focus Goal
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold tabular-nums">
              {focusToday}m / {profile.dailyStudyGoalMinutes}m
            </span>
            <span className="text-xs font-bold">{goalPct}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-black/10 overflow-hidden">
            <div className="h-full rounded-full bg-emerald-800" style={{ width: `${goalPct}%` }} />
          </div>
        </div>

        <div className="aura-card rounded-2xl p-4">
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Action Queue
          </div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums">
            {overdueTasks.length + dueTodayTasks.length} Tasks
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {overdueTasks.length} overdue · {dueTodayTasks.length} due today
          </p>
        </div>

        <div className="aura-card rounded-2xl p-4">
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Revision Queue
          </div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums">
            {dueFlashcards.length + dueRevisions.length} Due
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {dueFlashcards.length} flashcards · {dueRevisions.length} chapters
          </p>
        </div>

        <div className="aura-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Aura Standing
            </div>
            <div className="mt-1 text-lg font-extrabold">{rankInfo.fullLabel}</div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {lifetimeXp} XP · {streakDays}d streak
            </p>
          </div>
          <RankEmblem tier={rankInfo.tier} size="md" />
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Tasks + Notifications */}
        <div className="lg:col-span-2 space-y-5">
          <div className="aura-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                Immediate Tasks
              </h2>
              <button
                type="button"
                onClick={() => setActiveRoute('task-manager')}
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-secondary)' }}
              >
                Open Task Manager
              </button>
            </div>
            {overdueTasks.length + dueTodayTasks.length === 0 ? (
              <p className="mt-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Zero overdue or due-today tasks. Great posture!
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {[...overdueTasks, ...dueTodayTasks].slice(0, 6).map((t) => (
                  <label
                    key={t.id}
                    className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={t.completed}
                        onChange={() => void toggleTaskComplete(t.id)}
                        className="h-4 w-4 accent-emerald-800"
                      />
                      <span className="truncate text-sm font-medium">{t.title}</span>
                    </div>
                    <span
                      className="text-[11px] font-semibold shrink-0"
                      style={{ color: t.dueDate < todayKey ? '#B91C1C' : 'var(--text-secondary)' }}
                    >
                      {t.dueDate < todayKey ? `Overdue (${formatDateLabel(t.dueDate)})` : 'Due Today'}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="aura-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-emerald-700" />
                Syllabus Completion Snapshot
              </h2>
              <button
                type="button"
                onClick={() => setActiveRoute('study-space')}
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-secondary)' }}
              >
                Study Space
              </button>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {subjects.map((s) => {
                const sc = chapters.filter((c) => c.subjectId === s.id);
                const pct =
                  sc.length > 0
                    ? Math.round(
                        sc.reduce((sum, c) => sum + calculateChapterProgressPercent(c), 0) /
                          sc.length
                      )
                    : 0;
                return (
                  <div
                    key={s.id}
                    className="rounded-xl border p-3"
                    style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <div className="flex justify-between text-xs font-bold">
                      <span>{s.name}</span>
                      <span className="tabular-nums">{pct}%</span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-black/10 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: s.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Exams, Free Slots, Alerts, Quick Launch */}
        <div className="space-y-5">
          <div className="aura-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-amber-700" />
                Upcoming Exams
              </h2>
              <button
                type="button"
                onClick={() => setActiveRoute('exam-centre')}
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-secondary)' }}
              >
                View All
              </button>
            </div>
            {upcomingExams.length === 0 ? (
              <p className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                No upcoming exams logged yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {upcomingExams.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-xl p-3 text-xs"
                    style={{ backgroundColor: 'var(--accent-peach)' }}
                  >
                    <div className="flex justify-between font-bold">
                      <span className="truncate">{ex.title}</span>
                      <span className="tabular-nums">{diffDaysBetweenKeys(todayKey, ex.examDate)}d</span>
                    </div>
                    <div className="mt-0.5 opacity-80">{formatDateLabel(ex.examDate)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="aura-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-emerald-700" />
                Free Windows Today ({weekdayName})
              </h2>
              <button
                type="button"
                onClick={() => setActiveRoute('timetable')}
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-secondary)' }}
              >
                Timetable
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {freeSlots.map((slot, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                >
                  <span className="font-mono-tabular font-semibold">
                    {slot.startTime} – {slot.endTime}
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>{slot.durationMinutes}m open</span>
                </div>
              ))}
            </div>
          </div>

          <div className="aura-card rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold flex items-center gap-2">
                <Bell className="h-4 w-4" /> Alerts ({unreadNotificationCount})
              </span>
              <button
                type="button"
                onClick={() => setActiveRoute('brain-games')}
                className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                style={{ color: 'var(--accent-primary)' }}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                Brain Warm-Up
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            {notifications.slice(0, 2).map((n) => (
              <div
                key={n.id}
                className="rounded-xl p-2.5 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)' }}
              >
                <div className="font-semibold">{n.title}</div>
                <div className="truncate opacity-75">{n.message}</div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setActiveRoute('daily-briefing')}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <span className="flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5" /> Open Daily Briefing
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
