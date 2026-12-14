import { registerUser, getUser, leaderboard, isPersistent } from './_lib/store.js';

// GET  /api/users            → leaderboard
// GET  /api/users?id=...     → one user
// POST /api/users {name, id?} → claim / rename a username
export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      if (req.query?.id) {
        const user = await getUser(String(req.query.id));
        return user ? res.status(200).json({ user }) : res.status(404).json({ error: 'Not found' });
      }
      // ids act as private login tokens, so they are not exposed on the public board
      const board = (await leaderboard(50)).map(({ id, ...rest }) => rest);
      return res.status(200).json({ leaderboard: board, persistent: isPersistent });
    }
    if (req.method === 'POST') {
      const name = String(req.body?.name || '').trim();
      if (!/^[\p{L}\p{N}_ .-]{3,20}$/u.test(name)) {
        return res.status(400).json({ error: 'Use 3–20 letters, numbers, spaces, _ . or -' });
      }
      const result = await registerUser(name, req.body?.id ? String(req.body.id) : undefined);
      if (result.error === 'taken') return res.status(409).json({ error: 'That username is taken.' });
      return res.status(200).json({ user: result.user, persistent: isPersistent });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
