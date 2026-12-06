import React, { useMemo } from 'react';
import { Award, BarChart3, Flame, Trophy } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudy } from '../context/StudyContext';
import { addDaysToDateKey, isChapterComplete, toDateKey } from '../utils/studyLogic';

export const ProgressCentreModule: React.FC = () => {
  const {
    subjects,
    chapters,
    notebooks,
    tasks,
    focusSessions,
    flashcards,
    revisionHistory,
    mockTests,
    totalXp,
    streakDays,
    formatDateLabel,
  } = useStudy();

  const todayKey = toDateKey();

  const dailyStudyMins = useMemo(
    () =>
      focusSessions
        .filter((s) => s.completedAt.startsWith(todayKey))
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [focusSessions, todayKey]
  );

  const weeklyStudyMins = useMemo(() => {
    const startKey = addDaysToDateKey(todayKey, -6);
    return focusSessions
      .filter((s) => s.completedAt.slice(0, 10) >= startKey)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
  }, [focusSessions, todayKey]);

  const monthlyStudyMins = useMemo(() => {
    const startKey = addDaysToDateKey(todayKey, -29);
    return focusSessions
      .filter((s) => s.completedAt.slice(0, 10) >= startKey)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
  }, [focusSessions, todayKey]);

  const dailySeries = useMemo(() => {
    const arr: Array<{ date: string; minutes: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const k = addDaysToDateKey(todayKey, -i);
      const mins = focusSessions
        .filter((s) => s.completedAt.startsWith(k))
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      arr.push({ date: k.slice(5), minutes: mins });
    }
    return arr;
  }, [focusSessions, todayKey]);

  const subjectDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of focusSessions) {
      const key = s.subjectId || 'general';
      counts.set(key, (counts.get(key) ?? 0) + s.durationMinutes);
    }
    return Array.from(counts.entries()).map(([id, minutes]) => {
      const subj = subjects.find((s) => s.id === id);
      return {
        name: subj?.name ?? 'General Study',
        minutes,
        color: subj?.color ?? '#28563F',
      };
    });
  }, [focusSessions, subjects]);

  const heatmapDays = useMemo(() => {
    const days: Array<{ key: string; minutes: number }> = [];
    for (let i = 27; i >= 0; i--) {
      const key = addDaysToDateKey(todayKey, -i);
      const minutes = focusSessions
        .filter((s) => s.completedAt.startsWith(key))
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      days.push({ key, minutes });
    }
    return days;
  }, [focusSessions, todayKey]);

  const taskStats = useMemo(() => {
    const completed = tasks.filter((t) => t.completed).length;
    const pending = tasks.filter((t) => !t.completed).length;
    return [
      { label: 'Completed', count: completed },
      { label: 'Pending', count: pending },
    ];
  }, [tasks]);

  const mockTrend = useMemo(
    () =>
      [...mockTests]
        .reverse()
        .map((mt) => ({
          name: mt.title.slice(0, 14),
          percent: mt.totalMarks > 0 ? Math.round((mt.earnedMarks / mt.totalMarks) * 100) : 0,
        })),
    [mockTests]
  );

  const longestSession = useMemo(
    () => focusSessions.reduce((max, s) => Math.max(max, s.durationMinutes), 0),
    [focusSessions]
  );

  const milestones = useMemo(() => {
    return [
      {
        title: 'First Focus Session',
        achieved: focusSessions.length >= 1,
        detail: focusSessions[0] ? formatDateLabel(focusSessions[focusSessions.length - 1].completedAt) : 'Log 1 focus session',
      },
      {
        title: 'First Notebook Created',
        achieved: notebooks.length >= 1,
        detail: notebooks[0] ? notebooks[0].title : 'Create a notebook in Study Space',
      },
      {
        title: 'First 10 Flashcards',
        achieved: flashcards.length >= 10,
        detail: `${flashcards.length} / 10 cards created`,
      },
      {
        title: 'First Completed Chapter',
        achieved: chapters.some(isChapterComplete),
        detail: `${chapters.filter(isChapterComplete).length} chapters mastered`,
      },
      {
        title: '7-Day Study Streak',
        achieved: streakDays >= 7,
        detail: `Current streak: ${streakDays} days`,
      },
      {
        title: '1,000 Study XP',
        achieved: totalXp >= 1000,
        detail: `${totalXp} / 1,000 XP`,
      },
    ];
  }, [focusSessions, notebooks, flashcards, chapters, streakDays, totalXp, formatDateLabel]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Progress Centre</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Real-time analytics calculated automatically from your saved study sessions, tasks, flashcards, and tests
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--accent-light-sage)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Daily Study</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{dailyStudyMins}m</div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Weekly Study (7d)</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{weeklyStudyMins}m</div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--accent-yellow)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Monthly Study (30d)</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{monthlyStudyMins}m</div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--accent-peach)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Personal Best Session</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{longestSession}m</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div
          className="lg:col-span-8 rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="text-base font-bold flex items-center gap-2">
            <BarChart3 className="h-4 w-4" /> 14-Day Focus Minutes Trend
          </h2>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={35} />
                <Tooltip formatter={(v: unknown) => [`${Number(v ?? 0)} mins`, 'Focus']} />
                <Area type="monotone" dataKey="minutes" stroke="#183D2E" fill="#A8C6A2" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div
          className="lg:col-span-4 rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="text-base font-bold">Subject Time Distribution</h2>
          {subjectDistribution.length === 0 ? (
            <p className="mt-6 text-xs text-center" style={{ color: 'var(--text-secondary)' }}>
              Log focus sessions to see subject breakdown.
            </p>
          ) : (
            <div className="mt-3 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={subjectDistribution} dataKey="minutes" nameKey="name" innerRadius={45} outerRadius={75}>
                    {subjectDistribution.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: unknown) => [`${Number(v ?? 0)} mins`, 'Time']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Heatmap & Task/Exam Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div
          className="lg:col-span-6 rounded-2xl border p-5 space-y-3"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Flame className="h-4 w-4" /> 28-Day Study Activity Heatmap
            </h2>
            <span className="font-mono-tabular text-xs font-semibold">
              Streak: {streakDays}d · Reviews: {revisionHistory.length}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 pt-2">
            {heatmapDays.map((day) => {
              const intensity =
                day.minutes >= 60
                  ? '#183D2E'
                  : day.minutes >= 25
                    ? '#28563F'
                    : day.minutes > 0
                      ? '#A8C6A2'
                      : 'var(--bg-card-muted)';
              return (
                <div
                  key={day.key}
                  title={`${day.key}: ${day.minutes} mins`}
                  className="h-9 rounded-lg border flex items-center justify-center font-mono-tabular text-[10px] font-semibold"
                  style={{
                    backgroundColor: intensity,
                    color: day.minutes >= 25 ? '#FFFFFF' : 'var(--text-secondary)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {day.key.slice(8)}
                </div>
              );
            })}
          </div>
        </div>

        <div
          className="lg:col-span-6 rounded-2xl border p-5 space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="text-base font-bold">Tasks & Mock Exam Scores</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={taskStats}>
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#28563F" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="h-44">
              {mockTrend.length === 0 ? (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed p-3 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Complete a mock test to plot score trends.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mockTrend}>
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
                    <Tooltip formatter={(v: unknown) => [`${Number(v ?? 0)}%`, 'Score']} />
                    <Bar dataKey="percent" fill="#A8C6A2" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Student Growth Timeline */}
      <div
        className="rounded-2xl border p-6"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="text-base font-bold flex items-center gap-2">
          <Trophy className="h-4 w-4" /> Student Growth Timeline
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {milestones.map((m) => (
            <div
              key={m.title}
              className="flex items-start gap-3 rounded-xl border p-4"
              style={{
                backgroundColor: m.achieved ? 'var(--accent-light-sage)' : 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Award
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: m.achieved ? 'var(--accent-primary)' : 'var(--text-secondary)' }}
              />
              <div>
                <div className="text-sm font-bold">{m.title}</div>
                <div className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {m.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
