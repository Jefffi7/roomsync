// Leaderboard / user store.
// Uses Upstash Redis (Vercel Marketplace → "Upstash for Redis") when its env vars are set,
// otherwise an in-memory fallback (resets whenever the serverless function cold-starts).

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const isPersistent = Boolean(REDIS_URL && REDIS_TOKEN);

async function pipeline(commands) {
  const res = await fetch(`${REDIS_URL}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`Redis error ${res.status}`);
  const out = await res.json();
  return out.map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result;
  });
}

const mem = globalThis.__roomsyncMem || (globalThis.__roomsyncMem = { names: new Map(), users: new Map() });

function pairsToObject(arr) {
  const o = {};
  for (let i = 0; i < (arr?.length || 0); i += 2) o[arr[i]] = arr[i + 1];
  return o;
}

function normalizeUser(raw, id) {
  if (!raw || !raw.name) return null;
  return {
    id,
    name: raw.name,
    score: Number(raw.score || 0),
    scans: Number(raw.scans || 0),
    choresDone: Number(raw.choresDone || 0),
    cleanliness: Number(raw.cleanliness || 0),
    bestCleanliness: Number(raw.bestCleanliness || 0),
    updatedAt: raw.updatedAt || null,
  };
}

export async function getUser(id) {
  if (!id) return null;
  if (!isPersistent) return mem.users.get(id) || null;
  const [raw] = await pipeline([['HGETALL', `rs:user:${id}`]]);
  return normalizeUser(pairsToObject(raw), id);
}

/** Claims a username. Returns { user } or { error: 'taken' }. Re-registering your own id keeps your stats. */
export async function registerUser(name, existingId) {
  const key = name.trim().toLowerCase();
  if (!isPersistent) {
    const owner = mem.names.get(key);
    if (owner && owner !== existingId) return { error: 'taken' };
    const id = existingId || crypto.randomUUID();
    const prev = mem.users.get(id);
    if (prev && prev.name.toLowerCase() !== key) mem.names.delete(prev.name.toLowerCase());
    const updatedAt = new Date().toISOString();
    const user = prev ? { ...prev, name: name.trim(), updatedAt } : normalizeUser({ name: name.trim(), updatedAt }, id);
    mem.names.set(key, id);
    mem.users.set(id, user);
    return { user };
  }

  const [owner] = await pipeline([['HGET', 'rs:names', key]]);
  if (owner && owner !== existingId) return { error: 'taken' };
  const id = existingId || crypto.randomUUID();
  const prev = await getUser(id);
  const cmds = [];
  if (prev && prev.name.toLowerCase() !== key) cmds.push(['HDEL', 'rs:names', prev.name.toLowerCase()]);
  cmds.push(['HSETNX', 'rs:names', key, id]);
  cmds.push(['HSET', `rs:user:${id}`, 'name', name.trim(), 'updatedAt', new Date().toISOString()]);
  cmds.push(['ZADD', 'rs:board', 'NX', '0', id]);
  const results = await pipeline(cmds);
  // HSETNX returns 0 if someone else grabbed the name between our check and write.
  const setnx = results[prev && prev.name.toLowerCase() !== key ? 1 : 0];
  if (setnx === 0 && owner !== id) {
    const [nowOwner] = await pipeline([['HGET', 'rs:names', key]]);
    if (nowOwner !== id) return { error: 'taken' };
  }
  return { user: await getUser(id) };
}

export async function recordScan(id, { points, choresDone, cleanliness }) {
  const now = new Date().toISOString();
  if (!isPersistent) {
    const u = mem.users.get(id);
    if (!u) return null;
    u.score += points;
    u.scans += 1;
    u.choresDone += choresDone;
    u.cleanliness = cleanliness;
    u.bestCleanliness = Math.max(u.bestCleanliness, cleanliness);
    u.updatedAt = now;
    return u;
  }
  const prev = await getUser(id);
  if (!prev) return null;
  await pipeline([
    ['HINCRBY', `rs:user:${id}`, 'score', String(points)],
    ['HINCRBY', `rs:user:${id}`, 'scans', '1'],
    ['HINCRBY', `rs:user:${id}`, 'choresDone', String(choresDone)],
    ['HSET', `rs:user:${id}`, 'cleanliness', String(cleanliness), 'bestCleanliness', String(Math.max(prev.bestCleanliness, cleanliness)), 'updatedAt', now],
    ['ZINCRBY', 'rs:board', String(points), id],
  ]);
  return getUser(id);
}

export async function leaderboard(limit = 50) {
  if (!isPersistent) {
    return [...mem.users.values()].sort((a, b) => b.score - a.score).slice(0, limit);
  }
  const [ids] = await pipeline([['ZREVRANGE', 'rs:board', '0', String(limit - 1)]]);
  if (!ids?.length) return [];
  const raws = await pipeline(ids.map((id) => ['HGETALL', `rs:user:${id}`]));
  return raws.map((r, i) => normalizeUser(pairsToObject(r), ids[i])).filter(Boolean);
}

// ---------- Admin helpers ----------

/** All users, highest score first, including ids (admin only). */
export async function allUsers() {
  return leaderboard(1000);
}

/** Keeps a short log of recent scans for the admin dashboard. */
export async function logScan(entry) {
  const item = { ...entry, at: new Date().toISOString() };
  if (!isPersistent) {
    mem.scans = [item, ...(mem.scans || [])].slice(0, 100);
    return;
  }
  await pipeline([
    ['LPUSH', 'rs:scans', JSON.stringify(item)],
    ['LTRIM', 'rs:scans', '0', '99'],
  ]);
}

export async function recentScans() {
  if (!isPersistent) return mem.scans || [];
  const [rows] = await pipeline([['LRANGE', 'rs:scans', '0', '99']]);
  return (rows || []).map((r) => {
    try {
      return JSON.parse(r);
    } catch {
      return null;
    }
  }).filter(Boolean);
}

export async function setScore(id, score) {
  const s = Math.max(0, Math.round(Number(score) || 0));
  if (!isPersistent) {
    const u = mem.users.get(id);
    if (u) u.score = s;
    return u || null;
  }
  if (!(await getUser(id))) return null;
  await pipeline([
    ['HSET', `rs:user:${id}`, 'score', String(s)],
    ['ZADD', 'rs:board', String(s), id],
  ]);
  return getUser(id);
}

export async function deleteUser(id) {
  const u = await getUser(id);
  if (!u) return false;
  if (!isPersistent) {
    mem.users.delete(id);
    mem.names.delete(u.name.toLowerCase());
    return true;
  }
  await pipeline([
    ['DEL', `rs:user:${id}`],
    ['ZREM', 'rs:board', id],
    ['HDEL', 'rs:names', u.name.toLowerCase()],
  ]);
  return true;
}
