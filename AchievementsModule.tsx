import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Lock, Search, Sparkles, Star, Trophy } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ModuleIconBadge } from '../components/ModuleIconBadge';
import { RankEmblem } from '../components/RankEmblem';
import { ACHIEVEMENTS_CATALOG, type AchievementEvalContext } from '../data/achievementsCatalog';
import { ALL_RANK_DIVISIONS, getSeasonProgressStats } from '../utils/auraLogic';
import type { AchievementCategory, AchievementRarity } from '../types/study';
import { toDateKey } from '../utils/studyLogic';

const CATEGORIES: Array<'All' | AchievementCategory> = [
  'All',
  'Focus',
  'Consistency',
  'Tasks',
  'Exams',
  'Revision',
  'Brain Games',
  'Study Time',
  'Goals',
  'Learning',
  'Special',
];

const RARITIES: Array<'All' | AchievementRarity> = ['All', 'Common', 'Rare', 'Epic', 'Legendary'];

const RARITY_STYLES: Record<AchievementRarity, { bg: string; fg: string }> = {
  Common: { bg: '#ECEFE9', fg: '#394D3E' },
  Rare: { bg: '#DFEAF5', fg: '#23517A' },
  Epic: { bg: '#EAE3F7', fg: '#533887' },
  Legendary: { bg: '#F7ECD4', fg: '#8F5B12' },
};

