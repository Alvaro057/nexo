'use strict';
/* NEXO · escenas propias de cada mundo del multiverso y de los eventos de temporada.
   Se registran en NX.art.GEN y se pintan con NX.art.scene(id, semilla, ancho, alto). */
(function () {
  const { R = NX.range, pick } = { R: NX.range, pick: NX.pick };
  const { mix, lg, rg, glow, ridge, pine, puffCloud, stars, ellipse, reflect, ripples, tower, glyph, star8 } = NX.art.h;
  const TAU = Math.PI * 2;
  const G = NX.art.GEN;

  /* El Santuario del Nexo: sala de arcos con un portal anillado y fragmentos flotando */
  G.sanctuary = function (ctx, W, H, r, n) {
    const S = Math.min(W, H), cx = W * R(r, 0.42, 0.58), cy = H * 0.5;
    ctx.fillStyle = rg(ctx, cx, cy, 0, Math.hypot(W, H) * 0.7, ['#2a4a6a', '#152238', '#07080f']); ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) {
      const d = 1 - i * 0.16, aw = W * 0.5 * d, ah = H * 0.86 * d;
      ctx.strokeStyle = mix('#3c4f7a', '#0c0f1c', i / 5); ctx.lineWidth = S * 0.05 * d;
      ctx.beginPath(); ctx.moveTo(cx - aw / 2, H); ctx.lineTo(cx - aw / 2, H - ah + aw / 2); ctx.arc(cx, H - ah + aw / 2, aw / 2, Math.PI, 0); ctx.lineTo(cx + aw / 2, H); ctx.stroke();
    }
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const x = cx + side * W * (0.3 + k * 0.12), w = S * 0.06;
        ctx.fillStyle = lg(ctx, x - w, 0, x + w, 0, ['#1a1f33', '#3a4466', '#141826']); ctx.fillRect(x - w / 2, H * 0.1, w, H);
        ctx.fillStyle = '#b8964e'; ctx.fillRect(x - w * 0.6, H * 0.1, w * 1.2, S * 0.012); ctx.fillRect(x - w * 0.6, H * 0.82, w * 1.2, S * 0.012);
        glow(ctx, x, H * 0.45, S * 0.06, '#ffb35a', 0.6);
      }
    }
    const pr = S * 0.26;
    glow(ctx, cx, cy, pr * 2.4, '#7a5cff', 0.35);
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = rg(ctx, 0, 0, 0, pr, ['#ffffff', '#9ff7ef', '#3a6aff', '#2a1a5a']); ctx.beginPath(); ctx.arc(0, 0, pr, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 9; k++) { ctx.strokeStyle = `hsla(${180 + k * 14},90%,70%,${0.18 + k * 0.03})`; ctx.lineWidth = S * 0.004; ctx.beginPath(); ctx.arc(0, 0, pr * (0.2 + k * 0.09), k, k + 4.2); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#ff9a5a'; ctx.lineWidth = S * 0.018; ctx.beginPath(); ctx.arc(0, 0, pr * 1.04, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#d4b072'; ctx.lineWidth = S * 0.03; ctx.beginPath(); ctx.arc(0, 0, pr * 1.13, 0, TAU); ctx.stroke();
    for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; ctx.fillStyle = '#5a4520'; ctx.fillRect(Math.cos(a) * pr * 1.13 - S * 0.006, Math.sin(a) * pr * 1.13 - S * 0.006, S * 0.012, S * 0.012); }
    ctx.restore();
    ctx.fillStyle = lg(ctx, 0, H * 0.78, 0, H, ['#1c2236', '#0a0c14']); ctx.fillRect(0, H * 0.8, W, H);
    for (let k = 0; k < 6; k++) { const y = H * 0.8 + k * k * H * 0.006; ctx.strokeStyle = 'rgba(255,200,140,.08)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,170,90,.35)'; ctx.fillRect(cx - pr * 1.2, H * 0.8, pr * 2.4, S * 0.006);
    glow(ctx, cx, H * 0.82, pr * 1.4, '#ff9a5a', 0.3);
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = r() * H * 0.75, s = S * R(r, 0.015, 0.04);
      ctx.save(); ctx.translate(x, y); ctx.rotate(r() * TAU);
      ctx.fillStyle = `hsla(${R(r, 170, 290)},70%,${R(r, 55, 75)}%,.85)`; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.6, 0); ctx.lineTo(0, s * 1.2); ctx.lineTo(-s * 0.5, 0); ctx.fill();
      ctx.restore();
    }
  };

  /* Frostheim: picos helados, aurora y estatuas congeladas */
  G.frost = function (ctx, W, H, r, n) {
    const S = Math.min(W, H), hy = H * R(r, 0.62, 0.7);
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#050b1c', '#0e2346', '#1f4a6a', '#5d8aa8']); ctx.fillRect(0, 0, W, H);
    stars(ctx, r, W, H, (W * H) / 700, hy * 0.7, S / 900);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 3; b++) {
      const y0 = H * R(r, 0.12, 0.35), hue = pick(r, [140, 160, 280, 190]);
      for (let x = 0; x < W; x += S * 0.006) {
        const y = y0 + Math.sin(x / W * 5 + b * 2) * H * 0.06 + (n(x / W * 3, b) - 0.5) * H * 0.08, h = H * R(r, 0.08, 0.22);
        ctx.fillStyle = lg(ctx, 0, y - h, 0, y + h * 0.2, [`hsla(${hue + 40},90%,70%,0)`, `hsla(${hue},90%,62%,0.09)`, `hsla(${hue},90%,60%,0)`]);
        ctx.fillRect(x, y - h, S * 0.008, h * 1.2);
      }
    }
    ctx.restore();
    for (let i = 0; i < 4; i++) ridge(ctx, W, hy + 2, n, { y: hy - H * (0.02 + i * 0.01) + i * H * 0.04, amp: H * (0.42 - i * 0.07), freq: 1.8 + i, off: i * 9 + r() * 30, sharp: true, color: mix('#a9c6dc', '#1a2c44', i / 3) });
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 400; i++) { const x = r() * W, y = hy - r() * H * 0.35; ctx.fillRect(x, y, S * 0.01, S * 0.002); }
    ctx.fillStyle = lg(ctx, 0, hy, 0, H, ['#cfe3f2', '#7fa3c0', '#3a5a78']); ctx.fillRect(0, hy, W, H - hy);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = S * 0.002;
    for (let i = 0; i < 40; i++) { const x = r() * W, y = hy + r() * (H - hy); ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 4; k++) ctx.lineTo(x + R(r, -1, 1) * S * 0.08, y + R(r, -0.3, 0.3) * S * 0.04); ctx.stroke(); }
    for (let i = 0; i < 3 + Math.floor(r() * 3); i++) {
      const x = W * R(r, 0.1, 0.9), base = hy + (H - hy) * R(r, 0.2, 0.7), h = S * R(r, 0.12, 0.22);
      ctx.fillStyle = 'rgba(190,225,245,.9)';
      ctx.beginPath(); ctx.moveTo(x - h * 0.22, base); ctx.lineTo(x - h * 0.16, base - h * 0.62); ctx.quadraticCurveTo(x, base - h * 1.05, x + h * 0.16, base - h * 0.62); ctx.lineTo(x + h * 0.22, base); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - h * 0.12, base - h * 0.55, h * 0.05, h * 0.5);
      ctx.strokeStyle = 'rgba(80,130,170,.7)'; ctx.lineWidth = S * 0.006; ctx.beginPath(); ctx.moveTo(x + h * 0.1, base - h * 0.5); ctx.lineTo(x + h * 0.35, base - h * 0.85); ctx.stroke();
      glow(ctx, x, base - h * 0.8, h * 0.4, '#9fe8ff', 0.35);
    }
    for (let i = 0; i < W / (S * 0.02); i++) pine(ctx, r() * W, hy + R(r, -0.01, 0.04) * H, S * R(r, 0.05, 0.11), 'rgba(30,50,70,.9)');
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 700; i++) { const s = r() * S * 0.004; ctx.fillRect(r() * W, r() * H, s, s); }
  };

  /* Nocturnia: mansión gótica bajo una luna enorme */
  G.gothicManor = function (ctx, W, H, r, n) {
    const S = Math.min(W, H), hy = H * 0.74;
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#0d0716', '#2a1636', '#4a2a4a', '#120a14']); ctx.fillRect(0, 0, W, H);
    stars(ctx, r, W, H, 600, H * 0.5, S / 900);
    const mx = W * R(r, 0.2, 0.8), my = H * R(r, 0.18, 0.3), mr = S * R(r, 0.12, 0.17);
    glow(ctx, mx, my, mr * 4, '#e9d9c0', 0.3); ellipse(ctx, mx, my, mr, mr, 0, '#efe3cf');
    for (let i = 0; i < 10; i++) ellipse(ctx, mx + R(r, -0.6, 0.6) * mr, my + R(r, -0.6, 0.6) * mr, mr * R(r, 0.05, 0.18), mr * R(r, 0.05, 0.18), 0, 'rgba(120,100,110,.25)');
    for (let i = 0; i < 6; i++) { ctx.globalAlpha = R(r, 0.3, 0.6); ellipse(ctx, r() * W, H * R(r, 0.15, 0.45), S * R(r, 0.15, 0.4), S * R(r, 0.015, 0.035), 0, '#2a1a30'); }
    ctx.globalAlpha = 1;
    const mw = W * R(r, 0.45, 0.6), x0 = W / 2 - mw / 2, base = hy, bh = H * 0.24, wall = '#1a1220';
    ctx.fillStyle = wall; ctx.fillRect(x0, base - bh, mw, bh + 4);
    ctx.beginPath(); ctx.moveTo(x0 - mw * 0.03, base - bh); ctx.lineTo(x0 + mw * 0.5, base - bh - H * 0.16); ctx.lineTo(x0 + mw * 1.03, base - bh); ctx.fill();
    for (const t of [0.08, 0.92]) { const tx = x0 + mw * t, tw = mw * 0.12, th = bh + H * 0.22; ctx.fillRect(tx - tw / 2, base - th, tw, th); ctx.beginPath(); ctx.moveTo(tx - tw * 0.7, base - th); ctx.lineTo(tx, base - th - H * 0.18); ctx.lineTo(tx + tw * 0.7, base - th); ctx.fill(); }
    ctx.fillRect(x0 + mw * 0.47, base - bh - H * 0.3, mw * 0.06, H * 0.2);
    for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) {
      const wx = x0 + mw * (0.14 + k * 0.12), wy = base - bh + bh * (0.18 + row * 0.28), ww = mw * 0.045, wh = bh * 0.18;
      const lit = r() < 0.35;
      if (lit) glow(ctx, wx + ww / 2, wy + wh / 2, ww * 2.5, '#ffb04a', 0.45);
      ctx.fillStyle = lit ? '#ffcd7a' : '#2e2236'; ctx.beginPath(); ctx.moveTo(wx, wy + wh); ctx.lineTo(wx, wy + ww / 2); ctx.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); ctx.lineTo(wx + ww, wy + wh); ctx.fill();
    }
    ctx.fillStyle = '#0a0610';
    ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += W / 80) ctx.lineTo(x, hy + n(x / W * 8, 2) * H * 0.04); ctx.lineTo(W, H); ctx.fill();
    for (const side of [0, 1]) {
      const tx = side ? W * R(r, 0.85, 0.95) : W * R(r, 0.05, 0.15);
      ctx.strokeStyle = '#07040a'; ctx.lineCap = 'round';
      const br = (x, y, a, l, w, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); if (d > 0) { br(x2, y2, a - R(r, 0.2, 0.6), l * 0.72, w * 0.65, d - 1); br(x2, y2, a + R(r, 0.2, 0.6), l * 0.72, w * 0.65, d - 1); } };
      br(tx, H, -Math.PI / 2 + R(r, -0.2, 0.2), H * 0.25, S * 0.03, 6);
    }
    for (let i = 0; i < 12; i++) { const x = r() * W, y = H * R(r, 0.82, 0.98), w = S * 0.025; ctx.fillStyle = '#16101a'; ctx.fillRect(x, y - w * 1.6, w, w * 1.6); ctx.beginPath(); ctx.arc(x + w / 2, y - w * 1.6, w / 2, Math.PI, 0); ctx.fill(); }
    for (let i = 0; i < 9; i++) { const x = mx + R(r, -1, 1) * mr * 2.5, y = my + R(r, -0.5, 1.2) * mr, s = S * 0.012; ctx.fillStyle = '#0a0610'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - s, y - s, x - s * 2, y); ctx.quadraticCurveTo(x - s, y - s * 0.3, x, y + s * 0.3); ctx.quadraticCurveTo(x + s, y - s * 0.3, x + s * 2, y); ctx.quadraticCurveTo(x + s, y - s, x, y); ctx.fill(); }
    ctx.fillStyle = lg(ctx, 0, H * 0.7, 0, H, ['rgba(160,140,180,0)', 'rgba(160,140,180,.25)']); ctx.fillRect(0, H * 0.7, W, H * 0.3);
  };

  /* Akharet: pirámides, templo de columnas y río al atardecer */
  G.desertTemple = function (ctx, W, H, r, n) {
    const S = Math.min(W, H), hy = H * R(r, 0.6, 0.66);
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#2a1a4a', '#a8486a', '#f2884a', '#ffd38a']); ctx.fillRect(0, 0, W, H);
    const sx = W * R(r, 0.3, 0.7); glow(ctx, sx, hy - H * 0.06, S * 0.5, '#ffe0a0', 0.6); ellipse(ctx, sx, hy - H * 0.06, S * 0.07, S * 0.07, 0, '#fff0c8');
    for (let i = 0; i < 3; i++) {
      const px = W * R(r, 0.1, 0.9), pw = S * R(r, 0.22, 0.42), ph = pw * 0.62, d = i / 2;
      ctx.fillStyle = mix('#d99a5a', '#8a4a2a', d); ctx.beginPath(); ctx.moveTo(px - pw / 2, hy); ctx.lineTo(px, hy - ph); ctx.lineTo(px + pw / 2, hy); ctx.fill();
      ctx.fillStyle = 'rgba(60,20,20,.35)'; ctx.beginPath(); ctx.moveTo(px, hy - ph); ctx.lineTo(px + pw / 2, hy); ctx.lineTo(px + pw * 0.12, hy); ctx.fill();
      ctx.strokeStyle = 'rgba(80,40,20,.2)'; for (let k = 1; k < 12; k++) { const y = hy - ph * (k / 12); ctx.beginPath(); ctx.moveTo(px - pw / 2 * (1 - k / 12), y); ctx.lineTo(px + pw / 2 * (1 - k / 12), y); ctx.stroke(); }
    }
    ctx.fillStyle = lg(ctx, 0, hy, 0, H, ['#e8b878', '#c48a4a', '#8a5a2a']); ctx.fillRect(0, hy, W, H - hy);
    ctx.fillStyle = lg(ctx, 0, hy + H * 0.05, 0, hy + H * 0.12, ['#3a8aa8', '#1f5a7a']);
    ctx.beginPath(); ctx.moveTo(0, hy + H * 0.06); ctx.bezierCurveTo(W * 0.3, hy + H * 0.04, W * 0.6, hy + H * 0.12, W, hy + H * 0.08); ctx.lineTo(W, hy + H * 0.12); ctx.bezierCurveTo(W * 0.6, hy + H * 0.16, W * 0.3, hy + H * 0.08, 0, hy + H * 0.1); ctx.fill();
    const tx = W * (r() < 0.5 ? 0.06 : 0.5), tw = W * 0.44, tb = H * 0.97, th = H * 0.32;
    ctx.fillStyle = '#c99a62'; ctx.fillRect(tx, tb - th, tw, S * 0.04); ctx.fillStyle = '#3a7aa0'; ctx.fillRect(tx, tb - th + S * 0.04, tw, S * 0.015);
    const nc = 6;
    for (let k = 0; k < nc; k++) {
      const cx = tx + tw * ((k + 0.5) / nc), cw = tw / nc * 0.5;
      ctx.fillStyle = lg(ctx, cx - cw / 2, 0, cx + cw / 2, 0, ['#a87a48', '#e8c08a', '#9a6a3a']); ctx.fillRect(cx - cw / 2, tb - th + S * 0.055, cw, th - S * 0.055);
      ctx.fillStyle = '#3aa0a8'; ctx.fillRect(cx - cw * 0.7, tb - th + S * 0.055, cw * 1.4, S * 0.02);
      ctx.strokeStyle = 'rgba(70,30,10,.55)'; ctx.lineWidth = S * 0.002;
      for (let j = 0; j < 6; j++) glyph(ctx, r, cx - cw * 0.25, tb - th + S * 0.09 + j * cw * 0.65, cw * 0.5);
    }
    ctx.fillStyle = 'rgba(255,230,180,.25)'; for (let i = 0; i < 600; i++) ctx.fillRect(r() * W, hy + r() * (H - hy), S * 0.006, S * 0.0015);
    for (let i = 0; i < 4; i++) { const x = W * R(r, 0.05, 0.95), y = hy + H * R(r, 0.02, 0.05); ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = S * 0.006; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + S * 0.01, y - S * 0.06, x + S * 0.02, y - S * 0.1); ctx.stroke(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.45; ctx.beginPath(); ctx.moveTo(x + S * 0.02, y - S * 0.1); ctx.quadraticCurveTo(x + S * 0.02 + Math.cos(a) * S * 0.04, y - S * 0.12 + Math.sin(a) * S * 0.02, x + S * 0.02 + Math.cos(a) * S * 0.07, y - S * 0.1 + Math.abs(Math.cos(a)) * S * 0.03); ctx.stroke(); } }
  };

  /* Sylvaria: bosque encantado con setas luminosas y hadas */
  G.fairyForest = function (ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#0f2a2a', '#1a4a3a', '#2a5a3a', '#0c1a14']); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const x = W * R(r, 0.1, 0.9); ctx.fillStyle = 'rgba(200,255,200,.04)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + W * 0.06, 0); ctx.lineTo(x + W * 0.2, H); ctx.lineTo(x + W * 0.05, H); ctx.fill(); }
    ctx.restore();
    for (let L = 0; L < 4; L++) {
      const t = L / 3;
      for (let i = 0; i < 7 - L; i++) {
        const x = r() * W, w = S * (0.03 + t * 0.06);
        ctx.fillStyle = mix('#3a6a5a', '#120c08', t);
        ctx.beginPath(); ctx.moveTo(x - w, H); ctx.bezierCurveTo(x - w * 0.4, H * 0.6, x - w * 0.6, H * 0.3, x - w * 0.3, -10); ctx.lineTo(x + w * 0.3, -10); ctx.bezierCurveTo(x + w * 0.6, H * 0.3, x + w * 0.4, H * 0.6, x + w, H); ctx.fill();
        for (let k = 0; k < 3; k++) ellipse(ctx, x + R(r, -1, 1) * w * 3, H * R(r, 0, 0.25), w * R(r, 2, 4), w * R(r, 1, 2), 0, mix('#2f6a4a', '#0c2014', t));
      }
    }
    ctx.fillStyle = lg(ctx, 0, H * 0.78, 0, H, ['#1a3a22', '#0a140c']); ctx.fillRect(0, H * 0.8, W, H);
    for (let i = 0; i < 1500; i++) { const x = r() * W, y = H * R(r, 0.8, 1); ctx.strokeStyle = `hsla(${R(r, 90, 140)},50%,${R(r, 20, 40)}%,.9)`; ctx.lineWidth = S * 0.002; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R(r, -1, 1) * S * 0.006, y - S * R(r, 0.01, 0.03)); ctx.stroke(); }
    for (let i = 0; i < 18; i++) {
      const x = r() * W, y = H * R(r, 0.82, 0.98), s = S * R(r, 0.015, 0.05), hue = pick(r, [180, 300, 40, 140]);
      glow(ctx, x, y - s, s * 3, `hsl(${hue},90%,60%)`, 0.45);
      ctx.fillStyle = '#e8e0c8'; ctx.fillRect(x - s * 0.15, y - s, s * 0.3, s);
      ctx.fillStyle = `hsl(${hue},80%,60%)`; ctx.beginPath(); ctx.ellipse(x, y - s, s * 0.8, s * 0.5, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 4; k++) ellipse(ctx, x + R(r, -0.5, 0.5) * s, y - s * R(r, 1.1, 1.35), s * 0.08, s * 0.06, 0, null), ctx.fill();
    }
    for (let i = 0; i < 70; i++) { const x = r() * W, y = H * R(r, 0.15, 0.85), c = pick(r, ['#fff3a0', '#a0fff0', '#ffb0f0']); glow(ctx, x, y, S * R(r, 0.008, 0.025), c, R(r, 0.5, 1)); }
    for (let i = 0; i < 4; i++) {
      const x = W * R(r, 0.2, 0.8), y = H * R(r, 0.3, 0.65), s = S * 0.03;
      glow(ctx, x, y, s * 4, '#fff0c0', 0.5);
      ctx.fillStyle = 'rgba(220,255,250,.55)'; ellipse(ctx, x - s * 0.8, y - s * 0.4, s, s * 0.5, -0.5, null); ctx.fill(); ellipse(ctx, x + s * 0.8, y - s * 0.4, s, s * 0.5, 0.5, null); ctx.fill();
      ellipse(ctx, x, y, s * 0.25, s * 0.6, 0, '#fff8e0');
    }
  };

  /* Abismo: ciudad sumergida con cúpulas, algas y bancos de peces */
  G.sunkenCity = function (ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#1f7a8a', '#0e4a66', '#06233c', '#030e1c']); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { const x = W * R(r, 0, 1); ctx.fillStyle = 'rgba(160,240,255,.045)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + W * 0.04, 0); ctx.lineTo(x + W * R(r, -0.1, 0.25), H); ctx.lineTo(x - W * 0.08, H); ctx.fill(); }
    ctx.restore();
    const base = H * 0.86;
    for (let L = 0; L < 3; L++) {
      const t = L / 2;
      let x = -S * 0.05;
      while (x < W) {
        const w = S * R(r, 0.08, 0.2) * (1 + t * 0.4), h = H * R(r, 0.15, 0.4) * (1 - t * 0.2), col = mix('#2a6a7a', '#06202a', t);
        ctx.fillStyle = col; ctx.fillRect(x, base - h + t * H * 0.08, w, h + H);
        if (r() < 0.6) { ctx.beginPath(); ctx.arc(x + w / 2, base - h + t * H * 0.08, w / 2, Math.PI, 0); ctx.fill(); }
        for (let k = 0; k < 5; k++) { const wx = x + w * R(r, 0.15, 0.8), wy = base - h * R(r, 0.2, 0.8) + t * H * 0.08; if (r() < 0.5) { glow(ctx, wx, wy, S * 0.02, '#7ff0e0', 0.5); ctx.fillStyle = '#9ffff0'; ctx.beginPath(); ctx.arc(wx, wy, S * 0.006, 0, TAU); ctx.fill(); } }
        x += w + S * R(r, 0.01, 0.04);
      }
    }
    ctx.fillStyle = lg(ctx, 0, base, 0, H, ['#1a3a3a', '#081414']); ctx.fillRect(0, base + H * 0.04, W, H);
    for (let i = 0; i < 30; i++) {
      const x = r() * W, h = H * R(r, 0.1, 0.35);
      ctx.strokeStyle = `hsla(${R(r, 90, 160)},50%,${R(r, 25, 40)}%,.85)`; ctx.lineWidth = S * R(r, 0.005, 0.012);
      ctx.beginPath(); ctx.moveTo(x, H); for (let k = 1; k <= 10; k++) ctx.lineTo(x + Math.sin(k + i) * S * 0.015, H - (k / 10) * h); ctx.stroke();
    }
    for (let s = 0; s < 3; s++) {
      const cx = W * R(r, 0.1, 0.9), cy = H * R(r, 0.15, 0.55), dir = r() < 0.5 ? -1 : 1, col = pick(r, ['#ffd27a', '#c8f0ff', '#ff9a6a']);
      for (let i = 0; i < 40; i++) {
        const x = cx + R(r, -1, 1) * S * 0.12, y = cy + R(r, -1, 1) * S * 0.06, f = S * 0.012;
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, f, f * 0.4, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - dir * f, y); ctx.lineTo(x - dir * f * 1.7, y - f * 0.5); ctx.lineTo(x - dir * f * 1.7, y + f * 0.5); ctx.fill();
      }
    }
    for (let i = 0; i < 300; i++) { ctx.strokeStyle = `rgba(200,250,255,${r() * 0.35})`; ctx.lineWidth = S * 0.0015; ctx.beginPath(); ctx.arc(r() * W, r() * H, S * R(r, 0.002, 0.008), 0, TAU); ctx.stroke(); }
    const lx = W * R(r, 0.2, 0.8), ly = H * R(r, 0.12, 0.3), ls = S * R(r, 0.3, 0.45);
    ctx.fillStyle = 'rgba(4,18,30,.55)'; ctx.beginPath(); ctx.ellipse(lx, ly, ls, ls * 0.16, R(r, -0.1, 0.1), 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(lx + ls * 0.9, ly); ctx.lineTo(lx + ls * 1.3, ly - ls * 0.15); ctx.lineTo(lx + ls * 1.25, ly + ls * 0.12); ctx.fill();
  };

  /* Cronópolis: engranajes gigantes, torres de reloj y arena del tiempo */
  G.clockwork = function (ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#2a1f14', '#5a3a1e', '#a86a2e', '#3a2414']); ctx.fillRect(0, 0, W, H);
    glow(ctx, W * 0.5, H * 0.4, S * 0.8, '#ffcf7a', 0.35);
    const gear = (x, y, rad, teeth, col, rot) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = col; ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * TAU, rr = i % 2 ? rad : rad * 1.12; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(0, 0, rad * 0.25, 0, TAU); ctx.fill();
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * rad * 0.6, Math.sin(a) * rad * 0.6, rad * 0.18, 0, TAU); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(255,230,170,.35)'; ctx.lineWidth = rad * 0.03; ctx.beginPath(); ctx.arc(0, 0, rad * 0.85, 0, TAU); ctx.stroke();
      ctx.restore();
    };
    for (let i = 0; i < 14; i++) gear(r() * W, r() * H, S * R(r, 0.06, 0.28), 10 + Math.floor(r() * 18), mix('#b8843e', '#3a2414', R(r, 0, 0.8)), r() * TAU);
    const cx = W * R(r, 0.35, 0.65), tw = S * 0.18, base = H;
    ctx.fillStyle = '#1e140c'; ctx.fillRect(cx - tw / 2, H * 0.22, tw, H);
    ctx.beginPath(); ctx.moveTo(cx - tw * 0.7, H * 0.22); ctx.lineTo(cx, H * 0.04); ctx.lineTo(cx + tw * 0.7, H * 0.22); ctx.fill();
    const fy = H * 0.34, fr = tw * 0.42;
    glow(ctx, cx, fy, fr * 2, '#ffe3a0', 0.5);
    ctx.fillStyle = '#f3e3bc'; ctx.beginPath(); ctx.arc(cx, fy, fr, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a2414'; ctx.lineWidth = fr * 0.06; ctx.stroke();
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * fr * 0.8, fy + Math.sin(a) * fr * 0.8); ctx.lineTo(cx + Math.cos(a) * fr * 0.92, fy + Math.sin(a) * fr * 0.92); ctx.stroke(); }
    ctx.lineWidth = fr * 0.07; ctx.beginPath(); ctx.moveTo(cx, fy); ctx.lineTo(cx + Math.cos(r() * TAU) * fr * 0.55, fy + Math.sin(r() * TAU) * fr * 0.55); ctx.stroke();
    ctx.lineWidth = fr * 0.04; ctx.beginPath(); ctx.moveTo(cx, fy); ctx.lineTo(cx + Math.cos(r() * TAU) * fr * 0.8, fy + Math.sin(r() * TAU) * fr * 0.8); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,150,.55)';
    for (let i = 0; i < 900; i++) { const x = cx + R(r, -1, 1) * W * 0.5 * r(), y = H * R(r, 0.5, 1); ctx.fillRect(x, y, S * 0.003, S * 0.003); }
    for (let i = 0; i < 6; i++) { const x = r() * W, y = H * R(r, 0.6, 0.95), h = S * R(r, 0.05, 0.1); ctx.fillStyle = 'rgba(30,20,10,.85)'; ctx.fillRect(x - h * 0.2, y - h, h * 0.4, h); ctx.beginPath(); ctx.arc(x, y - h, h * 0.2, Math.PI, 0); ctx.fill(); }
  };

  /* El Vacío: fragmentos de todos los mundos suspendidos en la nada */
  G.voidShards = function (ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = rg(ctx, W / 2, H / 2, 0, Math.hypot(W, H) * 0.6, ['#1a1030', '#08050f', '#000']); ctx.fillRect(0, 0, W, H);
    stars(ctx, r, W, H, (W * H) / 1200, H, S / 900);
    const gens = ['natureMeadow', 'frost', 'desertTemple', 'cityNight', 'sunkenCity', 'fantasyCastle', 'spaceNebula', 'fairyForest', 'clockwork', 'gothicManor'];
    const tiles = [];
    for (let i = 0; i < 14; i++) tiles.push({ x: r() * W, y: r() * H, s: S * R(r, 0.08, 0.24), a: r() * TAU, g: pick(r, gens), seed: Math.floor(r() * 1e6) });
    tiles.sort((a, b) => a.s - b.s);
    for (const t of tiles) {
      const img = NX.art.scene(t.g, t.seed, Math.round(t.s * 1.4), Math.round(t.s * 1.4), { raw: true });
      ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.a);
      ctx.beginPath(); const k = 5 + Math.floor(r() * 3);
      for (let i = 0; i < k; i++) { const a = (i / k) * TAU + R(r, -0.2, 0.2), rr = t.s * R(r, 0.45, 0.7); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath();
      ctx.shadowColor = '#63e2d4'; ctx.shadowBlur = S * 0.03; ctx.fillStyle = '#000'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.save(); ctx.clip(); ctx.drawImage(img, -t.s * 0.7, -t.s * 0.7); ctx.fillStyle = 'rgba(20,10,40,.25)'; ctx.fillRect(-t.s, -t.s, t.s * 2, t.s * 2); ctx.restore();
      ctx.strokeStyle = 'rgba(160,255,245,.8)'; ctx.lineWidth = S * 0.003; ctx.stroke();
      ctx.restore();
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { ctx.strokeStyle = `hsla(${R(r, 170, 290)},90%,65%,.35)`; ctx.lineWidth = S * R(r, 0.002, 0.006); ctx.beginPath(); let x = W / 2, y = H / 2; ctx.moveTo(x, y); for (let k = 0; k < 12; k++) { x += R(r, -1, 1) * S * 0.12; y += R(r, -1, 1) * S * 0.12; ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.restore();
    glow(ctx, W / 2, H / 2, S * 0.12, '#fff', 0.6);
  };

  /* Surrealismo original: escaleras al cielo, puertas flotantes y un ojo-luna */
  G.surreal = function (ctx, W, H, r, n) {
    const S = Math.min(W, H), hy = H * R(r, 0.6, 0.7);
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#5a8ac0', '#a8c8e0', '#f2dcc0']); ctx.fillRect(0, 0, W, hy);
    ctx.fillStyle = lg(ctx, 0, hy, 0, H, ['#d8a878', '#a8704a']); ctx.fillRect(0, hy, W, H - hy);
    for (let i = 0; i < 4; i++) puffCloud(ctx, r, r() * W, H * R(r, 0.15, 0.45), S * R(r, 0.15, 0.3), '#fff', '#d8e4f0');
    const mx = W * R(r, 0.2, 0.8), my = H * R(r, 0.15, 0.3), mr = S * 0.09;
    ellipse(ctx, mx, my, mr, mr * 0.6, 0, '#fbf3e0'); ellipse(ctx, mx, my, mr * 0.45, mr * 0.45, 0, '#4a8aa8'); ellipse(ctx, mx, my, mr * 0.2, mr * 0.2, 0, '#111');
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = S * 0.004; ctx.beginPath(); ctx.ellipse(mx, my, mr, mr * 0.6, 0, 0, TAU); ctx.stroke();
    for (let k = 0; k < 18; k++) { const x0 = W * 0.15 + k * S * 0.035, y0 = H * 0.95 - k * S * 0.045; ctx.fillStyle = mix('#f0e0c8', '#b89878', k / 18); ctx.fillRect(x0, y0, S * 0.08, S * 0.018); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x0, y0 + S * 0.018, S * 0.08, S * 0.03); }
    for (let i = 0; i < 5; i++) {
      const x = W * R(r, 0.45, 0.95), y = H * R(r, 0.2, 0.8), dw = S * R(r, 0.05, 0.1), dh = dw * 2;
      ctx.save(); ctx.translate(x, y); ctx.rotate(R(r, -0.3, 0.3));
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-dw / 2 + dw * 0.1, -dh / 2 + dh * 0.12, dw, dh);
      ctx.fillStyle = pick(r, ['#c84a3a', '#3a6a9a', '#e8c04a', '#2a6a4a']); ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
      ctx.fillStyle = lg(ctx, 0, -dh / 2, 0, dh / 2, ['#ffe8b0', '#8ac8f0']); ctx.fillRect(-dw / 2 + dw * 0.12, -dh / 2 + dh * 0.06, dw * 0.76, dh * 0.88);
      ctx.restore();
    }
    for (let i = 0; i < 3; i++) { const x = W * R(r, 0.05, 0.9), y = hy + (H - hy) * R(r, 0.2, 0.7); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + S * 0.08, y + S * 0.01, S * 0.12, S * 0.015, 0, 0, TAU); ctx.fill(); ctx.fillStyle = pick(r, ['#2a8a8a', '#e86a4a', '#f0d080']); ctx.beginPath(); ctx.arc(x, y - S * 0.03, S * 0.03, 0, TAU); ctx.fill(); }
    const tx = W * R(r, 0.1, 0.3), ty = hy; ctx.strokeStyle = '#3a2412'; ctx.lineWidth = S * 0.012; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.bezierCurveTo(tx + S * 0.02, ty - S * 0.15, tx - S * 0.05, ty - S * 0.25, tx + S * 0.06, ty - S * 0.35); ctx.stroke();
    ctx.fillStyle = '#f2e6c8'; ctx.beginPath(); ctx.moveTo(tx + S * 0.06, ty - S * 0.35); ctx.quadraticCurveTo(tx + S * 0.18, ty - S * 0.34, tx + S * 0.17, ty - S * 0.22); ctx.quadraticCurveTo(tx + S * 0.13, ty - S * 0.3, tx + S * 0.06, ty - S * 0.3); ctx.fill();
  };

  /* Minimalismo: pocas formas, mucho aire */
  G.minimal = function (ctx, W, H, r) {
    const pal = pick(r, [['#f2e8d8', '#e0603a', '#2a3a4a', '#e8b84a'], ['#e8eef0', '#1f6a8a', '#f0a060', '#2a2a2a'], ['#1c1c22', '#f2c45a', '#e8e0d0', '#c0503a'], ['#efe2cf', '#3a7a5a', '#c84a3a', '#1f2a3a']]);
    ctx.fillStyle = pal[0]; ctx.fillRect(0, 0, W, H);
    const S = Math.min(W, H), k = Math.floor(r() * 3);
    if (k === 0) { ctx.fillStyle = pal[1]; ctx.beginPath(); ctx.arc(W * R(r, 0.3, 0.7), H * R(r, 0.3, 0.5), S * R(r, 0.12, 0.22), 0, TAU); ctx.fill(); ctx.fillStyle = pal[2]; ctx.fillRect(0, H * R(r, 0.6, 0.75), W, H); ctx.fillStyle = pal[3]; ctx.fillRect(W * R(r, 0.1, 0.8), H * 0.55, S * 0.02, H * 0.12); }
    else if (k === 1) { for (let i = 0; i < 5; i++) { ctx.fillStyle = pal[1 + (i % 3)]; ctx.globalAlpha = 0.9; ctx.fillRect(W * R(r, 0, 0.8), H * R(r, 0, 0.8), W * R(r, 0.1, 0.4), H * R(r, 0.05, 0.3)); } ctx.globalAlpha = 1; }
    else { ctx.strokeStyle = pal[2]; ctx.lineWidth = S * 0.012; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(W / 2, H * 1.1, S * (0.25 + i * 0.12), Math.PI, 0); ctx.stroke(); } ctx.fillStyle = pal[1]; ctx.beginPath(); ctx.arc(W * 0.7, H * 0.25, S * 0.08, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.04)'; for (let i = 0; i < 3000; i++) ctx.fillRect(r() * W, r() * H, 1.5, 1.5);
  };

  /* Retrofuturismo: ciudad de cromo, cohetes y monorraíles */
  G.retroFuture = function (ctx, W, H, r, n) {
    const S = Math.min(W, H), hy = H * 0.72;
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#f6c27a', '#f0906a', '#7a4a8a', '#2a2a5a']); ctx.fillRect(0, 0, W, H);
    const sx = W * R(r, 0.2, 0.8); glow(ctx, sx, H * 0.3, S * 0.4, '#fff2c0', 0.5); ellipse(ctx, sx, H * 0.3, S * 0.1, S * 0.1, 0, '#fff4d0');
    ellipse(ctx, sx + S * 0.35, H * 0.2, S * 0.05, S * 0.05, 0, '#e0c8f0');
    for (let i = 0; i < 9; i++) {
      const x = W * (i + 0.5) / 9 + R(r, -1, 1) * S * 0.03, h = H * R(r, 0.25, 0.55), w = S * R(r, 0.04, 0.08);
      ctx.fillStyle = lg(ctx, x - w, 0, x + w, 0, ['#5a6a8a', '#d8e0f0', '#7a8aa8']);
      ctx.beginPath(); ctx.moveTo(x - w / 2, hy); ctx.lineTo(x - w * 0.3, hy - h); ctx.lineTo(x + w * 0.3, hy - h); ctx.lineTo(x + w / 2, hy); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, hy - h, w * 1.2, w * 0.3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffe08a'; for (let k = 0; k < 6; k++) ctx.fillRect(x - w * 0.15, hy - h + w * 0.5 + k * h * 0.12, w * 0.3, w * 0.12);
      ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = S * 0.003; ctx.beginPath(); ctx.moveTo(x, hy - h - w * 0.3); ctx.lineTo(x, hy - h - w * 1.6); ctx.stroke();
      glow(ctx, x, hy - h - w * 1.6, S * 0.012, '#ff5a5a', 0.9);
    }
    ctx.strokeStyle = '#e8e0f0'; ctx.lineWidth = S * 0.01; ctx.beginPath(); ctx.moveTo(0, hy - H * 0.16); ctx.bezierCurveTo(W * 0.3, hy - H * 0.26, W * 0.7, hy - H * 0.08, W, hy - H * 0.18); ctx.stroke();
    const tx = W * R(r, 0.2, 0.6); ctx.fillStyle = '#c84a3a'; ctx.beginPath(); ctx.ellipse(tx, hy - H * 0.2, S * 0.07, S * 0.015, -0.1, 0, TAU); ctx.fill();
    for (let i = 0; i < 2; i++) {
      const rx = W * R(r, 0.1, 0.9), ry = H * R(r, 0.15, 0.45), rs = S * R(r, 0.04, 0.07), a = R(r, -0.6, -0.2);
      ctx.save(); ctx.translate(rx, ry); ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,200,120,.6)'; ctx.beginPath(); ctx.moveTo(-rs * 1.6, 0); ctx.lineTo(-rs * 3.5, -rs * 0.2); ctx.lineTo(-rs * 3.5, rs * 0.2); ctx.fill();
      ctx.fillStyle = '#e8e8f0'; ctx.beginPath(); ctx.ellipse(0, 0, rs * 1.6, rs * 0.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c84a3a'; ctx.beginPath(); ctx.moveTo(-rs * 1.2, 0); ctx.lineTo(-rs * 1.8, -rs * 0.7); ctx.lineTo(-rs * 0.8, -rs * 0.2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-rs * 1.2, 0); ctx.lineTo(-rs * 1.8, rs * 0.7); ctx.lineTo(-rs * 0.8, rs * 0.2); ctx.fill();
      ctx.fillStyle = '#6ac8e8'; ctx.beginPath(); ctx.arc(rs * 0.5, 0, rs * 0.18, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = lg(ctx, 0, hy, 0, H, ['#3a3a6a', '#1a1a3a']); ctx.fillRect(0, hy, W, H - hy);
    ctx.strokeStyle = 'rgba(255,200,150,.3)'; ctx.lineWidth = S * 0.002; for (let k = -20; k <= 20; k++) { ctx.beginPath(); ctx.moveTo(W / 2 + k * W * 0.01, hy); ctx.lineTo(W / 2 + k * W * 0.1, H); ctx.stroke(); }
  };

  /* Eventos de temporada */
  G.winterVillage = function (ctx, W, H, r, n) {
    const S = Math.min(W, H), hy = H * 0.62;
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#0a1430', '#1f3260', '#4a5a8a']); ctx.fillRect(0, 0, W, H);
    stars(ctx, r, W, H, 800, hy, S / 900);
    ridge(ctx, W, hy, n, { y: hy, amp: H * 0.18, freq: 2, off: 5, sharp: false, color: '#9ab0cc' });
    ctx.fillStyle = lg(ctx, 0, hy, 0, H, ['#e8f0f8', '#b8c8dc']); ctx.fillRect(0, hy, W, H);
    for (let i = 0; i < 9; i++) {
      const x = W * (i + 0.5) / 9 + R(r, -1, 1) * S * 0.02, y = hy + (H - hy) * R(r, 0.1, 0.5), w = S * R(r, 0.08, 0.13), h = w * 0.8;
      ctx.fillStyle = pick(r, ['#7a3a2a', '#3a4a6a', '#5a3a2a', '#2a4a3a']); ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = '#f4f8fc'; ctx.beginPath(); ctx.moveTo(x - w * 0.62, y - h); ctx.lineTo(x, y - h - w * 0.5); ctx.lineTo(x + w * 0.62, y - h); ctx.fill();
      glow(ctx, x, y - h * 0.5, w * 0.8, '#ffb85a', 0.5); ctx.fillStyle = '#ffd28a'; ctx.fillRect(x - w * 0.15, y - h * 0.65, w * 0.3, h * 0.3);
    }
    const tx = W * R(r, 0.3, 0.7), ty = hy + (H - hy) * 0.7, th = S * 0.4;
    for (let k = 0; k < 5; k++) { const w = th * (0.4 - k * 0.06), y = ty - k * th * 0.17; ctx.fillStyle = '#1f5a3a'; ctx.beginPath(); ctx.moveTo(tx - w, y); ctx.lineTo(tx, y - th * 0.3); ctx.lineTo(tx + w, y); ctx.fill(); }
    for (let i = 0; i < 40; i++) { const k = r(), y = ty - k * th * 0.85, w = th * 0.35 * (1 - k); glow(ctx, tx + R(r, -1, 1) * w, y, S * 0.012, pick(r, ['#ff5a5a', '#ffd25a', '#5ac8ff', '#ffffff']), 0.9); }
    star8(ctx, tx, ty - th * 0.97, S * 0.03, '#ffe08a');
    ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 1200; i++) { const s = r() * S * 0.005; ctx.beginPath(); ctx.arc(r() * W, r() * H, s, 0, TAU); ctx.fill(); }
  };
  G.pumpkinNight = function (ctx, W, H, r, n) {
    const S = Math.min(W, H), hy = H * 0.7;
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#14081e', '#4a1a3a', '#c85a2a']); ctx.fillRect(0, 0, W, H);
    const mx = W * R(r, 0.2, 0.8); glow(ctx, mx, H * 0.28, S * 0.4, '#ffb060', 0.4); ellipse(ctx, mx, H * 0.28, S * 0.13, S * 0.13, 0, '#ffd08a');
    ctx.fillStyle = '#0c0610'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += W / 60) ctx.lineTo(x, hy - n(x / W * 5, 1) * H * 0.08); ctx.lineTo(W, H); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const x = W * R(r, 0.05, 0.95), y = hy + (H - hy) * R(r, 0.2, 0.85), s = S * R(r, 0.04, 0.09);
      glow(ctx, x, y, s * 2.5, '#ff8a2a', 0.4);
      for (let k = -2; k <= 2; k++) { ctx.fillStyle = k % 2 ? '#d8601a' : '#ee7a22'; ctx.beginPath(); ctx.ellipse(x + k * s * 0.28, y, s * 0.42, s * 0.7, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#2a4a1a'; ctx.fillRect(x - s * 0.08, y - s * 0.95, s * 0.16, s * 0.3);
      ctx.fillStyle = '#ffe07a'; ctx.beginPath(); ctx.moveTo(x - s * 0.45, y - s * 0.2); ctx.lineTo(x - s * 0.25, y - s * 0.4); ctx.lineTo(x - s * 0.1, y - s * 0.2); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + s * 0.45, y - s * 0.2); ctx.lineTo(x + s * 0.25, y - s * 0.4); ctx.lineTo(x + s * 0.1, y - s * 0.2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - s * 0.45, y + s * 0.15); for (let k = 0; k <= 6; k++) ctx.lineTo(x - s * 0.45 + k * s * 0.15, y + s * (k % 2 ? 0.35 : 0.2)); ctx.lineTo(x + s * 0.45, y + s * 0.15); ctx.fill();
    }
    for (let i = 0; i < 7; i++) { const x = mx + R(r, -1, 1) * S * 0.3, y = H * R(r, 0.1, 0.4), s = S * 0.015; ctx.fillStyle = '#0a0610'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - s, y - s, x - s * 2, y); ctx.quadraticCurveTo(x - s, y - s * 0.3, x, y + s * 0.3); ctx.quadraticCurveTo(x + s, y - s * 0.3, x + s * 2, y); ctx.quadraticCurveTo(x + s, y - s, x, y); ctx.fill(); }
  };
  G.summerBeach = function (ctx, W, H, r, n) {
    const S = Math.min(W, H), hy = H * R(r, 0.45, 0.55);
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#3a8ad8', '#8ac8f0', '#f8e0b0']); ctx.fillRect(0, 0, W, hy);
    const sx = W * R(r, 0.2, 0.8); glow(ctx, sx, hy - H * 0.1, S * 0.4, '#fff8d0', 0.6); ellipse(ctx, sx, hy - H * 0.1, S * 0.07, S * 0.07, 0, '#fffbe8');
    for (let i = 0; i < 3; i++) puffCloud(ctx, r, r() * W, hy * R(r, 0.3, 0.7), S * R(r, 0.2, 0.3), '#fff', '#e0ecf6');
    ctx.fillStyle = lg(ctx, 0, hy, 0, H * 0.75, ['#1f8ab8', '#3ac0c8']); ctx.fillRect(0, hy, W, H * 0.75 - hy);
    for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(255,255,255,${r() * 0.6})`; ctx.fillRect(r() * W, hy + r() * (H * 0.75 - hy), S * 0.012, S * 0.002); }
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(0, H * 0.74); for (let x = 0; x <= W; x += W / 40) ctx.lineTo(x, H * 0.74 + Math.sin(x * 0.02) * S * 0.008); ctx.lineTo(W, H * 0.77); ctx.lineTo(0, H * 0.77); ctx.fill();
    ctx.fillStyle = lg(ctx, 0, H * 0.75, 0, H, ['#f2d8a0', '#e0b878']); ctx.fillRect(0, H * 0.76, W, H);
    for (const side of [0.08, 0.9]) {
      const px = W * side, base = H * 0.95, h = H * 0.6;
      ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = S * 0.02; ctx.beginPath(); ctx.moveTo(px, base); ctx.quadraticCurveTo(px + S * 0.08 * (side < 0.5 ? 1 : -1), base - h * 0.5, px + S * 0.05 * (side < 0.5 ? 1 : -1), base - h); ctx.stroke();
      const top = [px + S * 0.05 * (side < 0.5 ? 1 : -1), base - h];
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; ctx.strokeStyle = '#2a7a3a'; ctx.lineWidth = S * 0.012; ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.quadraticCurveTo(top[0] + Math.cos(a) * S * 0.1, top[1] + Math.sin(a) * S * 0.05 - S * 0.05, top[0] + Math.cos(a) * S * 0.18, top[1] + Math.abs(Math.sin(a)) * S * 0.08); ctx.stroke(); }
    }
    for (let i = 0; i < 4; i++) { const x = W * R(r, 0.2, 0.8), y = H * R(r, 0.8, 0.95), s = S * 0.05; ctx.fillStyle = pick(r, ['#e84a4a', '#3a8ae8', '#f0c040']); ctx.beginPath(); ctx.moveTo(x, y - s * 2); ctx.lineTo(x - s * 1.4, y - s * 1.2); ctx.lineTo(x + s * 1.4, y - s * 1.2); ctx.fill(); ctx.strokeStyle = '#eee'; ctx.lineWidth = S * 0.004; ctx.beginPath(); ctx.moveTo(x, y - s * 2); ctx.lineTo(x, y); ctx.stroke(); }
  };
})();
