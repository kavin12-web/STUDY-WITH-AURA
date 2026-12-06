import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  BellRing,
  Calendar as CalendarIcon,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit3,
  Kanban,
  List,
  Plus,
  Repeat,
  Search,
  Star,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import type {
  ReminderPreset,
  StudyTask,
  Subtask,
  TaskCategory,
  TaskKanbanStatus,
  TaskPriority,
  TaskRecurrence,
  TaskReminder,
} from '../types/study';
import {
  PRIORITY_WEIGHT,
  addDaysToDateKey,
  computeReminderTriggerIso,
  toDateKey,
} from '../utils/studyLogic';

type SmartScope =
  | 'my-day'
  | 'today'
  | 'upcoming'
  | 'overdue'
  | 'important'
  | 'recurring'
  | 'completed'
  | 'all';

type DisplayLayout = 'list' | 'kanban' | 'calendar';
type SortOption = 'dueDate' | 'priority' | 'createdAt' | 'title' | 'manual';

const PRIORITY_STYLES: Record<TaskPriority, { label: string; bg: string; color: string }> = {
  urgent: { label: 'Urgent', bg: '#FEE2E2', color: '#991B1B' },
  high: { label: 'High', bg: '#FFEDD5', color: '#9A3412' },
  medium: { label: 'Medium', bg: '#FEF3C7', color: '#92400E' },
  low: { label: 'Low', bg: 'var(--accent-light-sage)', color: 'var(--accent-primary)' },
};

const REMINDER_LABELS: Record<ReminderPreset, string> = {
  'at-due': 'At due time',
  '5m': '5 min before',
  '15m': '15 min before',
  '30m': '30 min before',
  '1h': '1 hour before',
  '1d': '1 day before',
  custom: 'Custom time',
};

