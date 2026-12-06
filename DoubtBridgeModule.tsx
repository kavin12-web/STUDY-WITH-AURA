import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Copy,
  Edit3,
  MessageSquareQuote,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import type { DoubtExplanationStyle, DoubtPromptRecord } from '../types/study';
import { buildDoubtPrompt } from '../utils/studyLogic';

const EXPLANATION_STYLES: DoubtExplanationStyle[] = [
  'Explain Simply',
  'Explain Step by Step',
  "Explain Like I'm 10",
  'Tanglish Explanation',
  'Simple English',
  'Exam-Ready Answer',
  'Give Real-Life Examples',
  'Conceptual Explanation',
  'Hint Mode',
  'Practice Questions',
];

const GRADE_OPTIONS = [
  'Middle School (Grades 6–8)',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'Undergraduate / College',
  'Independent Learner',
];

export const DoubtBridgeModule: React.FC = () => {
  const {
    profile,
    subjects,
    chapters,
    notes,
    doubtPrompts,
    upsertRecord,
    removeRecord,
    notify,
    formatDateLabel,
  } = useStudy();

  const [doubt, setDoubt] = useState('');
  const [subjectName, setSubjectName] = useState(subjects[0]?.name ?? 'Mathematics');
  const [grade, setGrade] = useState(profile.grade || GRADE_OPTIONS[2]);
  const [chapterName, setChapterName] = useState('');
  const [style, setStyle] = useState<DoubtExplanationStyle>('Explain Step by Step');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [includeNotes, setIncludeNotes] = useState(false);
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [includeLearningPrefs, setIncludeLearningPrefs] = useState(true);

  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [isEditingPrompt, setIsEditingPrompt] = useState(true);
  const [editingHistoryId, setEditingHistoryId] = useState<string | null>(null);
  const [promptTitle, setPromptTitle] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const availableNotes = useMemo(() => notes.filter((n) => !n.deletedAt), [notes]);

  const matchingSubjectObj = useMemo(
    () => subjects.find((s) => s.name === subjectName),
    [subjects, subjectName]
  );

  const subjectChapters = useMemo(
    () => (matchingSubjectObj ? chapters.filter((c) => c.subjectId === matchingSubjectObj.id) : []),
    [chapters, matchingSubjectObj]
  );

  const runPromptGeneration = () => {
    if (!doubt.trim()) {
      setErrorMsg('Please enter your question or doubt first.');
      return;
    }
    setErrorMsg('');
    const chosenNotes = includeNotes
      ? availableNotes.filter((n) => selectedNoteIds.includes(n.id))
      : [];

    const text = buildDoubtPrompt({
      doubt,
      subjectName,
      grade,
      chapterName,
      style,
      difficulty,
      additionalInstructions,
      includeNotes,
      selectedNotes: chosenNotes,
      includeLearningPrefs,
      profile,
    });
    setGeneratedPrompt(text);
    if (!promptTitle.trim()) {
      setPromptTitle(doubt.trim().slice(0, 48));
    }
  };

  const handleCopyPrompt = async (textToCopy: string) => {
    if (!textToCopy.trim()) {
      notify('Nothing to Copy', 'Generate a prompt first before copying.', 'warning');
      return;
    }
    try {
      await navigator.clipboard.writeText(textToCopy);
      notify('Prompt Copied', 'Ready to paste into ChatGPT, Claude, Gemini, or your preferred chatbot.', 'success');
    } catch {
      notify('Copy Notice', 'Select the prompt text and press Ctrl+C / Cmd+C.', 'info');
    }
  };

  const handleSaveToHistory = async () => {
    if (!generatedPrompt.trim()) {
      notify('Generate Prompt First', 'Generate or write a prompt before saving.', 'warning');
      return;
    }
    const rec: DoubtPromptRecord = {
      id: editingHistoryId ?? createUid('dp'),
      title: promptTitle.trim() || doubt.trim().slice(0, 48) || `${subjectName} Prompt`,
      doubt: doubt.trim(),
      subjectName,
      grade,
      chapterName: chapterName.trim() || undefined,
      style,
      difficulty,
      generatedPrompt,
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('doubtPrompts', rec);
    setEditingHistoryId(null);
    notify('Saved to History', `"${rec.title}" stored locally.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <MessageSquareQuote className="h-6 w-6" style={{ color: 'var(--accent-secondary)' }} />
          Doubt Bridge — AI Prompt Generator
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Craft tailored, high-clarity study prompts locally in JavaScript for any external AI chatbot—zero API keys needed.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Builder Form */}
        <div
          className="lg:col-span-6 rounded-2xl border p-5 space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Your Doubt or Question *</label>
            <textarea
              rows={4}
              value={doubt}
              onChange={(e) => setDoubt(e.target.value)}
              placeholder="e.g. Why does the potential difference stay the same across parallel resistors?"
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
              <select
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
                <option value="General Studies">General Studies</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Class / Grade</label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                {!GRADE_OPTIONS.includes(grade) && <option value={grade}>{grade}</option>}
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Chapter (optional)</label>
              {subjectChapters.length > 0 ? (
                <select
                  value={chapterName}
                  onChange={(e) => setChapterName(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <option value="">Any Chapter</option>
                  {subjectChapters.map((c) => (
                    <option key={c.id} value={c.title}>{c.title}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={chapterName}
                  onChange={(e) => setChapterName(e.target.value)}
                  placeholder="Chapter name"
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Explanation Style</label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as DoubtExplanationStyle)}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                {EXPLANATION_STYLES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Additional Instructions (optional)</label>
            <input
              type="text"
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              placeholder="e.g. Keep under 200 words, include 2 solved examples"
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
          </div>

          <div className="space-y-2 pt-1 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeLearningPrefs}
                onChange={(e) => setIncludeLearningPrefs(e.target.checked)}
                className="accent-emerald-800"
              />
              <span>Include my learning preferences & profile context ({profile.name})</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeNotes}
                onChange={(e) => setIncludeNotes(e.target.checked)}
                className="accent-emerald-800"
              />
              <span>Include my selected study notes</span>
            </label>

            {includeNotes && (
              <div className="rounded-xl border p-3 max-h-32 overflow-y-auto space-y-1.5" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
                {availableNotes.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)' }}>No notes created in My Study Space yet.</p>
                ) : (
                  availableNotes.map((n) => (
                    <label key={n.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedNoteIds.includes(n.id)}
                        onChange={() =>
                          setSelectedNoteIds((prev) =>
                            prev.includes(n.id) ? prev.filter((id) => id !== n.id) : [...prev, n.id]
                          )
                        }
                        className="accent-emerald-800"
                      />
                      <span className="truncate">{n.title}</span>
                    </label>
                  ))
                )}
              </div>
            )}
          </div>

          {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={runPromptGeneration}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Generate Prompt
            </button>
            <button
              type="button"
              onClick={() => {
                setDoubt('');
                setAdditionalInstructions('');
                setGeneratedPrompt('');
                setErrorMsg('');
              }}
              className="rounded-xl border px-4 py-2.5 text-xs font-semibold"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              Clear
            </button>
          </div>
        </div>

        {/* Right Generated Prompt Area */}
        <div
          className="lg:col-span-6 rounded-2xl border p-5 flex flex-col space-y-3"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">Generated Prompt</h2>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Supports ChatGPT, Claude, Gemini & more
            </span>
          </div>

          <div
            className="rounded-xl px-3.5 py-2 text-xs font-medium"
            style={{ backgroundColor: 'var(--accent-light-sage)', color: 'var(--accent-primary)' }}
          >
            Copy this prompt and paste it into your preferred AI chatbot.
          </div>

          <textarea
            rows={13}
            value={generatedPrompt}
            readOnly={!isEditingPrompt}
            onChange={(e) => setGeneratedPrompt(e.target.value)}
            placeholder="Your personalized study prompt will appear here once generated..."
            className="flex-1 w-full rounded-xl border p-3.5 font-mono-tabular text-xs leading-relaxed"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={promptTitle}
              onChange={(e) => setPromptTitle(e.target.value)}
              placeholder="Title to save in history..."
              className="flex-1 min-w-[160px] rounded-xl border px-3 py-2 text-xs"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
            <button
              type="button"
              onClick={() => handleCopyPrompt(generatedPrompt)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Copy className="h-3.5 w-3.5" /> Copy Prompt
            </button>
            <button
              type="button"
              onClick={runPromptGeneration}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Regenerate
            </button>
            <button
              type="button"
              onClick={() => setIsEditingPrompt((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <Edit3 className="h-3.5 w-3.5" /> {isEditingPrompt ? 'Lock Edit' : 'Edit Prompt'}
            </button>
            <button
              type="button"
              onClick={handleSaveToHistory}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold"
              style={{ backgroundColor: 'var(--accent-yellow)', borderColor: 'var(--border-subtle)' }}
            >
              <BookmarkPlus className="h-3.5 w-3.5" /> Save
            </button>
          </div>
        </div>
      </div>

      {/* Prompt History */}
      <div
        className="rounded-2xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="text-base font-bold">Saved Prompt History ({doubtPrompts.length})</h2>
        {doubtPrompts.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            No saved prompts yet. Generate a prompt above and click “Save” to keep it in your local history.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {doubtPrompts.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border p-4 space-y-2"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold">{item.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {item.subjectName} · {item.style} · {formatDateLabel(item.createdAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopyPrompt(item.generatedPrompt)}
                      aria-label={`Copy ${item.title}`}
                      className="rounded-lg p-1.5 hover:bg-black/5"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHistoryId(item.id);
                        setPromptTitle(item.title);
                        setDoubt(item.doubt);
                        setSubjectName(item.subjectName);
                        setGrade(item.grade);
                        setChapterName(item.chapterName ?? '');
                        setStyle(item.style);
                        setDifficulty(item.difficulty);
                        setGeneratedPrompt(item.generatedPrompt);
                      }}
                      aria-label={`Edit ${item.title}`}
                      className="rounded-lg p-1.5 hover:bg-black/5"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecord('doubtPrompts', item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="line-clamp-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {item.generatedPrompt}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
