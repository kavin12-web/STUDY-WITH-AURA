import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Clock,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { toDateKey } from '../utils/studyLogic';

type FocusMode = 'pomodoro' | 'custom' | 'stopwatch' | 'short-break' | 'long-break';
type AmbientPreset = 'none' | 'rain' | 'brown-noise' | 'calm-drone';

export const FocusZoneModule: React.FC = () => {
  const {
    subjects,
    profile,
    settings,
    focusSessions,
    recordFocusSession,
    removeRecord,
    requestConfirm,
    notify,
    formatDateLabel,
  } = useStudy();

  const [mode, setMode] = useState<FocusMode>('pomodoro');
  const [customMinutes, setCustomMinutes] = useState(45);
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id ?? '');
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [distractions, setDistractions] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Ambient Sound engine (100% browser Web Audio API + optional local file)
  const [ambient, setAmbient] = useState<AmbientPreset>('none');
  const [ambientVolume, setAmbientVolume] = useState(0.25);
  const [localAudioUrl, setLocalAudioUrl] = useState<string | null>(null);
  const [localAudioName, setLocalAudioName] = useState('');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceNodeRef = useRef<AudioNode | null>(null);
  const localAudioElRef = useRef<HTMLAudioElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Focus Session Diary state
  const [diaryOpen, setDiaryOpen] = useState(false);
  const [pendingDurationMins, setPendingDurationMins] = useState(25);
  const [diaryStudied, setDiaryStudied] = useState('');
  const [diaryCompleted, setDiaryCompleted] = useState('');
  const [diaryDifficult, setDiaryDifficult] = useState('');
  const [diaryContinue, setDiaryContinue] = useState('');

  const getInitialDurationSeconds = (m: FocusMode) => {
    if (m === 'pomodoro') return (profile.preferredSessionMinutes || 25) * 60;
    if (m === 'short-break') return 5 * 60;
    if (m === 'long-break') return 15 * 60;
    if (m === 'custom') return Math.max(1, customMinutes) * 60;
    return 0;
  };

  const switchMode = (nextMode: FocusMode) => {
    setRunning(false);
    setMode(nextMode);
    setDistractions(0);
    if (nextMode === 'stopwatch') {
      setStopwatchSeconds(0);
    } else {
      setSecondsLeft(getInitialDurationSeconds(nextMode));
    }
  };

  const playCompletionChime = () => {
    if (!settings.soundEnabled) return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.85);
    } catch {
      // AudioContext blocked if no user gesture
    }
  };

  // Timer tick
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (mode === 'stopwatch') {
        setStopwatchSeconds((s) => s + 1);
      } else {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setRunning(false);
            playCompletionChime();
            const completedMins = Math.max(
              1,
              Math.round(getInitialDurationSeconds(mode) / 60)
            );
            if (mode === 'short-break' || mode === 'long-break') {
              notify('Break Complete', 'Ready to start your next study session.', 'info');
            } else {
              setPendingDurationMins(completedMins);
              setDiaryOpen(true);
            }
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ambient Web Audio generator
  const stopAmbientAudio = () => {
    try {
      if (sourceNodeRef.current && 'stop' in sourceNodeRef.current) {
        (sourceNodeRef.current as AudioScheduledSourceNode).stop();
      }
      sourceNodeRef.current?.disconnect();
    } catch {
      // ignore
    }
    sourceNodeRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    stopAmbientAudio();
    if (ambient === 'none') return;

    try {
      const ctx = new AudioContext();
      const gain = ctx.createGain();
      gain.gain.value = ambientVolume;
      gain.connect(ctx.destination);
      audioCtxRef.current = ctx;
      gainNodeRef.current = gain;

      if (ambient === 'calm-drone') {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 174;
        osc.connect(gain);
        osc.start();
        sourceNodeRef.current = osc;
      } else {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          if (ambient === 'brown-noise') {
            output[i] = (lastOut + 0.02 * white) / 1.02;
            lastOut = output[i];
            output[i] *= 3.0;
          } else {
            // Soft filtered rain approximation
            output[i] = (lastOut + 0.08 * white) / 1.08;
            lastOut = output[i];
            output[i] *= 1.6;
          }
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        noise.connect(gain);
        noise.start();
        sourceNodeRef.current = noise;
      }
    } catch {
      notify('Audio Notice', 'Click play again if browser audio was blocked.', 'warning');
    }

    return () => stopAmbientAudio();
  }, [ambient]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = ambientVolume;
    }
    if (localAudioElRef.current) {
      localAudioElRef.current.volume = ambientVolume;
    }
  }, [ambientVolume]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement && containerRef.current) {
      await containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleLogSessionNow = () => {
    setRunning(false);
    const totalSecs =
      mode === 'stopwatch'
        ? stopwatchSeconds
        : Math.max(60, getInitialDurationSeconds(mode) - secondsLeft);
    const mins = Math.max(1, Math.round(totalSecs / 60));
    setPendingDurationMins(mins);
    setDiaryOpen(true);
  };

  const saveDiarySession = async (e: React.FormEvent) => {
    e.preventDefault();
    await recordFocusSession({
      subjectId: selectedSubjectId || undefined,
      mode: mode === 'stopwatch' ? 'stopwatch' : mode === 'custom' ? 'custom' : 'pomodoro',
      durationMinutes: pendingDurationMins,
      distractions,
      diaryStudied: diaryStudied.trim(),
      diaryCompleted: diaryCompleted.trim(),
      diaryDifficult: diaryDifficult.trim(),
      diaryContinue: diaryContinue.trim(),
    });
    setDiaryOpen(false);
    setDiaryStudied('');
    setDiaryCompleted('');
    setDiaryDifficult('');
    setDiaryContinue('');
    setDistractions(0);
    if (mode === 'stopwatch') setStopwatchSeconds(0);
    else setSecondsLeft(getInitialDurationSeconds(mode));
  };

  const displaySeconds = mode === 'stopwatch' ? stopwatchSeconds : secondsLeft;
  const minsText = String(Math.floor(displaySeconds / 60)).padStart(2, '0');
  const secsText = String(displaySeconds % 60).padStart(2, '0');

  const totalTargetSecs = Math.max(1, getInitialDurationSeconds(mode));
  const progressRatio =
    mode === 'stopwatch'
      ? ((stopwatchSeconds % 3600) / 3600)
      : Math.max(0, Math.min(1, (totalTargetSecs - secondsLeft) / totalTargetSecs));
  const ringRadius = 110;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - progressRatio * ringCircumference;

  const todayKey = toDateKey();
  const focusTodayMinutes = useMemo(
    () =>
      focusSessions
        .filter((s) => s.completedAt.startsWith(todayKey))
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [focusSessions, todayKey]
  );

  const totalFocusMinutesAll = useMemo(
    () => focusSessions.reduce((sum, s) => sum + s.durationMinutes, 0),
    [focusSessions]
  );

  const handleLocalAudioPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
    const url = URL.createObjectURL(file);
    setLocalAudioUrl(url);
    setLocalAudioName(file.name);
  };

  return (
    <div ref={containerRef} className="space-y-6 p-1" style={{ backgroundColor: isFullscreen ? 'var(--bg-canvas)' : 'transparent' }}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Focus Zone</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Distraction-free Pomodoro, custom timer, stopwatch, ambient audio, and session diary
          </p>
        </div>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold self-start"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Focus'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Timer Card */}
        <div
          className="lg:col-span-7 rounded-2xl border p-6 flex flex-col items-center justify-between"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          {/* Mode Selector */}
          <div className="flex flex-wrap justify-center gap-1.5">
            {(
              [
                ['pomodoro', 'Pomodoro'],
                ['custom', 'Custom Timer'],
                ['stopwatch', 'Stopwatch'],
                ['short-break', 'Short Break'],
                ['long-break', 'Long Break'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className="rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: mode === m ? 'var(--accent-primary)' : 'var(--accent-light-sage)',
                  color: mode === m ? '#FFFFFF' : 'var(--text-primary)',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'custom' && !running && (
            <div className="mt-4 flex items-center gap-2 text-xs">
              <label className="font-semibold">Minutes:</label>
              <input
                type="number"
                min={1}
                max={240}
                value={customMinutes}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(240, Number(e.target.value) || 1));
                  setCustomMinutes(val);
                  setSecondsLeft(val * 60);
                }}
                className="w-20 rounded-xl border px-2.5 py-1 text-center font-mono-tabular"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          )}

          {/* Circular Animated Timer */}
          <div className="relative my-8 flex h-64 w-64 items-center justify-center">
            <svg className="h-64 w-64 -rotate-90" viewBox="0 0 250 250">
              <circle
                cx="125"
                cy="125"
                r={ringRadius}
                fill="none"
                stroke="var(--accent-light-sage)"
                strokeWidth="12"
              />
              <circle
                cx="125"
                cy="125"
                r={ringRadius}
                fill="none"
                stroke="var(--accent-secondary)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-tabular text-5xl font-extrabold tracking-tight">
                {minsText}:{secsText}
              </span>
              <span className="mt-2 text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                {mode.replace('-', ' ')}
              </span>
            </div>
          </div>

          {/* Subject & Controls */}
          <div className="w-full max-w-md space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Studying Subject</label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <option value="">General Study</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDistractions((d) => d + 1)}
                  className="flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-semibold hover:bg-black/5"
                  style={{ backgroundColor: 'var(--accent-peach)', borderColor: 'var(--border-subtle)' }}
                >
                  <span>Distractions</span>
                  <span className="font-mono-tabular inline-flex items-center gap-1 font-bold">
                    <Plus className="h-3.5 w-3.5" /> {distractions}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Pause' : 'Start Focus'}
              </button>
              <button
                type="button"
                onClick={() => switchMode(mode)}
                className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
              {mode !== 'short-break' && mode !== 'long-break' && (
                <button
                  type="button"
                  onClick={handleLogSessionNow}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-light-sage)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <Save className="h-4 w-4" />
                  Finish & Log
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Goal, Ambient Sounds, Stats */}
        <div className="lg:col-span-5 space-y-5">
          {/* Daily Focus Goal */}
          <div
            className="rounded-2xl border p-5"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Daily Focus Goal</h2>
              <Clock className="h-4 w-4" style={{ color: 'var(--accent-secondary)' }} />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono-tabular text-2xl font-extrabold">
                {focusTodayMinutes} / {profile.dailyStudyGoalMinutes} min
              </span>
              <span className="font-mono-tabular text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {Math.min(100, Math.round((focusTodayMinutes / Math.max(1, profile.dailyStudyGoalMinutes)) * 100))}%
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-black/10">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, (focusTodayMinutes / Math.max(1, profile.dailyStudyGoalMinutes)) * 100)}%`,
                  backgroundColor: 'var(--accent-secondary)',
                }}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                <div style={{ color: 'var(--text-secondary)' }}>Total Sessions</div>
                <div className="mt-0.5 font-mono-tabular text-lg font-bold">{focusSessions.length}</div>
              </div>
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                <div style={{ color: 'var(--text-secondary)' }}>All-Time Focus</div>
                <div className="mt-0.5 font-mono-tabular text-lg font-bold">{totalFocusMinutesAll}m</div>
              </div>
            </div>
          </div>

          {/* Focus Ambient Sounds */}
          <div
            className="rounded-2xl border p-5 space-y-3"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Music className="h-4 w-4" />
                Ambient Focus Sounds
              </h2>
              {ambient === 'none' ? <VolumeX className="h-4 w-4 opacity-50" /> : <Volume2 className="h-4 w-4" />}
            </div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Browser-synthesized ambient soundscapes or your own local audio file.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['none', 'Silent'],
                  ['rain', 'Soft Rain'],
                  ['brown-noise', 'Brown Noise'],
                  ['calm-drone', 'Calm Tone'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAmbient(id)}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: ambient === id ? 'var(--accent-primary)' : 'var(--accent-light-sage)',
                    color: ambient === id ? '#FFFFFF' : 'var(--text-primary)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span>Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={ambientVolume}
                onChange={(e) => setAmbientVolume(Number(e.target.value))}
                className="flex-1 accent-emerald-800"
              />
            </div>

            <div className="pt-2 border-t text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
              <label className="block font-semibold mb-1.5">Or play local audio file</label>
              <input type="file" accept="audio/*" onChange={handleLocalAudioPick} className="text-xs w-full" />
              {localAudioUrl && (
                <div className="mt-2 space-y-1">
                  <div className="truncate text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {localAudioName}
                  </div>
                  <audio ref={localAudioElRef} src={localAudioUrl} controls loop className="w-full h-8" />
                </div>
              )}
            </div>
          </div>

          {/* Session History */}
          <div
            className="rounded-2xl border p-5"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="text-base font-bold">Recent Focus History</h2>
            {focusSessions.length === 0 ? (
              <p className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Complete or log your first focus session to view your study diary history.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {focusSessions.slice(0, 10).map((s) => {
                  const subj = subjects.find((sub) => sub.id === s.subjectId);
                  return (
                    <div
                      key={s.id}
                      className="rounded-xl border p-3 text-xs"
                      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">
                          {subj?.name ?? 'General Study'} · <span className="font-mono-tabular">{s.durationMinutes} min</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span style={{ color: 'var(--text-secondary)' }}>{formatDateLabel(s.completedAt)}</span>
                          <button
                            type="button"
                            onClick={() =>
                              requestConfirm({
                                title: 'Delete Focus Session',
                                description: 'Remove this logged focus session from history?',
                                confirmLabel: 'Delete',
                                danger: true,
                                onConfirm: () => removeRecord('focusSessions', s.id),
                              })
                            }
                            aria-label="Delete focus session"
                            className="text-red-600 hover:opacity-75"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {s.diaryStudied && <p className="mt-1">Studied: {s.diaryStudied}</p>}
                      {s.diaryCompleted && <p style={{ color: 'var(--text-secondary)' }}>Completed: {s.diaryCompleted}</p>}
                      {s.distractions > 0 && (
                        <p style={{ color: 'var(--text-secondary)' }}>Distractions: {s.distractions}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Focus Session Diary Modal */}
      {diaryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
          <div
            className="w-full max-w-lg rounded-2xl border p-6 shadow-xl"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5" style={{ color: 'var(--accent-secondary)' }} />
              <h2 className="text-lg font-bold">Focus Session Diary ({pendingDurationMins} min)</h2>
            </div>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Reflect briefly on your session before saving (+20 Study XP).
            </p>
            <form onSubmit={saveDiarySession} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">What did you study?</label>
                <input
                  type="text"
                  value={diaryStudied}
                  onChange={(e) => setDiaryStudied(e.target.value)}
                  placeholder="e.g. Quadratic Equations Chapter 4"
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">What did you complete?</label>
                <input
                  type="text"
                  value={diaryCompleted}
                  onChange={(e) => setDiaryCompleted(e.target.value)}
                  placeholder="e.g. Solved 15 practice problems"
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">What was difficult? (optional)</label>
                <input
                  type="text"
                  value={diaryDifficult}
                  onChange={(e) => setDiaryDifficult(e.target.value)}
                  placeholder="e.g. Word problem setup"
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">What will you continue next?</label>
                <input
                  type="text"
                  value={diaryContinue}
                  onChange={(e) => setDiaryContinue(e.target.value)}
                  placeholder="e.g. Review mistakes tomorrow"
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDiaryOpen(false)}
                  className="rounded-xl border px-4 py-2 text-xs font-semibold"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Discard
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Save Session (+20 XP)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
