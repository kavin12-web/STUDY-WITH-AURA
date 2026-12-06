import React from 'react';
import { Bell, CheckCircle2, Database, ShieldAlert, ShieldCheck, Volume2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';

export const BrowserAccessPanelContent: React.FC<{ onClose?: () => void; compact?: boolean }> = ({
  onClose,
  compact = false,
}) => {
  const {
    notificationPermission,
    requestBrowserNotifications,
    audioUnlocked,
    playGentleChime,
    storagePersisted,
    requestStoragePersistence,
    notify,
  } = useStudy();

  const handleEnableAll = async () => {
    await playGentleChime();
    await requestStoragePersistence();
    await requestBrowserNotifications();
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
            Chrome & Browser Access Helper (100% Free Local Mode)
          </h3>
          <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Chrome blocks notifications, timer sounds, or persistent storage unless you accept them via a button click. Unlock them here anytime—no accounts or cloud fees needed.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-black/5"
            aria-label="Close Browser Access Helper"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 3 Status Tiles */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        <div
          className="rounded-2xl border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card-ivory)' }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="flex items-center gap-1.5">
              <Bell className="h-3.5 w-3.5" /> Notifications
            </span>
            {notificationPermission === 'granted' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-amber-600" />
            )}
          </div>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            {notificationPermission === 'granted'
              ? 'Allowed in Chrome'
              : notificationPermission === 'denied'
                ? 'Blocked in Chrome site settings'
                : notificationPermission === 'unsupported'
                  ? 'Not supported in this view'
                  : 'Waiting for your approval'}
          </p>
        </div>

        <div
          className="rounded-2xl border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card-ivory)' }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="flex items-center gap-1.5">
              <Volume2 className="h-3.5 w-3.5" /> Focus Chime Audio
            </span>
            <CheckCircle2
              className={`h-4 w-4 ${audioUnlocked ? 'text-emerald-700' : 'text-slate-400'}`}
            />
          </div>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            {audioUnlocked ? 'Audio unlocked' : 'Click Enable below to unlock chime'}
          </p>
        </div>

        <div
          className="rounded-2xl border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card-ivory)' }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5" /> Persistent IndexedDB
            </span>
            <CheckCircle2
              className={`h-4 w-4 ${storagePersisted ? 'text-emerald-700' : 'text-slate-400'}`}
            />
          </div>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            {storagePersisted
              ? 'Protected against auto-cleanup'
              : 'Standard browser storage active'}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleEnableAll()}
          className="rounded-xl px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-95"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          Enable & Accept Chrome Features
        </button>
        <button
          type="button"
          onClick={() => {
            void playGentleChime().then((ok) => {
              notify(
                ok ? 'Sound Test Played' : 'Audio Blocked',
                ok
                  ? 'Timer & reminder chime is working.'
                  : 'Tap anywhere in Chrome or allow Sound in Site Settings.',
                ok ? 'success' : 'warning'
              );
            });
          }}
          className="rounded-xl border px-3.5 py-2 text-xs font-semibold hover:bg-black/5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          Test Gentle Chime
        </button>
      </div>

      {notificationPermission === 'denied' && (
        <div
          className="rounded-2xl border p-3.5 text-xs space-y-1.5"
          style={{
            borderColor: '#E8C5A5',
            backgroundColor: 'var(--accent-peach)',
            color: '#4A2B18',
          }}
        >
          <p className="font-bold">How to unblock Chrome permissions if Chrome previously denied them:</p>
          <ol className="list-decimal pl-4 space-y-0.5">
            <li>Click the <strong>Tune / Lock icon</strong> on the left side of Chrome’s address bar.</li>
            <li>Open <strong>Site settings</strong>.</li>
            <li>Set <strong>Notifications</strong> and <strong>Sound</strong> to <strong>Allow</strong>.</li>
            <li>Reload this tab. Your study tasks & alerts remain safe in local IndexedDB.</li>
          </ol>
        </div>
      )}
    </div>
  );
};

export const BrowserAccessModal: React.FC = () => {
  const { browserAccessOpen, setBrowserAccessOpen } = useStudy();
  if (!browserAccessOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => setBrowserAccessOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Chrome Permissions Helper"
    >
      <div
        className="w-full max-w-xl rounded-3xl border p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <BrowserAccessPanelContent onClose={() => setBrowserAccessOpen(false)} />
      </div>
    </div>
  );
};
