import { createHmac, timingSafeEqual, createHash } from 'node:crypto';

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

function secret() {
  // Changing ADMIN_PASSWORD (or setting ADMIN_SECRET) signs everyone out.
  return `${process.env.ADMIN_SECRET || ''}:${process.env.ADMIN_PASSWORD}`;
}

function sign(payload) {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

function sameText(a, b) {
  // hash first so the comparison takes the same time whatever the lengths
  const ha = createHash('sha256').update(String(a)).digest();
  const hb = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

export function checkPassword(password) {
  return adminConfigured() && typeof password === 'string' && sameText(password, process.env.ADMIN_PASSWORD);
}

export function issueToken() {
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifyRequest(req) {
  if (!adminConfigured()) return false;
  const header = req.headers?.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const [payload, sig] = token.split('.');
  if (!payload || !sig || !sameText(sig, sign(payload))) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.role === 'admin' && data.exp > Date.now();
  } catch {
    return false;
  }
}
