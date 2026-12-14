import { X } from 'lucide-react';

export function CelebrationToast({ toast, onDismiss }) {
  if (!toast) return null;
  const isCelebration = toast.type === 'celebration';

  return (
    <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-sm">
      <div
        key={toast.id}
        className={`pointer-events-auto animate-pop-in rounded-full pl-5 pr-2 py-2 flex items-center gap-3 ${isCelebration ? 'bg-lime text-black' : 'glass'}`}
        role="status"
        aria-live="polite"
      >
        <p className="flex-1 min-w-0 text-sm font-semibold truncate" title={toast.message}>{toast.title}</p>
        <button type="button" onClick={onDismiss} className="w-8 h-8 grid place-items-center rounded-full cursor-pointer" aria-label="Dismiss notification">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
