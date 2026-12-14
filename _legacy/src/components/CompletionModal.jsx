import { useState } from 'react';
import { Sparkles, RotateCcw, Eye, Sun, CloudRain, Trophy } from 'lucide-react';

export function CompletionModal({
  isOpen,
  onClose,
  onReset,
  onOpenLeaderboard,
  activeUser,
  rankInfo,
  leaderboardPosition,
}) {
  const [viewMode, setViewMode] = useState('compare'); // 'compare' | 'before' | 'after'

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2A2724]/55 backdrop-blur-sm animate-toast-pop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-title"
    >
      <div className="w-full max-w-xl rounded-[2rem] bg-[#FFFDF8] border border-[#E7DEC9] shadow-2xl overflow-hidden text-[#2A2724]">
        {/* Header banner */}
        <div className="bg-gradient-to-r from-[#DCE7DC] via-[#F3E9D2] to-[#F7E7B8] px-6 py-5 border-b border-[#E7DEC9] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#5E8367] text-[#FAF6EE] flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5E8367]">
                100% Camera-Verified Sync
              </p>
              <h2
                id="completion-title"
                className="font-display text-2xl sm:text-3xl font-bold text-[#2A2724]"
              >
                Your room is in sync
              </h2>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF8]/90 border border-[#D8CBB0] px-3 py-1 text-xs font-bold text-[#5E8367]">
            <Sun className="w-3.5 h-3.5 text-[#D4A843]" />
            Mood: Peaceful
          </span>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Rank & XP Summary Strip */}
          {activeUser && rankInfo && (
            <div className="rounded-2xl bg-[#FAF6EE] border border-[#E7DEC9] p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-5 h-5 text-[#D4A843]" />
                <div>
                  <p className="text-xs font-bold text-[#2A2724]">
                    {activeUser.name} · Rank #{leaderboardPosition}
                  </p>
                  <p className="text-[11px] text-[#6E4E37]">
                    {rankInfo.current.name} · {activeUser.xp} XP total
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLeaderboard();
                }}
                className="rounded-xl bg-[#2A2724] hover:bg-[#3E3934] text-[#FAF6EE] px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                View Leaderboard
              </button>
            </div>
          )}

          {/* Before / After visual switcher */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#9D7452]">
                Before &amp; After Snapshot
              </span>
              <div className="inline-flex rounded-xl bg-[#F2E9D8] p-1 text-xs font-semibold">
                {[
                  { id: 'compare', label: 'Side by Side' },
                  { id: 'before', label: 'Before' },
                  { id: 'after', label: 'After' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewMode(tab.id)}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      viewMode === tab.id
                        ? 'bg-[#FFFDF8] text-[#2A2724] shadow-xs'
                        : 'text-[#6E4E37] hover:text-[#2A2724]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`grid gap-3 ${
                viewMode === 'compare' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {(viewMode === 'compare' || viewMode === 'before') && (
                <div className="rounded-2xl border border-[#D7D2CA] bg-[#E3DFD7] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C5852]">
                      <CloudRain className="w-3.5 h-3.5" />
                      Before · Overwhelmed
                    </span>
                    <span className="text-[11px] font-semibold text-[#7A746C]">0%</span>
                  </div>
                  <svg viewBox="0 0 200 115" className="w-full h-auto rounded-xl bg-[#D0CCC4]">
                    <polygon points="100,104 22,68 100,32 178,68" fill="#A69F95" />
                    <polygon points="22,68 22,18 100,2 100,32" fill="#BDB8B0" />
                    <polygon points="100,32 100,2 178,18 178,68" fill="#B2ADA4" />
                    <polygon points="124,18 156,28 156,50 124,40" fill="#8C97A1" />
                    <polygon points="44,64 78,48 104,60 70,76" fill="#7D7975" />
                    <polygon points="56,55 72,49 82,56 64,62" fill="#9A948D" />
                    <circle cx="95" cy="76" r="5" fill="#A6746A" />
                    <circle cx="116" cy="79" r="4.5" fill="#7D8FA1" />
                    <circle cx="144" cy="68" r="5.5" fill="#52504D" />
                    <ellipse cx="148" cy="82" rx="7" ry="4" fill="#8E6755" />
                    <path
                      d="M148,79 Q142,72 138,76 M148,79 Q154,72 157,77"
                      stroke="#6E725A"
                      strokeWidth="2.5"
                      fill="none"
                    />
                  </svg>
                  <p className="text-[11px] text-[#5C5852]">
                    Dim lighting, unmade bed, scattered floor &amp; thirsty plant.
                  </p>
                </div>
              )}

              {(viewMode === 'compare' || viewMode === 'after') && (
                <div className="rounded-2xl border border-[#CBE0CC] bg-gradient-to-br from-[#FBF5E4] to-[#E6F0E6] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4C7055]">
                      <Sun className="w-3.5 h-3.5 text-[#D4A843]" />
                      After · Peaceful
                    </span>
                    <span className="text-[11px] font-bold text-[#5E8367]">100%</span>
                  </div>
                  <svg viewBox="0 0 200 115" className="w-full h-auto rounded-xl bg-[#FAF2DD]">
                    <polygon points="100,104 22,68 100,32 178,68" fill="#E3C49D" />
                    <polygon points="22,68 22,18 100,2 100,32" fill="#F8F1E1" />
                    <polygon points="100,32 100,2 178,18 178,68" fill="#EFE4CE" />
                    <polygon points="124,18 156,28 156,50 124,40" fill="#FBE89C" />
                    <polygon points="124,40 156,50 138,88 86,74" fill="#FBE89C" opacity="0.28" />
                    <polygon points="44,64 78,48 104,60 70,76" fill="#7FA186" />
                    <polygon points="71,52 84,46 95,51 82,57" fill="#FAF6EE" />
                    <ellipse cx="105" cy="76" rx="22" ry="10" fill="#F3DE9D" opacity="0.7" />
                    <ellipse cx="148" cy="82" rx="7" ry="4" fill="#C47D5B" />
                    <path
                      d="M148,79 C140,66 142,54 148,62 C154,54 156,66 148,79 Z"
                      fill="#5E8367"
                    />
                    <circle cx="148" cy="56" r="3.5" fill="#E6C46A" />
                    <circle cx="142" cy="62" r="2.5" fill="#FAF6EE" />
                  </svg>
                  <p className="text-[11px] text-[#4C7055]">
                    Warm sunlight, tidy surfaces, clear floor &amp; blooming plant.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#5E8367] hover:bg-[#4F7258] text-[#FAF6EE] px-5 py-3.5 text-sm font-semibold shadow-md transition-all cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              Admire Your Room
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F2E9D8] hover:bg-[#E7DAC1] text-[#2A2724] px-5 py-3.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
