import React, { useMemo, useState } from 'react';
import { CalendarDays, Edit3, Plus, Printer, Sparkles, Trash2 } from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import type { PeriodKind, TimetablePeriod, Weekday } from '../types/study';
import { findFreeSlotsForDay, timeToMinutes } from '../utils/studyLogic';

const WEEKDAYS: Weekday[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const TimetableModule: React.FC = () => {
  const {
    subjects,
    timetable,
    upsertRecord,
    removeRecord,
    formatTimeLabel,
    notify,
  } = useStudy();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [day, setDay] = useState<Weekday>('Monday');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [kind, setKind] = useState<PeriodKind>('Study');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [freeSlotDay, setFreeSlotDay] = useState<Weekday>('Monday');

  const handleSavePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      notify('Invalid Time Slot', 'End time must be after start time.', 'warning');
      return;
    }
    const subjName = subjects.find((s) => s.id === subjectId)?.name ?? '';
    const finalTitle = title.trim() || (kind === 'Break' ? 'Break' : subjName || kind);
    const record: TimetablePeriod = {
      id: editingId ?? createUid('tt'),
      day,
      startTime,
      endTime,
      kind,
      subjectId: kind === 'Break' ? undefined : subjectId || undefined,
      title: finalTitle,
    };
    await upsertRecord('timetable', record);
    setEditingId(null);
    setTitle('');
    notify('Timetable Updated', `${day} ${formatTimeLabel(startTime)}–${formatTimeLabel(endTime)} saved.`, 'success');
  };

  const freeSlots = useMemo(
    () => findFreeSlotsForDay(timetable, freeSlotDay, '06:00', '22:00', 30),
    [timetable, freeSlotDay]
  );

  const convertFreeSlotToStudy = async (slotStart: string, slotEnd: string) => {
    const subj = subjects[0];
    const record: TimetablePeriod = {
      id: createUid('tt'),
      day: freeSlotDay,
      startTime: slotStart,
      endTime: slotEnd,
      kind: 'Study',
      subjectId: subj?.id,
      title: subj ? `${subj.name} Study Session` : 'Focused Study Session',
    };
    await upsertRecord('timetable', record);
    notify('Study Session Scheduled', `Converted free slot on ${freeSlotDay} to Study.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Weekly Timetable</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Plan school, tuition, self-study, and break slots Monday–Sunday with automatic Free Slot Finder
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold self-start no-print"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <Printer className="h-3.5 w-3.5" />
          Print Timetable
        </button>
      </div>

      {/* Period Editor & Free Slot Finder */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 no-print">
        <form
          onSubmit={handleSavePeriod}
          className="lg:col-span-6 rounded-2xl border p-5 space-y-3"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="text-base font-bold">{editingId ? 'Edit Period' : 'Add Timetable Period'}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Day</label>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value as Weekday)}
                className="w-full rounded-xl border px-2.5 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                {WEEKDAYS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as PeriodKind)}
                className="w-full rounded-xl border px-2.5 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                <option value="School">School</option>
                <option value="Tuition">Tuition</option>
                <option value="Study">Study</option>
                <option value="Break">Break</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Start</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border px-2.5 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">End</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border px-2.5 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {kind !== 'Break' && (
              <div>
                <label className="block text-xs font-semibold mb-1">Subject</label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <option value="">General</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className={kind === 'Break' ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-semibold mb-1">Label (optional)</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Algebra Practice"
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          </div>

          <div className="flex gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setTitle('');
                }}
                className="rounded-xl border px-3 py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              {editingId ? 'Update Period' : 'Add Period'}
            </button>
          </div>
        </form>

        {/* Free Slot Finder */}
        <div
          className="lg:col-span-6 rounded-2xl border p-5 space-y-3"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
              <h2 className="text-base font-bold">Free Slot Finder (06:00–22:00)</h2>
            </div>
            <select
              aria-label="Inspect free slots for day"
              value={freeSlotDay}
              onChange={(e) => setFreeSlotDay(e.target.value as Weekday)}
              className="rounded-xl border px-3 py-1.5 text-xs"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              {WEEKDAYS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {freeSlots.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                No empty slots of 30+ minutes found on {freeSlotDay}.
              </p>
            ) : (
              freeSlots.map((slot, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <div>
                    <span className="font-mono-tabular font-bold">
                      {formatTimeLabel(slot.startTime)} – {formatTimeLabel(slot.endTime)}
                    </span>
                    <span className="ml-2" style={{ color: 'var(--text-secondary)' }}>
                      ({slot.durationMinutes} min free)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => convertFreeSlotToStudy(slot.startTime, slot.endTime)}
                    className="rounded-lg px-2.5 py-1 text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--accent-secondary)' }}
                  >
                    Convert to Study
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 7-Day Timetable Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {WEEKDAYS.map((weekday) => {
          const dayPeriods = timetable
            .filter((p) => p.day === weekday)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          return (
            <div
              key={weekday}
              className="rounded-2xl border p-4 space-y-3"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 opacity-70" />
                  {weekday}
                </h3>
                <span className="font-mono-tabular text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {dayPeriods.length}
                </span>
              </div>

              {dayPeriods.length === 0 ? (
                <p className="text-xs py-4 text-center" style={{ color: 'var(--text-secondary)' }}>
                  No scheduled periods
                </p>
              ) : (
                <div className="space-y-2">
                  {dayPeriods.map((p) => {
                    const subj = subjects.find((s) => s.id === p.subjectId);
                    return (
                      <div
                        key={p.id}
                        className="rounded-xl border p-3 text-xs"
                        style={{
                          backgroundColor:
                            p.kind === 'Break'
                              ? 'var(--accent-yellow)'
                              : p.kind === 'Study'
                                ? 'var(--accent-light-sage)'
                                : 'var(--bg-canvas)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular font-bold">
                            {formatTimeLabel(p.startTime)} – {formatTimeLabel(p.endTime)}
                          </span>
                          <div className="flex items-center gap-1 no-print">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(p.id);
                                setDay(p.day);
                                setStartTime(p.startTime);
                                setEndTime(p.endTime);
                                setKind(p.kind);
                                setSubjectId(p.subjectId ?? '');
                                setTitle(p.title);
                              }}
                              aria-label={`Edit ${p.title}`}
                              className="rounded p-1 hover:bg-black/5"
                            >
                              <Edit3 className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeRecord('timetable', p.id)}
                              aria-label={`Delete ${p.title}`}
                              className="rounded p-1 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 font-semibold">
                          {subj && (
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: subj.color }}
                            />
                          )}
                          <span className="truncate">{p.title}</span>
                        </div>
                        <div className="mt-0.5 opacity-75">{p.kind}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
