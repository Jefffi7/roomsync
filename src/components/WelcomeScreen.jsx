import { useState } from 'react';
import { ArrowRight, Sparkles, Sun, CheckCircle2, Camera, Trophy, ScanLine, User } from 'lucide-react';
import { rankFor } from '../lib/ranks';

export function WelcomeScreen({ user, hasRoom, pendingCount, onEnter, onSetUsername }) {
  const [nameInput, setNameInput] = useState(user?.name ?? '');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const rank = rankFor(user?.score || 0);

  const handleStart = async (e) => {
    e.preventDefault();
    const name = nameInput.trim();
    if (name.length < 3) {
      setError('Pick a username with at least 3 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSetUsername(name);
      onEnter();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-full w-full overflow-hidden flex items-center justify-center p-4 sm:p-8">
      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center card !rounded-[2rem] !shadow-hard-lg p-6 sm:p-11">
        <form onSubmit={handleStart} className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-lime px-3 py-1 text-xs font-extrabold shadow-hard-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI scans your real room into 3D</span>
            </div>
            {user && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-sun px-3 py-1 text-xs font-extrabold shadow-hard-sm">
                <Trophy className="w-3.5 h-3.5" />
                <span>{rank.emoji} {rank.name} · {user.score || 0} pts</span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-[0.95]">
              Room<span className="text-pop">Sync</span>
            </h1>
            <p className="text-lg sm:text-xl font-bold">Your space reflects the care you give it.</p>
          </div>

          <p className="text-sm sm:text-base text-muted leading-relaxed max-w-lg">
            Point your phone camera at your room. The AI builds a 3D copy of it, spots the chores that need doing, and
            checks your next photo to see what you cleaned. Earn points and climb the leaderboard.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {[
              [ScanLine, '1. Scan', 'Snap your room. The AI clones it in 3D and lists chores.', 'bg-lime'],
              [Camera, '2. Clean & snap', 'Do a chore, then snap again. The AI checks the new photo.', 'bg-pop'],
              [Trophy, '3. Rank up', 'Earn AI-scored points and climb the board.', 'bg-sun'],
            ].map(([Icon, title, text, bg]) => (
              <div key={title} className="rounded-lg border border-line bg-paper p-3.5">
                <p className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                  <span className={`grid place-items-center w-6 h-6 rounded-lg border border-line ${bg}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  {title}
                </p>
                <p className="text-xs text-muted mt-1.5">{text}</p>
              </div>
            ))}
          </div>

          {/* Username area */}
          <div className="space-y-2 pt-1">
            <label htmlFor="player-name-input" className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" /> Your username
            </label>
            <div className="flex flex-col sm:flex-row items-stretch gap-3">
              <input
                id="player-name-input"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={20}
                autoComplete="off"
                placeholder="e.g. tidy_tiger"
                className="rounded-lg border border-line bg-paper px-4 py-3.5 text-base font-bold placeholder:text-muted/60 outline-none focus:bg-card focus:shadow-hard-sm sm:w-56"
              />
              <button type="submit" disabled={busy} className="btn bg-ink text-paper px-7 py-3.5 text-base min-h-[52px]">
                <span>{busy ? 'Checking…' : hasRoom ? 'Return to your space' : 'Scan my space'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-muted">Your username is unique and shows on the leaderboard.</p>
            {error && <p className="text-sm font-bold text-pop">{error}</p>}
            {hasRoom && (
              <p className="inline-flex items-center gap-1.5 text-sm font-bold">
                <CheckCircle2 className="w-4 h-4 text-cobalt" />
                {pendingCount} chore{pendingCount === 1 ? '' : 's'} waiting · {user?.score || 0} pts
              </p>
            )}
          </div>
        </form>

        {/* Isometric illustration card */}
        <div className="lg:col-span-5 hidden sm:flex items-center justify-center">
          <div className="film-frame relative w-full max-w-xs aspect-square flex flex-col items-center justify-center shadow-hard-lg"><div className="w-full h-full rounded-sm bg-[#0d0a09] p-5 flex flex-col items-center justify-center">
            <div className="w-full flex flex-col items-center animate-float-slow">
              <svg viewBox="0 0 240 220" className="w-full h-auto" aria-hidden="true" fill="none" strokeLinejoin="round">
                <g stroke="#ffb21e" strokeWidth="1.4" opacity="0.95">
                  <polygon points="120,192 28,140 120,88 212,140" fill="rgba(255,178,30,0.06)" />
                  <polygon points="28,140 28,62 120,12 120,88" />
                  <polygon points="120,88 120,12 212,62 212,140" />
                  <polygon points="148,46 188,68 188,104 148,82" fill="rgba(255,178,30,0.12)" />
                  <polygon points="52,132 96,107 128,125 84,150" />
                  <polyline points="52,132 52,144 84,162 128,137 128,125" />
                  <line x1="84" y1="150" x2="84" y2="162" />
                </g>
                <g stroke="#efe4d2" strokeWidth="1" opacity="0.35" strokeDasharray="3 4">
                  <line x1="120" y1="88" x2="120" y2="192" />
                  <line x1="28" y1="140" x2="212" y2="140" />
                </g>
                <circle cx="176" cy="124" r="13" stroke="#ff4a2b" strokeWidth="1.6" />
                <circle cx="176" cy="124" r="4" fill="#ff4a2b" />
                <text x="194" y="110" fill="#ff4a2b" fontSize="8" fontFamily="Martian Mono, monospace">TASK</text>
                <text x="30" y="206" fill="#9b8e80" fontSize="7" fontFamily="Martian Mono, monospace" letterSpacing="2">RS-35 · FRAME 01</text>
              </svg>
            </div>
            <div className="mt-2 flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-extrabold shadow-hard-sm">
              <Sun className="w-3.5 h-3.5 text-pop" />
              <span>Real rooms · AI-checked points</span>
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
