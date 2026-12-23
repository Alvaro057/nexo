'use strict';
/* NEXO · arranque */
(async function () {
  const { $ } = NX;
  const P = NX.profile.get();
  NX.i18n.set(P.settings.lang || NX.i18n.lang);
  NX.brand.installCSS();
  NX.screens.applySettings();
  // iconos del HUD
  const ic = { gRef: 'ref', gGhost: 'ghost', gHint: 'hint', gSort: 'sort', gRot: 'rotate', gFit: 'fit', gZin: 'zin', gZout: 'zout', gSnd: 'sound', gFull: 'full', gHelp: 'help' };
  for (const [id, n] of Object.entries(ic)) { const b = $('#' + id); b.innerHTML = NX.brand.icon(n); const k = { gRef: 'game.ref', gGhost: 'game.ghost', gHint: 'game.hint', gSort: 'game.sort', gRot: 'game.rotate', gFit: 'game.fit', gZin: 'game.zin', gZout: 'game.zout', gSnd: 'game.sound', gFull: 'game.full', gHelp: 'game.help' }[id]; b.title = NX.t(k); b.setAttribute('aria-label', NX.t(k)); }
  $('#trayToggle').textContent = NX.t('tray.fold') + ' ▾';
  // primera interacción: desbloquea el audio (los navegadores lo exigen)
  const unlock = () => { NX.audio.unlock(); const c = NX.audio.current(); if (!c.music && NX.ui.cur) { const d = NX.ui.screens[NX.ui.cur]; if (d && d.music) NX.audio.music(typeof d.music === 'function' ? d.music() : d.music); } };
  // iOS exige que el audio se active en un toque completo (touchend/click), no al apoyar el dedo
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) window.addEventListener(ev, unlock, { once: true });
  $('#chatForm').onsubmit = (e) => { e.preventDefault(); const i = $('#chatIn'); if (i.value.trim()) NX.mp.sendChat(i.value); i.value = ''; };

  await NX.catalog.load();
  NX.profile.syncCampaignCards(); NX.profile.starter();
  { const P = NX.profile.get(); let n = 0; for (const id of Object.keys(P.cards)) if (!NX.catalog.byId.has(id)) { delete P.cards[id]; n++; } if (n) NX.profile.save(); } // cartas retiradas del catálogo
  NX.profile.unlockCheck();
  NX.game.init();
  NX.backend.init().then(() => {
    const B = NX.backend, L = (o) => o[NX.i18n.lang] || o.es;
    if (B.authError) setTimeout(() => NX.ui.toast(L({ es: 'No se pudo entrar con Google: ', en: 'Google sign-in failed: ' }) + B.authError), 1200);
    else if (B.kind === 'supabase' && !B.anonymous && sessionStorage.getItem('nexo_hi') !== B.uid) {
      try { sessionStorage.setItem('nexo_hi', B.uid); } catch (e) {}
      setTimeout(() => NX.ui.toast(L({ es: 'Sesión iniciada: ', en: 'Signed in: ' }) + (B.account || B.email)), 1200);
    }
    if (NX.ui.cur === 'menu') NX.ui.go('menu', null, { instant: true, noHash: true }); else NX.shell.renderHud(); });

  NX.shell.initBg();
  await NX.ui.go('title', null, { instant: true, noHash: true });
  const boot = $('#boot'); boot.style.opacity = 0; setTimeout(() => boot.remove(), 600);
  window.NEXO_READY = true;
  // enlace de invitación (#sala=código): entra directo a la sala
  { const m = /[#&]sala=([a-z0-9]{4,8})/i.exec(location.hash); if (m) { try { history.replaceState(null, '', location.pathname); } catch (e) {} setTimeout(async () => { await NX.ui.go('menu', null, { instant: true }); const P = NX.profile.get(); if (!P.name && NX.screens.askName) await NX.screens.askName(); NX.mp.join(m[1]); }, 400); } }
  // Safari (iPad/iPhone): el gesto de pellizcar no debe ampliar la página entera; el tablero y el mapa ya hacen su propio zoom
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  // pulsar un aviso: #desafios abre Desafíos; #sala=código entra en la sala
  const navTo = async (h) => {
    const m = /sala=([a-z0-9]{4,8})/i.exec(h || '');
    if (m) { if (NX.game.active) return NX.ui.toast(NX.L({ es: 'Termina o sal de la partida para entrar en la sala ' + m[1] + '.', en: 'Finish or leave the game to join room ' + m[1] + '.' })); await NX.ui.go('menu', null, { instant: true }); return NX.mp.join(m[1]); }
    if (/desafios/.test(h || '') && !NX.game.active) NX.ui.go('chal');
  };
  if (/desafios/.test(location.hash)) { try { history.replaceState(null, '', location.pathname); } catch (e) {} setTimeout(() => navTo('#desafios'), 500); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && typeof e.data.nexoNav === 'string') navTo(e.data.nexoNav); });
  setTimeout(() => NX.push && NX.push.refresh(), 4000);
  NX.log && NX.log.event('open', { inst: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, lang: NX.i18n.lang });
  // app instalable: service worker (solo en la web publicada, no dentro de claude.ai ni en un marco)
  try {
    const top = window.top === window;
    if ('serviceWorker' in navigator && location.protocol === 'https:' && top && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
  } catch (e) {}
  // iPad con Safari se presenta como un Mac: se reconoce por la pantalla táctil
  NX.isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  NX.install = { prompt: null, ios: NX.isIOS, standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); NX.install.prompt = e; if (NX.ui.cur === 'menu') NX.ui.go('menu', null, { instant: true }); });
  addEventListener('appinstalled', () => { NX.install.prompt = null; NX.install.standalone = true; NX.ui.toast(NX.L({ es: 'NEXO instalado. Ya lo tienes en tu pantalla de inicio.', en: 'NEXO installed. It is on your home screen now.' }), 'gold'); });
})().catch((e) => { console.error(e); const b = document.getElementById('boot'); if (b) b.textContent = 'Error: ' + e.message; });
