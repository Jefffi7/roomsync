import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { fetchLeaderboard } from '../lib/api';
import { rankFor } from '../lib/ranks';

export function LeaderboardModal({ isOpen, onClose, user, onBoard }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  async function load() {
    setError(null);
    try {
      const data = await fetchLeaderboard();
      setRows(data.leaderboard);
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
  const top = rows?.slice(0, 3) || [];
  const rest = rows?.slice(3) || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="leaderboard-title">
      <div className="relative w-full max-w-xl mx-auto min-h-full px-5 pb-10" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        <div className="glow-bg w-80 h-80 -top-24 -left-24 bg-[#ff31ab] !opacity-30" />

        <div className="relative flex items-center justify-between py-2">
          <h2 id="leaderboard-title" className="text-4xl">Ranks</h2>
          <button type="button" onClick={onClose} className="btn bg-card w-11 h-11" aria-label="Close leaderboard"><X className="w-5 h-5" /></button>
        </div>

        {/* You */}
        <div className="relative mt-6 space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm text-muted">{rank.emoji} {rank.name}</p>
              <p className="text-6xl font-medium tracking-tight font-mono leading-none mt-1">{user.score || 0}</p>
            </div>
            {rank.next && <p className="text-sm text-muted text-right">{rank.next.min - (user.score || 0)} to {rank.next.emoji}</p>}
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-[#8b7bff] via-[#4fc3ff] to-pop" style={{ width: `${Math.round(rank.progress * 100)}%` }} />
          </div>
        </div>

        {error && <p className="relative mt-6 text-sm text-pop">{error}</p>}
        {!rows && !error && <div className="relative mt-10 flex justify-center"><div className="orb w-14 h-14" /></div>}

        {/* Podium */}
        {top.length > 0 && (
          <div className="relative mt-10 grid grid-cols-3 gap-3 items-end">
            {[top[1], top[0], top[2]].map((r, i) => {
              if (!r) return <span key={i} />;
              const place = r === top[0] ? 1 : r === top[1] ? 2 : 3;
              const isMe = r.name === user.name;
              return (
                <div key={r.name} className="text-center">
                  <p className="text-3xl">{rankFor(r.score).emoji}</p>
                  <p className={`mt-1 text-sm truncate ${isMe ? 'text-pop font-semibold' : ''}`}>{r.name}</p>
                  <div
                    className={`mt-2 rounded-t-[22px] grid place-items-center font-mono ${place === 1 ? 'h-28 bg-lime text-black' : place === 2 ? 'h-20 bg-white/[0.1]' : 'h-14 bg-white/[0.06]'}`}
                  >
                    <span>
                      <span className="block text-xl font-semibold">{r.score}</span>
                      <span className="block text-xs opacity-60">#{place}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Everyone else */}
        {rest.length > 0 && (
          <ol className="relative mt-6">
            {rest.map((r, i) => {
              const isMe = r.name === user.name;
              return (
                <li key={r.name} className="flex items-center gap-3 py-3 border-b border-line">
                  <span className="w-7 text-sm text-muted font-mono">{i + 4}</span>
                  <span className="text-lg">{rankFor(r.score).emoji}</span>
                  <span className={`flex-1 min-w-0 truncate ${isMe ? 'text-pop font-semibold' : ''}`}>{r.name}</span>
                  <span className="font-mono font-semibold">{r.score}</span>
                </li>
              );
            })}
          </ol>
        )}
        {rows?.length === 0 && <p className="relative mt-10 text-center text-muted">No players yet</p>}
      </div>
    </div>
  );
}
