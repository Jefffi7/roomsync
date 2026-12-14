import { useState } from 'react';
import { ArrowRight, Sparkles, Sun, CheckCircle2, Camera, Trophy, ScanLine } from 'lucide-react';

export function WelcomeScreen({
  onEnter,
  activeUser,
  rankInfo,
  leaderboardPosition,
  completedCount,
  totalTasks,
  onRenameUser,
}) {
  const [nameInput, setNameInput] = useState(activeUser?.name ?? 'Player 1');
  const hasProgress = completedCount > 0 || Boolean(activeUser?.roomProfile);

  const handleStart = (e) => {
    e.preventDefault();
    if (nameInput.trim() && nameInput.trim() !== activeUser?.name) {
      onRenameUser(nameInput);
    }
    onEnter();
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#FAF6EE] text-[#2A2724] flex items-center justify-center p-5 sm:p-8">
      <div
        className="pointer-events-none absolute -top-28 -left-28 h-96 w-96 rounded-full bg-[#E6C46A]/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full bg-[#7FA186]/25 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-[2rem] bg-[#FFFDF8]/90 border border-[#E7DEC9] shadow-[0_24px_60px_-15px_rgba(68,52,36,0.12)] p-7 sm:p-11 backdrop-blur-md">
        {/* Left copy column */}
        <form onSubmit={handleStart} className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F2E9D8] border border-[#E3D5B9] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#6E4E37]">
              <Sparkles className="w-3.5 h-3.5 text-[#5E8367]" />
              <span>Scan Real Spaces into a 3D Twin</span>
            </div>

            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${rankInfo.current.badgeBg} ${rankInfo.current.badgeText} ${rankInfo.current.badgeBorder}`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>
                #{leaderboardPosition} · {rankInfo.current.name}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-[#2A2724] leading-[1.08]">
              RoomSync
            </h1>
            <p className="text-lg sm:text-xl font-medium text-[#6E4E37]">
              Your space reflects the care you give it.
            </p>
          </div>

          <p className="text-sm sm:text-base text-[#59524A] leading-relaxed max-w-lg">
            Point your phone camera at a real space&mdash;like a <strong>computer lab</strong>, study desk, or lounge&mdash;and RoomSync builds a virtual 3D clone. It detects what needs attention, prioritizes tasks, verifies your cleanup with before/after camera proof, and rewards your performance with XP and ranks.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="rounded-2xl bg-[#FAF6EE] border border-[#EAE0CC] p-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9D7452] inline-flex items-center gap-1">
                <ScanLine className="w-3.5 h-3.5" />
                1. Scan
              </p>
              <p className="text-xs text-[#4C453E] mt-1">
                Scan surroundings to clone the space and its colors.
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF6EE] border border-[#EAE0CC] p-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#5E8367] inline-flex items-center gap-1">
                <Camera className="w-3.5 h-3.5" />
                2. Verify
              </p>
              <p className="text-xs text-[#4C453E] mt-1">
                Do the top-priority task, then prove it with before/after photos.
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF6EE] border border-[#EAE0CC] p-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C09430] inline-flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" />
                3. Rank Up
              </p>
              <p className="text-xs text-[#4C453E] mt-1">
                Sync the 3D twin and earn performance-based XP and ranks.
              </p>
            </div>
          </div>

          {/* Player Name Input + Enter CTA */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <label className="sr-only" htmlFor="player-name-input">
                Your Player Name
              </label>
              <input
                id="player-name-input"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={22}
                placeholder="Enter your name..."
                className="rounded-2xl border border-[#DFD2B9] bg-[#FAF6EE] px-4 py-3.5 text-sm font-semibold text-[#2A2724] placeholder:text-[#9A8E80] focus:outline-none focus:border-[#9D7452] sm:w-48"
              />
              <button
                type="submit"
                className="group inline-flex items-center justify-center gap-3 rounded-2xl bg-[#2A2724] hover:bg-[#3E3934] active:scale-[0.98] text-[#FAF6EE] px-7 py-3.5 text-base font-semibold shadow-lg shadow-[#2A2724]/15 transition-all cursor-pointer min-h-[48px]"
              >
                <span>
                  {activeUser?.roomProfile ? 'Return to Your Space' : 'Scan My Space'}
                </span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>

            {hasProgress && (
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5E8367]">
                <CheckCircle2 className="w-4 h-4" />
                {completedCount}/{totalTasks} chores synced · {activeUser?.xp ?? 0} XP
              </p>
            )}
          </div>
        </form>

        {/* Right cozy isometric illustration card */}
        <div className="lg:col-span-5 flex items-center justify-center">
          <div className="relative w-full max-w-xs aspect-square rounded-3xl bg-gradient-to-br from-[#F3E9D2] via-[#FAF6EE] to-[#DCE7DC] border border-[#E7DEC9] p-6 flex flex-col items-center justify-center shadow-inner">
            <div className="animate-float-slow w-full flex flex-col items-center">
              <svg viewBox="0 0 240 220" className="w-full h-auto drop-shadow-sm" aria-hidden="true">
                <polygon
                  points="120,192 28,140 120,88 212,140"
                  fill="#DFC29D"
                  stroke="#9D7452"
                  strokeWidth="2"
                />
                <polygon
                  points="28,140 28,62 120,12 120,88"
                  fill="#F5EEDC"
                  stroke="#C49A76"
                  strokeWidth="2"
                />
                <polygon
                  points="120,88 120,12 212,62 212,140"
                  fill="#EAE0CA"
                  stroke="#C49A76"
                  strokeWidth="2"
                />
                <polygon
                  points="148,46 188,68 188,104 148,82"
                  fill="#F8E7A6"
                  stroke="#9D7452"
                  strokeWidth="2"
                />
                <polygon
                  points="52,132 96,107 128,125 84,150"
                  fill="#7FA186"
                  stroke="#5E8367"
                  strokeWidth="1.5"
                />
                <polygon points="52,132 84,150 84,162 52,144" fill="#C49A76" />
                <polygon points="84,150 128,125 128,137 84,162" fill="#9D7452" />
                <polygon points="86,113 101,105 114,112 99,120" fill="#FAF6EE" />
                <ellipse cx="176" cy="134" rx="10" ry="6" fill="#C47D5B" />
                <path
                  d="M176,130 C166,118 166,105 176,112 C186,105 186,118 176,130 Z"
                  fill="#5E8367"
                />
                <circle cx="176" cy="107" r="4" fill="#E6C46A" />
              </svg>
            </div>

            <div className="mt-2 flex items-center gap-2 rounded-full bg-[#FFFDF8]/90 px-3.5 py-1.5 border border-[#E7DEC9] shadow-sm text-xs font-semibold text-[#5E8367]">
              <Sun className="w-3.5 h-3.5 text-[#D4A843]" />
              <span>Genuine Proof · Real Rewards</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
