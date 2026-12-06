import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Command,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  GraduationCap,
  ListChecks,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DEFAULT_DASHBOARD_WIDGETS, useStudy } from '../context/StudyContext';
import { RankEmblem } from '../components/RankEmblem';
import {
  addDaysToDateKey,
  calculateChapterProgressPercent,
  calculateStudyHealth,
  diffDaysBetweenKeys,
  generateSmartBriefing,
  getGreetingByHour,
  toDateKey,
} from '../utils/studyLogic';
import { getSeasonProgressStats } from '../utils/auraLogic';

const DAILY_QUOTES = [
  'Small focused sessions compound into mastery.',
  'Clarity comes from testing what you remember, not just rereading.',
  'Consistency beats intensity over every academic term.',
  'Every finished chapter reduces tomorrow’s exam stress.',
  'Protect your attention first; speed follows naturally.',
  'Break large goals into twenty-five minute steps.',
  'Your notebook is a conversation with your future self.',
];

export const DashboardModule: React.FC = () => {
  const {
    profile,
    updateProfile,
    settings,
    updateSettings,
    subjects,
    chapters,
    notes,
    tasks,
    examinations,
    flashcards,
    revisionHistory,
    revisionPlans,
    focusSessions,
    habits,
    achievements,
    brainGameScores,
    lifetimeXp,
    seasonalXp,
    xpEarnedToday,
    xpDailyCap,
    rankInfo,
    levelInfo,
    currentSeason,
    streakDays,
    setActiveRoute,
    setToolboxOpen,
    toggleTaskComplete,
    formatDateLabel,
    getDialogue,
    notify,
  } = useStudy();

  const [now, setNow] = useState(() => new Date());
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState(profile.name);
  const [editGrade, setEditGrade] = useState(profile.grade);
  const [editGoal, setEditGoal] = useState(String(profile.dailyStudyGoalMinutes));
  const [editGreeting, setEditGreeting] = useState(profile.customGreeting ?? '');
  const [profileErr, setProfileErr] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setEditName(profile.name);
    setEditGrade(profile.grade);
    setEditGoal(String(profile.dailyStudyGoalMinutes));
    setEditGreeting(profile.customGreeting ?? '');
  }, [profile]);

  const todayKey = toDateKey(now);

  const focusMinutesToday = useMemo(
    () =>
      focusSessions
        .filter((s) => s.completedAt.startsWith(todayKey))
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [focusSessions, todayKey]
  );

  const completedTasks = useMemo(() => tasks.filter((t) => t.completed), [tasks]);
  const pendingTasks = useMemo(() => tasks.filter((t) => !t.completed), [tasks]);
  const completedTasksToday = useMemo(
    () => completedTasks.filter((t) => t.completedAt?.startsWith(todayKey)).length,
    [completedTasks, todayKey]
  );
  const dueCardsReviewedToday = useMemo(
    () => revisionHistory.filter((r) => r.reviewedAt.startsWith(todayKey)).length,
    [revisionHistory, todayKey]
  );
  const dueRevisionCount = useMemo(
    () => revisionPlans.filter((r) => r.nextRevisionDate <= todayKey).length,
    [revisionPlans, todayKey]
  );

  const studyHealth = useMemo(
    () =>
      calculateStudyHealth({
        focusMinutesToday,
        dailyGoalMinutes: profile.dailyStudyGoalMinutes,
        completedTasksToday,
        pendingTasksCount: pendingTasks.length,
        dueCardsReviewedToday,
        streak: streakDays,
      }),
    [
      focusMinutesToday,
      profile.dailyStudyGoalMinutes,
      completedTasksToday,
      pendingTasks.length,
      dueCardsReviewedToday,
      streakDays,
    ]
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

  const upcomingExam = useMemo(() => {
    return examinations
      .filter((e) => e.examDate >= todayKey)
      .sort((a, b) => a.examDate.localeCompare(b.examDate))[0];
  }, [examinations, todayKey]);

  const weeklyChartData = useMemo(() => {
    const days: Array<{ label: string; minutes: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const key = addDaysToDateKey(todayKey, -i);
      const [y, m, d] = key.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const label = dt.toLocaleDateString('en-US', { weekday: 'short' });
      const minutes = focusSessions
        .filter((s) => s.completedAt.startsWith(key))
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      days.push({ label, minutes });
    }
    return days;
  }, [focusSessions, todayKey]);

  const subjectProgressList = useMemo(() => {
    return subjects.map((subj) => {
      const subjChapters = chapters.filter((c) => c.subjectId === subj.id);
      const percent =
        subjChapters.length > 0
          ? Math.round(
              subjChapters.reduce((sum, c) => sum + calculateChapterProgressPercent(c), 0) /
                subjChapters.length
            )
          : 0;
      return {
        subject: subj,
        chapterCount: subjChapters.length,
        percent,
      };
    });
  }, [subjects, chapters]);

  const recentNotes = useMemo(
    () =>
      notes
        .filter((n) => !n.deletedAt)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 4),
    [notes]
  );

  const todaysMissions = useMemo(
    () => pendingTasks.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5),
    [pendingTasks]
  );

  const seasonStats = useMemo(
    () => getSeasonProgressStats(currentSeason, todayKey),
    [currentSeason, todayKey]
  );

  const dailyQuote = DAILY_QUOTES[now.getDate() % DAILY_QUOTES.length];
  const greeting = getGreetingByHour(now.getHours(), profile.customGreeting);
  const styleLine = getDialogue('dailyGoals', now.getDate());

  const formattedClock = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: settings.timeFormat === '12h',
  });

  const orderedWidgets = useMemo(
    () => [...settings.dashboardWidgets].sort((a, b) => a.order - b.order),
    [settings.dashboardWidgets]
  );

  const moveWidget = async (id: string, dir: -1 | 1) => {
    const list = [...orderedWidgets];
    const idx = list.findIndex((w) => w.id === id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;
    [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
    const updated = list.map((w, i) => ({ ...w, order: i }));
    await updateSettings({ dashboardWidgets: updated });
  };

  const toggleWidgetVisibility = async (id: string) => {
    const updated = orderedWidgets.map((w) =>
      w.id === id ? { ...w, visible: !w.visible } : w
    );
    await updateSettings({ dashboardWidgets: updated });
  };

  const restoreDefaultLayout = async () => {
    await updateSettings({
      dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
      visibleStats: {
        focusToday: true,
        completedTasks: true,
        pendingTasks: true,
        streak: true,
      },
    });
    notify('Layout Restored', 'Aura Home widgets returned to default order.', 'info');
  };

  const saveProfileEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      setProfileErr('Student name cannot be empty.');
      return;
    }
    const goalNum = Number(editGoal);
    if (!Number.isFinite(goalNum) || goalNum < 10 || goalNum > 720) {
      setProfileErr('Daily study goal must be between 10 and 720 minutes.');
      return;
    }
    setProfileErr('');
    await updateProfile({
      name: editName.trim(),
      grade: editGrade.trim() || 'Student',
      dailyStudyGoalMinutes: Math.round(goalNum),
      customGreeting: editGreeting.trim(),
    });
    setEditingProfile(false);
    notify('Profile Updated', 'Your Aura greeting and daily goal are saved.', 'success');
  };

  const healthRadius = 42;
  const healthCircumference = 2 * Math.PI * healthRadius;
  const healthDashOffset = healthCircumference - (studyHealth / 100) * healthCircumference;

  const renderWidget = (widgetId: string) => {
    switch (widgetId) {
      case 'briefing':
        return (
          <section key="briefing" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div
              className="lg:col-span-2 rounded-2xl border p-6"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: 'var(--accent-light-sage)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold">Daily Briefing Summary</h2>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {styleLine}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveRoute('daily-briefing')}
                    className="rounded-xl border px-3 py-1.5 text-xs font-semibold hover:bg-black/5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    Full Briefing
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('focus-zone')}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Start Focus
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <ul className="mt-4 space-y-2">
                {briefingLines.map((line, i) => (
                  <li
                    key={i}
                    className="rounded-xl px-3.5 py-2.5 text-sm"
                    style={{ backgroundColor: 'var(--bg-canvas)' }}
                  >
                    {line}
                  </li>
                ))}
              </ul>

              <div
                className="mt-4 rounded-xl px-4 py-3 text-xs italic"
                style={{
                  backgroundColor: 'var(--accent-yellow)',
                  color: 'var(--text-primary)',
                }}
              >
                “{dailyQuote}”
              </div>
            </div>

            {/* Study Health Meter & Upcoming Exam */}
            <div
              className="flex flex-col justify-between rounded-2xl border p-6"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold">Study Health Meter</h2>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Target: {profile.dailyStudyGoalMinutes}m / day
                  </p>
                </div>
                <Target className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
              </div>

              <div className="my-4 flex items-center gap-5">
                <div className="relative h-24 w-24 shrink-0">
                  <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r={healthRadius}
                      fill="none"
                      stroke="var(--accent-light-sage)"
                      strokeWidth="9"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={healthRadius}
                      fill="none"
                      stroke="var(--accent-secondary)"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={healthCircumference}
                      strokeDashoffset={healthDashOffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono-tabular text-xl font-bold">{studyHealth}%</span>
                  </div>
                </div>
                <div className="space-y-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <p>
                    Focus today:{' '}
                    <strong className="font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
                      {focusMinutesToday}m
                    </strong>
                  </p>
                  <p>
                    Cards reviewed:{' '}
                    <strong className="font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
                      {dueCardsReviewedToday}
                    </strong>
                  </p>
                  <p>
                    Revisions due:{' '}
                    <strong className="font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
                      {dueRevisionCount}
                    </strong>
                  </p>
                </div>
              </div>

              {upcomingExam ? (
                <button
                  type="button"
                  onClick={() => setActiveRoute('exam-centre')}
                  className="w-full rounded-xl p-3 text-left transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-peach)' }}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Upcoming Examination</span>
                    <span className="font-mono-tabular">
                      {diffDaysBetweenKeys(todayKey, upcomingExam.examDate)}d left
                    </span>
                  </div>
                  <div className="mt-1 truncate text-sm font-bold">{upcomingExam.title}</div>
                  <div className="text-xs opacity-80">{formatDateLabel(upcomingExam.examDate)}</div>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveRoute('exam-centre')}
                  className="w-full rounded-xl border px-3 py-2.5 text-left text-xs font-medium hover:bg-black/5"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  No upcoming exams scheduled. Click to add one.
                </button>
              )}
            </div>
          </section>
        );

      case 'metrics': {
        const stats = [
          settings.visibleStats.focusToday && {
            label: 'Focus Time Today',
            value: `${focusMinutesToday} min`,
            sub: `${Math.min(100, Math.round((focusMinutesToday / Math.max(1, profile.dailyStudyGoalMinutes)) * 100))}% of daily goal`,
            icon: Clock,
            bg: 'var(--accent-light-sage)',
          },
          settings.visibleStats.completedTasks && {
            label: 'Completed Tasks',
            value: String(completedTasks.length),
            sub: `${completedTasksToday} completed today`,
            icon: CheckCircle2,
            bg: 'var(--bg-card)',
          },
          settings.visibleStats.pendingTasks && {
            label: 'Pending Tasks',
            value: String(pendingTasks.length),
            sub: `${dueRevisionCount} chapter revisions due`,
            icon: ListChecks,
            bg: 'var(--accent-peach)',
          },
          settings.visibleStats.streak && {
            label: 'Study Streak',
            value: `${streakDays} ${streakDays === 1 ? 'day' : 'days'}`,
            sub: `${habits.length} habits tracked`,
            icon: Flame,
            bg: 'var(--accent-yellow)',
          },
        ].filter(Boolean) as Array<{
          label: string;
          value: string;
          sub: string;
          icon: React.ComponentType<{ className?: string }>;
          bg: string;
        }>;

        if (stats.length === 0) return null;

        return (
          <section key="metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((st) => {
              const Icon = st.icon;
              return (
                <div
                  key={st.label}
                  className="rounded-2xl border p-5"
                  style={{
                    backgroundColor: st.bg,
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {st.label}
                    </span>
                    <Icon className="h-4 w-4 opacity-75" />
                  </div>
                  <div className="mt-2 font-mono-tabular text-2xl font-extrabold">{st.value}</div>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {st.sub}
                  </p>
                </div>
              );
            })}
          </section>
        );
      }

      case 'rank-season':
        return (
          <section
            key="rank-season"
            className="grid grid-cols-1 gap-4 lg:grid-cols-3"
          >
            <div
              className="lg:col-span-2 rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-4">
                <RankEmblem tier={rankInfo.tier} size="lg" />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Aura Rank · {currentSeason.title}
                  </div>
                  <div className="mt-0.5 text-xl font-extrabold tracking-tight">{rankInfo.fullLabel}</div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Level {levelInfo.name} · <strong className="font-mono-tabular">{lifetimeXp}</strong> Lifetime XP ·{' '}
                    <strong className="font-mono-tabular">{xpEarnedToday}/{xpDailyCap}</strong> XP today
                  </p>
                </div>
              </div>
              <div className="sm:min-w-[250px] space-y-1.5">
                <div className="flex justify-between gap-4 text-xs font-semibold">
                  <span>{rankInfo.rankPoints} RP</span>
                  <span>
                    {rankInfo.nextDivisionLabel
                      ? `${rankInfo.pointsToNext} RP to ${rankInfo.nextDivisionLabel}`
                      : 'Top Division'}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${rankInfo.progressPercent}%`, backgroundColor: rankInfo.color }}
                  />
                </div>
                <div className="flex items-center justify-between gap-4 pt-1">
                  <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {achievements.length}/100 Badges · {brainGameScores.length} Games
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('achievements')}
                    className="shrink-0 text-xs font-bold hover:underline"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    Trophy Room
                  </button>
                </div>
              </div>
            </div>

            <div
              className="rounded-2xl border p-5 flex flex-col justify-between"
              style={{
                backgroundColor: 'var(--bg-card-ivory)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  30-Day Season Cycle
                </span>
                <span className="font-mono-tabular text-xs font-bold">{seasonStats.daysRemaining}d left</span>
              </div>
              <div className="my-2">
                <div className="text-lg font-extrabold tabular-nums">{seasonalXp} Season XP</div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${seasonStats.percentComplete}%`,
                      backgroundColor: 'var(--accent-secondary)',
                    }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveRoute('aura-world')}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Explore Aura World
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRoute('brain-games')}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  Daily Brain Challenge
                </button>
              </div>
            </div>
          </section>
        );

      case 'weekly-chart':
        return (
          <section
            key="weekly-chart"
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">Weekly Study Overview</h2>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Logged focus minutes over the past 7 days
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute('progress-centre')}
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-secondary)' }}
              >
                Open Progress & Analytics
              </button>
            </div>
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChartData}>
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    domain={[0, (dataMax: number) => Math.max(30, dataMax)]}
                    tick={{ fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={36}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [`${Number(val ?? 0)} mins`, 'Focus Time']}
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-card)',
                    }}
                  />
                  <Bar dataKey="minutes" fill="#193D32" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        );

      case 'missions':
        return (
          <section key="missions" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div
              className="rounded-2xl border p-6"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Today’s Tasks & Deadlines</h2>
                <button
                  type="button"
                  onClick={() => setActiveRoute('task-manager')}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  Manage Tasks
                </button>
              </div>

              {todaysMissions.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed p-5 text-center">
                  <p className="text-sm font-medium">No pending tasks right now.</p>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('task-manager')}
                    className="mt-2 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Create First Task
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  {todaysMissions.map((task) => {
                    const subj = subjects.find((s) => s.id === task.subjectId);
                    return (
                      <div
                        key={task.id}
                        className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => toggleTaskComplete(task.id)}
                            className="h-4 w-4 accent-emerald-800"
                          />
                          <span className="truncate text-sm font-medium">{task.title}</span>
                        </label>
                        <div className="flex items-center gap-2 text-xs shrink-0" style={{ color: 'var(--text-secondary)' }}>
                          {subj && <span>{subj.name}</span>}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{formatDateLabel(task.dueDate)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div
              className="rounded-2xl border p-6"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <h2 className="text-base font-bold">Quick Studio Shortcuts</h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Launch core STUDY WITH AURA workflows in one tap
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveRoute('study-space')}
                  className="flex items-center gap-2.5 rounded-xl border p-3.5 text-left text-sm font-semibold hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-light-sage)', borderColor: 'var(--border-subtle)' }}
                >
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span>Study Space</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRoute('revision-planner')}
                  className="flex items-center gap-2.5 rounded-xl border p-3.5 text-left text-sm font-semibold hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-yellow)', borderColor: 'var(--border-subtle)' }}
                >
                  <CalendarClock className="h-4 w-4 shrink-0" />
                  <span>Revision Plan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRoute('brain-games')}
                  className="flex items-center gap-2.5 rounded-xl border p-3.5 text-left text-sm font-semibold hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-peach)', borderColor: 'var(--border-subtle)' }}
                >
                  <Gamepad2 className="h-4 w-4 shrink-0" />
                  <span>Brain Games</span>
                </button>
                <button
                  type="button"
                  onClick={() => setToolboxOpen(true)}
                  className="flex items-center gap-2.5 rounded-xl border p-3.5 text-left text-sm font-semibold hover:opacity-90"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <Command className="h-4 w-4 shrink-0" />
                  <span>Aura Toolbox</span>
                </button>
              </div>
            </div>
          </section>
        );

      case 'subjects':
        return (
          <section
            key="subjects"
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Subject-Wise Progress</h2>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Calculated from your real chapter syllabus completion
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute('exam-centre')}
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-secondary)' }}
              >
                Exam & Syllabus
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {subjectProgressList.map(({ subject, chapterCount, percent }) => (
                <div
                  key={subject.id}
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm truncate">{subject.name}</span>
                    <span className="font-mono-tabular text-xs font-bold">{percent}%</span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/10">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${percent}%`,
                        backgroundColor: subject.color || 'var(--accent-secondary)',
                      }}
                    />
                  </div>
                  <p className="mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {chapterCount} {chapterCount === 1 ? 'chapter' : 'chapters'} tracked
                  </p>
                </div>
              ))}
            </div>
          </section>
        );

      case 'recent-notes':
        return (
          <section
            key="recent-notes"
            className="rounded-2xl border p-6"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Recent Notes</h2>
              <button
                type="button"
                onClick={() => setActiveRoute('study-space')}
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-secondary)' }}
              >
                Open Study Space
              </button>
            </div>
            {recentNotes.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed p-5 text-center">
                <p className="text-sm">No notes created yet. Start your digital notebook in My Study Space.</p>
                <button
                  type="button"
                  onClick={() => setActiveRoute('study-space')}
                  className="mt-2 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Create Note
                </button>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {recentNotes.map((note) => {
                  const subj = subjects.find((s) => s.id === note.subjectId);
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => setActiveRoute('study-space')}
                      className="rounded-xl border p-4 text-left transition-colors hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="truncate text-sm font-bold">{note.title}</div>
                      <p className="mt-1 line-clamp-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {note.plainText || 'Empty note'}
                      </p>
                      <div className="mt-2.5 flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        <span>{subj?.name ?? 'General'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateLabel(note.updatedAt)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Editorial Greeting Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide" style={{ color: 'var(--text-secondary)' }}>
            {now.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}{' '}
            · <span className="font-mono-tabular">{formattedClock}</span>
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {greeting}, {profile.name}
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            YOUR STUDY LIFE. YOUR PROGRESS. YOUR UNIVERSE. · {profile.grade} · Goal {profile.dailyStudyGoalMinutes}m
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveRoute('command-centre')}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors hover:bg-black/5 whitespace-nowrap"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Command Centre
          </button>
          <button
            type="button"
            onClick={() => setEditingProfile((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors hover:bg-black/5 whitespace-nowrap"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => setCustomizeOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors hover:bg-black/5 whitespace-nowrap"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Customize Home
          </button>
        </div>
      </div>

      {editingProfile && (
        <form
          onSubmit={saveProfileEdits}
          className="rounded-2xl border p-5 space-y-4"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <h2 className="text-sm font-bold">Quick Profile & Greeting Editor</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Student Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Grade / Class</label>
              <input
                type="text"
                value={editGrade}
                onChange={(e) => setEditGrade(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Daily Study Goal (mins)</label>
              <input
                type="number"
                min={10}
                max={720}
                value={editGoal}
                onChange={(e) => setEditGoal(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Custom Greeting (optional)</label>
              <input
                type="text"
                value={editGreeting}
                onChange={(e) => setEditGreeting(e.target.value)}
                placeholder="Leave blank for time-based"
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          </div>
          {profileErr && <p className="text-xs font-medium text-red-600">{profileErr}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="rounded-xl border px-3.5 py-1.5 text-xs font-semibold"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl px-4 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Save Profile
            </button>
          </div>
        </form>
      )}

      {customizeOpen && (
        <div
          className="rounded-2xl border p-5 space-y-4"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">Customize Aura Home Widgets & Stats</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Reorder sections, hide/show blocks, or restore defaults
              </p>
            </div>
            <button
              type="button"
              onClick={restoreDefaultLayout}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Default Layout
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {orderedWidgets.map((w, index) => (
              <div
                key={w.id}
                className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                <span className="font-semibold truncate">{w.label}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveWidget(w.id, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${w.label} up`}
                    className="rounded p-1 hover:bg-black/5 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveWidget(w.id, 1)}
                    disabled={index === orderedWidgets.length - 1}
                    aria-label={`Move ${w.label} down`}
                    className="rounded p-1 hover:bg-black/5 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWidgetVisibility(w.id)}
                    aria-label={`Toggle ${w.label}`}
                    className="rounded p-1 hover:bg-black/5"
                  >
                    {w.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 opacity-50" />}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t flex flex-wrap gap-3 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
            {(
              [
                ['focusToday', 'Show Focus Today'],
                ['completedTasks', 'Show Completed Tasks'],
                ['pendingTasks', 'Show Pending Tasks'],
                ['streak', 'Show Study Streak'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.visibleStats[key]}
                  onChange={() =>
                    updateSettings({
                      visibleStats: {
                        ...settings.visibleStats,
                        [key]: !settings.visibleStats[key],
                      },
                    })
                  }
                  className="accent-emerald-800"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {orderedWidgets.filter((w) => w.visible).map((w) => renderWidget(w.id))}
    </div>
  );
};
