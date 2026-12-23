'use strict';
/* NEXO · capa de servicios con tres adaptadores intercambiables y la misma interfaz:
   - platform: dentro de claude.ai (capacidades db, room, user del artefacto).
   - supabase: versión publicada por ti (Auth + Postgres con RLS + Realtime + Edge Functions).
              Solo se usa la clave PUBLICABLE (anon); nunca claves de servicio en el cliente.
   - local:    sin servidor; todo funciona salvo multijugador, amigos y clasificación global.
   La elección es automática: config.js con supabaseUrl → supabase; si no, platform si existe window.claude; si no, local. */
(function () {
  const B = (NX.backend = { kind: 'local', uid: null, status: { auth: 'pending', db: 'pending', room: 'pending' }, ls: new Set() });
  const fire = () => B.ls.forEach((f) => { try { f(); } catch (e) {} });
  B.onChange = (f) => (B.ls.add(f), () => B.ls.delete(f));
  B.can = (what) => ({ rooms: B.status.room === 'ok', db: B.status.db === 'ok', auth: B.status.auth === 'ok' }[what]);
  B.verifies = () => B.kind === 'supabase';
  B.sb = () => (B.kind === 'supabase' && typeof SB !== 'undefined' && SB.c && B.uid ? SB.c : null); // cliente de Supabase con sesión (o null)

  /* ---------- moderación de chat (cliente; en Supabase además lo aplica la base de datos) ---------- */
  const BAD = ['puta', 'puto', 'gilipollas', 'cabron', 'cabrón', 'maricon', 'maricón', 'zorra', 'subnormal', 'imbecil', 'imbécil', 'idiota', 'mierda', 'joder', 'coño', 'polla', 'retrasado', 'fuck', 'shit', 'bitch', 'asshole', 'cunt', 'dick', 'retard', 'faggot', 'nigger', 'nigga', 'whore', 'slut', 'bastard'];
  const BADRX = new RegExp('(^|[^\\p{L}])(' + BAD.map((w) => w.replace(/[aá]/g, '[aá@4]').replace(/[eé]/g, '[eé3]').replace(/[ií]/g, '[ií1!]').replace(/[oó]/g, '[oó0]')).join('|') + ')(?=$|[^\\p{L}])', 'giu');
  B.moderate = function (text) {
    let t = String(text || '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, 200);
    t = t.replace(/https?:\/\/\S+|www\.\S+/gi, '[enlace]');
    t = t.replace(BADRX, (m, a, w) => a + '•'.repeat(w.length));
    t = t.replace(/(.)\1{6,}/g, '$1$1$1');
    return t;
  };
  let lastChat = 0;
  B.chatAllowed = () => { const now = Date.now(); if (now - lastChat < 1200) return false; lastChat = now; return true; };

  const nameCache = new Map();

  /* =================================== PLATFORM =================================== */
  const PF = {
    db: null, room: null, user: null,
    async init() {
      const C = window.claude;
      const use = (n) => Promise.resolve().then(() => C.use(n)).catch(() => null);
      const [u, d, r] = await Promise.all([use('user'), use('db'), use('room')]);
      PF.user = u; PF.db = d; PF.room = r;
      if (u) { try { B.uid = await u.id(); } catch (e) {} }
      B.status.auth = B.uid ? 'ok' : 'no'; B.status.db = d ? 'ok' : 'no'; B.status.room = r ? 'ok' : 'no';
      if (u) { try { const me = await u.me(); B.me = me || null; } catch (e) {} }
    },
    async names(ids) {
      const need = ids.filter((i) => i && !nameCache.has(i));
      if (need.length && PF.user && PF.user.profiles) { try { const ps = await PF.user.profiles(need); for (const id of need) nameCache.set(id, (ps && ps[id] && ps[id].name) || ''); } catch (e) {} }
      const o = {}; for (const id of ids) o[id] = nameCache.get(id) || ''; return o;
    },
    async pullProfile() { if (!PF.db || !B.uid) return null; const s = await PF.db.doc('data/users/' + B.uid + '/state/profile').get(); return s.exists ? s.data() : null; },
    async pushProfile(p) { if (!PF.db || !B.uid) return; await PF.db.doc('data/users/' + B.uid + '/state/profile').set({ p, updatedAt: p.updatedAt || Date.now() }); },
    async setCard(card) { if (!PF.db || !B.uid) return; const ref = PF.db.doc('pub/' + B.uid); const s = await ref.get(); const cur = s.exists ? JSON.parse(JSON.stringify(s.data())) : {}; await ref.set({ ...cur, ...card, at: Date.now() }); },
    async getCards(ids) {
      if (!PF.db) return {};
      const out = {};
      if (!ids) { const s = await PF.db.collection('pub').limit(500).get(); s.docs.forEach((d) => d.exists && (out[d.id] = d.data())); }
      else await Promise.all(ids.map(async (id) => { try { const s = await PF.db.doc('pub/' + id).get(); if (s.exists) out[id] = s.data(); } catch (e) {} }));
      return out;
    },
    async submitScore(run) {
      if (!PF.db || !B.uid) return { ok: false };
      const ref = PF.db.doc('scores/' + B.uid);
      const s = await ref.get(); const cur = s.exists ? JSON.parse(JSON.stringify(s.data())) : {};
      const wk = NX.weekKey(), pts = run.points | 0;
      cur.all = (cur.all | 0) + pts; cur.week = cur.wk === wk ? (cur.week | 0) + pts : pts; cur.wk = wk;
      cur.done = (cur.done | 0) + 1; cur.nick = run.nick; cur.lvl = run.lvl; cur.at = Date.now();
      cur.best = cur.best || {}; if (run.size && (!cur.best[run.size] || run.ms < cur.best[run.size])) cur.best[run.size] = run.ms;
      if (run.daily) { cur.daily = cur.daily || {}; if (!cur.daily[run.daily] || run.ms < cur.daily[run.daily]) cur.daily[run.daily] = run.ms; const k = Object.keys(cur.daily).sort(); while (k.length > 14) delete cur.daily[k.shift()]; }
      await ref.set(cur);
      return { ok: true, verified: false };
    },
    async board() {
      if (!PF.db) return null;
      const s = await PF.db.collection('scores').limit(1000).get();
      return s.docs.filter((d) => d.exists).map((d) => ({ id: d.id, ...d.data(), verified: false }));
    },
    async dailyBoard(day) { const rows = (await this.board()) || []; return rows.filter((r) => r.daily && r.daily[day]).sort((a, b) => a.daily[day] - b.daily[day]).slice(0, 10).map((r) => ({ id: r.id, nick: r.nick, ms: r.daily[day] })); },
    async startRun() { return { id: 'r' + Date.now().toString(36), at: Date.now(), local: true }; },
    async finishRun() { return { verified: false }; },
    async createRoom(code, data) { await PF.db.doc('rooms/' + code).set({ ...data, at: Date.now() }); },
    async joinRoom(code, h) {
      if (!PF.room) throw new Error('room');
      const named = await PF.room.join('nx-' + code);
      const offs = [];
      offs.push(named.on('nx', (m) => h.onMsg && h.onMsg({ data: m.data, peer: m.peer, by: m.by, sameTab: m.sameTab }), (e) => h.onError && h.onError(e)));
      offs.push(named.onPeers((ch) => h.onPeers && h.onPeers((ch.peers || []).map((p) => ({ peer: p.peer, by: p.by, presence: p.presence || {}, me: !!p.sameTab, live: p.kind === 'viewer', updatedAt: p.updatedAt }))), () => {}));
      if (named.onConnection) offs.push(named.onConnection((c) => h.onConn && h.onConn(c), () => {}));
      const ref = PF.db ? PF.db.doc('rooms/' + code) : null;
      if (ref) offs.push(ref.onSnapshot((s) => h.onDoc && h.onDoc({ exists: s.exists, data: s.exists ? JSON.parse(JSON.stringify(s.data())) : null, fromCache: !!(s.metadata && s.metadata.fromCache), pending: !!(s.metadata && s.metadata.hasPendingWrites) }), (e) => h.onDocError && h.onDocError(e)));
      return {
        code, me: B.uid,
        emit: (data) => named.emit('nx', data),
        presence: (p) => named.presence(p).catch(() => {}),
        update: (patch) => ref.update(patch),
        set: (doc) => ref.set(doc),
        leave: async () => { offs.forEach((f) => { try { f(); } catch (e) {} }); try { await named.leave(); } catch (e) {} },
      };
    },
    async deleteRoom(code) { if (!PF.db) return false; const ref = PF.db.doc('rooms/' + code), d = await ref.get(); if (!d.exists || d.data().host !== B.uid) return false; await ref.delete(); return true; },
    async listRooms() { if (!PF.db) return []; const s = await PF.db.collection('rooms').limit(300).get(); return s.docs.filter((d) => d.exists).map((d) => ({ code: d.id, ...d.data() })).filter((r) => Date.now() - (r.at || 0) < 3 * 3600e3).sort((a, b) => b.at - a.at).slice(0, 30); },
    async report(r) {
      if (!PF.db || !B.uid) return false;
      const ref = PF.db.doc('reports/' + B.uid), s = await ref.get(), cur = s.exists ? JSON.parse(JSON.stringify(s.data())) : { list: [] };
      cur.list = (cur.list || []).concat([{ target: r.target || null, room: r.room || null, text: String(r.text || '').slice(0, 300), reason: r.reason || 'chat', at: Date.now() }]).slice(-50);
      await ref.set(cur); return true;
    },
    async outbox() { if (!PF.db || !B.uid) return null; const s = await PF.db.doc('outbox/' + B.uid).get(); return s.exists ? JSON.parse(JSON.stringify(s.data())) : { inv: [] }; },
    async invite(to, room) { const ob = (await PF.outbox()) || { inv: [] }; ob.inv = (ob.inv || []).filter((x) => x.to !== to && Date.now() - x.at < 3600e3).concat([{ to, ...room, at: Date.now() }]).slice(-20); await PF.db.doc('outbox/' + B.uid).set(ob); },
    async inbox() {
      if (!PF.db || !B.uid) return [];
      const s = await PF.db.collection('outbox').limit(500).get(), out = [];
      s.docs.forEach((d) => { if (!d.exists) return; for (const x of d.data().inv || []) if (x.to === B.uid && Date.now() - x.at < 3600e3) out.push({ from: d.id, ...x }); });
      return out;
    },
  };

  /* =================================== SUPABASE =================================== */
  const SB = {
    c: null, user: null,
    async init(cfg) {
      const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm');
      SB.c = mod.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } });
      B.canLogin = true;
      // Vuelta de Google con una cuenta que ya existía: se entra en esa cuenta en vez de vincularla.
      const back = new URLSearchParams(location.hash.slice(1) + '&' + location.search.slice(1));
      if (back.get('error_code') === 'identity_already_exists') { history.replaceState(null, '', location.pathname); await SB.c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: SB.home() } }); throw new Error('redirect'); }
      if (back.get('error')) { B.authError = back.get('error_description') || back.get('error'); history.replaceState(null, '', location.pathname); }
      let { data } = await SB.c.auth.getSession();
      if (!data.session) { const r = await SB.c.auth.signInAnonymously(); if (r.error) throw r.error; data = { session: r.data.session }; }
      SB.user = data.session.user; B.uid = SB.user.id;
      B.status.auth = 'ok'; B.status.db = 'ok'; B.status.room = 'ok';
      SB.who(SB.user);
      SB.c.auth.onAuthStateChange((_e, s) => { if (s && s.user) { SB.user = s.user; B.uid = s.user.id; SB.who(s.user); fire(); } });
    },
    home() { return location.origin + location.pathname; },
    who(u) {
      const m = u.user_metadata || {};
      B.anonymous = !!u.is_anonymous && !(u.identities || []).some((i) => i.provider !== 'anonymous');
      B.email = u.email || m.email || ''; B.account = m.full_name || m.name || B.email;
    },
    async signInGoogle() {
      const o = { provider: 'google', options: { redirectTo: SB.home() } };
      // Invitado: se vincula Google a la cuenta actual y el progreso se queda. Sin sesión: se entra con Google.
      const r = SB.user && B.anonymous ? await SB.c.auth.linkIdentity(o) : await SB.c.auth.signInWithOAuth(o);
      if (r.error) throw r.error;
    },
    async names(ids) {
      const need = ids.filter((i) => i && !nameCache.has(i));
      if (need.length) { const { data } = await SB.c.from('profiles').select('id,name').in('id', need); (data || []).forEach((r) => nameCache.set(r.id, r.name || '')); need.forEach((i) => nameCache.has(i) || nameCache.set(i, '')); }
      const o = {}; for (const id of ids) o[id] = nameCache.get(id) || ''; return o;
    },
    async pullProfile() { const { data } = await SB.c.from('progress').select('data,updated_at').eq('user_id', B.uid).maybeSingle(); return data ? { p: data.data, updatedAt: data.data && data.data.updatedAt } : null; },
    async pushProfile(p) { await SB.c.from('progress').upsert({ user_id: B.uid, data: p }); },
    async setCard(card) { await SB.c.from('profiles').upsert({ id: B.uid, name: card.name || null, card }); },
    async getCards(ids) {
      let q = SB.c.from('profiles').select('id,card'); if (ids) q = q.in('id', ids); else q = q.limit(500);
      const { data } = await q; const o = {}; (data || []).forEach((r) => (o[r.id] = r.card || {})); return o;
    },
    async startRun(cfg) {
      const { data, error } = await SB.c.functions.invoke('run-start', { body: { puzzle: cfg.key, pieces: cfg.n, mode: cfg.mode, daily: cfg.daily || null, room: cfg.room || null } });
      if (error) throw error; return data;
    },
    async finishRun(run, stats) {
      const { data, error } = await SB.c.functions.invoke('run-finish', { body: { run_id: run.id, token: run.token, moves: stats.moves, links: stats.links, jt: stats.jt || [], client_ms: stats.ms, nick: stats.nick } });
      if (error) return { verified: false, error: String(error.message || error) };
      return data;
    },
    async submitScore() { return { ok: true, verified: true }; },
    async dailyBoard(day) { const { data } = await SB.c.from('board_daily').select('*').eq('day', day).order('ms', { ascending: true }).limit(10); return (data || []).map((r) => ({ id: r.user_id, nick: r.name, ms: r.ms })); },
    async board(scope) {
      const view = scope === 'week' ? 'board_week' : 'board_all';
      const { data } = await SB.c.from(view).select('*').limit(200);
      return (data || []).map((r) => ({ id: r.user_id, nick: r.name, lvl: r.lvl, all: r.points, week: r.points, wk: NX.weekKey(), done: r.runs, best: r.best || {}, verified: true }));
    },
    async createRoom(code, data) { const { error } = await SB.c.from('rooms').insert({ code, kind: data.kind, cfg: data.cfg, state: data.state, rev: 0, start_at: null, results: {} }); if (error) throw error; },
    async joinRoom(code, h) {
      const ch = SB.c.channel('room:' + code, { config: { broadcast: { self: false }, presence: { key: B.uid + ':' + Math.random().toString(36).slice(2, 7) } } });
      const toDoc = (r) => (r ? { kind: r.kind, cfg: r.cfg, state: r.state, rev: r.rev, startAt: r.start_at ? Date.parse(r.start_at) : 0, results: r.results || {}, host: r.host } : null);
      let pres = {};
      ch.on('broadcast', { event: 'nx' }, (m) => h.onMsg && h.onMsg({ data: m.payload && m.payload.d, peer: m.payload && m.payload.p, by: m.payload && m.payload.u }));
      ch.on('presence', { event: 'sync' }, () => {
        const st = ch.presenceState(), list = [];
        for (const [k, arr] of Object.entries(st)) { const p = arr[arr.length - 1] || {}; list.push({ peer: k, by: k.split(':')[0], presence: p.s || {}, me: k === ch.params.config.presence.key, live: true, updatedAt: p.t || Date.now() }); }
        h.onPeers && h.onPeers(list);
      });
      ch.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: 'code=eq.' + code }, (ev) => h.onDoc && h.onDoc({ exists: true, data: toDoc(ev.new), fromCache: false }));
      // los borrados no admiten filtro en Realtime: se escucha la tabla y se compara el código
      ch.on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'rooms' }, (ev) => { if (ev.old && ev.old.code === code && h.onDoc) h.onDoc({ exists: false, data: null, fromCache: false }); });
      ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_messages', filter: 'room=eq.' + code }, (ev) => h.onChat && h.onChat({ id: ev.new.id, by: ev.new.user_id, nm: ev.new.name, text: ev.new.body, at: Date.parse(ev.new.created_at) }));
      await new Promise((res, rej) => ch.subscribe((s) => { if (s === 'SUBSCRIBED') res(); else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { h.onConn && h.onConn(false); rej(new Error(s)); } }));
      const { data } = await SB.c.from('rooms').select('*').eq('code', code).maybeSingle();
      h.onDoc && h.onDoc({ exists: !!data, data: toDoc(data), fromCache: false });
      const { data: hist } = await SB.c.from('room_messages').select('*').eq('room', code).order('created_at', { ascending: false }).limit(30);
      (hist || []).reverse().forEach((r) => h.onChat && h.onChat({ id: r.id, by: r.user_id, nm: r.name, text: r.body, at: Date.parse(r.created_at) }));
      const key = ch.params.config.presence.key;
      return {
        code, me: B.uid, supa: true,
        emit: (d) => ch.send({ type: 'broadcast', event: 'nx', payload: { d, p: key, u: B.uid } }),
        presence: (p) => { pres = p; return ch.track({ s: p, t: Date.now() }); },
        update: async (patch) => {
          const row = {};
          if ('state' in patch) row.state = patch.state; if ('rev' in patch) row.rev = patch.rev; if ('cfg' in patch) row.cfg = patch.cfg;
          if ('startAt' in patch) row.start_at = patch.startAt ? new Date(patch.startAt).toISOString() : null;
          if ('results' in patch && Object.keys(patch.results).length === 0) row.results = {};
          if (Object.keys(row).length) { const { error } = await SB.c.from('rooms').update(row).eq('code', code); if (error) throw error; }
        },
        set: async (doc) => { const { error } = await SB.c.from('rooms').update({ kind: doc.kind, cfg: doc.cfg, state: doc.state, rev: doc.rev | 0, start_at: null, results: {} }).eq('code', code); if (error) throw error; },
        chat: async (text) => { const { error } = await SB.c.from('room_messages').insert({ room: code, body: text, name: (NX.profile.get().name || '').slice(0, 24) }); if (error) throw error; },
        leave: async () => { try { await ch.untrack(); } catch (e) {} try { await SB.c.removeChannel(ch); } catch (e) {} },
      };
    },
    // solo el anfitrión puede borrarla (lo impone la política de la base de datos); los mensajes caen en cascada
    async deleteRoom(code) { const { data, error } = await SB.c.from('rooms').delete().eq('code', code).eq('host', B.uid).select('code'); if (error) throw error; return !!(data && data.length); },
    async listRooms() { const { data } = await SB.c.from('rooms').select('code,kind,cfg,created_at,host').gt('created_at', new Date(Date.now() - 3 * 3600e3).toISOString()).order('created_at', { ascending: false }).limit(30); return (data || []).map((r) => ({ code: r.code, kind: r.kind, cfg: r.cfg, at: Date.parse(r.created_at), host: r.host })); },
    async report(r) { const { error } = await SB.c.from('reports').insert({ target: r.target || null, room: r.room || null, body: String(r.text || '').slice(0, 300), reason: r.reason || 'chat' }); return !error; },
    async follow(uid, on) { if (on) await SB.c.from('friendships').upsert({ user_id: B.uid, friend_id: uid }); else await SB.c.from('friendships').delete().eq('user_id', B.uid).eq('friend_id', uid); },
    async follows() { const { data } = await SB.c.from('friendships').select('user_id,friend_id').or(`user_id.eq.${B.uid},friend_id.eq.${B.uid}`); return data || []; },
    async invite(to, room) { await SB.c.from('invites').insert({ to_id: to, room: room.code, kind: room.kind }); },
    async inbox() { const { data } = await SB.c.from('invites').select('*').eq('to_id', B.uid).gt('created_at', new Date(Date.now() - 3600e3).toISOString()).order('created_at', { ascending: false }); return (data || []).map((r) => ({ from: r.from_id, code: r.room, kind: r.kind, at: Date.parse(r.created_at), id: r.id })); },
    async history() { const { data } = await SB.c.from('runs').select('*').eq('user_id', B.uid).not('finished_at', 'is', null).order('finished_at', { ascending: false }).limit(50); return data || []; },
    async signInEmail(email) { const { error } = await SB.c.auth.updateUser({ email }); if (error) { const r = await SB.c.auth.signInWithOtp({ email }); if (r.error) throw r.error; } },
    async signOut() { await SB.c.auth.signOut(); location.reload(); },
  };

  /* =================================== interfaz común =================================== */
  let A = null;
  // Login con Google aunque la cuenta de invitado no esté disponible (cliente de Supabase ya cargado).
  B.signInGoogle = () => (SB.c ? SB.signInGoogle() : Promise.reject(new Error('Supabase no está configurado')));
  B.init = async function () {
    const cfg = window.NEXO_CONFIG || {};
    try {
      if (cfg.supabaseUrl && cfg.supabaseKey && !window.claude) { B.kind = 'supabase'; A = SB; await SB.init(cfg); }
      else if (window.claude && typeof window.claude.use === 'function') { B.kind = 'platform'; A = PF; await PF.init(); }
      else { B.kind = 'local'; B.status = { auth: 'no', db: 'no', room: 'no' }; }
    } catch (e) {
      console.warn('nexo backend', e); B.error = String(e && e.message || e);
      if (B.error === 'redirect') return B.kind;
      B.kind = 'local'; A = null; B.status = { auth: 'no', db: 'no', room: 'no' };
    }
    fire();
    if (A) syncProfile();
    return B.kind;
  };
  const need = (f) => (...a) => (A && A[f] ? A[f](...a) : Promise.resolve(null));
  for (const f of ['names', 'setCard', 'getCards', 'board', 'createRoom', 'joinRoom', 'report', 'invite', 'inbox', 'signInEmail', 'signOut', 'listRooms', 'deleteRoom', 'dailyBoard']) B[f] = need(f);
  B.names = async (ids) => (A ? A.names(ids) : {});
  B.startRun = async (cfg) => { try { return A ? await A.startRun(cfg) : { id: 'l' + Date.now(), local: true }; } catch (e) { return { id: 'l' + Date.now(), local: true, err: String(e.message || e) }; } };
  B.finishRun = async (run, stats) => { if (!A || !run || run.local) return { verified: false }; try { return await A.finishRun(run, stats); } catch (e) { return { verified: false }; } };
  B.submitScore = async (run) => { if (!A || !B.uid) return { ok: false }; try { return await A.submitScore(run); } catch (e) { return { ok: false }; } };
  B.history = async () => (A && A.history ? A.history() : null);

  /* amigos: en Supabase tabla friendships; en la plataforma, la lista de seguidos va en la tarjeta pública */
  B.friends = async function () {
    if (!A || !B.uid) return null;
    if (B.kind === 'supabase') {
      const rows = await SB.follows(), mine = new Set(), them = new Set();
      rows.forEach((r) => (r.user_id === B.uid ? mine.add(r.friend_id) : them.add(r.user_id)));
      return { friends: [...mine].filter((x) => them.has(x)), sent: [...mine].filter((x) => !them.has(x)), received: [...them].filter((x) => !mine.has(x)) };
    }
    const all = await PF.getCards(null), me = (all[B.uid] && all[B.uid].follows) || [];
    const them = Object.entries(all).filter(([id, c]) => id !== B.uid && (c.follows || []).includes(B.uid)).map(([id]) => id);
    return { friends: me.filter((x) => them.includes(x)), sent: me.filter((x) => !them.includes(x)), received: them.filter((x) => !me.includes(x)), all };
  };
  B.follow = async function (uid, on = true) {
    if (!A || !B.uid || uid === B.uid) return false;
    if (B.kind === 'supabase') { await SB.follow(uid, on); return true; }
    const cur = (await PF.getCards([B.uid]))[B.uid] || {};
    const f = new Set(cur.follows || []); on ? f.add(uid) : f.delete(uid);
    await PF.setCard({ follows: [...f].slice(0, 200) }); return true;
  };

  /* ---------- sincronización del perfil entre dispositivos ---------- */
  let ready = false, writing = false, again = false;
  async function syncProfile() {
    if (!B.uid) return;
    try {
      const remote = await A.pullProfile(), local = NX.profile.get();
      // Si este navegador guardaba el progreso de otra cuenta (p. ej. un invitado) y entras en una cuenta que ya tiene
      // progreso en la nube, manda la nube: así nunca se pisa tu partida buena con una de invitado recién empezada.
      let owner = null; try { owner = localStorage.getItem('nexo_owner'); } catch (e) {}
      const other = owner && owner !== B.uid;
      if (remote && remote.p && (other || (remote.updatedAt || 0) > (local.updatedAt || 0))) NX.profile.replace(JSON.parse(JSON.stringify(remote.p)));
      try { localStorage.setItem('nexo_owner', B.uid); } catch (e) {}
      ready = true; B.status.sync = 'ok'; fire();
      NX.profile.on(NX.debounce(push, 3000));
      if (!remote || (!other && (remote.updatedAt || 0) < (local.updatedAt || 0))) push();
      pushCard();
    } catch (e) { B.status.sync = 'no'; fire(); }
  }
  B.flush = () => push();
  async function push() {
    if (!ready) return;
    if (writing) { again = true; return; }
    writing = true;
    try { const p = NX.profile.get(); await A.pushProfile(JSON.parse(JSON.stringify(p))); } catch (e) {}
    writing = false;
    if (again) { again = false; push(); }
  }
  /* tarjeta pública: lo que otros jugadores ven de ti */
  async function pushCard() {
    if (!A || !B.uid) return;
    const P = NX.profile.get(), li = NX.profile.levelInfo();
    const dly = Object.values(P.daily || {}).map((d) => d && d.ms).filter((x) => x > 0), pass = NX.profile.pass();
    const card = { name: (P.name || '').slice(0, 24), lvl: li.L, title: P.equip.title, skin: P.equip.skin, frame: P.equip.frame, aura: P.equip.aura, done: P.stats.completed, cards: Object.keys(P.cards).length, worlds: NX.WORLDS.filter((w) => (P.campaign[w.id] || {}).restored).length,
      show: (P.showcase || []).filter((id) => P.cards[id]).slice(0, 3),
      // galería pública: tal como la has colgado, sala por sala (4 ganchos; 0 = gancho vacío), hasta 15 salas: [carta, piezas máx., mejor tiempo, día]
      ...(() => { const sp = NX.profile.space(), ent = (id) => { const r = P.cards[id], best = Math.min(...Object.values(r.best || {}), Infinity); return [id, Math.max(0, ...(r.diffs || [])), best < Infinity ? best : 0, new Date(r.restored).toISOString().slice(0, 10)]; };
        const rooms = sp.rooms.filter((r) => r.s.some(Boolean)); return { gal: rooms.flatMap((r) => r.s.map((id) => (id ? ent(id) : 0))).slice(0, 60), galR: rooms.map((r, i) => r.n || '').slice(0, 15) }; })(),
      galN: NX.catalog.cards.filter((c) => P.cards[c.id] && P.cards[c.id].restored).length, survBest: (P.surv && P.surv.best) || 0, dailyBest: dly.length ? Math.min(...dly) : 0, streak: (P.streak && P.streak.best) || 0, pass: pass.lv, season: pass.s, museum: Object.keys(P.museum || {}).length, links: P.stats.links || 0 };
    try { await A.setCard(card); } catch (e) {}
  }
  B.pushCard = NX.debounce(pushCard, 4000);
})();