export const TaskManagerModule: React.FC = () => {
  const {
    subjects,
    tasks,
    subtasks,
    notifications,
    unreadNotificationCount,
    notificationPermission,
    settings,
    upsertRecord,
    removeRecord,
    toggleTaskComplete,
    snoozeTaskReminder,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
    requestBrowserNotifications,
    requestConfirm,
    notify,
    formatDateLabel,
    formatTimeLabel,
  } = useStudy();

  const todayKey = toDateKey();
  const tomorrowKey = addDaysToDateKey(todayKey, 1);
  const weekEndKey = addDaysToDateKey(todayKey, 7);

  const [scope, setScope] = useState<SmartScope>('all');
  const [layout, setLayout] = useState<DisplayLayout>('list');
  const [search, setSearch] = useState('');
  const [filterSubject, setFilterSubject] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterTimeframe, setFilterTimeframe] = useState<'all' | 'today' | 'tomorrow' | 'week' | 'overdue'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('dueDate');

  // Notification Centre Drawer
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);

  // Calendar State
  const [calendarMode, setCalendarMode] = useState<'month' | 'week'>('month');
  const [calendarCursor, setCalendarCursor] = useState(() => new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(todayKey);

  // Add / Edit Task Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formSubjectId, setFormSubjectId] = useState(subjects[0]?.id ?? '');
  const [formCategory, setFormCategory] = useState<TaskCategory>('Homework');
  const [formPriority, setFormPriority] = useState<TaskPriority>('medium');
  const [formDueDate, setFormDueDate] = useState(todayKey);
  const [formDueTime, setFormDueTime] = useState('17:00');
  const [formRecurrence, setFormRecurrence] = useState<TaskRecurrence>('none');
  const [formIntervalDays, setFormIntervalDays] = useState(3);
  const [formImportant, setFormImportant] = useState(false);
  const [formMyDay, setFormMyDay] = useState(false);
  const [formReminders, setFormReminders] = useState<TaskReminder[]>([]);
  const [newReminderPreset, setNewReminderPreset] = useState<ReminderPreset>('15m');
  const [customReminderDateTime, setCustomReminderDateTime] = useState('');
  const [modalSubtasks, setModalSubtasks] = useState<Array<{ id: string; title: string; completed: boolean }>>([]);
  const [newModalSubtask, setNewModalSubtask] = useState('');
  const [formError, setFormError] = useState('');

  // Inline Subtask Quick Input
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});

  // Kanban Drag State
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);

  // Statistics from real stored data
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = tasks.filter((t) => !t.completed).length;
    const overdue = tasks.filter((t) => !t.completed && t.dueDate < todayKey).length;
    const todayTasks = tasks.filter((t) => t.dueDate === todayKey || (t.myDay && t.myDayDate === todayKey));
    const todayDone = todayTasks.filter((t) => t.completed).length;
    const todayPct = todayTasks.length > 0 ? Math.round((todayDone / todayTasks.length) * 100) : 0;
    return { total, completed, pending, overdue, todayPct, todayTasks, todayDone };
  }, [tasks, todayKey]);

  const openCreateModal = (presetDate?: string, presetMyDay?: boolean) => {
    setEditingTaskId(null);
    setFormTitle('');
    setFormDescription('');
    setFormNotes('');
    setFormSubjectId(subjects[0]?.id ?? '');
    setFormCategory('Homework');
    setFormPriority('medium');
    setFormDueDate(presetDate || todayKey);
    setFormDueTime('17:00');
    setFormRecurrence('none');
    setFormIntervalDays(3);
    setFormImportant(false);
    setFormMyDay(Boolean(presetMyDay));
    setFormReminders([]);
    setModalSubtasks([]);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (task: StudyTask) => {
    setEditingTaskId(task.id);
    setFormTitle(task.title);
    setFormDescription(task.description ?? '');
    setFormNotes(task.notes ?? '');
    setFormSubjectId(task.subjectId ?? '');
    setFormCategory(task.category);
    setFormPriority(task.priority);
    setFormDueDate(task.dueDate);
    setFormDueTime(task.dueTime ?? '17:00');
    setFormRecurrence(task.recurrence);
    setFormIntervalDays(task.recurrenceIntervalDays ?? 3);
    setFormImportant(Boolean(task.important));
    setFormMyDay(Boolean(task.myDay));
    setFormReminders(task.reminders ?? []);
    const existingSubs = subtasks
      .filter((s) => s.taskId === task.id)
      .map((s) => ({ id: s.id, title: s.title, completed: s.completed }));
    setModalSubtasks(existingSubs);
    setFormError('');
    setModalOpen(true);
  };

  const handleAddReminderToForm = () => {
    if (!formDueDate) {
      setFormError('Set a due date before adding reminders.');
      return;
    }
    if (newReminderPreset === 'custom' && !customReminderDateTime) {
      setFormError('Pick a custom reminder date and time.');
      return;
    }
    setFormError('');
    const triggerAt = computeReminderTriggerIso(
      formDueDate,
      formDueTime,
      newReminderPreset,
      customReminderDateTime
    );
    const rem: TaskReminder = {
      id: createUid('rem'),
      preset: newReminderPreset,
      triggerAt,
      deliveredAt: null,
      snoozedUntil: null,
    };
    setFormReminders((prev) => [...prev, rem]);
  };

  const handleSaveTaskModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError('Task title is required.');
      return;
    }
    if (!formDueDate) {
      setFormError('Due date is required.');
      return;
    }
    setFormError('');

    const existing = editingTaskId ? tasks.find((t) => t.id === editingTaskId) : null;
    const taskId = existing?.id ?? createUid('task');

    // Recalculate non-custom reminder timestamps when dueDate/dueTime changed
    const normalizedReminders = formReminders.map((r) =>
      r.preset === 'custom'
        ? r
        : {
            ...r,
            triggerAt: computeReminderTriggerIso(formDueDate, formDueTime, r.preset),
            deliveredAt: existing && existing.dueDate === formDueDate && existing.dueTime === formDueTime ? r.deliveredAt : null,
          }
    );

    const record: StudyTask = {
      id: taskId,
      title: formTitle.trim(),
      description: formDescription.trim(),
      notes: formNotes.trim(),
      subjectId: formSubjectId || undefined,
      category: formCategory,
      priority: formPriority,
      status: existing?.status ?? (existing?.completed ? 'completed' : 'todo'),
      dueDate: formDueDate,
      dueTime: formDueTime || undefined,
      recurrence: formRecurrence,
      recurrenceIntervalDays: formRecurrence === 'custom' ? Math.max(1, formIntervalDays) : undefined,
      important: formImportant,
      myDay: formMyDay,
      myDayDate: formMyDay ? todayKey : existing?.myDayDate,
      sortOrder: existing?.sortOrder ?? tasks.length,
      reminders: normalizedReminders,
      notificationHistory: existing?.notificationHistory ?? [],
      completed: existing?.completed ?? false,
      completedAt: existing?.completedAt ?? null,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };

    await upsertRecord('tasks', record);

    // Sync subtasks for this task
    const oldSubs = subtasks.filter((s) => s.taskId === taskId);
    for (const old of oldSubs) {
      if (!modalSubtasks.some((ms) => ms.id === old.id)) {
        await removeRecord('subtasks', old.id);
      }
    }
    for (const ms of modalSubtasks) {
      await upsertRecord('subtasks', {
        id: ms.id,
        taskId,
        title: ms.title,
        completed: ms.completed,
        createdAt: new Date().toISOString(),
      });
    }

    setModalOpen(false);
    notify(editingTaskId ? 'Task Updated' : 'Task Created', `"${record.title}" saved.`, 'success');
  };

  const handleDuplicateTask = async (task: StudyTask) => {
    const newId = createUid('task');
    const copy: StudyTask = {
      ...task,
      id: newId,
      title: `${task.title} (Copy)`,
      completed: false,
      status: 'todo',
      completedAt: null,
      notificationHistory: [],
      reminders: (task.reminders ?? []).map((r) => ({
        ...r,
        id: createUid('rem'),
        deliveredAt: null,
        snoozedUntil: null,
      })),
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('tasks', copy);
    const taskSubs = subtasks.filter((s) => s.taskId === task.id);
    for (const s of taskSubs) {
      await upsertRecord('subtasks', {
        id: createUid('sub'),
        taskId: newId,
        title: s.title,
        completed: false,
        createdAt: new Date().toISOString(),
      });
    }
    notify('Task Duplicated', `Created "${copy.title}".`, 'success');
  };

  const handleAddInlineSubtask = async (taskId: string) => {
    const text = (subtaskDrafts[taskId] ?? '').trim();
    if (!text) return;
    await upsertRecord('subtasks', {
      id: createUid('sub'),
      taskId,
      title: text,
      completed: false,
      createdAt: new Date().toISOString(),
    });
    setSubtaskDrafts((prev) => ({ ...prev, [taskId]: '' }));
  };

  const toggleSubtask = async (st: Subtask) => {
    await upsertRecord('subtasks', { ...st, completed: !st.completed });
  };

  const moveKanbanTask = async (taskId: string, nextStatus: TaskKanbanStatus) => {
    const existing = tasks.find((t) => t.id === taskId);
    if (!existing) return;
    if (nextStatus === 'completed' && !existing.completed) {
      await toggleTaskComplete(taskId);
      return;
    }
    const nextCompleted = nextStatus === 'completed';
    await upsertRecord('tasks', {
      ...existing,
      status: nextStatus,
      completed: nextCompleted,
      completedAt: nextCompleted ? new Date().toISOString() : null,
    });
  };

  const reorderTask = async (task: StudyTask, direction: -1 | 1, currentList: StudyTask[]) => {
    const idx = currentList.findIndex((t) => t.id === task.id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= currentList.length) return;
    const other = currentList[targetIdx];
    const orderA = task.sortOrder ?? idx;
    const orderB = other.sortOrder ?? targetIdx;
    await upsertRecord('tasks', { ...task, sortOrder: orderB === orderA ? targetIdx : orderB });
    await upsertRecord('tasks', { ...other, sortOrder: orderB === orderA ? idx : orderA });
    setSortBy('manual');
  };

  const filteredTasks = useMemo(() => {
    const filtered = tasks.filter((t) => {
      if (scope === 'my-day' && !(t.myDay && (!t.myDayDate || t.myDayDate === todayKey))) return false;
      if (scope === 'today' && t.dueDate !== todayKey) return false;
      if (scope === 'upcoming' && (t.completed || t.dueDate <= todayKey)) return false;
      if (scope === 'overdue' && (t.completed || t.dueDate >= todayKey)) return false;
      if (scope === 'important' && !t.important) return false;
      if (scope === 'recurring' && t.recurrence === 'none') return false;
      if (scope === 'completed' && !t.completed) return false;

      if (filterTimeframe === 'today' && t.dueDate !== todayKey) return false;
      if (filterTimeframe === 'tomorrow' && t.dueDate !== tomorrowKey) return false;
      if (filterTimeframe === 'week' && (t.dueDate < todayKey || t.dueDate > weekEndKey)) return false;
      if (filterTimeframe === 'overdue' && (t.completed || t.dueDate >= todayKey)) return false;

      if (filterSubject !== 'all' && t.subjectId !== filterSubject) return false;
      if (filterCategory !== 'all' && t.category !== filterCategory) return false;
      if (filterPriority !== 'all' && t.priority !== filterPriority) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          (t.description ?? '').toLowerCase().includes(q) ||
          (t.notes ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'manual') return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      if (sortBy === 'priority') return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      if (sortBy === 'createdAt') return b.createdAt.localeCompare(a.createdAt);
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return `${a.dueDate}T${a.dueTime || '23:59'}`.localeCompare(`${b.dueDate}T${b.dueTime || '23:59'}`);
    });
  }, [
    tasks,
    scope,
    todayKey,
    tomorrowKey,
    weekEndKey,
    filterTimeframe,
    filterSubject,
    filterCategory,
    filterPriority,
    search,
    sortBy,
  ]);

  // Calendar Helpers
  const calendarDays = useMemo(() => {
    const year = calendarCursor.getFullYear();
    const month = calendarCursor.getMonth();
    if (calendarMode === 'week') {
      const start = new Date(calendarCursor);
      start.setDate(start.getDate() - start.getDay());
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return { dateKey: toDateKey(d), dayNum: d.getDate(), inMonth: true };
      });
    }
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateKey: string; dayNum: number; inMonth: boolean }> = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({ dateKey: toDateKey(d), dayNum: d.getDate(), inMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({ dateKey: toDateKey(d), dayNum: day, inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const last = cells[cells.length - 1];
      const nextKey = addDaysToDateKey(last.dateKey, 1);
      cells.push({ dateKey: nextKey, dayNum: Number(nextKey.slice(8)), inMonth: false });
    }
    return cells;
  }, [calendarCursor, calendarMode]);

  const renderTaskCard = (task: StudyTask, idx: number, list: StudyTask[]) => {
    const subj = subjects.find((s) => s.id === task.subjectId);
    const pStyle = PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.medium;
    const taskSubs = subtasks.filter((s) => s.taskId === task.id);
    const subDone = taskSubs.filter((s) => s.completed).length;
    const subPct = taskSubs.length > 0 ? Math.round((subDone / taskSubs.length) * 100) : null;
    const isOverdue = !task.completed && task.dueDate < todayKey;
    const nextReminder = (task.reminders ?? []).find((r) => !r.deliveredAt);

    return (
      <div
        key={task.id}
        className="rounded-2xl border p-4 space-y-3 transition-all"
        style={{
          backgroundColor: task.completed ? 'var(--bg-card-muted)' : 'var(--bg-card)',
          borderColor: isOverdue ? '#FCA5A5' : 'var(--border-subtle)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <input
              type="checkbox"
              checked={task.completed}
              onChange={() => toggleTaskComplete(task.id)}
              aria-label={`Mark ${task.title} complete`}
              className="mt-1 h-4 w-4 accent-emerald-800 cursor-pointer"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-sm font-bold ${task.completed ? 'line-through opacity-60' : ''}`}>
                  {task.title}
                </span>
                <span
                  className="rounded-md px-2 py-0.5 text-[11px] font-bold"
                  style={{ backgroundColor: pStyle.bg, color: pStyle.color }}
                >
                  {pStyle.label}
                </span>
                {isOverdue && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
                    <AlertTriangle className="h-3 w-3" /> Overdue
                  </span>
                )}
              </div>

              {task.description && (
                <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {task.description}
                </p>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                <span>{task.category}</span>
                {subj && (
                  <>
                    <span>·</span>
                    <span>{subj.name}</span>
                  </>
                )}
                <span>·</span>
                <span className="font-mono-tabular">
                  Due {formatDateLabel(task.dueDate)}
                  {task.dueTime ? ` at ${formatTimeLabel(task.dueTime)}` : ''}
                </span>
                {task.recurrence !== 'none' && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 capitalize">
                      <Repeat className="h-3 w-3" /> {task.recurrence}
                    </span>
                  </>
                )}
                {nextReminder && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Bell className="h-3 w-3" /> {REMINDER_LABELS[nextReminder.preset]}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                upsertRecord('tasks', {
                  ...task,
                  myDay: !task.myDay,
                  myDayDate: !task.myDay ? todayKey : undefined,
                })
              }
              title={task.myDay ? 'Remove from My Day' : 'Add to My Day'}
              aria-label={`Toggle My Day for ${task.title}`}
              className={`rounded-lg p-1.5 hover:bg-black/5 ${task.myDay ? 'text-amber-600' : 'opacity-45 hover:opacity-100'}`}
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => upsertRecord('tasks', { ...task, important: !task.important })}
              title="Toggle Important"
              aria-label={`Toggle Important for ${task.title}`}
              className={`rounded-lg p-1.5 hover:bg-black/5 ${task.important ? 'text-amber-600' : 'opacity-45 hover:opacity-100'}`}
            >
              <Star className={`h-3.5 w-3.5 ${task.important ? 'fill-amber-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => reorderTask(task, -1, list)}
              disabled={idx === 0}
              aria-label={`Move ${task.title} up`}
              className="rounded-lg p-1.5 hover:bg-black/5 disabled:opacity-25"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => reorderTask(task, 1, list)}
              disabled={idx === list.length - 1}
              aria-label={`Move ${task.title} down`}
              className="rounded-lg p-1.5 hover:bg-black/5 disabled:opacity-25"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleDuplicateTask(task)}
              aria-label={`Duplicate ${task.title}`}
              className="rounded-lg p-1.5 hover:bg-black/5"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openEditModal(task)}
              aria-label={`Edit ${task.title}`}
              className="rounded-lg p-1.5 hover:bg-black/5"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: 'Delete Task',
                  description: `Delete "${task.title}" and cancel any pending reminders?`,
                  confirmLabel: 'Delete',
                  danger: true,
                  onConfirm: () => removeRecord('tasks', task.id),
                })
              }
              aria-label={`Delete ${task.title}`}
              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Subtask Progress & Inline Quick Add */}
        <div className="pt-2 border-t space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
          {subPct !== null && (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono-tabular font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Subtasks {subDone}/{taskSubs.length}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${subPct}%`, backgroundColor: 'var(--accent-secondary)' }}
                />
              </div>
              <span className="font-mono-tabular font-bold">{subPct}%</span>
            </div>
          )}

          {taskSubs.map((st) => (
            <div key={st.id} className="flex items-center justify-between gap-2 pl-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={st.completed}
                  onChange={() => toggleSubtask(st)}
                  className="accent-emerald-800"
                />
                <span className={st.completed ? 'line-through opacity-60' : ''}>{st.title}</span>
              </label>
              <button
                type="button"
                onClick={() => removeRecord('subtasks', st.id)}
                aria-label={`Remove subtask ${st.title}`}
                className="text-red-600 opacity-60 hover:opacity-100"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}

          <div className="flex gap-2 pl-4">
            <input
              type="text"
              value={subtaskDrafts[task.id] ?? ''}
              onChange={(e) => setSubtaskDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAddInlineSubtask(task.id);
                }
              }}
              placeholder="Add subtask step..."
              className="flex-1 rounded-lg border px-2.5 py-1 text-xs"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
            <button
              type="button"
              onClick={() => handleAddInlineSubtask(task.id)}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold"
              style={{ backgroundColor: 'var(--accent-light-sage)' }}
            >
              + Step
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Smart Task Manager 2.0</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Smart lists, My Day planner, multi-reminders, recurring tasks, Kanban board, and calendar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNotifDrawerOpen((v) => !v)}
            className="relative inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <BellRing className="h-4 w-4" />
            <span>Notifications</span>
            {unreadNotificationCount > 0 && (
              <span className="rounded-full bg-red-600 px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-white">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => openCreateModal()}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        </div>
      </div>

      {/* Top Live Statistics Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Total Tasks</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{stats.total}</div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--accent-light-sage)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Completed</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{stats.completed}</div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--accent-yellow)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Pending</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{stats.pending}</div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--accent-peach)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Overdue</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{stats.overdue}</div>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Today’s Progress</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{stats.todayPct}%</div>
        </div>
      </div>

      {/* Notification Centre Drawer Panel */}
      {notifDrawerOpen && (
        <div
          className="rounded-2xl border p-5 space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <Bell className="h-4 w-4" /> Notification Centre
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Browser Permission: <strong className="uppercase">{notificationPermission}</strong> · Alerts check automatically while open and upon returning to the tab.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {notificationPermission !== 'granted' && (
                <button
                  type="button"
                  onClick={requestBrowserNotifications}
                  className="rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Enable Notifications
                </button>
              )}
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
              <button
                type="button"
                onClick={clearAllNotifications}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold text-red-600"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                Clear
              </button>
            </div>
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs py-4 text-center" style={{ color: 'var(--text-secondary)' }}>
              No task reminders or overdue alerts right now.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs"
                  style={{
                    backgroundColor: n.read ? 'var(--bg-canvas)' : 'var(--accent-light-sage)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-bold">
                      {!n.read && <span className="h-2 w-2 rounded-full bg-emerald-700" />}
                      <span>{n.title}</span>
                    </div>
                    <p className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {n.message}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {n.taskId && n.reminderId && (
                      <>
                        {(['5m', '10m', '30m', '1h', 'tomorrow'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => snoozeTaskReminder(n.taskId!, n.reminderId!, opt)}
                            className="rounded-lg border px-2 py-1 text-[11px] font-semibold hover:bg-black/5"
                            style={{ borderColor: 'var(--border-subtle)' }}
                          >
                            Snooze {opt}
                          </button>
                        ))}
                      </>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white"
                        style={{ backgroundColor: 'var(--accent-secondary)' }}
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Smart Lists + Layout Switcher */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'All Tasks'],
              ['my-day', 'My Day'],
              ['today', "Today's Tasks"],
              ['upcoming', 'Upcoming'],
              ['overdue', 'Overdue'],
              ['important', 'Important'],
              ['recurring', 'Recurring'],
              ['completed', 'Completed'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScope(id)}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
              style={{
                backgroundColor: scope === id ? 'var(--accent-primary)' : 'var(--bg-card)',
                color: scope === id ? '#FFFFFF' : 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-xl p-1 self-start" style={{ backgroundColor: 'var(--bg-card-muted)' }}>
          {(
            [
              ['list', 'List', List],
              ['kanban', 'Kanban', Kanban],
              ['calendar', 'Calendar', CalendarIcon],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setLayout(id)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
              style={{
                backgroundColor: layout === id ? 'var(--accent-primary)' : 'transparent',
                color: layout === id ? '#FFFFFF' : 'var(--text-primary)',
              }}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Dedicated My Day Banner */}
      {scope === 'my-day' && (
        <div
          className="rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4"
          style={{ backgroundColor: 'var(--accent-light-sage)', borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Sun className="h-5 w-5 text-amber-600" /> My Day Focus Plan — {formatDateLabel(todayKey)}
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              {stats.todayDone} of {stats.todayTasks.length} today/My Day tasks completed ({stats.todayPct}%).
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateModal(todayKey, true)}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            + Add Task to My Day
          </button>
        </div>
      )}

      {/* Search, Filters & Sort Bar */}
      <div
        className="rounded-2xl border p-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 opacity-50" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks, descriptions, notes..."
            className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
          />
        </div>
        <select
          aria-label="Filter by timeframe"
          value={filterTimeframe}
          onChange={(e) => setFilterTimeframe(e.target.value as typeof filterTimeframe)}
          className="rounded-xl border px-2.5 py-2 text-xs"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
        >
          <option value="all">Any Timeframe</option>
          <option value="today">Today</option>
          <option value="tomorrow">Tomorrow</option>
          <option value="week">This Week</option>
          <option value="overdue">Overdue</option>
        </select>
        <select
          aria-label="Filter by priority"
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="rounded-xl border px-2.5 py-2 text-xs"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
        >
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          aria-label="Filter by subject"
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="rounded-xl border px-2.5 py-2 text-xs"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter by category"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-xl border px-2.5 py-2 text-xs"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
        >
          <option value="all">All Categories</option>
          {(['Homework', 'Assignment', 'Project', 'Revision', 'Exam', 'Reading', 'Personal', 'Other'] as TaskCategory[]).map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <select
          aria-label="Sort tasks"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          className="rounded-xl border px-2.5 py-2 text-xs"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
        >
          <option value="dueDate">Sort: Due Date</option>
          <option value="priority">Sort: Priority</option>
          <option value="createdAt">Sort: Creation Date</option>
          <option value="title">Sort: Alphabetical</option>
          <option value="manual">Sort: Custom Order</option>
        </select>
      </div>

      {/* VIEW 1: LIST */}
      {layout === 'list' && (
        <div className="space-y-3">
          {filteredTasks.length === 0 ? (
            <div
              className="rounded-2xl border border-dashed p-10 text-center"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
            >
              <CheckCircle2 className="mx-auto h-10 w-10 opacity-35" />
              <h3 className="mt-2 text-base font-bold">No Tasks in This View</h3>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Click “Add Task” to create a study task with reminders, subtasks, or recurring schedule.
              </p>
              <button
                type="button"
                onClick={() => openCreateModal()}
                className="mt-4 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Create Task
              </button>
            </div>
          ) : (
            filteredTasks.map((t, i) => renderTaskCard(t, i, filteredTasks))
          )}
        </div>
      )}

      {/* VIEW 2: 3-COLUMN KANBAN BOARD WITH DRAG & DROP */}
      {layout === 'kanban' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {(
            [
              ['todo', 'TO DO'],
              ['in-progress', 'IN PROGRESS'],
              ['completed', 'COMPLETED'],
            ] as const
          ).map(([colStatus, colTitle]) => {
            const colTasks = filteredTasks.filter((t) => {
              const effectiveStatus: TaskKanbanStatus = t.completed
                ? 'completed'
                : t.status === 'in-progress'
                  ? 'in-progress'
                  : 'todo';
              return effectiveStatus === colStatus;
            });

            return (
              <div
                key={colStatus}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragTaskId) {
                    void moveKanbanTask(dragTaskId, colStatus);
                    setDragTaskId(null);
                  }
                }}
                className="rounded-2xl border p-4 space-y-3 min-h-[340px]"
                style={{ backgroundColor: 'var(--bg-card-muted)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <h3 className="text-xs font-extrabold tracking-wider">{colTitle}</h3>
                  <span className="font-mono-tabular text-xs font-bold">{colTasks.length}</span>
                </div>

                {colTasks.map((task) => {
                  const pStyle = PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.medium;
                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={() => setDragTaskId(task.id)}
                      className="cursor-grab rounded-xl border p-3.5 space-y-2 shadow-sm active:cursor-grabbing"
                      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-bold">{task.title}</span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0"
                          style={{ backgroundColor: pStyle.bg, color: pStyle.color }}
                        >
                          {pStyle.label}
                        </span>
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Due {formatDateLabel(task.dueDate)}
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {(['todo', 'in-progress', 'completed'] as const)
                          .filter((s) => s !== colStatus)
                          .map((target) => (
                            <button
                              key={target}
                              type="button"
                              onClick={() => moveKanbanTask(task.id, target)}
                              className="rounded-lg border px-2 py-0.5 text-[10px] font-semibold hover:bg-black/5"
                              style={{ borderColor: 'var(--border-subtle)' }}
                            >
                              Move to {target === 'todo' ? 'To Do' : target === 'in-progress' ? 'In Progress' : 'Completed'}
                            </button>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: MONTHLY & WEEKLY CALENDAR */}
      {layout === 'calendar' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div
            className="lg:col-span-8 rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = new Date(calendarCursor);
                    if (calendarMode === 'month') next.setMonth(next.getMonth() - 1);
                    else next.setDate(next.getDate() - 7);
                    setCalendarCursor(next);
                  }}
                  aria-label="Previous calendar period"
                  className="rounded-lg border p-1.5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <h2 className="text-base font-bold">
                  {calendarCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    const next = new Date(calendarCursor);
                    if (calendarMode === 'month') next.setMonth(next.getMonth() + 1);
                    else next.setDate(next.getDate() + 7);
                    setCalendarCursor(next);
                  }}
                  aria-label="Next calendar period"
                  className="rounded-lg border p-1.5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="flex gap-1.5">
                {(['month', 'week'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCalendarMode(m)}
                    className="rounded-lg px-3 py-1 text-xs font-semibold capitalize"
                    style={{
                      backgroundColor: calendarMode === m ? 'var(--accent-primary)' : 'var(--accent-light-sage)',
                      color: calendarMode === m ? '#FFFFFF' : 'var(--text-primary)',
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold" style={{ color: 'var(--text-secondary)' }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell) => {
                const dayTasks = filteredTasks.filter((t) => t.dueDate === cell.dateKey);
                const isSelected = selectedCalendarDate === cell.dateKey;
                const isToday = cell.dateKey === todayKey;
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setSelectedCalendarDate(cell.dateKey)}
                    className="min-h-[76px] rounded-xl border p-1.5 text-left transition-colors flex flex-col justify-between"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--accent-light-sage)'
                        : isToday
                          ? 'var(--accent-yellow)'
                          : 'var(--bg-canvas)',
                      borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                      opacity: cell.inMonth ? 1 : 0.45,
                    }}
                  >
                    <span className="font-mono-tabular text-xs font-bold">{cell.dayNum}</span>
                    {dayTasks.length > 0 && (
                      <span
                        className="rounded px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-white self-start"
                        style={{ backgroundColor: 'var(--accent-secondary)' }}
                      >
                        {dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="lg:col-span-4 rounded-2xl border p-5 space-y-4 self-start"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">{formatDateLabel(selectedCalendarDate)}</h3>
              <button
                type="button"
                onClick={() => openCreateModal(selectedCalendarDate)}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                + Add Here
              </button>
            </div>
            {filteredTasks.filter((t) => t.dueDate === selectedCalendarDate).length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                No tasks scheduled on this date.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredTasks
                  .filter((t) => t.dueDate === selectedCalendarDate)
                  .map((t, i, arr) => renderTaskCard(t, i, arr))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADD / EDIT TASK MODAL DIALOG */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
          <div
            className="w-full max-w-2xl rounded-2xl border p-6 shadow-xl my-8"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 id="task-modal-title" className="text-lg font-extrabold">
                {editingTaskId ? 'Edit Task' : 'Add New Task'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close task dialog"
                className="rounded-lg p-1.5 hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTaskModal} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Task Title *</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Complete Physics Kinematics Worksheet"
                  className="w-full rounded-xl border px-3.5 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Subject</label>
                  <select
                    value={formSubjectId}
                    onChange={(e) => setFormSubjectId(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  >
                    <option value="">Personal / General</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as TaskCategory)}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  >
                    {(['Homework', 'Assignment', 'Project', 'Revision', 'Exam', 'Reading', 'Personal', 'Other'] as TaskCategory[]).map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Priority</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as TaskPriority)}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Due Date *</label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Due Time</label>
                  <input
                    type="time"
                    value={formDueTime}
                    onChange={(e) => setFormDueTime(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Repeat Schedule</label>
                  <select
                    value={formRecurrence}
                    onChange={(e) => setFormRecurrence(e.target.value as TaskRecurrence)}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  >
                    <option value="none">Does not repeat</option>
                    <option value="daily">Every day</option>
                    <option value="weekdays">Every weekday</option>
                    <option value="weekly">Every week</option>
                    <option value="monthly">Every month</option>
                    <option value="custom">Custom interval</option>
                  </select>
                </div>
              </div>

              {formRecurrence === 'custom' && (
                <div className="flex items-center gap-2 text-xs">
                  <label className="font-semibold">Repeat every</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={formIntervalDays}
                    onChange={(e) => setFormIntervalDays(Math.max(1, Number(e.target.value) || 1))}
                    className="w-20 rounded-xl border px-2.5 py-1.5 font-mono-tabular"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  />
                  <span>days</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>

              {/* Multiple Reminders Builder */}
              <div className="rounded-xl border p-3.5 space-y-2.5" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> Reminders ({formReminders.length})
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Reminder preset"
                    value={newReminderPreset}
                    onChange={(e) => setNewReminderPreset(e.target.value as ReminderPreset)}
                    className="rounded-lg border px-2.5 py-1.5 text-xs"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                  >
                    <option value="at-due">At task due time</option>
                    <option value="5m">5 minutes before</option>
                    <option value="15m">15 minutes before</option>
                    <option value="30m">30 minutes before</option>
                    <option value="1h">1 hour before</option>
                    <option value="1d">1 day before</option>
                    <option value="custom">Custom date & time</option>
                  </select>
                  {newReminderPreset === 'custom' && (
                    <input
                      type="datetime-local"
                      value={customReminderDateTime}
                      onChange={(e) => setCustomReminderDateTime(e.target.value)}
                      className="rounded-lg border px-2.5 py-1.5 text-xs"
                      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                    />
                  )}
                  <button
                    type="button"
                    onClick={handleAddReminderToForm}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                    style={{ backgroundColor: 'var(--accent-light-sage)' }}
                  >
                    + Add Reminder
                  </button>
                </div>

                {formReminders.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {formReminders.map((r) => (
                      <div
                        key={r.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                      >
                        <span>
                          {REMINDER_LABELS[r.preset]} ({new Date(r.triggerAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })})
                        </span>
                        <button
                          type="button"
                          onClick={() => setFormReminders((prev) => prev.filter((item) => item.id !== r.id))}
                          aria-label="Remove reminder"
                          className="text-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Subtasks Builder */}
              <div className="rounded-xl border p-3.5 space-y-2" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
                <span className="text-xs font-bold block">Subtasks ({modalSubtasks.length})</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newModalSubtask}
                    onChange={(e) => setNewModalSubtask(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newModalSubtask.trim()) {
                          setModalSubtasks((prev) => [
                            ...prev,
                            { id: createUid('sub'), title: newModalSubtask.trim(), completed: false },
                          ]);
                          setNewModalSubtask('');
                        }
                      }
                    }}
                    placeholder="Add subtask step..."
                    className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newModalSubtask.trim()) return;
                      setModalSubtasks((prev) => [
                        ...prev,
                        { id: createUid('sub'), title: newModalSubtask.trim(), completed: false },
                      ]);
                      setNewModalSubtask('');
                    }}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                    style={{ backgroundColor: 'var(--accent-light-sage)' }}
                  >
                    + Step
                  </button>
                </div>
                {modalSubtasks.map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-xs pl-1">
                    <span>{s.title}</span>
                    <button
                      type="button"
                      onClick={() => setModalSubtasks((prev) => prev.filter((item) => item.id !== s.id))}
                      className="text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Optional Notes</label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Extra study links or reminders..."
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>

              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formImportant}
                    onChange={(e) => setFormImportant(e.target.checked)}
                    className="accent-emerald-800"
                  />
                  <span>Mark as Important</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formMyDay}
                    onChange={(e) => setFormMyDay(e.target.checked)}
                    className="accent-emerald-800"
                  />
                  <span>Add to My Day</span>
                </label>
              </div>

              {formError && <p className="text-xs font-semibold text-red-600">{formError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border px-4 py-2 text-xs font-semibold"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-5 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  {editingTaskId ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
