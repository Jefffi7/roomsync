import { useState } from 'react';
import {
  Check, CheckCircle2, RotateCcw, Sparkles, Camera, Trophy, ScanLine, Pencil,
  Shirt, Trash2, Utensils, BedDouble, Brush, Package, Droplets, CircleDot, Crown, Users,
} from 'lucide-react';
import { ProgressRing } from './ProgressRing';
import { rankFor } from '../lib/ranks';

const CHORE_ICON = {
  laundry: Shirt, trash: Trash2, dishes: Utensils, make_bed: BedDouble, tidy: Sparkles,
  wipe: Brush, sweep: Brush, organize: Package, water_plant: Droplets, other: CircleDot,
};

function moodFor(scan) {
  if (!scan) return { label: 'Not scanned', text: 'Scan your room to build its 3D twin' };
  if (scan.cleanliness >= 80) return { label: 'Peaceful', text: 'Your space is in great shape' };
  if (scan.cleanliness >= 50) return { label: 'Improving', text: 'A few things need attention' };
  return { label: 'Cluttered', text: 'Time for a clean-up mission' };
}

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
      <form onSubmit={save} className="flex-1 min-w-0">
        <div className="flex gap-1.5">
          <input
            autoFocus
            value={draft}
            maxLength={20}
            onChange={(e) => setDraft(e.target.value)}
            className="flex-1 min-w-0 rounded-lg border-2 border-ink bg-card px-2 py-1 text-sm font-bold outline-none"
            aria-label="Username"
          />
          <button type="submit" className="btn bg-ink text-paper px-2 py-1 text-xs">Save</button>
          <button type="button" onClick={() => { setEditing(false); setDraft(user.name); setError(null); }} className="btn bg-card px-2 py-1 text-xs">✕</button>
        </div>
        {error && <p className="text-[11px] font-bold text-pop mt-0.5">{error}</p>}
      </form>
    );
  }
  return (
    <button type="button" onClick={() => { setDraft(user.name); setEditing(true); }} className="inline-flex items-center gap-1 text-sm font-extrabold truncate cursor-pointer" title="Change username">
      <span className="truncate">{user.name}</span>
      <Pencil className="w-3 h-3 shrink-0" />
    </button>
  );
}

