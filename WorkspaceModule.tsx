import React, { useEffect, useState } from 'react';
import { GripVertical, LayoutGrid, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { DEFAULT_WORKSPACE_WIDGETS, createUid, useStudy } from '../context/StudyContext';
import type { WorkspaceWidgetConfig, WorkspaceWidgetType } from '../types/study';
import { calculateChapterProgressPercent, toDateKey } from '../utils/studyLogic';

const WIDGET_CATALOG: Array<{ type: WorkspaceWidgetType; title: string }> = [
  { type: 'clock', title: 'Live Clock' },
  { type: 'calendar', title: 'Mini Calendar' },
  { type: 'sticky-notes', title: 'Sticky Note' },
  { type: 'focus-timer', title: 'Mini Focus Timer' },
  { type: 'quick-notebook', title: 'Quick Scratchpad' },
  { type: 'daily-goals', title: 'Daily Study Goal' },
  { type: 'subject-progress', title: 'Subject Progress' },
  { type: 'quote', title: 'Motivational Quote' },
  { type: 'stats', title: 'Study Statistics' },
  { type: 'quick-tasks', title: 'Quick Task List' },
];

export const WorkspaceModule: React.FC = () => {
  const {
    workspaceLayout,
    saveWorkspaceLayout,
    profile,
    subjects,
    chapters,
    tasks,
    focusSessions,
    toggleTaskComplete,
    totalXp,
    streakDays,
    notify,
  } = useStudy();

  const [widgets, setWidgets] = useState<WorkspaceWidgetConfig[]>(workspaceLayout.widgets);
  const [addType, setAddType] = useState<WorkspaceWidgetType>('sticky-notes');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [now, setNow] = useState(() => new Date());
  const [miniSecs, setMiniSecs] = useState(25 * 60);
  const [miniRunning, setMiniRunning] = useState(false);

  useEffect(() => {
    setWidgets(workspaceLayout.widgets);
  }, [workspaceLayout]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!miniRunning) return;
    const id = window.setInterval(() => {
      setMiniSecs((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [miniRunning]);

  const handleAddWidget = async () => {
    const meta = WIDGET_CATALOG.find((w) => w.type === addType)!;
    const nextWidget: WorkspaceWidgetConfig = {
      id: createUid('ws'),
      type: addType,
      title: meta.title,
      x: 32 + (widgets.length % 3) * 40,
      y: 32 + (widgets.length % 4) * 36,
      width: 280,
      height: 190,
      data: { text: '' },
    };
    const next = [...widgets, nextWidget];
    setWidgets(next);
    await saveWorkspaceLayout(next);
  };

  const handleRemoveWidget = async (id: string) => {
    const next = widgets.filter((w) => w.id !== id);
    setWidgets(next);
    await saveWorkspaceLayout(next);
  };

  const handleResizeWidget = (id: string, deltaW: number, deltaH: number) => {
    setWidgets((prev) =>
      prev.map((w) =>
        w.id === id
          ? {
              ...w,
              width: Math.max(220, Math.min(540, w.width + deltaW)),
              height: Math.max(130, Math.min(420, w.height + deltaH)),
            }
          : w
      )
    );
  };

  const updateWidgetData = (id: string, text: string) => {
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, data: { ...w.data, text } } : w))
    );
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(8, Math.round(e.clientX - rect.left - dragOffset.x));
    const y = Math.max(8, Math.round(e.clientY - rect.top - dragOffset.y));
    setWidgets((prev) => prev.map((w) => (w.id === draggingId ? { ...w, x, y } : w)));
  };

  const handlePointerUp = async () => {
    if (draggingId) {
      setDraggingId(null);
      await saveWorkspaceLayout(widgets);
    }
  };

  const todayKey = toDateKey(now);
  const focusToday = focusSessions
    .filter((s) => s.completedAt.startsWith(todayKey))
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const renderWidgetBody = (w: WorkspaceWidgetConfig) => {
    switch (w.type) {
      case 'clock':
        return (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="font-mono-tabular text-3xl font-extrabold">
              {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              {now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </div>
          </div>
        );

      case 'calendar':
        return (
          <div className="text-center space-y-2">
            <div className="text-sm font-bold">
              {now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </div>
            <div className="font-mono-tabular text-3xl font-extrabold" style={{ color: 'var(--accent-secondary)' }}>
              {now.getDate()}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {tasks.filter((t) => !t.completed && t.dueDate === todayKey).length} tasks due today
            </div>
          </div>
        );

      case 'sticky-notes':
      case 'quick-notebook':
        return (
          <textarea
            value={w.data?.text ?? ''}
            onChange={(e) => updateWidgetData(w.id, e.target.value)}
            onBlur={() => saveWorkspaceLayout(widgets)}
            placeholder="Type quick notes..."
            className="h-full w-full resize-none rounded-xl border p-2.5 text-xs outline-none"
            style={{
              backgroundColor: w.type === 'sticky-notes' ? 'var(--accent-yellow)' : 'var(--bg-canvas)',
              borderColor: 'var(--border-subtle)',
            }}
          />
        );

      case 'focus-timer':
        return (
          <div className="flex flex-col items-center justify-center gap-3 h-full">
            <div className="font-mono-tabular text-3xl font-extrabold">
              {String(Math.floor(miniSecs / 60)).padStart(2, '0')}:{String(miniSecs % 60).padStart(2, '0')}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMiniRunning((r) => !r)}
                className="rounded-lg px-3 py-1 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {miniRunning ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => { setMiniRunning(false); setMiniSecs(25 * 60); }}
                className="rounded-lg border px-3 py-1 text-xs font-semibold"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                Reset
              </button>
            </div>
          </div>
        );

      case 'daily-goals': {
        const pct = Math.min(100, Math.round((focusToday / Math.max(1, profile.dailyStudyGoalMinutes)) * 100));
        return (
          <div className="space-y-2">
            <div className="font-mono-tabular text-lg font-extrabold">
              {focusToday} / {profile.dailyStudyGoalMinutes} min
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/10">
              <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: 'var(--accent-secondary)' }} />
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{pct}% of daily goal achieved</div>
          </div>
        );
      }

      case 'subject-progress':
        return (
          <div className="space-y-2 overflow-y-auto h-full text-xs">
            {subjects.map((s) => {
              const sc = chapters.filter((c) => c.subjectId === s.id);
              const pct = sc.length > 0 ? Math.round(sc.reduce((a, b) => a + calculateChapterProgressPercent(b), 0) / sc.length) : 0;
              return (
                <div key={s.id} className="flex items-center justify-between">
                  <span className="truncate font-semibold">{s.name}</span>
                  <span className="font-mono-tabular">{pct}%</span>
                </div>
              );
            })}
          </div>
        );

      case 'quote':
        return (
          <div className="flex items-center justify-center h-full text-center text-xs italic px-2" style={{ color: 'var(--text-secondary)' }}>
            “Discipline is choosing between what you want now and what you want most.”
          </div>
        );

      case 'stats':
        return (
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg p-2" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              <div>Total XP</div>
              <strong className="font-mono-tabular text-base">{totalXp}</strong>
            </div>
            <div className="rounded-lg p-2" style={{ backgroundColor: 'var(--accent-yellow)' }}>
              <div>Streak</div>
              <strong className="font-mono-tabular text-base">{streakDays}d</strong>
            </div>
          </div>
        );

      case 'quick-tasks':
        return (
          <div className="space-y-1.5 overflow-y-auto h-full text-xs">
            {tasks.filter((t) => !t.completed).slice(0, 5).map((t) => (
              <label key={t.id} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={t.completed} onChange={() => toggleTaskComplete(t.id)} className="accent-emerald-800" />
                <span className="truncate">{t.title}</span>
              </label>
            ))}
            {tasks.filter((t) => !t.completed).length === 0 && (
              <p style={{ color: 'var(--text-secondary)' }}>All tasks completed!</p>
            )}
          </div>
        );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">My Workspace</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Drag widgets across your virtual study desk, resize them, or save your custom layout
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Choose widget to add"
            value={addType}
            onChange={(e) => setAddType(e.target.value as WorkspaceWidgetType)}
            className="rounded-xl border px-3 py-2 text-xs"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            {WIDGET_CATALOG.map((w) => (
              <option key={w.type} value={w.type}>{w.title}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddWidget}
            className="inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" /> Add Widget
          </button>
          <button
            type="button"
            onClick={async () => {
              await saveWorkspaceLayout(widgets);
              notify('Workspace Saved', 'Your desk layout has been saved.', 'success');
            }}
            className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <Save className="h-3.5 w-3.5" /> Save
          </button>
          <button
            type="button"
            onClick={async () => {
              setWidgets(DEFAULT_WORKSPACE_WIDGETS);
              await saveWorkspaceLayout(DEFAULT_WORKSPACE_WIDGETS);
              notify('Workspace Reset', 'Restored default desk widgets.', 'info');
            }}
            className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Desktop Interactive Drag Canvas + Mobile Stacked Grid */}
      <div
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative hidden md:block min-h-[620px] w-full overflow-auto rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--bg-card-muted)', borderColor: 'var(--border-subtle)' }}
      >
        {widgets.length === 0 && (
          <div className="flex h-full min-h-[540px] flex-col items-center justify-center text-center">
            <LayoutGrid className="h-10 w-10 opacity-35" />
            <p className="mt-2 text-sm font-semibold">Workspace is empty. Add widgets above to build your study desk.</p>
          </div>
        )}

        {widgets.map((w) => (
          <div
            key={w.id}
            style={{
              position: 'absolute',
              left: w.x,
              top: w.y,
              width: w.width,
              height: w.height,
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
            }}
            className="flex flex-col rounded-2xl border p-3.5 shadow-sm select-none"
          >
            <div
              onPointerDown={(e) => {
                const parentRect = e.currentTarget.parentElement?.getBoundingClientRect();
                if (!parentRect) return;
                setDragOffset({ x: e.clientX - parentRect.left, y: e.clientY - parentRect.top });
                setDraggingId(w.id);
              }}
              className="flex items-center justify-between pb-2 mb-2 border-b cursor-grab active:cursor-grabbing"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold truncate">
                <GripVertical className="h-3.5 w-3.5 opacity-50 shrink-0" />
                <span className="truncate">{w.title}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleResizeWidget(w.id, 30, 20)}
                  aria-label={`Expand ${w.title}`}
                  className="rounded px-1.5 text-xs hover:bg-black/5"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => handleResizeWidget(w.id, -30, -20)}
                  aria-label={`Shrink ${w.title}`}
                  className="rounded px-1.5 text-xs hover:bg-black/5"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveWidget(w.id)}
                  aria-label={`Remove ${w.title}`}
                  className="rounded p-1 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">{renderWidgetBody(w)}</div>
          </div>
        ))}
      </div>

      {/* Mobile Clean Responsive Stack */}
      <div className="grid grid-cols-1 gap-4 md:hidden">
        {widgets.map((w) => (
          <div
            key={w.id}
            className="rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="text-xs font-bold">{w.title}</span>
              <button type="button" onClick={() => handleRemoveWidget(w.id)} className="text-red-600">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="min-h-[120px]">{renderWidgetBody(w)}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
