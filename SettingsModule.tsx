import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Download,
  Palette,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Upload,
  User,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { BrowserAccessPanelContent } from '../components/BrowserAccessModal';
import { ModuleIconBadge } from '../components/ModuleIconBadge';
import type {
  NotificationLanguage,
  NotificationStyle,
  ThemeId,
} from '../types/study';
import { DEFAULT_XP_CONFIG } from '../utils/auraLogic';

const THEMES: Array<{ id: ThemeId; name: string; swatch: string[]; desc: string }> = [
  { id: 'aura-sage', name: 'Aura Sage (Default)', swatch: ['#193D32', '#789B80', '#F7F6F0'], desc: 'Calm botanical cream & forest' },
  { id: 'forest-classic', name: 'Forest Classic', swatch: ['#112C22', '#789B80', '#EFF3EE'], desc: 'Deep woodland slate & sage' },
  { id: 'warm-ivory', name: 'Warm Ivory', swatch: ['#322A22', '#CBB195', '#FAF7F0'], desc: 'Parchment paper & espresso ink' },
  { id: 'lavender-mist', name: 'Lavender Mist', swatch: ['#2D2642', '#B4A7D6', '#F4F2F8'], desc: 'Quiet twilight plum & lilac' },
  { id: 'ocean-calm', name: 'Ocean Calm', swatch: ['#163340', '#8DBEC9', '#EFF4F6'], desc: 'Coastal slate & cool seafoam' },
  { id: 'sunset-sand', name: 'Sunset Sand', swatch: ['#3D2824', '#C48B76', '#F9F3EC'], desc: 'Warm sandstone & terracotta' },
  { id: 'dark-forest', name: 'Dark Forest (Night)', swatch: ['#0B140F', '#7DB88D', '#121D17'], desc: 'Low-glare nocturnal study mode' },
];

