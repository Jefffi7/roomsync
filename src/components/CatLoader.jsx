import { useEffect, useState } from 'react';

/**
 * Loading screen: the cleaning cat wipes the floor while a bar fills.
 * Progress eases towards 96% (we don't know the real time); the parent unmounts it when done.
 */
export function CatLoader({ label = 'Cleaning…', compact = false }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setProgress((p) => p + (96 - p) * 0.035), 120);
    return () => clearInterval(timer);
  }, []);

  const pct = Math.round(progress);
  return (
    <div className="flex flex-col items-center" role="status" aria-live="polite" aria-label={`${label} ${pct}%`}>
      <img src="/cat-cleaning.png" alt="" className={`cat-wipe select-none ${compact ? 'w-28' : 'w-36 sm:w-44'}`} draggable="false" />
      <div className={`mt-5 ${compact ? 'w-44' : 'w-56'}`}>
        <div className="h-3.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#d6b66c] via-[#ffb3d9] to-pop transition-[width] duration-150 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className="font-semibold">{label}</span>
          <span className="font-mono text-xl">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
