import Anthropic from '@anthropic-ai/sdk';
import { getUser, recordScan, registerUser, logScan, isPersistent } from './_lib/store.js';

export const config = { maxDuration: 60 };

const OBJECT_KINDS = [
  'bed', 'desk', 'table', 'chair', 'sofa', 'shelf', 'wardrobe', 'cabinet', 'plant', 'lamp',
  'window', 'door', 'tv', 'computer', 'rug', 'bin', 'clothes', 'dishes', 'trash', 'books',
  'bottle', 'bag', 'box', 'shoes', 'paper', 'pillow', 'misc',
];
const CHORE_KINDS = ['tidy', 'laundry', 'dishes', 'trash', 'make_bed', 'wipe', 'sweep', 'organize', 'water_plant', 'other'];

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['isIndoorSpace', 'roomType', 'summary', 'cleanliness', 'palette', 'objects', 'chores'],
  properties: {
    isIndoorSpace: { type: 'boolean', description: 'False if the photo is not of a room / indoor living or work space.' },
    roomType: { type: 'string', description: 'e.g. bedroom, study, kitchen, office, living room, computer lab' },
    summary: { type: 'string', description: 'One short sentence about the state of the space.' },
    cleanliness: { type: 'integer', description: '0 (very messy) to 100 (spotless).' },
    palette: {
      type: 'object',
      additionalProperties: false,
      required: ['wall', 'floor', 'accent'],
      properties: {
        wall: { type: 'string', description: 'hex color like #aabbcc' },
        floor: { type: 'string', description: 'hex color' },
        accent: { type: 'string', description: 'hex color of the dominant furniture/fabric' },
      },
    },
    objects: {
      type: 'array',
      description: 'Up to 16 visible objects, largest/most important first.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'label', 'kind', 'x', 'depth', 'size', 'color', 'messy'],
        properties: {
          id: { type: 'string', description: 'short snake_case id, unique in this list' },
          label: { type: 'string' },
          kind: { type: 'string', enum: OBJECT_KINDS },
          x: { type: 'number', description: 'horizontal position in the photo, 0 = left edge, 1 = right edge' },
          depth: { type: 'number', description: 'distance from camera, 0 = closest, 1 = back wall' },
          size: { type: 'string', enum: ['small', 'medium', 'large'] },
          color: { type: 'string', description: 'hex color' },
          messy: { type: 'boolean', description: 'true if this object is out of place or is itself the mess' },
        },
      },
    },
    chores: {
      type: 'array',
      description: 'Every previous chore with its new status, plus new pending chores visible in this photo.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'title', 'detail', 'kind', 'objectId', 'points', 'status'],
        properties: {
          id: { type: 'string', description: 'reuse the previous chore id when it is the same chore' },
          title: { type: 'string', description: 'imperative, max 6 words' },
          detail: { type: 'string', description: 'what exactly to do, one sentence' },
          kind: { type: 'string', enum: CHORE_KINDS },
          objectId: { type: 'string', description: 'id of the related object from objects, or empty string' },
          points: { type: 'integer', description: '5 (trivial) to 50 (big job), by effort' },
          status: { type: 'string', enum: ['pending', 'done'] },
        },
      },
    },
  },
};

const SYSTEM = `You are the vision engine of RoomSync, a game where people clean their real room and a 3D copy of the room updates to match each new photo.

Look at the photo carefully before answering. Only report what is actually visible; never invent objects or chores.

1. MAP THE ROOM (objects)
- List the furniture first (bed, desk, wardrobe, sofa, shelves, chairs...), then smaller loose items (clothes, dishes, bottles, papers, bags, books, trash).
- Merge loose items of one kind in one spot into a single object (e.g. "clothes pile on floor").
- x = where the object's centre is across the photo: 0 = left edge, 0.5 = middle, 1 = right edge.
- depth = how far away it is: things at the bottom of the photo / closest to the camera are about 0.1-0.3, things in the middle of the room 0.4-0.6, things against the back wall 0.8-1.
- Give different objects different positions that match the photo. Use the real colour you see (hex).
- messy = true only for things that are out of place or are the mess themselves (clothes on the floor or bed, dishes left out, unmade bed, overflowing bin, scattered papers).
- Wall colour = main wall, floor colour = floor or carpet, accent = main furniture/fabric colour.

2. FIND CHORES
- Each chore must point to visible evidence and say where it is, e.g. "Pick up the clothes on the floor left of the bed".
- objectId must be the id of the object the chore is about.
- Do not list chores for things that already look tidy. A tidy room can have zero chores.
- Points by effort: 5-10 tiny (put away one cup), 15-25 medium (make the bed, clear the desk), 30-50 big (big laundry pile, whole floor).

3. RATE CLEANLINESS (0-100)
- 90-100 spotless, 70-89 tidy with a few small things out, 40-69 clearly messy in places, 0-39 very messy.

4. FOLLOW-UP PHOTOS
If you are given the previous chore list, this photo was taken after the person cleaned. For every previous chore:
- "done" if the area is visible and the mess is gone or fixed (e.g. the clothes are no longer on the floor, the bed is now made).
- "pending" if the mess is still there, or that area is not visible in this photo.
Keep each previous chore's id. Add any new mess as new pending chores.
If the photo clearly shows a different room from the one the previous chores describe, keep every previous chore pending.`;

