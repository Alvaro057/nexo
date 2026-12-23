'use strict';
/* NEXO · cinemáticas (paneles con imágenes reales en movimiento lento, letterbox y texto mecanografiado)
   y diálogos con retrato del personaje. Todo se puede saltar. */
(function () {
  const { $ } = NX;
  const S = (NX.story = {});
  const PRO_IMG = ['a:cine-prologo-1.jpg', 'a:cine-prologo-2.jpg', 'a:cine-prologo-3.jpg', 'a:cine-prologo-4.jpg'];
  const EPI_IMG = ['a:cine-final-1.jpg', 'a:cine-final-2.jpg', 'a:cine-final-3.jpg', 'a:cine-final-4.jpg'];
  S.prologue = () => S.cine(NX.PROLOGUE.map((p, i) => ({ ref: PRO_IMG[i], t: p.t })), { music: 'prologo' });
  S.epilogue = () => S.cine(NX.EPILOGUE.map((p, i) => ({ ref: EPI_IMG[i], t: p.t })), { music: 'epilogo' });
  S.worldIntro = (w) => S.cine([{ ref: NX.catalog.HERO[w.id], t: w.intro }], { music: 'cine:' + w.music });
  S.worldOutro = (w) => S.cine([{ ref: NX.catalog.HERO[w.id], t: w.outro, gold: true }], { music: 'cine:' + w.music });

  let cur = null;
  S.cine = function (panels, opts = {}) {
    return new Promise(async (resolve) => {
      const el = $('#cine'), cv = $('#cineCv'), txt = $('#cineText');
      el.classList.add('on');
      const prevMusic = NX.audio.current().music;
      if (opts.music) NX.audio.music(opts.music);
      const reduced = NX.profile.get().settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
      let i = 0, stop = false, typing = null, raf = 0, img = null, t0 = 0;
      const me = (cur = {});
      const finish = () => { if (stop) return; stop = true; cancelAnimationFrame(raf); clearInterval(typing); el.classList.remove('on'); window.removeEventListener('keydown', key); cur = null; if (opts.music && prevMusic && NX.audio.current().music === opts.music) NX.audio.music(prevMusic); setTimeout(resolve, 350); };
      const key = (e) => { if (e.key === 'Escape') finish(); else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); next(); } };
      window.addEventListener('keydown', key);
      $('#cineSkip').textContent = NX.t('skip'); $('#cineSkip').onclick = finish;
      $('#cineNext').textContent = NX.t('next') + ' ▸';
      el.onclick = (e) => { if (e.target.id !== 'cineSkip') next(); };
      async function show() {
        const p = panels[i];
        cv.width = Math.round(innerWidth * Math.min(1.5, devicePixelRatio || 1)); cv.height = Math.round(innerHeight * Math.min(1.5, devicePixelRatio || 1));
        try { img = await NX.catalog.image(NX.catalog.ref(p.ref)); } catch (e) { img = null; }
        if (stop || cur !== me) return;
        t0 = performance.now();
        const full = NX.L(p.t); let n = 0; txt.textContent = ''; txt.style.color = p.gold ? 'var(--goldhi)' : '';
        clearInterval(typing);
        typing = setInterval(() => { n += 2; txt.textContent = full.slice(0, n); if (n >= full.length) { clearInterval(typing); typing = null; } }, 28);
        txt.dataset.full = full;
        draw();
      }
      function draw() {
        if (stop) return;
        const c = cv.getContext('2d'), W = cv.width, H = cv.height, k = Math.min(1, (performance.now() - t0) / 9000);
        c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
        if (img) {
          const z = reduced ? 1.04 : 1.04 + k * 0.1, sc = Math.max(W / img.naturalWidth, H / img.naturalHeight) * z;
          const dx = reduced ? 0 : (i % 2 ? -1 : 1) * k * W * 0.03;
          c.globalAlpha = Math.min(1, (performance.now() - t0) / 900);
          c.drawImage(img, (W - img.naturalWidth * sc) / 2 + dx, (H - img.naturalHeight * sc) / 2, img.naturalWidth * sc, img.naturalHeight * sc);
          c.globalAlpha = 1;
          const g = c.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        }
        raf = requestAnimationFrame(draw);
      }
      function next() {
        if (typing) { clearInterval(typing); typing = null; txt.textContent = txt.dataset.full; return; }
        NX.audio.play('page');
        i++; if (i >= panels.length) return finish();
        show();
      }
      show();
    });
  };

  /* ---------- diálogos ----------
     Estilo de juego narrativo: el personaje que habla aparece de cuerpo medio desde el borde inferior de la
     pantalla (su corte queda oculto tras el cuadro de texto), los demás de la escena se quedan en penumbra,
     y el texto se escribe letra a letra en un cuadro ancho con su nombre en una placa. */
  const PJ_OK = (id) => NX.brand.PJ && NX.brand.PJ.includes(id);
  let closeCur = null;
  S.closeDialogue = () => { if (closeCur) closeCur(); };
  S.dialogue = function (lines) {
    return new Promise((resolve) => {
      if (!lines || !lines.length) return resolve();
      const el = $('#dlg'); let i = 0, typing = null;
      const L = NX.L, esc = NX.esc;
      const cast = [...new Set(lines.map((l) => l[0]))].filter((id) => PJ_OK(id));
      const others = cast.filter((id) => id !== 'vesper'), side = (id) => (id === 'vesper' ? 'r' : others.indexOf(id) % 2 === 0 ? 'l' : 'r');
      const reduced = NX.profile.get().settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.className = 'vn' + (reduced ? ' rm' : '');
      el.innerHTML = `<div class="vn-dim"></div>${cast.map((id) => `<div class="vn-pj ${side(id)}" data-pj="${id}"><img src="assets/art/pj-${id}.webp" alt="" draggable="false"></div>`).join('')}
        <div class="vn-box"><div class="vn-name"><b></b><span></span></div><p></p><span class="vn-more">▸</span><span class="vn-count"></span><button class="btn sm vn-skip" data-skip>${NX.t('skip')}</button></div>`;
      const box = el.querySelector('.vn-box'), p = box.querySelector('p');
      const done = () => { closeCur = null; clearInterval(typing); el.classList.remove('on'); window.removeEventListener('keydown', key); el.onclick = null; setTimeout(() => { if (!el.classList.contains('on')) el.innerHTML = ''; resolve(); }, 320); };
      const key = (e) => { if (e.key === 'Escape') done(); else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); adv(); } };
      function show() {
        const [who, text] = lines[i], ch = NX.CHARS[who] || { name: { es: who, en: who }, role: { es: '', en: '' }, p: {} };
        el.querySelectorAll('.vn-pj').forEach((x) => x.classList.toggle('talk', x.dataset.pj === who));
        el.querySelectorAll('.vn-pj').forEach((x) => { if (x.dataset.pj === who) x.classList.add('seen'); });
        const acc = (ch.p && ch.p.accent) || '#d4b072';
        box.style.setProperty('--acc', acc);
        box.classList.toggle('r', side(who) === 'r');
        box.classList.toggle('noface', !PJ_OK(who));
        box.querySelector('.vn-name b').textContent = L(ch.name);
        box.querySelector('.vn-name span').textContent = L(ch.role || '');
        box.querySelector('.vn-count').textContent = lines.length > 1 ? `${i + 1}/${lines.length}` : '';
        box.classList.remove('tick'); void box.offsetWidth; box.classList.add('tick');
        const full = L(text); let n = 0; p.dataset.full = full; p.textContent = '';
        clearInterval(typing);
        if (reduced) { p.textContent = full; typing = null; }
        else typing = setInterval(() => { n += 2; p.textContent = full.slice(0, n); if (n >= full.length) { clearInterval(typing); typing = null; } }, 20);
      }
      function adv() {
        if (typing) { clearInterval(typing); typing = null; p.textContent = p.dataset.full; return; }
        i++; if (i >= lines.length) return done();
        NX.audio.play('ui'); show();
      }
      el.querySelector('[data-skip]').onclick = (e) => { e.stopPropagation(); done(); };
      el.onclick = adv; window.addEventListener('keydown', key); closeCur = done;
      show();
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    });
  };
})();
