import { useState } from 'react';
import {
  Check, Camera, Trophy, ScanLine, Pencil, ArrowRight, RotateCcw,
  Shirt, Trash2, Utensils, BedDouble, Brush, Package, Droplets, CircleDot, Sparkles,
} from 'lucide-react';
import { rankFor } from '../lib/ranks';

const CHORE_ICON = {
  laundry: Shirt, trash: Trash2, dishes: Utensils, make_bed: BedDouble, tidy: Sparkles,
  wipe: Brush, sweep: Brush, organize: Package, water_plant: Droplets, other: CircleDot,
};

function UsernameArea({ user, onSetUsername }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(user.name);
  const [error, setError] = useState(null);

  async function save(e) {
    e.preventDefault();
    try {
      await onSetUsername(draft);
      setEditing(false);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }

  if (editing) {
    return (
      <form onSubmit={save} className="min-w-0">
        <div className="flex gap-1.5">
          <input
            autoFocus
            value={draft}
            maxLength={20}
            onChange={(e) => setDraft(e.target.value)}
            className="flex-1 min-w-0 glass !rounded-full px-3 py-1.5 text-sm outline-none"
            aria-label="Username"
          />
          <button type="submit" className="btn bg-ink text-paper px-3 py-1.5 text-xs" aria-label="Save username"><Check className="w-4 h-4" /></button>
        </div>
        {error && <p className="text-xs text-pop mt-1">{error}</p>}
      </form>
    );
  }
  return (
    <button type="button" onClick={() => { setDraft(user.name); setEditing(true); }} className="inline-flex items-center gap-1.5 text-lg font-semibold truncate cursor-pointer" title="Change username">
      <span className="truncate">{user.name}</span>
      <Pencil className="w-3.5 h-3.5 shrink-0 text-muted" />
    </button>
  );
}

export function TaskPanel({ user, scan, chores, position, board, focusedObjectId, onFocusObject, onOpenScanner, onVerifyChore, onOpenLeaderboard, onSetUsername, onReset }) {
  const rank = rankFor(user.score || 0);
  const pending = chores.filter((c) => c.status === 'pending').sort((a, b) => b.points - a.points);
  const done = chores.filter((c) => c.status === 'done');
  const next = pending[0];
  const clean = scan?.cleanliness ?? 0;

  return (
    <aside className="w-full lg:w-[400px] xl:w-[420px] shrink-0 bg-paper lg:border-l border-line flex flex-col lg:h-full lg:overflow-y-auto z-20" aria-label="Tasks and ranks">
      <div className="px-5 pt-6 pb-4 space-y-6">
        {/* Profile */}
        <div className="flex items-center gap-3">
          <button type="button" onClick={onOpenLeaderboard} className="w-12 h-12 rounded-full bg-white text-black grid place-items-center text-xl shrink-0 cursor-pointer" title="Leaderboard">
            {rank.emoji}
          </button>
          <div className="min-w-0 flex-1">
            <UsernameArea key={user.name} user={user} onSetUsername={onSetUsername} />
            <p className="text-sm text-muted">
              <span className="text-ink font-semibold font-mono">{user.score || 0}</span> pts{position ? ` · #${position}` : ''}
            </p>
          </div>
          <button type="button" onClick={onOpenLeaderboard} className="btn bg-card w-11 h-11" aria-label="Leaderboard">
            <Trophy className="w-5 h-5" />
          </button>
        </div>

        {/* Cleanliness */}
        {scan && (
          <div className="space-y-2.5">
            <div className="flex items-end justify-between">
              <p className="text-6xl font-medium tracking-tight font-mono leading-none">
                {clean}<span className="text-2xl text-muted">%</span>
              </p>
              <button type="button" onClick={onOpenScanner} className="btn bg-card px-4 py-2 text-sm">
                <ScanLine className="w-4 h-4" /> Re-scan
              </button>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#8b7bff] via-[#4fc3ff] to-pop" style={{ width: `${clean}%` }} />
            </div>
            <p className="text-sm text-muted"><span className="capitalize">{scan.roomType}</span> · clean</p>
          </div>
        )}

        {/* Next action */}
        {next ? (
          <div className="relative overflow-hidden rounded-[28px] p-5 bg-[radial-gradient(120%_120%_at_100%_0%,rgba(139,123,255,0.45),transparent_55%),radial-gradient(100%_100%_at_0%_100%,rgba(255,49,171,0.35),transparent_60%)] bg-card">
            <p className="text-sm text-lime font-mono">+{next.points} pts</p>
            <p className="text-2xl font-medium tracking-tight mt-1 mb-4">{next.title}</p>
            <button type="button" onClick={() => onVerifyChore(next)} className="pill-cta w-full">
              <span className="inline-flex items-center gap-2"><Camera className="w-5 h-5" /> Done? Snap it</span>
              <span className="arrow"><ArrowRight className="w-5 h-5" /></span>
            </button>
          </div>
        ) : scan ? (
          <p className="text-2xl font-medium tracking-tight">All done <span className="text-lime">✦</span></p>
        ) : (
          <button type="button" onClick={onOpenScanner} className="pill-cta w-full">
            <span className="inline-flex items-center gap-2"><Camera className="w-5 h-5" /> Scan your room</span>
            <span className="arrow"><ArrowRight className="w-5 h-5" /></span>
          </button>
        )}
      </div>

      {/* Tasks */}
      {(pending.length > 1 || done.length > 0) && (
        <section className="px-5 py-4">
          <h2 className="text-sm text-muted mb-1">Tasks</h2>
          <ul className="divide-y divide-line">
            {pending.slice(1).map((c) => {
              const Icon = CHORE_ICON[c.kind] || CircleDot;
              const focused = c.objectId && c.objectId === focusedObjectId;
              return (
                <li key={c.id} onClick={() => onFocusObject(c.objectId || null)} className={`flex items-center gap-3 py-3 cursor-pointer ${focused ? 'text-lime' : ''}`}>
                  <span className="w-10 h-10 rounded-full bg-white/[0.07] grid place-items-center shrink-0">
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <span className="flex-1 min-w-0 truncate font-medium">{c.title}</span>
                  <span className="text-sm text-muted font-mono">+{c.points}</span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onVerifyChore(c); }}
                    className="btn bg-pop w-10 h-10 shrink-0"
                    aria-label={`Verify ${c.title}`}
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </li>
              );
            })}
            {done.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-3 text-muted">
                <span className="w-10 h-10 rounded-full bg-lime text-black grid place-items-center shrink-0">
                  <Check className="w-4 h-4" strokeWidth={3} />
                </span>
                <span className="flex-1 min-w-0 truncate line-through">{c.title}</span>
                <span className="text-sm font-mono">+{c.points}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Players */}
      {board?.length > 0 && (
        <section className="px-5 py-4">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm text-muted">Players</h2>
            <button type="button" onClick={onOpenLeaderboard} className="text-sm text-muted hover:text-ink cursor-pointer">All →</button>
          </div>
          <ul>
            {board.slice(0, 10).map((r, i) => {
              const isMe = r.name === user.name;
              return (
                <li key={r.name} className="flex items-center gap-3 py-2.5">
                  <span className={`w-7 text-sm font-mono ${i === 0 ? 'text-lime' : 'text-muted'}`}>{i + 1}</span>
                  <span className="text-lg shrink-0">{rankFor(r.score).emoji}</span>
                  <span className={`flex-1 min-w-0 truncate ${isMe ? 'text-pop font-semibold' : ''}`}>{r.name}</span>
                  <span className="font-mono font-semibold">{r.score}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {scan && (
        <div className="px-5 pt-2 pb-8 mt-auto">
          <button type="button" onClick={onReset} className="text-sm text-muted hover:text-ink inline-flex items-center gap-1.5 cursor-pointer">
            <RotateCcw className="w-3.5 h-3.5" /> New room
          </button>
        </div>
      )}
    </aside>
  );
}
