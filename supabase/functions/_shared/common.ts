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
export const minMs = (n: number) => Math.max(4000, n * 350);
