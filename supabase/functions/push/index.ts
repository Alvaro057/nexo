// NEXO · push: avisos al móvil o al ordenador (Web Push con claves VAPID).
// · GET                        → clave pública VAPID (la pareja se genera la primera vez y la privada nunca sale del servidor)
// · POST {test:true} + sesión  → aviso de prueba al propio jugador
// · POST {hook:'invite'|'cron'} con la cabecera x-hook (solo la base de datos la conoce) → invitaciones, recordatorio del diario y fin de evento
import webpush from 'npm:web-push@3.6.7';
import { admin, cors, json, userOf } from '../_shared/common.ts';

// misma lista y mismo orden que C.DAILY_ART en js/data/catalog.js (el 22-12-2026 toca la primera)
const DAILY = [
  ['Bazar flotante entre canales', 'Floating bazaar among the canals'],
  ['Selva de los guacamayos', 'Jungle of the macaws'],
  ['Pueblo costero bajo el sol dorado', 'Seaside village under the golden sun'],
  ['Monasterio de montaña al atardecer', 'Mountain monastery at sunset'],
  ['Mercado junto al castillo', 'Market by the castle'],
  ['Ruinas costeras al atardecer', 'Coastal ruins at sunset'],
  ['Puerto medieval al atardecer', 'Medieval harbour at sunset'],
  ['Mercado bajo el campanario', 'Market under the bell tower'],
  ['Claro del bosque encantado', 'Enchanted forest glade'],
  ['Pueblo mediterráneo junto al mar', 'Mediterranean village by the sea'],
  ['El zorro del puente de piedra', 'The fox by the stone bridge'],
  ['Biblioteca bañada por el sol', 'Sunlit ancient library'],
  ['Amanecer en el valle alpino', 'Dawn in the alpine valley'],
  ['Muelle de las gaviotas', 'Quay of the gulls'],
  ['Aldea de montaña al atardecer', 'Mountain village at sunset'],
  ['Casa de té japonesa', 'Japanese tea house'],
  ['Terraza encantada', 'Enchanted terrace'],
  ['Puerto dorado bajo las glicinas', 'Golden harbour under the wisteria'],
  ['Jardín japonés en flor', 'Japanese garden in bloom'],
  ['Faro costero al atardecer', 'Coastal lighthouse at sunset'],
  ['Reino helado de cristal', 'Frozen crystal kingdom'],
  ['Observatorio bajo la aurora', 'Observatory under the aurora'],
  ['Biblioteca del saber eterno', 'Library of eternal knowledge'],
  ['Ruinas sumergidas de la Atlántida', 'Sunken ruins of Atlantis'],
  ['Aldea japonesa entre cerezos', 'Japanese village among cherry trees'],
  ['Cavernas de cristal', 'Crystal caverns'],
  ['Jardín de rosas del palacio', 'Palace rose garden'],
];
// eventos de temporada: [mes, día] de inicio y fin, como en C.EVENTS
const EVENTS: Record<string, { es: string; en: string; from: [number, number]; to: [number, number] }> = {
  navidad: { es: 'Invierno del Nexo', en: 'Nexus Winter', from: [12, 1], to: [1, 6] },
  faroles: { es: 'Festival de los Faroles', en: 'Festival of Lanterns', from: [1, 7], to: [2, 21] },
};
const DAILY_HOUR = 19; // hora local del recordatorio

async function vapid(db: ReturnType<typeof admin>) {
  const { data } = await db.from('app_secrets').select('k,v').in('k', ['vapid_pub', 'vapid_priv']);
  const m = Object.fromEntries((data || []).map((r: { k: string; v: string }) => [r.k, r.v]));
  if (m.vapid_pub && m.vapid_priv) return { pub: m.vapid_pub, priv: m.vapid_priv };
  const k = webpush.generateVAPIDKeys();
  await db.from('app_secrets').upsert([{ k: 'vapid_pub', v: k.publicKey }, { k: 'vapid_priv', v: k.privateKey }], { onConflict: 'k', ignoreDuplicates: true });
  const { data: again } = await db.from('app_secrets').select('k,v').in('k', ['vapid_pub', 'vapid_priv']);
  const n = Object.fromEntries((again || []).map((r: { k: string; v: string }) => [r.k, r.v]));
  return { pub: n.vapid_pub, priv: n.vapid_priv };
}

