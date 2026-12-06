import React from 'react';
import { Award, CheckCircle2, Clock, ExternalLink, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { toDateKey } from '../utils/studyLogic';
import { RankEmblem } from './RankEmblem';

export const LeaveGuardModal: React.FC = () => {
  const {
    leaveGuardState,
    confirmLeaveGuard,
    cancelLeaveGuard,
    focusSessions,
    tasks,
    lifetimeXp,
    rankInfo,
    streakDays,
  } = useStudy();

  if (!leaveGuardState.open) return null;

  const todayKey = toDateKey();
  const focusToday = focusSessions
    .filter((s) => s.completedAt.startsWith(todayKey))
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const completedToday = tasks.filter(
    (t) => t.completed && t.completedAt?.startsWith(todayKey)
  ).length;
  const pendingCount = tasks.filter((t) => !t.completed).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Leaving STUDY WITH AURA confirmation"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-3xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Top Hero Strip */}
        <div
          className="relative px-6 py-5"
          style={{
            background: 'linear-gradient(135deg, var(--bg-sidebar) 0%, var(--accent-secondary) 100%)',
            color: '#F7F6F0',
          }}
        >
          <button
            type="button"
            onClick={cancelLeaveGuard}
            className="absolute right-4 top-4 rounded-xl bg-white/10 p-1.5 text-white hover:bg-white/20"
            aria-label="Stay on STUDY WITH AURA"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3">
            <RankEmblem tier={rankInfo.tier} size="md" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-200">
                STUDY WITH AURA · Session Check-Out
              </p>
              <h2 className="text-xl font-extrabold tracking-tight text-white">
                {leaveGuardState.mode === 'external-link'
                  ? 'Yes, you want to open an external link?'
                  : 'Yes, you want to leave for now?'}
              </h2>
            </div>
          </div>
          {leaveGuardState.destinationLabel && (
            <p className="mt-2 text-xs text-emerald-100/90">
              {leaveGuardState.destinationLabel}
            </p>
          )}
        </div>

        {/* Live Progress Summary */}
        <div className="space-y-4 p-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div
              className="rounded-2xl border p-3"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card-ivory)' }}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                <Clock className="h-3.5 w-3.5 text-emerald-700" />
                Focus Today
              </div>
              <div className="mt-1 text-lg font-extrabold tabular-nums">{focusToday}m</div>
            </div>
            <div
              className="rounded-2xl border p-3"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card-ivory)' }}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                Done Today
              </div>
              <div className="mt-1 text-lg font-extrabold tabular-nums">{completedToday}</div>
            </div>
            <div
              className="rounded-2xl border p-3"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card-ivory)' }}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                <Sparkles className="h-3.5 w-3.5 text-amber-700" />
                Lifetime XP
              </div>
              <div className="mt-1 text-lg font-extrabold tabular-nums">{lifetimeXp}</div>
            </div>
            <div
              className="rounded-2xl border p-3"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card-ivory)' }}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                <Award className="h-3.5 w-3.5 text-amber-700" />
                Streak
              </div>
              <div className="mt-1 text-lg font-extrabold tabular-nums">{streakDays}d</div>
            </div>
          </div>

          <div
            className="flex items-start gap-3 rounded-2xl border p-3.5 text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--accent-light-sage)',
            }}
          >
            <ShieldCheck className="h-4.5 w-4.5 shrink-0 mt-0.5" style={{ color: 'var(--accent-primary)' }} />
            <div>
              <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                100% Free Local Auto-Save Active ({pendingCount} pending task{pendingCount === 1 ? '' : 's'})
              </p>
              <p className="mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Everything you wrote stays safely stored in this browser’s IndexedDB with zero paid cloud storage or subscriptions.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={confirmLeaveGuard}
              className="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-black/5"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              {leaveGuardState.mode === 'external-link' && <ExternalLink className="h-4 w-4" />}
              {leaveGuardState.mode === 'external-link'
                ? 'Yes, Continue Outside'
                : 'Yes, Pause & Leave for Now'}
            </button>
            <button
              type="button"
              onClick={cancelLeaveGuard}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-95"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Stay & Keep Studying
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
