/* NEXO · registro de errores y de uso (tabla client_log de Supabase).
   Solo se apunta lo necesario para arreglar fallos y ver dónde se atasca la gente: nombre del evento, mundo,
   tamaño del puzle… Nunca contraseñas, correos ni textos del chat. Cada jugador solo puede escribir sus filas, no leerlas. */
(() => {
  const G = (NX.log = {});
  const VER = (document.querySelector('meta[name="nexo-ver"]') || {}).content || 'web';
  const q = []; let timer = 0, sent = 0;
  const seen = new Map(); // el mismo error, una vez por minuto
  function flush() {
    timer = 0;
    const c = NX.backend && NX.backend.sb && NX.backend.sb(); if (!c || !q.length) return;
    const rows = q.splice(0, 20).map((r) => ({ ...r, user_id: NX.backend.uid, ver: VER, ua: navigator.userAgent.slice(0, 200) }));
    c.from('client_log').insert(rows).then(() => {}, () => {});
    if (q.length) timer = setTimeout(flush, 4000);
  }
  function push(kind, name, data) {
    if (sent > 300) return; // tope por sesión
    if (NX.profile && NX.profile.get().settings.telemetry === false) return; // el jugador lo ha desactivado en Ajustes
    if (navigator.webdriver) return; // las pruebas automáticas no ensucian el registro
    sent++; q.push({ kind, name: String(name).slice(0, 60), data: data || {} });
    if (!timer) timer = setTimeout(flush, 3000);
  }
  G.event = (name, data) => { try { push('event', name, data); } catch (e) {} };
  G.error = (name, err, extra) => {
    try {
      const msg = String((err && (err.message || err.reason)) || err || '').slice(0, 300);
      const k = name + msg; const now = Date.now(); if (now - (seen.get(k) || 0) < 60000) return; seen.set(k, now);
      const stack = String((err && err.stack) || '').split('\n').slice(0, 6).join('\n').slice(0, 900);
      push('error', name, { msg, stack, screen: NX.ui && NX.ui.cur, playing: !!(NX.game && NX.game.active), ...(extra || {}) });
    } catch (e) {}
  };
  addEventListener('error', (e) => { if (e && e.message && !/^Script error/.test(e.message)) G.error('js', e.error || e.message, { src: String(e.filename || '').split('/').pop(), line: e.lineno }); });
  addEventListener('unhandledrejection', (e) => G.error('promise', e.reason));
  addEventListener('pagehide', flush);
})();
