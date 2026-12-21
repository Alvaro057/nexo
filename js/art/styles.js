'use strict';
/* NEXO · 18 técnicas artísticas. Cada colección respeta su técnica:
   el óleo lleva pinceladas y trama de lienzo, la acuarela papel, transparencias y bordes húmedos,
   el grabado tramas de líneas, el pixel art paleta limitada y tramado, etc.
   Las de fotografía usan fotografías reales de dominio público (ver LICENSES.md). */
(function () {
  const TAU = Math.PI * 2;
  const S = (NX.styles = {});

  /* ---------- utilidades de imagen ---------- */
  function copy(cv) { const c = NX.canvas(cv.width, cv.height); c.getContext('2d').drawImage(cv, 0, 0); return c; }
  function soft(cv, f) { const w = Math.max(2, Math.round(cv.width / f)), h = Math.max(2, Math.round(cv.height / f)); const a = NX.canvas(w, h), ac = a.getContext('2d'); ac.imageSmoothingQuality = 'high'; ac.drawImage(cv, 0, 0, w, h); const b = NX.canvas(cv.width, cv.height), bc = b.getContext('2d'); bc.imageSmoothingQuality = 'high'; bc.drawImage(a, 0, 0, cv.width, cv.height); return b; }
  function data(cv) { return cv.getContext('2d').getImageData(0, 0, cv.width, cv.height); }
  function lum(d, i) { return (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255; }
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function quantize(cv, pal, dither) {
    const P = pal.map(hex), id = data(cv), d = id.data, W = cv.width;
    const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      if (dither) { const p = i >> 2, x = p % W, y = (p / W) | 0, t = (B4[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * dither; r += t; g += t; b += t; }
      let best = 0, bd = 1e9;
      for (let k = 0; k < P.length; k++) { const dr = r - P[k][0], dg = g - P[k][1], db = b - P[k][2], dd = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; if (dd < bd) { bd = dd; best = k; } }
      d[i] = P[best][0]; d[i + 1] = P[best][1]; d[i + 2] = P[best][2];
    }
    cv.getContext('2d').putImageData(id, 0, 0); return cv;
  }
  function posterize(cv, levels) { const id = data(cv), d = id.data, k = 255 / (levels - 1); for (let i = 0; i < d.length; i += 4) { d[i] = Math.round(d[i] / k) * k; d[i + 1] = Math.round(d[i + 1] / k) * k; d[i + 2] = Math.round(d[i + 2] / k) * k; } cv.getContext('2d').putImageData(id, 0, 0); return cv; }
  /* Bordes (Sobel) devueltos como lienzo con tinta en alfa */
  function edges(cv, thr, ink, width) {
    const W = cv.width, H = cv.height, d = data(cv).data, L = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) L[i] = lum(d, i * 4);
    const out = NX.canvas(W, H), oc = out.getContext('2d'), od = oc.createImageData(W, H), o = od.data, c = hex(ink);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const gx = -L[i - W - 1] - 2 * L[i - 1] - L[i + W - 1] + L[i - W + 1] + 2 * L[i + 1] + L[i + W + 1];
      const gy = -L[i - W - 1] - 2 * L[i - W] - L[i - W + 1] + L[i + W - 1] + 2 * L[i + W] + L[i + W + 1];
      const m = Math.hypot(gx, gy);
      if (m > thr) { const j = i * 4; o[j] = c[0]; o[j + 1] = c[1]; o[j + 2] = c[2]; o[j + 3] = Math.min(255, (m - thr) * 900); }
    }
    oc.putImageData(od, 0, 0);
    if (width > 1) { const t = NX.canvas(W, H), tc = t.getContext('2d'); for (let k = 0; k < width; k++) { tc.drawImage(out, k * 0.6 - width * 0.3, 0); tc.drawImage(out, 0, k * 0.6 - width * 0.3); } return t; }
    return out;
  }
  function paper(W, H, seed, base, amt) {
    const cv = NX.canvas(W, H), c = cv.getContext('2d'), r = NX.rng(seed), n = NX.noise(seed);
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    const t = NX.canvas(256, 256), tc = t.getContext('2d'), id = tc.createImageData(256, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = 128 + (n.fbm(x / 22, y / 22, 4) - 0.5) * 120 + (r() - 0.5) * 50; const i = (y * 256 + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    tc.putImageData(id, 0, 0);
    c.globalAlpha = amt; c.globalCompositeOperation = 'multiply'; c.fillStyle = c.createPattern(t, 'repeat'); c.fillRect(0, 0, W, H);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    return cv;
  }
  function weave(c, W, H, amt) {
    const t = NX.canvas(8, 8), tc = t.getContext('2d');
    tc.fillStyle = '#808080'; tc.fillRect(0, 0, 8, 8); tc.fillStyle = '#c8c8c8'; tc.fillRect(0, 0, 8, 2); tc.fillRect(0, 4, 4, 2); tc.fillStyle = '#505050'; tc.fillRect(4, 0, 2, 8); tc.fillRect(0, 6, 8, 1);
    c.save(); c.globalAlpha = amt; c.globalCompositeOperation = 'overlay'; c.fillStyle = c.createPattern(t, 'repeat'); c.fillRect(0, 0, W, H); c.restore();
  }
  function grainOver(c, W, H, seed, amt) {
    const t = NX.canvas(128, 128), tc = t.getContext('2d'), id = tc.createImageData(128, 128), r = NX.rng(seed);
    for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    tc.putImageData(id, 0, 0);
    c.save(); c.globalAlpha = amt; c.globalCompositeOperation = 'overlay'; c.fillStyle = c.createPattern(t, 'repeat'); c.fillRect(0, 0, W, H); c.restore();
  }
  function tint(c, W, H, col, amt, op = 'multiply') { c.save(); c.globalAlpha = amt; c.globalCompositeOperation = op; c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore(); }
  function vign(c, W, H, a, col = '0,0,0') { const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function strokes(src, out, seed, o) {
    const W = src.width, H = src.height, sd = data(src).data, c = out.getContext('2d'), r = NX.rng(seed), Sz = Math.min(W, H);
    const N = Math.min(o.max || 60000, Math.floor((W * H) / o.density));
    c.lineCap = 'round';
    for (let i = 0; i < N; i++) {
      const x = r() * W, y = r() * H, xi = x | 0, yi = y | 0, j = (yi * W + xi) * 4;
      const xa = Math.min(W - 1, xi + 3), ya = Math.min(H - 1, yi + 3);
      const gx = lum(sd, (yi * W + xa) * 4) - lum(sd, j), gy = lum(sd, (ya * W + xi) * 4) - lum(sd, j);
      const ang = Math.abs(gx) + Math.abs(gy) > 0.01 ? Math.atan2(gy, gx) + Math.PI / 2 : o.ang0 + (r() - 0.5) * 0.8;
      let R = sd[j], G = sd[j + 1], B = sd[j + 2];
      if (o.jitter) { const k = (r() - 0.5) * o.jitter; R += k * (r() < 0.5 ? 1.4 : 0.6); G += k; B += k * (r() < 0.5 ? 0.6 : 1.4); }
      if (o.lift) { R = R + (255 - R) * o.lift; G = G + (255 - G) * o.lift; B = B + (255 - B) * o.lift; }
      const len = Sz * o.len * (0.6 + r() * 0.8);
      c.strokeStyle = `rgba(${R | 0},${G | 0},${B | 0},${o.alpha})`; c.lineWidth = Sz * o.width * (0.7 + r() * 0.6);
      c.beginPath(); c.moveTo(x - Math.cos(ang) * len / 2, y - Math.sin(ang) * len / 2); c.lineTo(x + Math.cos(ang) * len / 2, y + Math.sin(ang) * len / 2); c.stroke();
    }
  }

  /* ---------- técnicas ---------- */
  const F = {
    oleo(cv, seed) {
      const W = cv.width, H = cv.height, out = soft(cv, 3), c = out.getContext('2d');
      strokes(cv, out, seed, { density: 70, len: 0.022, width: 0.008, alpha: 0.9, jitter: 18, ang0: 0.4 });
      strokes(cv, out, seed + 1, { density: 260, len: 0.012, width: 0.004, alpha: 0.85, jitter: 10, ang0: 0.4 });
      const hi = copy(out), hc = hi.getContext('2d'); hc.globalCompositeOperation = 'difference'; hc.drawImage(out, 1.5, 1.5);
      c.save(); c.globalAlpha = 0.1; c.globalCompositeOperation = 'soft-light'; c.drawImage(hi, 0, 0); c.restore();
      weave(c, W, H, 0.11); tint(c, W, H, '#ffe6b0', 0.1, 'screen'); vign(c, W, H, 0.22, '30,15,5');
      return out;
    },
    acuarela(cv, seed) {
      const W = cv.width, H = cv.height, Sz = Math.min(W, H), r = NX.rng(seed);
      const base = posterize(soft(cv, 8), 7), bc = base.getContext('2d');
      tint(bc, W, H, '#ffffff', 0.22, 'screen');
      const out = paper(W, H, seed, '#f7f0e2', 0.35), c = out.getContext('2d');
      c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.92; c.drawImage(base, 0, 0); c.globalAlpha = 1;
      const e = edges(soft(cv, 4), 0.09, '#3a2a28', 1); c.globalAlpha = 0.35; c.drawImage(e, 0, 0); c.globalAlpha = 1;
      for (let i = 0; i < 12; i++) { const x = r() * W, y = r() * H, rr = Sz * (0.08 + r() * 0.14); const g = c.createRadialGradient(x, y, rr * 0.2, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.85, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(120,90,80,.06)'); c.globalCompositeOperation = 'source-over'; c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); }
      c.globalCompositeOperation = 'source-over';
      const m = Sz * 0.05; c.fillStyle = '#f7f0e2';
      for (let i = 0; i < 260; i++) { const side = i % 4, rr = m * (0.25 + r() * r() * 1.1), t = r(); const x = side === 0 || side === 2 ? t * W : side === 1 ? W + rr * (r() - 0.6) : rr * (0.6 - r()), y = side === 1 || side === 3 ? t * H : side === 0 ? rr * (0.6 - r()) : H + rr * (r() - 0.6); c.beginPath(); c.ellipse(x, y, rr, rr * (0.5 + r()), r() * 3, 0, TAU); c.fill(); }
      return out;
    },
    renacentista(cv, seed) {
      const W = cv.width, H = cv.height, r = NX.rng(seed), out = copy(cv), c = out.getContext('2d');
      c.globalAlpha = 0.35; c.drawImage(soft(cv, 6), 0, 0); c.globalAlpha = 1;
      tint(c, W, H, '#b88a4a', 0.32, 'multiply'); tint(c, W, H, '#f2d9a0', 0.15, 'screen');
      vign(c, W, H, 0.55, '25,12,4');
      c.strokeStyle = 'rgba(30,18,8,.22)'; c.lineWidth = Math.max(1, Math.min(W, H) * 0.0012);
      for (let i = 0; i < 220; i++) { let x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.5) * W * 0.04; y += (r() - 0.5) * H * 0.04; c.lineTo(x, y); } c.stroke(); }
      weave(c, W, H, 0.15); grainOver(c, W, H, seed, 0.1);
      return out;
    },
    impresionismo(cv, seed) {
      const W = cv.width, H = cv.height, out = soft(cv, 5), c = out.getContext('2d');
      tint(c, W, H, '#fff3d6', 0.2, 'screen');
      strokes(cv, out, seed, { density: 55, len: 0.012, width: 0.009, alpha: 0.85, jitter: 46, lift: 0.08, ang0: 0.2 });
      strokes(cv, out, seed + 3, { density: 140, len: 0.007, width: 0.006, alpha: 0.9, jitter: 60, lift: 0.12, ang0: -0.3 });
      weave(c, W, H, 0.16);
      return out;
    },
    cuento(cv, seed) {
      const W = cv.width, H = cv.height, base = posterize(soft(cv, 3), 9), out = paper(W, H, seed, '#f6ecd8', 0.25), c = out.getContext('2d');
      c.globalCompositeOperation = 'multiply'; c.drawImage(base, 0, 0); c.globalCompositeOperation = 'source-over';
      tint(c, W, H, '#ffe8c8', 0.3, 'screen');
      c.globalAlpha = 0.6; c.drawImage(edges(base, 0.12, '#4a2e22', 2), 0, 0); c.globalAlpha = 1;
      vign(c, W, H, 0.18, '90,60,30');
      return out;
    },
    fantastico(cv, seed) {
      const W = cv.width, H = cv.height, out = copy(cv), c = out.getContext('2d'), r = NX.rng(seed);
      c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.45; c.drawImage(soft(cv, 14), 0, 0); c.restore();
      tint(c, W, H, '#6a4aff', 0.08, 'overlay');
      for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * H, s = Math.min(W, H) * (0.002 + r() * 0.006); const g = c.createRadialGradient(x, y, 0, x, y, s * 4); g.addColorStop(0, 'rgba(255,250,220,.9)'); g.addColorStop(1, 'rgba(255,250,220,0)'); c.fillStyle = g; c.fillRect(x - s * 4, y - s * 4, s * 8, s * 8); }
      vign(c, W, H, 0.35, '10,0,30');
      return out;
    },
    gotico(cv, seed) {
      const W = cv.width, H = cv.height, out = copy(cv), id = data(out), d = id.data;
      for (let i = 0; i < d.length; i += 4) { const l = lum(d, i), k = Math.pow(l, 1.35); d[i] = (d[i] * 0.3 + k * 255 * 0.7) * 0.85; d[i + 1] = (d[i + 1] * 0.3 + k * 255 * 0.7) * 0.82; d[i + 2] = d[i + 2] * 0.3 + k * 255 * 0.7 * 1.05; }
      out.getContext('2d').putImageData(id, 0, 0);
      const c = out.getContext('2d'); tint(c, W, H, '#6a1020', 0.12, 'overlay'); vign(c, W, H, 0.7, '5,0,10'); grainOver(c, W, H, seed, 0.12);
      return out;
    },
    grabado(cv, seed) {
      const W = cv.width, H = cv.height, Sz = Math.min(W, H), src = soft(cv, 2), sd = data(src).data;
      const out = paper(W, H, seed, '#efe4cb', 0.25), c = out.getContext('2d'), sp = Math.max(4, Sz / 120), r = NX.rng(seed);
      c.strokeStyle = '#2a1c12'; c.lineCap = 'round';
      const L = (x, y) => lum(sd, ((Math.min(H - 1, Math.max(0, y | 0)) * W + Math.min(W - 1, Math.max(0, x | 0))) * 4));
      for (let y = sp / 2; y < H; y += sp) {
        const wob = (r() - 0.5) * sp * 0.3;
        for (let x = 0; x < W; x += sp * 0.8) { const l = L(x, y); const w = Math.pow(1 - l, 1.3) * sp * 0.85; if (w < 0.25) continue; c.lineWidth = w; c.beginPath(); c.moveTo(x, y + wob + Math.sin(x * 0.02) * sp * 0.15); c.lineTo(x + sp * 0.8, y + wob + Math.sin((x + sp) * 0.02) * sp * 0.15); c.stroke(); }
      }
      c.lineWidth = Math.max(0.6, sp * 0.22);
      for (let k = -H; k < W; k += sp * 1.3) for (let t = 0; t < H; t += sp * 0.9) { const x = k + t, y = t; if (x < 0 || x >= W) continue; if (L(x, y) < 0.32) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + sp * 0.9, y + sp * 0.9); c.stroke(); } }
      c.lineWidth = Math.max(1, Sz * 0.006); c.strokeRect(Sz * 0.02, Sz * 0.02, W - Sz * 0.04, H - Sz * 0.04);
      return out;
    },
    japones(cv, seed) {
      const W = cv.width, H = cv.height, Sz = Math.min(W, H);
      const pal = ['#1f2a44', '#2f5a8a', '#6a9ac0', '#c8402e', '#d99a3a', '#e8dcc0', '#3a5a3a', '#14100c', '#a8b8a0'];
      const q = quantize(soft(cv, 4), pal, 0);
      const out = paper(W, H, seed, '#efe3c6', 0.3), c = out.getContext('2d');
      c.globalCompositeOperation = 'multiply'; c.drawImage(q, 0, 0); c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 0.85; c.drawImage(edges(q, 0.2, '#14100c', 2), 0, 0); c.globalAlpha = 1;
      const s = Sz * 0.07, x = W - s * 1.6, y = H - s * 2.2, r = NX.rng(seed);
      c.fillStyle = '#b8281e'; c.fillRect(x, y, s, s * 1.4);
      c.strokeStyle = '#efe3c6'; c.lineWidth = s * 0.08; c.strokeRect(x + s * 0.1, y + s * 0.1, s * 0.8, s * 1.2);
      for (let k = 0; k < 4; k++) { c.beginPath(); const a = r() * 0.6, b = r() * 1.0; c.moveTo(x + s * (0.2 + a), y + s * (0.25 + b)); c.lineTo(x + s * (0.2 + r() * 0.6), y + s * (0.25 + r() * 1.0)); c.stroke(); }
      return out;
    },
    pixel(cv, seed) {
      const W = cv.width, H = cv.height, pw = 180, ph = Math.round(pw * H / W);
      const small = NX.canvas(pw, ph), sc = small.getContext('2d'); sc.imageSmoothingQuality = 'high'; sc.drawImage(cv, 0, 0, pw, ph);
      quantize(small, ['#0f0b1a', '#2a1f4a', '#4a3a8a', '#7a6ad0', '#3a6ab8', '#6ab8e8', '#b8f0ff', '#1f5a3a', '#3a9a4a', '#9ae06a', '#f0f0a0', '#f0b04a', '#c8602a', '#8a2a2a', '#e84a6a', '#f0e8d8', '#8a7a6a', '#4a3a2a'], 46);
      const out = NX.canvas(W, H), c = out.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, W, H);
      c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1; const cell = W / pw;
      for (let x = 0; x < W; x += cell) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      for (let y = 0; y < H; y += cell) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      return out;
    },
    comic(cv, seed) {
      const W = cv.width, H = cv.height, Sz = Math.min(W, H), base = posterize(soft(cv, 2), 4), out = copy(base), c = out.getContext('2d');
      const id = data(base).data, dot = Math.max(4, Sz / 120);
      c.fillStyle = 'rgba(20,10,30,.35)';
      for (let y = dot / 2; y < H; y += dot) for (let x = ((y / dot) & 1) * dot / 2; x < W; x += dot) { const l = lum(id, ((y | 0) * W + (x | 0)) * 4); const rr = (1 - l) * dot * 0.48; if (rr > 0.5 && l > 0.15) { c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); } }
      c.drawImage(edges(base, 0.16, '#0a0610', 3), 0, 0);
      c.lineWidth = Sz * 0.012; c.strokeStyle = '#0a0610'; c.strokeRect(Sz * 0.015, Sz * 0.015, W - Sz * 0.03, H - Sz * 0.03);
      return out;
    },
    cartel(cv, seed) {
      const W = cv.width, H = cv.height, Sz = Math.min(W, H);
      const pals = [['#1f3a4a', '#e8a43a', '#c8442e', '#f2e6c8', '#4a8a8a'], ['#2a2236', '#f2c45a', '#d85a3a', '#efe0c0', '#3a6a9a'], ['#173a2a', '#e8c66a', '#b8402a', '#f4ead0', '#5a8a5a']];
      const q = quantize(soft(cv, 5), NX.pick(NX.rng(seed), pals), 0);
      const out = paper(W, H, seed, '#efe2c4', 0.2), c = out.getContext('2d'), m = Sz * 0.05;
      c.drawImage(q, m, m, W - m * 2, H - m * 2);
      c.save(); c.globalAlpha = 0.18; c.globalCompositeOperation = 'multiply'; c.drawImage(q, m + 3, m + 2, W - m * 2, H - m * 2); c.restore();
      c.strokeStyle = '#2a1c12'; c.lineWidth = Sz * 0.006; c.strokeRect(m * 0.6, m * 0.6, W - m * 1.2, H - m * 1.2);
      grainOver(c, W, H, seed, 0.18);
      return out;
    },
    realista(cv, seed) {
      const W = cv.width, H = cv.height, out = copy(cv), id = data(out), d = id.data;
      const curve = (v) => { const x = v / 255; return 255 * (x < 0.5 ? 2 * x * x * 0.9 + x * 0.1 : 1 - 2 * (1 - x) * (1 - x) * 0.9 - (1 - x) * 0.1); };
      for (let i = 0; i < d.length; i += 4) { d[i] = curve(d[i]) * 1.02; d[i + 1] = curve(d[i + 1]); d[i + 2] = curve(d[i + 2]) * 0.97; }
      out.getContext('2d').putImageData(id, 0, 0);
      const c = out.getContext('2d'); c.save(); c.globalAlpha = 0.15; c.globalCompositeOperation = 'screen'; c.drawImage(soft(cv, 10), 0, 0); c.restore();
      grainOver(c, W, H, seed, 0.06);
      return out;
    },
    plano(cv) { return cv; },
  };

  /* ---------- catálogo de técnicas ---------- */
  S.LIST = [
    { id: 'oleo', fx: 'oleo', es: 'Pintura al óleo', en: 'Oil painting', gens: ['natureMountains', 'fantasyCastle', 'natureAutumn', 'desertTemple', 'animalFlamingos', 'mysteryLighthouse'] },
    { id: 'acuarela', fx: 'acuarela', es: 'Acuarela', en: 'Watercolour', gens: ['natureMeadow', 'animeSakura', 'cityMed', 'animalKoi', 'fairyForest', 'summerBeach'] },
    { id: 'renacentista', fx: 'renacentista', es: 'Arte renacentista', en: 'Renaissance art', gens: ['archArches', 'fantasyCastle', 'natureMountains', 'archRose', 'desertTemple', 'sanctuary'] },
    { id: 'impresionismo', fx: 'impresionismo', es: 'Impresionismo', en: 'Impressionism', gens: ['natureMeadow', 'animalKoi', 'cityNight', 'natureAutumn', 'animalFlamingos', 'animeSakura'] },
    { id: 'cuento', fx: 'cuento', es: 'Ilustración de cuentos', en: 'Storybook illustration', gens: ['fairyForest', 'fantasyIslands', 'winterVillage', 'animalButterflies', 'mysteryForest', 'natureMeadow'] },
    { id: 'foto-naturaleza', photo: 'naturaleza', es: 'Fotografía de naturaleza', en: 'Nature photography' },
    { id: 'foto-arquitectura', photo: 'arquitectura', es: 'Fotografía arquitectónica', en: 'Architectural photography' },
    { id: 'fantastico', fx: 'fantastico', es: 'Arte fantástico', en: 'Fantasy art', gens: ['fantasyIslands', 'sanctuary', 'fairyForest', 'spaceNebula', 'fantasyCastle', 'sunkenCity'] },
    { id: 'gotico', fx: 'gotico', es: 'Arte gótico', en: 'Gothic art', gens: ['gothicManor', 'mysteryForest', 'mysteryDoor', 'archRose', 'pumpkinNight', 'mysteryLighthouse'] },
    { id: 'grabado', fx: 'grabado', es: 'Grabado antiguo', en: 'Antique engraving', gens: ['natureMountains', 'fantasyCastle', 'archArches', 'desertTemple', 'clockwork', 'mysteryLighthouse'] },
    { id: 'japones', fx: 'japones', es: 'Arte japonés tradicional', en: 'Traditional Japanese art', gens: ['natureMountains', 'animeSakura', 'animalKoi', 'frost', 'mysteryLighthouse', 'animeSummer'] },
    { id: 'pixel', fx: 'pixel', es: 'Pixel art', en: 'Pixel art', gens: ['fantasyCastle', 'cyberStreet', 'sunkenCity', 'cityNight', 'fairyForest', 'spacePlanet'] },
    { id: 'comic', fx: 'comic', es: 'Ilustración de cómic', en: 'Comic illustration', gens: ['retroFuture', 'cityNight', 'cyberStreet', 'gothicManor', 'spacePlanet', 'clockwork'] },
    { id: 'surrealista', fx: 'realista', es: 'Arte surrealista', en: 'Surrealist art', gens: ['surreal'] },
    { id: 'minimalista', fx: 'plano', es: 'Arte minimalista', en: 'Minimalist art', gens: ['minimal'] },
    { id: 'realista', fx: 'realista', es: 'Paisajes realistas', en: 'Realistic landscapes', gens: ['natureMountains', 'frost', 'natureMeadow', 'natureAutumn', 'desertTemple', 'summerBeach'] },
    { id: 'retrofuturista', fx: 'realista', es: 'Arte retrofuturista', en: 'Retrofuturist art', gens: ['retroFuture', 'cyberSynth'] },
    { id: 'cartel', fx: 'cartel', es: 'Carteles vintage', en: 'Vintage posters', gens: ['cityMed', 'natureMountains', 'retroFuture', 'summerBeach', 'animalFlamingos', 'mysteryLighthouse'] },
  ];
  S.apply = function (fx, cv, seed) { const f = F[fx]; return f ? f(cv, seed) : cv; };
  S.byId = (id) => S.LIST.find((s) => s.id === id);
})();
