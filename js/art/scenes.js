'use strict';
/* NEXO · generación procedural de ilustraciones por categoría.
   Todo depende de (categoría, semilla, ancho, alto): la misma semilla produce la misma imagen
   en cualquier dispositivo, lo que permite retos diarios y salas multijugador sin enviar imágenes. */
(function () {
  const { rng, noise, range: R, pick, hsl, clamp, lerp } = NX;
  const TAU = Math.PI * 2;

  /* ---------- color ---------- */
  function hex(c) {
    c = c.replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  }
  function mix(a, b, t, al = 1) {
    const A = typeof a === 'string' ? hex(a) : a, B = typeof b === 'string' ? hex(b) : b;
    return `rgba(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))},${al})`;
  }
  function lg(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s));
    return g;
  }
  function rg(ctx, x, y, r0, r1, stops) {
    const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach((s, i) => g.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s));
    return g;
  }
  function glow(ctx, x, y, r, col, a = 1, add = true) {
    ctx.save();
    if (add) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.fillStyle = rg(ctx, x, y, 0, r, [col, 'rgba(0,0,0,0)']);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }
  function ridge(ctx, W, H, n, o) {
    ctx.beginPath();
    ctx.moveTo(-2, H + 2);
    const steps = 220;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * (W + 4) - 2;
      let v = n.fbm((x / W) * o.freq + o.off, o.off * 1.7, o.oct || 5);
      if (o.sharp) v = 1 - Math.abs(2 * v - 1);
      ctx.lineTo(x, o.y - v * o.amp);
    }
    ctx.lineTo(W + 2, H + 2);
    ctx.closePath();
    ctx.fillStyle = o.color;
    ctx.fill();
  }
  function pine(ctx, x, y, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(x - h * 0.025, y - h * 0.15, h * 0.05, h * 0.16);
    for (let k = 0; k < 4; k++) {
      const ty = y - h * 0.12 - k * h * 0.22, w = h * (0.32 - k * 0.06);
      ctx.beginPath();
      ctx.moveTo(x - w, ty);
      ctx.lineTo(x, ty - h * 0.42);
      ctx.lineTo(x + w, ty);
      ctx.closePath();
      ctx.fill();
    }
  }
  function puffCloud(ctx, r, x, y, w, light, shade, n = 14) {
    const puffs = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const px = x + (t - 0.5) * w + R(r, -w * 0.05, w * 0.05);
      const hump = Math.sin(t * Math.PI);
      puffs.push([px, y - hump * w * R(r, 0.12, 0.3), w * R(r, 0.08, 0.16) * (0.6 + hump)]);
    }
    ctx.fillStyle = shade;
    puffs.forEach(([px, py, pr]) => { ctx.beginPath(); ctx.arc(px + pr * 0.08, py + pr * 0.18, pr, 0, TAU); ctx.fill(); });
    ctx.fillStyle = light;
    puffs.forEach(([px, py, pr]) => { ctx.beginPath(); ctx.arc(px - pr * 0.06, py - pr * 0.05, pr * 0.9, 0, TAU); ctx.fill(); });
    ctx.fillRect(x - w / 2, y - 2, w, w * 0.04);
  }
  function stars(ctx, r, W, H, count, maxY = H, size = 1) {
    for (let i = 0; i < count; i++) {
      const x = r() * W, y = r() * maxY, s = Math.pow(r(), 6) * 2.4 * size + 0.35 * size;
      ctx.fillStyle = `rgba(255,${230 + r() * 25},${210 + r() * 45},${0.35 + r() * 0.65})`;
      ctx.fillRect(x, y, s, s);
    }
  }
  function grain(ctx, W, H, seed, amt) {
    const t = NX.canvas(128, 128), tc = t.getContext('2d'), r = rng(seed);
    const img = tc.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 100 + r() * 155;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    tc.putImageData(img, 0, 0);
    ctx.save();
    ctx.globalAlpha = amt;
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(t, 'repeat');
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  function vignette(ctx, W, H, a = 0.35) {
    ctx.fillStyle = rg(ctx, W / 2, H / 2, Math.min(W, H) * 0.35, Math.hypot(W, H) * 0.62, ['rgba(0,0,0,0)', `rgba(0,0,0,${a})`]);
    ctx.fillRect(0, 0, W, H);
  }
  function reflect(ctx, W, H, hy, alpha, tint) {
    const tmp = NX.canvas(W, hy);
    tmp.getContext('2d').drawImage(ctx.canvas, 0, 0, W, hy, 0, 0, W, hy);
    ctx.save();
    ctx.translate(0, hy * 2);
    ctx.scale(1, -1);
    ctx.globalAlpha = alpha;
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
    if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, hy, W, H - hy); }
  }
  function ripples(ctx, r, W, H, y0, n, col) {
    ctx.strokeStyle = col;
    for (let i = 0; i < n; i++) {
      const y = y0 + Math.pow(r(), 1.4) * (H - y0), w = (W * 0.02 + r() * W * 0.08) * (0.4 + (y - y0) / (H - y0));
      const x = r() * W;
      ctx.lineWidth = 0.6 + r() * 1.6 * ((y - y0) / (H - y0) + 0.3);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
    }
  }
  function ellipse(ctx, x, y, rx, ry, rot, fill) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }

  /* ======================= NATURALEZA ======================= */
  const PAL_SKY = {
    amanecer: { sky: ['#1d2b53', '#6d4a8f', '#f0896a', '#ffd9a3'], sun: '#fff0cc', haze: '#e9a99a', near: '#2a2140', water: 'rgba(60,40,90,0.35)' },
    dia: { sky: ['#2a66b0', '#5f9fd8', '#b7dcf0', '#e6f3f7'], sun: '#fffbe6', haze: '#a9c2d6', near: '#203a2c', water: 'rgba(20,60,90,0.3)' },
    atardecer: { sky: ['#291a3d', '#9b3d5c', '#ef7a3d', '#fbd27e'], sun: '#ffe7b0', haze: '#d9826a', near: '#2b1626', water: 'rgba(80,30,50,0.35)' },
    noche: { sky: ['#04060e', '#0d1a37', '#1f3666', '#3a5a8c'], sun: '#eef3ff', haze: '#4b6489', near: '#070b16', water: 'rgba(5,10,30,0.45)' },
  };
  function natureMountains(ctx, W, H, r, n) {
    const tod = pick(r, Object.keys(PAL_SKY)), P = PAL_SKY[tod], S = Math.min(W, H);
    const hy = H * R(r, 0.66, 0.74);
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, P.sky); ctx.fillRect(0, 0, W, hy);
    if (tod === 'noche') stars(ctx, r, W, H, (W * H) / 900, hy * 0.8, S / 900);
    const sx = R(r, 0.15, 0.85) * W, sy = R(r, 0.18, 0.42) * H;
    glow(ctx, sx, sy, S * 0.55, P.sun, 0.35);
    glow(ctx, sx, sy, S * 0.12, P.sun, 0.8);
    ellipse(ctx, sx, sy, S * 0.045, S * 0.045, 0, P.sun);
    for (let i = 0; i < 9; i++) {
      ctx.globalAlpha = 0.14 + r() * 0.2;
      ellipse(ctx, r() * W, R(r, 0.08, 0.45) * H, S * R(r, 0.12, 0.35), S * R(r, 0.015, 0.04), 0, mix(P.sun, P.sky[2], r()));
    }
    ctx.globalAlpha = 1;
    const L = 5;
    for (let i = 0; i < L; i++) {
      const t = i / (L - 1);
      ridge(ctx, W, hy + 2, n, { y: hy - H * (0.06 + 0.02 * (L - i)) + i * H * 0.035, amp: H * (0.38 - i * 0.055), freq: 1.6 + i * 0.9, off: i * 7.3 + r() * 50, sharp: i < 3, color: mix(P.haze, P.near, Math.pow(t, 0.8)) });
      if (i < 2 && tod !== 'noche') { ctx.globalAlpha = 0.25; ctx.fillStyle = lg(ctx, 0, hy - H * 0.3, 0, hy, ['rgba(255,255,255,0)', P.haze]); ctx.fillRect(0, hy - H * 0.3, W, H * 0.3); ctx.globalAlpha = 1; }
    }
    for (let i = 0; i < W / (S * 0.012); i++) {
      const x = r() * W, h = S * R(r, 0.03, 0.08);
      pine(ctx, x, hy + 1, h, mix(P.near, '#000000', 0.25));
    }
    reflect(ctx, W, H, hy, 0.55, P.water);
    ripples(ctx, r, W, H, hy + 2, 700, 'rgba(255,255,255,0.10)');
    ctx.globalAlpha = 0.5; glow(ctx, sx, hy + (hy - sy) * 0.6, S * 0.2, P.sun, 0.3); ctx.globalAlpha = 1;
    ridge(ctx, W, H, n, { y: H * 1.02, amp: H * 0.08, freq: 3, off: 91, color: mix(P.near, '#000', 0.4) });
  }
  function natureMeadow(ctx, W, H, r, n) {
    const S = Math.min(W, H), hue = R(r, 85, 130);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H * 0.6, ['#3d7cc9', '#86bfe8', '#d9eef6']); ctx.fillRect(0, 0, W, H);
    glow(ctx, W * R(r, 0.6, 0.9), H * 0.12, S * 0.5, '#fff7d6', 0.5);
    for (let i = 0; i < 5; i++) puffCloud(ctx, r, r() * W, H * R(r, 0.12, 0.35), S * R(r, 0.25, 0.5), 'rgba(255,255,255,0.96)', 'rgba(196,214,232,0.95)');
    const hills = 5;
    for (let i = 0; i < hills; i++) {
      const t = i / (hills - 1), base = H * (0.42 + i * 0.12), ph = r() * 10;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += W / 120) ctx.lineTo(x, base - Math.sin(x / W * (2 + i) + ph) * H * 0.05 - n.fbm(x / W * 3 + i, i) * H * 0.06);
      ctx.lineTo(W, H); ctx.closePath();
      ctx.fillStyle = hsl(hue - t * 25, 45 + t * 20, 72 - t * 42); ctx.fill();
    }
    const tx = W * R(r, 0.15, 0.8), ty = H * 0.55;
    ctx.fillStyle = '#4a3326'; ctx.fillRect(tx - S * 0.008, ty - S * 0.12, S * 0.016, S * 0.13);
    for (let k = 0; k < 18; k++) ellipse(ctx, tx + R(r, -1, 1) * S * 0.07, ty - S * 0.15 + R(r, -1, 1) * S * 0.05, S * 0.05, S * 0.045, 0, hsl(hue - 10, 45, 25 + r() * 15));
    const cols = [[350, 75, 60], [45, 90, 62], [0, 0, 97], [275, 55, 66], [20, 90, 60], [200, 70, 70]];
    const N = Math.floor((W * H) / 380);
    for (let i = 0; i < N; i++) {
      const y = H * (0.5 + Math.pow(r(), 0.7) * 0.52), x = r() * W, d = (y - H * 0.5) / (H * 0.5);
      const z = n.fbm(x / W * 4, y / H * 4, 3);
      const c = cols[Math.floor(clamp(z * 1.9 - 0.3, 0, 0.999) * cols.length)];
      const rr = S * (0.002 + d * 0.007) * R(r, 0.7, 1.3);
      ctx.fillStyle = hsl(c[0] + R(r, -8, 8), c[1], c[2] + R(r, -8, 8));
      ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
      if (d > 0.5) { ctx.fillStyle = 'rgba(255,220,90,0.9)'; ctx.beginPath(); ctx.arc(x, y, rr * 0.35, 0, TAU); ctx.fill(); }
    }
  }
  function natureAutumn(ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#f6d28b', '#e9a25c', '#9b5a3a']); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = 'rgba(255,240,200,0.05)';
      const x = R(r, -0.2, 0.8) * W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + W * 0.08, 0); ctx.lineTo(x + W * 0.5, H); ctx.lineTo(x + W * 0.3, H); ctx.fill();
    }
    ctx.restore();
    const layers = 4;
    for (let L = 0; L < layers; L++) {
      const t = L / (layers - 1), count = 14 - L * 2, gy = H * (0.6 + t * 0.32);
      for (let i = 0; i < count; i++) {
        const x = r() * W, h = S * (0.25 + t * 0.35) * R(r, 0.8, 1.2), tw = S * (0.008 + t * 0.016);
        ctx.fillStyle = mix('#b88a6a', '#2b1a12', t); ctx.fillRect(x - tw / 2, gy - h * 0.55, tw, h * 0.56);
        for (let k = 0; k < 26; k++) {
          const hue = R(r, 5, 50), cx = x + R(r, -1, 1) * h * 0.28, cy = gy - h * 0.6 + R(r, -1, 1) * h * 0.22;
          ellipse(ctx, cx, cy, h * R(r, 0.06, 0.12), h * R(r, 0.05, 0.1), 0, hsl(hue, 70 - (1 - t) * 30, 58 - t * 18 + (1 - t) * 14, 0.92));
        }
      }
    }
    ctx.fillStyle = lg(ctx, 0, H * 0.8, 0, H, ['#7a3e1f', '#3b1d10']);
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * 0.86); ctx.quadraticCurveTo(W / 2, H * 0.8, W, H * 0.88); ctx.lineTo(W, H); ctx.fill();
    ctx.fillStyle = 'rgba(240,200,150,0.5)';
    ctx.beginPath(); ctx.moveTo(W * 0.46, H * 0.82); ctx.lineTo(W * 0.54, H * 0.82); ctx.lineTo(W * 0.7, H); ctx.lineTo(W * 0.3, H); ctx.fill();
    for (let i = 0; i < 1600; i++) {
      const y = H * (0.8 + r() * 0.2);
      ellipse(ctx, r() * W, y, S * 0.006, S * 0.0035, r() * TAU, hsl(R(r, 0, 50), 80, R(r, 35, 60)));
    }
  }

  /* ======================= ANIMALES ======================= */
  function koiBody(ctx, x, y, ang, L, bend) {
    const left = [], right = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const along = t * L, off = Math.sin(t * Math.PI) * bend * L;
      const w = L * 0.13 * Math.pow(Math.sin(Math.PI * (t * 0.9 + 0.06)), 0.9) * (1 - t * 0.55);
      const px = x + Math.cos(ang) * along - Math.sin(ang) * off, py = y + Math.sin(ang) * along + Math.cos(ang) * off;
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      left.push([px + nx * w, py + ny * w]); right.push([px - nx * w, py - ny * w]);
    }
    ctx.beginPath(); ctx.moveTo(left[0][0], left[0][1]);
    left.forEach((p) => ctx.lineTo(p[0], p[1]));
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath();
    return { tail: [(left[24][0] + right[24][0]) / 2, (left[24][1] + right[24][1]) / 2], fin: [left[6], right[6]] };
  }
  function animalKoi(ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = rg(ctx, W / 2, H / 2, 0, Math.hypot(W, H) / 2, ['#2a8a86', '#14555e', '#08283a']); ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(190,255,240,0.07)';
    for (let i = 0; i < 900; i++) {
      const x = r() * W, y = r() * H, a = n.fbm(x / W * 3, y / H * 3) * TAU * 2;
      ctx.lineWidth = S * 0.002 * R(r, 0.5, 2);
      ctx.beginPath(); ctx.arc(x, y, S * R(r, 0.01, 0.03), a, a + R(r, 0.6, 1.6)); ctx.stroke();
    }
    const fish = 6 + Math.floor(r() * 6);
    for (let i = 0; i < fish; i++) {
      const L = S * R(r, 0.14, 0.24), x = r() * W, y = r() * H, a = r() * TAU, b = R(r, -0.25, 0.25);
      ctx.save(); ctx.translate(S * 0.02, S * 0.03); ctx.globalAlpha = 0.3; koiBody(ctx, x, y, a, L, b); ctx.fillStyle = '#021014'; ctx.fill(); ctx.restore();
      const kind = Math.floor(r() * 4);
      const base = ['#fbf4ea', '#f07a2a', '#f5e9d8', '#e9c46a'][kind];
      const info = koiBody(ctx, x, y, a, L, b);
      ctx.fillStyle = base; ctx.fill();
      ctx.save(); ctx.clip();
      for (let k = 0; k < 7; k++) {
        const t = r();
        ellipse(ctx, x + Math.cos(a) * t * L + R(r, -0.1, 0.1) * L, y + Math.sin(a) * t * L + R(r, -0.1, 0.1) * L, L * R(r, 0.06, 0.14), L * R(r, 0.05, 0.1), r() * 3, kind === 1 ? '#fff3e6' : pick(r, ['#e2531f', '#d93a1e', '#f08a24', '#1d1715']));
      }
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x - L, y - L, L * 2, L * 2);
      ctx.restore();
      ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = base;
      info.fin.forEach((p) => ellipse(ctx, p[0], p[1], L * 0.09, L * 0.04, a + 0.9, base));
      const tx = info.tail[0], ty = info.tail[1];
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(a + 0.5) * L * 0.25, ty + Math.sin(a + 0.5) * L * 0.25, tx + Math.cos(a + 0.35) * L * 0.3, ty + Math.sin(a + 0.35) * L * 0.3);
      ctx.lineTo(tx + Math.cos(a - 0.35) * L * 0.3, ty + Math.sin(a - 0.35) * L * 0.3);
      ctx.quadraticCurveTo(tx + Math.cos(a - 0.5) * L * 0.25, ty + Math.sin(a - 0.5) * L * 0.25, tx, ty);
      ctx.fill(); ctx.restore();
    }
    const pads = 10 + Math.floor(r() * 8);
    for (let i = 0; i < pads; i++) {
      const x = r() * W, y = r() * H, rr = S * R(r, 0.04, 0.09), a = r() * TAU;
      ctx.fillStyle = 'rgba(0,20,20,0.35)'; ctx.beginPath(); ctx.arc(x + rr * 0.12, y + rr * 0.16, rr, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, rr, a + 0.25, a + TAU - 0.25); ctx.closePath();
      ctx.fillStyle = rg(ctx, x, y, 0, rr, [hsl(R(r, 95, 125), 55, 48), hsl(R(r, 100, 130), 60, 30)]); ctx.fill();
      ctx.strokeStyle = 'rgba(220,255,180,0.25)'; ctx.lineWidth = S * 0.0015;
      for (let k = 0; k < 9; k++) { const b = a + 0.4 + (k / 9) * (TAU - 0.8); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(b) * rr * 0.9, y + Math.sin(b) * rr * 0.9); ctx.stroke(); }
      if (r() < 0.4) {
        const fx = x + R(r, -0.3, 0.3) * rr, fy = y + R(r, -0.3, 0.3) * rr;
        for (let k = 0; k < 10; k++) { const b = (k / 10) * TAU; ellipse(ctx, fx + Math.cos(b) * rr * 0.22, fy + Math.sin(b) * rr * 0.22, rr * 0.28, rr * 0.11, b, hsl(335, 70, 78 + (k % 2) * 8)); }
        ellipse(ctx, fx, fy, rr * 0.12, rr * 0.12, 0, '#f6d55c');
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 6; i++) { const x = r() * W, y = r() * H; for (let k = 1; k < 4; k++) { ctx.lineWidth = S * 0.002; ctx.beginPath(); ctx.arc(x, y, k * S * 0.03, 0, TAU); ctx.stroke(); } }
  }
  function animalJelly(ctx, W, H, r) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#0b4a72', '#06294a', '#020c1d']); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) { const x = r() * W; ctx.fillStyle = 'rgba(120,200,255,0.035)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + W * 0.05, 0); ctx.lineTo(x + W * R(r, -0.1, 0.3), H); ctx.lineTo(x - W * 0.1, H); ctx.fill(); }
    ctx.restore();
    for (let i = 0; i < 1400; i++) { ctx.fillStyle = `rgba(200,230,255,${r() * 0.4})`; const s = r() * S * 0.003; ctx.fillRect(r() * W, r() * H, s, s); }
    const hues = [305, 190, 330, 265, 35, 165];
    const count = 6 + Math.floor(r() * 5);
    for (let i = 0; i < count; i++) {
      const x = r() * W, y = R(r, 0.05, 0.75) * H, s = S * R(r, 0.05, 0.13), h = pick(r, hues) + R(r, -10, 10), tilt = R(r, -0.4, 0.4);
      ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
      glow(ctx, 0, 0, s * 3, hsl(h, 90, 60), 0.35);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 10; k++) {
        const tx = (k / 9 - 0.5) * s * 1.6, len = s * R(r, 2, 4.5);
        ctx.strokeStyle = hsl(h, 80, 70, 0.35); ctx.lineWidth = s * R(r, 0.015, 0.04);
        ctx.beginPath(); ctx.moveTo(tx, s * 0.1);
        for (let j = 1; j <= 12; j++) ctx.lineTo(tx + Math.sin(j * 0.9 + k) * s * 0.18, s * 0.1 + (j / 12) * len);
        ctx.stroke();
      }
      for (let k = 0; k < 4; k++) {
        ctx.strokeStyle = hsl(h + 15, 85, 75, 0.45); ctx.lineWidth = s * 0.12;
        ctx.beginPath(); ctx.moveTo((k - 1.5) * s * 0.2, 0);
        ctx.bezierCurveTo((k - 1.5) * s * 0.4, s, (k - 1.5) * s * -0.1, s * 1.6, (k - 1.5) * s * 0.3, s * 2.2); ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(-s, 0);
      ctx.bezierCurveTo(-s, -s * 1.15, s, -s * 1.15, s, 0);
      for (let k = 8; k >= 0; k--) ctx.quadraticCurveTo(-s + (k + 0.5) * (2 * s / 9) + s * 0.11, s * 0.16, -s + k * (2 * s / 9), 0);
      ctx.fillStyle = rg(ctx, 0, -s * 0.5, 0, s * 1.1, [hsl(h, 90, 85, 0.95), hsl(h, 85, 60, 0.6), hsl(h, 85, 40, 0.25)]); ctx.fill();
      ctx.strokeStyle = hsl(h, 90, 88, 0.6); ctx.lineWidth = s * 0.03; ctx.stroke();
      for (let k = 0; k < 4; k++) ellipse(ctx, (k - 1.5) * s * 0.35, -s * 0.35, s * 0.12, s * 0.2, (k - 1.5) * 0.3, hsl(h + 30, 90, 80, 0.55));
      ctx.restore();
    }
  }
  function butterfly(ctx, r, x, y, s, rot) {
    const h = R(r, 0, 360), h2 = h + R(r, 30, 160);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(side, 1);
      ctx.beginPath(); ctx.moveTo(0, -s * 0.05);
      ctx.bezierCurveTo(s * 0.4, -s * 1.1, s * 1.25, -s * 0.9, s * 1.05, -s * 0.15);
      ctx.bezierCurveTo(s * 0.9, s * 0.1, s * 0.3, s * 0.05, 0, s * 0.02);
      ctx.fillStyle = rg(ctx, 0, 0, s * 0.1, s * 1.2, [hsl(h2, 60, 25), hsl(h, 85, 58), hsl(h, 85, 45)]); ctx.fill();
      ctx.strokeStyle = '#151010'; ctx.lineWidth = s * 0.06; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, s * 0.05);
      ctx.bezierCurveTo(s * 0.7, s * 0.1, s * 0.85, s * 0.75, s * 0.35, s * 0.8);
      ctx.bezierCurveTo(s * 0.15, s * 0.8, s * 0.05, s * 0.4, 0, s * 0.1);
      ctx.fillStyle = rg(ctx, 0, 0, s * 0.1, s * 0.9, [hsl(h2, 60, 25), hsl(h2, 80, 55)]); ctx.fill(); ctx.stroke();
      for (let k = 0; k < 5; k++) ellipse(ctx, s * (0.55 + k * 0.12), -s * (0.75 - k * 0.14), s * 0.05, s * 0.05, 0, 'rgba(255,255,255,0.85)');
      ellipse(ctx, s * 0.5, -s * 0.4, s * 0.12, s * 0.12, 0, hsl(h2 + 40, 80, 60));
      ellipse(ctx, s * 0.5, -s * 0.4, s * 0.06, s * 0.06, 0, '#111');
      ctx.restore();
    }
    ellipse(ctx, 0, s * 0.1, s * 0.07, s * 0.45, 0, '#221a14');
    ctx.strokeStyle = '#221a14'; ctx.lineWidth = s * 0.025;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.3); ctx.quadraticCurveTo(-s * 0.15, -s * 0.7, -s * 0.3, -s * 0.8); ctx.moveTo(0, -s * 0.3); ctx.quadraticCurveTo(s * 0.15, -s * 0.7, s * 0.3, -s * 0.8); ctx.stroke();
    ctx.restore();
  }
  function animalButterflies(ctx, W, H, r) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, W, H, ['#cfe6a7', '#8cc084', '#3e7a5a']); ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) glow(ctx, r() * W, r() * H, S * R(r, 0.03, 0.12), hsl(R(r, 40, 120), 70, 85), R(r, 0.1, 0.3));
    const N = 70 + Math.floor(r() * 50);
    for (let i = 0; i < N; i++) {
      const x = r() * W, y = R(r, 0.25, 1.05) * H, s = S * R(r, 0.015, 0.045);
      ctx.strokeStyle = 'rgba(40,90,40,0.8)'; ctx.lineWidth = s * 0.15;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + R(r, -1, 1) * s, y + s * 3, x + R(r, -1, 1) * s * 2, H + 10); ctx.stroke();
      const kind = Math.floor(r() * 3), h = pick(r, [0, 45, 300, 330, 30, 200, 55]);
      if (kind === 0) {
        for (let k = 0; k < 12; k++) { const b = (k / 12) * TAU; ellipse(ctx, x + Math.cos(b) * s * 0.7, y + Math.sin(b) * s * 0.7, s * 0.7, s * 0.22, b, h === 55 ? '#fff8f0' : hsl(h, 80, 70)); }
        ellipse(ctx, x, y, s * 0.35, s * 0.35, 0, '#f2b51d');
      } else if (kind === 1) {
        for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU + 0.3; ellipse(ctx, x + Math.cos(b) * s * 0.5, y + Math.sin(b) * s * 0.5, s * 0.65, s * 0.55, b, hsl(h, 85, 52 + k * 2)); }
        ellipse(ctx, x, y, s * 0.25, s * 0.25, 0, '#2a1a1a');
      } else {
        for (let k = 0; k < 10; k++) ellipse(ctx, x + R(r, -0.15, 0.15) * s, y - k * s * 0.35, s * 0.2, s * 0.16, 0, hsl(270, 50, 55 + k * 2));
      }
    }
    const B = 6 + Math.floor(r() * 6);
    for (let i = 0; i < B; i++) butterfly(ctx, r, r() * W, R(r, 0.1, 0.8) * H, S * R(r, 0.05, 0.1), R(r, -0.6, 0.6));
  }
  function animalFlamingos(ctx, W, H, r) {
    const S = Math.min(W, H), hy = H * R(r, 0.45, 0.55);
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#8fb3e6', '#d7b4d8', '#f5b7a0', '#ffd8a8']); ctx.fillRect(0, 0, W, hy);
    const sx = W * R(r, 0.2, 0.8);
    glow(ctx, sx, hy - S * 0.05, S * 0.5, '#fff1d6', 0.5);
    ellipse(ctx, sx, hy - S * 0.05, S * 0.08, S * 0.08, 0, '#fff4df');
    ctx.fillStyle = '#6e5b7c';
    ctx.beginPath(); ctx.moveTo(0, hy);
    for (let x = 0; x <= W; x += W / 60) ctx.lineTo(x, hy - S * 0.015 - Math.abs(Math.sin(x * 0.01 + r())) * S * 0.02);
    ctx.lineTo(W, hy); ctx.fill();
    reflect(ctx, W, H, hy, 0.7, 'rgba(70,110,170,0.25)');
    ripples(ctx, r, W, H, hy, 900, 'rgba(255,255,255,0.18)');
    const birds = [];
    for (let i = 0; i < 6 + Math.floor(r() * 7); i++) birds.push({ x: r() * W, y: hy + R(r, 0.05, 0.42) * H });
    birds.sort((a, b) => a.y - b.y);
    birds.forEach((b) => {
      const s = S * 0.06 * (0.5 + (b.y - hy) / (H - hy) * 1.2), dir = r() < 0.5 ? -1 : 1;
      const draw = (flip) => {
        ctx.save(); ctx.translate(b.x, b.y); ctx.scale(dir, flip);
        ctx.strokeStyle = '#3a2028'; ctx.lineWidth = s * 0.05;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 1.6); ctx.moveTo(s * 0.1, 0); ctx.lineTo(s * 0.1, -s * 0.9); ctx.lineTo(s * 0.35, -s * 1.2); ctx.stroke();
        ellipse(ctx, s * 0.05, -s * 2, s * 0.6, s * 0.38, -0.15, lg(ctx, 0, -s * 2.4, 0, -s * 1.6, ['#ff9fb2', '#f0607c']));
        ellipse(ctx, -s * 0.15, -s * 2.05, s * 0.4, s * 0.22, -0.3, '#e04d6c');
        ctx.strokeStyle = '#f37c95'; ctx.lineWidth = s * 0.14; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 2.1); ctx.bezierCurveTo(s * 1.1, -s * 2.6, s * 0.2, -s * 3.1, s * 0.6, -s * 3.6); ctx.stroke();
        ellipse(ctx, s * 0.66, -s * 3.62, s * 0.16, s * 0.13, 0, '#f68aa0');
        ctx.fillStyle = '#211'; ctx.beginPath(); ctx.moveTo(s * 0.78, -s * 3.66); ctx.lineTo(s * 1.02, -s * 3.4); ctx.lineTo(s * 0.8, -s * 3.52); ctx.fill();
        ctx.restore();
      };
      ctx.globalAlpha = 0.3; draw(-1); ctx.globalAlpha = 1; draw(1);
    });
  }

  /* ======================= ANIME ORIGINAL ======================= */
  function animeSummer(ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#1d4fa3', '#2f86d6', '#7cc6ee', '#d6f1fb']); ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) {
      const cx = W * R(r, 0.1, 0.9), cy = H * R(r, 0.45, 0.7), w = S * R(r, 0.6, 1.1);
      for (let l = 0; l < 3; l++) puffCloud(ctx, r, cx + R(r, -0.2, 0.2) * w, cy - l * w * 0.18, w * (1 - l * 0.25), l === 2 ? '#ffffff' : '#f7fbff', l === 0 ? '#9fb7d8' : '#c4d5ec', 18);
    }
    for (let i = 0; i < 12; i++) { ctx.globalAlpha = 0.5; ellipse(ctx, r() * W, H * R(r, 0.05, 0.35), S * R(r, 0.05, 0.2), S * 0.012, 0, '#fff'); }
    ctx.globalAlpha = 1;
    const fx = W * R(r, 0.65, 0.95), fy = H * 0.1;
    glow(ctx, fx, fy, S * 0.6, '#fffbe8', 0.55);
    for (let k = 1; k < 5; k++) glow(ctx, fx - (fx - W / 2) * k * 0.35, fy + (H * 0.5 - fy) * k * 0.35, S * 0.03 * k, hsl(40 + k * 40, 90, 75), 0.3);
    const base = H * 0.78;
    for (let i = 0; i < 2; i++) {
      let x = -10;
      while (x < W) {
        const w = S * R(r, 0.06, 0.14), h = S * R(r, 0.05, 0.12) + i * S * 0.03, y = base + i * H * 0.07;
        ctx.fillStyle = hsl(205 - i * 10, 30, 45 - i * 14); ctx.fillRect(x, y - h, w, h + H);
        ctx.fillStyle = hsl(r() < 0.5 ? 205 : 15, 35, 35 - i * 10);
        ctx.beginPath(); ctx.moveTo(x - w * 0.08, y - h); ctx.lineTo(x + w / 2, y - h - w * 0.3); ctx.lineTo(x + w * 1.08, y - h); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        for (let k = 0; k < 3; k++) ctx.fillRect(x + w * (0.15 + k * 0.28), y - h * 0.65, w * 0.12, h * 0.2);
        x += w + S * 0.005;
      }
    }
    const poles = [W * R(r, 0.05, 0.3), W * R(r, 0.55, 0.9)];
    ctx.strokeStyle = '#1f2a3a';
    poles.forEach((px) => {
      ctx.lineWidth = S * 0.012; ctx.beginPath(); ctx.moveTo(px, H); ctx.lineTo(px, H * 0.18); ctx.stroke();
      ctx.lineWidth = S * 0.006; for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(px - S * 0.05, H * (0.22 + k * 0.05)); ctx.lineTo(px + S * 0.05, H * (0.22 + k * 0.05)); ctx.stroke(); }
    });
    ctx.lineWidth = S * 0.0025;
    for (let k = 0; k < 6; k++) {
      const y0 = H * (0.22 + (k % 2) * 0.05), dx = (k - 2.5) * S * 0.015;
      ctx.beginPath(); ctx.moveTo(-10, y0 + H * 0.12 + dx); ctx.quadraticCurveTo(poles[0] / 2, y0 + H * 0.16, poles[0] + dx, y0);
      ctx.quadraticCurveTo((poles[0] + poles[1]) / 2, y0 + H * 0.12, poles[1] + dx, y0);
      ctx.quadraticCurveTo((poles[1] + W) / 2, y0 + H * 0.12, W + 10, y0 + H * 0.05); ctx.stroke();
    }
    ctx.strokeStyle = '#223'; ctx.lineWidth = S * 0.003;
    for (let i = 0; i < 9; i++) { const x = W * R(r, 0.2, 0.8), y = H * R(r, 0.08, 0.3), s = S * 0.012; ctx.beginPath(); ctx.moveTo(x - s, y - s * 0.4); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.6, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.6, x + s, y - s * 0.4); ctx.stroke(); }
  }
  function sakuraBranch(ctx, r, x, y, ang, len, w, depth, blossoms) {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    ctx.strokeStyle = '#2b1a20'; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + x2) / 2 + R(r, -1, 1) * len * 0.15, (y + y2) / 2 + R(r, -1, 1) * len * 0.15, x2, y2); ctx.stroke();
    if (depth <= 0) { blossoms.push([x2, y2]); return; }
    const k = 2 + (r() < 0.35 ? 1 : 0);
    for (let i = 0; i < k; i++) sakuraBranch(ctx, r, x2, y2, ang + R(r, -0.7, 0.7), len * R(r, 0.62, 0.8), w * 0.68, depth - 1, blossoms);
    if (depth < 3) blossoms.push([x2, y2]);
  }
  function animeSakura(ctx, W, H, r) {
    const S = Math.min(W, H), hy = H * 0.68;
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#2c2152', '#6b3a7a', '#d9688a', '#ffb98a']); ctx.fillRect(0, 0, W, H);
    stars(ctx, r, W, H, 400, hy * 0.4, S / 900);
    const sx = W * R(r, 0.3, 0.7);
    glow(ctx, sx, hy, S * 0.6, '#ffcf9a', 0.55);
    ellipse(ctx, sx, hy - S * 0.02, S * 0.09, S * 0.09, 0, '#ffe2b8');
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = mix('#a5658e', '#3a2547', i / 2);
      ctx.beginPath(); ctx.moveTo(0, hy);
      for (let x = 0; x <= W; x += W / 50) ctx.lineTo(x, hy - S * (0.05 + i * 0.03) * (0.5 + Math.sin(x / W * (3 + i) + i * 4 + r()) * 0.5));
      ctx.lineTo(W, hy); ctx.fill();
    }
    reflect(ctx, W, H, hy, 0.55, 'rgba(40,20,60,0.35)');
    ripples(ctx, r, W, H, hy, 500, 'rgba(255,200,180,0.2)');
    for (let i = 0; i < 9; i++) { const x = W * (i + 0.5) / 9, y = hy + H * 0.02; glow(ctx, x, y, S * 0.05, '#ffb35a', 0.8); ellipse(ctx, x, y, S * 0.008, S * 0.012, 0, '#ffd08a'); }
    const blossoms = [];
    const left = r() < 0.5;
    sakuraBranch(ctx, r, left ? -S * 0.05 : W + S * 0.05, H * R(r, 0.05, 0.35), left ? R(r, -0.1, 0.4) : Math.PI - R(r, -0.1, 0.4), S * 0.32, S * 0.04, 5, blossoms);
    sakuraBranch(ctx, r, left ? W * 0.1 : W * 0.9, -S * 0.05, Math.PI / 2 + (left ? 0.3 : -0.3), S * 0.2, S * 0.02, 4, blossoms);
    blossoms.forEach(([x, y]) => {
      for (let k = 0; k < 9; k++) ellipse(ctx, x + R(r, -1, 1) * S * 0.035, y + R(r, -1, 1) * S * 0.03, S * R(r, 0.008, 0.016), S * R(r, 0.008, 0.014), 0, hsl(R(r, 330, 352), R(r, 60, 85), R(r, 75, 90), 0.92));
    });
    for (let i = 0; i < 500; i++) ellipse(ctx, r() * W, r() * H, S * 0.005, S * 0.0028, r() * TAU, hsl(340, 75, R(r, 78, 92), R(r, 0.5, 0.95)));
  }
  function animeStarry(ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#070726', '#1a1752', '#4a2f7a', '#8c5a9e']); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(R(r, -0.8, -0.3));
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 160; i++) { const x = R(r, -1, 1) * W, y = (r() - 0.5) * S * 0.25 * (1 + n(i, 1)); glow(ctx, x, y, S * R(r, 0.03, 0.09), hsl(R(r, 200, 320), 70, 70), 0.08); }
    for (let i = 0; i < 4000; i++) { const x = R(r, -1, 1) * W, y = (r() + r() + r() - 1.5) * S * 0.15; ctx.fillStyle = `rgba(255,255,255,${r() * 0.6})`; const s = r() * S * 0.0022; ctx.fillRect(x, y, s, s); }
    ctx.restore();
    stars(ctx, r, W, H, (W * H) / 700, H, S / 800);
    for (let i = 0; i < 2; i++) { const x = W * R(r, 0.2, 0.8), y = H * R(r, 0.1, 0.35), l = S * 0.25; ctx.strokeStyle = lg(ctx, x, y, x - l, y + l * 0.4, ['rgba(255,255,255,0.9)', 'rgba(255,255,255,0)']); ctx.lineWidth = S * 0.003; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l, y + l * 0.4); ctx.stroke(); }
    const hy = H * 0.74;
    ctx.fillStyle = '#0d0b1d';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += W / 100) ctx.lineTo(x, hy - Math.sin(x / W * Math.PI) * H * 0.08 - n.fbm(x / W * 4, 3) * H * 0.04);
    ctx.lineTo(W, H); ctx.fill();
    ctx.strokeStyle = '#141029'; ctx.lineWidth = S * 0.002;
    for (let x = 0; x < W; x += S * 0.004) { const y = hy - Math.sin(x / W * Math.PI) * H * 0.08 - n.fbm(x / W * 4, 3) * H * 0.04 + 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R(r, -1, 1) * S * 0.006, y - S * R(r, 0.006, 0.02)); ctx.stroke(); }
    const hx = W * R(r, 0.25, 0.75), hY = hy - H * 0.08;
    ctx.fillStyle = '#1b1530'; ctx.fillRect(hx - S * 0.05, hY - S * 0.05, S * 0.1, S * 0.07);
    ctx.beginPath(); ctx.moveTo(hx - S * 0.065, hY - S * 0.05); ctx.lineTo(hx, hY - S * 0.1); ctx.lineTo(hx + S * 0.065, hY - S * 0.05); ctx.fill();
    glow(ctx, hx, hY - S * 0.02, S * 0.12, '#ffc66b', 0.6);
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(hx - S * 0.03, hY - S * 0.03, S * 0.018, S * 0.02); ctx.fillRect(hx + S * 0.012, hY - S * 0.03, S * 0.018, S * 0.02);
    for (let i = 0; i < 60; i++) glow(ctx, r() * W, H * R(r, 0.72, 1), S * R(r, 0.006, 0.018), '#d8ff8a', R(r, 0.4, 0.9));
  }

  /* ======================= FANTASÍA MEDIEVAL ======================= */
  function tower(ctx, r, x, base, w, h, stone, roof, lit) {
    ctx.fillStyle = lg(ctx, x - w / 2, 0, x + w / 2, 0, [mix(stone, '#ffffff', 0.15), stone, mix(stone, '#000000', 0.35)]);
    ctx.fillRect(x - w / 2, base - h, w, h);
    if (r() < 0.55) {
      ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - w * 0.62, base - h); ctx.lineTo(x, base - h - w * R(r, 1.1, 1.8)); ctx.lineTo(x + w * 0.62, base - h); ctx.fill();
      ctx.strokeStyle = '#2a1d1a'; ctx.lineWidth = w * 0.03; ctx.beginPath(); ctx.moveTo(x, base - h - w * 1.1); ctx.lineTo(x, base - h - w * 2.1); ctx.stroke();
      ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x, base - h - w * 2.1); ctx.lineTo(x + w * 0.4, base - h - w * 1.95); ctx.lineTo(x, base - h - w * 1.8); ctx.fill();
    } else {
      ctx.fillStyle = stone;
      for (let k = 0; k < 5; k++) if (k % 2 === 0) ctx.fillRect(x - w / 2 + (k * w) / 5, base - h - w * 0.15, w / 5, w * 0.16);
    }
    for (let k = 0; k < Math.floor(h / (w * 0.9)); k++) {
      if (r() < 0.6) {
        const wy = base - h + w * 0.5 + k * w * 0.9;
        if (lit) glow(ctx, x, wy, w * 0.5, '#ffb347', 0.5);
        ctx.fillStyle = lit ? '#ffcf73' : '#1b1712';
        ctx.beginPath(); ctx.moveTo(x - w * 0.1, wy + w * 0.18); ctx.lineTo(x - w * 0.1, wy); ctx.arc(x, wy, w * 0.1, Math.PI, 0); ctx.lineTo(x + w * 0.1, wy + w * 0.18); ctx.fill();
      }
    }
  }
  function fantasyCastle(ctx, W, H, r, n) {
    const S = Math.min(W, H), night = r() < 0.65;
    const sky = night ? ['#050816', '#14204a', '#3a3f7a', '#7d6aa0'] : ['#3c2a5c', '#a34b6b', '#f08a5d', '#ffd59e'];
    ctx.fillStyle = lg(ctx, 0, 0, 0, H * 0.8, sky); ctx.fillRect(0, 0, W, H);
    if (night) stars(ctx, r, W, H, (W * H) / 800, H * 0.6, S / 900);
    const mx = W * R(r, 0.15, 0.85), my = H * R(r, 0.12, 0.3), mr = S * R(r, 0.07, 0.12);
    glow(ctx, mx, my, mr * 6, night ? '#c9d6ff' : '#ffe1b0', 0.35);
    ellipse(ctx, mx, my, mr, mr, 0, night ? '#f2f0e6' : '#fff1d0');
    for (let i = 0; i < 9; i++) ellipse(ctx, mx + R(r, -0.6, 0.6) * mr, my + R(r, -0.6, 0.6) * mr, mr * R(r, 0.06, 0.2), mr * R(r, 0.06, 0.2), 0, 'rgba(150,150,170,0.25)');
    for (let i = 0; i < 8; i++) { ctx.globalAlpha = R(r, 0.2, 0.5); ellipse(ctx, r() * W, H * R(r, 0.15, 0.5), S * R(r, 0.15, 0.4), S * R(r, 0.02, 0.05), 0, night ? '#5a6a9a' : '#f6a37c'); }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++) ridge(ctx, W, H, n, { y: H * (0.62 + i * 0.05), amp: H * (0.25 - i * 0.05), freq: 2 + i, off: i * 13 + r() * 20, sharp: true, color: mix(night ? '#3a4470' : '#8a4f6e', night ? '#0f142a' : '#2e1b2e', i / 2) });
    const left = r() < 0.5, cx0 = left ? W * 0.08 : W * 0.38, cx1 = cx0 + W * 0.52, plateau = H * 0.55;
    ctx.fillStyle = night ? '#1a1c2e' : '#3a2433';
    ctx.beginPath(); ctx.moveTo(cx0 - W * 0.05, H); ctx.lineTo(cx0, plateau);
    for (let x = cx0; x <= cx1; x += W / 60) ctx.lineTo(x, plateau + n(x / W * 20, 5) * S * 0.02);
    ctx.lineTo(cx1 + W * 0.06, H); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = S * 0.003;
    for (let i = 0; i < 160; i++) { const x = R(r, cx0, cx1), y = R(r, plateau, H); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R(r, -1, 1) * S * 0.03, y + S * R(r, 0.01, 0.04)); ctx.stroke(); }
    const stone = night ? '#59607e' : '#8a6d73', roof = pick(r, ['#2c3f7a', '#7a2c3a', '#2f5a4a', '#3a2f6a']);
    ctx.fillStyle = stone; ctx.fillRect(cx0 + W * 0.05, plateau - S * 0.12, cx1 - cx0 - W * 0.1, S * 0.12);
    for (let x = cx0 + W * 0.05; x < cx1 - W * 0.05; x += S * 0.02) ctx.fillRect(x, plateau - S * 0.14, S * 0.01, S * 0.02);
    const T = 4 + Math.floor(r() * 4), towers = [];
    for (let i = 0; i < T; i++) towers.push({ x: lerp(cx0 + W * 0.06, cx1 - W * 0.06, i / (T - 1)) + R(r, -1, 1) * S * 0.02, w: S * R(r, 0.04, 0.08), h: S * R(r, 0.18, 0.42) });
    towers.sort((a, b) => b.h - a.h).forEach((t) => tower(ctx, r, t.x, plateau, t.w, t.h, stone, roof, true));
    const wf = left ? cx1 - W * 0.04 : cx0 + W * 0.04;
    ctx.fillStyle = lg(ctx, 0, plateau, 0, H, ['rgba(200,230,255,0.85)', 'rgba(160,200,255,0.4)']);
    ctx.fillRect(wf - S * 0.015, plateau + S * 0.03, S * 0.03, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = S * 0.002;
    for (let i = 0; i < 40; i++) { const x = wf + R(r, -1, 1) * S * 0.013; ctx.beginPath(); ctx.moveTo(x, plateau + S * 0.03 + r() * H * 0.3); ctx.lineTo(x, plateau + r() * H); ctx.stroke(); }
    for (let i = 0; i < 2; i++) for (let k = 0; k < W / (S * 0.03); k++) pine(ctx, r() * W, H * (0.92 + i * 0.06), S * R(r, 0.1, 0.2) * (1 + i * 0.4), mix(night ? '#0e1426' : '#251626', '#000', 0.2 + i * 0.4));
    const dx = mx + R(r, -1, 1) * S * 0.25, dy = my + R(r, 0.1, 0.25) * S, ds = S * R(r, 0.05, 0.08);
    ctx.fillStyle = '#0b0a14';
    ctx.beginPath(); ctx.moveTo(dx - ds, dy); ctx.quadraticCurveTo(dx, dy - ds * 0.3, dx + ds, dy - ds * 0.1); ctx.quadraticCurveTo(dx + ds * 1.3, dy - ds * 0.3, dx + ds * 1.5, dy - ds * 0.15); ctx.lineTo(dx + ds, dy + ds * 0.05); ctx.quadraticCurveTo(dx, dy + ds * 0.2, dx - ds, dy); ctx.fill();
    ctx.beginPath(); ctx.moveTo(dx - ds * 0.9, dy); ctx.quadraticCurveTo(dx - ds * 1.8, dy + ds * 0.3, dx - ds * 2.2, dy - ds * 0.2); ctx.quadraticCurveTo(dx - ds * 1.6, dy + ds * 0.05, dx - ds * 0.9, dy); ctx.fill();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(dx, dy - ds * 0.1); ctx.lineTo(dx + s * ds * 0.6, dy - ds * 1.3); ctx.lineTo(dx + s * ds * 0.3, dy - ds * 0.9); ctx.lineTo(dx + s * ds * 0.1, dy - ds * 1.1); ctx.lineTo(dx + ds * 0.3, dy - ds * 0.1); ctx.fill(); }
  }
  function fantasyIslands(ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#7fb4e8', '#b7d6f0', '#f3e1d6', '#f7c9b6']); ctx.fillRect(0, 0, W, H);
    glow(ctx, W * R(r, 0.2, 0.8), H * 0.15, S * 0.7, '#fff6dc', 0.5);
    for (let i = 0; i < 6; i++) puffCloud(ctx, r, r() * W, H * R(r, 0.8, 1.0), S * R(r, 0.4, 0.8), 'rgba(255,255,255,0.95)', 'rgba(210,200,220,0.95)', 16);
    const isl = [];
    for (let i = 0; i < 3 + Math.floor(r() * 4); i++) isl.push({ x: r() * W, y: H * R(r, 0.2, 0.7), w: S * R(r, 0.12, 0.35) });
    isl.sort((a, b) => a.w - b.w).forEach((I, idx) => {
      const { x, y, w } = I, fade = 1 - idx / isl.length;
      ctx.beginPath(); ctx.moveTo(x - w / 2, y);
      for (let k = 0; k <= 12; k++) { const t = k / 12; ctx.lineTo(x - w / 2 + t * w, y + Math.sin(t * Math.PI) * w * R(r, 0.5, 0.9) + R(r, 0, w * 0.06)); }
      ctx.closePath();
      ctx.fillStyle = lg(ctx, 0, y, 0, y + w * 0.8, ['#8a6a54', '#5a3f34', '#3a2a2a']); ctx.fill();
      ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = w * 0.015;
      for (let k = 1; k < 7; k++) { ctx.beginPath(); ctx.moveTo(x - w, y + k * w * 0.08); ctx.lineTo(x + w, y + k * w * 0.08 + R(r, -1, 1) * w * 0.02); ctx.stroke(); }
      ctx.restore();
      ellipse(ctx, x, y, w * 0.52, w * 0.07, 0, hsl(R(r, 90, 120), 50, 45));
      for (let k = 0; k < 5; k++) { const tx = x + R(r, -0.4, 0.4) * w; ctx.fillStyle = '#4a3428'; ctx.fillRect(tx - w * 0.006, y - w * 0.08, w * 0.012, w * 0.08); ellipse(ctx, tx, y - w * 0.1, w * 0.05, w * 0.05, 0, hsl(R(r, 90, 140), 45, R(r, 30, 45))); }
      if (r() < 0.6) tower(ctx, r, x + R(r, -0.2, 0.2) * w, y, w * 0.08, w * 0.3, '#d9c8b4', pick(r, ['#3a5a9a', '#9a3a4a']), false);
      if (r() < 0.7) { const wx = x + (r() < 0.5 ? -1 : 1) * w * 0.4; ctx.fillStyle = lg(ctx, 0, y, 0, y + H * 0.4, ['rgba(230,245,255,0.9)', 'rgba(230,245,255,0)']); ctx.fillRect(wx - w * 0.015, y, w * 0.03, H * 0.4); }
      ctx.globalAlpha = 1 - fade * 0.15;
    });
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#3a3040'; ctx.lineWidth = S * 0.003;
    for (let i = 0; i < 12; i++) { const x = r() * W, y = H * R(r, 0.05, 0.4), s = S * 0.012; ctx.beginPath(); ctx.moveTo(x - s, y - s * 0.4); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.6, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.6, x + s, y - s * 0.4); ctx.stroke(); }
  }

  /* ======================= UNIVERSO ======================= */
  function spaceNebula(ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = '#02030a'; ctx.fillRect(0, 0, W, H);
    const h1 = R(r, 0, 360), h2 = h1 + R(r, 60, 180), h3 = h1 + R(r, 180, 260);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 260; i++) {
      const t = r(), x = W * (0.1 + 0.8 * t) + (n.fbm(t * 3, 1) - 0.5) * W * 0.6, y = H * 0.5 + (n.fbm(t * 3, 7) - 0.5) * H * 1.1;
      const hh = pick(r, [h1, h2, h3]);
      glow(ctx, x, y, S * R(r, 0.04, 0.22), hsl(hh, 80, R(r, 45, 65)), R(r, 0.05, 0.13), false);
    }
    ctx.restore();
    for (let i = 0; i < 90; i++) { ctx.globalAlpha = R(r, 0.15, 0.35); ellipse(ctx, r() * W, r() * H, S * R(r, 0.05, 0.2), S * R(r, 0.005, 0.02), r() * Math.PI, '#000'); }
    ctx.globalAlpha = 1;
    const gx = W * R(r, 0.2, 0.8), gy = H * R(r, 0.25, 0.75), gr = S * R(r, 0.12, 0.25), arms = 2 + Math.floor(r() * 3), tilt = r() * Math.PI;
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(tilt); ctx.scale(1, R(r, 0.35, 0.7)); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, 0, gr * 0.6, '#ffe2b0', 0.7, false);
    for (let i = 0; i < 9000; i++) {
      const arm = i % arms, th = r() * 4.2, rr = gr * 0.08 * Math.exp(0.55 * th);
      if (rr > gr * 1.3) continue;
      const a = th + (arm * TAU) / arms + R(r, -0.35, 0.35) * (1 - rr / gr / 2);
      const x = Math.cos(a) * rr + R(r, -1, 1) * gr * 0.04, y = Math.sin(a) * rr + R(r, -1, 1) * gr * 0.04;
      ctx.fillStyle = rr < gr * 0.3 ? 'rgba(255,225,180,0.5)' : `hsla(${R(r, 190, 230)},80%,${R(r, 65, 90)}%,0.45)`;
      const s = r() * S * 0.0025; ctx.fillRect(x, y, s, s);
    }
    ctx.restore();
    stars(ctx, r, W, H, (W * H) / 350, H, S / 900);
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = r() * H, s = S * R(r, 0.004, 0.012), c = hsl(R(r, 180, 240), 80, 85);
      glow(ctx, x, y, s * 5, c, 0.6);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = s * 0.15;
      ctx.beginPath(); ctx.moveTo(x - s * 4, y); ctx.lineTo(x + s * 4, y); ctx.moveTo(x, y - s * 4); ctx.lineTo(x, y + s * 4); ctx.stroke();
    }
  }
  function spacePlanet(ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, W, H, ['#03040c', '#0a0b1e', '#05040c']); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const nh = R(r, 180, 330);
    for (let i = 0; i < 80; i++) glow(ctx, r() * W, r() * H, S * R(r, 0.05, 0.2), hsl(nh + R(r, -30, 30), 70, 50), 0.05, false);
    ctx.restore();
    stars(ctx, r, W, H, (W * H) / 400, H, S / 900);
    const pal = pick(r, [['#e8c9a0', '#c98a56', '#f3e2c4', '#a85a32', '#d9a877'], ['#a8d8f0', '#5f9cc9', '#d8f0ff', '#3d6aa0', '#7fc0e0'], ['#c9a0e8', '#8a5fc9', '#e8d8ff', '#5a3d8a', '#b07fd0'], ['#b8e0a0', '#6aa05a', '#e0f0c8', '#3d6a3a', '#9ccf7f']]);
    const px = W * R(r, 0.3, 0.7), py = H * R(r, 0.4, 0.65), pr = S * R(r, 0.22, 0.34), tilt = R(r, -0.5, 0.5), rings = r() < 0.75;
    const ring = (front) => {
      ctx.save(); ctx.translate(px, py); ctx.rotate(tilt);
      ctx.beginPath(); ctx.rect(-pr * 3, front ? 0 : -pr * 3, pr * 6, pr * 3); ctx.clip();
      for (let k = 0; k < 28; k++) {
        const rr = pr * (1.35 + k * 0.035);
        ctx.strokeStyle = mix(pal[k % 5], '#ffffff', 0.2, R(r, 0.15, 0.55)); ctx.lineWidth = pr * R(r, 0.01, 0.035);
        ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * 0.24, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    };
    if (rings) ring(false);
    ctx.save(); ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.clip();
    ctx.translate(px, py); ctx.rotate(tilt);
    let y = -pr;
    while (y < pr) {
      const h = pr * R(r, 0.03, 0.12), c = pick(r, pal);
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-pr, y);
      for (let x = -pr; x <= pr; x += pr / 30) ctx.lineTo(x, y + (n(x / pr * 4, y / pr * 9) - 0.5) * h * 0.8);
      ctx.lineTo(pr, y + h + 2); ctx.lineTo(-pr, y + h + 2); ctx.fill();
      y += h;
    }
    ellipse(ctx, pr * R(r, -0.4, 0.4), pr * R(r, -0.4, 0.4), pr * 0.16, pr * 0.07, 0, mix(pal[3], '#ffffff', 0.3));
    ctx.restore();
    const lx = px - pr * 0.5, ly = py - pr * 0.5;
    ctx.fillStyle = rg(ctx, lx, ly, pr * 0.2, pr * 2.1, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.92)']);
    ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
    ctx.strokeStyle = mix(pal[0], '#ffffff', 0.4, 0.5); ctx.lineWidth = pr * 0.02; ctx.beginPath(); ctx.arc(px, py, pr, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke();
    if (rings) ring(true);
    for (let i = 0; i < 3; i++) {
      const mx = W * r(), my = H * r(), mr = S * R(r, 0.015, 0.05);
      ellipse(ctx, mx, my, mr, mr, 0, pick(r, ['#9a8f86', '#c7b9a6', '#7d8aa0']));
      ctx.fillStyle = rg(ctx, mx - mr * 0.5, my - mr * 0.5, mr * 0.1, mr * 2, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.85)']); ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();
    }
  }

  /* ======================= CIUDADES ======================= */
  function cityNight(ctx, W, H, r) {
    const S = Math.min(W, H), hy = H * R(r, 0.66, 0.74);
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#0b1030', '#262a63', '#6a3f7a', '#e0846a']); ctx.fillRect(0, 0, W, H);
    stars(ctx, r, W, H, 500, hy * 0.5, S / 900);
    const mx = W * R(r, 0.1, 0.9); glow(ctx, mx, H * 0.15, S * 0.25, '#dfe6ff', 0.4); ellipse(ctx, mx, H * 0.15, S * 0.035, S * 0.035, 0, '#f3f3ea');
    const winCols = ['#ffd58a', '#ffe9b8', '#ffc46b', '#bfe3ff', '#fff4d6'];
    for (let L = 0; L < 3; L++) {
      let x = -S * 0.02;
      const t = L / 2;
      while (x < W) {
        const w = S * R(r, 0.04, 0.11), h = H * R(r, 0.12, 0.45) * (1 - t * 0.35);
        const top = hy - h;
        ctx.fillStyle = mix('#3d3f72', '#0c0f22', t); ctx.fillRect(x, top, w, h + 2);
        if (r() < 0.3) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + w / 2, top - w * R(r, 0.3, 1.2)); ctx.lineTo(x + w, top); ctx.fill(); }
        if (r() < 0.35) { ctx.fillRect(x + w / 2 - S * 0.002, top - S * 0.06, S * 0.004, S * 0.06); glow(ctx, x + w / 2, top - S * 0.06, S * 0.012, '#ff4a4a', 0.9); }
        if (L > 0) {
          const cw = S * 0.009, ch = S * 0.012;
          for (let wy = top + ch; wy < hy - ch; wy += ch * 1.8) for (let wx = x + cw * 0.6; wx < x + w - cw; wx += cw * 1.7) {
            if (r() < 0.38) { ctx.fillStyle = pick(r, winCols); ctx.globalAlpha = R(r, 0.6, 1); ctx.fillRect(wx, wy, cw, ch); ctx.globalAlpha = 1; }
          }
        }
        x += w + S * R(r, 0, 0.01);
      }
    }
    reflect(ctx, W, H, hy, 0.6, 'rgba(10,15,40,0.45)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 1600; i++) { const y = hy + Math.pow(r(), 1.3) * (H - hy), x = r() * W; ctx.fillStyle = `rgba(255,${190 + r() * 60},${120 + r() * 100},${r() * 0.18})`; ctx.fillRect(x, y, S * R(r, 0.005, 0.03), S * 0.0025); }
    ctx.restore();
    const bx0 = W * R(r, -0.1, 0.2), bx1 = W * R(r, 0.8, 1.1), by = hy + H * 0.06;
    ctx.strokeStyle = '#14152b'; ctx.lineWidth = S * 0.012;
    ctx.beginPath(); ctx.moveTo(bx0, by); ctx.lineTo(bx1, by); ctx.stroke();
    ctx.lineWidth = S * 0.005; ctx.beginPath(); ctx.moveTo(bx0, by); ctx.quadraticCurveTo((bx0 + bx1) / 2, by - H * 0.22, bx1, by); ctx.stroke();
    for (let i = 0; i <= 30; i++) { const t = i / 30, x = lerp(bx0, bx1, t); glow(ctx, x, by - S * 0.006, S * 0.012, '#ffd27a', 0.8); }
  }
  function cityMed(ctx, W, H, r) {
    const S = Math.min(W, H), sea = H * R(r, 0.3, 0.42);
    ctx.fillStyle = lg(ctx, 0, 0, 0, sea, ['#3d8fd6', '#8cc8f0', '#e1f2fa']); ctx.fillRect(0, 0, W, sea);
    ctx.fillStyle = lg(ctx, 0, sea, 0, H, ['#1f78b8', '#0d4f86']); ctx.fillRect(0, sea, W, H);
    ctx.fillStyle = '#8aa6b8'; ctx.beginPath(); ctx.moveTo(W * R(r, 0.5, 0.7), sea); ctx.quadraticCurveTo(W * 0.85, sea - H * 0.07, W * 1.05, sea); ctx.fill();
    for (let i = 0; i < 500; i++) { ctx.fillStyle = `rgba(255,255,255,${r() * 0.5})`; ctx.fillRect(r() * W, sea + r() * H * 0.3, S * 0.008, S * 0.0015); }
    for (let i = 0; i < 3; i++) puffCloud(ctx, r, r() * W, sea * R(r, 0.3, 0.7), S * R(r, 0.2, 0.35), 'rgba(255,255,255,0.95)', 'rgba(220,230,240,0.95)');
    const doors = ['#1f5fae', '#2a8a9e', '#c0542f', '#1d3f7a', '#e0a530', '#3a7a4a'];
    const u = S * 0.045;
    for (let row = 0; row < 14; row++) {
      const y = sea + H * 0.04 + row * u * 0.85, slope = (row / 14);
      const xs = []; let x = -u + R(r, 0, u) - slope * W * 0.05;
      while (x < W * (0.55 + slope * 0.55)) { xs.push(x); x += u * R(r, 0.9, 1.6); }
      xs.forEach((hx) => {
        const w = u * R(r, 0.8, 1.4), h = u * R(r, 0.7, 1.2), side = w * 0.3, warm = R(r, 0, 10);
        ctx.fillStyle = hsl(30, 30, 97 - warm); ctx.fillRect(hx, y - h, w, h + u);
        ctx.fillStyle = hsl(215, 20, 80 - warm); ctx.fillRect(hx + w, y - h + side * 0.2, side, h + u);
        if (r() < 0.18) { ctx.fillStyle = lg(ctx, hx, 0, hx + w, 0, ['#5aa0e0', '#1d5fb0']); ctx.beginPath(); ctx.arc(hx + w / 2, y - h, w * 0.42, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(hx + w / 2 - w * 0.02, y - h - w * 0.55, w * 0.04, w * 0.14); }
        ctx.fillStyle = pick(r, doors); ctx.fillRect(hx + w * 0.2, y - h * 0.55, w * 0.2, h * 0.55);
        if (r() < 0.8) ctx.fillRect(hx + w * 0.6, y - h * 0.75, w * 0.18, h * 0.22);
        if (r() < 0.35) for (let k = 0; k < 14; k++) ellipse(ctx, hx + R(r, 0, w), y - h + R(r, -0.1, 0.4) * h, u * 0.07, u * 0.07, 0, hsl(R(r, 310, 335), 75, R(r, 45, 65)));
      });
    }
  }

  /* ======================= CYBERPUNK ======================= */
  function glyph(ctx, r, x, y, s) {
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = Math.floor(r() * 3) / 2, b = Math.floor(r() * 3) / 2, c = Math.floor(r() * 3) / 2, d = Math.floor(r() * 3) / 2;
      ctx.moveTo(x + a * s, y + b * s); ctx.lineTo(x + c * s, y + d * s);
    }
    ctx.stroke();
  }
  function neonRect(ctx, x, y, w, h, col) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    [[10, 0.08], [5, 0.18], [2, 0.6], [1, 1]].forEach(([lw, a]) => { ctx.strokeStyle = col; ctx.globalAlpha = a; ctx.lineWidth = lw * Math.max(1, h * 0.03); ctx.strokeRect(x, y, w, h); });
    ctx.restore();
  }
  function cyberStreet(ctx, W, H, r) {
    const S = Math.min(W, H), vx = W * R(r, 0.4, 0.6), vy = H * 0.42;
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#0b0618', '#2a0f3f', '#14223f', '#060912']); ctx.fillRect(0, 0, W, H);
    glow(ctx, vx, vy, S * 0.6, '#b04aff', 0.3);
    const neon = ['#ff2fd1', '#25f4ff', '#ffe14a', '#7b5cff', '#ff5b3a', '#3aff9d'];
    for (const side of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const near = k / 5, xIn = vx + side * W * (0.05 + near * 0.02), xOut = side < 0 ? -W * 0.1 : W * 1.1;
        const x0 = lerp(xIn, xOut, near * 0.9), x1 = lerp(xIn, xOut, Math.min(1, near * 0.9 + 0.22));
        const top = H * R(r, -0.1, 0.25);
        ctx.fillStyle = mix('#2c2552', '#0a0818', near);
        ctx.beginPath(); ctx.moveTo(x0, vy - (vy - top) * 0.6); ctx.lineTo(x1, top); ctx.lineTo(x1, H); ctx.lineTo(x0, H * 0.8); ctx.fill();
        for (let i = 0; i < 60; i++) {
          const t = r(), wx = lerp(x0, x1, t), wy = R(r, top, H * 0.75);
          ctx.fillStyle = r() < 0.5 ? 'rgba(80,240,255,0.5)' : 'rgba(255,90,210,0.45)';
          ctx.fillRect(wx, wy, S * 0.004 * (1 + near * 2), S * 0.006 * (1 + near * 2));
        }
        for (let i = 0; i < 3; i++) {
          const w = S * R(r, 0.03, 0.09) * (0.5 + near * 1.5), h = w * R(r, 0.3, 2.2), sx = lerp(x0, x1, R(r, 0.1, 0.8)) - (side < 0 ? w : 0), sy = R(r, H * 0.08, H * 0.6);
          const col = pick(r, neon);
          ctx.fillStyle = 'rgba(10,5,20,0.85)'; ctx.fillRect(sx, sy, w, h);
          neonRect(ctx, sx, sy, w, h, col);
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, w * 0.04);
          const gs = Math.min(w, h) * 0.32;
          for (let gy = sy + gs * 0.4; gy < sy + h - gs; gy += gs * 1.3) for (let gx = sx + gs * 0.4; gx < sx + w - gs; gx += gs * 1.3) glyph(ctx, r, gx, gy, gs);
          ctx.restore();
          glow(ctx, sx + w / 2, sy + h / 2, Math.max(w, h) * 1.2, col, 0.18);
        }
      }
    }
    ctx.fillStyle = '#0b0918'; ctx.beginPath(); ctx.moveTo(vx - W * 0.05, vy + H * 0.2); ctx.lineTo(vx + W * 0.05, vy + H * 0.2); ctx.lineTo(W * 1.2, H); ctx.lineTo(-W * 0.2, H); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 260; i++) { const x = r() * W, y = H * R(r, 0.65, 1); ctx.fillStyle = pick(r, neon); ctx.globalAlpha = r() * 0.25; ctx.fillRect(x, y, S * 0.004, S * R(r, 0.02, 0.09)); }
    ctx.restore(); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#05040a'; ctx.lineWidth = S * 0.002;
    for (let i = 0; i < 6; i++) { const y = H * R(r, 0.05, 0.35); ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(W / 2, y + H * 0.1, W, y + R(r, -1, 1) * H * 0.05); ctx.stroke(); }
    for (let i = 0; i < 7; i++) { const x = r() * W, y = H * R(r, 0.1, 0.4); glow(ctx, x, y, S * 0.015, pick(r, ['#ff4a4a', '#fff']), 0.9); ctx.fillStyle = 'rgba(255,200,200,0.3)'; ctx.fillRect(x - S * 0.06, y - 1, S * 0.06, 2); }
    ctx.strokeStyle = 'rgba(180,200,255,0.16)'; ctx.lineWidth = S * 0.0012;
    for (let i = 0; i < 1800; i++) { const x = r() * W, y = r() * H, l = S * R(r, 0.01, 0.04); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l * 0.25, y + l); ctx.stroke(); }
  }
  function cyberSynth(ctx, W, H, r) {
    const S = Math.min(W, H), hy = H * R(r, 0.55, 0.62);
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#07011a', '#24104a', '#6b1a6e', '#ff3d7f']); ctx.fillRect(0, 0, W, hy);
    stars(ctx, r, W, H, 700, hy * 0.6, S / 900);
    const sx = W * R(r, 0.35, 0.65), sr = S * R(r, 0.16, 0.24), sy = hy - sr * 0.35;
    glow(ctx, sx, sy, sr * 2.5, '#ff6aa8', 0.4);
    ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.clip();
    ctx.fillStyle = lg(ctx, 0, sy - sr, 0, sy + sr, ['#ffe86a', '#ff9a4a', '#ff3d8f']); ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    ctx.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 8; k++) { const y = sy + sr * (0.05 + k * 0.12), h = sr * 0.015 * (k + 1); ctx.fillRect(sx - sr, y, sr * 2, h); }
    ctx.restore();
    for (let i = 0; i < 2; i++) {
      ctx.beginPath(); ctx.moveTo(0, hy);
      const pts = [];
      for (let x = 0; x <= W; x += W / 14) { const y = hy - (r() * 0.7 + 0.3) * H * (0.14 - i * 0.05) * (0.4 + Math.abs(x - sx) / W * 1.5); pts.push([x, y]); ctx.lineTo(x, y); }
      ctx.lineTo(W, hy); ctx.fillStyle = i ? '#1a0626' : '#2a0a3c'; ctx.fill();
      ctx.strokeStyle = i ? '#ff3dd0' : '#29e6ff'; ctx.lineWidth = S * 0.003; ctx.globalAlpha = 0.8;
      ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      pts.forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R(r, -1, 1) * W * 0.03, hy); ctx.stroke(); });
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = lg(ctx, 0, hy, 0, H, ['#1a0526', '#07010f']); ctx.fillRect(0, hy, W, H - hy);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ff2fd1';
    for (let k = -30; k <= 30; k++) { ctx.globalAlpha = 0.7; ctx.lineWidth = S * 0.0025; ctx.beginPath(); ctx.moveTo(sx + k * W * 0.01, hy); ctx.lineTo(sx + k * W * 0.16, H); ctx.stroke(); }
    for (let k = 1; k < 22; k++) { const t = Math.pow(k / 22, 2.2), y = hy + t * (H - hy); ctx.globalAlpha = 0.3 + t * 0.6; ctx.lineWidth = S * (0.001 + t * 0.004); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.restore(); ctx.globalAlpha = 1;
    for (const side of [0.06, 0.94]) {
      const px = W * side + R(r, -1, 1) * W * 0.03, base = H * 1.0, h = H * R(r, 0.35, 0.55);
      ctx.strokeStyle = '#0a0212'; ctx.lineWidth = S * 0.014; ctx.beginPath(); ctx.moveTo(px, base); ctx.quadraticCurveTo(px + S * 0.04, base - h / 2, px + S * 0.02, base - h); ctx.stroke();
      ctx.fillStyle = '#0a0212';
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; ctx.beginPath(); ctx.moveTo(px + S * 0.02, base - h); ctx.quadraticCurveTo(px + S * 0.02 + Math.cos(a) * S * 0.1, base - h + Math.sin(a) * S * 0.03 - S * 0.04, px + S * 0.02 + Math.cos(a) * S * 0.16, base - h + Math.abs(Math.sin(a)) * S * 0.08); ctx.lineTo(px + S * 0.02 + Math.cos(a) * S * 0.1, base - h + S * 0.01); ctx.fill(); }
    }
  }

  /* ======================= ARTE Y PINTURA ======================= */
  const ART_PALS = [
    ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51'],
    ['#0b132b', '#1c2541', '#3a506b', '#5bc0be', '#f6f7eb'],
    ['#3d1e6d', '#8338ec', '#ff006e', '#fb5607', '#ffbe0b'],
    ['#132a13', '#31572c', '#4f772d', '#90a955', '#ecf39e'],
    ['#2b2d42', '#8d99ae', '#edf2f4', '#ef233c', '#d90429'],
    ['#03045e', '#0077b6', '#00b4d8', '#90e0ef', '#fca311'],
    ['#582f0e', '#936639', '#c2c5aa', '#a4ac86', '#414833'],
    ['#1d3557', '#457b9d', '#a8dadc', '#f1faee', '#e63946'],
  ];
  function palColor(pal, t) {
    t = clamp(t, 0, 0.9999) * (pal.length - 1);
    const i = Math.floor(t);
    return mix(pal[i], pal[i + 1], t - i);
  }
  function artFlow(ctx, W, H, r, n) {
    const S = Math.min(W, H), pal = pick(r, ART_PALS);
    ctx.fillStyle = lg(ctx, 0, 0, W, H, pal); ctx.fillRect(0, 0, W, H);
    const N = Math.min(42000, Math.floor((W * H) / 150)), f = R(r, 1.5, 3.5);
    ctx.lineCap = 'round';
    for (let i = 0; i < N; i++) {
      let x = r() * W, y = r() * H;
      const t = n.fbm(x / W * 1.6 + 3, y / H * 1.6, 4) * 1.2 - 0.1 + (x / W) * 0.25;
      ctx.strokeStyle = palColor(pal, t + R(r, -0.06, 0.06));
      ctx.lineWidth = S * R(r, 0.003, 0.009);
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { const a = n(x / W * f, y / H * f) * TAU * 2; x += Math.cos(a) * S * 0.007; y += Math.sin(a) * S * 0.007; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }
  function artGeo(ctx, W, H, r) {
    const S = Math.min(W, H), pal = pick(r, ART_PALS);
    ctx.fillStyle = pick(r, ['#efe6d6', '#e9e4da', '#1c1b22', '#f3ece2']); ctx.fillRect(0, 0, W, H);
    const dark = ctx.fillStyle === '#1c1b22';
    for (let i = 0; i < 26; i++) { ctx.globalAlpha = R(r, 0.25, 0.55); ellipse(ctx, r() * W, r() * H, S * R(r, 0.05, 0.25), S * R(r, 0.05, 0.25), 0, pick(r, pal)); }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const x = r() * W, y = r() * H, rr = S * R(r, 0.06, 0.2);
      for (let k = 6; k > 0; k--) ellipse(ctx, x, y, (rr * k) / 6, (rr * k) / 6, 0, pick(r, pal));
    }
    for (let i = 0; i < 12; i++) { ctx.fillStyle = pick(r, pal); ctx.globalAlpha = 0.85; const x = r() * W, y = r() * H, s = S * R(r, 0.05, 0.18); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + R(r, -1, 1) * s); ctx.lineTo(x + R(r, -1, 1) * s, y + s); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = dark ? '#f3ece2' : '#1a1a1a';
    for (let i = 0; i < 18; i++) { ctx.lineWidth = S * R(r, 0.001, 0.008); ctx.beginPath(); ctx.moveTo(r() * W, r() * H); ctx.lineTo(r() * W, r() * H); ctx.stroke(); }
    for (let i = 0; i < 8; i++) { ctx.lineWidth = S * R(r, 0.002, 0.012); const a = r() * TAU; ctx.beginPath(); ctx.arc(r() * W, r() * H, S * R(r, 0.05, 0.25), a, a + R(r, 0.5, 3)); ctx.stroke(); }
    for (let g = 0; g < 2; g++) {
      const x0 = r() * W * 0.8, y0 = r() * H * 0.8, c = S * 0.025;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2 === 0) { ctx.fillStyle = pick(r, pal); ctx.fillRect(x0 + i * c, y0 + j * c, c, c); }
    }
    for (let i = 0; i < 60; i++) ellipse(ctx, r() * W, r() * H, S * 0.006, S * 0.006, 0, dark ? '#f3ece2' : '#1a1a1a');
  }
  function artMosaic(ctx, W, H, r, n) {
    const S = Math.min(W, H), pal = pick(r, ART_PALS);
    ctx.fillStyle = '#1e1a17'; ctx.fillRect(0, 0, W, H);
    const centers = [];
    for (let i = 0; i < 6; i++) centers.push([r() * W, r() * H, pick(r, pal), S * R(r, 0.15, 0.45)]);
    const t = S / R(r, 38, 55);
    for (let y = 0; y < H + t; y += t) {
      for (let x = 0; x < W + t; x += t) {
        const cx = x + t / 2, cy = y + t / 2;
        let best = null, bd = 1e9;
        for (const c of centers) { const d = Math.hypot(cx - c[0], cy - c[1]) / c[3]; if (d < bd) { bd = d; best = c; } }
        const ring = Math.floor(bd * 4) % 2;
        const base = ring ? best[2] : palColor(pal, n.fbm(cx / W * 2, cy / H * 2));
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(R(r, -0.08, 0.08));
        ctx.fillStyle = mix(base, r() < 0.5 ? '#ffffff' : '#000000', R(r, 0, 0.14));
        const sz = t * R(r, 0.8, 0.9); ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(-sz / 2, -sz / 2, sz, sz * 0.18);
        ctx.restore();
      }
    }
  }

  /* ======================= ARQUITECTURA ======================= */
  function star8(ctx, x, y, s, col) {
    ctx.fillStyle = col;
    ctx.save(); ctx.translate(x, y);
    ctx.fillRect(-s / 2, -s / 2, s, s); ctx.rotate(Math.PI / 4); ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
  function archArches(ctx, W, H, r) {
    const S = Math.min(W, H), pal = pick(r, [['#b5523b', '#f2e3c6', '#2f6f73', '#e0a33a'], ['#2e4a7a', '#f1e6d2', '#c2452d', '#e8b04a'], ['#6a2c4a', '#f3e8d8', '#3a7a5a', '#d9a441']]);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#e7c9a0', '#d6ae7b', '#b88a5a']); ctx.fillRect(0, 0, W, H);
    const floorY = H * 0.82, n = 4 + Math.floor(r() * 3), aw = W / n, ah = floorY - H * 0.12;
    for (let i = 0; i < n; i++) {
      const x = i * aw + aw / 2, r0 = aw * 0.36, cy = floorY - ah + r0 + H * 0.05;
      ctx.fillStyle = lg(ctx, 0, cy - r0, 0, floorY, ['#3b2418', '#6b4026', '#c28a4f']);
      ctx.beginPath(); ctx.moveTo(x - r0 * 0.9, floorY); ctx.lineTo(x - r0 * 0.9, cy); ctx.arc(x, cy, r0, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(x + r0 * 0.9, floorY); ctx.fill();
      glow(ctx, x, floorY - ah * 0.2, aw * 0.4, '#ffd9a0', 0.35);
      const segs = 15;
      for (let k = 0; k < segs; k++) {
        const a0 = Math.PI * 0.85 + (k / segs) * Math.PI * 1.3, a1 = a0 + (Math.PI * 1.3) / segs;
        ctx.beginPath(); ctx.arc(x, cy, r0 * 1.25, a0, a1); ctx.arc(x, cy, r0, a1, a0, true); ctx.closePath();
        ctx.fillStyle = k % 2 ? pal[0] : pal[1]; ctx.fill();
      }
      ctx.fillStyle = mix(pal[1], '#000', 0.1); ctx.fillRect(i * aw - aw * 0.05, cy, aw * 0.1, floorY - cy);
      ctx.fillStyle = pal[3]; ctx.fillRect(i * aw - aw * 0.07, cy - aw * 0.02, aw * 0.14, aw * 0.05);
    }
    const band = H * 0.07, bs = band * 0.7;
    ctx.fillStyle = pal[1]; ctx.fillRect(0, floorY - H * 0.12 - band * 1.5 - ah + H * 0.12, W, 0);
    ctx.fillStyle = pal[2]; ctx.fillRect(0, H * 0.02, W, band);
    for (let x = bs / 2; x < W; x += bs * 1.1) { star8(ctx, x, H * 0.02 + band / 2, bs * 0.55, pal[1]); star8(ctx, x, H * 0.02 + band / 2, bs * 0.3, pal[3]); }
    ctx.fillStyle = '#2a1a12'; ctx.fillRect(0, floorY, W, H);
    const rows = 10;
    for (let j = 0; j < rows; j++) {
      const t0 = Math.pow(j / rows, 1.6), t1 = Math.pow((j + 1) / rows, 1.6);
      const y0 = floorY + t0 * (H - floorY), y1 = floorY + t1 * (H - floorY);
      const cols = 16;
      for (let i = -cols; i < cols * 2; i++) {
        const xa = W / 2 + (i - cols / 2) * (W / cols) * (0.5 + t0 * 1.5), xb = W / 2 + (i + 1 - cols / 2) * (W / cols) * (0.5 + t0 * 1.5);
        const xc = W / 2 + (i + 1 - cols / 2) * (W / cols) * (0.5 + t1 * 1.5), xd = W / 2 + (i - cols / 2) * (W / cols) * (0.5 + t1 * 1.5);
        ctx.fillStyle = (i + j) % 2 ? pal[2] : pal[1];
        ctx.beginPath(); ctx.moveTo(xa, y0); ctx.lineTo(xb, y0); ctx.lineTo(xc, y1); ctx.lineTo(xd, y1); ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(40,20,10,0.25)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.35, 0); ctx.lineTo(W * 0.05, H); ctx.lineTo(0, H); ctx.fill();
  }
  function archRose(ctx, W, H, r) {
    const S = Math.min(W, H), cx = W / 2, cy = H / 2, Rr = S * 0.46;
    ctx.fillStyle = '#3a332e'; ctx.fillRect(0, 0, W, H);
    const bw = S * 0.08, bh = S * 0.04;
    for (let y = 0; y < H; y += bh) for (let x = -(y / bh % 2) * bw / 2; x < W; x += bw) { ctx.fillStyle = hsl(28, 12, R(r, 22, 32)); ctx.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
    const glass = pick(r, [['#1d3f9a', '#b0182a', '#e3a21a', '#1f7a4a', '#5a2a8a', '#2a8ac0'], ['#0e4d92', '#c2185b', '#f9a825', '#00897b', '#6a1b9a', '#d84315']]);
    ctx.fillStyle = '#cdbb9f'; ctx.beginPath(); ctx.arc(cx, cy, Rr * 1.06, 0, TAU); ctx.fill();
    const rings = [[0, 0.16, 6], [0.16, 0.38, 12], [0.38, 0.62, 16], [0.62, 0.84, 24], [0.84, 1, 32]];
    rings.forEach(([a, b, m], ri) => {
      for (let k = 0; k < m; k++) {
        const a0 = (k / m) * TAU, a1 = ((k + 1) / m) * TAU, col = glass[(k + ri * 2) % glass.length];
        ctx.beginPath(); ctx.arc(cx, cy, Rr * b, a0, a1); ctx.arc(cx, cy, Rr * a, a1, a0, true); ctx.closePath();
        ctx.fillStyle = rg(ctx, cx, cy, Rr * a, Rr * b, [mix(col, '#ffffff', 0.25), col, mix(col, '#000000', 0.3)]); ctx.fill();
        ctx.strokeStyle = '#1a1512'; ctx.lineWidth = S * 0.006; ctx.stroke();
        if (ri >= 2) {
          const am = (a0 + a1) / 2, rm = Rr * (a + b) / 2, pr = Rr * (b - a) * 0.3;
          ctx.beginPath(); ctx.arc(cx + Math.cos(am) * rm, cy + Math.sin(am) * rm, pr, 0, TAU);
          ctx.fillStyle = glass[(k + ri) % glass.length]; ctx.fill(); ctx.stroke();
        }
      }
    });
    ctx.strokeStyle = '#d8c8aa'; ctx.lineWidth = S * 0.012;
    [0.16, 0.38, 0.62, 0.84, 1].forEach((t) => { ctx.beginPath(); ctx.arc(cx, cy, Rr * t, 0, TAU); ctx.stroke(); });
    glow(ctx, cx, cy, Rr * 1.1, '#fff2c8', 0.18);
    for (let i = 0; i < 60; i++) ellipse(ctx, cx + R(r, -1, 1) * Rr, cy + R(r, -1, 1) * Rr, S * 0.004, S * 0.004, 0, 'rgba(255,255,255,0.35)');
  }
  function archIso(ctx, W, H, r) {
    const S = Math.min(W, H), u = S / R(r, 11, 15);
    const pal = pick(r, [['#f4d6cc', '#f8b195', '#c06c84', '#6c5b7b', '#355c7d'], ['#e8f1f2', '#a8dadc', '#457b9d', '#1d3557', '#f4a261'], ['#fefae0', '#e9edc9', '#ccd5ae', '#d4a373', '#7f5539']]);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, [pal[0], mix(pal[1], '#ffffff', 0.4)]); ctx.fillRect(0, 0, W, H);
    const cols = Math.ceil(W / u) + 6, rows = Math.ceil(H / (u * 0.5)) + 6;
    const iso = (i, j) => [(i - j) * u * 0.866 + W / 2, (i + j) * u * 0.5 - H * 0.6];
    for (let s = 0; s < cols + rows; s++) {
      for (let i = 0; i <= s; i++) {
        const j = s - i; if (i > cols * 2 || j > rows * 2) continue;
        const [x, y] = iso(i, j); if (x < -u * 2 || x > W + u * 2 || y < -u * 3 || y > H + u * 2) continue;
        const kind = r();
        if (kind < 0.12) { ctx.fillStyle = '#5aa0c8'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + u * 0.866, y + u * 0.5); ctx.lineTo(x, y + u); ctx.lineTo(x - u * 0.866, y + u * 0.5); ctx.fill(); continue; }
        if (kind < 0.3) {
          ctx.fillStyle = mix(pal[2], '#ffffff', 0.3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + u * 0.866, y + u * 0.5); ctx.lineTo(x, y + u); ctx.lineTo(x - u * 0.866, y + u * 0.5); ctx.fill();
          ctx.fillStyle = '#6b4a3a'; ctx.fillRect(x - u * 0.04, y + u * 0.2, u * 0.08, u * 0.3);
          ellipse(ctx, x, y + u * 0.12, u * 0.25, u * 0.25, 0, hsl(R(r, 90, 140), 40, R(r, 35, 50)));
          continue;
        }
        const h = u * R(r, 0.4, 2.6), top = pick(r, pal.slice(1));
        ctx.fillStyle = mix(top, '#000', 0.12); ctx.beginPath(); ctx.moveTo(x - u * 0.866, y + u * 0.5 - h); ctx.lineTo(x, y + u - h); ctx.lineTo(x, y + u); ctx.lineTo(x - u * 0.866, y + u * 0.5); ctx.fill();
        ctx.fillStyle = mix(top, '#000', 0.3); ctx.beginPath(); ctx.moveTo(x + u * 0.866, y + u * 0.5 - h); ctx.lineTo(x, y + u - h); ctx.lineTo(x, y + u); ctx.lineTo(x + u * 0.866, y + u * 0.5); ctx.fill();
        ctx.fillStyle = mix(top, '#fff', 0.2); ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + u * 0.866, y + u * 0.5 - h); ctx.lineTo(x, y + u - h); ctx.lineTo(x - u * 0.866, y + u * 0.5 - h); ctx.fill();
        ctx.fillStyle = 'rgba(255,245,210,0.7)';
        for (let k = 0; k < Math.floor(h / (u * 0.35)); k++) for (let q = 0; q < 2; q++) {
          const wx = x - u * 0.866 + (q + 0.5) * u * 0.38, wy = y + u * 0.5 - h + u * 0.2 + k * u * 0.35 + (q + 0.5) * u * 0.22;
          ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + u * 0.14, wy + u * 0.08); ctx.lineTo(wx + u * 0.14, wy + u * 0.22); ctx.lineTo(wx, wy + u * 0.14); ctx.fill();
        }
      }
    }
  }

  /* ======================= MISTERIO ======================= */
  function mysteryForest(ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, ['#0e1f26', '#1e3a40', '#40605e', '#1b2624']); ctx.fillRect(0, 0, W, H);
    const mx = W * R(r, 0.3, 0.7); glow(ctx, mx, H * 0.25, S * 0.4, '#d9eee6', 0.35); ellipse(ctx, mx, H * 0.25, S * 0.06, S * 0.06, 0, 'rgba(230,245,240,0.7)');
    const layers = 6;
    for (let L = 0; L < layers; L++) {
      const t = L / (layers - 1), col = mix('#7a9a94', '#050807', Math.pow(t, 0.7));
      for (let i = 0; i < 9 + L * 2; i++) {
        const x = r() * W, w = S * (0.008 + t * 0.04) * R(r, 0.7, 1.3), lean = R(r, -0.03, 0.03) * H;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(x - w / 2, H); ctx.lineTo(x - w * 0.3 + lean, -10); ctx.lineTo(x + w * 0.3 + lean, -10); ctx.lineTo(x + w / 2, H); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = w * 0.25;
        for (let k = 0; k < 4; k++) { const by = H * R(r, 0.05, 0.6), dir = r() < 0.5 ? -1 : 1; ctx.beginPath(); ctx.moveTo(x + lean * (1 - by / H), by); ctx.quadraticCurveTo(x + dir * w * 2, by - w, x + dir * w * R(r, 3, 6), by - w * R(r, 1, 3)); ctx.stroke(); }
      }
      ctx.fillStyle = lg(ctx, 0, H * 0.4, 0, H, ['rgba(200,225,220,0)', `rgba(200,225,220,${0.12 + (1 - t) * 0.1})`, 'rgba(200,225,220,0)']);
      ctx.fillRect(0, H * 0.4, W, H * 0.6);
    }
    ctx.fillStyle = 'rgba(150,130,100,0.35)'; ctx.beginPath(); ctx.moveTo(W * 0.48, H * 0.62); ctx.lineTo(W * 0.52, H * 0.62); ctx.lineTo(W * 0.75, H); ctx.lineTo(W * 0.25, H); ctx.fill();
    const lx = W * (r() < 0.5 ? 0.36 : 0.64), ly = H * 0.72;
    ctx.strokeStyle = '#0a0a08'; ctx.lineWidth = S * 0.008; ctx.beginPath(); ctx.moveTo(lx, H); ctx.lineTo(lx, ly); ctx.stroke();
    glow(ctx, lx, ly, S * 0.35, '#ffb95a', 0.55); glow(ctx, lx, ly, S * 0.06, '#ffe3a0', 0.9);
    ctx.fillStyle = '#1a1208'; ctx.fillRect(lx - S * 0.018, ly - S * 0.045, S * 0.036, S * 0.008);
    ctx.fillStyle = 'rgba(255,220,140,0.9)'; ctx.fillRect(lx - S * 0.012, ly - S * 0.035, S * 0.024, S * 0.04);
    for (let i = 0; i < 50; i++) glow(ctx, r() * W, H * R(r, 0.4, 0.95), S * R(r, 0.005, 0.014), '#e6ff9a', R(r, 0.3, 0.9));
  }
  function mysteryLighthouse(ctx, W, H, r) {
    const S = Math.min(W, H), hy = H * R(r, 0.62, 0.7);
    ctx.fillStyle = lg(ctx, 0, 0, 0, hy, ['#050a18', '#13234a', '#2c4170']); ctx.fillRect(0, 0, W, H);
    stars(ctx, r, W, H, (W * H) / 900, hy * 0.7, S / 900);
    const mx = W * R(r, 0.1, 0.4); glow(ctx, mx, H * 0.18, S * 0.25, '#dfe8ff', 0.35); ellipse(ctx, mx, H * 0.18, S * 0.04, S * 0.04, 0, '#eef1f7');
    ctx.fillStyle = lg(ctx, 0, hy, 0, H, ['#0d1a33', '#050a14']); ctx.fillRect(0, hy, W, H - hy);
    ctx.strokeStyle = 'rgba(160,190,230,0.22)';
    for (let i = 0; i < 700; i++) { const y = hy + Math.pow(r(), 1.2) * (H - hy), x = r() * W, w = S * R(r, 0.01, 0.05) * (1 + (y - hy) / (H - hy)); ctx.lineWidth = S * 0.002; ctx.beginPath(); ctx.arc(x, y + w, w, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
    const lx = W * R(r, 0.6, 0.8), base = hy + H * 0.06, th = H * 0.42, tw = S * 0.07;
    ctx.fillStyle = '#0a0e18';
    ctx.beginPath(); ctx.moveTo(lx - W * 0.25, H); ctx.lineTo(lx - W * 0.12, base - H * 0.02); ctx.lineTo(lx + W * 0.06, base - H * 0.04); ctx.lineTo(lx + W * 0.3, H); ctx.fill();
    const top = base - th;
    ctx.save(); ctx.beginPath(); ctx.moveTo(lx - tw, base); ctx.lineTo(lx - tw * 0.65, top); ctx.lineTo(lx + tw * 0.65, top); ctx.lineTo(lx + tw, base); ctx.closePath(); ctx.clip();
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#c2333a' : '#ece6da'; ctx.fillRect(lx - tw, top + (k * th) / 6, tw * 2, th / 6 + 1); }
    ctx.fillStyle = lg(ctx, lx - tw, 0, lx + tw, 0, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.5)']); ctx.fillRect(lx - tw, top, tw * 2, th);
    ctx.restore();
    ctx.fillStyle = '#1a1a22'; ctx.fillRect(lx - tw * 0.85, top - S * 0.012, tw * 1.7, S * 0.012);
    const lr = top - S * 0.05;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const dir = r() < 0.5 ? -1 : 1;
    ctx.fillStyle = lg(ctx, lx, lr, lx + dir * W, lr, ['rgba(255,240,180,0.55)', 'rgba(255,240,180,0)']);
    ctx.beginPath(); ctx.moveTo(lx, lr); ctx.lineTo(lx + dir * W, lr - H * 0.2); ctx.lineTo(lx + dir * W, lr + H * 0.12); ctx.fill();
    ctx.restore();
    glow(ctx, lx, lr, S * 0.12, '#fff0b0', 0.9);
    ctx.fillStyle = '#ffeaa0'; ctx.fillRect(lx - tw * 0.45, lr - S * 0.02, tw * 0.9, S * 0.04);
    ctx.fillStyle = '#1a1a22'; ctx.beginPath(); ctx.moveTo(lx - tw * 0.6, lr - S * 0.02); ctx.lineTo(lx, lr - S * 0.07); ctx.lineTo(lx + tw * 0.6, lr - S * 0.02); ctx.fill();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = lg(ctx, 0, hy - H * 0.1 + i * H * 0.08, 0, hy + i * H * 0.08, ['rgba(180,200,230,0)', 'rgba(180,200,230,0.12)', 'rgba(180,200,230,0)']); ctx.fillRect(0, hy - H * 0.1 + i * H * 0.08, W, H * 0.1); }
    glow(ctx, W * R(r, 0.05, 0.4), hy + H * 0.02, S * 0.02, '#ffcf70', 0.9);
  }
  function mysteryDoor(ctx, W, H, r, n) {
    const S = Math.min(W, H);
    ctx.fillStyle = '#2a2622'; ctx.fillRect(0, 0, W, H);
    const bw = S * 0.11, bh = S * 0.055;
    for (let y = 0, row = 0; y < H; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < W; x += bw) { ctx.fillStyle = hsl(R(r, 20, 40), R(r, 6, 14), R(r, 20, 34)); ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x + 2, y + 2, bw - 4, 2); }
    const dw = S * 0.42, dh = H * 0.72, dx = W / 2 - dw / 2, dy = H - dh - H * 0.06, ar = dw / 2;
    ctx.fillStyle = '#9a8e7e'; ctx.beginPath(); ctx.moveTo(dx - S * 0.05, H); ctx.lineTo(dx - S * 0.05, dy + ar); ctx.arc(W / 2, dy + ar, ar + S * 0.05, Math.PI, 0); ctx.lineTo(dx + dw + S * 0.05, H); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.moveTo(dx, H); ctx.lineTo(dx, dy + ar); ctx.arc(W / 2, dy + ar, ar, Math.PI, 0); ctx.lineTo(dx + dw, H); ctx.clip();
    const planks = 6;
    for (let k = 0; k < planks; k++) {
      const px = dx + (k * dw) / planks;
      ctx.fillStyle = hsl(R(r, 20, 30), 45, R(r, 20, 28)); ctx.fillRect(px, dy, dw / planks, dh + ar);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = S * 0.002;
      for (let g = 0; g < 12; g++) { const gx = px + r() * (dw / planks); ctx.beginPath(); ctx.moveTo(gx, dy); ctx.bezierCurveTo(gx + R(r, -1, 1) * S * 0.01, dy + dh * 0.3, gx + R(r, -1, 1) * S * 0.01, dy + dh * 0.7, gx, H); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(px, dy, S * 0.004, dh + ar);
    }
    ctx.fillStyle = '#2b2a2c';
    [0.3, 0.75].forEach((t) => { ctx.fillRect(dx, dy + dh * t, dw, S * 0.03); for (let k = 0; k < 7; k++) ellipse(ctx, dx + (k + 0.5) * dw / 7, dy + dh * t + S * 0.015, S * 0.008, S * 0.008, 0, '#5a585a'); });
    ctx.strokeStyle = '#6a6460'; ctx.lineWidth = S * 0.008; ctx.beginPath(); ctx.arc(W / 2 + dw * 0.28, dy + dh * 0.55, S * 0.03, 0, TAU); ctx.stroke();
    ctx.restore();
    const hue = R(r, 160, 200);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = hsl(hue, 90, 65); ctx.lineWidth = S * 0.004;
    for (let k = 0; k < 13; k++) { const a = Math.PI + (k + 0.5) / 13 * Math.PI, rx = W / 2 + Math.cos(a) * (ar + S * 0.025), ry = dy + ar + Math.sin(a) * (ar + S * 0.025); glow(ctx, rx, ry, S * 0.025, hsl(hue, 90, 60), 0.5, false); glyph(ctx, r, rx - S * 0.01, ry - S * 0.01, S * 0.02); }
    ctx.restore();
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#2d4a26'; ctx.lineWidth = S * 0.006;
      let x = side < 0 ? 0 : W, y = 0;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 30; k++) { x += side * -R(r, 0, S * 0.02); y += R(r, S * 0.01, S * 0.04); ctx.lineTo(x, y); if (r() < 0.8) ellipse(ctx, x + R(r, -1, 1) * S * 0.02, y, S * 0.018, S * 0.01, r() * 3, hsl(R(r, 90, 130), 40, R(r, 25, 40))); }
      ctx.stroke();
    }
    for (let k = 0; k < 5; k++) {
      const cx = W * (0.15 + k * 0.17) + R(r, -1, 1) * S * 0.02, cyb = H * 0.97, ch = S * R(r, 0.04, 0.09);
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(cx - S * 0.008, cyb - ch, S * 0.016, ch);
      glow(ctx, cx, cyb - ch - S * 0.012, S * 0.06, '#ffb04a', 0.7);
      ellipse(ctx, cx, cyb - ch - S * 0.012, S * 0.004, S * 0.01, 0, '#fff2b0');
    }
  }

  /* ======================= Catálogo ======================= */
  const CATS = [
    { id: 'naturaleza', name: 'Naturaleza y paisajes', gens: [natureMountains, natureMeadow, natureAutumn] },
    { id: 'animales', name: 'Animales', gens: [animalKoi, animalJelly, animalButterflies, animalFlamingos] },
    { id: 'anime', name: 'Anime original', gens: [animeSummer, animeSakura, animeStarry] },
    { id: 'fantasia', name: 'Fantasía medieval', gens: [fantasyCastle, fantasyIslands] },
    { id: 'universo', name: 'Universo y galaxias', gens: [spaceNebula, spacePlanet] },
    { id: 'ciudades', name: 'Ciudades', gens: [cityNight, cityMed] },
    { id: 'cyberpunk', name: 'Cyberpunk', gens: [cyberStreet, cyberSynth] },
    { id: 'arte', name: 'Arte y pintura', gens: [artFlow, artGeo, artMosaic] },
    { id: 'arquitectura', name: 'Arquitectura', gens: [archArches, archRose, archIso] },
    { id: 'misterio', name: 'Misterio', gens: [mysteryForest, mysteryLighthouse, mysteryDoor] },
  ];
  const TITLES = {
    naturaleza: ['Valle sereno', 'Prado en flor', 'Bosque de otoño', 'Lago espejo', 'Cumbres lejanas', 'Pradera dorada'],
    animales: ['Estanque de kois', 'Medusas del abismo', 'Jardín de mariposas', 'Laguna rosada', 'Danza acuática', 'Alas de colores'],
    anime: ['Verano infinito', 'Río de sakura', 'Noche estrellada', 'Cables al cielo', 'Pétalos al viento', 'Luciérnagas'],
    fantasia: ['Castillo del acantilado', 'Islas flotantes', 'Vuelo del dragón', 'Reino del alba', 'Torres de luna'],
    universo: ['Nebulosa viva', 'Gigante anillado', 'Brazos espirales', 'Lunas errantes', 'Polvo de estrellas'],
    ciudades: ['Ciudad nocturna', 'Pueblo blanco', 'Puente de luces', 'Ladera al mar', 'Reflejos urbanos'],
    cyberpunk: ['Callejón de neón', 'Horizonte sintético', 'Lluvia eléctrica', 'Sol retro'],
    arte: ['Corrientes de color', 'Geometría libre', 'Mosaico', 'Pinceladas', 'Composición'],
    arquitectura: ['Arcos del patio', 'Rosetón', 'Barrio isométrico', 'Celosías', 'Vidrieras'],
    misterio: ['Sendero en la niebla', 'Faro nocturno', 'La puerta antigua', 'Farolillo perdido', 'Runas'],
  };

  function render(catId, seed, W, H, variant) {
    const cat = CATS.find((c) => c.id === catId) || CATS[0];
    const r = rng(seed), n = noise(seed ^ 0x9e3779b9);
    const vi = Math.floor(r() * cat.gens.length) % cat.gens.length;
    const gen = cat.gens[variant != null ? variant % cat.gens.length : vi];
    const cv = NX.canvas(W, H), ctx = cv.getContext('2d');
    ctx.lineJoin = 'round';
    gen(ctx, W, H, r, n);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    vignette(ctx, W, H, 0.28);
    grain(ctx, W, H, seed, 0.14);
    return cv;
  }
  function title(catId, seed) {
    const list = TITLES[catId] || ['Lámina'];
    const r = rng(seed); r();
    const g = (CATS.find((c) => c.id === catId) || CATS[0]).gens.length;
    const v = Math.floor(rng(seed)() * g) % g;
    return list[v % list.length] + ' · ' + String(seed % 1000).padStart(3, '0');
  }
  /* Láminas de cada colección: semillas fijas por categoría */
  function albumSeeds(catId) {
    const out = [];
    for (let i = 0; i < 12; i++) out.push(NX.hash(catId + ':lamina:' + i) % 1000000);
    return out;
  }
  const GEN = { natureMountains, natureMeadow, natureAutumn, animalKoi, animalJelly, animalButterflies, animalFlamingos, animeSummer, animeSakura, animeStarry, fantasyCastle, fantasyIslands, spaceNebula, spacePlanet, cityNight, cityMed, cyberStreet, cyberSynth, artFlow, artGeo, artMosaic, archArches, archRose, archIso, mysteryForest, mysteryLighthouse, mysteryDoor };
  /* Pinta una escena concreta por su id (los mundos y estilos añaden más en worlds-art.js) */
  function scene(genId, seed, W, H, opts = {}) {
    const fn = GEN[genId]; if (!fn) throw new Error('escena desconocida ' + genId);
    const r = rng(seed), n = noise(seed ^ 0x9e3779b9);
    r();
    const cv = NX.canvas(W, H), ctx = cv.getContext('2d');
    ctx.lineJoin = 'round';
    fn(ctx, W, H, r, n, opts);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (!opts.raw) { vignette(ctx, W, H, 0.24); grain(ctx, W, H, seed, 0.1); }
    return cv;
  }
  NX.art = { CATS, render, title, albumSeeds, GEN, scene, h: { hex, mix, lg, rg, glow, ridge, pine, puffCloud, stars, grain, vignette, reflect, ripples, ellipse, star8, glyph, neonRect, tower, palColor, ART_PALS } };
})();
