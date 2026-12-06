import React, { useEffect, useState } from 'react';
import { Calculator, Check, Plus, Shuffle, Trash2, Wrench } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  diffDaysBetweenKeys,
  evaluateLinearOrQuadratic,
  safeEvaluateMathExpression,
  toDateKey,
} from '../utils/studyLogic';

const TOOL_LIST = [
  'Marks Calculator',
  'Percentage Calculator',
  'Attendance Calculator',
  'Grade Calculator',
  'Scientific Calculator',
  'Age Calculator',
  'Date Difference',
  'Countdown Timer',
  'Unit Converter',
  'Word Counter',
  'Character Counter',
  'Text Formatter',
  'Random Subject Picker',
  'Checklist Maker',
  'Study Time Calculator',
  'Exam Marks Tracker',
  'Average Calculator',
  'Basic Equation Solver',
] as const;

type ToolName = (typeof TOOL_LIST)[number];

export const StudentToolsModule: React.FC = () => {
  const { subjects } = useStudy();
  const [activeTool, setActiveTool] = useState<ToolName>('Marks Calculator');

  // 1. Marks Calculator
  const [marksScored, setMarksScored] = useState('420');
  const [marksTotal, setMarksTotal] = useState('500');

  // 2. Percentage Calculator
  const [pctPart, setPctPart] = useState('45');
  const [pctWhole, setPctWhole] = useState('60');

  // 3. Attendance Calculator
  const [attAttended, setAttAttended] = useState('68');
  const [attTotal, setAttTotal] = useState('80');
  const [attTarget, setAttTarget] = useState('75');

  // 4. Grade Calculator
  const [gradePct, setGradePct] = useState('86');

  // 5. Scientific Calculator
  const [sciExpr, setSciExpr] = useState('sqrt(144) + 2^3');
  const [sciOutput, setSciOutput] = useState('20');

  // 6. Age Calculator
  const [birthDate, setBirthDate] = useState('2008-05-15');

  // 7. Date Difference
  const [dateA, setDateA] = useState(toDateKey());
  const [dateB, setDateB] = useState('2027-03-01');

  // 8. Countdown Timer
  const [cdMinutes, setCdMinutes] = useState(5);
  const [cdSecondsLeft, setCdSecondsLeft] = useState(300);
  const [cdRunning, setCdRunning] = useState(false);

  useEffect(() => {
    if (!cdRunning) return;
    const id = window.setInterval(() => {
      setCdSecondsLeft((prev) => {
        if (prev <= 1) {
          setCdRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [cdRunning]);

  // 9. Unit Converter
  const [unitCategory, setUnitCategory] = useState<'length' | 'mass' | 'temp'>('length');
  const [unitValue, setUnitValue] = useState('10');
  const [unitFrom, setUnitFrom] = useState('km');
  const [unitTo, setUnitTo] = useState('m');

  // 10 & 11 & 12. Word / Char / Text Formatter
  const [textInput, setTextInput] = useState('');

  // 13. Random Subject Picker
  const [pickedSubject, setPickedSubject] = useState<string | null>(null);

  // 14. Checklist Maker
  const [checklist, setChecklist] = useState<Array<{ id: string; text: string; done: boolean }>>([]);
  const [checkInput, setCheckInput] = useState('');

  // 15. Study Time Calculator
  const [studySessionsCount, setStudySessionsCount] = useState('4');
  const [studyMinsEach, setStudyMinsEach] = useState('45');
  const [studyBreakEach, setStudyBreakEach] = useState('10');

  // 16. Exam Marks Tracker
  const [examRows, setExamRows] = useState<Array<{ subject: string; scored: number; max: number }>>([]);
  const [exSubj, setExSubj] = useState('');
  const [exScored, setExScored] = useState('');
  const [exMax, setExMax] = useState('100');

  // 17. Average Calculator
  const [avgInput, setAvgInput] = useState('84, 90, 78, 92');

  // 18. Equation Solver
  const [eqInput, setEqInput] = useState('2x + 4 = 10');
  const eqResult = evaluateLinearOrQuadratic(eqInput);

  const computeGrade = (p: number) => {
    if (p >= 90) return { letter: 'A+', gpa: '4.0', remark: 'Outstanding' };
    if (p >= 80) return { letter: 'A', gpa: '3.7', remark: 'Excellent' };
    if (p >= 70) return { letter: 'B', gpa: '3.0', remark: 'Good' };
    if (p >= 60) return { letter: 'C', gpa: '2.3', remark: 'Satisfactory' };
    if (p >= 50) return { letter: 'D', gpa: '1.5', remark: 'Pass' };
    return { letter: 'F', gpa: '0.0', remark: 'Needs Improvement' };
  };

  const convertUnits = () => {
    const val = Number(unitValue);
    if (Number.isNaN(val)) return 'Enter a valid number';
    if (unitCategory === 'temp') {
      let c = val;
      if (unitFrom === 'f') c = ((val - 32) * 5) / 9;
      if (unitFrom === 'k') c = val - 273.15;
      if (unitTo === 'c') return `${c.toFixed(2)} °C`;
      if (unitTo === 'f') return `${((c * 9) / 5 + 32).toFixed(2)} °F`;
      return `${(c + 273.15).toFixed(2)} K`;
    }
    const factors: Record<string, number> = {
      km: 1000,
      m: 1,
      cm: 0.01,
      mm: 0.001,
      mi: 1609.344,
      kg: 1000,
      g: 1,
      mg: 0.001,
      lb: 453.592,
    };
    const base = val * (factors[unitFrom] ?? 1);
    const out = base / (factors[unitTo] ?? 1);
    return `${Number(out.toPrecision(8))} ${unitTo}`;
  };

  const renderTool = () => {
    switch (activeTool) {
      case 'Marks Calculator': {
        const s = Number(marksScored);
        const t = Number(marksTotal);
        const valid = Number.isFinite(s) && Number.isFinite(t) && t > 0 && s >= 0 && s <= t;
        const pct = valid ? (s / t) * 100 : 0;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Marks Scored</label>
                <input type="number" value={marksScored} onChange={(e) => setMarksScored(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Maximum Marks</label>
                <input type="number" value={marksTotal} onChange={(e) => setMarksTotal(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
            </div>
            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {valid ? (
                <div className="space-y-1">
                  <div className="font-mono-tabular text-2xl font-extrabold">{pct.toFixed(2)}%</div>
                  <div className="text-xs">Grade: <strong>{computeGrade(pct).letter}</strong> ({computeGrade(pct).remark})</div>
                </div>
              ) : (
                <p className="text-xs text-red-700">Enter valid marks where 0 ≤ Scored ≤ Total and Total &gt; 0.</p>
              )}
            </div>
          </div>
        );
      }

      case 'Percentage Calculator': {
        const p = Number(pctPart);
        const w = Number(pctWhole);
        const valid = Number.isFinite(p) && Number.isFinite(w) && w !== 0;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Value (X)</label>
                <input type="number" value={pctPart} onChange={(e) => setPctPart(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Total (Y)</label>
                <input type="number" value={pctWhole} onChange={(e) => setPctWhole(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
            </div>
            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {valid ? (
                <div className="space-y-1 text-sm">
                  <div>X is <strong className="font-mono-tabular">{((p / w) * 100).toFixed(2)}%</strong> of Y</div>
                  <div>{p}% of Y = <strong className="font-mono-tabular">{((p / 100) * w).toFixed(2)}</strong></div>
                </div>
              ) : (
                <p className="text-xs text-red-700">Total (Y) must be a non-zero number.</p>
              )}
            </div>
          </div>
        );
      }

      case 'Attendance Calculator': {
        const att = Number(attAttended);
        const tot = Number(attTotal);
        const tgt = Number(attTarget);
        const valid = Number.isFinite(att) && Number.isFinite(tot) && tot > 0 && att >= 0 && att <= tot && tgt > 0 && tgt < 100;
        const currentPct = valid ? (att / tot) * 100 : 0;
        const needed = valid && currentPct < tgt ? Math.ceil((tgt * tot - 100 * att) / (100 - tgt)) : 0;
        const canSkip = valid && currentPct >= tgt ? Math.floor((100 * att - tgt * tot) / tgt) : 0;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Classes Attended</label>
                <input type="number" value={attAttended} onChange={(e) => setAttAttended(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Total Classes</label>
                <input type="number" value={attTotal} onChange={(e) => setAttTotal(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Target (%)</label>
                <input type="number" value={attTarget} onChange={(e) => setAttTarget(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
            </div>
            <div className="rounded-xl p-4 text-sm" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {valid ? (
                <>
                  <div className="font-mono-tabular text-2xl font-extrabold">{currentPct.toFixed(2)}%</div>
                  <p className="mt-1 text-xs">
                    {currentPct < tgt
                      ? `Attend the next ${needed} consecutive classes to reach ${tgt}%.`
                      : `You can miss up to ${canSkip} classes and stay at or above ${tgt}%.`}
                  </p>
                </>
              ) : (
                <p className="text-xs text-red-700">Enter valid class counts (0 ≤ Attended ≤ Total) and target between 1 and 99.</p>
              )}
            </div>
          </div>
        );
      }

      case 'Grade Calculator': {
        const p = Number(gradePct);
        const valid = Number.isFinite(p) && p >= 0 && p <= 100;
        const res = computeGrade(p);
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Score Percentage (0–100)</label>
              <input type="number" min={0} max={100} value={gradePct} onChange={(e) => setGradePct(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            </div>
            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {valid ? (
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-extrabold">{res.letter}</div>
                    <div className="text-xs">{res.remark}</div>
                  </div>
                  <div className="font-mono-tabular text-lg font-bold">GPA {res.gpa}</div>
                </div>
              ) : (
                <p className="text-xs text-red-700">Enter a percentage between 0 and 100.</p>
              )}
            </div>
          </div>
        );
      }

      case 'Scientific Calculator': {
        const evalSci = () => {
          const out = safeEvaluateMathExpression(sciExpr);
          setSciOutput(out.ok ? String(out.result) : out.error ?? 'Error');
        };
        return (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={sciExpr}
                onChange={(e) => setSciExpr(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && evalSci()}
                placeholder="e.g. sqrt(144) + sin(pi/2) * 5"
                className="flex-1 rounded-xl border px-3 py-2 text-sm font-mono-tabular"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
              <button type="button" onClick={evalSci} className="rounded-xl px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
                Calculate
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['7', '8', '9', '/', 'sqrt(', '4', '5', '6', '*', '^', '1', '2', '3', '-', 'pi', '0', '.', '+', '(', ')'].map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => setSciExpr((prev) => prev + tok)}
                  className="rounded-lg border px-3 py-1.5 font-mono-tabular text-xs font-semibold"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  {tok}
                </button>
              ))}
              <button type="button" onClick={() => setSciExpr('')} className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-red-600" style={{ borderColor: 'var(--border-subtle)' }}>
                Clear
              </button>
            </div>
            <div className="rounded-xl p-4 font-mono-tabular text-xl font-extrabold" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              = {sciOutput}
            </div>
          </div>
        );
      }

      case 'Age Calculator': {
        const bd = new Date(birthDate);
        const now = new Date();
        const valid = !Number.isNaN(bd.getTime()) && bd <= now;
        let years = 0;
        let months = 0;
        let days = 0;
        if (valid) {
          years = now.getFullYear() - bd.getFullYear();
          months = now.getMonth() - bd.getMonth();
          days = now.getDate() - bd.getDate();
          if (days < 0) {
            months -= 1;
            days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
          }
          if (months < 0) {
            years -= 1;
            months += 12;
          }
        }
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Date of Birth</label>
              <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
            </div>
            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {valid ? (
                <div className="font-mono-tabular text-lg font-extrabold">
                  {years} years, {months} months, {days} days
                </div>
              ) : (
                <p className="text-xs text-red-700">Select a valid birth date in the past.</p>
              )}
            </div>
          </div>
        );
      }

      case 'Date Difference': {
        const diff = diffDaysBetweenKeys(dateA, dateB);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Start Date</label>
                <input type="date" value={dateA} onChange={(e) => setDateA(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">End Date</label>
                <input type="date" value={dateB} onChange={(e) => setDateB(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
            </div>
            <div className="rounded-xl p-4 font-mono-tabular text-lg font-extrabold" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {Math.abs(diff)} days ({(Math.abs(diff) / 7).toFixed(1)} weeks)
            </div>
          </div>
        );
      }

      case 'Countdown Timer': {
        const m = String(Math.floor(cdSecondsLeft / 60)).padStart(2, '0');
        const s = String(cdSecondsLeft % 60).padStart(2, '0');
        return (
          <div className="space-y-4 text-center">
            <div className="flex items-center justify-center gap-2 text-xs">
              <label className="font-semibold">Set minutes:</label>
              <input
                type="number"
                min={1}
                max={180}
                value={cdMinutes}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  setCdMinutes(val);
                  setCdRunning(false);
                  setCdSecondsLeft(val * 60);
                }}
                className="w-20 rounded-xl border px-2 py-1 text-center font-mono-tabular"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
            <div className="font-mono-tabular text-5xl font-extrabold">{m}:{s}</div>
            <div className="flex justify-center gap-2">
              <button type="button" onClick={() => setCdRunning((r) => !r)} className="rounded-xl px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
                {cdRunning ? 'Pause' : 'Start'}
              </button>
              <button type="button" onClick={() => { setCdRunning(false); setCdSecondsLeft(cdMinutes * 60); }} className="rounded-xl border px-4 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-subtle)' }}>
                Reset
              </button>
            </div>
          </div>
        );
      }

      case 'Unit Converter': {
        const unitOptions =
          unitCategory === 'length'
            ? ['km', 'm', 'cm', 'mm', 'mi']
            : unitCategory === 'mass'
              ? ['kg', 'g', 'mg', 'lb']
              : ['c', 'f', 'k'];
        return (
          <div className="space-y-4">
            <div className="flex gap-2">
              {(['length', 'mass', 'temp'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setUnitCategory(cat);
                    setUnitFrom(cat === 'length' ? 'km' : cat === 'mass' ? 'kg' : 'c');
                    setUnitTo(cat === 'length' ? 'm' : cat === 'mass' ? 'g' : 'f');
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold capitalize"
                  style={{
                    backgroundColor: unitCategory === cat ? 'var(--accent-primary)' : 'var(--accent-light-sage)',
                    color: unitCategory === cat ? '#FFFFFF' : 'var(--text-primary)',
                  }}
                >
                  {cat === 'temp' ? 'Temperature' : cat}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={unitValue} onChange={(e) => setUnitValue(e.target.value)} className="rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              <select value={unitFrom} onChange={(e) => setUnitFrom(e.target.value)} className="rounded-xl border px-3 py-2 text-xs uppercase" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
                {unitOptions.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
              <select value={unitTo} onChange={(e) => setUnitTo(e.target.value)} className="rounded-xl border px-3 py-2 text-xs uppercase" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
                {unitOptions.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div className="rounded-xl p-4 font-mono-tabular text-xl font-extrabold" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              {convertUnits()}
            </div>
          </div>
        );
      }

      case 'Word Counter':
      case 'Character Counter':
      case 'Text Formatter': {
        const words = textInput.trim() ? textInput.trim().split(/\s+/).length : 0;
        const chars = textInput.length;
        const charsNoSpace = textInput.replace(/\s/g, '').length;
        const sentences = textInput.trim() ? textInput.split(/[.!?]+/).filter((s) => s.trim()).length : 0;
        return (
          <div className="space-y-3">
            <textarea
              rows={5}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Paste or type your essay, paragraph, or notes..."
              className="w-full rounded-xl border p-3 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--accent-light-sage)' }}>Words: <strong className="font-mono-tabular">{words}</strong></div>
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg-canvas)' }}>Characters: <strong className="font-mono-tabular">{chars}</strong></div>
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg-canvas)' }}>No Spaces: <strong className="font-mono-tabular">{charsNoSpace}</strong></div>
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg-canvas)' }}>Sentences: <strong className="font-mono-tabular">{sentences}</strong></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setTextInput((t) => t.toUpperCase())} className="rounded-lg border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: 'var(--border-subtle)' }}>UPPERCASE</button>
              <button type="button" onClick={() => setTextInput((t) => t.toLowerCase())} className="rounded-lg border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: 'var(--border-subtle)' }}>lowercase</button>
              <button type="button" onClick={() => setTextInput((t) => t.replace(/\b\w/g, (c) => c.toUpperCase()))} className="rounded-lg border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: 'var(--border-subtle)' }}>Title Case</button>
              <button type="button" onClick={() => setTextInput((t) => t.replace(/\s+/g, ' ').trim())} className="rounded-lg border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: 'var(--border-subtle)' }}>Clean Spaces</button>
            </div>
          </div>
        );
      }

      case 'Random Subject Picker':
        return (
          <div className="space-y-4 text-center py-4">
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Can’t decide what to revise next? Let Study Buddy pick from your active subjects.
            </p>
            <button
              type="button"
              onClick={() => {
                if (subjects.length === 0) return;
                const chosen = subjects[Math.floor(Math.random() * subjects.length)];
                setPickedSubject(chosen.name);
              }}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Shuffle className="h-4 w-4" /> Pick Random Subject
            </button>
            {pickedSubject && (
              <div className="rounded-xl p-5 text-xl font-extrabold" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
                Study Next: {pickedSubject}
              </div>
            )}
          </div>
        );

      case 'Checklist Maker':
        return (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={checkInput}
                onChange={(e) => setCheckInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && checkInput.trim()) {
                    setChecklist((prev) => [...prev, { id: String(Date.now()), text: checkInput.trim(), done: false }]);
                    setCheckInput('');
                  }
                }}
                placeholder="Add checklist item..."
                className="flex-1 rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
              <button
                type="button"
                onClick={() => {
                  if (!checkInput.trim()) return;
                  setChecklist((prev) => [...prev, { id: String(Date.now()), text: checkInput.trim(), done: false }]);
                  setCheckInput('');
                }}
                className="rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              {checklist.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => setChecklist((prev) => prev.map((x) => (x.id === item.id ? { ...x, done: !x.done } : x)))}
                      className="accent-emerald-800"
                    />
                    <span className={item.done ? 'line-through opacity-60' : ''}>{item.text}</span>
                  </label>
                  <button type="button" onClick={() => setChecklist((prev) => prev.filter((x) => x.id !== item.id))} className="text-red-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        );

      case 'Study Time Calculator': {
        const count = Math.max(0, Number(studySessionsCount) || 0);
        const mins = Math.max(0, Number(studyMinsEach) || 0);
        const brk = Math.max(0, Number(studyBreakEach) || 0);
        const totalFocus = count * mins;
        const totalWithBreaks = totalFocus + Math.max(0, count - 1) * brk;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Sessions</label>
                <input type="number" value={studySessionsCount} onChange={(e) => setStudySessionsCount(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Focus (min)</label>
                <input type="number" value={studyMinsEach} onChange={(e) => setStudyMinsEach(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Break (min)</label>
                <input type="number" value={studyBreakEach} onChange={(e) => setStudyBreakEach(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              </div>
            </div>
            <div className="rounded-xl p-4 text-sm space-y-1" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
              <div>Pure study time: <strong className="font-mono-tabular">{Math.floor(totalFocus / 60)}h {totalFocus % 60}m</strong></div>
              <div>Total elapsed with breaks: <strong className="font-mono-tabular">{Math.floor(totalWithBreaks / 60)}h {totalWithBreaks % 60}m</strong></div>
            </div>
          </div>
        );
      }

      case 'Exam Marks Tracker': {
        const totalScored = examRows.reduce((s, r) => s + r.scored, 0);
        const totalMax = examRows.reduce((s, r) => s + r.max, 0);
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <input type="text" value={exSubj} onChange={(e) => setExSubj(e.target.value)} placeholder="Subject" className="rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              <input type="number" value={exScored} onChange={(e) => setExScored(e.target.value)} placeholder="Scored" className="rounded-xl border px-3 py-2 text-xs font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
              <div className="flex gap-1.5">
                <input type="number" value={exMax} onChange={(e) => setExMax(e.target.value)} placeholder="Max" className="w-full rounded-xl border px-2 py-2 text-xs font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
                <button
                  type="button"
                  onClick={() => {
                    const s = Number(exScored);
                    const m = Number(exMax);
                    if (!exSubj.trim() || !Number.isFinite(s) || !Number.isFinite(m) || m <= 0 || s < 0 || s > m) return;
                    setExamRows((prev) => [...prev, { subject: exSubj.trim(), scored: s, max: m }]);
                    setExSubj('');
                    setExScored('');
                  }}
                  className="rounded-xl px-3 text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            </div>
            {examRows.map((r, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}>
                <span className="font-semibold">{r.subject}</span>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular">{r.scored}/{r.max} ({((r.scored / r.max) * 100).toFixed(1)}%)</span>
                  <button type="button" onClick={() => setExamRows((prev) => prev.filter((_, idx) => idx !== i))} className="text-red-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {totalMax > 0 && (
              <div className="rounded-xl p-3 font-mono-tabular text-sm font-bold" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
                Overall: {totalScored} / {totalMax} ({((totalScored / totalMax) * 100).toFixed(2)}%)
              </div>
            )}
          </div>
        );
      }

      case 'Average Calculator': {
        const nums = avgInput
          .split(/[\s,]+/)
          .map(Number)
          .filter((n) => !Number.isNaN(n));
        const sum = nums.reduce((a, b) => a + b, 0);
        const mean = nums.length > 0 ? sum / nums.length : 0;
        const sorted = [...nums].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        const median =
          sorted.length === 0
            ? 0
            : sorted.length % 2 !== 0
              ? sorted[mid]
              : (sorted[mid - 1] + sorted[mid]) / 2;
        return (
          <div className="space-y-3">
            <input
              type="text"
              value={avgInput}
              onChange={(e) => setAvgInput(e.target.value)}
              placeholder="Enter numbers separated by commas (e.g. 84, 90, 78)"
              className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--accent-light-sage)' }}>Mean: <strong className="font-mono-tabular">{mean.toFixed(2)}</strong></div>
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg-canvas)' }}>Median: <strong className="font-mono-tabular">{median.toFixed(2)}</strong></div>
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg-canvas)' }}>Count: <strong className="font-mono-tabular">{nums.length}</strong></div>
            </div>
          </div>
        );
      }

      case 'Basic Equation Solver':
        return (
          <div className="space-y-3">
            <input
              type="text"
              value={eqInput}
              onChange={(e) => setEqInput(e.target.value)}
              placeholder="e.g. 2x + 4 = 10 or x^2 - 5x + 6 = 0"
              className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
            <div className="rounded-xl p-4 space-y-1.5" style={{ backgroundColor: eqResult.valid ? 'var(--accent-light-sage)' : 'var(--accent-peach)' }}>
              <div className="font-mono-tabular text-base font-extrabold">{eqResult.summary}</div>
              {eqResult.steps.map((st, idx) => (
                <div key={idx} className="font-mono-tabular text-xs">{st}</div>
              ))}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Student Tools</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          18 offline-ready academic calculators, converters, timers, and study utilities computed locally in JavaScript
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div
          className="lg:col-span-4 rounded-2xl border p-3 space-y-1 max-h-[560px] overflow-y-auto"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          {TOOL_LIST.map((tool) => {
            const active = activeTool === tool;
            return (
              <button
                key={tool}
                type="button"
                onClick={() => setActiveTool(tool)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--text-primary)',
                }}
              >
                <Wrench className="h-3.5 w-3.5 shrink-0" />
                <span>{tool}</span>
              </button>
            );
          })}
        </div>

        <div
          className="lg:col-span-8 rounded-2xl border p-6 self-start"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2 pb-4 border-b mb-5" style={{ borderColor: 'var(--border-subtle)' }}>
            <Calculator className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
            <h2 className="text-lg font-extrabold">{activeTool}</h2>
          </div>
          {renderTool()}
        </div>
      </div>
    </div>
  );
};
