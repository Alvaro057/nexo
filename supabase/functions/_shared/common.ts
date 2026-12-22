// NEXO · utilidades compartidas de las Edge Functions.
// La clave service_role solo existe aquí, en el servidor (variable de entorno que Supabase inyecta); nunca en el cliente.
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
export const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

/** Devuelve el usuario autenticado a partir del JWT de la petición, o null. */
export async function userOf(req: Request) {
  const auth = req.headers.get('Authorization') || '';
  const c = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data, error } = await c.auth.getUser();
  return error ? null : data.user;
}
export async function sha256(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export const weekKey = (d = new Date()) => { const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const k = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - k); return 'w' + t.toISOString().slice(0, 10); };
export const SIZES = [12, 25, 50, 100, 200, 500, 1000];
/** Tiempo mínimo humanamente posible para un puzle de n piezas (ms). Conservador para no rechazar a jugadores reales. */
export const minMs = (n: number) => Math.max(6000, n * 600);

/** Revisa la línea de tiempo de uniones que manda el cliente (ms desde el inicio en que se unió cada pieza).
 *  Una partida completa tiene n−1 uniones. Una persona no une decenas de piezas en un segundo ni lo hace a ritmo de máquina. */
export function checkTimeline(jt: unknown, n: number, clientMs: number): string[] {
  const r: string[] = [];
  if (!Array.isArray(jt)) return ['sin registro de uniones'];
  const t = jt.map(Number);
  if (t.some((x) => !Number.isFinite(x) || x < 0)) return ['registro de uniones no válido'];
  if (t.length < Math.floor((n - 1) * 0.9) || t.length > n * 2) r.push('número de uniones incoherente');
  for (let i = 1; i < t.length; i++) if (t[i] < t[i - 1]) { r.push('uniones desordenadas'); break; }
  if (t.length && t[t.length - 1] > clientMs + 3000) r.push('uniones después del final');
  // ráfagas: en 3 s no caben más de 16 uniones (soltar una pieza une hasta 4 grupos a la vez). Algunas habilidades
  // unen varias de golpe, así que se toleran 3 ráfagas por partida; más, ya no es una persona.
  let bursts = 0;
  for (let i = 0, j = 0, until = -1; i < t.length; i++) { while (t[i] - t[j] > 3000) j++; if (i - j + 1 > 16 && t[i] > until) { bursts++; until = t[i] + 3000; } }
  if (bursts > 3) r.push('ráfagas de uniones imposibles');
  // ritmo: la mediana entre uniones no baja de 0,25 s, y no todas a intervalos idénticos (bot)
  if (t.length > 20) {
    const g = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b);
    if (g[g.length >> 1] < 250) r.push('ritmo de uniones inhumano');
    const mean = g.reduce((a, b) => a + b, 0) / g.length, sd = Math.sqrt(g.reduce((a, b) => a + (b - mean) ** 2, 0) / g.length);
    if (mean > 0 && sd / mean < 0.08) r.push('uniones a ritmo de máquina');
  }
  return r;
}
