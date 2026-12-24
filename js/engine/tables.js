'use strict';
/* NEXO · mesas de juego procedurales.
   Cada mesa es un material generado píxel a píxel (sin imágenes): madera en tablones con vetas y poros,
   fieltro, lino tejido hilo a hilo, pizarra, baldosas de terracota, mármol, cuero, terciopelo y un tapete
   astral. La textura es periódica (se repite sin costuras) y se genera a la densidad de píxeles de la
   pantalla, así que se ve nítida en cualquier dispositivo. Encima, el motor pinta una luz de lámpara
   y un viñeteado propios de cada mesa. */
(function () {
  const TABLES = {
    nogal: { kind: 'wood', a: [96, 61, 38], b: [44, 25, 14], c: [132, 90, 58], planks: 4, rings: 9, lamp: [255, 214, 160], la: 0.16 },
    roble: { kind: 'wood', a: [196, 150, 100], b: [138, 92, 54], c: [226, 186, 136], planks: 5, rings: 10, lamp: [255, 236, 200], la: 0.12 },
    fieltro: { kind: 'felt', a: [34, 86, 62], b: [20, 58, 41], lamp: [255, 240, 200], la: 0.18 },
    lino: { kind: 'linen', a: [222, 210, 186], b: [170, 154, 126], lamp: [255, 246, 226], la: 0.1 },
    pizarra: { kind: 'slate', a: [58, 66, 74], b: [30, 35, 41], c: [92, 104, 114], lamp: [220, 235, 255], la: 0.14 },
    terracota: { kind: 'terra', a: [166, 86, 52], b: [122, 58, 34], c: [70, 52, 44], lamp: [255, 220, 180], la: 0.12 },
    noche: { kind: 'marble', a: [26, 24, 34], b: [12, 11, 17], c: [186, 178, 206], d: [214, 176, 114], lamp: [200, 190, 255], la: 0.12 },
    cuero: { kind: 'leather', a: [112, 62, 36], b: [64, 32, 18], lamp: [255, 210, 160], la: 0.16 },
    terciopelo: { kind: 'velvet', a: [62, 30, 82], b: [30, 14, 44], c: [112, 72, 138], lamp: [255, 200, 240], la: 0.14 },
    mar: { kind: 'felt', a: [28, 70, 118], b: [14, 40, 74], lamp: [200, 230, 255], la: 0.16 },
    cerezo: { kind: 'linen', a: [236, 200, 206], b: [196, 150, 160], lamp: [255, 236, 240], la: 0.1 },
    jade: { kind: 'marble', a: [40, 96, 78], b: [18, 52, 42], c: [180, 230, 200], d: [214, 176, 114], lamp: [220, 255, 230], la: 0.12 },
    dorado: { kind: 'velvet', a: [150, 112, 40], b: [80, 56, 14], c: [240, 210, 130], lamp: [255, 230, 170], la: 0.16 },
    glaciar: { kind: 'slate', a: [128, 160, 184], b: [74, 100, 124], c: [214, 234, 248], lamp: [220, 240, 255], la: 0.14 },
    arenisca: { kind: 'terra', a: [192, 150, 98], b: [146, 104, 62], c: [104, 74, 46], lamp: [255, 226, 180], la: 0.12 },
    neon: { kind: 'slate', a: [26, 30, 46], b: [10, 12, 22], c: [70, 220, 255], lamp: [255, 120, 230], la: 0.16 },
    abisal: { kind: 'felt', a: [18, 64, 76], b: [8, 34, 44], lamp: [140, 230, 255], la: 0.18 },
    vacio: { kind: 'velvet', a: [26, 14, 36], b: [8, 4, 12], c: [130, 70, 170], lamp: [255, 140, 220], la: 0.14 },
    nevado: { kind: 'linen', a: [224, 232, 240], b: [176, 190, 208], lamp: [255, 244, 228], la: 0.1 },
    cedro: { kind: 'wood', a: [140, 62, 42], b: [78, 30, 18], c: [182, 96, 66], planks: 5, rings: 8, lamp: [255, 214, 170], la: 0.15 },
    marfil: { kind: 'marble', a: [232, 224, 208], b: [196, 186, 166], c: [150, 136, 116], d: [214, 176, 114], lamp: [255, 246, 228], la: 0.08 },
    burdeos: { kind: 'velvet', a: [104, 22, 40], b: [52, 8, 18], c: [170, 60, 84], lamp: [255, 210, 200], la: 0.14 },
    grafito: { kind: 'slate', a: [44, 44, 48], b: [20, 20, 23], c: [214, 176, 114], lamp: [255, 230, 190], la: 0.14 },
    restaurador: { kind: 'astral', a: [34, 22, 12], b: [12, 8, 4], c: [242, 196, 90], d: [99, 226, 212], lamp: [255, 224, 160], la: 0.18 },
    arce: { kind: 'wood', a: [214, 176, 128], b: [168, 128, 84], c: [236, 206, 160], planks: 6, rings: 11, lamp: [255, 240, 210], la: 0.1 },
    esmeralda: { kind: 'felt', a: [20, 110, 80], b: [8, 66, 46], lamp: [230, 255, 230], la: 0.17 },
    ciruela: { kind: 'velvet', a: [88, 30, 70], b: [40, 10, 32], c: [150, 80, 130], lamp: [255, 210, 240], la: 0.14 },
    avellana: { kind: 'leather', a: [150, 100, 58], b: [92, 56, 28], lamp: [255, 226, 180], la: 0.14 },
    perla: { kind: 'marble', a: [226, 228, 236], b: [186, 190, 204], c: [140, 150, 176], d: [200, 210, 230], lamp: [240, 244, 255], la: 0.08 },
    carbon: { kind: 'slate', a: [36, 36, 40], b: [16, 16, 18], c: [200, 120, 72], lamp: [255, 214, 180], la: 0.15 },
    rosada: { kind: 'terra', a: [204, 140, 130], b: [160, 96, 90], c: [110, 70, 66], lamp: [255, 228, 220], la: 0.11 },
    nebula: { kind: 'astral', a: [40, 16, 56], b: [12, 4, 22], c: [255, 127, 200], d: [150, 120, 255], lamp: [230, 170, 255], la: 0.16 },
    astral: { kind: 'astral', a: [20, 24, 52], b: [8, 9, 24], c: [214, 176, 114], d: [99, 226, 212], lamp: [160, 200, 255], la: 0.14 },
  };

  /* ---- ruido de valor periódico (rejilla px × py que se repite) ---- */
  /* valores de la rejilla con un hash entero por punto (un generador secuencial deja rayas visibles) */
  function h32(n) { n = Math.imul(n ^ (n >>> 16), 0x7feb352d); n = Math.imul(n ^ (n >>> 15), 0x846ca68b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  function lattice(r, px, py) { const seed = (r() * 4294967296) | 0, a = new Float32Array(px * py); for (let i = 0; i < a.length; i++) a[i] = h32(seed ^ Math.imul(i + 1, 0x9e3779b1)); return { a, px, py }; }
  function vn(L, x, y) {
    const { a, px, py } = L;
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const p = a[y0 * px + x0], q = a[y0 * px + x1], s = a[y1 * px + x0], t = a[y1 * px + x1];
    return p + (q - p) * sx + (s - p) * sy + (p - q - s + t) * sx * sy;
  }
  /* fbm periódico en coordenadas de tesela (u,v ∈ [0,1)) */
  function fbm(r, px, py, oct, gain = 0.5) {
    const Ls = []; for (let o = 0; o < oct; o++) Ls.push(lattice(r, px << o, py << o));
    let norm = 0; for (let o = 0, a = 1; o < oct; o++, a *= gain) norm += a;
    return (u, v) => { let s = 0, a = 1; for (let o = 0; o < oct; o++, a *= gain) { const L = Ls[o]; s += a * vn(L, u * L.px, v * L.py); } return s / norm; };
  }
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];

  function generate(id, S) {
    const T = TABLES[id] || TABLES.nogal;
    const r = NX.rng(NX.hash('mesa:' + id));
    const img = new ImageData(S, S), d = img.data;
    const put = (i, c, k = 1) => { d[i] = c[0] * k; d[i + 1] = c[1] * k; d[i + 2] = c[2] * k; d[i + 3] = 255; };
    const px1 = 1 / S;
    let post = null;

    if (T.kind === 'wood') {
      // veta: anillos casi rectos a lo largo del tablón con alguna «catedral», poros finos y radios medulares
      const P = T.planks, warp = fbm(r, 2, P * 3, 4), arch = fbm(r, 1, P, 3), pores = fbm(r, 10, 260, 2, 0.6), streak = fbm(r, 3, 70, 4), tone = fbm(r, 3, P * 2, 3), fleck = fbm(r, 30, 260, 1);
      const off = [], jx = [], pt = [], rf = [];
      for (let i = 0; i < P; i++) { off.push(r()); jx.push(r()); pt.push(0.88 + r() * 0.24); rf.push(T.rings * (0.8 + r() * 0.5)); }
      for (let y = 0; y < S; y++) {
        const v = y / S, pf = v * P, pi = Math.floor(pf), pv = pf - pi;
        for (let x = 0; x < S; x++) {
          const u = x / S, uu = (u + off[pi]) % 1;
          const ar = arch(uu, v), w = warp(uu, v) * 0.9 + Math.pow(Math.abs(Math.sin(3.1416 * uu * 2 + ar * 4)), 6) * 0.35 * ar;
          const g = pv * rf[pi] + w * 1.3;
          const ring = 0.5 + 0.5 * Math.cos(6.2832 * g);
          const late = Math.pow(ring, 10) * 0.75 + Math.pow(ring, 2) * 0.25;   // madera tardía: líneas finas y oscuras
          const po = pores(uu, v), st = streak(uu, v);
          let c = mix(T.a, T.b, clamp01(late * 0.62 + Math.max(0, po - 0.55) * 1.1 + (st - 0.5) * 0.7 + 0.12));
          c = mix(c, T.c, clamp01((tone(uu, v) - 0.5) * 1.6) * 0.45);
          const fl = fleck(uu, v); if (fl > 0.82) c = mix(c, T.c, (fl - 0.82) * 1.2);                       // radios medulares
          let k = pt[pi] * (0.965 + 0.07 * Math.sin(pv * 3.1416));
          const seam = Math.min(pv, 1 - pv) * S / P;
          if (seam < 1.4) k *= 0.38 + 0.62 * (seam / 1.4);
          else if (pv < 0.5 && seam < 3.2) k *= 1.07;
          const dj = Math.abs(u - jx[pi]) * S;
          if (dj < 1.1) k *= 0.45 + 0.55 * (dj / 1.1);
          put((y * S + x) * 4, c, k);
        }
      }
    } else if (T.kind === 'felt' || T.kind === 'velvet') {
      const mott = fbm(r, 3, 3, 4), fib = fbm(r, 64, 64, 3, 0.6), fib2 = fbm(r, 160, 160, 2);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, m = mott(u, v), f = fib(u, v), g = fib2(u, v);
        let c;
        if (T.kind === 'velvet') { const sh = sstep(0.3, 0.85, m); c = mix(T.b, T.a, 0.5 + 0.5 * sh); c = mix(c, T.c, Math.pow(sh, 3) * 0.3); put((y * S + x) * 4, c, 0.94 + (g - 0.5) * 0.16); }
        else { c = mix(T.b, T.a, clamp01(0.35 + (m - 0.5) * 1.3 + (f - 0.5) * 0.8)); put((y * S + x) * 4, c, 0.9 + (g - 0.5) * 0.34); }
      }
    } else if (T.kind === 'linen') {
      const N = Math.round(S / 5.5), slubX = lattice(r, N, 1), slubY = lattice(r, 1, N), mott = fbm(r, 4, 4, 3), hair = fbm(r, 128, 128, 2);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const tx = (x / S) * N, ty = (y / S) * N, ix = Math.floor(tx), iy = Math.floor(ty), fx = tx - ix, fy = ty - iy;
        const thx = 0.78 + 0.44 * slubX.a[ix % N], thy = 0.78 + 0.44 * slubY.a[iy % N];
        const over = ((ix + iy) & 1) === 0;
        const pw = Math.sin(Math.PI * fx), pf = Math.sin(Math.PI * fy);
        let h = over ? Math.pow(pw, 0.7) * thx : Math.pow(pf, 0.7) * thy;   // hilo de urdimbre o de trama encima
        const gap = Math.min(pw, pf); h *= 0.55 + 0.45 * sstep(0.02, 0.25, Math.max(pw, pf));
        const c = mix(T.b, T.a, clamp01(0.25 + h * 0.7 + (mott(x / S, y / S) - 0.5) * 0.4));
        put((y * S + x) * 4, c, (0.9 + (hair(x / S, y / S) - 0.5) * 0.2) * (0.86 + 0.14 * gap + 0.1));
      }
    } else if (T.kind === 'slate') {
      const lay = fbm(r, 2, 14, 5), cleft = fbm(r, 24, 48, 3), fleck = fbm(r, 200, 200, 1);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, l = lay(u, v), cl = cleft(u, v), f = fleck(u, v);
        let c = mix(T.b, T.a, clamp01(0.3 + (l - 0.5) * 1.8 + (cl - 0.5) * 0.7));
        const step = Math.abs(((l * 9) % 1) - 0.5) < 0.03 ? 1.12 : 1;      // escalones de exfoliación
        put((y * S + x) * 4, c, step);
      }
    } else if (T.kind === 'terra') {
      const G = 4, grout = 0.022, surf = fbm(r, 8, 8, 4), pit = fbm(r, 90, 90, 2), tint = [];
      for (let i = 0; i < G * G; i++) tint.push([0.86 + r() * 0.24, r() * 0.35]);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, gx = u * G, gy = v * G, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
        const e = Math.min(fx, 1 - fx, fy, 1 - fy), td = tint[iy * G + ix];
        let c, k = 1;
        if (e < grout) { c = T.c; k = 0.85 + 0.3 * surf(u, v); }
        else {
          c = mix(T.a, T.b, clamp01(td[1] + (surf(u, v) - 0.5) * 1.1));
          k = td[0] * (0.88 + 0.12 * sstep(grout, grout * 3.2, e));      // bordes redondeados algo más oscuros
          if (fx < 0.12 && e < grout * 4) k *= 1.06;                       // canto que coge luz
          const p = pit(u, v); if (p > 0.78) k *= 1 - (p - 0.78) * 2.2;   // poros
        }
        put((y * S + x) * 4, c, k);
      }
    } else if (T.kind === 'marble') {
      // vetas por turbulencia con dominio deformado: anchas y difusas, finas y nítidas, y alguna de oro
      const wp = fbm(r, 2, 2, 6, 0.55), wq = fbm(r, 3, 3, 6, 0.55), wp2 = fbm(r, 4, 4, 5), cloud = fbm(r, 2, 2, 5), cloud2 = fbm(r, 6, 6, 4), sp = fbm(r, 160, 160, 1);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, qx = wp(u, v), qy = wq(u, v);
        const f = u + v + 1.7 * qx + 0.9 * qy;
        const s1 = Math.abs(Math.sin(3.1416 * 2 * f));
        const s2 = Math.abs(Math.sin(3.1416 * 2 * (2 * u - v + 2.4 * wp2(u, v) + qy)));
        const wide = Math.exp(-s1 * 9) * (0.4 + 0.6 * cloud2(u, v));
        const thin = Math.exp(-s2 * 60);
        let c = mix(T.b, T.a, clamp01(cloud(u, v) * 1.3 - 0.1));
        c = mix(c, [T.a[0] * 1.8, T.a[1] * 1.8, T.a[2] * 2], wide * 0.5);
        c = mix(c, T.c, thin * 0.75 + Math.pow(wide, 3) * 0.35);
        if (thin > 0.4 && qx > 0.58) c = mix(c, T.d, 0.7 * thin);
        put((y * S + x) * 4, c, 0.97 + (sp(u, v) - 0.5) * 0.08);
      }
    } else if (T.kind === 'leather') {
      // grano granulado: celdas de Worley periódicas (F2 − F1 marca los surcos entre granos)
      const N = 96, pts = new Float32Array(N * N * 2); for (let i = 0; i < N * N * 2; i++) pts[i] = 0.15 + r() * 0.7;
      const ton = fbm(r, 3, 3, 5), sheen = fbm(r, 2, 2, 3), micro = fbm(r, 180, 180, 1);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const gx = (x / S) * N, gy = (y / S) * N, ix = Math.floor(gx), iy = Math.floor(gy);
        let f1 = 9, f2 = 9;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          const cx = ix + ox, cy = iy + oy, wx = ((cx % N) + N) % N, wy = ((cy % N) + N) % N, j = (wy * N + wx) * 2;
          const dx = cx + pts[j] - gx, dy = cy + pts[j + 1] - gy, dd = dx * dx + dy * dy;
          if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
        }
        const edge = Math.sqrt(f2) - Math.sqrt(f1);               // 0 en el surco
        const groove = 1 - sstep(0, 0.22, edge), dome = Math.sqrt(clamp01(1 - Math.sqrt(f1) * 1.4));
        const u = x / S, v = y / S;
        const c = mix(T.b, T.a, clamp01(0.3 + (ton(u, v) - 0.5) * 1.3 + sstep(0.55, 0.9, sheen(u, v)) * 0.3));
        put((y * S + x) * 4, c, (0.9 + dome * 0.12 - groove * 0.26) * (0.96 + (micro(u, v) - 0.5) * 0.12));
      }
    } else if (T.kind === 'astral') {
      const neb = fbm(r, 3, 3, 5), neb2 = fbm(r, 5, 5, 4), dust = fbm(r, 220, 220, 1);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, n = neb(u, v), n2 = neb2(u, v);
        let c = mix(T.b, T.a, clamp01((n - 0.35) * 1.6));
        c = mix(c, [60, 40, 110], sstep(0.55, 0.85, n2) * 0.45);
        put((y * S + x) * 4, c);
      }
      // estrellas y constelaciones dibujadas encima (repetidas en las 9 posiciones para que no haya costuras)
      post = (c) => {
        const R = NX.rng(NX.hash('astral-stars')), stars = [];
        for (let i = 0; i < 70; i++) stars.push([R() * S, R() * S, 0.4 + R() * 1.4 * (S / 512)]);
        // cada constelación une estrellas cercanas (cadena del vecino más próximo aún libre)
        const used = new Set(), cons = [];
        for (const seed of [3, 31, 50, 12]) {
          const ch = [seed]; used.add(seed);
          while (ch.length < 5) {
            const [ax, ay] = stars[ch[ch.length - 1]]; let best = -1, bd = (S * 0.22) ** 2;
            stars.forEach(([bx, by], i) => { if (used.has(i)) return; const dd = (bx - ax) ** 2 + (by - ay) ** 2; if (dd < bd) { bd = dd; best = i; } });
            if (best < 0) break; ch.push(best); used.add(best);
          }
          if (ch.length > 2) cons.push(ch);
        }
        for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
          c.strokeStyle = `rgba(${T.c.join(',')},.28)`; c.lineWidth = 0.8 * (S / 512);
          for (const k of cons) { c.beginPath(); k.forEach((i, j) => { const s = stars[i]; j ? c.lineTo(s[0] + ox, s[1] + oy) : c.moveTo(s[0] + ox, s[1] + oy); }); c.stroke(); }
          for (const [sx, sy, sr] of stars) { const g = c.createRadialGradient(sx + ox, sy + oy, 0, sx + ox, sy + oy, sr * 3.5); g.addColorStop(0, 'rgba(255,248,230,.95)'); g.addColorStop(1, 'rgba(255,248,230,0)'); c.fillStyle = g; c.fillRect(sx + ox - sr * 4, sy + oy - sr * 4, sr * 8, sr * 8); }
          c.strokeStyle = `rgba(${T.c.join(',')},.16)`; c.lineWidth = 1 * (S / 512);
          c.beginPath(); c.arc(S * 0.5 + ox, S * 0.5 + oy, S * 0.31, 0, 6.2832); c.stroke();
          c.beginPath(); c.arc(S * 0.5 + ox, S * 0.5 + oy, S * 0.29, 0, 6.2832); c.stroke();
        }
      };
    }
    const cv = NX.canvas(S, S), c = cv.getContext('2d');
    c.putImageData(img, 0, 0);
    // motas redondas (mica de la pizarra, polvo de estrellas), repetidas en los bordes para no dejar costuras
    const specks = (n, col, rmin, rmax, amin, amax) => {
      const R = NX.rng(NX.hash('motas:' + id)), k = S / 512;
      for (let i = 0; i < n; i++) {
        const x = R() * S, y = R() * S, rr = (rmin + R() * (rmax - rmin)) * k, a = amin + R() * (amax - amin);
        for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const X = x + ox, Y = y + oy; if (X < -4 || Y < -4 || X > S + 4 || Y > S + 4) continue; c.fillStyle = `rgba(${col},${a})`; c.beginPath(); c.arc(X, Y, rr, 0, 6.2832); c.fill(); }
      }
    };
    if (T.kind === 'slate') specks(900, '170,186,200', 0.3, 0.9, 0.08, 0.35);
    if (T.kind === 'astral') specks(1400, '225,228,255', 0.25, 0.7, 0.15, 0.7);
    if (post) post(c);
    return cv;
  }

  /* caché por mesa y tamaño (una mesa a 1024 px tarda unos cientos de ms; se genera una vez) */
  const cache = new Map();
  function texture(id, S = 512) {
    const key = id + '@' + S;
    if (!cache.has(key)) { if (cache.size > 24) cache.clear(); cache.set(key, generate(TABLES[id] ? id : 'nogal', S)); }
    return cache.get(key);
  }
  /* luz de lámpara y viñeteado de la mesa, a pantalla completa */
  function light(id, w, h) {
    const T = TABLES[id] || TABLES.nogal, cv = NX.canvas(Math.max(2, w), Math.max(2, h)), c = cv.getContext('2d');
    const R = Math.hypot(w, h) * 0.62, cx = w * 0.5, cy = h * 0.4;
    let g = c.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, `rgba(${T.lamp.join(',')},${T.la})`); g.addColorStop(0.45, `rgba(${T.lamp.join(',')},${T.la * 0.35})`); g.addColorStop(1, `rgba(${T.lamp.join(',')},0)`);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createRadialGradient(cx, cy, R * 0.35, cx, cy, R * 1.05);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,.22)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    return cv;
  }
  /* miniatura para la tienda y la personalización */
  function preview(canvas, id) {
    const W = canvas.width, H = canvas.height, c = canvas.getContext('2d'), tex = texture(id, 256);
    const pat = c.createPattern(tex, 'repeat'); c.fillStyle = pat; c.fillRect(0, 0, W, H);
    c.drawImage(light(id, W, H), 0, 0);
  }
  // tapete de cada mundo (se usa si el jugador tiene equipado «Tapete de cada mundo»)
  /* mesas exclusivas de cada portal destacado: colores de su colección */
  (function bannerTables() {
    const CP = NX.catalog && NX.catalog.COLL_PRIZE; if (!CP) return;
    const KIND = { retro: 'velvet', agua: 'felt', moda: 'marble', europa: 'leather', pueblos: 'wood', sabores: 'terra', victoria: 'velvet', civil: 'marble', cosmos: 'astral', planetas: 'marble', islas: 'slate', objetos: 'leather', ciudad: 'linen', olvido: 'slate', ochenta: 'slate', oceano: 'felt' };
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    for (const [k, v] of Object.entries(CP)) {
      const t = rgb(v.tint), d = rgb(v.fr[0]), l = rgb(v.glow), kind = KIND[k] || 'velvet';
      TABLES['ban-' + k] = { kind, a: mix(t, [0, 0, 0], kind === 'linen' || kind === 'marble' ? 0 : 0.35), b: mix(d, [0, 0, 0], 0.2), c: mix(l, t, 0.3), d: rgb(v.fr[2]), planks: 5, rings: 8, lamp: l, la: 0.16 };
    }
  })();
  const WORLD = { santuario: 'noche', frostheim: 'glaciar', nocturnia: 'terciopelo', akharet: 'arenisca', sylvaria: 'fieltro', neon: 'neon', abismo: 'abisal', eldoria: 'cuero', cronopolis: 'roble', galeria: 'lino', cosmos: 'astral', vacio: 'vacio', 'ev-navidad': 'nevado' };
  const resolve = (id, world) => (id === 'mundo' ? WORLD[world] || 'nogal' : id);
  NX.mesas = { TABLES, WORLD, resolve, texture, light, preview, ids: Object.keys(TABLES) };
})();
