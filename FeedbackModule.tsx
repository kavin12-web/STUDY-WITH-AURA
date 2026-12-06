import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  MessageSquareHeart,
  Plus,
  Rocket,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import { ModuleIconBadge } from '../components/ModuleIconBadge';
import type { FeedbackIdeaItem, IdeaStatus } from '../types/study';

const WHATS_NEW_ITEMS = [
  'Rebranded into STUDY WITH AURA with calm editorial sage, ivory, lavender, ocean, and sunset palettes.',
  'Added 100 verified Achievements across 10 categories with Common, Rare, Epic, and Legendary tiers.',
  'Launched 24-Division Aura Rank (Bronze I -> Grand Master III) with 30-day seasonal study cycles.',
  'Built 15 playable Brain Games with Daily Challenges, Sudoku, Chess Tactics, Memory Match, and Reaction Rush.',
  'Added Floating Draggable AURA TOOLBOX (23 utilities) and CTRL+K Aura Quick Launcher.',
  'Added Chrome Permissions Helper, Smart Exit/Leave Confirmation Popup, English & Tanglish Dialogues, and Smart Revision Planner.',
];

const ROADMAP_ITEMS = [
  { quarter: 'Phase 1 (Live)', title: 'Local-First OS & 15 Productivity Tools', status: 'Released' },
  { quarter: 'Phase 2 (Next)', title: 'Optional Peer-to-Peer Study Room Sync Protocol', status: 'Planned' },
  { quarter: 'Phase 3 (Explore)', title: 'Printable Weekly Report Card & Exam Sheets', status: 'Under Review' },
];

