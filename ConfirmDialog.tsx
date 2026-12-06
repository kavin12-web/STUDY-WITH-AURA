import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';

export const ConfirmDialog: React.FC = () => {
  const { confirmState, closeConfirm } = useStudy();

  if (!confirmState.open) return null;

  const handleConfirm = async () => {
    await confirmState.onConfirm();
    closeConfirm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border p-6 shadow-xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: confirmState.danger ? '#FEE2E2' : 'var(--accent-light-sage)',
                color: confirmState.danger ? '#B91C1C' : 'var(--accent-primary)',
              }}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 id="confirm-dialog-title" className="text-lg font-semibold">
              {confirmState.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeConfirm}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1.5 transition-colors hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {confirmState.description}
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={closeConfirm}
            className="rounded-xl border px-4 py-2 text-sm font-medium transition-colors hover:bg-black/5"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{
              backgroundColor: confirmState.danger ? '#B91C1C' : 'var(--accent-secondary)',
            }}
          >
            {confirmState.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
