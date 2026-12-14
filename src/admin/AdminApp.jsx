import { useCallback, useEffect, useState } from 'react';
import { Lock, LogOut, RefreshCw, Trash2, Pencil, Check, X, Users, ScanLine, ListChecks, Star, Sparkles, Activity, ShieldCheck } from 'lucide-react';
import { adminAction, adminData, adminLogin } from '../lib/api';
import { rankFor } from '../lib/ranks';

const TOKEN_KEY = 'roomsync.adminToken';

function timeAgo(iso) {
  if (!iso) return '—';
  const s = Math.round((Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}

function Login({ onToken }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { token } = await adminLogin(password);
      sessionStorage.setItem(TOKEN_KEY, token);
      onToken(token);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-full flex items-center justify-center p-5">
      <form onSubmit={submit} className="card !rounded-[1.5rem] !shadow-hard-lg w-full max-w-sm p-6 space-y-4 animate-pop-in">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl border-2 border-ink bg-sun grid place-items-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider">RoomSync</p>
            <h1 className="text-2xl font-extrabold leading-tight">Admin login</h1>
          </div>
        </div>
        <label className="block">
          <span className="text-xs font-extrabold uppercase tracking-wider">Password</span>
          <input
            type="password"
            autoFocus
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-xl border-2 border-ink bg-paper px-3.5 py-3 text-base font-bold outline-none focus:bg-white focus:shadow-hard-sm"
          />
        </label>
        {error && <p className="text-sm font-bold text-pop">{error}</p>}
        <button type="submit" disabled={busy || !password} className="btn w-full bg-ink text-paper py-3">
          {busy ? 'Checking…' : 'Log in'}
        </button>
        <a href="/" className="block text-center text-xs font-bold underline text-muted">Back to the game</a>
      </form>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, bg }) {
  return (
    <div className="card !rounded-2xl !shadow-hard-sm p-3.5 flex items-center gap-3">
      <span className={`w-10 h-10 shrink-0 rounded-xl border-2 border-ink grid place-items-center ${bg}`}>
        <Icon className="w-5 h-5" />
      </span>
      <div className="min-w-0">
        <p className="font-mono text-2xl font-extrabold leading-none">{value}</p>
        <p className="text-[11px] font-bold text-muted mt-1">{label}</p>
      </div>
    </div>
  );
}

function UserRow({ u, i, token, onChanged, onError }) {
  const [editing, setEditing] = useState(false);
  const [score, setScore] = useState(u.score);
  const rank = rankFor(u.score);

  async function saveScore() {
    try {
      await adminAction(token, { action: 'setScore', id: u.id, score });
      setEditing(false);
      onChanged();
    } catch (err) {
      onError(err);
    }
  }
  async function remove() {
    if (!confirm(`Delete player "${u.name}"? Their score and username are removed for good.`)) return;
    try {
      await adminAction(token, { action: 'deleteUser', id: u.id });
      onChanged();
    } catch (err) {
      onError(err);
    }
  }

  return (
    <tr className="border-t-2 border-ink/15">
      <td className="py-2.5 pl-3 pr-2 font-mono font-extrabold">{i + 1}</td>
      <td className="py-2.5 px-2">
        <p className="font-extrabold">{u.name}</p>
        <p className="text-[11px] text-muted">{rank.emoji} {rank.name}</p>
      </td>
      <td className="py-2.5 px-2">
        {editing ? (
          <div className="flex items-center gap-1">
            <input
              type="number"
              min="0"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="w-20 rounded-lg border-2 border-ink bg-card px-2 py-1 font-mono font-bold"
              aria-label={`Score for ${u.name}`}
            />
            <button type="button" onClick={saveScore} className="btn bg-lime p-1" aria-label="Save score"><Check className="w-4 h-4" /></button>
            <button type="button" onClick={() => { setEditing(false); setScore(u.score); }} className="btn bg-card p-1" aria-label="Cancel"><X className="w-4 h-4" /></button>
          </div>
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 font-mono font-extrabold cursor-pointer" title="Edit score">
            {u.score} <Pencil className="w-3 h-3" />
          </button>
        )}
      </td>
      <td className="py-2.5 px-2 font-mono">{u.scans}</td>
      <td className="py-2.5 px-2 font-mono">{u.choresDone}</td>
      <td className="py-2.5 px-2 font-mono">{u.scans ? `${u.cleanliness}%` : '—'}</td>
      <td className="py-2.5 px-2 text-xs whitespace-nowrap">{timeAgo(u.updatedAt)}</td>
      <td className="py-2.5 pl-2 pr-3 text-right">
        <button type="button" onClick={remove} className="btn bg-card p-1.5 hover:bg-pop" aria-label={`Delete ${u.name}`} title="Delete player">
          <Trash2 className="w-4 h-4" />
        </button>
      </td>
    </tr>
  );
}

function Dashboard({ token, onLogout }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');

  const handleError = useCallback((err) => {
    if (err.status === 401) onLogout();
    else setError(err.message);
  }, [onLogout]);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await adminData(token));
    } catch (err) {
      handleError(err);
    }
  }, [token, handleError]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const users = (data?.users || []).filter((u) => u.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="min-h-full p-3 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <header className="card !rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-sun">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl border-2 border-ink bg-card grid place-items-center"><ShieldCheck className="w-5 h-5" /></span>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider">Room<span className="text-pop">Sync</span></p>
              <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">Admin dashboard</h1>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={load} className="btn bg-card px-3 py-2 text-sm"><RefreshCw className="w-4 h-4" /> Refresh</button>
            <button type="button" onClick={onLogout} className="btn bg-ink text-paper px-3 py-2 text-sm"><LogOut className="w-4 h-4" /> Log out</button>
          </div>
        </header>

        {error && <p className="card !bg-pop p-3 text-sm font-bold">{error}</p>}
        {data && !data.persistent && (
          <p className="card !shadow-hard-sm p-3 text-sm">
            <strong>No database connected.</strong> Players and scans are kept in temporary server memory, so these numbers are incomplete and reset often. Add Upstash for Redis in Vercel to keep them.
          </p>
        )}
        {!data && !error && <p className="text-muted font-bold">Loading…</p>}

        {data && (
          <>
            <section className="grid grid-cols-2 lg:grid-cols-6 gap-3">
              <StatCard icon={Users} label="Players" value={data.stats.players} bg="bg-lime" />
              <StatCard icon={Activity} label="Active today" value={data.stats.activeToday} bg="bg-sun" />
              <StatCard icon={ScanLine} label="Total scans" value={data.stats.totalScans} bg="bg-card" />
              <StatCard icon={ListChecks} label="Chores done" value={data.stats.totalChores} bg="bg-pop" />
              <StatCard icon={Star} label="Points given" value={data.stats.totalPoints} bg="bg-card" />
              <StatCard icon={Sparkles} label="Avg cleanliness" value={`${data.stats.avgCleanliness}%`} bg="bg-lime" />
            </section>

            <section className="card !rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b-2 border-ink flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold">Players ({data.users.length})</h2>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search username…"
                  className="rounded-xl border-2 border-ink bg-paper px-3 py-1.5 text-sm font-bold outline-none"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[640px]">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider">
                      <th className="py-2 pl-3 pr-2">#</th>
                      <th className="py-2 px-2">Player</th>
                      <th className="py-2 px-2">Score</th>
                      <th className="py-2 px-2">Scans</th>
                      <th className="py-2 px-2">Chores</th>
                      <th className="py-2 px-2">Clean</th>
                      <th className="py-2 px-2">Last active</th>
                      <th className="py-2 pl-2 pr-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u, i) => (
                      <UserRow key={`${u.id}-${u.score}`} u={u} i={i} token={token} onChanged={load} onError={handleError} />
                    ))}
                    {users.length === 0 && (
                      <tr><td colSpan={8} className="p-4 text-center text-muted">No players found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="card !rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b-2 border-ink">
                <h2 className="text-lg font-extrabold">Recent scans</h2>
              </div>
              <ul className="divide-y-2 divide-ink/15">
                {data.scans.length === 0 && <li className="p-4 text-center text-muted">No scans yet.</li>}
                {data.scans.slice(0, 50).map((s, i) => (
                  <li key={`${s.at}-${i}`} className="px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-extrabold">{s.name}</span>
                    <span className="text-muted capitalize">{s.roomType}</span>
                    <span className="font-mono">{s.cleanliness}% clean</span>
                    <span className="font-mono">{s.choresDone} done · {s.choresFound} open</span>
                    <span className="font-mono font-extrabold text-pop">+{s.points}</span>
                    <span className="ml-auto text-xs text-muted">{timeAgo(s.at)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminApp() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
  }, []);
  useEffect(() => {
    document.title = 'RoomSync admin';
  }, []);
  return token ? <Dashboard token={token} onLogout={logout} /> : <Login onToken={setToken} />;
}