export const SettingsModule: React.FC = () => {
  const {
    profile,
    settings,
    updateProfile,
    updateSettings,
    exportBackup,
    importBackup,
    resetApplication,
    requestConfirm,
    notify,
    getDialogue,
  } = useStudy();

  const [name, setName] = useState(profile.name);
  const [grade, setGrade] = useState(profile.grade);
  const [schoolName, setSchoolName] = useState(profile.schoolName);
  const [preferredLanguage, setPreferredLanguage] = useState(profile.preferredLanguage);
  const [learningPreferences, setLearningPreferences] = useState(profile.learningPreferences);
  const [dailyGoal, setDailyGoal] = useState(String(profile.dailyStudyGoalMinutes));
  const [sessionMins, setSessionMins] = useState(String(profile.preferredSessionMinutes));
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarDataUrl ?? '');

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(profile.name);
    setGrade(profile.grade);
    setSchoolName(profile.schoolName);
    setPreferredLanguage(profile.preferredLanguage);
    setLearningPreferences(profile.learningPreferences);
    setDailyGoal(String(profile.dailyStudyGoalMinutes));
    setSessionMins(String(profile.preferredSessionMinutes));
    setAvatarUrl(profile.avatarDataUrl ?? '');
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      notify('Validation Error', 'Student name is required.', 'warning');
      return;
    }
    const g = Number(dailyGoal);
    const s = Number(sessionMins);
    if (!Number.isFinite(g) || g < 10 || g > 720) {
      notify('Validation Error', 'Daily study goal must be between 10 and 720 minutes.', 'warning');
      return;
    }
    if (!Number.isFinite(s) || s < 5 || s > 180) {
      notify('Validation Error', 'Preferred session length must be 5–180 minutes.', 'warning');
      return;
    }
    await updateProfile({
      name: name.trim(),
      grade: grade.trim() || 'Student',
      schoolName: schoolName.trim(),
      preferredLanguage: preferredLanguage.trim() || 'English',
      learningPreferences: learningPreferences.trim(),
      dailyStudyGoalMinutes: Math.round(g),
      preferredSessionMinutes: Math.round(s),
      avatarDataUrl: avatarUrl || undefined,
    });
    notify('Settings Saved', 'Your Aura student profile is stored locally.', 'success');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAvatarUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleExportBackup = async () => {
    const snap = await exportBackup();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-with-aura-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup Exported', 'Your complete local STUDY WITH AURA database was downloaded.', 'success');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importBackup(parsed);
      if (!res.ok) {
        notify('Import Failed', res.error ?? 'Invalid backup JSON.', 'error');
      } else {
        notify('Backup Restored', 'Your study data has been restored from backup.', 'success');
      }
    } catch {
      notify('Import Failed', 'Could not parse JSON backup file.', 'error');
    }
    e.target.value = '';
  };

  const xpCfg = settings.xpConfig ?? DEFAULT_XP_CONFIG;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ModuleIconBadge route="settings" size="lg" />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Aura Personalization & Settings Studio</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Customize themes, spacing density, English/Tanglish notification dialogues, leave guards, XP caps, and Chrome access.
          </p>
        </div>
      </div>

      {/* Chrome Browser Permissions Helper */}
      <div className="aura-card rounded-2xl p-6">
        <BrowserAccessPanelContent />
      </div>

      {/* Student Profile */}
      <form onSubmit={handleSaveProfile} className="aura-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <User className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
          <h2 className="text-base font-bold">Student Profile & Preferences</h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {avatarUrl ? (
            <img src={avatarUrl} alt={name} className="h-14 w-14 rounded-full object-cover border" />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full text-lg font-extrabold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
              {profile.initials}
            </div>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => avatarInputRef.current?.click()} className="rounded-xl border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: 'var(--border-subtle)' }}>
              Upload Avatar
            </button>
            {avatarUrl && (
              <button type="button" onClick={() => setAvatarUrl('')} className="rounded-xl border px-3 py-1.5 text-xs font-semibold text-red-600" style={{ borderColor: 'var(--border-subtle)' }}>
                Remove
              </button>
            )}
            <input ref={avatarInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Student Name *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Grade / Class</label>
            <input type="text" value={grade} onChange={(e) => setGrade(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">School / College</label>
            <input type="text" value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Preferred Explanation Language</label>
            <input type="text" value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Daily Study Goal (minutes)</label>
            <input type="number" min={10} max={720} value={dailyGoal} onChange={(e) => setDailyGoal(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Default Pomodoro (minutes)</label>
            <input type="number" min={5} max={180} value={sessionMins} onChange={(e) => setSessionMins(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm font-mono-tabular" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }} />
          </div>
        </div>

        <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
          <Save className="h-3.5 w-3.5" /> Save Profile
        </button>
      </form>

      {/* Personalization Studio */}
      <div className="aura-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
          <h2 className="text-base font-bold">Theme & Interface Density</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {THEMES.map((t) => {
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => void updateSettings({ theme: t.id })}
                className="rounded-2xl border p-4 text-left transition-all"
                style={{
                  backgroundColor: active ? 'var(--accent-light-sage)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-1.5 mb-2">
                  {t.swatch.map((hex) => (
                    <span key={hex} className="h-5 w-5 rounded-full border" style={{ backgroundColor: hex }} />
                  ))}
                </div>
                <div className="text-sm font-bold">{t.name}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{t.desc}</div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 pt-3 border-t sm:grid-cols-4 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <label className="block font-semibold mb-1">Spacing Density</label>
            <select
              value={settings.spacingDensity ?? 'comfortable'}
              onChange={(e) => void updateSettings({ spacingDensity: e.target.value as 'comfortable' | 'compact' })}
              className="w-full rounded-xl border px-3 py-2"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold mb-1">Leave Guard Behavior</label>
            <select
              value={settings.leaveConfirmMode ?? 'active-only'}
              onChange={(e) => void updateSettings({ leaveConfirmMode: e.target.value as 'active-only' | 'always' | 'off' })}
              className="w-full rounded-xl border px-3 py-2"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="active-only">Warn only during active Focus</option>
              <option value="always">Always confirm browser close</option>
              <option value="off">Off (in-app button still works)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold mb-1">Date Format</label>
            <select
              value={settings.dateFormat}
              onChange={(e) => void updateSettings({ dateFormat: e.target.value as typeof settings.dateFormat })}
              className="w-full rounded-xl border px-3 py-2"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="MMM DD, YYYY">Dec 6, 2026</option>
              <option value="DD/MM/YYYY">06/12/2026</option>
              <option value="YYYY-MM-DD">2026-12-06</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.sidebarCompact}
                onChange={(e) => void updateSettings({ sidebarCompact: e.target.checked })}
                className="accent-emerald-800"
              />
              <span className="font-semibold">Compact Sidebar</span>
            </label>
          </div>
        </div>
      </div>

      {/* English & Tanglish Notification Dialogues + XP Config */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="aura-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
            <h2 className="text-base font-bold">Notification Dialogues (English / Tanglish)</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Dialogue Language</label>
              <select
                value={settings.notificationLanguage ?? 'en'}
                onChange={(e) =>
                  void updateSettings({ notificationLanguage: e.target.value as NotificationLanguage })
                }
                className="w-full rounded-xl border px-3 py-2"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                <option value="en">English</option>
                <option value="tanglish">Tanglish (Natural Tamil-English)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Dialogue Tone</label>
              <select
                value={settings.notificationStyle ?? 'motivational'}
                onChange={(e) =>
                  void updateSettings({ notificationStyle: e.target.value as NotificationStyle })
                }
                className="w-full rounded-xl border px-3 py-2"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              >
                <option value="normal">Normal Mode</option>
                <option value="fun">Fun Mode</option>
                <option value="motivational">Motivational Mode</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl p-3.5 text-xs" style={{ backgroundColor: 'var(--accent-light-sage)' }}>
            <div className="font-bold">Live Preview:</div>
            <p className="mt-1">“{getDialogue('focus', 1)}”</p>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.notificationsEnabled}
                onChange={(e) => void updateSettings({ notificationsEnabled: e.target.checked })}
                className="accent-emerald-800"
              />
              <span>Deliver task & focus reminders</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => void updateSettings({ soundEnabled: e.target.checked })}
                className="accent-emerald-800"
              />
              <span>Gentle completion chime</span>
            </label>
          </div>
        </div>

        <div className="aura-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
            <h2 className="text-base font-bold">Configurable XP Rewards & Anti-Abuse Cap</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            {(
              [
                ['task', 'Task Done XP'],
                ['focus', 'Focus Block XP'],
                ['revision', 'Flashcard Set XP'],
                ['dailyGoal', 'Daily Goal XP'],
                ['brainChallenge', 'Brain Daily XP'],
                ['dailyCap', 'Daily XP Cap'],
              ] as const
            ).map(([k, lbl]) => (
              <div key={k}>
                <label className="block font-semibold mb-1">{lbl}</label>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={xpCfg[k]}
                  onChange={(e) =>
                    void updateSettings({
                      xpConfig: { ...xpCfg, [k]: Math.max(1, Number(e.target.value) || 10) },
                    })
                  }
                  className="w-full rounded-xl border px-3 py-1.5 font-mono-tabular"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Local Data Management */}
      <div className="aura-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
          <h2 className="text-base font-bold">100% Free Local Storage & JSON Backups</h2>
        </div>

        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          All STUDY WITH AURA notebooks, tasks, revision plans, exams, flashcards, brain game runs, ranks, achievements, and settings live privately in this browser’s IndexedDB with zero paid cloud storage.
        </p>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={handleExportBackup} className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
            <Download className="h-3.5 w-3.5" /> Export JSON Backup
          </button>

          <button type="button" onClick={() => backupInputRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-subtle)' }}>
            <Upload className="h-3.5 w-3.5" /> Import JSON Backup
          </button>
          <input ref={backupInputRef} type="file" accept=".json" onChange={handleImportBackup} className="hidden" />

          <button
            type="button"
            onClick={() =>
              requestConfirm({
                title: 'Reset Application Data',
                description: 'This will permanently erase all notes, tasks, exams, flashcards, and progress stored in this browser. Export a backup first if needed.',
                confirmLabel: 'Reset Everything',
                danger: true,
                onConfirm: resetApplication,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold text-red-600"
            style={{ borderColor: '#FCA5A5' }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Application
          </button>
        </div>
      </div>
    </div>
  );
};
