'use strict';
/* NEXO · peculiaridades de cada mundo.
   Cada mundo de la campaña tiene una mecánica propia que se juega en cualquier dificultad.
   Solo se activan en partidas de campaña de un jugador (nunca en multijugador ni en espectador,
   porque moverían piezas que los demás no ven).

   El motor llama a estos ganchos, todos opcionales:
     tick(t)                → true si hay que redibujar
     canPick(g) / tap(g,p)  → bloquear una pieza y qué pasa al tocarla
     spriteFor(p,g)         → otra imagen para la pieza (hojas, gris, quemada)
     decorate(ctx,p,g)      → dibujar encima de la pieza (coordenadas del grupo)
     under(ctx)             → dibujar bajo las piezas (coordenadas del mundo)
     overlay(ctx,w,h,dpr)   → dibujar sobre todo (coordenadas de pantalla en px CSS)
     onPick(list) / onDrop(groups, joined, vel)
     save() → estado que se guarda con la partida */
(function () {
  const now = () => performance.now();
  const TAU = Math.PI * 2;
  const loose = (e, g) => !!g && g.tray < 0 && !g.locked && !g.held && !(e.drag && e.drag.set.has(g.id));
  const every = (min, max, first) => { let next = now() + (first != null ? first : min + Math.random() * (max - min)); return (t) => { if (t >= next) { next = t + min + Math.random() * (max - min); return true; } return false; }; };
  const say = (e, kind) => e.hooks.onMech && e.hooks.onMech(kind);
  const toScreen = (e, wx, wy) => [(wx - e.cam.x) * e.cam.z + e.w / 2, (wy - e.cam.y) * e.cam.z + e.h / 2];

  const DEFS = {
    /* Santuario · Destellos: de vez en cuando brillan dos piezas que encajan entre sí */
    destellos(e) {
      const due = every(20000, 28000, 9000); let force = false;
      return {
        power() { force = true; return true; },
        tick(t) {
          if (!due(t) && !force) return false;
          force = false;
          const cand = [];
          for (const g of e.groups.values()) {
            if (!loose(e, g)) continue;
            for (const id of g.ids) {
              const p = e.pieces[id];
              for (const [dc, dr] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
                const c = p.c + dc, r = p.r + dr; if (c < 0 || r < 0 || c >= e.cols || r >= e.rows) continue;
                const q = e.pieces[r * e.cols + c]; if (q.g !== g.id && loose(e, e.groups.get(q.g))) cand.push([p, q]);
              }
            }
          }
          if (!cand.length) return false;
          const pair = cand[Math.floor(Math.random() * cand.length)];
          for (const x of pair) { const [cx, cy] = e._pieceCenter(x); for (let i = 0; i < 4; i++) e.effects.push({ type: 'ring', x: cx, y: cy, t0: t + i * 380, dur: 950, color: '#ffe3a3' }); }
          say(e, 'sparkle'); return true;
        },
      };
    },

    /* Evento de invierno · Nieve: algunas piezas llegan tapadas por la nieve y no se ve su dibujo.
       Se limpian cogiéndolas y sacudiéndolas: cada movimiento con la pieza en la mano quita un poco de nieve. */
    nieve(e, st) {
      const snow = new Map(st && st.snow ? st.snow : []);
      if (!st) { const r = NX.rng((e.cfg.seed ^ 0x5a0a) >>> 0); for (const g of e.groups.values()) if (g.ids.length === 1 && !g.locked && g.tray < 0 && r() < 0.22 + 0.04 * (e.cfg.k || 0)) snow.set(g.ids[0], 1); }
      const last = new Map(), flakes = new Map();
      const dots = (p) => { if (!flakes.has(p.id)) { const r = NX.rng(p.id * 3301 + 7), s = e.s; flakes.set(p.id, Array.from({ length: 14 }, () => [s * (0.1 + r() * 0.8), s * (0.1 + r() * 0.8), s * (0.02 + r() * 0.05)])); } return flakes.get(p.id); };
      return {
        count: () => snow.size,
        power() { if (!snow.size) return false; for (const id of snow.keys()) { const [cx, cy] = e._pieceCenter(e.pieces[id]); e._burst(cx, cy, true); } snow.clear(); say(e, 'thaw'); e.dirty = true; return true; },
        tick() {
          if (!e.drag || !snow.size) { last.clear(); return false; }
          let changed = false;
          for (const gid of e.drag.set) {
            const g = e.groups.get(gid); if (!g) continue;
            const ids = g.ids.filter((id) => snow.has(id)); if (!ids.length) continue;
            const prev = last.get(gid); last.set(gid, [g.x, g.y]); if (!prev) continue;
            const d = Math.hypot(g.x - prev[0], g.y - prev[1]); if (d < 0.5) continue;
            const loss = Math.min(0.2, d / (e.s * 7));
            for (const id of ids) {
              const v = snow.get(id) - loss;
              const [cx, cy] = e._pieceCenter(e.pieces[id]);
              if (Math.random() < 0.5) e.effects.push({ type: 'ring', x: cx + (Math.random() - 0.5) * e.s * 0.6, y: cy + (Math.random() - 0.5) * e.s * 0.6, t0: now(), dur: 420, color: '#ffffff' });
              if (v <= 0) { snow.delete(id); e._burst(cx, cy, true); say(e, 'thaw'); } else snow.set(id, v);
            }
            changed = true;
          }
          return changed;
        },
        decorate(ctx, p) {
          const v = snow.get(p.id); if (!v) return;
          const s = e.s; ctx.save(); ctx.translate(p.c * s, p.r * s); ctx.clip(p.path);
          const a = 0.35 + 0.63 * v;
          const gr = ctx.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, `rgba(214,230,245,${a})`);
          ctx.fillStyle = gr; ctx.fillRect(-s, -s, s * 3, s * 3);
          ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a + 0.15)})`;
          for (const [x, y, r] of dots(p)) { ctx.beginPath(); ctx.arc(x, y, r * (0.6 + v), 0, TAU); ctx.fill(); }
          ctx.fillStyle = `rgba(160,190,220,${0.25 * v})`;
          for (const [x, y, r] of dots(p).slice(0, 5)) { ctx.beginPath(); ctx.arc(x + r, y + r, r * 0.8, 0, TAU); ctx.fill(); }
          ctx.restore();
        },
        save: () => ({ snow: [...snow] }),
      };
    },

    /* Frostheim · Hielo: algunas piezas llegan congeladas y hay que romper el hielo con tres toques */
    hielo(e, st) {
      const ice = new Map(st && st.hp ? st.hp : []);
      if (!st) { const r = NX.rng((e.cfg.seed ^ 0x51515) >>> 0); for (const g of e.groups.values()) if (g.ids.length === 1 && !g.locked && g.tray < 0 && r() < 0.24) ice.set(g.ids[0], 3); }
      const cracks = new Map();
      const crackOf = (p) => {
        if (!cracks.has(p.id)) {
          const r = NX.rng(p.id * 7919 + 13), s = e.s, out = [];
          for (let i = 0; i < 5; i++) { let x = s * (0.3 + r() * 0.4), y = s * (0.3 + r() * 0.4); const pts = [[x, y]]; for (let j = 0; j < 4; j++) { x += (r() - 0.5) * s * 0.45; y += (r() - 0.5) * s * 0.45; pts.push([x, y]); } out.push(pts); }
          cracks.set(p.id, out);
        }
        return cracks.get(p.id);
      };
      return {
        count: () => ice.size,
        power() { if (!ice.size) return false; for (const id of ice.keys()) { const [cx, cy] = e._pieceCenter(e.pieces[id]); e.effects.push({ type: 'ring', x: cx, y: cy, t0: now(), dur: 600, color: '#ffb46a' }); } ice.clear(); say(e, 'thaw'); e.dirty = true; return true; },
        canPick: (g) => !g.ids.some((id) => ice.has(id)),
        tap(g, p) {
          const id = ice.has(p.id) ? p.id : g.ids.find((i) => ice.has(i)); if (id == null) return;
          const v = ice.get(id) - 1, [cx, cy] = e._pieceCenter(e.pieces[id]);
          if (v <= 0) { ice.delete(id); e._burst(cx, cy, true); say(e, 'thaw'); }
          else { ice.set(id, v); e.effects.push({ type: 'ring', x: cx, y: cy, t0: now(), dur: 380, color: '#d6f2ff' }); say(e, 'crack'); }
          e.dirty = true;
        },
        decorate(ctx, p) {
          const v = ice.get(p.id); if (!v) return;
          const s = e.s; ctx.save(); ctx.translate(p.c * s, p.r * s);
          ctx.fillStyle = 'rgba(205,238,255,0.6)'; ctx.fill(p.path);
          const gr = ctx.createLinearGradient(0, 0, s, s); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(150,205,255,0.35)');
          ctx.fillStyle = gr; ctx.fill(p.path);
          ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1, s * 0.025); ctx.stroke(p.path);
          ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(0.8, s * 0.014);
          for (const pts of crackOf(p).slice(0, (3 - v) * 2 + 1)) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
          ctx.restore();
        },
        save: () => ({ hp: [...ice] }),
      };
    },

    /* Nocturnia · Apagón: solo ves la mesa a la luz de un farol, que parpadea y a veces casi se apaga */
    apagon(e) {
      e.fog = true;
      const due = every(30000, 45000, 18000); let black = 0, lit = 0;
      return {
        power() { lit = now() + 30000; black = 0; return true; },
        tick(t) {
          if (t < lit) { e.fog = false; return false; }
          if (!e.fog) { e.fog = true; }
          let sc = 1.5 + Math.sin(t / 170) * 0.035 + Math.sin(t / 61) * 0.02;
          if (due(t)) { black = t; say(e, 'blackout'); }
          if (black && t - black < 3600) { const k = (t - black) / 3600; sc *= 0.35 + 0.65 * Math.pow(k, 3); }
          e.fogScale = sc; return true;
        },
      };
    },

    /* Akharet · Tormenta de arena: cada cierto tiempo una ráfaga arrastra las piezas sueltas */
    arena(e) {
      const due = every(30000, 42000, 20000); let storm = null, calm = 0;
      return {
        power() { calm = now() + 120000; storm = null; return true; },
        tick(t) {
          if (t < calm) { due(t); return false; }
          if (!storm && due(t)) { storm = { t0: t, a: Math.random() * TAU, pushed: false }; say(e, 'storm'); }
          if (!storm) return false;
          const k = t - storm.t0;
          if (!storm.pushed && k > 2400) {
            storm.pushed = true; const dx = Math.cos(storm.a), dy = Math.sin(storm.a);
            for (const g of e.groups.values()) { if (!loose(e, g) || g.ids.length > 2) continue; const d = e.s * (0.5 + Math.random() * 1.1); g.x += dx * d + (Math.random() - 0.5) * e.s * 0.3; g.y += dy * d + (Math.random() - 0.5) * e.s * 0.3; }
            say(e, 'gust');
          }
          if (k > 5000) storm = null;
          return true;
        },
        overlay(ctx, w, h) {
          if (!storm) return;
          const t = now(), k = (t - storm.t0) / 5000, a = Math.sin(Math.PI * Math.min(1, k)), dx = Math.cos(storm.a), dy = Math.sin(storm.a);
          ctx.fillStyle = `rgba(214,168,96,${0.28 * a})`; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = `rgba(240,210,150,${0.55 * a})`; ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let i = 0; i < 180; i++) {
            const sx = ((i * 97.3 + t * 0.9 * dx * (1 + (i % 5) * 0.2)) % (w + 80) + w + 80) % (w + 80) - 40;
            const sy = ((i * 53.7 + t * 0.9 * dy * (1 + (i % 7) * 0.15)) % (h + 80) + h + 80) % (h + 80) - 40;
            const L = 10 + (i % 9) * 3; ctx.moveTo(sx, sy); ctx.lineTo(sx - dx * L, sy - dy * L);
          }
          ctx.stroke();
        },
      };
    },

    /* Sylvaria · Hojarasca: algunas piezas están tapadas por hojas hasta que las levantas */
    hojarasca(e, st) {
      const cov = new Set(st && st.cov ? st.cov : []);
      if (!st) { const r = NX.rng((e.cfg.seed ^ 0x7a7a7) >>> 0); for (const g of e.groups.values()) if (g.ids.length === 1 && !g.locked && g.tray < 0 && r() < 0.35) cov.add(g.ids[0]); }
      const COLS = ['#3f6b2a', '#5b8a32', '#7a9a3a', '#a0702a', '#8a4a1f', '#c08a3a', '#2d5a2a', '#b85a28'];
      const leaf = (p) => {
        if (p.leaf) return p.leaf;
        const sp = e.sp, pad = e.pad, s = e.s, cv = NX.canvas(sp, sp), x = cv.getContext('2d'), r = NX.rng(p.id * 131 + 7);
        x.translate(pad, pad); x.save(); x.clip(p.path); x.fillStyle = '#2a3f1f'; x.fillRect(-pad, -pad, sp, sp);
        for (let i = 0; i < 26; i++) {
          const L = s * (0.16 + r() * 0.2); x.save(); x.translate(-pad + r() * sp, -pad + r() * sp); x.rotate(r() * TAU);
          x.fillStyle = COLS[Math.floor(r() * COLS.length)]; x.beginPath(); x.moveTo(-L, 0); x.quadraticCurveTo(0, -L * 0.55, L, 0); x.quadraticCurveTo(0, L * 0.55, -L, 0); x.fill();
          x.strokeStyle = 'rgba(0,0,0,0.28)'; x.lineWidth = Math.max(0.6, s * 0.008); x.beginPath(); x.moveTo(-L * 0.9, 0); x.lineTo(L * 0.9, 0); x.stroke(); x.restore();
        }
        const lw = Math.max(1.2, s * 0.03); x.lineWidth = lw * 2;
        x.save(); x.translate(lw * 0.7, lw * 0.7); x.strokeStyle = 'rgba(255,255,255,0.22)'; x.stroke(p.path); x.restore();
        x.lineWidth = Math.max(1, lw * 0.5); x.strokeStyle = 'rgba(0,0,0,0.42)'; x.stroke(p.path); x.restore();
        p.leaf = cv; return cv;
      };
      const reveal = (id) => {
        if (!cov.delete(id)) return;
        const [cx, cy] = e._pieceCenter(e.pieces[id]), t = now();
        for (let i = 0; i < 7; i++) { const a = Math.random() * TAU, v = 0.6 + Math.random() * 0.9; e.effects.push({ type: 'p', shape: 'petal', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.3, grav: 0.9, t0: t, dur: 900, color: COLS[i % COLS.length] }); }
        say(e, 'reveal');
      };
      return {
        count: () => cov.size,
        power() { if (!cov.size) return false; for (const id of [...cov]) reveal(id); e.dirty = true; return true; },
        spriteFor: (p) => (cov.has(p.id) ? leaf(p) : null),
        onPick(list) { for (const g of list) for (const id of g.ids) reveal(id); },
        save: () => ({ cov: [...cov] }),
      };
    },

    /* Neon City · Interferencia: la señal falla y la mesa se llena de ruido durante unos segundos */
    interferencia(e) {
      const due = every(22000, 32000, 14000); let g0 = 0, off = 0;
      return {
        power() { off = now() + 120000; g0 = 0; e.dirty = true; return true; },
        tick(t) { if (t < off) { due(t); return false; } if (due(t)) { g0 = t; say(e, 'glitch'); } return !!g0 && t - g0 < 2800; },
        overlay(ctx, w, h, dpr) {
          if (!g0) return; const k = now() - g0; if (k > 2800) return;
          const amp = Math.sin((Math.PI * k) / 2800), cv = e.cv, W = cv.width, H = cv.height;
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
          for (let i = 0; i < 12; i++) { const y = Math.random() * H, bh = (4 + Math.random() * 46) * dpr, dx = (Math.random() - 0.5) * 120 * dpr * amp; ctx.drawImage(cv, 0, y, W, bh, dx, y, W, bh); }
          ctx.globalCompositeOperation = 'screen';
          ctx.fillStyle = `rgba(255,0,150,${0.14 * amp})`; ctx.fillRect(6 * dpr * amp, 0, W, H);
          ctx.fillStyle = `rgba(0,230,255,${0.12 * amp})`; ctx.fillRect(-6 * dpr * amp, 0, W, H);
          ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(0,0,0,${0.22 * amp})`;
          for (let y = 0; y < H; y += 3 * dpr) ctx.fillRect(0, y, W, dpr);
          ctx.restore();
        },
      };
    },

    /* Abismo · Corriente: las piezas sueltas giran despacio alrededor del marco, como en un remolino */
    corriente(e) {
      let last = now(), off = 0;
      return {
        power() { off = now() + 90000; return true; },
        tick(t) {
          const dt = Math.min(0.05, (t - last) / 1000); last = t;
          if (t < off) return false;
          const cx = e.W / 2, cy = e.H / 2, sp = e.s * 0.07; let moved = false;
          for (const g of e.groups.values()) {
            if (!loose(e, g) || g.ids.length > 1) continue;
            const [x, y] = e._center(g), dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, wob = Math.sin(t / 1400 + g.id) * 0.25;
            g.x += (-dy / d + (dx / d) * wob * 0.3) * sp * dt; g.y += (dx / d + (dy / d) * wob * 0.3) * sp * dt; moved = true;
          }
          return moved;
        },
        overlay(ctx, w, h) {
          if (now() < off) return;
          const t = now() / 1000; ctx.save(); ctx.globalCompositeOperation = 'screen';
          for (let i = 0; i < 5; i++) {
            const x = w * (0.5 + 0.42 * Math.sin(t * 0.13 + i * 1.7)), y = h * (0.5 + 0.4 * Math.cos(t * 0.11 + i * 2.3)), R = Math.min(w, h) * (0.25 + 0.1 * Math.sin(t * 0.3 + i));
            const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(120,220,255,0.07)'); g.addColorStop(1, 'rgba(120,220,255,0)');
            ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
          }
          ctx.restore();
        },
      };
    },

    /* Eldoria · Aliento del dragón: un dragón cruza la mesa y chamusca las piezas sueltas de una franja */
    dragon(e) {
      const due = every(36000, 50000, 22000), burnt = new Map(); let fly = null, shield = 0;
      const scorched = (p) => {
        if (p.burn) return p.burn;
        const cv = NX.canvas(e.sp, e.sp), x = cv.getContext('2d'), r = NX.rng(p.id * 17 + 3);
        x.drawImage(p.spr, 0, 0); x.globalCompositeOperation = 'source-atop';
        x.fillStyle = 'rgba(26,10,3,0.8)'; x.fillRect(0, 0, e.sp, e.sp);
        for (let i = 0; i < 12; i++) { x.fillStyle = `rgba(255,${(110 + r() * 90) | 0},30,${0.3 + r() * 0.45})`; x.beginPath(); x.arc(r() * e.sp, r() * e.sp, e.s * (0.015 + r() * 0.035), 0, TAU); x.fill(); }
        p.burn = cv; return cv;
      };
      return {
        power() { shield = now() + 120000; burnt.clear(); e.dirty = true; return true; },
        tick(t) {
          let ch = false;
          if (t < shield && fly && !fly.done) { fly.done = true; }
          for (const [id, t0] of burnt) if (t - t0 > 24000) { burnt.delete(id); ch = true; }
          if (!fly && t < shield) due(t);
          else if (!fly && due(t)) { const vy0 = e.cam.y - e.h / 2 / e.cam.z, vh = e.h / e.cam.z; fly = { t0: t, y: vy0 + vh * (0.3 + Math.random() * 0.4), band: e.s * 1.7, dir: Math.random() < 0.5 ? 1 : -1, done: false }; say(e, 'dragon'); }
          if (fly) {
            const k = t - fly.t0;
            if (!fly.done && k > 1700) { fly.done = true; for (const g of e.groups.values()) { if (!loose(e, g) || g.ids.length > 1) continue; const [, cy] = e._center(g); if (Math.abs(cy - fly.y) < fly.band) burnt.set(g.ids[0], t); } say(e, 'fire'); }
            if (k > 3800) fly = null; ch = true;
          }
          return ch;
        },
        count: () => burnt.size,
        spriteFor: (p, g) => (burnt.has(p.id) && g.ids.length === 1 && !g.locked ? scorched(p) : null),
        onDrop(groups, joined) { if (!joined) return; for (const g of groups) { const gg = e.groups.get(e.pieces[g.ids[0]].g); if (gg) for (const id of gg.ids) burnt.delete(id); } },
        overlay(ctx, w, h) {
          if (!fly) return;
          const k = (now() - fly.t0) / 3800, sy = toScreen(e, 0, fly.y)[1], bh = fly.band * e.cam.z;
          if (k > 0.3 && k < 0.8) { const a = Math.sin(((k - 0.3) / 0.5) * Math.PI); const g = ctx.createLinearGradient(0, sy - bh, 0, sy + bh); g.addColorStop(0, 'rgba(255,120,30,0)'); g.addColorStop(0.5, `rgba(255,140,40,${0.45 * a})`); g.addColorStop(1, 'rgba(255,120,30,0)'); ctx.fillStyle = g; ctx.fillRect(0, sy - bh, w, bh * 2); }
          // sombra del dragón cruzando
          const x = fly.dir > 0 ? -260 + (w + 520) * k : w + 260 - (w + 520) * k, y = sy - bh * 2.2, S = Math.min(w, h) * 0.16, flap = Math.sin(k * 22) * 0.5;
          ctx.save(); ctx.translate(x, y); ctx.scale(fly.dir, 1); ctx.fillStyle = 'rgba(10,4,8,0.42)';
          ctx.beginPath(); ctx.ellipse(0, 0, S * 0.55, S * 0.12, 0, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-S * 0.1, 0); ctx.lineTo(-S * 0.5, -S * (0.7 + flap)); ctx.lineTo(S * 0.25, -S * 0.05); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-S * 0.1, 0); ctx.lineTo(-S * 0.45, S * (0.6 - flap)); ctx.lineTo(S * 0.25, S * 0.05); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(S * 0.5, -S * 0.04); ctx.lineTo(S * 0.78, -S * 0.1); ctx.lineTo(S * 0.5, S * 0.06); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-S * 0.5, 0); ctx.quadraticCurveTo(-S * 0.9, S * 0.15, -S * 1.1, -S * 0.05); ctx.lineWidth = S * 0.06; ctx.strokeStyle = 'rgba(10,4,8,0.42)'; ctx.stroke();
          ctx.restore();
        },
      };
    },

    /* Cronópolis · Ecos del pasado: cada cierto tiempo la imagen completa aparece un instante sobre el marco */
    ecos(e) {
      const due = every(24000, 32000, 10000); let t0 = 0, dur = 4200;
      return {
        power() { t0 = now(); dur = 9000; say(e, 'echo'); return true; },
        tick(t) { if (due(t) && !(t0 && t - t0 < dur)) { t0 = t; dur = 4200; say(e, 'echo'); } return !!t0 && t - t0 < dur; },
        under(ctx) {
          if (!t0 || !e.image) return; const k = (now() - t0) / dur; if (k > 1) return;
          ctx.globalAlpha = Math.sin(Math.PI * k) * 0.34; ctx.drawImage(e.image, 0, 0, e.W, e.H);
          // aguja de reloj que barre el marco
          ctx.globalAlpha = Math.sin(Math.PI * k) * 0.5; ctx.strokeStyle = '#ffe3a3'; ctx.lineWidth = e.s * 0.04;
          const R = Math.hypot(e.W, e.H) / 2, a = -Math.PI / 2 + k * TAU; ctx.beginPath(); ctx.moveTo(e.W / 2, e.H / 2); ctx.lineTo(e.W / 2 + Math.cos(a) * R, e.H / 2 + Math.sin(a) * R); ctx.stroke();
          ctx.globalAlpha = 1;
        },
      };
    },

    /* La Galería Eterna · Sin color: las piezas sueltas están en gris; recuperan el color al unirse */
    gris(e) {
      const gray = (p) => {
        if (p.gray) return p.gray;
        const cv = NX.canvas(e.sp, e.sp), x = cv.getContext('2d');
        x.drawImage(p.spr, 0, 0); x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, e.sp, e.sp);
        x.globalCompositeOperation = 'destination-in'; x.drawImage(p.spr, 0, 0);
        p.gray = cv; return cv;
      };
      let color = 0, wasOn = false;
      return {
        power() { color = now() + 40000; wasOn = true; e.dirty = true; return true; },
        tick(t) { if (wasOn && t >= color) { wasOn = false; return true; } return false; },
        spriteFor: (p, g) => (now() >= color && g.ids.length === 1 && !g.locked ? gray(p) : null),
      };
    },

    /* Cosmos · Ingravidez: al soltar una pieza con impulso sigue flotando hasta frenarse */
    ingravidez(e) {
      const mv = new Map(); let last = now(), off = 0;
      return {
        moving: () => mv.size,
        power() { off = now() + 90000; for (const id of mv.keys()) { const g = e.groups.get(id); if (g) { const res = e._snap(g); if (res.joined || res.placed) e.hooks.onDrop && e.hooks.onDrop([g], res.joined, false); } } mv.clear(); return true; },
        onPick(list) { for (const g of list) mv.delete(g.id); },
        onDrop(groups, joined, vel) {
          if (joined || !vel || now() - vel.t > 90 || now() < off) return;
          let { vx, vy } = vel; const sp = Math.hypot(vx, vy), max = e.s * 14; if (sp < e.s * 0.8) return;
          if (sp > max) { vx *= max / sp; vy *= max / sp; }
          for (const g of groups) { const gg = e.groups.get(e.pieces[g.ids[0]].g); if (loose(e, gg)) mv.set(gg.id, { vx, vy }); }
        },
        tick(t) {
          const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!mv.size) return false;
          for (const [id, m] of mv) {
            const g = e.groups.get(id); if (!loose(e, g)) { mv.delete(id); continue; }
            g.x += m.vx * dt; g.y += m.vy * dt; g.rx = g.x; g.ry = g.y;
            const f = Math.pow(0.35, dt); m.vx *= f; m.vy *= f;
            if (Math.hypot(m.vx, m.vy) < e.s * 0.3) { mv.delete(id); const res = e._snap(g); if (res.joined || res.placed) e.hooks.onDrop && e.hooks.onDrop([g], res.joined, false); }
          }
          return true;
        },
      };
    },
  };

  /* Combinación de varias mecánicas (El Vacío las mezcla) */
  function combine(list) {
    const any = (fn) => list.some((m) => m[fn]);
    const all = (fn, ...a) => { let r = false; for (const m of list) if (m[fn] && m[fn](...a)) r = true; return r; };
    return {
      parts: list,
      tick: (t) => all('tick', t),
      canPick: any('canPick') ? (g) => list.every((m) => !m.canPick || m.canPick(g)) : null,
      tap: (g, p) => { const m = list.find((x) => x.canPick && !x.canPick(g)); if (m && m.tap) m.tap(g, p); },
      spriteFor: any('spriteFor') ? (p, g) => { for (const m of list) { const s = m.spriteFor && m.spriteFor(p, g); if (s) return s; } return null; } : null,
      decorate: any('decorate') ? (...a) => list.forEach((m) => m.decorate && m.decorate(...a)) : null,
      under: any('under') ? (...a) => list.forEach((m) => m.under && m.under(...a)) : null,
      overlay: any('overlay') ? (...a) => list.forEach((m) => m.overlay && m.overlay(...a)) : null,
      onPick: (l) => list.forEach((m) => m.onPick && m.onPick(l)),
      onDrop: (...a) => list.forEach((m) => m.onDrop && m.onDrop(...a)),
      save: () => list.map((m) => (m.save ? m.save() : null)),
    };
  }

  /* textos de cada mecánica (nombre y explicación) */
  const L = (es, en) => ({ es, en });
  const INFO = {
    destellos: { icon: '✦', name: L('Destellos', 'Glints'), desc: L('De vez en cuando brillan dos piezas que encajan entre sí.', 'Every so often two pieces that fit together sparkle.') },
    nieve: { icon: '❅', name: L('Nevada', 'Snowfall'), desc: L('Algunas piezas llegan tapadas por la nieve: cógelas y sacúdelas para limpiarlas.', 'Some pieces arrive covered in snow: pick them up and shake them to clean them.') },
    hielo: { icon: '❄', name: L('Hielo', 'Ice'), desc: L('Algunas piezas llegan congeladas: tócalas tres veces para romper el hielo.', 'Some pieces arrive frozen: tap them three times to break the ice.') },
    apagon: { icon: '☾', name: L('Apagón', 'Blackout'), desc: L('Solo ves la mesa a la luz de un farol, que parpadea y a veces casi se apaga.', 'You only see the table by lantern light, which flickers and sometimes nearly goes out.') },
    arena: { icon: '≋', name: L('Tormenta de arena', 'Sandstorm'), desc: L('Cada cierto tiempo una ráfaga arrastra las piezas sueltas. Une las piezas para que pesen más.', 'Every so often a gust drags the loose pieces. Join pieces so they weigh more.') },
    hojarasca: { icon: '❦', name: L('Hojarasca', 'Fallen leaves'), desc: L('Algunas piezas están tapadas por hojas hasta que las levantas.', 'Some pieces are covered by leaves until you pick them up.') },
    interferencia: { icon: '▚', name: L('Interferencia', 'Interference'), desc: L('La señal falla a ratos y la mesa se llena de ruido durante unos segundos.', 'The signal fails now and then and the table fills with noise for a few seconds.') },
    corriente: { icon: '◌', name: L('Corriente', 'Current'), desc: L('Las piezas sueltas giran despacio alrededor del marco, como en un remolino.', 'Loose pieces slowly drift around the frame, as in a whirlpool.') },
    dragon: { icon: '♆', name: L('Aliento del dragón', 'Dragon breath'), desc: L('Un dragón cruza la mesa y chamusca las piezas sueltas de una franja durante un rato.', 'A dragon crosses the table and scorches the loose pieces in a strip for a while.') },
    ecos: { icon: '◷', name: L('Ecos del pasado', 'Echoes of the past'), desc: L('Cada cierto tiempo la imagen completa aparece un instante sobre el marco.', 'Every so often the full picture flashes over the frame for a moment.') },
    gris: { icon: '◐', name: L('Sin color', 'Colourless'), desc: L('Las piezas sueltas están en gris; recuperan el color al unirse.', 'Loose pieces are grey; they get their colour back when joined.') },
    ingravidez: { icon: '✧', name: L('Ingravidez', 'Zero gravity'), desc: L('Si sueltas una pieza en movimiento, sigue flotando hasta frenarse.', 'If you let go of a moving piece, it keeps floating until it slows down.') },
  };
  /* Habilidades: se compran con monedas del juego y contrarrestan (o aprovechan) cada peculiaridad */
  const SKILLS = {
    destellos: { icon: '✦', price: 40, name: L('Llamada del Nexo', 'Call of the Nexus'), desc: L('Hace brillar al momento dos piezas que encajan entre sí.', 'Makes two pieces that fit together sparkle right now.') },
    nieve: { icon: '♨', price: 70, name: L('Brasero', 'Brazier'), desc: L('Derrite la nieve de todas las piezas tapadas.', 'Melts the snow off every covered piece.') },
    hielo: { icon: '♨', price: 80, name: L('Antorcha', 'Torch'), desc: L('Derrite el hielo de todas las piezas congeladas.', 'Melts the ice off every frozen piece.') },
    apagon: { icon: '☀', price: 70, name: L('Bengala', 'Flare'), desc: L('Ilumina toda la mesa durante 30 segundos.', 'Lights up the whole table for 30 seconds.') },
    arena: { icon: '⚓', price: 60, name: L('Ancla', 'Anchor'), desc: L('Durante 2 minutos, ninguna tormenta mueve tus piezas.', 'For 2 minutes, no storm moves your pieces.') },
    hojarasca: { icon: '༄', price: 70, name: L('Soplo de viento', 'Gust of wind'), desc: L('Barre las hojas de todas las piezas tapadas.', 'Sweeps the leaves off every covered piece.') },
    interferencia: { icon: '⌁', price: 50, name: L('Filtro de señal', 'Signal filter'), desc: L('Sin interferencias durante 2 minutos.', 'No interference for 2 minutes.') },
    corriente: { icon: '≈', price: 60, name: L('Calma', 'Stillness'), desc: L('La corriente se detiene durante 90 segundos.', 'The current stops for 90 seconds.') },
    dragon: { icon: '⛨', price: 70, name: L('Escudo ignífugo', 'Fireproof shield'), desc: L('Limpia las piezas chamuscadas y te protege del dragón durante 2 minutos.', 'Cleans scorched pieces and protects you from the dragon for 2 minutes.') },
    ecos: { icon: '⧗', price: 50, name: L('Detener el tiempo', 'Stop time'), desc: L('Muestra la imagen completa sobre el marco durante 9 segundos.', 'Shows the whole picture over the frame for 9 seconds.') },
    gris: { icon: '✎', price: 60, name: L('Pincel', 'Brush'), desc: L('Devuelve el color a todas las piezas durante 40 segundos.', 'Brings the colour back to every piece for 40 seconds.') },
    ingravidez: { icon: '⊕', price: 50, name: L('Gravedad', 'Gravity'), desc: L('Frena las piezas que flotan y anula la ingravidez durante 90 segundos.', 'Stops floating pieces and cancels zero gravity for 90 seconds.') },
  };
  /* mecánica de cada mundo; El Vacío repasa todas las anteriores, una por puzle */
  const WORLD = { 'ev-navidad': 'nieve', santuario: 'destellos', frostheim: 'hielo', nocturnia: 'apagon', akharet: 'arena', sylvaria: 'hojarasca', neon: 'interferencia', abismo: 'corriente', eldoria: 'dragon', cronopolis: 'ecos', galeria: 'gris', cosmos: 'ingravidez' };
  // cada puzle de El Vacío junta dos mundos (como su ilustración) y sus dos peculiaridades;
  // la Primera Imagen reúne el color perdido de la Galería, la corriente del Abismo y los destellos del Santuario
  const VACIO = [['hielo', 'apagon'], ['arena', 'hojarasca'], ['interferencia', 'corriente'], ['dragon', 'ecos'], ['gris', 'corriente', 'destellos']];
  function forPuzzle(worldId, k) { if (worldId === 'vacio') return VACIO[k] || VACIO[0]; return WORLD[worldId] ? [WORLD[worldId]] : []; }
  function infoFor(worldId, k) {
    if (worldId === 'vacio') return { icon: '✺', name: L('Todo el multiverso', 'The whole multiverse'), desc: L('Cada puzle mezcla las peculiaridades de los mundos que has restaurado.', 'Each puzzle mixes the quirks of the worlds you restored.'), parts: forPuzzle(worldId, k).map((m) => INFO[m]) };
    return INFO[WORLD[worldId]] || null;
  }

  /* los personajes de cada mundo explican su peculiaridad, con su voz, antes del primer puzle */
  const TALK = {
    'ev-navidad': [['klaus', L('La nieve de este invierno no es normal: tapa algunas piezas y no deja ver su dibujo. Cógelas y sacúdelas bien, y la nieve caerá sola.', 'This winter’s snow is not normal: it covers some pieces and hides their picture. Pick them up and give them a good shake, and the snow will fall off.')]],
    santuario: [['oren', L('Este lugar aún recuerda cómo era. Fíjate: a veces dos piezas que van juntas se encienden a la vez. Es el Nexo, echándote una mano.', 'This place still remembers how it was. Look: sometimes two pieces that belong together light up at once. That is the Nexus, lending you a hand.')]],
    frostheim: [['hilda', L('El frío de la Fractura ha congelado parte del tapiz. Si una pieza está atrapada en hielo, golpéala tres veces y se soltará.', 'The cold of the Fracture froze part of the tapestry. If a piece is trapped in ice, strike it three times and it will break free.')], ['yggr', L('Tres golpes. Ni uno menos. El hielo de aquí es antiguo.', 'Three strikes. Not one less. The ice here is old.')]],
    nocturnia: [['morvaine', L('En mi casa no hay luz, querido. Solo tu farol. Y parpadea… a veces casi se apaga. No te asustes: vuelve.', 'There is no light in my house, dear. Only your lantern. And it flickers… sometimes it nearly dies. Do not be afraid: it comes back.')]],
    akharet: [['neferu', L('El desierto no se está quieto. Cuando oigas el viento, llegará arena que empujará las piezas sueltas. Las que ya hayas unido pesan más y aguantan.', 'The desert never stays still. When you hear the wind, sand will push the loose pieces. The ones you have joined are heavier and hold.')]],
    sylvaria: [['pip', L('¡Cuidado, que el bosque lo tapa todo de hojas! Algunas piezas están escondidas debajo. Levántalas y verás qué son.', 'Careful, the forest covers everything in leaves! Some pieces are hidden underneath. Pick them up and you will see what they are.')]],
    neon: [['kaito', L('La señal de la ciudad va y viene. Cuando la pantalla se llene de ruido, espera unos segundos: se estabiliza sola.', 'The city signal comes and goes. When the screen fills with noise, wait a few seconds: it settles on its own.')], ['mira', L('Interferencia detectada. Recomendación: paciencia.', 'Interference detected. Recommendation: patience.')]],
    abismo: [['marea', L('Aquí abajo todo flota en la corriente, también tus piezas. Las sueltas giran despacio alrededor del marco. Atrápalas al pasar.', 'Down here everything drifts in the current, your pieces too. Loose ones slowly circle the frame. Catch them as they pass.')]],
    eldoria: [['calder', L('Ignar vigila sus tierras desde el cielo. Cuando lo veas pasar, la franja que cruce quedará chamuscada un rato. Une esas piezas y se limpiarán.', 'Ignar watches his lands from the sky. When you see him pass, the strip he crosses stays scorched for a while. Join those pieces and they will clean up.')]],
    cronopolis: [['ada', L('Este barrio aún recuerda su pasado. De vez en cuando verás un eco: la imagen completa, solo un instante. Aprovéchalo.', 'This district still remembers its past. Every so often you will see an echo: the whole picture, just for a moment. Make the most of it.')]],
    galeria: [['curador', L('Aurel le robó el color a mis cuadros. Cada pieza suelta está en gris; al unirla con su vecina, el color vuelve.', 'Aurel stole the colour from my paintings. Every loose piece is grey; join it to its neighbour and the colour returns.')]],
    cosmos: [['solri', L('Aquí no hay gravedad, Restaurador. Si sueltas una pieza en movimiento, seguirá flotando hasta frenarse. Lánzalas con cuidado… o con puntería.', 'There is no gravity here, Restorer. If you let go of a moving piece, it keeps floating until it slows down. Throw them carefully… or with good aim.')]],
    vacio: [['aurel', L('Aquí no hay un mundo: están todos. Cada imagen arrastra los males de los mundos que restauraste. ¿Los recuerdas?', 'There is no single world here: they are all here. Each picture carries the troubles of the worlds you restored. Do you remember them?')], ['vesper', L('Hielo, hojas, viento, fuego… Lo he visto todo antes. Puedo con ello.', 'Ice, leaves, wind, fire… I have seen it all before. I can handle it.')]],
  };
  function talk(worldId, k) {
    const base = TALK[worldId]; if (!base) return [];
    if (worldId !== 'vacio') return base;
    const names = forPuzzle(worldId, k).map((m) => INFO[m].name);
    return (k === 0 ? base : []).concat([['vesper', L('Este fragmento mezcla: ' + names.map((n) => n.es.toLowerCase()).join(', ') + '.', 'This fragment mixes: ' + names.map((n) => n.en.toLowerCase()).join(', ') + '.')]]);
  }
  function make(ids, eng, saved) {
    const list = (Array.isArray(ids) ? ids : [ids]).filter((m) => DEFS[m]);
    if (!list.length) return null;
    const parts = list.map((m, i) => { const x = DEFS[m](eng, Array.isArray(saved) ? saved[i] : null); x.id = m; return x; });
    return parts.length === 1 ? Object.assign(parts[0], { parts }) : combine(parts);
  }
  NX.MECH = { make, forPuzzle, infoFor, talk, INFO, WORLD, VACIO, SKILLS };
})();