export function TaskPanel({ user, scan, chores, position, board, boardPersistent, focusedObjectId, onFocusObject, onOpenScanner, onVerifyChore, onOpenLeaderboard, onSetUsername, onReset }) {
  const rank = rankFor(user.score || 0);
  const mood = moodFor(scan);
  const pending = chores.filter((c) => c.status === 'pending').sort((a, b) => b.points - a.points);
  const done = chores.filter((c) => c.status === 'done');
  const next = pending[0];

  return (
    <aside className="w-full lg:w-[400px] xl:w-[420px] shrink-0 bg-paper border-t-2 lg:border-t-0 lg:border-l-2 border-ink flex flex-col lg:h-full lg:overflow-y-auto z-20" aria-label="Chores and ranks">
      {/* Rank, score & username */}
      <div className="px-4 sm:px-5 py-3 bg-sun border-b-2 border-ink flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button type="button" onClick={onOpenLeaderboard} className="w-9 h-9 rounded-xl border-2 border-ink bg-card flex items-center justify-center text-xs font-extrabold font-mono shrink-0 cursor-pointer" title="Leaderboard">
            {position ? `#${position}` : rank.emoji}
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <UsernameArea key={user.name} user={user} onSetUsername={onSetUsername} />
              <span className="shrink-0 rounded-full border-2 border-ink bg-card px-2 py-0 text-[10px] font-extrabold">{rank.emoji} {rank.name}</span>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-[11px] font-bold">
              <span className="font-mono">{user.score || 0} pts</span>
              <span>·</span>
              <span>{user.choresDone || 0} chores done</span>
            </div>
          </div>
        </div>
        <button type="button" onClick={onOpenLeaderboard} className="btn shrink-0 bg-card px-2.5 py-1.5 text-xs">
          <Trophy className="w-3.5 h-3.5" /> Ranks
        </button>
      </div>

      {/* Mood + palette + next action */}
      <div className="p-4 sm:p-5 border-b-2 border-ink space-y-3">
        <div className="flex items-center gap-3.5">
          <ProgressRing percentage={scan?.cleanliness ?? 0} size={58} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold uppercase tracking-wider">Room mood</span>
              <span className="rounded-full border-2 border-ink bg-card px-2.5 py-0 text-xs font-extrabold">{mood.label}</span>
            </div>
            <p className="text-xs text-muted mt-1 leading-snug">
              {scan ? `${pending.length} chore${pending.length === 1 ? '' : 's'} left · ` : ''}{mood.text}
            </p>
          </div>
        </div>

        <div className="rounded-xl border-2 border-ink bg-card px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {scan ? (
              <>
                <div className="flex -space-x-1 shrink-0">
                  {[scan.palette.wall, scan.palette.floor, scan.palette.accent].map((c, i) => (
                    <span key={i} className="w-4 h-4 rounded-full border-2 border-ink" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <span className="text-[11px] font-bold truncate capitalize">Twin matched · {scan.roomType}</span>
              </>
            ) : (
              <span className="text-[11px] font-bold text-muted truncate">No room scan yet</span>
            )}
          </div>
          <button type="button" onClick={onOpenScanner} className="btn shrink-0 bg-lime px-2.5 py-1 text-[11px]">
            <ScanLine className="w-3 h-3" /> {scan ? 'Re-scan' : 'Scan Room'}
          </button>
        </div>

        {next ? (
          <div className="rounded-2xl border-2 border-ink bg-ink text-paper p-3.5 shadow-hard-sm">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-lime">Next best action</span>
              <span className="text-[11px] font-bold font-mono">+{next.points} pts</span>
            </div>
            <p className="text-sm font-extrabold">{next.title}</p>
            <p className="text-xs opacity-80 line-clamp-2">{next.detail}</p>
            <button type="button" onClick={() => onVerifyChore(next)} className="btn mt-2.5 w-full sm:w-auto bg-lime text-ink px-3 py-2 text-xs min-h-[44px]">
              <Camera className="w-4 h-4" /> Done it? Verify with camera
            </button>
          </div>
        ) : scan ? (
          <div className="rounded-2xl border-2 border-ink bg-lime p-3.5">
            <p className="text-sm font-extrabold">Your space is in sync!</p>
            <p className="text-xs">No chores left. Scan again whenever things pile up.</p>
          </div>
        ) : (
          <button type="button" onClick={onOpenScanner} className="btn w-full bg-pop py-3 text-sm">
            <Camera className="w-4 h-4" /> Scan your room to start
          </button>
        )}
      </div>

      {/* Chore list */}
      <div className="flex-1 p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wider">{scan ? `${scan.roomType} missions` : 'Space missions'}</h2>
          <span className="text-[11px] text-muted">AI-found · camera-checked</span>
        </div>
        {!scan && <p className="text-sm text-muted">Chores appear here after your first scan.</p>}

        {pending.map((c) => {
          const Icon = CHORE_ICON[c.kind] || CircleDot;
          const focused = c.objectId && c.objectId === focusedObjectId;
          return (
            <div
              key={c.id}
              onClick={() => onFocusObject(c.objectId || null)}
              className={`rounded-2xl border-2 border-ink p-3.5 cursor-pointer transition-colors ${focused ? 'bg-sun shadow-hard-sm' : 'bg-card'}`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 w-9 h-9 rounded-xl border-2 border-ink bg-pop flex items-center justify-center shrink-0">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold truncate">{c.title}</p>
                    <span className="text-[11px] font-extrabold font-mono shrink-0">+{c.points} pts</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="text-xs text-muted line-clamp-2">{c.detail}</p>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onVerifyChore(c); }}
                      className="btn shrink-0 bg-ink text-paper px-3 py-1.5 text-xs"
                    >
                      <Camera className="w-3.5 h-3.5 text-lime" /> Verify
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {done.map((c) => (
          <div key={c.id} className="rounded-2xl border-2 border-ink/40 bg-card/60 p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl border-2 border-ink bg-lime flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4.5 h-4.5" />
            </div>
            <p className="flex-1 text-sm font-bold line-through text-muted truncate">{c.title}</p>
            <span className="text-[11px] font-extrabold font-mono text-cobalt inline-flex items-center gap-0.5">
              <Check className="w-3 h-3" strokeWidth={3} /> +{c.points}
            </span>
          </div>
        ))}
      </div>

      {/* Other players */}
      <div className="p-4 sm:p-5 border-t-2 border-ink space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Players
          </h2>
          <button type="button" onClick={onOpenLeaderboard} className="text-[11px] font-extrabold underline cursor-pointer">See all</button>
        </div>
        {!board && <p className="text-sm text-muted">Loading players…</p>}
        {board?.length === 0 && <p className="text-sm text-muted">No players yet.</p>}
        {board?.slice(0, 10).map((r, i) => {
          const rr = rankFor(r.score);
          const isMe = r.name === user.name;
          return (
            <div key={r.name} className={`rounded-xl border-2 border-ink flex items-center gap-2.5 px-2.5 py-2 ${isMe ? 'bg-lime' : 'bg-card'}`}>
              <span className={`w-7 h-7 grid place-items-center rounded-lg border-2 border-ink text-xs font-extrabold font-mono shrink-0 ${i === 0 ? 'bg-sun' : 'bg-paper'}`}>
                {i === 0 ? <Crown className="w-3.5 h-3.5" /> : i + 1}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-extrabold truncate">{r.name}{isMe ? ' (you)' : ''}</span>
                <span className="block text-[11px] text-muted truncate">{rr.emoji} {rr.name} · {r.choresDone} chores</span>
              </span>
              <span className="font-mono font-extrabold">{r.score}</span>
            </div>
          );
        })}
        {board && !boardPersistent && (
          <p className="text-[11px] text-muted">Players can disappear until a database is connected (see the Ranks screen).</p>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 sm:px-5 py-3 border-t-2 border-ink bg-card flex items-center justify-between gap-3">
        <span className="text-[11px] text-muted">Tap objects in 3D · drag to look around</span>
        {scan && (
          <button type="button" onClick={onReset} className="btn bg-card px-3 py-1.5 text-xs shrink-0">
            <RotateCcw className="w-3.5 h-3.5" /> New room
          </button>
        )}
      </div>
    </aside>
  );
}
