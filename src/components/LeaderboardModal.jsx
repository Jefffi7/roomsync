import { useEffect, useState } from 'react';
import { Trophy, X, Crown, RefreshCw } from 'lucide-react';
import { fetchLeaderboard } from '../lib/api';
import { RANKS, rankFor } from '../lib/ranks';

export function LeaderboardModal({ isOpen, onClose, user, onBoard }) {
  const [rows, setRows] = useState(null);
  const [persistent, setPersistent] = useState(true);
  const [error, setError] = useState(null);

  async function load() {
    setError(null);
    try {
      const data = await fetchLeaderboard();
      setRows(data.leaderboard);
      setPersistent(data.persistent);
      onBoard?.(data.leaderboard);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (isOpen) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;
  const rank = rankFor(user.score || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-ink/50 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="leaderboard-title">
      <div className="w-full max-w-2xl card !rounded-[2rem] !shadow-hard-lg overflow-hidden my-auto">
        <div className="bg-sun px-6 py-4 border-b-2 border-ink flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl border-2 border-ink bg-card flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider">All players</p>
              <h2 id="leaderboard-title" className="text-xl sm:text-2xl font-extrabold">Leaderboard</h2>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={load} className="btn bg-card p-2" aria-label="Refresh"><RefreshCw className="w-4 h-4" /></button>
            <button type="button" onClick={onClose} className="btn bg-card p-2" aria-label="Close leaderboard"><X className="w-5 h-5" /></button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Your rank card */}
          <div className="rounded-2xl border-2 border-ink bg-paper p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl border-2 border-ink bg-pop flex items-center justify-center text-lg font-extrabold">
                {user.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-extrabold truncate">{user.name}</p>
                <p className="text-xs text-muted">{rank.emoji} {rank.name} · Level {rank.level}</p>
              </div>
              <p className="font-mono text-2xl font-extrabold">{user.score || 0}</p>
            </div>
            <div className="h-3 rounded-full border-2 border-ink bg-card overflow-hidden">
              <div className="h-full bg-pop" style={{ width: `${Math.round(rank.progress * 100)}%` }} />
            </div>
            <p className="text-xs text-muted">{rank.next ? `${rank.next.min - (user.score || 0)} pts to ${rank.next.emoji} ${rank.next.name}` : 'Max rank reached!'}</p>
          </div>

          {!persistent && (
            <p className="text-xs rounded-xl border-2 border-dashed border-ink/40 p-2.5 text-muted">
              No database connected yet, so this board resets now and then. Add Upstash for Redis in Vercel to make it permanent.
            </p>
          )}
          {error && <p className="text-sm font-bold text-pop">{error}</p>}
          {!rows && !error && <p className="text-sm text-muted">Loading…</p>}
          {rows?.length === 0 && <p className="text-sm text-muted">No players yet. Be the first!</p>}

          <ol className="space-y-2">
            {rows?.map((r, i) => {
              const isMe = r.name === user.name;
              const rr = rankFor(r.score);
              return (
                <li key={r.name} className={`rounded-2xl border-2 border-ink flex items-center gap-3 p-2.5 ${isMe ? 'bg-lime shadow-hard-sm' : 'bg-card'}`}>
                  <span className={`w-9 h-9 grid place-items-center rounded-xl border-2 border-ink font-mono font-extrabold ${i === 0 ? 'bg-sun' : 'bg-paper'}`}>
                    {i === 0 ? <Crown className="w-4 h-4" /> : i + 1}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-extrabold truncate">{r.name} {isMe && <span className="text-xs">(you)</span>}</span>
                    <span className="block text-xs text-muted">{rr.emoji} {rr.name} · {r.choresDone} chores · {r.cleanliness}% clean</span>
                  </span>
                  <span className="font-mono font-extrabold text-lg">{r.score}</span>
                </li>
              );
            })}
          </ol>

          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider mb-2">Rank tiers</p>
            <div className="flex flex-wrap gap-1.5">
              {RANKS.map((t) => (
                <span key={t.name} className={`rounded-full border-2 border-ink px-2.5 py-0.5 text-[11px] font-bold ${t.name === rank.name ? 'bg-sun' : 'bg-card'}`}>
                  {t.emoji} {t.name} · {t.min}+
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
