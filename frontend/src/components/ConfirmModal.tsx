import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  open: boolean;
  title: string;
  description?: string;
  details?: { label: string; value: string | number }[];
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

export function ConfirmModal({
  open,
  title,
  description,
  details,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
  children,
}: Props) {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            aria-hidden="true"
          />

          {/* Dialog */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {/* Header */}
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <div className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${danger ? 'bg-red-50' : 'bg-amber-50'}`}>
                    <AlertTriangle size={18} className={danger ? 'text-red-600' : 'text-amber-600'} />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">{title}</h2>
                    {description && (
                      <p className="mt-1 text-sm text-slate-500">{description}</p>
                    )}
                  </div>
                </div>

                {/* Details grid */}
                {details && details.length > 0 && (
                  <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
                    <dl className="space-y-2">
                      {details.map(({ label, value }) => (
                        <div key={label} className="flex items-center justify-between text-sm">
                          <dt className="text-slate-500">{label}</dt>
                          <dd className="font-medium text-slate-800">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {children}
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
                <button className="btn-secondary" onClick={onCancel} disabled={busy}>
                  {cancelLabel}
                </button>
                <button
                  className={danger ? 'btn-danger' : 'btn'}
                  onClick={onConfirm}
                  disabled={busy}
                >
                  {busy ? 'Processing…' : confirmLabel}
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
