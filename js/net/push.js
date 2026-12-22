/* NEXO · avisos push (invitaciones, desafío diario y fin de evento).
   La clave pública VAPID la da la Edge Function «push»; la privada nunca sale del servidor.
   Solo funciona en la web publicada (https, ventana principal) con sesión en Supabase; en iPhone, con el juego instalado. */
(() => {
  const P = (NX.push = {});
  const FN = () => (window.NEXO_CONFIG && window.NEXO_CONFIG.supabaseUrl ? window.NEXO_CONFIG.supabaseUrl + '/functions/v1/push' : null);
  const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };
  const enc = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  // ¿se pueden pedir avisos aquí?
  P.supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:' && window.top === window && !!FN();
  P.iosNeedsInstall = () => (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
  P.state = async function () {
    if (!P.supported()) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && (await reg.pushManager.getSubscription());
    return sub ? 'on' : 'off';
  };
  P.prefs = () => Object.assign({ daily: true, invites: true, event: true }, NX.profile.get().settings.push || {});
  async function save(sub) {
    const c = NX.backend.sb(); if (!c) throw new Error('auth');
    const j = sub.toJSON();
    const { error } = await c.from('push_subs').upsert({ endpoint: j.endpoint, user_id: NX.backend.uid, p256dh: j.keys.p256dh, auth: j.keys.auth, prefs: P.prefs(), lang: NX.i18n.lang === 'en' ? 'en' : 'es', tz: Intl.DateTimeFormat().resolvedOptions().timeZone || null });
    if (error) throw error;
  }
  P.enable = async function () {
    if (!P.supported()) throw new Error('unsupported');
    if (!NX.backend.sb()) throw new Error('auth');
    const perm = await Notification.requestPermission(); if (perm !== 'granted') throw new Error('denied');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) { const { key } = await (await fetch(FN())).json(); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }); }
    await save(sub); NX.log && NX.log.event('push_on');
    return true;
  };
  P.disable = async function () {
    const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && (await reg.pushManager.getSubscription());
    if (!sub) return;
    const c = NX.backend.sb(); if (c) await c.from('push_subs').delete().eq('endpoint', sub.endpoint);
    await sub.unsubscribe();
  };
  P.setPref = async function (k, v) {
    const s = NX.profile.get().settings; s.push = Object.assign(P.prefs(), { [k]: !!v }); NX.profile.save();
    const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && (await reg.pushManager.getSubscription());
    if (sub) await save(sub).catch(() => {});
  };
  P.test = async function () { const c = NX.backend.sb(); if (!c) throw new Error('auth'); const { data, error } = await c.functions.invoke('push', { body: { test: true } }); if (error) throw error; return data; };
  // al cambiar de idioma o de zona horaria, la suscripción se pone al día sola
  P.refresh = async function () { try { if ((await P.state()) !== 'on' || !NX.backend.sb()) return; const reg = await navigator.serviceWorker.getRegistration(); await save(await reg.pushManager.getSubscription()); } catch (e) {} };
  P.errText = (e) => {
    const m = String((e && e.message) || e);
    if (m === 'auth') return NX.L({ es: 'Para recibir avisos tienes que estar conectado al servidor del juego.', en: 'You need to be connected to the game server to get notifications.' });
    if (m === 'denied') return NX.L({ es: 'El navegador tiene los avisos bloqueados para este sitio. Actívalos en los ajustes del navegador.', en: 'Your browser is blocking notifications for this site. Allow them in the browser settings.' });
    if (m === 'unsupported') return P.iosNeedsInstall() ? NX.L({ es: 'En iPhone, primero instala el juego: Compartir → «Añadir a pantalla de inicio».', en: 'On iPhone, install the game first: Share → “Add to Home Screen”.' }) : NX.L({ es: 'Este navegador no admite avisos.', en: 'This browser does not support notifications.' });
    return NX.L({ es: 'No se pudieron activar los avisos.', en: 'Could not turn notifications on.' });
  };
})();
