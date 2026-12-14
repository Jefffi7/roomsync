import { checkPassword, issueToken, verifyRequest, adminConfigured } from './_lib/adminAuth.js';
import { allUsers, recentScans, setScore, deleteUser, isPersistent } from './_lib/store.js';

// POST {action:'login', password}            → { token }
// GET  (Bearer token)                         → dashboard data
// POST {action:'setScore', id, score}  (auth) → updated user
// POST {action:'deleteUser', id}       (auth) → { ok }
export default async function handler(req, res) {
  try {
    if (!adminConfigured()) {
      return res.status(503).json({ error: 'Admin is not set up: add ADMIN_PASSWORD in Vercel → Settings → Environment Variables, then redeploy.' });
    }
    const body = req.body || {};

    if (req.method === 'POST' && body.action === 'login') {
      if (!checkPassword(body.password)) {
        await new Promise((r) => setTimeout(r, 800)); // slow down password guessing
        return res.status(401).json({ error: 'Wrong password.' });
      }
      return res.status(200).json({ token: issueToken() });
    }

    if (!verifyRequest(req)) return res.status(401).json({ error: 'Please log in again.' });

    if (req.method === 'GET') {
      const [users, scans] = await Promise.all([allUsers(), recentScans()]);
      const totalScans = users.reduce((s, u) => s + u.scans, 0);
      const scanned = users.filter((u) => u.scans > 0);
      const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
      return res.status(200).json({
        persistent: isPersistent,
        stats: {
          players: users.length,
          activeToday: users.filter((u) => u.updatedAt && Date.parse(u.updatedAt) > dayAgo).length,
          totalScans,
          totalChores: users.reduce((s, u) => s + u.choresDone, 0),
          totalPoints: users.reduce((s, u) => s + u.score, 0),
          avgCleanliness: scanned.length ? Math.round(scanned.reduce((s, u) => s + u.cleanliness, 0) / scanned.length) : 0,
        },
        users,
        scans,
      });
    }

    if (req.method === 'POST' && body.action === 'setScore') {
      const user = await setScore(String(body.id), body.score);
      return user ? res.status(200).json({ user }) : res.status(404).json({ error: 'User not found.' });
    }
    if (req.method === 'POST' && body.action === 'deleteUser') {
      const ok = await deleteUser(String(body.id));
      return ok ? res.status(200).json({ ok }) : res.status(404).json({ error: 'User not found.' });
    }
    return res.status(400).json({ error: 'Unknown action.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
