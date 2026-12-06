import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Lock } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ModuleIconBadge } from '../components/ModuleIconBadge';
import { AURA_WORLD_REGIONS } from '../utils/auraLogic';
import type { NavRoute } from '../types/study';

const REGION_ROUTE_MAP: Record<string, { route: NavRoute; cta: string }> = {
  'focus-forest': { route: 'focus-zone', cta: 'Open Focus Zone' },
  'knowledge-valley': { route: 'study-space', cta: 'Open Study Space' },
  'memory-mountain': { route: 'memory-lab', cta: 'Review Flashcards' },
  'logic-island': { route: 'brain-games', cta: 'Play Brain Games' },
  'achievement-palace': { route: 'achievements', cta: 'View 100 Badges' },
  'grand-aura-summit': { route: 'progress-centre', cta: 'View Analytics' },
};

export const AuraWorldModule: React.FC = () => {
  const {
    focusSessions,
    notes,
    revisionHistory,
    brainGameScores,
    achievements,
    lifetimeXp,
    setActiveRoute,
  } = useStudy();

  const metrics = useMemo(
    () => ({
      focusMinutes: focusSessions.reduce((sum, s) => sum + s.durationMinutes, 0),
      notesCount: notes.filter((n) => !n.deletedAt).length,
      reviewsCount: revisionHistory.length,
      brainGamesCount: brainGameScores.length,
      badgesCount: achievements.length,
      lifetimeXp,
    }),
    [focusSessions, notes, revisionHistory, brainGameScores, achievements, lifetimeXp]
  );

  const [selectedId, setSelectedId] = useState<string>(AURA_WORLD_REGIONS[0].id);

  const regionsWithState = useMemo(
    () =>
      AURA_WORLD_REGIONS.map((reg) => ({
        ...reg,
        progress: reg.checkProgress(metrics),
      })),
    [metrics]
  );

  const activeRegion = regionsWithState.find((r) => r.id === selectedId) ?? regionsWithState[0];
  const unlockedCount = regionsWithState.filter((r) => r.progress.unlocked).length;
  const activeRouteAction = REGION_ROUTE_MAP[activeRegion.id] ?? {
    route: 'dashboard' as NavRoute,
    cta: 'Explore',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ModuleIconBadge route="aura-world" size="lg" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Aura World Progression Atlas</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {unlockedCount}/6 botanical landmarks unlocked automatically from your real study milestones.
            </p>
          </div>
        </div>
        <div className="aura-card rounded-xl px-4 py-2 text-xs font-bold tabular-nums">
          Landmarks Unlocked: {unlockedCount} / 6
        </div>
      </div>

      {/* Illustrated SVG Progression Map */}
      <div
        className="aura-card rounded-3xl overflow-hidden p-4 sm:p-6"
        style={{ backgroundColor: 'var(--bg-card-ivory)' }}
      >
        <svg viewBox="0 0 1040 355" className="w-full h-auto" role="img" aria-label="Aura World Milestone Map">
          <defs>
            <linearGradient id="auraMapBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E6EFE7" />
              <stop offset="50%" stopColor="#F5F3E9" />
              <stop offset="100%" stopColor="#E2ECF2" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="1040" height="355" rx="22" fill="url(#auraMapBg)" />
          {/* Decorative topographic contours */}
          <path d="M0,295 Q240,220 510,275 T1040,245" fill="none" stroke="#C5D9C8" strokeWidth="2" />
          <path d="M0,120 Q290,70 610,130 T1040,95" fill="none" stroke="#CFDCE3" strokeWidth="1.5" />

          {/* Connecting route trail */}
          {regionsWithState.slice(0, -1).map((reg, i) => {
            const next = regionsWithState[i + 1];
            const bothUnlocked = reg.progress.unlocked && next.progress.unlocked;
            return (
              <line
                key={reg.id}
                x1={reg.x}
                y1={reg.y}
                x2={next.x}
                y2={next.y}
                stroke={bothUnlocked ? '#193D32' : '#9AAEA0'}
                strokeWidth={bothUnlocked ? 4 : 2.5}
                strokeDasharray={bothUnlocked ? undefined : '7 6'}
              />
            );
          })}

          {/* Landmark nodes */}
          {regionsWithState.map((reg) => {
            const unlocked = reg.progress.unlocked;
            const isSel = reg.id === activeRegion.id;
            return (
              <g
                key={reg.id}
                onClick={() => setSelectedId(reg.id)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={reg.x}
                  cy={reg.y}
                  r={isSel ? 30 : 24}
                  fill={unlocked ? '#193D32' : '#FCFBF7'}
                  stroke={isSel ? '#B48324' : unlocked ? '#497B62' : '#8EA194'}
                  strokeWidth={isSel ? 4 : 2.5}
                />
                <text
                  x={reg.x}
                  y={reg.y + 5}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill={unlocked ? '#F7F6F0' : '#4C5A50'}
                >
                  {unlocked ? '✓' : `${Math.min(99, Math.round((reg.progress.current / Math.max(1, reg.progress.target)) * 100))}%`}
                </text>
                <text
                  x={reg.x}
                  y={reg.y + 44}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#1F2922"
                >
                  {reg.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Landmark Detail & Region Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="aura-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-secondary)' }}>
              Selected Landmark
            </span>
            {activeRegion.progress.unlocked ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" /> Unlocked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                <Lock className="h-3.5 w-3.5" /> In Progress
              </span>
            )}
          </div>
          <h2 className="text-xl font-extrabold">{activeRegion.name}</h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {activeRegion.subtitle}
          </p>
          <div className="rounded-xl p-3 text-xs space-y-1" style={{ backgroundColor: 'var(--bg-canvas)' }}>
            <div className="font-bold">Milestone: {activeRegion.requirementText}</div>
            <div className="font-mono-tabular">
              Progress: {Math.min(activeRegion.progress.current, activeRegion.progress.target)} /{' '}
              {activeRegion.progress.target}
            </div>
            <div style={{ color: 'var(--text-secondary)' }}>{activeRegion.rewardNote}</div>
          </div>
          <button
            type="button"
            onClick={() => setActiveRoute(activeRouteAction.route)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {activeRouteAction.cta}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="lg:col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {regionsWithState.map((reg) => {
            const pct = Math.min(
              100,
              Math.round((reg.progress.current / Math.max(1, reg.progress.target)) * 100)
            );
            return (
              <button
                key={reg.id}
                type="button"
                onClick={() => setSelectedId(reg.id)}
                className="aura-card rounded-2xl p-4 text-left transition-colors hover:opacity-95"
                style={{
                  borderColor: reg.id === activeRegion.id ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold flex items-center gap-1.5">
                    <Compass className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                    {reg.name}
                  </span>
                  <span className="font-mono-tabular text-xs font-bold">{pct}%</span>
                </div>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {reg.requirementText}
                </p>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: reg.progress.unlocked ? '#193D32' : '#789B80',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
