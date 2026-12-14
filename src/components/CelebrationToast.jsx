import { Sparkles, Info, X } from 'lucide-react';

export function CelebrationToast({ toast, onDismiss }) {
  if (!toast) return null;
  const isCelebration = toast.type === 'celebration';

  return (
    <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md">
      <div
        key={toast.id}
        className={`pointer-events-auto animate-pop-in card !rounded-2xl px-4 py-3 flex items-start gap-3 ${isCelebration ? '!bg-lime' : ''}`}
        role="status"
        aria-live="polite"
      >
        {isCelebration ? <Sparkles className="w-5 h-5 shrink-0 mt-0.5" /> : <Info className="w-5 h-5 shrink-0 mt-0.5" />}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-extrabold leading-snug">{toast.title}</p>
          <p className="text-xs mt-0.5 leading-relaxed">{toast.message}</p>
        </div>
        <button type="button" onClick={onDismiss} className="p-1 cursor-pointer" aria-label="Dismiss notification">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
