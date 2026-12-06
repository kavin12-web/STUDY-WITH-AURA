import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useStudy();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed right-4 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-24 no-print"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning'
              ? AlertTriangle
              : toast.tone === 'error'
                ? XCircle
                : Info;

        const accentColor =
          toast.tone === 'success'
            ? '#166534'
            : toast.tone === 'warning'
              ? '#B45309'
              : toast.tone === 'error'
                ? '#B91C1C'
                : 'var(--accent-secondary)';

        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" style={{ color: accentColor }} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{toast.title}</p>
              {toast.message && (
                <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={`Dismiss ${toast.title}`}
              className="rounded-md p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
