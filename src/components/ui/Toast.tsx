import { X } from 'lucide-react';
import { useGym } from '../../context/GymContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useGym();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-16 lg:top-5 right-3 left-3 sm:left-auto sm:right-5 sm:w-88 z-[60] flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const accent =
          t.tone === 'danger'
            ? 'border-[#E11D48]/40 bg-[#1B1115]'
            : t.tone === 'warning'
              ? 'border-amber-500/40 bg-[#1B1710]'
              : 'border-[#FF521B]/40 bg-[#16161B]';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-xl border ${accent} text-white shadow-xl animate-slide-up`}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-snug">{t.title}</p>
              {t.description && (
                <p className="text-xs text-zinc-300 mt-0.5 leading-snug">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="p-1 text-zinc-400 hover:text-white shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
