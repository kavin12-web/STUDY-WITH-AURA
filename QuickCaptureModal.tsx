import React, { useState } from 'react';
import { Lightbulb, Plus, X } from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import { toDateKey } from '../utils/studyLogic';

type CaptureKind = 'note' | 'task' | 'question' | 'reminder' | 'idea';

export const QuickCaptureModal: React.FC = () => {
  const {
    quickCaptureOpen,
    setQuickCaptureOpen,
    subjects,
    notebooks,
    upsertRecord,
    notify,
  } = useStudy();

  const [kind, setKind] = useState<CaptureKind>('task');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [dueDate, setDueDate] = useState(toDateKey());
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title or text before saving.');
      return;
    }
    setError('');
    const chosenSubjectId = subjectId || subjects[0]?.id || '';
    const now = new Date().toISOString();

    if (kind === 'task') {
      await upsertRecord('tasks', {
        id: createUid('task'),
        title: title.trim(),
        description: details.trim(),
        subjectId: chosenSubjectId,
        category: 'Homework',
        priority: 'medium',
        dueDate: dueDate || toDateKey(),
        recurrence: 'none',
        status: 'todo',
        completed: false,
        createdAt: now,
      });
      notify('Task Captured', `"${title.trim()}" added to Task Manager.`, 'success');
    } else if (kind === 'note') {
      let targetNotebookId = notebooks[0]?.id;
      if (!targetNotebookId) {
        targetNotebookId = createUid('nb');
        await upsertRecord('notebooks', {
          id: targetNotebookId,
          title: 'Quick Capture Notebook',
          subjectId: chosenSubjectId,
          description: 'Notes captured from Quick Capture',
          createdAt: now,
        });
      }
      const safeBody = details.trim() || title.trim();
      await upsertRecord('notes', {
        id: createUid('note'),
        notebookId: targetNotebookId,
        subjectId: chosenSubjectId,
        title: title.trim(),
        htmlContent: `<p>${safeBody.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`,
        plainText: safeBody,
        tags: ['quick-capture'],
        pinned: false,
        favourite: false,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      });
      notify('Note Saved', `"${title.trim()}" added to My Study Space.`, 'success');
    } else if (kind === 'question') {
      await upsertRecord('questions', {
        id: createUid('q'),
        subjectId: chosenSubjectId,
        prompt: title.trim(),
        type: 'short',
        marks: 2,
        answerText: details.trim() || 'Review textbook or notes for answer.',
        important: true,
        createdAt: now,
      });
      notify('Question Saved', 'Added to Exam Centre Question Bank.', 'success');
    } else {
      await upsertRecord('quickItems', {
        id: createUid('quick'),
        kind: kind === 'reminder' ? 'reminder' : 'idea',
        text: details.trim() ? `${title.trim()} — ${details.trim()}` : title.trim(),
        createdAt: now,
      });
      notify(
        kind === 'reminder' ? 'Reminder Saved' : 'Idea Saved',
        'Stored in your Quick Capture log.',
        'success'
      );
    }

    setTitle('');
    setDetails('');
    setQuickCaptureOpen(false);
  };

  return (
    <>
      {/* Floating Quick Capture Button */}
      <button
        type="button"
        onClick={() => setQuickCaptureOpen(true)}
        aria-label="Open Quick Capture"
        className="fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] no-print"
        style={{ backgroundColor: 'var(--accent-primary)' }}
      >
        <Plus className="h-4 w-4" />
        <span className="hidden sm:inline">Quick Capture</span>
      </button>

      {quickCaptureOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-capture-heading"
        >
          <div
            className="w-full max-w-lg rounded-2xl border p-6 shadow-xl"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
                <h2 id="quick-capture-heading" className="text-lg font-bold">
                  Quick Capture
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setQuickCaptureOpen(false)}
                aria-label="Close Quick Capture"
                className="rounded-lg p-1.5 hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Type Selector */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {(['task', 'note', 'question', 'reminder', 'idea'] as CaptureKind[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setKind(item)}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors"
                  style={{
                    backgroundColor:
                      kind === item ? 'var(--accent-primary)' : 'var(--accent-light-sage)',
                    color: kind === item ? '#FFFFFF' : 'var(--text-primary)',
                  }}
                >
                  {item}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {kind === 'question' ? 'Question Prompt' : 'Title'}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    kind === 'task'
                      ? 'e.g. Complete Trigonometry Exercise 4.2'
                      : kind === 'note'
                        ? 'e.g. Newton Laws Summary'
                        : kind === 'question'
                          ? 'e.g. State Ohm’s law and its limitations'
                          : 'Write quickly...'
                  }
                  className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:ring-2"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>

              {(kind === 'task' || kind === 'note' || kind === 'question') && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Subject</label>
                    <select
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {kind === 'task' && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">Due Date</label>
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">
                  {kind === 'question' ? 'Answer / Hint (optional)' : 'Details (optional)'}
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Add extra context or notes..."
                  className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                />
              </div>

              {error && <p className="text-xs font-medium text-red-600">{error}</p>}

              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setQuickCaptureOpen(false)}
                  className="rounded-xl border px-4 py-2 text-sm font-medium"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Save {kind}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
