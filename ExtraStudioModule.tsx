import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  FlaskConical,
  FolderLock,
  FolderKanban,
  GitBranch,
  GraduationCap,
  Link2,
  Network,
  PenTool,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  Wallet,
} from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import { ModuleIconBadge } from '../components/ModuleIconBadge';
import type {
  BellPeriod,
  DailyReflection,
  ExpenseRecord,
  ExtraStudioTab,
  FormulaRecord,
  HomeworkInboxItem,
  MarksRecord,
  MindMapDocument,
  MindMapNode,
  MockTestAttempt,
  ProjectItem,
  ReadingBook,
  UploadedDocument,
} from '../types/study';
import { analyzeWeakTopics, buildSmartDayPlan } from '../utils/auraLogic';
import { toDateKey } from '../utils/studyLogic';

const NODE_COLORS = ['#E5EFE2', '#F8E5D5', '#F5EACB', '#DCEFF3', '#E9E4F5'];

const HUB_TABS: Array<{ id: ExtraStudioTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'smart-day-planner', label: 'Smart Day Planner', icon: CalendarClock },
  { id: 'daily-reflection', label: 'Student Journal', icon: PenTool },
  { id: 'digital-locker', label: 'Digital Locker', icon: FolderLock },
  { id: 'document-corner', label: 'PDF Study Desk', icon: FileUp },
  { id: 'formula-vault', label: 'Formula Vault', icon: FlaskConical },
  { id: 'project-manager', label: 'Project Manager', icon: FolderKanban },
  { id: 'homework-inbox', label: 'Homework Inbox', icon: ClipboardCheck },
  { id: 'school-bell', label: 'School Bell', icon: BellRing },
  { id: 'marks-tracker', label: 'Marks Tracker', icon: GraduationCap },
  { id: 'reading-tracker', label: 'Reading Tracker', icon: BookOpen },
  { id: 'expense-tracker', label: 'Expense Tracker', icon: Wallet },
  { id: 'knowledge-graph', label: 'Knowledge Galaxy', icon: Network },
  { id: 'weak-topics', label: 'Weak Topic Finder', icon: AlertCircle },
  { id: 'mind-maps', label: 'Mind Maps', icon: GitBranch },
  { id: 'quiz-arena', label: 'Quiz Arena', icon: Trophy },
];