type Sub = { endpoint: string; user_id: string; p256dh: string; auth: string; prefs: Record<string, boolean>; lang: string; tz: string | null; last_daily: string | null; last_event: string | null };
async function send(db: ReturnType<typeof admin>, s: Sub, msg: { title: string; body: string; url?: string; tag?: string }) {
  try {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 6 * 3600 });
    return true;
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) await db.from('push_subs').delete().eq('endpoint', s.endpoint); // el navegador la anuló
    return false;
  }
}
const localParts = (tz: string | null) => {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), y: Number(p.year), m: Number(p.month), d: Number(p.day) };
};
const dailyTitle = (day: string, lang: string) => { const i = Math.floor(Date.parse(day + 'T12:00:00Z') / 864e5) - 20809; const t = DAILY[((i % DAILY.length) + DAILY.length) % DAILY.length]; return lang === 'en' ? t[1] : t[0]; };
// días que faltan para que acabe el evento activo (o null si no hay ninguno)
function eventLeft(y: number, m: number, d: number) {
  const today = Date.UTC(y, m - 1, d);
  for (const [id, e] of Object.entries(EVENTS)) {
    const crosses = e.to[0] < e.from[0];
    const startY = crosses && m <= e.to[0] ? y - 1 : y, endY = crosses ? startY + 1 : y;
    const a = Date.UTC(startY, e.from[0] - 1, e.from[1]), b = Date.UTC(endY, e.to[0] - 1, e.to[1]);
    if (today >= a && today <= b) return { id, e, left: Math.round((b - today) / 864e5), key: id + endY };
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' } });
  const db = admin();
  const keys = await vapid(db);
  if (req.method === 'GET') return json({ key: keys.pub });
  webpush.setVapidDetails('https://alvaro057.github.io/nexo/', keys.pub, keys.priv);
  let b: Record<string, unknown> = {};
  try { b = await req.json(); } catch { /* cuerpo vacío */ }

  // aviso de prueba, pedido por el propio jugador
  if (b.test) {
    const user = await userOf(req);
    if (!user) return json({ error: 'auth' }, 401);
    const { data: subs } = await db.from('push_subs').select('*').eq('user_id', user.id);
    let ok = 0;
    for (const s of (subs || []) as Sub[]) if (await send(db, s, s.lang === 'en' ? { title: 'NEXO', body: 'Notifications are on. See you at the next puzzle!', tag: 'test' } : { title: 'NEXO', body: 'Los avisos funcionan. ¡Nos vemos en el próximo puzle!', tag: 'test' })) ok++;
    return json({ sent: ok });
  }

  // a partir de aquí, solo la base de datos (secreto compartido)
  const { data: hk } = await db.from('app_secrets').select('v').eq('k', 'hook').maybeSingle();
  if (!hk || req.headers.get('x-hook') !== hk.v) return json({ error: 'forbidden' }, 403);

  if (b.hook === 'invite') {
    const { data: inv } = await db.from('invites').select('*').eq('id', Number(b.id)).maybeSingle();
    if (!inv) return json({ sent: 0 });
    const { data: from } = await db.from('profiles').select('name').eq('id', inv.from_id).maybeSingle();
    const { data: subs } = await db.from('push_subs').select('*').eq('user_id', inv.to_id);
    let ok = 0;
    for (const s of (subs || []) as Sub[]) {
      if (s.prefs?.invites === false) continue;
      const nm = (from?.name || (s.lang === 'en' ? 'A friend' : 'Un amigo')).slice(0, 24), race = inv.kind === 'race';
      const msg = s.lang === 'en'
        ? { title: `${nm} invites you`, body: race ? `Puzzle race in room ${inv.room}. Tap to join.` : `Co-op puzzle in room ${inv.room}. Tap to join.` }
        : { title: `${nm} te invita`, body: race ? `Carrera de puzles en la sala ${inv.room}. Toca para entrar.` : `Puzle cooperativo en la sala ${inv.room}. Toca para entrar.` };
      if (await send(db, s, { ...msg, url: '#sala=' + inv.room, tag: 'inv-' + inv.room })) ok++;
    }
    return json({ sent: ok });
  }

  if (b.hook === 'cron') {
    const { data: subs } = await db.from('push_subs').select('*').limit(5000);
    let ok = 0;
    for (const s of (subs || []) as Sub[]) {
      const L = localParts(s.tz);
      if (L.hour !== DAILY_HOUR) continue;
      const en = s.lang === 'en';
      // fin de evento: un solo aviso cuando quedan 2 días
      const ev = eventLeft(L.y, L.m, L.d);
      if (ev && ev.left === 2 && s.prefs?.event !== false && s.last_event !== ev.key) {
        const name = en ? ev.e.en : ev.e.es;
        if (await send(db, s, en ? { title: name, body: 'Only 2 days left in the event. Its illustrations and rewards leave with it.', tag: 'event' } : { title: name, body: 'Quedan 2 días de evento. Sus ilustraciones y recompensas se van con él.', tag: 'event' })) ok++;
        await db.from('push_subs').update({ last_event: ev.key }).eq('endpoint', s.endpoint);
        continue;
      }
      // desafío diario: solo si aún no lo ha superado hoy
      if (s.prefs?.daily === false || s.last_daily === L.day) continue;
      const { count } = await db.from('runs').select('id', { count: 'exact', head: true }).eq('user_id', s.user_id).eq('daily', L.day).not('finished_at', 'is', null);
      await db.from('push_subs').update({ last_daily: L.day }).eq('endpoint', s.endpoint);
      if ((count || 0) > 0) continue;
      const t = dailyTitle(L.day, s.lang);
      if (await send(db, s, en ? { title: 'Your daily challenge is waiting', body: `Today: «${t}». Beat it to keep the illustration.`, url: '#desafios', tag: 'daily' } : { title: 'Tu desafío de hoy te espera', body: `Hoy: «${t}». Supéralo y la ilustración será tuya.`, url: '#desafios', tag: 'daily' })) ok++;
    }
    return json({ sent: ok });
  }
  return json({ error: 'hook' }, 400);
});
