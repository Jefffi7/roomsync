import { Sparkles, Hand, Info, X } from 'lucide-react';

export function CelebrationToast({ toast, onDismiss }) {
  if (!toast) return null;

  const isCelebration = toast.type === 'celebration';
  const isInstruction = toast.type === 'instruction';

  const containerStyle = isCelebration
    ? 'bg-[#5E8367] text-[#FAF6EE] border-[#7FA186]'
    : isInstruction
      ? 'bg-[#2A2724] text-[#FAF6EE] border-[#4A433C]'
      : 'bg-[#FFFDF8] text-[#2A2724] border-[#E3D5B9]';

  const icon = isCelebration ? (
    <Sparkles className="w-5 h-5 text-[#F3DE9D] shrink-0" />
  ) : isInstruction ? (
    <Hand className="w-5 h-5 text-[#E6C46A] shrink-0" />
  ) : (
    <Info className="w-5 h-5 text-[#9D7452] shrink-0" />
  );

  return (
    <div className="pointer-events-none absolute top-16 xl:top-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md px-2">
      <div
        key={toast.id}
        className={`pointer-events-auto animate-toast-pop relative overflow-hidden rounded-2xl border px-4 py-3.5 shadow-xl backdrop-blur-md flex items-start gap-3 ${containerStyle}`}
        role="status"
        aria-live="polite"
      >
        {/* Subtle CSS confetti dots for celebrations */}
        {isCelebration && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {[
              { left: '12%', bg: '#E6C46A', delay: '0ms' },
              { left: '28%', bg: '#FAF6EE', delay: '80ms' },
              { left: '54%', bg: '#F3DE9D', delay: '40ms' },
              { left: '74%', bg: '#DCE7DC', delay: '120ms' },
              { left: '89%', bg: '#E6C46A', delay: '60ms' },
            ].map((dot, idx) => (
              <span
                key={idx}
                className="absolute top-0 w-1.5 h-1.5 rounded-full opacity-80"
                style={{
                  left: dot.left,
                  backgroundColor: dot.bg,
                  animation: `confettiFall 950ms ease-out ${dot.delay} forwards`,
                }}
              />
            ))}
          </div>
        )}

        <div className="mt-0.5">{icon}</div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold leading-snug">{toast.title}</p>
          <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{toast.message}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
