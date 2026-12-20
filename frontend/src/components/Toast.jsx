import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, RotateCcw, X } from 'lucide-react';

const VARIANT_STYLES = {
  success: {
    border: 'border-emerald-500/45',
    iconColor: 'text-emerald-500',
    barColor: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-rose-500/45',
    iconColor: 'text-rose-500',
    barColor: 'bg-rose-500',
    Icon: AlertCircle,
  },
  info: {
    border: 'border-cyan-500/45',
    iconColor: 'text-cyan-500',
    barColor: 'bg-cyan-500',
    Icon: Info,
  },
  warning: {
    border: 'border-amber-500/45',
    iconColor: 'text-amber-500',
    barColor: 'bg-amber-500',
    Icon: AlertCircle,
  },
};

export default function ToastStack({ toasts = [], onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.type] || VARIANT_STYLES.info;
          const Icon = style.Icon;
          const duration = toast.duration ?? 4000;

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 40, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className={`hud-card-sm pointer-events-auto relative overflow-hidden border ${style.border} p-3.5 shadow-xl`}
            >
              <div className="flex items-start gap-3">
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} />
                <div className="min-w-0 flex-1">
                  {toast.title && (
                    <p className="font-mono text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      {toast.title}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    {toast.message}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {toast.onUndo && (
                    <button
                      type="button"
                      onClick={() => toast.onUndo(toast.id)}
                      className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-1 font-mono text-[11px] font-semibold text-cyan-700 transition-colors hover:bg-cyan-500/25 dark:text-cyan-300"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Undo</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDismiss?.(toast.id)}
                    aria-label="Dismiss notification"
                    className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Countdown progress bar */}
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: duration / 1000, ease: 'linear' }}
                style={{ transformOrigin: 'left' }}
                className={`absolute bottom-0 left-0 h-0.5 w-full ${style.barColor}`}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