export const AchievementsModule: React.FC = () => {
  const {
    achievements,
    xpHistory,
    lifetimeXp,
    seasonalXp,
    xpEarnedToday,
    xpDailyCap,
    levelInfo,
    rankInfo,
    currentSeason,
    rankHistory,
    focusSessions,
    revisionHistory,
    revisionPlans,
    tasks,
    chapters,
    examinations,
    mockTests,
    flashcards,
    notes,
    readingBooks,
    reflections,
    formulas,
    brainGameScores,
    profile,
    updateProfile,
    formatDateLabel,
    notify,
  } = useStudy();

  const [tab, setTab] = useState<'trophies' | 'rank' | 'xp'>('trophies');
  const [catFilter, setCatFilter] = useState<'All' | AchievementCategory>('All');
  const [rarityFilter, setRarityFilter] = useState<'All' | AchievementRarity>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [search, setSearch] = useState('');

  const evalCtx: AchievementEvalContext = useMemo(
    () => ({
      focusSessions,
      revisionHistory,
      revisionPlans,
      tasks,
      chapters,
      examinations,
      mockTests,
      flashcards,
      notes,
      books: readingBooks,
      reflections,
      formulas,
      brainScores: brainGameScores,
      xpHistory,
      achievements,
      dailyGoalMinutes: profile.dailyStudyGoalMinutes,
    }),
    [
      focusSessions,
      revisionHistory,
      revisionPlans,
      tasks,
      chapters,
      examinations,
      mockTests,
      flashcards,
      notes,
      readingBooks,
      reflections,
      formulas,
      brainGameScores,
      xpHistory,
      achievements,
      profile.dailyStudyGoalMinutes,
    ]
  );

  const unlockedMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const a of achievements) {
      m.set(a.id, a.unlockedAt);
    }
    return m;
  }, [achievements]);

  const enrichedBadges = useMemo(
    () =>
      ACHIEVEMENTS_CATALOG.map((badge) => {
        const progress = badge.evaluate(evalCtx);
        const unlockedAt = unlockedMap.get(badge.id);
        const isUnlocked = Boolean(unlockedAt) || progress >= badge.target;
        const pct = Math.min(100, Math.round((Math.min(progress, badge.target) / Math.max(1, badge.target)) * 100));
        return { ...badge, progress, unlockedAt, isUnlocked, pct };
      }),
    [evalCtx, unlockedMap]
  );

  const unlockedCount = enrichedBadges.filter((b) => b.isUnlocked).length;
  const completionPct = Math.round((unlockedCount / ACHIEVEMENTS_CATALOG.length) * 100);
  const featuredIds = profile.featuredBadges ?? [];

  const filteredBadges = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedBadges.filter((b) => {
      if (catFilter !== 'All' && b.category !== catFilter) return false;
      if (rarityFilter !== 'All' && b.rarity !== rarityFilter) return false;
      if (statusFilter === 'unlocked' && !b.isUnlocked) return false;
      if (statusFilter === 'locked' && b.isUnlocked) return false;
      if (q && !b.name.toLowerCase().includes(q) && !b.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [enrichedBadges, catFilter, rarityFilter, statusFilter, search]);

  const toggleFeatured = async (badgeId: string) => {
    if (featuredIds.includes(badgeId)) {
      await updateProfile({ featuredBadges: featuredIds.filter((x) => x !== badgeId) });
      return;
    }
    if (featuredIds.length >= 4) {
      notify('Featured Limit Reached', 'Unpin one featured badge before adding another (max 4).', 'warning');
      return;
    }
    await updateProfile({ featuredBadges: [...featuredIds, badgeId] });
    notify('Profile Showcase Updated', 'Pinned badge to your Featured showcase.', 'success');
  };

  const seasonStats = useMemo(() => getSeasonProgressStats(currentSeason, toDateKey()), [currentSeason]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ModuleIconBadge route="achievements" size="lg" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Trophy Room & Aura Rank</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {unlockedCount}/100 Achievements unlocked ({completionPct}%) · {rankInfo.fullLabel} · Level {levelInfo.name}
            </p>
          </div>
        </div>
        <div className="flex gap-1.5">
          {(
            [
              ['trophies', '100 Achievements'],
              ['rank', '24-Division Rank & Season'],
              ['xp', 'XP Ledger'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${tab === id ? 'text-white' : ''}`}
              style={{
                backgroundColor: tab === id ? 'var(--accent-primary)' : 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Standing Strip */}
      <div className="aura-card rounded-2xl p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <RankEmblem tier={rankInfo.tier} size="lg" />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              {currentSeason.title} · {seasonStats.daysRemaining}d remaining
            </div>
            <div className="text-xl font-extrabold">{rankInfo.fullLabel}</div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              <strong className="font-mono-tabular">{rankInfo.rankPoints} RP</strong> · {seasonalXp} Season XP ·{' '}
              {lifetimeXp} Lifetime XP
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {featuredIds.length === 0 ? (
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Pin up to 4 unlocked badges below to showcase on your profile.
            </span>
          ) : (
            featuredIds.map((fid) => {
              const b = ACHIEVEMENTS_CATALOG.find((x) => x.id === fid);
              if (!b) return null;
              return (
                <span
                  key={fid}
                  className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold"
                  style={{ backgroundColor: 'var(--accent-light-sage)', borderColor: 'var(--border-subtle)' }}
                >
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  {b.name}
                </span>
              );
            })
          )}
        </div>
      </div>

      {tab === 'trophies' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="aura-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-2.5 h-4 w-4 opacity-50" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search 100 achievements..."
                  className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                />
              </div>
              <select
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as 'All' | AchievementRarity)}
                className="rounded-xl border px-3 py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                {RARITIES.map((r) => (
                  <option key={r} value={r}>
                    Rarity: {r}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'unlocked' | 'locked')}
                className="rounded-xl border px-3 py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                <option value="all">All Status ({ACHIEVEMENTS_CATALOG.length})</option>
                <option value="unlocked">Unlocked ({unlockedCount})</option>
                <option value="locked">Locked ({ACHIEVEMENTS_CATALOG.length - unlockedCount})</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                    catFilter === c ? 'text-white' : ''
                  }`}
                  style={{
                    backgroundColor: catFilter === c ? 'var(--accent-primary)' : 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* 100 Achievements Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBadges.map((b) => {
              const rs = RARITY_STYLES[b.rarity];
              const isPinned = featuredIds.includes(b.id);
              return (
                <div
                  key={b.id}
                  className="aura-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                  style={{ opacity: b.isUnlocked ? 1 : 0.85 }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                        style={{ backgroundColor: rs.bg, color: rs.fg }}
                      >
                        {b.rarity} · {b.category}
                      </span>
                      {b.isUnlocked ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                      ) : (
                        <Lock className="h-4 w-4 opacity-40 shrink-0" />
                      )}
                    </div>
                    <h3 className="mt-2 text-sm font-extrabold flex items-center gap-1.5">
                      <Award className="h-4 w-4 shrink-0" style={{ color: rs.fg }} />
                      {b.name}
                    </h3>
                    <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {b.description}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-semibold tabular-nums">
                      <span>
                        {Math.min(b.progress, b.target)} / {b.target} {b.unit}
                      </span>
                      <span>{b.pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${b.pct}%`,
                          backgroundColor: b.isUnlocked ? '#193D32' : '#789B80',
                        }}
                      />
                    </div>
                    {b.isUnlocked && (
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          {b.unlockedAt ? `Earned ${formatDateLabel(b.unlockedAt)}` : 'Unlocked'}
                        </span>
                        <button
                          type="button"
                          onClick={() => void toggleFeatured(b.id)}
                          className="text-[11px] font-bold hover:underline"
                          style={{ color: 'var(--accent-primary)' }}
                        >
                          {isPinned ? 'Unpin' : 'Feature on Profile'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'rank' && (
        <div className="space-y-5">
          <div className="aura-card rounded-2xl p-5">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-700" />
              All 24 Aura Rank Divisions (8 Tiers × I / II / III)
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Progress through Bronze, Silver, Gold, Platinum, Diamond, Heroic, Master, and Grand Master across 30-day Study Seasons.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {ALL_RANK_DIVISIONS.map((div) => {
                const isCurrent = rankInfo.fullLabel === div.fullLabel;
                const unlocked = rankInfo.rankPoints >= div.minPoints;
                return (
                  <div
                    key={div.fullLabel}
                    className="rounded-xl border p-3 flex items-center gap-3"
                    style={{
                      borderColor: isCurrent ? div.color : 'var(--border-subtle)',
                      backgroundColor: isCurrent ? div.bgTint : 'var(--bg-canvas)',
                      opacity: unlocked ? 1 : 0.65,
                    }}
                  >
                    <RankEmblem tier={div.tier} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold">{div.fullLabel}</div>
                      <div className="text-[11px] font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                        {div.minPoints}+ RP {isCurrent ? '· CURRENT' : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="aura-card rounded-2xl p-5">
            <h2 className="text-sm font-bold">Rank Promotion History ({rankHistory.length})</h2>
            {rankHistory.length === 0 ? (
              <p className="mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Promotions across divisions will appear here as you earn Rank Points this season.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {rankHistory.slice(0, 10).map((rh) => (
                  <div
                    key={rh.id}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <span className="font-bold">
                      {rh.tier} {rh.division} ({rh.rankPoints} RP)
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>{formatDateLabel(rh.achievedAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'xp' && (
        <div className="aura-card rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-700" />
                Verified Study XP Ledger
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Anti-abuse protection active: duplicate actions blocked · Today {xpEarnedToday}/{xpDailyCap} XP cap used.
              </p>
            </div>
          </div>
          {xpHistory.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              No XP entries yet. Complete focus sessions, tasks, revisions, or daily brain challenges to earn verified XP.
            </p>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {[...xpHistory]
                .sort((a, b) => b.earnedAt.localeCompare(a.earnedAt))
                .slice(0, 40)
                .map((x) => (
                  <div
                    key={x.id}
                    className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <div>
                      <div className="font-semibold">{x.reason}</div>
                      <div style={{ color: 'var(--text-secondary)' }}>{formatDateLabel(x.earnedAt)}</div>
                    </div>
                    <div className="font-mono-tabular font-extrabold text-emerald-800">+{x.amount} XP</div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
