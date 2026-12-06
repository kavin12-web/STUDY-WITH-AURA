import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Flag,
  GraduationCap,
  HelpCircle,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import type {
  BankQuestion,
  Chapter,
  Examination,
  MockTestAttempt,
  QuestionMarks,
  QuestionType,
} from '../types/study';
import {
  calculateChapterProgressPercent,
  calculateExamReadiness,
  diffDaysBetweenKeys,
  toDateKey,
} from '../utils/studyLogic';

type ExamTab = 'exams' | 'syllabus' | 'question-bank' | 'mock-test';

export const ExamCentreModule: React.FC = () => {
  const {
    subjects,
    chapters,
    examinations,
    questions,
    mockTests,
    upsertRecord,
    removeRecord,
    toggleChapterBattle,
    requestConfirm,
    notify,
    formatDateLabel,
  } = useStudy();

  const [tab, setTab] = useState<ExamTab>('exams');
  const todayKey = toDateKey();

  // Examination form
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(todayKey);
  const [examTime, setExamTime] = useState('09:00');
  const [examVenue, setExamVenue] = useState('');
  const [examSubjectIds, setExamSubjectIds] = useState<string[]>(subjects[0] ? [subjects[0].id] : []);

  // Subject & Chapter creator
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState('#28563F');
  const [selectedSyllabusSubject, setSelectedSyllabusSubject] = useState(subjects[0]?.id ?? '');
  const [newChapterTitle, setNewChapterTitle] = useState('');

  // Question Bank state
  const [qFilterSubject, setQFilterSubject] = useState('all');
  const [qFilterType, setQFilterType] = useState('all');
  const [qSubjectId, setQSubjectId] = useState(subjects[0]?.id ?? '');
  const [qChapterId, setQChapterId] = useState('');
  const [qType, setQType] = useState<QuestionType>('mcq');
  const [qMarks, setQMarks] = useState<QuestionMarks>(1);
  const [qPrompt, setQPrompt] = useState('');
  const [qOptions, setQOptions] = useState(['', '', '', '']);
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qAnswerText, setQAnswerText] = useState('');
  const [qImportant, setQImportant] = useState(false);

  // Mock Test Engine state
  const [testExamId, setTestExamId] = useState('');
  const [testSubjectFilter, setTestSubjectFilter] = useState('all');
  const [testDurationMins, setTestDurationMins] = useState(15);
  const [activeAttemptQuestions, setActiveAttemptQuestions] = useState<BankQuestion[]>([]);
  const [testRunning, setTestRunning] = useState(false);
  const [testSecondsLeft, setTestSecondsLeft] = useState(0);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [completedResult, setCompletedResult] = useState<MockTestAttempt | null>(null);
  const [manualMarksDraft, setManualMarksDraft] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!selectedSyllabusSubject && subjects[0]) {
      setSelectedSyllabusSubject(subjects[0].id);
    }
    if (!qSubjectId && subjects[0]) {
      setQSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSyllabusSubject, qSubjectId]);

  useEffect(() => {
    if (!testRunning) return;
    const id = window.setInterval(() => {
      setTestSecondsLeft((prev) => {
        if (prev <= 1) {
          void submitMockTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [testRunning]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || !examDate) {
      notify('Validation Error', 'Examination title and date are required.', 'warning');
      return;
    }
    const record: Examination = {
      id: editingExamId ?? createUid('exam'),
      title: examTitle.trim(),
      examDate,
      examTime,
      venue: examVenue.trim(),
      subjectIds: examSubjectIds.length > 0 ? examSubjectIds : subjects.map((s) => s.id),
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('examinations', record);
    setEditingExamId(null);
    setExamTitle('');
    setExamVenue('');
    notify('Examination Saved', `"${record.title}" scheduled for ${formatDateLabel(record.examDate)}.`, 'success');
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    const subj = {
      id: createUid('subj'),
      name: newSubjectName.trim(),
      color: newSubjectColor,
      targetHoursPerWeek: 4,
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('subjects', subj);
    setSelectedSyllabusSubject(subj.id);
    setNewSubjectName('');
    notify('Subject Added', `"${subj.name}" is now available across all modules.`, 'success');
  };

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterTitle.trim() || !selectedSyllabusSubject) return;
    const ch: Chapter = {
      id: createUid('chap'),
      subjectId: selectedSyllabusSubject,
      title: newChapterTitle.trim(),
      battleRead: false,
      battleUnderstand: false,
      battlePractise: false,
      battleRevise: false,
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('chapters', ch);
    setNewChapterTitle('');
    notify('Chapter Added', `"${ch.title}" added to syllabus tracker.`, 'success');
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qPrompt.trim()) {
      notify('Validation Error', 'Enter the question prompt.', 'warning');
      return;
    }
    if (qType === 'mcq' && qOptions.some((o) => !o.trim())) {
      notify('Validation Error', 'Please fill all 4 MCQ options.', 'warning');
      return;
    }
    if (qType !== 'mcq' && !qAnswerText.trim()) {
      notify('Validation Error', 'Enter a model answer for this question.', 'warning');
      return;
    }
    const record: BankQuestion = {
      id: createUid('q'),
      subjectId: qSubjectId || subjects[0]?.id || '',
      chapterId: qChapterId || undefined,
      prompt: qPrompt.trim(),
      type: qType,
      marks: qMarks,
      options: qType === 'mcq' ? qOptions.map((o) => o.trim()) : undefined,
      correctOptionIndex: qType === 'mcq' ? qCorrectIdx : undefined,
      answerText: qType === 'mcq' ? qOptions[qCorrectIdx].trim() : qAnswerText.trim(),
      important: qImportant,
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('questions', record);
    setQPrompt('');
    setQOptions(['', '', '', '']);
    setQAnswerText('');
    setQImportant(false);
    notify('Question Added', 'Saved to Question Bank.', 'success');
  };

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (qFilterSubject !== 'all' && q.subjectId !== qFilterSubject) return false;
      if (qFilterType !== 'all' && q.type !== qFilterType) return false;
      return true;
    });
  }, [questions, qFilterSubject, qFilterType]);

  const startMockTest = () => {
    const pool = questions.filter((q) =>
      testSubjectFilter === 'all' ? true : q.subjectId === testSubjectFilter
    );
    if (pool.length === 0) {
      notify('No Questions', 'Add questions to the Question Bank first before starting a mock test.', 'warning');
      return;
    }
    setActiveAttemptQuestions(pool);
    setAnswers({});
    setFlagged(new Set());
    setManualMarksDraft({});
    setCurrentQIdx(0);
    setCompletedResult(null);
    setTestSecondsLeft(Math.max(1, testDurationMins) * 60);
    setTestRunning(true);
  };

  const submitMockTest = async () => {
    setTestRunning(false);
    let totalMarks = 0;
    let earnedMarks = 0;
    const autoManual: Record<string, number> = {};

    for (const q of activeAttemptQuestions) {
      totalMarks += q.marks;
      if (q.type === 'mcq') {
        if (answers[q.id] === q.correctOptionIndex) {
          earnedMarks += q.marks;
        }
      } else {
        autoManual[q.id] = 0;
      }
    }

    const attempt: MockTestAttempt = {
      id: createUid('mock'),
      examId: testExamId || undefined,
      title:
        examinations.find((e) => e.id === testExamId)?.title ??
        (testSubjectFilter === 'all'
          ? 'Mixed Subject Mock Test'
          : `${subjects.find((s) => s.id === testSubjectFilter)?.name ?? 'Subject'} Mock Test`),
      subjectId: testSubjectFilter === 'all' ? undefined : testSubjectFilter,
      questionIds: activeAttemptQuestions.map((q) => q.id),
      answers,
      manualMarks: autoManual,
      flaggedIds: Array.from(flagged),
      totalMarks,
      earnedMarks,
      durationSeconds: Math.max(1, testDurationMins * 60 - testSecondsLeft),
      mode: 'exam',
      completedAt: new Date().toISOString(),
    };
    await upsertRecord('mockTests', attempt);
    setManualMarksDraft(autoManual);
    setCompletedResult(attempt);
    notify('Mock Test Submitted', `Objective score: ${earnedMarks} / ${totalMarks} marks.`, 'success');
  };

  const saveSubjectiveMarks = async () => {
    if (!completedResult) return;
    let earned = 0;
    for (const qId of completedResult.questionIds) {
      const q = questions.find((item) => item.id === qId);
      if (!q) continue;
      if (q.type === 'mcq') {
        if (completedResult.answers[q.id] === q.correctOptionIndex) earned += q.marks;
      } else {
        earned += Math.min(q.marks, Math.max(0, manualMarksDraft[q.id] ?? 0));
      }
    }
    const updated: MockTestAttempt = {
      ...completedResult,
      manualMarks: manualMarksDraft,
      earnedMarks: earned,
    };
    await upsertRecord('mockTests', updated);
    setCompletedResult(updated);
    notify('Marks Updated', `Updated final score to ${earned} / ${updated.totalMarks}.`, 'success');
  };

  const syllabusChapters = useMemo(
    () => chapters.filter((c) => c.subjectId === selectedSyllabusSubject),
    [chapters, selectedSyllabusSubject]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Exam Preparation Centre</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Track exams, conquer 4-stage Chapter Battles, build your Question Bank, and take timed mock tests
          </p>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-xl p-1" style={{ backgroundColor: 'var(--bg-card-muted)' }}>
          {(
            [
              ['exams', 'Exams & Readiness'],
              ['syllabus', 'Chapter Battle'],
              ['question-bank', 'Question Bank'],
              ['mock-test', 'Mock Test Engine'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
              style={{
                backgroundColor: tab === id ? 'var(--accent-primary)' : 'transparent',
                color: tab === id ? '#FFFFFF' : 'var(--text-primary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: EXAMS & READINESS */}
      {tab === 'exams' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveExam}
            className="lg:col-span-5 rounded-2xl border p-5 space-y-4 self-start"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="text-base font-bold">
              {editingExamId ? 'Edit Examination' : 'Schedule Examination'}
            </h2>
            <div>
              <label className="block text-xs font-semibold mb-1">Examination Name</label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="e.g. Semester 1 Final Examination"
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Date</label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Time</label>
                <input
                  type="time"
                  value={examTime}
                  onChange={(e) => setExamTime(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Venue / Hall (optional)</label>
              <input
                type="text"
                value={examVenue}
                onChange={(e) => setExamVenue(e.target.value)}
                placeholder="e.g. Main Hall B"
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Included Subjects</label>
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => {
                  const checked = examSubjectIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setExamSubjectIds((prev) =>
                          checked ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                        )
                      }
                      className="rounded-lg px-2.5 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: checked ? 'var(--accent-primary)' : 'var(--accent-light-sage)',
                        color: checked ? '#FFFFFF' : 'var(--text-primary)',
                      }}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex gap-2">
              {editingExamId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingExamId(null);
                    setExamTitle('');
                  }}
                  className="rounded-xl border px-4 py-2 text-xs font-semibold"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {editingExamId ? 'Update Examination' : 'Add Examination'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {examinations.length === 0 ? (
              <div
                className="rounded-2xl border border-dashed p-8 text-center"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
              >
                <GraduationCap className="mx-auto h-10 w-10 opacity-35" />
                <h3 className="mt-2 text-base font-bold">No Examinations Scheduled</h3>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Add an examination to track countdown days, timetable slots, and Exam Readiness Score.
                </p>
              </div>
            ) : (
              examinations
                .sort((a, b) => a.examDate.localeCompare(b.examDate))
                .map((exam) => {
                  const daysLeft = diffDaysBetweenKeys(todayKey, exam.examDate);
                  const readiness = calculateExamReadiness({
                    exam,
                    chapters,
                    questions,
                    mockTests,
                  });
                  return (
                    <div
                      key={exam.id}
                      className="rounded-2xl border p-5"
                      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{formatDateLabel(exam.examDate)}</span>
                            {exam.examTime && <span>· {exam.examTime}</span>}
                            {exam.venue && <span>· {exam.venue}</span>}
                          </div>
                          <h3 className="mt-1 text-lg font-extrabold">{exam.title}</h3>
                          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                            Subjects:{' '}
                            {exam.subjectIds
                              .map((id) => subjects.find((s) => s.id === id)?.name)
                              .filter(Boolean)
                              .join(', ') || 'All'}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className="rounded-xl px-3 py-1.5 font-mono-tabular text-xs font-bold"
                            style={{
                              backgroundColor: daysLeft <= 5 ? 'var(--accent-peach)' : 'var(--accent-light-sage)',
                            }}
                          >
                            {daysLeft < 0 ? 'Completed' : daysLeft === 0 ? 'Today' : `${daysLeft} days left`}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingExamId(exam.id);
                              setExamTitle(exam.title);
                              setExamDate(exam.examDate);
                              setExamTime(exam.examTime ?? '09:00');
                              setExamVenue(exam.venue ?? '');
                              setExamSubjectIds(exam.subjectIds);
                            }}
                            aria-label={`Edit ${exam.title}`}
                            className="rounded-lg p-1.5 hover:bg-black/5"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              requestConfirm({
                                title: 'Delete Examination',
                                description: `Delete "${exam.title}" from your examination schedule?`,
                                confirmLabel: 'Delete',
                                danger: true,
                                onConfirm: () => removeRecord('examinations', exam.id),
                              })
                            }
                            aria-label={`Delete ${exam.title}`}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">Exam Readiness Score</span>
                          <span className="font-mono-tabular font-bold">{readiness}%</span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/10">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${readiness}%`,
                              backgroundColor: 'var(--accent-secondary)',
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SUBJECTS, SYLLABUS & CHAPTER BATTLE */}
      {tab === 'syllabus' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Subjects Panel */}
          <div
            className="lg:col-span-4 rounded-2xl border p-5 space-y-4 self-start"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="text-base font-bold">Subjects</h2>
            <form onSubmit={handleAddSubject} className="flex gap-2">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="New subject name"
                className="flex-1 rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
              <input
                type="color"
                value={newSubjectColor}
                onChange={(e) => setNewSubjectColor(e.target.value)}
                aria-label="Subject color"
                className="h-9 w-9 rounded-lg border p-0.5"
              />
              <button
                type="submit"
                aria-label="Add subject"
                className="rounded-xl px-3 py-2 text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>

            <div className="space-y-2">
              {subjects.map((s) => {
                const subChaps = chapters.filter((c) => c.subjectId === s.id);
                const avg =
                  subChaps.length > 0
                    ? Math.round(
                        subChaps.reduce((sum, c) => sum + calculateChapterProgressPercent(c), 0) /
                          subChaps.length
                      )
                    : 0;
                const active = selectedSyllabusSubject === s.id;
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border p-3"
                    style={{
                      backgroundColor: active ? 'var(--accent-light-sage)' : 'var(--bg-canvas)',
                      borderColor: active ? 'var(--accent-secondary)' : 'var(--border-subtle)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSyllabusSubject(s.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="truncate text-sm font-semibold">{s.name}</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-xs font-bold">{avg}%</span>
                      <button
                        type="button"
                        onClick={() =>
                          requestConfirm({
                            title: 'Delete Subject',
                            description: `Delete subject "${s.name}"?`,
                            confirmLabel: 'Delete',
                            danger: true,
                            onConfirm: () => removeRecord('subjects', s.id),
                          })
                        }
                        aria-label={`Delete ${s.name}`}
                        className="text-red-600 opacity-70 hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chapter Battle Tracker */}
          <div
            className="lg:col-span-8 rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">
                  Chapter Battle — {subjects.find((s) => s.id === selectedSyllabusSubject)?.name ?? 'Select Subject'}
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Complete all 4 stages (Read, Understand, Practise, Revise) to master a chapter (+30 XP).
                </p>
              </div>
            </div>

            <form onSubmit={handleAddChapter} className="flex gap-2">
              <input
                type="text"
                value={newChapterTitle}
                onChange={(e) => setNewChapterTitle(e.target.value)}
                placeholder="Add chapter (e.g. Chapter 3: Electromagnetism)"
                className="flex-1 rounded-xl border px-3.5 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Add Chapter
              </button>
            </form>

            {syllabusChapters.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                No chapters added for this subject yet. Add your first chapter above.
              </div>
            ) : (
              <div className="space-y-3">
                {syllabusChapters.map((ch) => {
                  const pct = calculateChapterProgressPercent(ch);
                  return (
                    <div
                      key={ch.id}
                      className="rounded-xl border p-4"
                      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
                          <span className="text-sm font-bold">{ch.title}</span>
                          {pct === 100 && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <ShieldCheck className="h-4 w-4" /> Mastered
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-xs font-bold">{pct}%</span>
                          <button
                            type="button"
                            onClick={() => removeRecord('chapters', ch.id)}
                            aria-label={`Delete chapter ${ch.title}`}
                            className="text-red-600 opacity-70 hover:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {(
                          [
                            ['battleRead', '1. Read'],
                            ['battleUnderstand', '2. Understand'],
                            ['battlePractise', '3. Practise'],
                            ['battleRevise', '4. Revise'],
                          ] as const
                        ).map(([field, label]) => {
                          const done = ch[field];
                          return (
                            <button
                              key={field}
                              type="button"
                              onClick={() => toggleChapterBattle(ch.id, field)}
                              className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors"
                              style={{
                                backgroundColor: done ? 'var(--accent-primary)' : 'var(--bg-card)',
                                color: done ? '#FFFFFF' : 'var(--text-primary)',
                                borderColor: 'var(--border-subtle)',
                              }}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: QUESTION BANK */}
      {tab === 'question-bank' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddQuestion}
            className="lg:col-span-5 rounded-2xl border p-5 space-y-3 self-start"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="text-base font-bold">Add Question to Bank</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Subject</label>
                <select
                  value={qSubjectId}
                  onChange={(e) => setQSubjectId(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Chapter (optional)</label>
                <select
                  value={qChapterId}
                  onChange={(e) => setQChapterId(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <option value="">Any Chapter</option>
                  {chapters
                    .filter((c) => c.subjectId === qSubjectId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Question Type</label>
                <select
                  value={qType}
                  onChange={(e) => setQType(e.target.value as QuestionType)}
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <option value="mcq">Multiple Choice</option>
                  <option value="short">Short Answer</option>
                  <option value="long">Long Answer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Marks</label>
                <select
                  value={qMarks}
                  onChange={(e) => setQMarks(Number(e.target.value) as QuestionMarks)}
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <option value={1}>1 Mark</option>
                  <option value={2}>2 Marks</option>
                  <option value={3}>3 Marks</option>
                  <option value={5}>5 Marks</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Question Prompt</label>
              <textarea
                rows={3}
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                placeholder="Write the exam question..."
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>

            {qType === 'mcq' ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold">Options (select correct radio)</label>
                {qOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="mcq-correct"
                      checked={qCorrectIdx === idx}
                      onChange={() => setQCorrectIdx(idx)}
                      aria-label={`Mark option ${idx + 1} as correct`}
                    />
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        setQOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      placeholder={`Option ${idx + 1}`}
                      className="flex-1 rounded-xl border px-3 py-1.5 text-xs"
                      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold mb-1">Model Answer / Key Points</label>
                <textarea
                  rows={3}
                  value={qAnswerText}
                  onChange={(e) => setQAnswerText(e.target.value)}
                  placeholder="Write expected answer points..."
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={qImportant}
                onChange={(e) => setQImportant(e.target.checked)}
                className="accent-emerald-800"
              />
              <span>Mark as Important Question</span>
            </label>

            <button
              type="submit"
              className="w-full rounded-xl py-2.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Save Question
            </button>
          </form>

          <div
            className="lg:col-span-7 rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold">Saved Question Bank ({filteredQuestions.length})</h2>
              <div className="flex gap-2">
                <select
                  aria-label="Filter questions by subject"
                  value={qFilterSubject}
                  onChange={(e) => setQFilterSubject(e.target.value)}
                  className="rounded-xl border px-2.5 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <option value="all">All Subjects</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter questions by type"
                  value={qFilterType}
                  onChange={(e) => setQFilterType(e.target.value)}
                  className="rounded-xl border px-2.5 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <option value="all">All Types</option>
                  <option value="mcq">MCQ</option>
                  <option value="short">Short Answer</option>
                  <option value="long">Long Answer</option>
                </select>
              </div>
            </div>

            {filteredQuestions.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                <HelpCircle className="mx-auto h-8 w-8 opacity-35 mb-2" />
                No questions in this filter yet. Add questions on the left to build mock tests.
              </div>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {filteredQuestions.map((q) => {
                  const subj = subjects.find((s) => s.id === q.subjectId);
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border p-4 text-sm"
                      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                            <span>{subj?.name ?? 'General'}</span>
                            <span>·</span>
                            <span className="uppercase">{q.type}</span>
                            <span>·</span>
                            <span className="font-mono-tabular">{q.marks} {q.marks === 1 ? 'mark' : 'marks'}</span>
                            {q.important && (
                              <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700">
                                · <Star className="h-3 w-3 fill-amber-500 text-amber-600" /> Important
                              </span>
                            )}
                          </div>
                          <p className="font-semibold">{q.prompt}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeRecord('questions', q.id)}
                          aria-label="Delete question"
                          className="text-red-600 opacity-70 hover:opacity-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        <strong>Answer:</strong> {q.answerText}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: MOCK TEST ENGINE */}
      {tab === 'mock-test' && (
        <div className="space-y-5">
          {!testRunning && !completedResult && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div
                className="lg:col-span-5 rounded-2xl border p-5 space-y-4"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
              >
                <h2 className="text-base font-bold flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4" />
                  Launch Mock Examination
                </h2>
                <div>
                  <label className="block text-xs font-semibold mb-1">Link to Scheduled Exam (optional)</label>
                  <select
                    value={testExamId}
                    onChange={(e) => setTestExamId(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  >
                    <option value="">Standalone Practice Test</option>
                    {examinations.map((ex) => (
                      <option key={ex.id} value={ex.id}>{ex.title}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Subject Scope</label>
                    <select
                      value={testSubjectFilter}
                      onChange={(e) => setTestSubjectFilter(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 text-sm"
                      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                    >
                      <option value="all">All Subjects</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Timer (minutes)</label>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={testDurationMins}
                      onChange={(e) => setTestDurationMins(Math.max(1, Number(e.target.value) || 10))}
                      className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular"
                      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startMockTest}
                  className="w-full rounded-xl py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Start Timed Mock Test
                </button>
              </div>

              <div
                className="lg:col-span-7 rounded-2xl border p-5"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
              >
                <h2 className="text-base font-bold">Previous Test History</h2>
                {mockTests.length === 0 ? (
                  <p className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    No mock tests completed yet. Add questions in Question Bank and launch your first mock test.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto">
                    {mockTests.map((mt) => {
                      const pct = mt.totalMarks > 0 ? Math.round((mt.earnedMarks / mt.totalMarks) * 100) : 0;
                      return (
                        <div
                          key={mt.id}
                          className="flex items-center justify-between rounded-xl border p-3.5 text-sm"
                          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                        >
                          <div>
                            <div className="font-bold">{mt.title}</div>
                            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                              {formatDateLabel(mt.completedAt)} · {mt.questionIds.length} questions
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono-tabular font-extrabold">
                              {mt.earnedMarks}/{mt.totalMarks} ({pct}%)
                            </span>
                            <button
                              type="button"
                              onClick={() => removeRecord('mockTests', mt.id)}
                              aria-label="Delete test record"
                              className="text-red-600 opacity-70 hover:opacity-100"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Active Mock Test Runner */}
          {testRunning && activeAttemptQuestions[currentQIdx] && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div
                className="lg:col-span-8 rounded-2xl border p-6 space-y-5"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Question {currentQIdx + 1} of {activeAttemptQuestions.length} ·{' '}
                    {activeAttemptQuestions[currentQIdx].marks} marks
                  </span>
                  <span className="font-mono-tabular rounded-xl px-3 py-1 text-sm font-bold" style={{ backgroundColor: 'var(--accent-peach)' }}>
                    {String(Math.floor(testSecondsLeft / 60)).padStart(2, '0')}:
                    {String(testSecondsLeft % 60).padStart(2, '0')}
                  </span>
                </div>

                <h3 className="text-lg font-bold">{activeAttemptQuestions[currentQIdx].prompt}</h3>

                {activeAttemptQuestions[currentQIdx].type === 'mcq' &&
                activeAttemptQuestions[currentQIdx].options ? (
                  <div className="space-y-2.5">
                    {activeAttemptQuestions[currentQIdx].options!.map((opt, i) => {
                      const selected = answers[activeAttemptQuestions[currentQIdx].id] === i;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [activeAttemptQuestions[currentQIdx].id]: i,
                            }))
                          }
                          className="flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm font-medium transition-colors"
                          style={{
                            backgroundColor: selected ? 'var(--accent-light-sage)' : 'var(--bg-canvas)',
                            borderColor: selected ? 'var(--accent-secondary)' : 'var(--border-subtle)',
                          }}
                        >
                          <span className="font-mono-tabular font-bold">{String.fromCharCode(65 + i)}.</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    rows={5}
                    value={String(answers[activeAttemptQuestions[currentQIdx].id] ?? '')}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [activeAttemptQuestions[currentQIdx].id]: e.target.value,
                      }))
                    }
                    placeholder="Type your written answer here..."
                    className="w-full rounded-xl border p-3 text-sm"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={currentQIdx === 0}
                      onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
                      className="rounded-xl border px-4 py-2 text-xs font-semibold disabled:opacity-40"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={currentQIdx === activeAttemptQuestions.length - 1}
                      onClick={() =>
                        setCurrentQIdx((i) => Math.min(activeAttemptQuestions.length - 1, i + 1))
                      }
                      className="rounded-xl border px-4 py-2 text-xs font-semibold disabled:opacity-40"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      Next
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const qId = activeAttemptQuestions[currentQIdx].id;
                        setFlagged((prev) => {
                          const next = new Set(prev);
                          if (next.has(qId)) next.delete(qId);
                          else next.add(qId);
                          return next;
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: flagged.has(activeAttemptQuestions[currentQIdx].id)
                          ? 'var(--accent-yellow)'
                          : 'transparent',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Mark for Review
                    </button>
                    <button
                      type="button"
                      onClick={submitMockTest}
                      className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      Submit Examination
                    </button>
                  </div>
                </div>
              </div>

              {/* Question Navigator */}
              <div
                className="lg:col-span-4 rounded-2xl border p-5 self-start"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
              >
                <h3 className="text-sm font-bold">Question Navigator</h3>
                <div className="mt-3 grid grid-cols-5 gap-2">
                  {activeAttemptQuestions.map((q, idx) => {
                    const isCurrent = idx === currentQIdx;
                    const isAnswered = answers[q.id] !== undefined && answers[q.id] !== '';
                    const isFlagged = flagged.has(q.id);
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentQIdx(idx)}
                        className="rounded-lg border py-2 font-mono-tabular text-xs font-bold"
                        style={{
                          backgroundColor: isCurrent
                            ? 'var(--accent-primary)'
                            : isFlagged
                              ? 'var(--accent-yellow)'
                              : isAnswered
                                ? 'var(--accent-light-sage)'
                                : 'var(--bg-canvas)',
                          color: isCurrent ? '#FFFFFF' : 'var(--text-primary)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Completed Test Results & Subjective Evaluation */}
          {completedResult && (
            <div
              className="rounded-2xl border p-6 space-y-5"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold">Examination Results — {completedResult.title}</h2>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Score: <strong className="font-mono-tabular">{completedResult.earnedMarks} / {completedResult.totalMarks}</strong>{' '}
                    ({completedResult.totalMarks > 0 ? Math.round((completedResult.earnedMarks / completedResult.totalMarks) * 100) : 0}%)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCompletedResult(null)}
                  className="rounded-xl border px-4 py-2 text-xs font-semibold"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Back to Mock Tests
                </button>
              </div>

              <div className="space-y-3">
                {completedResult.questionIds.map((qId, idx) => {
                  const q = questions.find((item) => item.id === qId);
                  if (!q) return null;
                  const userAns = completedResult.answers[q.id];
                  const isMcqCorrect = q.type === 'mcq' && userAns === q.correctOptionIndex;

                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border p-4 text-sm space-y-2"
                      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">
                          Q{idx + 1}. {q.prompt}
                        </span>
                        <span className="font-mono-tabular text-xs font-bold">
                          {q.type === 'mcq'
                            ? isMcqCorrect
                              ? `Correct (+${q.marks})`
                              : `Incorrect (0/${q.marks})`
                            : `${q.marks} marks (Subjective)`}
                        </span>
                      </div>

                      {q.type === 'mcq' ? (
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          Your answer:{' '}
                          <strong>
                            {typeof userAns === 'number' && q.options ? q.options[userAns] : 'Unanswered'}
                          </strong>{' '}
                          · Correct answer: <strong>{q.answerText}</strong>
                        </div>
                      ) : (
                        <div className="space-y-2 text-xs">
                          <p>
                            <strong>Your response:</strong> {String(userAns || 'No written response')}
                          </p>
                          <p style={{ color: 'var(--text-secondary)' }}>
                            <strong>Model answer:</strong> {q.answerText}
                          </p>
                          <div className="flex items-center gap-2">
                            <label className="font-semibold">Self-assessed marks (0–{q.marks}):</label>
                            <input
                              type="number"
                              min={0}
                              max={q.marks}
                              value={manualMarksDraft[q.id] ?? 0}
                              onChange={(e) =>
                                setManualMarksDraft((prev) => ({
                                  ...prev,
                                  [q.id]: Math.min(q.marks, Math.max(0, Number(e.target.value) || 0)),
                                }))
                              }
                              className="w-20 rounded-lg border px-2 py-1 font-mono-tabular"
                              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {completedResult.questionIds.some(
                (id) => questions.find((q) => q.id === id)?.type !== 'mcq'
              ) && (
                <button
                  type="button"
                  onClick={saveSubjectiveMarks}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Save Subjective Marks
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