export const FeedbackModule: React.FC = () => {
  const {
    settings,
    updateSettings,
    ideaBoard,
    upsertRecord,
    removeRecord,
    openExternalWithGuard,
    notify,
    formatDateLabel,
  } = useStudy();

  const [formUrlInput, setFormUrlInput] = useState(
    settings.googleFeedbackFormUrl || 'https://docs.google.com/forms'
  );
  const [showDevGuide, setShowDevGuide] = useState(false);

  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaDesc, setIdeaDesc] = useState('');
  const [ideaCat, setIdeaCat] = useState<FeedbackIdeaItem['category']>('Feature');

  const handleSaveFormUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({ googleFeedbackFormUrl: formUrlInput.trim() });
    notify('Feedback URL Saved', 'Your custom Google Form URL is stored locally.', 'success');
  };

  const handleAddIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaTitle.trim()) return;
    const item: FeedbackIdeaItem = {
      id: createUid('idea'),
      title: ideaTitle.trim(),
      description: ideaDesc.trim(),
      category: ideaCat,
      status: 'Suggested',
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('ideaBoard', item);
    setIdeaTitle('');
    setIdeaDesc('');
    notify('Idea Saved Locally', 'Added to your local Suggestion & Roadmap Board.', 'success');
  };

  const cycleIdeaStatus = async (item: FeedbackIdeaItem) => {
    const order: IdeaStatus[] = ['Suggested', 'Under Review', 'Planned', 'In Development', 'Released'];
    const next = order[(order.indexOf(item.status) + 1) % order.length];
    await upsertRecord('ideaBoard', { ...item, status: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ModuleIconBadge route="feedback" size="lg" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Your Ideas Shape Study With Aura</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Share feedback privately via Google Forms, log suggestions locally, and track the product roadmap.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            openExternalWithGuard(
              formUrlInput.trim() || 'https://docs.google.com/forms',
              'Google Feedback Form (opens in a new tab)'
            )
          }
          className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold text-white shadow-sm"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <MessageSquareHeart className="h-4 w-4" />
          SHARE YOUR FEEDBACK
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Google Form Configuration & Developer Dashboard Guide */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6 aura-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold">Google Feedback Form Link & Setup</h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            100% free feedback collection with zero paid storage: responses go directly to your private Google Form and linked Google Sheet (only visible to the creator).
          </p>
          <form onSubmit={handleSaveFormUrl} className="flex gap-2">
            <input
              type="url"
              value={formUrlInput}
              onChange={(e) => setFormUrlInput(e.target.value)}
              placeholder="https://docs.google.com/forms/d/e/.../viewform"
              className="flex-1 rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Save Link
            </button>
          </form>

          <button
            type="button"
            onClick={() => setShowDevGuide((s) => !s)}
            className="text-xs font-bold hover:underline"
            style={{ color: 'var(--accent-primary)' }}
          >
            {showDevGuide ? 'Hide 13-Question Form & Private Developer Dashboard Guide' : 'View 13-Question Form & Private Developer Dashboard Guide'}
          </button>

          {showDevGuide && (
            <div className="rounded-xl border p-4 text-xs space-y-2" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
              <div className="font-bold">Recommended 13 Google Form Questions:</div>
              <ol className="list-decimal pl-4 space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                <li>Submission Type (Bug Report / Feature Request / General Feedback)</li>
                <li>Grade Level or Academic Stage</li>
                <li>Browser & Device Used (Desktop Chrome / Mobile)</li>
                <li>Overall Rating (1–5)</li>
                <li>Design & Readability Rating (1–5)</li>
                <li>App Speed & Responsiveness (1–5)</li>
                <li>Most Useful Modules (Multi-select)</li>
                <li>Least Used Modules (Multi-select)</li>
                <li>Bugs or Broken Steps Encountered</li>
                <li>Features Missing for Daily Study</li>
                <li>Improvements for Existing Tools</li>
                <li>Anything Confusing or Hard to Find</li>
                <li>Additional Comments or Ideas</li>
              </ol>
              <div className="pt-1 font-semibold">
                Private Creator Analytics: Link the Form to a private Google Sheet to track Total Submissions, Average Ratings, Bugs vs Features, and Module Rankings privately.
              </div>
            </div>
          )}
        </div>

        {/* Local Idea & Suggestion Board */}
        <div className="lg:col-span-6 aura-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-amber-700" />
              Personal Idea & Suggestion Scratchpad
            </h2>
            <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              Stored locally in IndexedDB
            </span>
          </div>
          <form onSubmit={handleAddIdea} className="space-y-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                placeholder="Idea or bug note..."
                className="flex-1 rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />
              <select
                value={ideaCat}
                onChange={(e) => setIdeaCat(e.target.value as FeedbackIdeaItem['category'])}
                className="rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                <option value="Feature">Feature</option>
                <option value="Improvement">Improvement</option>
                <option value="Bug">Bug</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={ideaDesc}
                onChange={(e) => setIdeaDesc(e.target.value)}
                placeholder="Optional details..."
                className="flex-1 rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </form>

          {ideaBoard.length > 0 && (
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {ideaBoard.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">{item.title}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>
                      {item.category} · {formatDateLabel(item.createdAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void cycleIdeaStatus(item)}
                      className="rounded-lg border px-2 py-0.5 font-semibold"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--accent-light-sage)' }}
                    >
                      {item.status}
                    </button>
                    <button type="button" onClick={() => void removeRecord('ideaBoard', item.id)} className="text-red-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* What's New & Roadmap */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="aura-card rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-700" />
            What’s New in STUDY WITH AURA
          </h2>
          <ul className="space-y-2 text-xs">
            {WHATS_NEW_ITEMS.map((line, i) => (
              <li key={i} className="flex items-start gap-2 rounded-xl p-2.5" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="aura-card rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Rocket className="h-4 w-4 text-emerald-700" />
            Upcoming Roadmap
          </h2>
          <div className="space-y-2.5">
            {ROADMAP_ITEMS.map((rm) => (
              <div
                key={rm.title}
                className="flex items-center justify-between rounded-xl border p-3 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                <div>
                  <div className="font-bold">{rm.title}</div>
                  <div style={{ color: 'var(--text-secondary)' }}>{rm.quarter}</div>
                </div>
                <span className="rounded-lg px-2.5 py-1 font-bold" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
                  {rm.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
