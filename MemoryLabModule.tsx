import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Brain,
  Check,
  Edit3,
  Plus,
  Radar,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import type { Flashcard, FlashcardDeck } from '../types/study';
import {
  addDaysToDateKey,
  applySpacedRepetition,
  getForgettingRadarCards,
  toDateKey,
} from '../utils/studyLogic';

type MemoryTab = 'study' | 'decks' | 'radar';

export const MemoryLabModule: React.FC = () => {
  const {
    subjects,
    chapters,
    flashcardDecks,
    flashcards,
    revisionHistory,
    upsertRecord,
    removeRecord,
    recordFlashcardReview,
    requestConfirm,
    notify,
    formatDateLabel,
  } = useStudy();

  const todayKey = toDateKey();
  const tomorrowKey = addDaysToDateKey(todayKey, 1);

  const [tab, setTab] = useState<MemoryTab>('study');
  const [selectedDeckId, setSelectedDeckId] = useState<string>('all');
  const [queueFilter, setQueueFilter] = useState<'today' | 'tomorrow' | 'later' | 'difficult'>('today');
  const [flipped, setFlipped] = useState(false);

  // Deck form
  const [deckTitle, setDeckTitle] = useState('');
  const [deckSubjectId, setDeckSubjectId] = useState(subjects[0]?.id ?? '');
  const [deckDailyGoal, setDeckDailyGoal] = useState(15);

  // Card form
  const [cardDeckId, setCardDeckId] = useState(flashcardDecks[0]?.id ?? '');
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardFront, setCardFront] = useState('');
  const [cardBack, setCardBack] = useState('');

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckTitle.trim()) {
      notify('Validation Error', 'Enter a flashcard deck title.', 'warning');
      return;
    }
    const deck: FlashcardDeck = {
      id: createUid('deck'),
      title: deckTitle.trim(),
      subjectId: deckSubjectId || subjects[0]?.id || '',
      dailyGoal: Math.max(1, deckDailyGoal),
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('flashcardDecks', deck);
    setCardDeckId(deck.id);
    setDeckTitle('');
    notify('Deck Created', `"${deck.title}" is ready for flashcards.`, 'success');
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetDeckId = cardDeckId || flashcardDecks[0]?.id;
    if (!targetDeckId) {
      notify('Create a Deck First', 'Create a flashcard deck before adding cards.', 'warning');
      return;
    }
    if (!cardFront.trim() || !cardBack.trim()) {
      notify('Validation Error', 'Both Front and Back content are required.', 'warning');
      return;
    }
    const deck = flashcardDecks.find((d) => d.id === targetDeckId);
    const existing = editingCardId ? flashcards.find((c) => c.id === editingCardId) : null;
    const card: Flashcard = existing
      ? {
          ...existing,
          deckId: targetDeckId,
          subjectId: deck?.subjectId ?? existing.subjectId,
          front: cardFront.trim(),
          back: cardBack.trim(),
        }
      : {
          id: createUid('card'),
          deckId: targetDeckId,
          subjectId: deck?.subjectId ?? subjects[0]?.id ?? '',
          chapterId: deck?.chapterId,
          front: cardFront.trim(),
          back: cardBack.trim(),
          intervalDays: 1,
          easeFactor: 2.5,
          repetitions: 0,
          lapses: 0,
          nextReviewDate: todayKey,
          createdAt: new Date().toISOString(),
        };
    await upsertRecord('flashcards', card);
    setEditingCardId(null);
    setCardFront('');
    setCardBack('');
    notify('Flashcard Saved', 'Updated Memory Lab deck.', 'success');
  };

  const scopedCards = useMemo(
    () =>
      flashcards.filter((c) =>
        selectedDeckId === 'all' ? true : c.deckId === selectedDeckId
      ),
    [flashcards, selectedDeckId]
  );

  const queues = useMemo(() => {
    return {
      today: scopedCards.filter((c) => c.nextReviewDate <= todayKey),
      tomorrow: scopedCards.filter((c) => c.nextReviewDate === tomorrowKey),
      later: scopedCards.filter((c) => c.nextReviewDate > tomorrowKey),
      difficult: scopedCards.filter((c) => c.lapses >= 1 || c.easeFactor < 2.2),
    };
  }, [scopedCards, todayKey, tomorrowKey]);

  const activeQueue = queues[queueFilter];
  const currentCard = activeQueue[0] ?? null;

  const radarCards = useMemo(
    () => getForgettingRadarCards(flashcards, todayKey),
    [flashcards, todayKey]
  );

  const reviewsTodayCount = useMemo(
    () => revisionHistory.filter((r) => r.reviewedAt.startsWith(todayKey)).length,
    [revisionHistory, todayKey]
  );

  const handleReviewOutcome = async (outcome: 'remember' | 'practice') => {
    if (!currentCard) return;
    const nextCard = applySpacedRepetition(currentCard, outcome, todayKey);
    setFlipped(false);
    await recordFlashcardReview(nextCard, outcome);
    notify(
      outcome === 'remember' ? 'Scheduled Ahead' : 'Marked for Practice',
      `Next review on ${formatDateLabel(nextCard.nextReviewDate)} (${nextCard.intervalDays}d interval).`,
      outcome === 'remember' ? 'success' : 'info'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Memory Lab</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Active recall flashcards with spaced repetition and Forgetting Radar tracking
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl p-1" style={{ backgroundColor: 'var(--bg-card-muted)' }}>
          {(
            [
              ['study', 'Revision Queue'],
              ['decks', 'Decks & Cards'],
              ['radar', 'Forgetting Radar'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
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

      {/* Top Stats Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--accent-light-sage)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Review Today</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{queues.today.length}</div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Review Tomorrow</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{queues.tomorrow.length}</div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--accent-peach)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Difficult Cards</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{queues.difficult.length}</div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--accent-yellow)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Reviewed Today</div>
          <div className="mt-1 font-mono-tabular text-2xl font-extrabold">{reviewsTodayCount}</div>
        </div>
      </div>

      {/* TAB 1: STUDY QUEUE */}
      {tab === 'study' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['today', `Review Today (${queues.today.length})`],
                  ['tomorrow', `Tomorrow (${queues.tomorrow.length})`],
                  ['later', `Review Later (${queues.later.length})`],
                  ['difficult', `Difficult (${queues.difficult.length})`],
                ] as const
              ).map(([q, label]) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setQueueFilter(q);
                    setFlipped(false);
                  }}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: queueFilter === q ? 'var(--accent-primary)' : 'var(--bg-card)',
                    color: queueFilter === q ? '#FFFFFF' : 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by deck"
              value={selectedDeckId}
              onChange={(e) => {
                setSelectedDeckId(e.target.value);
                setFlipped(false);
              }}
              className="rounded-xl border px-3 py-1.5 text-xs"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="all">All Decks</option>
              {flashcardDecks.map((d) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
          </div>

          {!currentCard ? (
            <div
              className="rounded-2xl border border-dashed p-10 text-center"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
            >
              <Brain className="mx-auto h-10 w-10 opacity-35" />
              <h2 className="mt-3 text-lg font-bold">Queue Clear</h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {flashcards.length === 0
                  ? 'Create a flashcard deck and add your first cards to begin spaced repetition.'
                  : 'No cards waiting in this queue. Switch queues or create new cards.'}
              </p>
              <button
                type="button"
                onClick={() => setTab('decks')}
                className="mt-4 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Manage Decks & Cards
              </button>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-4">
              <div
                onClick={() => setFlipped((f) => !f)}
                className="perspective-1000 cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setFlipped((f) => !f);
                  }
                }}
                aria-label="Flip flashcard"
              >
                <div
                  className={`preserve-3d relative min-h-[270px] w-full transition-transform duration-500 ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div
                    className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-2xl border p-8 text-center shadow-sm"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                  >
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                      Front · {subjects.find((s) => s.id === currentCard.subjectId)?.name ?? 'General'}
                    </span>
                    <p className="mt-4 text-xl font-bold leading-snug">{currentCard.front}</p>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <RotateCw className="h-3.5 w-3.5" /> Click card or press Space to flip
                    </span>
                  </div>

                  {/* Back */}
                  <div
                    className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-2xl border p-8 text-center shadow-sm"
                    style={{ backgroundColor: 'var(--accent-light-sage)', borderColor: 'var(--accent-secondary)' }}
                  >
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
                      Answer
                    </span>
                    <p className="mt-4 text-lg font-semibold leading-relaxed">{currentCard.back}</p>
                    <span className="mt-5 font-mono-tabular text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Interval: {currentCard.intervalDays}d · Lapses: {currentCard.lapses}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleReviewOutcome('practice')}
                  className="inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold"
                  style={{ backgroundColor: 'var(--accent-peach)', borderColor: 'var(--border-subtle)' }}
                >
                  <X className="h-4 w-4" />
                  Need Practice (1d)
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewOutcome('remember')}
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Check className="h-4 w-4" />
                  Remember
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DECKS & CARDS CRUD */}
      {tab === 'decks' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            {/* Create Deck */}
            <form
              onSubmit={handleCreateDeck}
              className="rounded-2xl border p-5 space-y-3"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
            >
              <h2 className="text-base font-bold">Create Flashcard Deck</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Deck Title</label>
                <input
                  type="text"
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                  placeholder="e.g. Biology Cell Definitions"
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Subject</label>
                  <select
                    value={deckSubjectId}
                    onChange={(e) => setDeckSubjectId(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Daily Goal</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={deckDailyGoal}
                    onChange={(e) => setDeckDailyGoal(Number(e.target.value) || 10)}
                    className="w-full rounded-xl border px-3 py-2 text-xs font-mono-tabular"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Plus className="h-3.5 w-3.5" /> Create Deck
              </button>
            </form>

            {/* Create / Edit Flashcard */}
            <form
              onSubmit={handleSaveCard}
              className="rounded-2xl border p-5 space-y-3"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
            >
              <h2 className="text-base font-bold">{editingCardId ? 'Edit Flashcard' : 'Add Flashcard'}</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Deck</label>
                <select
                  value={cardDeckId || flashcardDecks[0]?.id || ''}
                  onChange={(e) => setCardDeckId(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  {flashcardDecks.length === 0 ? (
                    <option value="">Create a deck first</option>
                  ) : (
                    flashcardDecks.map((d) => (
                      <option key={d.id} value={d.id}>{d.title}</option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Front (Question / Concept)</label>
                <textarea
                  rows={2}
                  value={cardFront}
                  onChange={(e) => setCardFront(e.target.value)}
                  placeholder="What is the powerhouse of the cell?"
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Back (Answer / Explanation)</label>
                <textarea
                  rows={3}
                  value={cardBack}
                  onChange={(e) => setCardBack(e.target.value)}
                  placeholder="Mitochondria produce ATP through cellular respiration."
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
              <div className="flex gap-2">
                {editingCardId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCardId(null);
                      setCardFront('');
                      setCardBack('');
                    }}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold"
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
                  {editingCardId ? 'Update Card' : 'Add Flashcard'}
                </button>
              </div>
            </form>
          </div>

          <div
            className="lg:col-span-7 rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="text-base font-bold">Your Decks & Cards ({flashcards.length})</h2>

            {flashcardDecks.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                No decks yet. Create your first deck on the left.
              </p>
            ) : (
              <div className="space-y-4">
                {flashcardDecks.map((deck) => {
                  const deckCards = flashcards.filter((c) => c.deckId === deck.id);
                  const subj = subjects.find((s) => s.id === deck.subjectId);
                  return (
                    <div
                      key={deck.id}
                      className="rounded-xl border p-4 space-y-2.5"
                      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-bold text-sm">{deck.title}</div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                            {subj?.name ?? 'General'} · {deckCards.length} cards · Goal {deck.dailyGoal}/day
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            requestConfirm({
                              title: 'Delete Deck',
                              description: `Delete deck "${deck.title}"?`,
                              confirmLabel: 'Delete',
                              danger: true,
                              onConfirm: () => removeRecord('flashcardDecks', deck.id),
                            })
                          }
                          aria-label={`Delete deck ${deck.title}`}
                          className="text-red-600 opacity-70 hover:opacity-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {deckCards.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {deckCards.map((c) => (
                            <div
                              key={c.id}
                              className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
                              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-semibold">{c.front}</div>
                                <div className="truncate" style={{ color: 'var(--text-secondary)' }}>{c.back}</div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCardId(c.id);
                                    setCardDeckId(c.deckId);
                                    setCardFront(c.front);
                                    setCardBack(c.back);
                                  }}
                                  aria-label={`Edit card ${c.front}`}
                                  className="rounded p-1 hover:bg-black/5"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeRecord('flashcards', c.id)}
                                  aria-label={`Delete card ${c.front}`}
                                  className="rounded p-1 text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: FORGETTING RADAR */}
      {tab === 'radar' && (
        <div
          className="rounded-2xl border p-6 space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5">
            <Radar className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
            <div>
              <h2 className="text-base font-bold">Forgetting Radar</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Cards overdue or unreviewed for 5+ days based on your stored review history
              </p>
            </div>
          </div>

          {radarCards.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
              No at-risk cards detected right now. Keep reviewing regularly!
            </div>
          ) : (
            <div className="space-y-2.5">
              {radarCards.map(({ card, staleDays, urgency }) => {
                const subj = subjects.find((s) => s.id === card.subjectId);
                return (
                  <div
                    key={card.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm"
                    style={{
                      backgroundColor: urgency === 'High' ? 'var(--accent-peach)' : 'var(--bg-canvas)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div className="font-bold">{card.front}</div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {subj?.name ?? 'General'} · Due {formatDateLabel(card.nextReviewDate)} · {staleDays}d stale
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {urgency} Urgency
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDeckId(card.deckId);
                          setQueueFilter('today');
                          setTab('study');
                        }}
                        className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      >
                        Review Now
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