let client;

function fail(httpStatus, publicMessage) {
  return Object.assign(new Error(publicMessage), { httpStatus, publicMessage });
}

/** Parses the model's JSON, tolerating ```json fences or text around it. */
function parseJson(text) {
  if (!text) throw fail(502, 'AI returned an empty answer. Try another photo.');
  const cleaned = text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const a = cleaned.indexOf('{');
    const b = cleaned.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try {
        return JSON.parse(cleaned.slice(a, b + 1));
      } catch { /* fall through */ }
    }
    throw fail(502, 'AI returned an unreadable answer. Try another photo.');
  }
}

// Google Gemini (has a free tier). Flash-Lite is the default: on the free tier the bigger Flash
// models took over 20 s per photo. Try another with GEMINI_MODEL (comma-separated = fallbacks).
const GEMINI_MODELS = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);

// Seconds each model gets before we give up on it (the whole function has 60 s).
const MODEL_TIMEOUT_MS = [45000, 10000];

async function askGemini(image, mediaType, userText) {
  let lastStatus = 0;
  for (const [i, model] of GEMINI_MODELS.entries()) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const deadline = Date.now() + (MODEL_TIMEOUT_MS[i] ?? 8000);
    const request = async (generationConfig, extraText = '') => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), Math.max(1000, deadline - Date.now()));
      try {
        return await fetch(url, {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM }] },
            contents: [{ role: 'user', parts: [{ inline_data: { mime_type: mediaType, data: image } }, { text: userText + extraText }] }],
            generationConfig: { temperature: 0.2, ...generationConfig },
          }),
        });
      } finally {
        clearTimeout(timer);
      }
    };

    // Most specific request first; each 400 ("field not supported") drops one feature:
    // 1) schema + low thinking (fast), 2) schema only, 3) plain JSON with the schema in the prompt.
    const attempts = [
      [{ responseMimeType: 'application/json', responseJsonSchema: SCHEMA, thinkingConfig: { thinkingLevel: 'low' } }, ''],
      [{ responseMimeType: 'application/json', responseJsonSchema: SCHEMA }, ''],
      [{ responseMimeType: 'application/json' }, `\n\nReply with JSON only, matching this JSON Schema:\n${JSON.stringify(SCHEMA)}`],
    ];
    let res;
    try {
      for (const [config, extra] of attempts) {
        res = await request(config, extra);
        if (res.status !== 400) break;
      }
    } catch (err) {
      if (err.name !== 'AbortError') throw err;
      console.warn(`Gemini model ${model} timed out, trying next`);
      lastStatus = 504;
      continue;
    }
    lastStatus = res.status;
    // model missing, over its free quota, or overloaded: try the next model
    if ([404, 429, 500, 503].includes(res.status)) {
      console.warn(`Gemini model ${model} returned ${res.status}, trying next`);
      continue;
    }
    if (res.status === 401 || res.status === 403) throw fail(503, 'AI key is invalid. Check GEMINI_API_KEY in Vercel.');
    if (!res.ok) {
      console.error('Gemini error', model, res.status, await res.text().catch(() => ''));
      throw fail(502, `AI error (${res.status}).`);
    }
    const data = await res.json();
    const cand = data.candidates?.[0];
    if (!cand || cand.finishReason === 'SAFETY' || data.promptFeedback?.blockReason) {
      throw fail(422, 'The AI could not analyze this photo.');
    }
    const text = (cand.content?.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join('');
    const parsed = parseJson(text);
    parsed._model = model;
    return parsed;
  }
  if (lastStatus === 429) throw fail(429, 'Free AI limit reached for now. Try again in a minute (daily limits reset at midnight Pacific).');
  if (lastStatus === 404) throw fail(503, 'No Gemini model was found. Set GEMINI_MODEL in Vercel to a current model name.');
  if (lastStatus === 504) throw fail(504, 'The AI took too long. Try again.');
  throw fail(503, 'The AI is overloaded right now. Try again in a moment.');
}

// Anthropic Claude (paid). Used when ANTHROPIC_API_KEY is set and GEMINI_API_KEY is not.
async function askClaude(image, mediaType, userText) {
  client ||= new Anthropic();
  let response;
  try {
    response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: image } },
            { type: 'text', text: userText },
          ],
        },
      ],
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) throw fail(429, 'AI is busy, try again in a moment.');
    if (err instanceof Anthropic.AuthenticationError) throw fail(503, 'AI key is invalid. Check ANTHROPIC_API_KEY.');
    if (err instanceof Anthropic.APIError) throw fail(502, `AI error (${err.status}).`);
    throw fail(500, 'Could not reach the AI.');
  }
  if (response.stop_reason === 'refusal') throw fail(422, 'The AI could not analyze this photo.');
  return parseJson(response.content.find((b) => b.type === 'text')?.text);
}

