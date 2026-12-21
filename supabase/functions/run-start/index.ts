// NEXO · run-start: registra el inicio de una partida con la hora del servidor y devuelve un token de un solo uso.
import { admin, cors, json, sha256, userOf } from '../_shared/common.ts';

const MODES = new Set(['campaign', 'free', 'zen', 'timed', 'daily', 'infinite', 'museum', 'custom', 'event', 'race', 'coop']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const user = await userOf(req);
  if (!user) return json({ error: 'auth' }, 401);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'json' }, 400); }
  const pieces = Number(body.pieces), mode = String(body.mode || ''), puzzle = String(body.puzzle || '').slice(0, 120);
  const daily = typeof body.daily === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.daily) ? body.daily : null;
  const room = typeof body.room === 'string' && /^[a-z0-9]{4,8}$/.test(body.room) ? body.room : null;
  if (!Number.isInteger(pieces) || pieces < 4 || pieces > 1200 || !MODES.has(mode) || !puzzle) return json({ error: 'invalid' }, 400);
  const db = admin();
  // límite: 60 partidas por hora
  const { count } = await db.from('runs').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gt('started_at', new Date(Date.now() - 3600e3).toISOString());
  if ((count ?? 0) >= 60) return json({ error: 'rate' }, 429);
  const token = crypto.randomUUID() + crypto.randomUUID();
  const { data, error } = await db.from('runs').insert({ user_id: user.id, puzzle, pieces, mode, daily, room, token_hash: await sha256(token) }).select('id, started_at').single();
  if (error) return json({ error: 'db' }, 500);
  return json({ id: data.id, token, started_at: data.started_at });
});
