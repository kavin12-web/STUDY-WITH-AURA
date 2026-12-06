import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  Calendar,
  CheckSquare,
  Clock,
  Coins,
  Compass,
  FileText,
  FlaskConical,
  HelpCircle,
  Minimize2,
  Maximize2,
  Percent,
  Play,
  RotateCcw,
  Ruler,
  Search,
  Shuffle,
  Sparkles,
  Star,
  StickyNote,
  Timer,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import {
  diffDaysBetweenKeys,
  evaluateLinearOrQuadratic,
  safeEvaluateMathExpression,
  toDateKey,
} from '../utils/studyLogic';

interface ToolDef {
  id: string;
  label: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TOOL_CATALOG: ToolDef[] = [
  { id: 'quick-note', label: 'Quick Note', category: 'Capture', icon: FileText },
  { id: 'quick-task', label: 'Quick Task', category: 'Capture', icon: CheckSquare },
  { id: 'sticky-pad', label: 'Quick Reminder', category: 'Capture', icon: StickyNote },
  { id: 'checklist-pad', label: 'Quick Checklist', category: 'Capture', icon: CheckSquare },
  { id: 'pomodoro-mini', label: 'Mini Pomodoro', category: 'Timers', icon: Clock },
  { id: 'stopwatch-mini', label: 'Stopwatch', category: 'Timers', icon: Timer },
  { id: 'breathing-reset', label: 'Breathing Reset', category: 'Focus', icon: Wind },
  { id: 'calculator', label: 'Scientific Calc', category: 'Math', icon: Calculator },
  { id: 'percent-calc', label: 'Percentage Calc', category: 'Math', icon: Percent },
  { id: 'equation-solver', label: 'Equation Solver', category: 'Math', icon: Sparkles },
  { id: 'grade-calc', label: 'Grade Calculator', category: 'Math', icon: BookOpen },
  { id: 'unit-conv', label: 'Unit Converter', category: 'Convert', icon: Ruler },
  { id: 'currency-ref', label: 'Currency Estimate', category: 'Convert', icon: Coins },
  { id: 'age-calc', label: 'Age Calculator', category: 'Dates', icon: Calendar },
  { id: 'date-diff', label: 'Date Difference', category: 'Dates', icon: Calendar },
  { id: 'word-counter', label: 'Word Counter', category: 'Writing', icon: FileText },
  { id: 'dictionary', label: 'Dictionary Corner', category: 'Reference', icon: BookOpen },
  { id: 'formula-lookup', label: 'Formula Lookup', category: 'Reference', icon: FlaskConical },
  { id: 'periodic-table', label: 'Periodic Table', category: 'Reference', icon: Atom },
  { id: 'flashcard-quick', label: 'Flashcard Review', category: 'Study', icon: Sparkles },
  { id: 'study-prompt', label: 'Study Challenge', category: 'Focus', icon: HelpCircle },
  { id: 'topic-spinner', label: 'Topic Decider', category: 'Focus', icon: Shuffle },
  { id: 'quick-links', label: 'Quick Shortcuts', category: 'Navigate', icon: Compass },
];

const GLOSSARY: Array<{ term: string; def: string }> = [
  { term: 'Osmosis', def: 'Movement of solvent molecules through a semipermeable membrane toward higher solute concentration.' },
  { term: 'Hypothesis', def: 'A testable statement proposed as a starting point for scientific investigation.' },
  { term: 'Catalyst', def: 'A substance that increases reaction rate by lowering activation energy without being consumed.' },
  { term: 'Discriminant', def: 'In ax² + bx + c = 0, the value b² - 4ac determining the nature of quadratic roots.' },
  { term: 'Syntax', def: 'The set of grammatical or structural rules governing valid expressions or sentences.' },
  { term: 'Momentum', def: 'Product of an object’s mass and velocity (p = m × v), conserved in isolated collisions.' },
  { term: 'Mitosis', def: 'Cell division producing two genetically identical daughter cells.' },
  { term: 'Entropy', def: 'A thermodynamic measure of energy dispersal or disorder within a system.' },
  { term: 'Isotope', def: 'Variants of a chemical element having the same proton number but different neutron counts.' },
  { term: 'Photosynthesis', def: 'Conversion of light energy into chemical glucose energy by plants using CO₂ and H₂O.' },
];

const PERIODIC_ELEMENTS: Array<{ z: number; sym: string; name: string; mass: string; group: string }> = [
  { z: 1, sym: 'H', name: 'Hydrogen', mass: '1.008', group: 'Nonmetal' },
  { z: 2, sym: 'He', name: 'Helium', mass: '4.003', group: 'Noble Gas' },
  { z: 3, sym: 'Li', name: 'Lithium', mass: '6.94', group: 'Alkali Metal' },
  { z: 4, sym: 'Be', name: 'Beryllium', mass: '9.012', group: 'Alkaline Earth' },
  { z: 5, sym: 'B', name: 'Boron', mass: '10.81', group: 'Metalloid' },
  { z: 6, sym: 'C', name: 'Carbon', mass: '12.011', group: 'Nonmetal' },
  { z: 7, sym: 'N', name: 'Nitrogen', mass: '14.007', group: 'Nonmetal' },
  { z: 8, sym: 'O', name: 'Oxygen', mass: '15.999', group: 'Nonmetal' },
  { z: 9, sym: 'F', name: 'Fluorine', mass: '18.998', group: 'Halogen' },
  { z: 10, sym: 'Ne', name: 'Neon', mass: '20.180', group: 'Noble Gas' },
  { z: 11, sym: 'Na', name: 'Sodium', mass: '22.990', group: 'Alkali Metal' },
  { z: 12, sym: 'Mg', name: 'Magnesium', mass: '24.305', group: 'Alkaline Earth' },
  { z: 13, sym: 'Al', name: 'Aluminium', mass: '26.982', group: 'Post-transition' },
  { z: 14, sym: 'Si', name: 'Silicon', mass: '28.085', group: 'Metalloid' },
  { z: 15, sym: 'P', name: 'Phosphorus', mass: '30.974', group: 'Nonmetal' },
  { z: 16, sym: 'S', name: 'Sulfur', mass: '32.06', group: 'Nonmetal' },
  { z: 17, sym: 'Cl', name: 'Chlorine', mass: '35.45', group: 'Halogen' },
  { z: 18, sym: 'Ar', name: 'Argon', mass: '39.948', group: 'Noble Gas' },
  { z: 19, sym: 'K', name: 'Potassium', mass: '39.098', group: 'Alkali Metal' },
  { z: 20, sym: 'Ca', name: 'Calcium', mass: '40.078', group: 'Alkaline Earth' },
  { z: 26, sym: 'Fe', name: 'Iron', mass: '55.845', group: 'Transition Metal' },
  { z: 29, sym: 'Cu', name: 'Copper', mass: '63.546', group: 'Transition Metal' },
  { z: 30, sym: 'Zn', name: 'Zinc', mass: '65.38', group: 'Transition Metal' },
];

export const AuraToolbox: React.FC = () => {
  const {
    toolboxOpen,
    setToolboxOpen,
    settings,
    toggleFavouriteTool,
    trackRecentTool,
    subjects,
    notebooks,
    formulas,
    flashcards,
    quickItems,
    upsertRecord,
    removeRecord,
    setActiveRoute,
    notify,
    playGentleChime,
  } = useStudy();

  const [minimized, setMinimized] = useState(false);
  const [search, setSearch] = useState('');
  const [activeTool, setActiveTool] = useState<string>('quick-note');

  // Desktop draggable offset
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragOrigin = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  // Tool local states
  const [qNoteTitle, setQNoteTitle] = useState('');
  const [qNoteBody, setQNoteBody] = useState('');
  const [qTaskTitle, setQTaskTitle] = useState('');
  const [qTaskDate, setQTaskDate] = useState(toDateKey());
  const [remText, setRemText] = useState('');
  const [checkItems, setCheckItems] = useState<Array<{ id: string; text: string; done: boolean }>>([]);
  const [checkInput, setCheckInput] = useState('');

  const [pomoSecs, setPomoSecs] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [swSecs, setSwSecs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [breathPhase, setBreathPhase] = useState(0);
  const [breathActive, setBreathActive] = useState(false);

  const [calcExpr, setCalcExpr] = useState('(12 + 8) * 3');
  const [pctA, setPctA] = useState('25');
  const [pctB, setPctB] = useState('200');
  const [eqInput, setEqInput] = useState('2x + 6 = 14');
  const [gradeGot, setGradeGot] = useState('42');
  const [gradeMax, setGradeMax] = useState('50');
  const [unitVal, setUnitVal] = useState('10');
  const [unitKind, setUnitKind] = useState<'km-mi' | 'c-f' | 'kg-lb' | 'hr-min'>('km-mi');
  const [curAmt, setCurAmt] = useState('100');
  const [curPair, setCurPair] = useState<'USD-INR' | 'EUR-USD' | 'GBP-USD'>('USD-INR');
  const [dob, setDob] = useState('2008-05-15');
  const [dateA, setDateA] = useState(toDateKey());
  const [dateB, setDateB] = useState(toDateKey());
  const [wordText, setWordText] = useState('');
  const [dictQuery, setDictQuery] = useState('');
  const [formulaQuery, setFormulaQuery] = useState('');
  const [selEl, setSelEl] = useState(PERIODIC_ELEMENTS[0]);
  const [fcIdx, setFcIdx] = useState(0);
  const [fcShowBack, setFcShowBack] = useState(false);
  const [promptIdx, setPromptIdx] = useState(0);
  const [spinInput, setSpinInput] = useState('Math, Physics, Revision, Flashcards');
  const [spinWinner, setSpinWinner] = useState('');

  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSecs((s) => {
        if (s <= 1) {
          setPomoRunning(false);
          void playGentleChime();
          notify('Mini Pomodoro Done', 'Great 25m burst!', 'success');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning, playGentleChime, notify]);

  useEffect(() => {
    if (!swRunning) return;
    const id = window.setInterval(() => setSwSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [swRunning]);

  useEffect(() => {
    if (!breathActive) return;
    const id = window.setInterval(() => setBreathPhase((p) => (p + 1) % 3), 4000);
    return () => window.clearInterval(id);
  }, [breathActive]);

  const favs = settings.favouriteTools ?? [];
  const recents = settings.recentTools ?? [];

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? TOOL_CATALOG.filter(
          (t) => t.label.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
        )
      : TOOL_CATALOG;
    return [...list].sort((a, b) => Number(favs.includes(b.id)) - Number(favs.includes(a.id)));
  }, [search, favs]);

  const selectTool = (id: string) => {
    setActiveTool(id);
    setMinimized(false);
    void trackRecentTool(id);
  };

  const renderActiveUtility = () => {
    switch (activeTool) {
      case 'quick-note':
        return (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!qNoteTitle.trim() && !qNoteBody.trim()) return;
              await upsertRecord('notes', {
                id: createUid('note'),
                notebookId: notebooks[0]?.id ?? 'nb_quick',
                subjectId: subjects[0]?.id ?? 'subj_math',
                title: qNoteTitle.trim() || 'Quick Study Note',
                htmlContent: `<p>${qNoteBody.trim()}</p>`,
                plainText: qNoteBody.trim(),
                tags: ['toolbox'],
                pinned: false,
                favourite: false,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              });
              setQNoteTitle('');
              setQNoteBody('');
              notify('Quick Note Saved', 'Added to My Study Space.', 'success');
            }}
            className="space-y-2.5"
          >
            <input
              type="text"
              value={qNoteTitle}
              onChange={(e) => setQNoteTitle(e.target.value)}
              placeholder="Note title..."
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            />
            <textarea
              rows={4}
              value={qNoteBody}
              onChange={(e) => setQNoteBody(e.target.value)}
              placeholder="Jot down a definition, insight, or summary..."
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            />
            <button
              type="submit"
              className="w-full rounded-xl py-2 text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Save to Study Space
            </button>
          </form>
        );

      case 'quick-task':
        return (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!qTaskTitle.trim()) return;
              await upsertRecord('tasks', {
                id: createUid('task'),
                title: qTaskTitle.trim(),
                subjectId: subjects[0]?.id,
                category: 'Assignment',
                priority: 'medium',
                status: 'todo',
                dueDate: qTaskDate || toDateKey(),
                recurrence: 'none',
                completed: false,
                createdAt: new Date().toISOString(),
              });
              setQTaskTitle('');
              notify('Task Created', 'Added to Task Manager.', 'success');
            }}
            className="space-y-2.5"
          >
            <input
              type="text"
              value={qTaskTitle}
              onChange={(e) => setQTaskTitle(e.target.value)}
              placeholder="New task title..."
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            />
            <input
              type="date"
              value={qTaskDate}
              onChange={(e) => setQTaskDate(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            />
            <button
              type="submit"
              className="w-full rounded-xl py-2 text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Add Task
            </button>
          </form>
        );

      case 'sticky-pad':
        return (
          <div className="space-y-2.5">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={remText}
                onChange={(e) => setRemText(e.target.value)}
                placeholder="Save a quick sticky reminder..."
                className="flex-1 rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />
              <button
                type="button"
                onClick={async () => {
                  if (!remText.trim()) return;
                  await upsertRecord('quickItems', {
                    id: createUid('q'),
                    kind: 'reminder',
                    text: remText.trim(),
                    createdAt: new Date().toISOString(),
                  });
                  setRemText('');
                }}
                className="rounded-xl px-3 py-2 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Save
              </button>
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {quickItems.slice(0, 6).map((qi) => (
                <div
                  key={qi.id}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--accent-yellow)' }}
                >
                  <span className="truncate">{qi.text}</span>
                  <button
                    type="button"
                    onClick={() => void removeRecord('quickItems', qi.id)}
                    className="ml-2 text-xs font-bold opacity-60 hover:opacity-100"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        );

      case 'checklist-pad':
        return (
          <div className="space-y-2">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={checkInput}
                onChange={(e) => setCheckInput(e.target.value)}
                placeholder="Micro-step item..."
                className="flex-1 rounded-xl border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />
              <button
                type="button"
                onClick={() => {
                  if (!checkInput.trim()) return;
                  setCheckItems((p) => [...p, { id: createUid('chk'), text: checkInput.trim(), done: false }]);
                  setCheckInput('');
                }}
                className="rounded-xl px-3 py-1.5 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Add
              </button>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto">
              {checkItems.map((it) => (
                <label key={it.id} className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={it.done}
                    onChange={() =>
                      setCheckItems((p) => p.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))
                    }
                  />
                  <span className={it.done ? 'line-through opacity-60' : ''}>{it.text}</span>
                </label>
              ))}
            </div>
          </div>
        );

      case 'pomodoro-mini': {
        const mm = String(Math.floor(pomoSecs / 60)).padStart(2, '0');
        const ss = String(pomoSecs % 60).padStart(2, '0');
        return (
          <div className="text-center space-y-3">
            <div className="font-mono-tabular text-3xl font-extrabold">
              {mm}:{ss}
            </div>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setPomoRunning((r) => !r)}
                className="rounded-xl px-4 py-1.5 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {pomoRunning ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPomoRunning(false);
                  setPomoSecs(25 * 60);
                }}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                25m
              </button>
              <button
                type="button"
                onClick={() => {
                  setPomoRunning(false);
                  setPomoSecs(5 * 60);
                }}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                5m Break
              </button>
            </div>
          </div>
        );
      }

      case 'stopwatch-mini': {
        const mins = String(Math.floor(swSecs / 60)).padStart(2, '0');
        const secs = String(swSecs % 60).padStart(2, '0');
        return (
          <div className="text-center space-y-3">
            <div className="font-mono-tabular text-3xl font-extrabold">
              {mins}:{secs}
            </div>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setSwRunning((r) => !r)}
                className="inline-flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Play className="h-3.5 w-3.5" /> {swRunning ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwSecs(0);
                }}
                className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>
        );
      }

      case 'breathing-reset': {
        const labels = ['Inhale calmly (4s)', 'Hold gently (4s)', 'Exhale slowly (4s)'];
        return (
          <div className="text-center space-y-3 py-2">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 text-xs font-bold" style={{ borderColor: 'var(--accent-primary)', backgroundColor: 'var(--accent-light-sage)' }}>
              {breathActive ? labels[breathPhase] : 'Ready'}
            </div>
            <button
              type="button"
              onClick={() => setBreathActive((a) => !a)}
              className="rounded-xl px-4 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {breathActive ? 'Pause Breathing' : 'Start 4-4-4 Calm Cycle'}
            </button>
          </div>
        );
      }

      case 'calculator': {
        const res = safeEvaluateMathExpression(calcExpr);
        return (
          <div className="space-y-2.5">
            <input
              type="text"
              value={calcExpr}
              onChange={(e) => setCalcExpr(e.target.value)}
              placeholder="sqrt(144) + sin(0) + (25 * 4)"
              className="w-full rounded-xl border px-3 py-2 font-mono-tabular text-xs"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            />
            <div className="rounded-xl p-3 text-sm font-extrabold font-mono-tabular" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {res.ok ? `= ${res.result}` : res.error}
            </div>
          </div>
        );
      }

      case 'percent-calc': {
        const a = Number(pctA) || 0;
        const b = Number(pctB) || 0;
        return (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={pctA} onChange={(e) => setPctA(e.target.value)} className="rounded-xl border px-3 py-1.5" />
              <input type="number" value={pctB} onChange={(e) => setPctB(e.target.value)} className="rounded-xl border px-3 py-1.5" />
            </div>
            <div className="rounded-xl p-3 space-y-1" style={{ backgroundColor: 'var(--bg-canvas)' }}>
              <div>{a}% of {b} = <strong>{((a / 100) * b).toFixed(2)}</strong></div>
              <div>{a} is what % of {b} = <strong>{b ? ((a / b) * 100).toFixed(2) : 0}%</strong></div>
            </div>
          </div>
        );
      }

      case 'equation-solver': {
        const solved = evaluateLinearOrQuadratic(eqInput);
        return (
          <div className="space-y-2 text-xs">
            <input
              type="text"
              value={eqInput}
              onChange={(e) => setEqInput(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 font-mono-tabular"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            />
            <div className="rounded-xl p-3 space-y-1" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              <div className="font-bold">{solved.summary}</div>
              {solved.steps.map((s, i) => (
                <div key={i}>{s}</div>
              ))}
            </div>
          </div>
        );
      }

      case 'grade-calc': {
        const pct = Math.max(0, Math.min(100, (Number(gradeGot) / Math.max(1, Number(gradeMax))) * 100));
        const letter = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : 'Needs Review';
        return (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={gradeGot} onChange={(e) => setGradeGot(e.target.value)} placeholder="Scored" className="rounded-xl border px-3 py-1.5" />
              <input type="number" value={gradeMax} onChange={(e) => setGradeMax(e.target.value)} placeholder="Max" className="rounded-xl border px-3 py-1.5" />
            </div>
            <div className="rounded-xl p-3 font-bold" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {pct.toFixed(1)}% · Standing: {letter}
            </div>
          </div>
        );
      }

      case 'unit-conv': {
        const v = Number(unitVal) || 0;
        const resultText =
          unitKind === 'km-mi'
            ? `${v} km = ${(v * 0.621371).toFixed(3)} mi`
            : unitKind === 'c-f'
              ? `${v} °C = ${((v * 9) / 5 + 32).toFixed(2)} °F`
              : unitKind === 'kg-lb'
                ? `${v} kg = ${(v * 2.20462).toFixed(3)} lb`
                : `${v} hrs = ${(v * 60).toFixed(0)} mins`;
        return (
          <div className="space-y-2 text-xs">
            <div className="flex gap-2">
              <input type="number" value={unitVal} onChange={(e) => setUnitVal(e.target.value)} className="w-24 rounded-xl border px-3 py-1.5" />
              <select value={unitKind} onChange={(e) => setUnitKind(e.target.value as typeof unitKind)} className="flex-1 rounded-xl border px-2 py-1.5">
                <option value="km-mi">Kilometers → Miles</option>
                <option value="c-f">Celsius → Fahrenheit</option>
                <option value="kg-lb">Kilograms → Pounds</option>
                <option value="hr-min">Hours → Minutes</option>
              </select>
            </div>
            <div className="rounded-xl p-3 font-bold" style={{ backgroundColor: 'var(--bg-canvas)' }}>{resultText}</div>
          </div>
        );
      }

      case 'currency-ref': {
        const amt = Number(curAmt) || 0;
        const rate = curPair === 'USD-INR' ? 84.5 : curPair === 'EUR-USD' ? 1.08 : 1.27;
        return (
          <div className="space-y-2 text-xs">
            <div className="flex gap-2">
              <input type="number" value={curAmt} onChange={(e) => setCurAmt(e.target.value)} className="w-24 rounded-xl border px-3 py-1.5" />
              <select value={curPair} onChange={(e) => setCurPair(e.target.value as typeof curPair)} className="flex-1 rounded-xl border px-2 py-1.5">
                <option value="USD-INR">USD → INR (offline est.)</option>
                <option value="EUR-USD">EUR → USD (offline est.)</option>
                <option value="GBP-USD">GBP → USD (offline est.)</option>
              </select>
            </div>
            <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg-canvas)' }}>
              <strong>≈ {(amt * rate).toFixed(2)}</strong>
              <p className="mt-0.5 text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                Static local reference estimate (no paid currency API).
              </p>
            </div>
          </div>
        );
      }

      case 'age-calc': {
        const birth = new Date(dob);
        const now = new Date();
        const yrs = Number.isNaN(birth.getTime()) ? 0 : Math.max(0, Math.floor((now.getTime() - birth.getTime()) / (365.25 * 86400000)));
        return (
          <div className="space-y-2 text-xs">
            <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full rounded-xl border px-3 py-1.5" />
            <div className="rounded-xl p-3 font-bold" style={{ backgroundColor: 'var(--bg-canvas)' }}>
              Approximate Age: {yrs} years
            </div>
          </div>
        );
      }

      case 'date-diff':
        return (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={dateA} onChange={(e) => setDateA(e.target.value)} className="rounded-xl border px-2 py-1.5" />
              <input type="date" value={dateB} onChange={(e) => setDateB(e.target.value)} className="rounded-xl border px-2 py-1.5" />
            </div>
            <div className="rounded-xl p-3 font-bold" style={{ backgroundColor: 'var(--bg-canvas)' }}>
              Difference: {Math.abs(diffDaysBetweenKeys(dateA, dateB))} days
            </div>
          </div>
        );

      case 'word-counter': {
        const words = wordText.trim() ? wordText.trim().split(/\s+/).length : 0;
        return (
          <div className="space-y-2 text-xs">
            <textarea rows={3} value={wordText} onChange={(e) => setWordText(e.target.value)} placeholder="Paste essay or paragraph..." className="w-full rounded-xl border p-2.5" />
            <div className="rounded-xl p-2.5 font-semibold" style={{ backgroundColor: 'var(--bg-canvas)' }}>
              {words} words · {wordText.length} characters · ~{Math.max(1, Math.ceil(words / 180))} min read
            </div>
          </div>
        );
      }

      case 'dictionary': {
        const matches = GLOSSARY.filter((g) =>
          g.term.toLowerCase().includes(dictQuery.trim().toLowerCase()) ||
          g.def.toLowerCase().includes(dictQuery.trim().toLowerCase())
        );
        return (
          <div className="space-y-2 text-xs">
            <input type="text" value={dictQuery} onChange={(e) => setDictQuery(e.target.value)} placeholder="Lookup study term..." className="w-full rounded-xl border px-3 py-1.5" />
            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {matches.map((m) => (
                <div key={m.term} className="rounded-lg p-2" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                  <strong>{m.term}:</strong> {m.def}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'formula-lookup': {
        const fList = formulas.filter((f) =>
          f.title.toLowerCase().includes(formulaQuery.trim().toLowerCase())
        );
        return (
          <div className="space-y-2 text-xs">
            <input type="text" value={formulaQuery} onChange={(e) => setFormulaQuery(e.target.value)} placeholder="Filter Formula Vault..." className="w-full rounded-xl border px-3 py-1.5" />
            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {fList.length === 0 ? (
                <div className="rounded-lg p-2" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                  Sample: <strong>Pythagoras:</strong> a² + b² = c² · Add custom entries in Productivity Hub → Formula Vault.
                </div>
              ) : (
                fList.map((f) => (
                  <div key={f.id} className="rounded-lg p-2" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                    <strong>{f.title}:</strong> <span className="font-mono-tabular">{f.expression}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      }

      case 'periodic-table':
        return (
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-6 gap-1 max-h-28 overflow-y-auto">
              {PERIODIC_ELEMENTS.map((el) => (
                <button
                  key={el.z}
                  type="button"
                  onClick={() => setSelEl(el)}
                  className="rounded border p-1 text-center font-bold"
                  style={{
                    borderColor: selEl.z === el.z ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    backgroundColor: selEl.z === el.z ? 'var(--accent-light-sage)' : 'var(--bg-canvas)',
                  }}
                >
                  {el.sym}
                </button>
              ))}
            </div>
            <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              <strong>#{selEl.z} {selEl.name} ({selEl.sym})</strong> · Mass {selEl.mass} · {selEl.group}
            </div>
          </div>
        );

      case 'flashcard-quick': {
        const card = flashcards[fcIdx % Math.max(1, flashcards.length)];
        return card ? (
          <div className="space-y-2 text-xs">
            <div
              onClick={() => setFcShowBack((b) => !b)}
              className="cursor-pointer rounded-xl border p-4 text-center font-bold"
              style={{ backgroundColor: 'var(--accent-yellow)', borderColor: 'var(--border-subtle)' }}
            >
              {fcShowBack ? card.back : card.front}
              <div className="mt-1 text-[10px] opacity-70">(Tap to flip)</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFcShowBack(false);
                setFcIdx((i) => i + 1);
              }}
              className="w-full rounded-xl py-1.5 font-bold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Next Card ({flashcards.length} total)
            </button>
          </div>
        ) : (
          <div className="text-xs">No flashcards yet—create decks in Memory Lab!</div>
        );
      }

      case 'study-prompt': {
        const prompts = [
          'Explain today’s chapter topic out loud in 60 seconds without checking notes.',
          'Write down 3 key formulas from memory and verify each unit.',
          'List 2 questions your teacher is most likely to ask on this unit.',
        ];
        return (
          <div className="space-y-2 text-xs">
            <div className="rounded-xl p-3 font-medium" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {prompts[promptIdx % prompts.length]}
            </div>
            <button
              type="button"
              onClick={() => setPromptIdx((i) => i + 1)}
              className="w-full rounded-xl py-1.5 font-bold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Next Study Prompt
            </button>
          </div>
        );
      }

      case 'topic-spinner':
        return (
          <div className="space-y-2 text-xs">
            <input type="text" value={spinInput} onChange={(e) => setSpinInput(e.target.value)} className="w-full rounded-xl border px-3 py-1.5" />
            <button
              type="button"
              onClick={() => {
                const opts = spinInput.split(',').map((s) => s.trim()).filter(Boolean);
                if (opts.length > 0) setSpinWinner(opts[Math.floor(Math.random() * opts.length)]);
              }}
              className="w-full rounded-xl py-1.5 font-bold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Pick Random Focus Topic
            </button>
            {spinWinner && (
              <div className="rounded-xl p-2.5 text-center font-extrabold" style={{ backgroundColor: 'var(--accent-peach)' }}>
                Chosen: {spinWinner}
              </div>
            )}
          </div>
        );

      default:
        return (
          <div className="grid grid-cols-2 gap-2 text-xs">
            {(
              [
                ['focus-zone', 'Focus Zone'],
                ['revision-planner', 'Revision Planner'],
                ['brain-games', 'Brain Games'],
                ['command-centre', 'Command Centre'],
                ['extra-studio', 'Productivity Hub'],
                ['doubt-bridge', 'Doubt Bridge'],
              ] as const
            ).map(([route, label]) => (
              <button
                key={route}
                type="button"
                onClick={() => {
                  setActiveRoute(route);
                  setToolboxOpen(false);
                }}
                className="rounded-xl border px-3 py-2 font-semibold hover:bg-black/5"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {label}
              </button>
            ))}
          </div>
        );
    }
  };

  return (
    <>
      {/* Floating Bottom-Right Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setToolboxOpen(!toolboxOpen);
          setMinimized(false);
        }}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-extrabold tracking-wide text-white shadow-xl transition-transform hover:scale-[1.02] no-print"
        style={{ backgroundColor: 'var(--accent-primary)' }}
        aria-label="Open AURA TOOLBOX"
      >
        <Wrench className="h-4 w-4" style={{ color: 'var(--accent-sage)' }} />
        <span>AURA TOOLBOX</span>
      </button>

      {/* Draggable Floating Panel (Desktop) / Bottom Sheet (Mobile) */}
      {toolboxOpen && (
        <div
          className="fixed bottom-18 right-3 left-3 sm:left-auto sm:right-5 sm:w-[440px] z-40 rounded-3xl border shadow-2xl overflow-hidden no-print"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
            transform: `translate(${pos.x}px, ${pos.y}px)`,
          }}
          role="dialog"
          aria-label="AURA TOOLBOX"
        >
          {/* Draggable Header Bar */}
          <div
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              dragOrigin.current = {
                startX: e.clientX,
                startY: e.clientY,
                origX: pos.x,
                origY: pos.y,
              };
              const onMove = (mv: PointerEvent) => {
                if (!dragOrigin.current) return;
                setPos({
                  x: dragOrigin.current.origX + (mv.clientX - dragOrigin.current.startX),
                  y: dragOrigin.current.origY + (mv.clientY - dragOrigin.current.startY),
                });
              };
              const onUp = () => {
                dragOrigin.current = null;
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
              };
              window.addEventListener('pointermove', onMove);
              window.addEventListener('pointerup', onUp);
            }}
            className="flex cursor-grab items-center justify-between px-4 py-3 text-white active:cursor-grabbing"
            style={{ backgroundColor: 'var(--bg-sidebar)' }}
          >
            <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider">
              <Wrench className="h-4 w-4" style={{ color: 'var(--accent-sage)' }} />
              <span>AURA TOOLBOX · 23 UTILITIES</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMinimized((m) => !m)}
                className="rounded-lg p-1 hover:bg-white/15"
                aria-label={minimized ? 'Expand Toolbox' : 'Minimize Toolbox'}
              >
                {minimized ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setToolboxOpen(false)}
                className="rounded-lg p-1 hover:bg-white/15"
                aria-label="Close AURA TOOLBOX"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!minimized && (
            <div className="p-4 space-y-3 max-h-[75vh] overflow-y-auto">
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 opacity-50" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search 23 tools (e.g. calc, periodic, timer, dictionary)..."
                  className="w-full rounded-xl border pl-8 pr-3 py-1.5 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                />
              </div>

              {/* Recently Used Strip */}
              {recents.length > 0 && !search && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
                  <span className="font-semibold shrink-0" style={{ color: 'var(--text-secondary)' }}>
                    Recent:
                  </span>
                  {recents.slice(0, 4).map((rid) => {
                    const meta = TOOL_CATALOG.find((t) => t.id === rid);
                    if (!meta) return null;
                    return (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => selectTool(rid)}
                        className="shrink-0 rounded-lg border px-2 py-0.5 font-semibold"
                        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Tool Selector Pills */}
              <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-1">
                {filteredTools.map((tool) => {
                  const Icon = tool.icon;
                  const active = activeTool === tool.id;
                  const isFav = favs.includes(tool.id);
                  return (
                    <div
                      key={tool.id}
                      className="flex items-center justify-between rounded-xl border px-2 py-1.5 text-[11px]"
                      style={{
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        backgroundColor: active ? 'var(--accent-light-sage)' : 'var(--bg-card-ivory)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => selectTool(tool.id)}
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left font-semibold"
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{tool.label}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleFavouriteTool(tool.id)}
                        aria-label={`Favorite ${tool.label}`}
                        className="ml-1 shrink-0"
                      >
                        <Star
                          className={`h-3 w-3 ${isFav ? 'fill-amber-500 text-amber-500' : 'opacity-35'}`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Active Utility Panel */}
              <div
                className="rounded-2xl border p-3.5"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card-ivory)' }}
              >
                <div className="mb-2 text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
                  {TOOL_CATALOG.find((t) => t.id === activeTool)?.label}
                </div>
                {renderActiveUtility()}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