function clampNum(v, lo, hi, d) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
}
function hex(v, d) {
  return /^#[0-9a-f]{6}$/i.test(v || '') ? v : d;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.GEMINI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    return res.status(503).json({ error: 'AI is not configured: add GEMINI_API_KEY (free from aistudio.google.com) in Vercel → Settings → Environment Variables, then redeploy.' });
  }

  const { userId, userName, image, mediaType = 'image/jpeg', previousChores = [] } = req.body || {};
  if (!image || typeof image !== 'string') return res.status(400).json({ error: 'No image.' });
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mediaType)) return res.status(400).json({ error: 'Unsupported image type.' });

  let user = await getUser(userId);
  // Without a database each serverless instance has its own memory, so this one may not know the user yet.
  if (!user && !isPersistent && userId && typeof userName === 'string') {
    user = (await registerUser(userName.slice(0, 20), String(userId))).user || null;
  }
  if (!user) return res.status(401).json({ error: 'Unknown user. Pick a username first.' });

  const prev = (Array.isArray(previousChores) ? previousChores : [])
    .filter((c) => c && typeof c.id === 'string' && typeof c.title === 'string')
    .slice(0, 30)
    .map((c) => ({ id: c.id.slice(0, 60), title: c.title.slice(0, 80), detail: String(c.detail || '').slice(0, 200), points: clampNum(c.points, 5, 50, 10) }));

  const userText = prev.length
    ? `Previous chores for this room (decide which are done now):\n${JSON.stringify(prev)}`
    : 'This is the first scan of this room. Map it and list the chores you see.';

  let ai;
  try {
    ai = process.env.GEMINI_API_KEY
      ? await askGemini(image, mediaType, userText)
      : await askClaude(image, mediaType, userText);
  } catch (err) {
    console.error(err);
    return res.status(err.httpStatus || 502).json({ error: err.publicMessage || 'Could not reach the AI. Try again.' });
  }
  if (!ai.isIndoorSpace) {
    return res.status(422).json({ error: "That doesn't look like a room. Point the camera at your space." });
  }

  // Sanitize model output.
  const objects = (ai.objects || []).slice(0, 16).map((o, i) => ({
    id: String(o.id || `obj_${i}`),
    label: String(o.label || o.kind),
    kind: OBJECT_KINDS.includes(o.kind) ? o.kind : 'misc',
    x: clampNum(o.x, 0, 1, 0.5),
    depth: clampNum(o.depth, 0, 1, 0.5),
    size: ['small', 'medium', 'large'].includes(o.size) ? o.size : 'medium',
    color: hex(o.color, '#9a8f80'),
    messy: Boolean(o.messy),
  }));
  const prevById = new Map(prev.map((c) => [c.id, c]));
  const seen = new Set();
  const chores = (ai.chores || [])
    .filter((c) => c && !seen.has(c.id) && seen.add(c.id))
    .slice(0, 30)
    .map((c) => ({
      id: String(c.id),
      title: String(c.title),
      detail: String(c.detail || ''),
      kind: CHORE_KINDS.includes(c.kind) ? c.kind : 'other',
      objectId: String(c.objectId || ''),
      // a previous chore keeps the points it was worth when first found
      points: prevById.has(c.id) ? prevById.get(c.id).points : clampNum(c.points, 5, 50, 10),
      status: c.status === 'done' && prevById.has(c.id) ? 'done' : 'pending',
    }));
  // Previous chores the model silently dropped stay pending.
  for (const p of prev) if (!seen.has(p.id)) chores.push({ ...p, kind: 'other', objectId: '', status: 'pending' });

  // --- AI-based score ---
  const completed = chores.filter((c) => c.status === 'done');
  const chorePoints = Math.min(250, completed.reduce((s, c) => s + c.points, 0));
  const cleanliness = clampNum(ai.cleanliness, 0, 100, 50);
  const cleanBonus = Math.max(0, Math.round((cleanliness - user.bestCleanliness) / 2));
  const points = chorePoints + cleanBonus;
  const updatedUser = await recordScan(user.id, { points, choresDone: completed.length, cleanliness });
  await logScan({
    name: user.name,
    roomType: String(ai.roomType || 'room'),
    cleanliness,
    points,
    choresDone: completed.length,
    choresFound: chores.filter((c) => c.status === 'pending').length,
    model: ai._model || 'claude-opus-5-5',
  }).catch((err) => console.error('logScan failed', err));

  return res.status(200).json({
    scan: {
      at: new Date().toISOString(),
      roomType: String(ai.roomType || 'room'),
      summary: String(ai.summary || ''),
      cleanliness,
      palette: {
        wall: hex(ai.palette?.wall, '#d9d2c5'),
        floor: hex(ai.palette?.floor, '#8a6f55'),
        accent: hex(ai.palette?.accent, '#5b6c8f'),
      },
      objects,
    },
    chores,
    reward: { points, chorePoints, cleanBonus, completed: completed.map((c) => ({ id: c.id, title: c.title, points: c.points })) },
    user: updatedUser,
    persistent: isPersistent,
    model: ai._model || 'claude-opus-5-5',
  });
}
