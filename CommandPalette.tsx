import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, CheckSquare, Command, FileText, Search, ShieldCheck, Wrench, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { NavRoute } from '../types/study';
import { ModuleIconBadge } from './ModuleIconBadge';

interface LauncherEntry {
  id: string;
  label: string;
  subtitle: string;
  group: string;
  route?: NavRoute;
  action?: () => void;
}

const ROUTE_ENTRIES: Array<{ route: NavRoute; label: string; subtitle: string }> = [
  { route: 'dashboard', label: 'Aura Home', subtitle: 'Customizable overview widgets & today focus' },
  { route: 'command-centre', label: 'Command Centre', subtitle: 'Unified tasks, exams, revision & shortcuts' },
  { route: 'daily-briefing', label: 'Daily Briefing', subtitle: 'Today priorities, exam countdowns & suggestions' },
  { route: 'study-space', label: 'My Study Space', subtitle: 'Rich notes, notebooks & chapter mastery' },
  { route: 'focus-zone', label: 'Focus Zone', subtitle: 'Pomodoro timer, study diary & ambient tracking' },
  { route: 'exam-centre', label: 'Exam Centre', subtitle: 'Exam countdowns, question bank & mock tests' },
  { route: 'memory-lab', label: 'Memory Lab', subtitle: 'Spaced repetition flashcards & forgetting radar' },
  { route: 'revision-planner', label: 'Smart Revision Planner', subtitle: 'Schedule chapter revisions & track confidence' },
  { route: 'task-manager', label: 'Task Manager', subtitle: 'Priorities, Kanban, calendar & reminders' },
  { route: 'timetable', label: 'Timetable', subtitle: 'Weekly schedule & free-slot detector' },
  { route: 'workspace', label: 'My Workspace', subtitle: 'Draggable modular study desk' },
  { route: 'student-tools', label: 'Student Tools', subtitle: 'Calculators, equation solver & converters' },
  { route: 'extra-studio', label: 'Productivity Hub', subtitle: 'Day Planner, Locker, Formulas, Marks & Expense' },
  { route: 'brain-games', label: 'Brain Games', subtitle: '15 cognitive warm-up & puzzle challenges' },
  { route: 'achievements', label: 'Trophy Room & Rank', subtitle: '100 badges, 24-division rank & 30-day seasons' },
  { route: 'aura-world', label: 'Aura World', subtitle: 'Interactive milestone progression atlas' },
  { route: 'progress-centre', label: 'Progress & Analytics', subtitle: 'Study hours, mastery & weekly performance' },
  { route: 'aura-connect', label: 'Aura Connect', subtitle: 'UID card sharing & local-free study community' },
  { route: 'feedback', label: 'Feedback & Ideas', subtitle: 'Google Form feedback, idea board & roadmap' },
  { route: 'doubt-bridge', label: 'Doubt Bridge', subtitle: 'Structured prompts for external learning' },
  { route: 'settings', label: 'Settings & Personalization', subtitle: 'Themes, dialogues, XP rules & backups' },
];

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setActiveRoute,
    setToolboxOpen,
    setBrowserAccessOpen,
    triggerExitPrompt,
    notes,
    tasks,
    subjects,
  } = useStudy();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [commandPaletteOpen]);

  const entries: LauncherEntry[] = useMemo(() => {
    const base: LauncherEntry[] = [
      ...ROUTE_ENTRIES.map((r) => ({
        id: `route:${r.route}`,
        label: r.label,
        subtitle: r.subtitle,
        group: 'Pages',
        route: r.route,
      })),
      {
        id: 'act:toolbox',
        label: 'Open Aura Toolbox',
        subtitle: 'Launch floating 23-utility study toolkit',
        group: 'Quick Actions',
        action: () => setToolboxOpen(true),
      },
      {
        id: 'act:access',
        label: 'Chrome Permissions & Browser Access',
        subtitle: 'Enable notifications, audio chime & persistent storage',
        group: 'Quick Actions',
        action: () => setBrowserAccessOpen(true),
      },
      {
        id: 'act:leave',
        label: 'Take a Break / Leave Confirmation',
        subtitle: 'Preview session summary before stepping away',
        group: 'Quick Actions',
        action: () => triggerExitPrompt(),
      },
      ...notes.slice(0, 12).map((n) => ({
        id: `note:${n.id}`,
        label: n.title,
        subtitle: `Study Note · ${n.plainText.slice(0, 55)}`,
        group: 'Notes',
        route: 'study-space' as NavRoute,
      })),
      ...tasks
        .filter((t) => !t.completed)
        .slice(0, 10)
        .map((t) => ({
          id: `task:${t.id}`,
          label: t.title,
          subtitle: `Pending Task · Due ${t.dueDate} (${t.priority})`,
          group: 'Tasks',
          route: 'task-manager' as NavRoute,
        })),
      ...subjects.map((s) => ({
        id: `subj:${s.id}`,
        label: s.name,
        subtitle: `Subject · Target ${s.targetHoursPerWeek}h/week`,
        group: 'Subjects',
        route: 'study-space' as NavRoute,
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return base.slice(0, 14);
    return base
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [query, notes, tasks, subjects, setToolboxOpen, setBrowserAccessOpen, triggerExitPrompt]);

  const executeEntry = (item: LauncherEntry | undefined) => {
    if (!item) return;
    setCommandPaletteOpen(false);
    if (item.action) {
      item.action();
    } else if (item.route) {
      setActiveRoute(item.route);
    }
  };

  if (!commandPaletteOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-16 sm:pt-24"
      onClick={() => setCommandPaletteOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Aura Quick Launcher"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-3 border-b px-4 py-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Search className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setCommandPaletteOpen(false);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => Math.min(entries.length - 1, prev + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) => Math.max(0, prev - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                executeEntry(entries[activeIndex]);
              }
            }}
            placeholder="Jump to any page, task, note, brain game, or quick tool..."
            className="w-full bg-transparent text-sm outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            className="rounded-lg p-1 hover:bg-black/5"
            aria-label="Close Quick Launcher"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {entries.length === 0 ? (
            <div className="py-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
              No matching pages, notes, tasks, or tools found.
            </div>
          ) : (
            entries.map((entry, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => executeEntry(entry)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors"
                  style={{
                    backgroundColor: selected ? 'var(--accent-light-sage)' : 'transparent',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {entry.route ? (
                      <ModuleIconBadge route={entry.route} size="sm" />
                    ) : entry.id === 'act:toolbox' ? (
                      <Wrench className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                    ) : entry.id === 'act:access' ? (
                      <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                    ) : entry.group === 'Notes' ? (
                      <FileText className="h-4 w-4 shrink-0" />
                    ) : entry.group === 'Tasks' ? (
                      <CheckSquare className="h-4 w-4 shrink-0" />
                    ) : (
                      <BookOpen className="h-4 w-4 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{entry.label}</div>
                      <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                        {entry.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {entry.group}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-60" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div
          className="flex items-center justify-between border-t px-4 py-2 text-[11px]"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
            backgroundColor: 'var(--bg-card-ivory)',
          }}
        >
          <span className="flex items-center gap-1.5">
            <Command className="h-3.5 w-3.5" />
            Navigate with Up/Down + Enter
          </span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