export const ExtraStudioModule: React.FC = () => {
  const {
    extraTab,
    setExtraTab,
    subjects,
    chapters,
    notes,
    tasks,
    questions,
    flashcards,
    mindMaps,
    readingBooks,
    reflections,
    mockTests,
    revisionPlans,
    timetable,
    uploadedDocuments,
    formulas,
    expenses,
    projects,
    homeworkItems,
    marksRecords,
    bellPeriods,
    upsertRecord,
    removeRecord,
    requestConfirm,
    notify,
    formatDateLabel,
  } = useStudy();

  const todayKey = toDateKey();

  // ---------------- SMART DAY PLANNER ----------------
  const dayPlanBlocks = useMemo(
    () => buildSmartDayPlan({ tasks, revisionPlans, timetable, todayKey }),
    [tasks, revisionPlans, timetable, todayKey]
  );

  // ---------------- WEAK TOPIC FINDER ----------------
  const weakTopicInsights = useMemo(
    () => analyzeWeakTopics({ subjects, mockTests, questions }),
    [subjects, mockTests, questions]
  );

  // ---------------- FORMULA VAULT ----------------
  const [fSubjectId, setFSubjectId] = useState(subjects[0]?.id ?? '');
  const [fTitle, setFTitle] = useState('');
  const [fExpr, setFExpr] = useState('');
  const [fVars, setFVars] = useState('');
  const [fSearch, setFSearch] = useState('');

  const handleSaveFormula = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fTitle.trim() || !fExpr.trim()) return;
    const item: FormulaRecord = {
      id: createUid('form'),
      subjectId: fSubjectId || undefined,
      title: fTitle.trim(),
      expression: fExpr.trim(),
      variables: fVars.trim() || undefined,
      favourite: false,
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('formulas', item);
    setFTitle('');
    setFExpr('');
    setFVars('');
    notify('Formula Added', `"${item.title}" stored in Formula Vault.`, 'success');
  };

  // ---------------- PROJECT MANAGER ----------------
  const [projTitle, setProjTitle] = useState('');
  const [projSubjectId, setProjSubjectId] = useState(subjects[0]?.id ?? '');
  const [projDue, setProjDue] = useState(todayKey);
  const [projStepInput, setProjStepInput] = useState('');

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;
    const steps = projStepInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((title) => ({ id: createUid('step'), title, completed: false }));
    const item: ProjectItem = {
      id: createUid('proj'),
      title: projTitle.trim(),
      subjectId: projSubjectId || undefined,
      dueDate: projDue || todayKey,
      status: 'Active',
      steps,
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('projects', item);
    setProjTitle('');
    setProjStepInput('');
    notify('Project Created', `"${item.title}" added to Project Manager.`, 'success');
  };

  // ---------------- HOMEWORK INBOX ----------------
  const [hwTitle, setHwTitle] = useState('');
  const [hwSubjectId, setHwSubjectId] = useState(subjects[0]?.id ?? '');
  const [hwDue, setHwDue] = useState(todayKey);

  const handleSaveHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwTitle.trim()) return;
    const item: HomeworkInboxItem = {
      id: createUid('hw'),
      title: hwTitle.trim(),
      subjectId: hwSubjectId || undefined,
      assignedDate: todayKey,
      dueDate: hwDue || todayKey,
      status: 'New',
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('homeworkItems', item);
    setHwTitle('');
    notify('Homework Added', `"${item.title}" added to Homework Inbox.`, 'success');
  };

  // ---------------- SCHOOL BELL ----------------
  const [bellLabel, setBellLabel] = useState('');
  const [bellStart, setBellStart] = useState('08:30');
  const [bellEnd, setBellEnd] = useState('09:15');
  const [bellKind, setBellKind] = useState<BellPeriod['kind']>('Class');

  const handleSaveBell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bellLabel.trim()) return;
    const item: BellPeriod = {
      id: createUid('bell'),
      label: bellLabel.trim(),
      startTime: bellStart,
      endTime: bellEnd,
      kind: bellKind,
    };
    await upsertRecord('bellPeriods', item);
    setBellLabel('');
    notify('Bell Slot Saved', `"${item.label}" added.`, 'success');
  };

  // ---------------- MARKS TRACKER ----------------
  const [mkSubjectId, setMkSubjectId] = useState(subjects[0]?.id ?? '');
  const [mkName, setMkName] = useState('');
  const [mkScored, setMkScored] = useState('42');
  const [mkMax, setMkMax] = useState('50');
  const [mkDate, setMkDate] = useState(todayKey);

  const handleSaveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mkName.trim()) return;
    const item: MarksRecord = {
      id: createUid('mk'),
      subjectId: mkSubjectId || undefined,
      assessmentName: mkName.trim(),
      scoredMarks: Math.max(0, Number(mkScored) || 0),
      maxMarks: Math.max(1, Number(mkMax) || 100),
      date: mkDate || todayKey,
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('marksRecords', item);
    setMkName('');
    notify('Marks Logged', `"${item.assessmentName}" saved.`, 'success');
  };

  // ---------------- EXPENSE TRACKER ----------------
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseRecord['category']>('Books');
  const [expAmount, setExpAmount] = useState('150');
  const [expDate, setExpDate] = useState(todayKey);

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim()) return;
    const item: ExpenseRecord = {
      id: createUid('exp'),
      title: expTitle.trim(),
      category: expCategory,
      amount: Math.max(0, Number(expAmount) || 0),
      date: expDate || todayKey,
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('expenses', item);
    setExpTitle('');
    notify('Expense Saved', `"${item.title}" logged locally.`, 'success');
  };

  // ---------------- DIGITAL LOCKER ----------------
  const [lockerFolder, setLockerFolder] = useState<NonNullable<UploadedDocument['folder']>>('Certificates');
  const lockerInputRef = useRef<HTMLInputElement | null>(null);

  // ---------------- EXISTING 6 TABS ----------------
  const [activeMapId, setActiveMapId] = useState<string>(mindMaps[0]?.id ?? '');
  const [mapTitle, setMapTitle] = useState('Study Concept Map');
  const [nodes, setNodes] = useState<MindMapNode[]>([
    { id: 'n1', label: 'Central Topic', x: 260, y: 150, color: '#E5EFE2' },
  ]);
  const [edges, setEdges] = useState<Array<{ id: string; from: string; to: string }>>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('n1');
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [nodeLabelInput, setNodeLabelInput] = useState('');

  useEffect(() => {
    const found = mindMaps.find((m) => m.id === activeMapId);
    if (found) {
      setMapTitle(found.title);
      setNodes(found.nodes);
      setEdges(found.edges);
    }
  }, [activeMapId, mindMaps]);

  const addMindMapNode = () => {
    const label = nodeLabelInput.trim() || `Concept ${nodes.length + 1}`;
    const newNode: MindMapNode = {
      id: createUid('node'),
      label,
      x: 100 + ((nodes.length * 75) % 420),
      y: 80 + ((nodes.length * 55) % 240),
      color: NODE_COLORS[nodes.length % NODE_COLORS.length],
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(newNode.id);
    setNodeLabelInput('');
  };

  const saveMindMap = async () => {
    const id = activeMapId || createUid('mm');
    const doc: MindMapDocument = {
      id,
      title: mapTitle.trim() || 'Untitled Mind Map',
      nodes,
      edges,
      updatedAt: new Date().toISOString(),
    };
    await upsertRecord('mindMaps', doc);
    setActiveMapId(id);
    notify('Mind Map Saved', `"${doc.title}" saved to IndexedDB.`, 'success');
  };

  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookTotalPages, setBookTotalPages] = useState('250');
  const [bookPagesDone, setBookPagesDone] = useState('0');
  const [bookStatus, setBookStatus] = useState<ReadingBook['status']>('Reading');
  const [bookNotes, setBookNotes] = useState('');

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim()) return;
    const tot = Math.max(1, Number(bookTotalPages) || 1);
    const done = Math.min(tot, Math.max(0, Number(bookPagesDone) || 0));
    const book: ReadingBook = {
      id: createUid('book'),
      title: bookTitle.trim(),
      author: bookAuthor.trim() || 'Unknown Author',
      totalPages: tot,
      pagesCompleted: done,
      status: done >= tot ? 'Completed' : bookStatus,
      notes: bookNotes.trim(),
      updatedAt: new Date().toISOString(),
    };
    await upsertRecord('readingBooks', book);
    setBookTitle('');
    setBookAuthor('');
    setBookNotes('');
    notify('Book Added', `"${book.title}" added to bookshelf.`, 'success');
  };

  const [refDate, setRefDate] = useState(todayKey);
  const [wentWell, setWentWell] = useState('');
  const [learned, setLearned] = useState('');
  const [difficult, setDifficult] = useState('');
  const [improve, setImprove] = useState('');
  const [tomorrowGoals, setTomorrowGoals] = useState('');

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wentWell.trim() && !learned.trim()) {
      notify('Add Reflection', 'Write at least what went well or what you learned.', 'warning');
      return;
    }
    const rec: DailyReflection = {
      id: createUid('ref'),
      date: refDate,
      wentWell: wentWell.trim(),
      learned: learned.trim(),
      difficult: difficult.trim(),
      improve: improve.trim(),
      tomorrowGoals: tomorrowGoals.trim(),
      updatedAt: new Date().toISOString(),
    };
    await upsertRecord('reflections', rec);
    setWentWell('');
    setLearned('');
    setDifficult('');
    setImprove('');
    setTomorrowGoals('');
    notify('Reflection Saved', `Logged reflection for ${formatDateLabel(refDate)}.`, 'success');
  };

  const [quizSubjectId, setQuizSubjectId] = useState('all');
  const [quizDifficultyMarks, setQuizDifficultyMarks] = useState<'all' | '1' | '2' | '3' | '5'>('all');
  const [quizTimed, setQuizTimed] = useState(true);
  const [quizQuestions, setQuizQuestions] = useState<typeof questions>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number | string>>({});
  const [quizActive, setQuizActive] = useState(false);
  const [quizSecs, setQuizSecs] = useState(300);
  const [quizFinished, setQuizFinished] = useState<MockTestAttempt | null>(null);

  useEffect(() => {
    if (!quizActive || !quizTimed) return;
    const id = window.setInterval(() => {
      setQuizSecs((s) => {
        if (s <= 1) {
          void finishQuiz();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [quizActive, quizTimed]); // eslint-disable-line react-hooks/exhaustive-deps

  const startQuiz = () => {
    const pool = questions.filter((q) => {
      if (quizSubjectId !== 'all' && q.subjectId !== quizSubjectId) return false;
      if (quizDifficultyMarks !== 'all' && String(q.marks) !== quizDifficultyMarks) return false;
      return true;
    });
    if (pool.length === 0) {
      notify('No Questions', 'Add questions in Exam Centre Question Bank first.', 'warning');
      return;
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    setQuizQuestions(shuffled);
    setQuizAnswers({});
    setQuizFinished(null);
    setQuizSecs(shuffled.length * 60);
    setQuizActive(true);
  };

  const finishQuiz = async () => {
    setQuizActive(false);
    let total = 0;
    let earned = 0;
    for (const q of quizQuestions) {
      total += q.marks;
      if (q.type === 'mcq' && quizAnswers[q.id] === q.correctOptionIndex) {
        earned += q.marks;
      }
    }
    const attempt: MockTestAttempt = {
      id: createUid('quiz'),
      title: 'Quiz Arena Challenge',
      subjectId: quizSubjectId === 'all' ? undefined : quizSubjectId,
      questionIds: quizQuestions.map((q) => q.id),
      answers: quizAnswers,
      manualMarks: {},
      flaggedIds: [],
      totalMarks: total,
      earnedMarks: earned,
      durationSeconds: quizQuestions.length * 60 - quizSecs,
      mode: 'quiz',
      completedAt: new Date().toISOString(),
    };
    await upsertRecord('mockTests', attempt);
    setQuizFinished(attempt);
  };

  const [selectedGraphInfo, setSelectedGraphInfo] = useState<string>('Click any node in the Knowledge Galaxy to inspect connections.');
  const graphNodes = useMemo(() => {
    const list: Array<{ id: string; label: string; kind: string; x: number; y: number; color: string; parentX?: number; parentY?: number }> = [];
    const cx = 320;
    const cy = 200;
    subjects.forEach((subj, sIdx) => {
      const angle = (sIdx / Math.max(1, subjects.length)) * Math.PI * 2;
      const sx = cx + Math.cos(angle) * 115;
      const sy = cy + Math.sin(angle) * 95;
      list.push({ id: subj.id, label: subj.name, kind: 'Subject', x: sx, y: sy, color: subj.color || '#193D32' });
      chapters
        .filter((c) => c.subjectId === subj.id)
        .slice(0, 3)
        .forEach((ch, cIdx) => {
          const ca = angle + (cIdx - 1) * 0.45;
          list.push({
            id: ch.id,
            label: ch.title,
            kind: 'Chapter',
            x: sx + Math.cos(ca) * 95,
            y: sy + Math.sin(ca) * 78,
            color: '#A8C6A2',
            parentX: sx,
            parentY: sy,
          });
        });
      notes
        .filter((n) => !n.deletedAt && n.subjectId === subj.id)
        .slice(0, 2)
        .forEach((nt, nIdx) => {
          const na = angle + (nIdx === 0 ? -0.7 : 0.7);
          list.push({
            id: nt.id,
            label: nt.title,
            kind: 'Note',
            x: sx + Math.cos(na) * 80,
            y: sy + Math.sin(na) * 65,
            color: '#F5EACB',
            parentX: sx,
            parentY: sy,
          });
        });
    });
    return list;
  }, [subjects, chapters, notes]);

  const [docSubjectId, setDocSubjectId] = useState(subjects[0]?.id ?? '');
  const [previewDoc, setPreviewDoc] = useState<UploadedDocument | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadDocument = (
    e: React.ChangeEvent<HTMLInputElement>,
    folder?: UploadedDocument['folder']
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      notify('File Too Large', 'Keep files under 15 MB for smooth local storage.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const doc: UploadedDocument = {
        id: createUid('doc'),
        subjectId: docSubjectId || undefined,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        dataUrl,
        folder,
        uploadedAt: new Date().toISOString(),
      };
      await upsertRecord('uploadedDocuments', doc);
      setPreviewDoc(doc);
      notify('File Saved Locally', `"${file.name}" saved in IndexedDB.`, 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ModuleIconBadge route="extra-studio" size="lg" />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Aura Productivity Hub</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            15 integrated study utilities: Smart Day Planner, Formula Vault, Project Manager, Marks, Expenses, Locker, PDF Desk, Weak Topics & Mind Maps.
          </p>
        </div>
      </div>

      {/* Scrollable/Wrap Tab Strip */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl p-2" style={{ backgroundColor: 'var(--bg-card-muted)' }}>
        {HUB_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setExtraTab(id)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
            style={{
              backgroundColor: extraTab === id ? 'var(--accent-primary)' : 'transparent',
              color: extraTab === id ? '#FFFFFF' : 'var(--text-primary)',
            }}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* 1. SMART DAY PLANNER */}
      {extraTab === 'smart-day-planner' && (
        <div className="aura-card rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold">Smart Day Planner (Generated from Real Tasks, Revisions & Timetable)</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Automatically matches pending tasks and due chapter revisions into your free timetable windows today.
            </p>
          </div>
          {dayPlanBlocks.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Add tasks or due chapter revisions to generate structured time blocks automatically.
            </p>
          ) : (
            <div className="space-y-2.5">
              {dayPlanBlocks.map((b, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                >
                  <div>
                    <div className="font-bold text-sm">{b.suggestedTitle}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>
                      {b.kind === 'task' ? 'Task Priority' : 'Revision Due'} · {b.priorityLabel}
                    </div>
                  </div>
                  <div className="font-mono-tabular font-bold rounded-lg px-3 py-1" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
                    {b.slotStart} – {b.slotEnd} ({b.durationMinutes}m)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. FORMULA VAULT */}
      {extraTab === 'formula-vault' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveFormula} className="lg:col-span-4 aura-card rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-sm font-bold">Add Formula</h2>
            <select value={fSubjectId} onChange={(e) => setFSubjectId(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="text" value={fTitle} onChange={(e) => setFTitle(e.target.value)} placeholder="Formula name *" className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <input type="text" value={fExpr} onChange={(e) => setFExpr(e.target.value)} placeholder="Expression (e.g. F = m * a) *" className="w-full rounded-xl border px-3 py-2 text-xs font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <input type="text" value={fVars} onChange={(e) => setFVars(e.target.value)} placeholder="Variables & units (optional)" className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <button type="submit" className="w-full rounded-xl py-2 text-xs font-bold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
              Save Formula
            </button>
          </form>
          <div className="lg:col-span-8 space-y-3">
            <input type="text" value={fSearch} onChange={(e) => setFSearch(e.target.value)} placeholder="Search stored formulas..." className="w-full rounded-xl border px-3.5 py-2 text-xs" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {formulas
                .filter((f) => f.title.toLowerCase().includes(fSearch.toLowerCase()) || f.expression.toLowerCase().includes(fSearch.toLowerCase()))
                .map((f) => {
                  const sName = subjects.find((s) => s.id === f.subjectId)?.name ?? 'General';
                  return (
                    <div key={f.id} className="aura-card rounded-2xl p-4 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold" style={{ color: 'var(--accent-secondary)' }}>{sName}</span>
                        <button type="button" onClick={() => void removeRecord('formulas', f.id)} className="text-red-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="text-sm font-extrabold">{f.title}</div>
                      <div className="rounded-lg p-2 font-mono-tabular text-xs font-bold" style={{ backgroundColor: 'var(--accent-light-sage)' }}>{f.expression}</div>
                      {f.variables && <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{f.variables}</p>}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* 3. PROJECT MANAGER */}
      {extraTab === 'project-manager' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveProject} className="lg:col-span-4 aura-card rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-sm font-bold">New Academic Project</h2>
            <input type="text" value={projTitle} onChange={(e) => setProjTitle(e.target.value)} placeholder="Project title *" className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <select value={projSubjectId} onChange={(e) => setProjSubjectId(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="date" value={projDue} onChange={(e) => setProjDue(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <input type="text" value={projStepInput} onChange={(e) => setProjStepInput(e.target.value)} placeholder="Milestones (comma-separated)" className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <button type="submit" className="w-full rounded-xl py-2 text-xs font-bold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
              Create Project
            </button>
          </form>
          <div className="lg:col-span-8 space-y-3">
            {projects.map((p) => (
              <div key={p.id} className="aura-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-extrabold">{p.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Due {formatDateLabel(p.dueDate)} · {p.status}</div>
                  </div>
                  <button type="button" onClick={() => void removeRecord('projects', p.id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                {p.steps.length > 0 && (
                  <div className="space-y-1">
                    {p.steps.map((st) => (
                      <label key={st.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.completed}
                          onChange={() => {
                            const updatedSteps = p.steps.map((x) => x.id === st.id ? { ...x, completed: !x.completed } : x);
                            void upsertRecord('projects', {
                              ...p,
                              steps: updatedSteps,
                              status: updatedSteps.every((x) => x.completed) ? 'Completed' : 'Active',
                            });
                          }}
                        />
                        <span className={st.completed ? 'line-through opacity-60' : ''}>{st.title}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. HOMEWORK INBOX */}
      {extraTab === 'homework-inbox' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveHomework} className="lg:col-span-4 aura-card rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-sm font-bold">Log Assigned Homework</h2>
            <input type="text" value={hwTitle} onChange={(e) => setHwTitle(e.target.value)} placeholder="Homework title *" className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <select value={hwSubjectId} onChange={(e) => setHwSubjectId(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="date" value={hwDue} onChange={(e) => setHwDue(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <button type="submit" className="w-full rounded-xl py-2 text-xs font-bold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Add to Inbox</button>
          </form>
          <div className="lg:col-span-8 space-y-2.5">
            {homeworkItems.map((hw) => (
              <div key={hw.id} className="aura-card rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="text-sm font-bold">{hw.title}</div>
                  <div style={{ color: 'var(--text-secondary)' }}>Due {formatDateLabel(hw.dueDate)} · Status: <strong>{hw.status}</strong></div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void upsertRecord('homeworkItems', { ...hw, status: hw.status === 'New' ? 'In Progress' : hw.status === 'In Progress' ? 'Submitted' : 'New' })}
                    className="rounded-lg border px-2.5 py-1 font-semibold hover:bg-black/5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    Cycle Status
                  </button>
                  <button type="button" onClick={() => void removeRecord('homeworkItems', hw.id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. SCHOOL BELL */}
      {extraTab === 'school-bell' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveBell} className="lg:col-span-4 aura-card rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-sm font-bold">Add Bell Schedule Slot</h2>
            <input type="text" value={bellLabel} onChange={(e) => setBellLabel(e.target.value)} placeholder="Period name (e.g. Period 1 Math)" className="w-full rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <div className="grid grid-cols-2 gap-2">
              <input type="time" value={bellStart} onChange={(e) => setBellStart(e.target.value)} className="rounded-xl border px-2 py-1.5 text-xs" />
              <input type="time" value={bellEnd} onChange={(e) => setBellEnd(e.target.value)} className="rounded-xl border px-2 py-1.5 text-xs" />
            </div>
            <select value={bellKind} onChange={(e) => setBellKind(e.target.value as BellPeriod['kind'])} className="w-full rounded-xl border px-3 py-2 text-xs">
              <option value="Class">Class</option>
              <option value="Study">Study</option>
              <option value="Break">Break</option>
              <option value="Lunch">Lunch</option>
            </select>
            <button type="submit" className="w-full rounded-xl py-2 text-xs font-bold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Save Bell Period</button>
          </form>
          <div className="lg:col-span-8 space-y-2">
            {[...bellPeriods].sort((a, b) => a.startTime.localeCompare(b.startTime)).map((bp) => (
              <div key={bp.id} className="aura-card rounded-xl px-4 py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-sm">{bp.label}</span>
                  <span className="ml-2 opacity-75">({bp.kind})</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular font-bold">{bp.startTime} – {bp.endTime}</span>
                  <button type="button" onClick={() => void removeRecord('bellPeriods', bp.id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. MARKS TRACKER */}
      {extraTab === 'marks-tracker' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveMarks} className="lg:col-span-4 aura-card rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-sm font-bold">Record Marks / Grades</h2>
            <select value={mkSubjectId} onChange={(e) => setMkSubjectId(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs">
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="text" value={mkName} onChange={(e) => setMkName(e.target.value)} placeholder="Test / Unit exam title *" className="w-full rounded-xl border px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={mkScored} onChange={(e) => setMkScored(e.target.value)} placeholder="Scored" className="rounded-xl border px-3 py-1.5 text-xs" />
              <input type="number" value={mkMax} onChange={(e) => setMkMax(e.target.value)} placeholder="Max marks" className="rounded-xl border px-3 py-1.5 text-xs" />
            </div>
            <input type="date" value={mkDate} onChange={(e) => setMkDate(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs" />
            <button type="submit" className="w-full rounded-xl py-2 text-xs font-bold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Save Score</button>
          </form>
          <div className="lg:col-span-8 space-y-2.5">
            {marksRecords.map((m) => {
              const pct = Math.round((m.scoredMarks / Math.max(1, m.maxMarks)) * 100);
              return (
                <div key={m.id} className="aura-card rounded-xl px-4 py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-sm">{m.assessmentName}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>{formatDateLabel(m.date)}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular font-extrabold">{m.scoredMarks} / {m.maxMarks} ({pct}%)</span>
                    <button type="button" onClick={() => void removeRecord('marksRecords', m.id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 7. EXPENSE TRACKER */}
      {extraTab === 'expense-tracker' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveExpense} className="lg:col-span-4 aura-card rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-sm font-bold">Student Expense Log</h2>
            <input type="text" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Item description *" className="w-full rounded-xl border px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <select value={expCategory} onChange={(e) => setExpCategory(e.target.value as ExpenseRecord['category'])} className="rounded-xl border px-2 py-1.5 text-xs">
                <option value="Books">Books</option>
                <option value="Stationery">Stationery</option>
                <option value="Transport">Transport</option>
                <option value="Snacks">Snacks</option>
                <option value="Courses">Courses</option>
                <option value="Other">Other</option>
              </select>
              <input type="number" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} placeholder="Amount" className="rounded-xl border px-2 py-1.5 text-xs" />
            </div>
            <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-xs" />
            <button type="submit" className="w-full rounded-xl py-2 text-xs font-bold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Add Expense</button>
          </form>
          <div className="lg:col-span-8 space-y-3">
            <div className="aura-card rounded-2xl p-4 text-xs font-bold">
              Total Logged: <span className="font-mono-tabular text-base ml-1">{expenses.reduce((s, e) => s + e.amount, 0).toFixed(2)}</span>
            </div>
            {expenses.map((ex) => (
              <div key={ex.id} className="aura-card rounded-xl px-4 py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-sm">{ex.title}</div>
                  <div style={{ color: 'var(--text-secondary)' }}>{ex.category} · {formatDateLabel(ex.date)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular font-bold">{ex.amount.toFixed(2)}</span>
                  <button type="button" onClick={() => void removeRecord('expenses', ex.id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. DIGITAL LOCKER */}
      {extraTab === 'digital-locker' && (
        <div className="aura-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Digital Student Locker (100% Free Local File Vault)</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Organize certificates, past papers, projects, and handouts locally in IndexedDB.
              </p>
            </div>
            <div className="flex gap-2">
              <select value={lockerFolder} onChange={(e) => setLockerFolder(e.target.value as NonNullable<UploadedDocument['folder']>)} className="rounded-xl border px-3 py-2 text-xs">
                <option value="Certificates">Certificates</option>
                <option value="Notes">Notes</option>
                <option value="Projects">Projects</option>
                <option value="Past Papers">Past Papers</option>
                <option value="Other">Other</option>
              </select>
              <button type="button" onClick={() => lockerInputRef.current?.click()} className="rounded-xl px-4 py-2 text-xs font-bold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
                Upload to Locker
              </button>
              <input ref={lockerInputRef} type="file" accept=".pdf,image/*,.txt,.md" onChange={(e) => handleUploadDocument(e, lockerFolder)} className="hidden" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {uploadedDocuments.map((d) => (
              <div key={d.id} className="rounded-xl border p-3.5 text-xs space-y-2" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-bold">{d.name}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>{d.folder || 'Notes'} · {Math.round(d.sizeBytes / 1024)} KB</div>
                  </div>
                  <button type="button" onClick={() => void removeRecord('uploadedDocuments', d.id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                <a href={d.dataUrl} download={d.name} className="inline-block rounded-lg border px-2.5 py-1 font-semibold hover:bg-black/5" style={{ borderColor: 'var(--border-subtle)' }}>
                  Download Copy
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. WEAK TOPIC FINDER */}
      {extraTab === 'weak-topics' && (
        <div className="aura-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-700" />
            Weak Topic Finder (Calculated from Real Mock Tests)
          </h2>
          {weakTopicInsights.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              No subjects currently averaging under 75% in your saved Mock Tests / Quiz Arena history.
            </p>
          ) : (
            <div className="space-y-2.5">
              {weakTopicInsights.map((w) => (
                <div key={w.subjectId} className="flex items-center justify-between rounded-xl border p-3.5 text-xs" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--accent-peach)' }}>
                  <div>
                    <div className="font-extrabold text-sm">{w.subjectName}</div>
                    <div>{w.attemptsCount} attempts · {w.lowScoreCount} below 65%</div>
                  </div>
                  <div className="font-mono-tabular text-lg font-extrabold">{w.averagePercent}% avg</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EXISTING 6 TABS PRESERVED */}
      {extraTab === 'mind-maps' && (
        <div className="space-y-4">
          <div className="aura-card rounded-2xl p-4 flex flex-wrap items-center gap-2.5">
            <input type="text" value={mapTitle} onChange={(e) => setMapTitle(e.target.value)} aria-label="Mind map title" className="rounded-xl border px-3 py-1.5 text-xs font-bold" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <input type="text" value={nodeLabelInput} onChange={(e) => setNodeLabelInput(e.target.value)} placeholder="New node label..." className="rounded-xl border px-3 py-1.5 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <button type="button" onClick={addMindMapNode} className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
              <Plus className="h-3.5 w-3.5" /> Add Node
            </button>
            {selectedNodeId && (
              <>
                <button type="button" onClick={() => setConnectFromId(selectedNodeId)} className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: connectFromId ? 'var(--accent-yellow)' : 'transparent', borderColor: 'var(--border-subtle)' }}>
                  <Link2 className="h-3.5 w-3.5" /> {connectFromId ? 'Click Target Node' : 'Connect From Selected'}
                </button>
                {nodes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
                      setEdges((prev) => prev.filter((e) => e.from !== selectedNodeId && e.to !== selectedNodeId));
                      setSelectedNodeId(null);
                    }}
                    className="rounded-xl border px-2.5 py-1.5 text-xs font-semibold text-red-600"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    Delete Node
                  </button>
                )}
              </>
            )}
            <button type="button" onClick={saveMindMap} className="ml-auto rounded-xl px-4 py-1.5 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-secondary)' }}>
              Save Mind Map
            </button>
          </div>

          <div
            onPointerMove={(e) => {
              if (!draggingNodeId) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.max(10, Math.min(rect.width - 130, e.clientX - rect.left - 60));
              const y = Math.max(10, Math.min(rect.height - 45, e.clientY - rect.top - 20));
              setNodes((prev) => prev.map((n) => (n.id === draggingNodeId ? { ...n, x, y } : n)));
            }}
            onPointerUp={() => setDraggingNodeId(null)}
            className="relative h-[380px] w-full overflow-hidden rounded-2xl border select-none"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <svg className="absolute inset-0 h-full w-full pointer-events-none">
              {edges.map((ed) => {
                const from = nodes.find((n) => n.id === ed.from);
                const to = nodes.find((n) => n.id === ed.to);
                if (!from || !to) return null;
                return <line key={ed.id} x1={from.x + 65} y1={from.y + 20} x2={to.x + 65} y2={to.y + 20} stroke="#193D32" strokeWidth="2" />;
              })}
            </svg>
            {nodes.map((node) => (
              <div
                key={node.id}
                onPointerDown={() => {
                  if (connectFromId && connectFromId !== node.id) {
                    setEdges((prev) => [...prev, { id: createUid('edge'), from: connectFromId, to: node.id }]);
                    setConnectFromId(null);
                  } else {
                    setSelectedNodeId(node.id);
                    setDraggingNodeId(node.id);
                  }
                }}
                style={{ left: node.x, top: node.y, backgroundColor: node.color, borderColor: selectedNodeId === node.id ? '#193D32' : 'var(--border-subtle)' }}
                className="absolute min-w-[130px] cursor-grab rounded-xl border-2 px-3 py-2 text-center text-xs font-bold shadow-sm"
              >
                <input
                  type="text"
                  value={node.label}
                  onChange={(e) => setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, label: e.target.value } : n)))}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="w-full bg-transparent text-center outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {extraTab === 'reading-tracker' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveBook} className="lg:col-span-4 aura-card rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-base font-bold">Add Book to Bookshelf</h2>
            <input type="text" value={bookTitle} onChange={(e) => setBookTitle(e.target.value)} placeholder="Book title *" className="w-full rounded-xl border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <input type="text" value={bookAuthor} onChange={(e) => setBookAuthor(e.target.value)} placeholder="Author" className="w-full rounded-xl border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={0} value={bookPagesDone} onChange={(e) => setBookPagesDone(e.target.value)} className="rounded-xl border px-3 py-1.5 text-xs" />
              <input type="number" min={1} value={bookTotalPages} onChange={(e) => setBookTotalPages(e.target.value)} className="rounded-xl border px-3 py-1.5 text-xs" />
            </div>
            <select value={bookStatus} onChange={(e) => setBookStatus(e.target.value as ReadingBook['status'])} className="w-full rounded-xl border px-3 py-2 text-xs">
              <option value="To Read">To Read</option>
              <option value="Reading">Reading</option>
              <option value="Completed">Completed</option>
            </select>
            <textarea rows={2} value={bookNotes} onChange={(e) => setBookNotes(e.target.value)} placeholder="Key takeaways..." className="w-full rounded-xl border px-3 py-2 text-xs" />
            <button type="submit" className="w-full rounded-xl py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Add Book</button>
          </form>
          <div className="lg:col-span-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {readingBooks.map((b) => {
              const pct = Math.min(100, Math.round((b.pagesCompleted / Math.max(1, b.totalPages)) * 100));
              return (
                <div key={b.id} className="aura-card rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold">{b.title}</h3>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{b.author} · {b.status}</p>
                    </div>
                    <button type="button" onClick={() => void removeRecord('readingBooks', b.id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: 'var(--accent-secondary)' }} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-tabular">{b.pagesCompleted}/{b.totalPages} ({pct}%)</span>
                    <button
                      type="button"
                      onClick={() => void upsertRecord('readingBooks', { ...b, pagesCompleted: Math.min(b.totalPages, b.pagesCompleted + 10), status: b.pagesCompleted + 10 >= b.totalPages ? 'Completed' : 'Reading', updatedAt: new Date().toISOString() })}
                      className="rounded-lg px-2.5 py-1 font-semibold"
                      style={{ backgroundColor: 'var(--accent-light-sage)' }}
                    >
                      +10 pages
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {extraTab === 'daily-reflection' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveReflection} className="lg:col-span-6 aura-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Student Journal & Daily Reflection</h2>
              <input type="date" value={refDate} onChange={(e) => setRefDate(e.target.value)} className="rounded-xl border px-3 py-1 text-xs" />
            </div>
            <textarea rows={2} value={wentWell} onChange={(e) => setWentWell(e.target.value)} placeholder="What went well today?" className="w-full rounded-xl border px-3 py-2 text-xs" />
            <textarea rows={2} value={learned} onChange={(e) => setLearned(e.target.value)} placeholder="What did I learn?" className="w-full rounded-xl border px-3 py-2 text-xs" />
            <textarea rows={2} value={difficult} onChange={(e) => setDifficult(e.target.value)} placeholder="What was challenging?" className="w-full rounded-xl border px-3 py-2 text-xs" />
            <textarea rows={2} value={improve} onChange={(e) => setImprove(e.target.value)} placeholder="What should I adjust tomorrow?" className="w-full rounded-xl border px-3 py-2 text-xs" />
            <textarea rows={2} value={tomorrowGoals} onChange={(e) => setTomorrowGoals(e.target.value)} placeholder="Tomorrow's top priorities" className="w-full rounded-xl border px-3 py-2 text-xs" />
            <button type="submit" className="w-full rounded-xl py-2.5 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Save Reflection</button>
          </form>
          <div className="lg:col-span-6 space-y-3">
            {reflections.map((r) => (
              <div key={r.id} className="aura-card rounded-2xl p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-bold">
                  <span>{formatDateLabel(r.date)}</span>
                  <button type="button" onClick={() => void removeRecord('reflections', r.id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                {r.wentWell && <p><strong>Went well:</strong> {r.wentWell}</p>}
                {r.learned && <p><strong>Learned:</strong> {r.learned}</p>}
                {r.tomorrowGoals && <p><strong>Tomorrow:</strong> {r.tomorrowGoals}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {extraTab === 'quiz-arena' && (
        <div className="aura-card rounded-2xl p-6 space-y-5">
          {!quizActive && !quizFinished && (
            <div className="space-y-4">
              <h2 className="text-base font-bold">Quiz Arena (Powered by Your Question Bank)</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select value={quizSubjectId} onChange={(e) => setQuizSubjectId(e.target.value)} className="rounded-xl border px-3 py-2 text-xs">
                  <option value="all">All Subjects</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select value={quizDifficultyMarks} onChange={(e) => setQuizDifficultyMarks(e.target.value as typeof quizDifficultyMarks)} className="rounded-xl border px-3 py-2 text-xs">
                  <option value="all">All Difficulty Levels</option>
                  <option value="1">1 Mark</option>
                  <option value="2">2 Marks</option>
                  <option value="3">3 Marks</option>
                  <option value="5">5 Marks</option>
                </select>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" checked={quizTimed} onChange={(e) => setQuizTimed(e.target.checked)} className="accent-emerald-800" />
                  <span>Timed Quiz</span>
                </label>
              </div>
              <button type="button" onClick={startQuiz} className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
                <Sparkles className="h-4 w-4" /> Start Randomized Quiz
              </button>
            </div>
          )}
          {quizActive && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Quiz in Progress</h2>
                {quizTimed && <span className="font-mono-tabular rounded-xl px-3 py-1 text-xs font-bold" style={{ backgroundColor: 'var(--accent-peach)' }}>{String(Math.floor(quizSecs / 60)).padStart(2, '0')}:{String(quizSecs % 60).padStart(2, '0')}</span>}
              </div>
              {quizQuestions.map((q, idx) => (
                <div key={q.id} className="rounded-xl border p-4 space-y-2" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
                  <div className="text-sm font-bold">{idx + 1}. {q.prompt}</div>
                  {q.type === 'mcq' && q.options ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oi) => (
                        <button key={oi} type="button" onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: oi }))} className="rounded-lg border px-3 py-2 text-left text-xs font-medium" style={{ backgroundColor: quizAnswers[q.id] === oi ? 'var(--accent-light-sage)' : 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input type="text" value={String(quizAnswers[q.id] ?? '')} onChange={(e) => setQuizAnswers((p) => ({ ...p, [q.id]: e.target.value }))} placeholder="Your answer..." className="w-full rounded-lg border px-3 py-2 text-xs" />
                  )}
                </div>
              ))}
              <button type="button" onClick={finishQuiz} className="rounded-xl px-5 py-2.5 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Submit Quiz</button>
            </div>
          )}
          {quizFinished && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-700" /> Score: {quizFinished.earnedMarks} / {quizFinished.totalMarks}</h2>
                <button type="button" onClick={() => setQuizFinished(null)} className="rounded-xl border px-4 py-1.5 text-xs font-semibold">New Quiz</button>
              </div>
            </div>
          )}
        </div>
      )}

      {extraTab === 'knowledge-graph' && (
        <div className="aura-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Knowledge Galaxy</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {subjects.length} subjects · {chapters.length} chapters · {notes.filter((n) => !n.deletedAt).length} notes · {flashcards.length} flashcards
              </p>
            </div>
            <span className="rounded-xl px-3 py-1.5 text-xs font-medium" style={{ backgroundColor: 'var(--accent-light-sage)' }}>{selectedGraphInfo}</span>
          </div>
          <svg viewBox="0 0 640 400" className="w-full h-[360px] rounded-2xl border" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
            <circle cx="320" cy="200" r="28" fill="#193D32" />
            <text x="320" y="204" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="bold">AURA</text>
            {graphNodes.map((gn) => (
              <g key={gn.id} onClick={() => setSelectedGraphInfo(`${gn.kind}: ${gn.label}`)} className="cursor-pointer">
                <line x1={gn.parentX ?? 320} y1={gn.parentY ?? 200} x2={gn.x} y2={gn.y} stroke="#789B80" strokeWidth="1.5" />
                <circle cx={gn.x} cy={gn.y} r={gn.kind === 'Subject' ? 18 : 11} fill={gn.color} stroke="#193D32" strokeWidth="1.5" />
                <text x={gn.x} y={gn.y + (gn.kind === 'Subject' ? 30 : 21)} textAnchor="middle" fontSize="10" fill="currentColor">{gn.label.slice(0, 16)}</text>
              </g>
            ))}
          </svg>
        </div>
      )}

      {extraTab === 'document-corner' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 aura-card rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold">PDF Study Desk</h2>
            <div className="flex gap-2">
              <select value={docSubjectId} onChange={(e) => setDocSubjectId(e.target.value)} className="flex-1 rounded-xl border px-3 py-2 text-xs">
                <option value="">General</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <button type="button" onClick={() => docInputRef.current?.click()} className="rounded-xl px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Upload PDF / Image</button>
              <input ref={docInputRef} type="file" accept=".pdf,image/*,.txt,.md" onChange={(e) => handleUploadDocument(e, 'Notes')} className="hidden" />
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {uploadedDocuments.map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
                  <button type="button" onClick={() => setPreviewDoc(d)} className="min-w-0 flex-1 text-left">
                    <div className="truncate font-bold">{d.name}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>{Math.round(d.sizeBytes / 1024)} KB</div>
                  </button>
                  <button type="button" onClick={() => requestConfirm({ title: 'Delete File', description: `Delete "${d.name}"?`, confirmLabel: 'Delete', danger: true, onConfirm: () => removeRecord('uploadedDocuments', d.id) })} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-7 aura-card rounded-2xl p-5 min-h-[360px] flex flex-col">
            {!previewDoc ? (
              <div className="flex flex-1 items-center justify-center text-xs" style={{ color: 'var(--text-secondary)' }}>Select a PDF or image to preview it beside your study notes.</div>
            ) : (
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold truncate">{previewDoc.name}</span>
                  <a href={previewDoc.dataUrl} download={previewDoc.name} className="rounded-lg px-3 py-1 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Download</a>
                </div>
                {previewDoc.mimeType.startsWith('image/') ? (
                  <img src={previewDoc.dataUrl} alt={previewDoc.name} className="max-h-[400px] rounded-xl object-contain mx-auto" />
                ) : previewDoc.mimeType === 'application/pdf' ? (
                  <iframe src={previewDoc.dataUrl} title={previewDoc.name} className="w-full flex-1 min-h-[360px] rounded-xl border" />
                ) : (
                  <div className="rounded-xl border p-4 text-xs" style={{ backgroundColor: 'var(--bg-canvas)' }}>Download file to open ({previewDoc.mimeType}).</div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
