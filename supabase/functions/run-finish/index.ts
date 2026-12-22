// NEXO · run-finish: valida el final de una partida y, si es verosímil, la puntúa en la clasificación.
// Validación: token de un solo uso, mismo usuario, tiempo medido por el servidor ≥ mínimo humano para esas piezas,
// tiempo declarado coherente con el del servidor, movimientos suficientes y línea de tiempo de uniones humana.
import { admin, checkTimeline, cors, json, minMs, sha256, userOf, weekKey } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const user = await userOf(req);
  if (!user) return json({ error: 'auth' }, 401);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: 'json' }, 400); }
  const db = admin();
  const { data: run } = await db.from('runs').select('*').eq('id', String(b.run_id || '')).maybeSingle();
  if (!run || run.user_id !== user.id) return json({ error: 'run' }, 404);
  if (run.finished_at) return json({ error: 'done', verified: run.verified, ms: run.client_ms }, 409);
  if (run.token_hash !== (await sha256(String(b.token || '')))) return json({ error: 'token' }, 403);

  const now = Date.now(), serverMs = now - Date.parse(run.started_at);
  const clientMs = Math.round(Number(b.client_ms) || 0), moves = Math.round(Number(b.moves) || 0), n = run.pieces;
  const floor = minMs(n);
  const reasons: string[] = [];
  if (serverMs < floor) reasons.push('demasiado rápido para el servidor');
  if (clientMs < floor * 0.8) reasons.push('tiempo declarado imposible');
  if (clientMs > serverMs + 5000) reasons.push('tiempo declarado mayor que el real');
  if (moves < Math.ceil(n / 12)) reasons.push('movimientos insuficientes');
  reasons.push(...checkTimeline(b.jt, n, clientMs));
  if (run.mode === 'daily' && run.puzzle !== 'daily:' + run.daily) reasons.push('no es el puzle del día');
  if (run.daily && Math.abs(Date.parse(run.daily + 'T12:00:00Z') - Date.parse(run.started_at)) > 36 * 3600e3) reasons.push('desafío de otro día');
  const verified = reasons.length === 0;
  const ms = Math.max(floor, Math.min(clientMs || serverMs, serverMs));
  const points = verified && run.mode !== 'zen' && run.mode !== 'coop' ? Math.round(15 + n * 2.1) : 0;

  await db.from('runs').update({ finished_at: new Date(now).toISOString(), server_ms: serverMs, client_ms: clientMs, moves, verified, points }).eq('id', run.id);

  if (verified && points) {
    const periods = ['all', weekKey()];
    if (run.daily) periods.push('d' + run.daily);
    for (const period of periods) {
      const { data: cur } = await db.from('leaderboard').select('*').eq('user_id', user.id).eq('period', period).maybeSingle();
      const best = { ...(cur?.best || {}) } as Record<string, number>;
      if (!best[n] || ms < best[n]) best[n] = ms;
      await db.from('leaderboard').upsert({ user_id: user.id, period, points: (cur?.points || 0) + points, runs: (cur?.runs || 0) + 1, best_ms: period.startsWith('d') ? Math.min(cur?.best_ms ?? ms, ms) : cur?.best_ms ?? null, best, updated_at: new Date().toISOString() });
    }
  }
  // carreras: el resultado lo escribe el servidor
  if (run.room && run.mode === 'race') {
    const { data: room } = await db.from('rooms').select('results').eq('code', run.room).maybeSingle();
    if (room) {
      const { data: prof } = await db.from('profiles').select('name').eq('id', user.id).maybeSingle();
      const results = { ...(room.results || {}) } as Record<string, unknown>;
      if (!results[user.id]) results[user.id] = { ms, nm: (prof?.name || String(b.nick || '')).slice(0, 24) || 'Jugador', v: verified, at: now };
      await db.from('rooms').update({ results }).eq('code', run.room);
    }
  }
  return json({ verified, ms, points, server_ms: serverMs, reasons });
});
