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
  window.addEventListener('pointerdown', unlock, { once: true }); window.addEventListener('keydown', unlock, { once: true });
  $('#chatForm').onsubmit = (e) => { e.preventDefault(); const i = $('#chatIn'); if (i.value.trim()) NX.mp.sendChat(i.value); i.value = ''; };

  await NX.catalog.load();
  NX.profile.unlockCheck();
  NX.game.init();
  NX.backend.init().then(() => { if (NX.ui.cur === 'menu') NX.ui.go('menu', null, { instant: true, noHash: true }); });

  const h = (location.hash || '').slice(1), ok = ['menu', 'map', 'free', 'album', 'packs', 'museum', 'custom', 'chal', 'multi'];
  await NX.ui.go(ok.includes(h) ? h : 'menu', null, { instant: true });
  const boot = $('#boot'); boot.style.opacity = 0; setTimeout(() => boot.remove(), 600);
  window.NEXO_READY = true;
})().catch((e) => { console.error(e); const b = document.getElementById('boot'); if (b) b.textContent = 'Error: ' + e.message; });
