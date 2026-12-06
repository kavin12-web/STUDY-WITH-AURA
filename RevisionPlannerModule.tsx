import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import { ModuleIconBadge } from '../components/ModuleIconBadge';
import type { RevisionPlanItem } from '../types/study';
import { addDaysToDateKey, toDateKey } from '../utils/studyLogic';

export const RevisionPlannerModule: React.FC = () => {
  const {
    subjects,
    chapters,
    examinations,
    revisionPlans,
    upsertRecord,
    removeRecord,
    requestConfirm,
    awardXpOnce,
    notify,
    formatDateLabel,
    getDialogue,
  } = useStudy();

  const todayKey = toDateKey();
  const [filterMode, setFilterMode] = useState<'all' | 'due' | 'low-confidence'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [topicTitle, setTopicTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [chapterId, setChapterId] = useState('');
  const [examId, setExamId] = useState('');
  const [nextRevisionDate, setNextRevisionDate] = useState(todayKey);
  const [intervalDays, setIntervalDays] = useState(3);
  const [confidence, setConfidence] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [notes, setNotes] = useState('');
  const [formErr, setFormErr] = useState('');

  const dueOrOverdueCount = useMemo(
    () => revisionPlans.filter((r) => r.nextRevisionDate <= todayKey).length,
    [revisionPlans, todayKey]
  );
  const lowConfidenceCount = useMemo(
    () => revisionPlans.filter((r) => r.confidence <= 2).length,
    [revisionPlans]
  );

  const visiblePlans = useMemo(() => {
    return revisionPlans
      .filter((r) => {
        if (subjectFilter !== 'all' && r.subjectId !== subjectFilter) return false;
        if (filterMode === 'due') return r.nextRevisionDate <= todayKey;
        if (filterMode === 'low-confidence') return r.confidence <= 2;
        return true;
      })
      .sort((a, b) => a.nextRevisionDate.localeCompare(b.nextRevisionDate));
  }, [revisionPlans, subjectFilter, filterMode, todayKey]);

  const upcomingCalendar = useMemo(() => {
    const days: Array<{ dateKey: string; items: RevisionPlanItem[] }> = [];
    for (let i = 0; i < 7; i++) {
      const dk = addDaysToDateKey(todayKey, i);
      days.push({
        dateKey: dk,
        items: revisionPlans.filter((r) => r.nextRevisionDate === dk),
      });
    }
    return days;
  }, [revisionPlans, todayKey]);

  const resetForm = () => {
    setEditingId(null);
    setTopicTitle('');
    setSubjectId(subjects[0]?.id ?? '');
    setChapterId('');
    setExamId('');
    setNextRevisionDate(todayKey);
    setIntervalDays(3);
    setConfidence(3);
    setNotes('');
    setFormErr('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim()) {
      setFormErr('Please enter a chapter or topic title to schedule.');
      return;
    }
    if (!nextRevisionDate) {
      setFormErr('Please choose a target revision date.');
      return;
    }
    setFormErr('');

    const existing = editingId ? revisionPlans.find((r) => r.id === editingId) : undefined;
    const item: RevisionPlanItem = {
      id: existing ? existing.id : createUid('revplan'),
      subjectId: subjectId || subjects[0]?.id || '',
      chapterId: chapterId || undefined,
      examId: examId || undefined,
      topicTitle: topicTitle.trim(),
      lastRevisedDate: existing?.lastRevisedDate,
      nextRevisionDate,
      intervalDays: Math.max(1, Number(intervalDays) || 3),
      confidence,
      notes: notes.trim() || undefined,
      revisionCount: existing?.revisionCount ?? 0,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    await upsertRecord('revisionPlans', item);
    notify(
      existing ? 'Revision Plan Updated' : 'Revision Scheduled',
      `"${item.topicTitle}" scheduled for ${formatDateLabel(item.nextRevisionDate)}.`,
      'success'
    );
    resetForm();
  };

  const handleMarkRevised = async (item: RevisionPlanItem, nextConf?: 1 | 2 | 3 | 4 | 5) => {
    const updatedConf = nextConf ?? (Math.min(5, item.confidence + 1) as 1 | 2 | 3 | 4 | 5);
    const nextInterval =
      updatedConf >= 4
        ? Math.min(30, item.intervalDays * 2)
        : updatedConf <= 2
          ? 1
          : Math.max(2, item.intervalDays);
    const updated: RevisionPlanItem = {
      ...item,
      lastRevisedDate: todayKey,
      nextRevisionDate: addDaysToDateKey(todayKey, nextInterval),
      intervalDays: nextInterval,
      confidence: updatedConf,
      revisionCount: item.revisionCount + 1,
    };
    await upsertRecord('revisionPlans', updated);
    await awardXpOnce(
      `revplan:${item.id}:${todayKey}`,
      `Revised chapter topic: ${item.topicTitle}`,
      10,
      10
    );
    notify(
      'Chapter Revised',
      `Next pass scheduled in ${nextInterval} day${nextInterval === 1 ? '' : 's'}. ${getDialogue('revision')}`,
      'success'
    );
  };

  const handleEdit = (item: RevisionPlanItem) => {
    setEditingId(item.id);
    setTopicTitle(item.topicTitle);
    setSubjectId(item.subjectId);
    setChapterId(item.chapterId ?? '');
    setExamId(item.examId ?? '');
    setNextRevisionDate(item.nextRevisionDate);
    setIntervalDays(item.intervalDays);
    setConfidence(item.confidence);
    setNotes(item.notes ?? '');
    setFormErr('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ModuleIconBadge route="revision-planner" size="lg" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Smart Revision Planner</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Schedule spaced chapter revisions, track confidence ratings (1–5), and clear overdue exam topics.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <div className="aura-card rounded-xl px-3.5 py-2 font-semibold tabular-nums">
            Total Topics: {revisionPlans.length}
          </div>
          <div
            className="rounded-xl border px-3.5 py-2 font-semibold tabular-nums"
            style={{ backgroundColor: 'var(--accent-peach)', borderColor: 'var(--border-subtle)' }}
          >
            Due / Overdue: {dueOrOverdueCount}
          </div>
          <div
            className="rounded-xl border px-3.5 py-2 font-semibold tabular-nums"
            style={{ backgroundColor: 'var(--accent-yellow)', borderColor: 'var(--border-subtle)' }}
          >
            Low Confidence: {lowConfidenceCount}
          </div>
        </div>
      </div>

      {/* Add / Edit Revision Topic Form */}
      <form onSubmit={handleSave} className="aura-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Plus className="h-4 w-4 text-emerald-700" />
            {editingId ? 'Edit Scheduled Revision' : 'Schedule Chapter Revision'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs font-semibold hover:underline">
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold mb-1">Topic / Chapter Name *</label>
            <input
              type="text"
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="e.g. Quadratic Equations & Discriminant"
              className="w-full rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Subject</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Next Revision Date *</label>
            <input
              type="date"
              value={nextRevisionDate}
              onChange={(e) => setNextRevisionDate(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Linked Chapter (optional)</label>
            <select
              value={chapterId}
              onChange={(e) => setChapterId(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="">None</option>
              {chapters
                .filter((c) => !subjectId || c.subjectId === subjectId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Exam Goal (optional)</label>
            <select
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="">No specific exam</option>
              {examinations.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({ex.examDate})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Repeat Interval (days)</label>
            <select
              value={intervalDays}
              onChange={(e) => setIntervalDays(Number(e.target.value))}
              className="w-full rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              <option value={1}>Every 1 day (Intensive)</option>
              <option value={3}>Every 3 days</option>
              <option value={7}>Every 7 days (Weekly)</option>
              <option value={14}>Every 14 days</option>
              <option value={30}>Every 30 days</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Confidence Level (1–5)</label>
            <div className="flex items-center gap-1 pt-1">
              {([1, 2, 3, 4, 5] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setConfidence(level)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-bold ${
                    confidence >= level ? 'text-white' : ''
                  }`}
                  style={{
                    backgroundColor: confidence >= level ? 'var(--accent-primary)' : 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Revision Focus Notes (optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key theorems, formulas, or mistakes to revisit..."
            className="w-full rounded-xl border px-3 py-2 text-sm"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
          />
        </div>

        {formErr && <p className="text-xs font-semibold text-red-600">{formErr}</p>}
        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl px-5 py-2 text-xs font-bold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {editingId ? 'Save Changes' : 'Add to Revision Plan'}
          </button>
        </div>
      </form>

      {/* Filters + Calendar Strip */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', 'All Revisions'],
                  ['due', 'Due & Overdue'],
                  ['low-confidence', 'Low Confidence (<=2)'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilterMode(id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    filterMode === id ? 'text-white' : ''
                  }`}
                  style={{
                    backgroundColor: filterMode === id ? 'var(--accent-primary)' : 'var(--bg-card)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {visiblePlans.length === 0 ? (
            <div className="aura-card rounded-2xl border-dashed p-8 text-center">
              <CalendarClock className="mx-auto h-8 w-8 opacity-40" />
              <p className="mt-2 text-sm font-semibold">No scheduled revision topics match this view.</p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Add chapters above to build your spaced revision calendar.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visiblePlans.map((item) => {
                const subj = subjects.find((s) => s.id === item.subjectId);
                const isOverdue = item.nextRevisionDate < todayKey;
                const isDueToday = item.nextRevisionDate === todayKey;
                return (
                  <div key={item.id} className="aura-card rounded-2xl p-4 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold">{item.topicTitle}</span>
                          {subj && (
                            <span
                              className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                              style={{ backgroundColor: 'var(--accent-light-sage)', color: 'var(--accent-primary)' }}
                            >
                              {subj.name}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                          Next: <strong>{formatDateLabel(item.nextRevisionDate)}</strong>
                          {item.lastRevisedDate && ` · Last revised ${formatDateLabel(item.lastRevisedDate)}`}
                          {' · '}
                          Interval {item.intervalDays}d · Completed {item.revisionCount}x
                        </p>
                        {item.notes && <p className="mt-1 text-xs opacity-85">{item.notes}</p>}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isOverdue && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2 py-1 text-[11px] font-bold text-red-700">
                            <AlertTriangle className="h-3 w-3" /> Overdue
                          </span>
                        )}
                        {isDueToday && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-800">
                            Due Today
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleMarkRevised(item)}
                          className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-white"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Revised
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="rounded-lg p-1.5 hover:bg-black/5"
                          aria-label={`Edit ${item.topicTitle}`}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestConfirm({
                              title: 'Delete Revision Plan',
                              description: `Remove "${item.topicTitle}" from your revision schedule?`,
                              confirmLabel: 'Delete',
                              danger: true,
                              onConfirm: () => removeRecord('revisionPlans', item.id),
                            })
                          }
                          className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                          aria-label={`Delete ${item.topicTitle}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                      <span className="flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                        Confidence:
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= item.confidence ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </span>
                      <span className="font-mono-tabular font-semibold">{item.confidence}/5</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 7-Day Revision Calendar */}
        <div className="aura-card rounded-2xl p-5 h-fit">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-emerald-700" />
            Next 7 Days Schedule
          </h2>
          <div className="mt-3 space-y-2.5">
            {upcomingCalendar.map((day) => (
              <div
                key={day.dateKey}
                className="rounded-xl border p-3 text-xs"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: day.dateKey === todayKey ? 'var(--accent-light-sage)' : 'var(--bg-canvas)',
                }}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>{day.dateKey === todayKey ? 'Today' : formatDateLabel(day.dateKey)}</span>
                  <span className="tabular-nums">{day.items.length} topics</span>
                </div>
                {day.items.length > 0 && (
                  <ul className="mt-1.5 space-y-1">
                    {day.items.map((it) => (
                      <li key={it.id} className="truncate opacity-85">
                        • {it.topicTitle}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
