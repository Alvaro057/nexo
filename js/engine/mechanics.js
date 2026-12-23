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
  // al menos n piezas afectadas, aunque el puzle sea pequeño
  const atLeast = (e, set, n, seed, add) => { if (set.size >= n) return; const r = NX.rng(seed >>> 0); const c = [...e.groups.values()].filter((g) => g.ids.length === 1 && !g.locked && g.tray < 0 && !set.has(g.ids[0])); while (set.size < n && c.length) add(c.splice(Math.floor(r() * c.length), 1)[0].ids[0]); };
  const lvl = (e) => Math.max(0, Math.min(1, (e.cfg.k || 0) / 4));
  const toScreen = (e, wx, wy) => [(wx - e.cam.x) * e.cam.z + e.w / 2, (wy - e.cam.y) * e.cam.z + e.h / 2];

  const DEFS = {
    /* Santuario · Destellos: de vez en cuando brillan dos piezas que encajan entre sí */
    destellos(e) {
      const f = 1 + lvl(e) * 0.6, due = every(20000 * f, 28000 * f, 9000); let force = false;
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
      if (!st) { const r = NX.rng((e.cfg.seed ^ 0x5a0a) >>> 0); for (const g of e.groups.values()) if (g.ids.length === 1 && !g.locked && g.tray < 0 && r() < 0.22 + 0.04 * (e.cfg.k || 0)) snow.set(g.ids[0], 1); atLeast(e, snow, 2, e.cfg.seed ^ 0x5e0, (id) => snow.set(id, 1)); }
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

    /* Sylvaria · Enredaderas: unas lianas atan pares de piezas que NO van juntas, colocadas una junto a otra
       como si ya estuvieran montadas. No se pueden mover hasta cortar la liana con un toque. */
    enredaderas(e, st) {
      let ties = st && st.ties ? st.ties.map((x) => x.slice()) : null;
      // ata «want» pares de piezas sueltas que no van juntas: la segunda se pega al lado de la primera
      const grow = (want, r, fx) => {
        const busy = new Set(ties.flat()), made = [];
        const singles = [...e.groups.values()].filter((g) => g.ids.length === 1 && !g.locked && g.tray < 0 && !(e.drag && e.drag.items && e.drag.items.some((it) => it.g === g)) && !busy.has(g.ids[0])).map((g) => g.ids[0]);
        for (let i = singles.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [singles[i], singles[j]] = [singles[j], singles[i]]; }
        const used = new Set();
        for (const a of singles) {
          if (made.length >= want) break; if (used.has(a)) continue;
          const pa = e.pieces[a], b = singles.find((x) => !used.has(x) && x !== a && Math.abs(e.pieces[x].c - pa.c) + Math.abs(e.pieces[x].r - pa.r) > 2);
          if (b == null) continue; used.add(a); used.add(b); ties.push([a, b]); made.push([a, b]);
          const ga = e.groups.get(e.pieces[a].g), gb = e.groups.get(e.pieces[b].g), [cx, cy] = e._center(ga);
          e._placeCenter(gb, cx + e.s * 1.02, cy); gb.rot = ga.rot;
          if (fx) { const t = now(); for (let k = 0; k < 10; k++) { const ang = Math.random() * TAU, v = 0.4 + Math.random() * 0.8; e.effects.push({ type: 'p', shape: 'petal', x: cx + e.s * 0.5, y: cy, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 0.4, grav: 0.8, t0: t, dur: 900, color: k % 2 ? '#7cc243' : '#b6e86f' }); } }
        }
        return made.length;
      };
      if (!ties) { ties = []; const singles = [...e.groups.values()].filter((g) => g.ids.length === 1 && !g.locked && g.tray < 0).length; grow(Math.max(2, Math.round(singles * (0.06 + 0.06 * lvl(e)))), NX.rng((e.cfg.seed ^ 0x1ea7) >>> 0), false); }
      // dificultad: cada cierto tiempo la selva vuelve a crecer y ata de 2 en 2 otras piezas sueltas
      const L0 = lvl(e), regrow = every(42000 - 16000 * L0, 60000 - 20000 * L0, 30000 - 8000 * L0), rr = NX.rng((e.cfg.seed ^ 0x5e1) >>> 0);
      let calm = 0;
      const tied = () => new Set(ties.flat());
      const cut = (id) => {
        const i = ties.findIndex((x) => x.includes(id)); if (i < 0) return false;
        const [a, b] = ties.splice(i, 1)[0], pa = e._pieceCenter(e.pieces[a]), pb = e._pieceCenter(e.pieces[b]), t = now();
        const cx = (pa[0] + pb[0]) / 2, cy = (pa[1] + pb[1]) / 2;
        for (let k = 0; k < 8; k++) { const ang = Math.random() * TAU, v = 0.5 + Math.random() * 0.9; e.effects.push({ type: 'p', shape: 'petal', x: cx, y: cy, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 0.3, grav: 0.9, t0: t, dur: 900, color: '#5b8a32' }); }
        say(e, 'reveal'); e.dirty = true; return true;
      };
      return {
        count: () => ties.length,
        power() { if (!ties.length) return false; while (ties.length) cut(ties[0][0]); calm = now() + 90000; return true; }, // la hoz también frena la selva un rato
        canPick: (g) => !g.ids.some((id) => tied().has(id)),
        tick(t) {
          if (t < calm || e.completed) { regrow(t); return false; }
          if (!regrow(t)) return false;
          const loose = [...e.groups.values()].filter((g) => g.ids.length === 1 && !g.locked && g.tray < 0).length;
          if (loose < 6 || ties.length >= 3 + Math.round(4 * L0)) return false; // nunca ahoga la mesa
          if (grow(2 + Math.round(rr() * (1 + 2 * L0)), rr, true)) { say(e, 'vines'); e.dirty = true; return true; }
          return false;
        },
        tap(g, p) { cut(tied().has(p.id) ? p.id : g.ids.find((i) => tied().has(i))); },
        overlay(ctx) {
          if (!ties.length) return;
          const z = e.cam.z, t = now() / 1000;
          ctx.save(); ctx.lineCap = 'round';
          for (const [a, b] of ties) {
            const [ax, ay] = toScreen(e, ...e._pieceCenter(e.pieces[a])), [bx, by] = toScreen(e, ...e._pieceCenter(e.pieces[b]));
            const mx = (ax + bx) / 2, my = (ay + by) / 2, w = Math.max(3, e.s * z * 0.11), sw = Math.sin(t * 1.3 + a) * e.s * z * 0.12;
            ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = w * 2; ctx.strokeStyle = '#1b2e12'; ctx.lineWidth = w * 1.9; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.bezierCurveTo(ax + (mx - ax) * 0.5, ay - e.s * z * 0.35 + sw, bx - (bx - mx) * 0.5, by + e.s * z * 0.35 - sw, bx, by); ctx.stroke();
            ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = '#7cc243'; ctx.lineWidth = w; ctx.stroke();
            ctx.fillStyle = '#9fe05a'; ctx.strokeStyle = '#1b2e12'; ctx.lineWidth = Math.max(1, w * 0.35);
            for (let k = 1; k < 6; k++) { const q = k / 6, lx = ax + (bx - ax) * q, ly = ay + (by - ay) * q + Math.sin(q * 9 + a) * e.s * z * 0.18, L = Math.max(5, e.s * z * 0.17); ctx.save(); ctx.translate(lx, ly); ctx.rotate(q * 6 + a); ctx.beginPath(); ctx.ellipse(0, 0, L, L * 0.45, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
          }
          ctx.restore();
        },
        save: () => ({ ties }),
      };
    },

    /* Neon City · Hologramas: en la mesa hay copias holográficas de piezas que no existen. Parecen reales,
       pero parpadean de vez en cuando; al tocarlas se deshacen en píxeles. */
    hologramas(e, st) {
      let decoys = st && st.decoys ? st.decoys.map((d) => ({ ...d })) : null;
      if (!decoys) {
        decoys = []; const r = NX.rng((e.cfg.seed ^ 0x40b0) >>> 0);
        const singles = [...e.groups.values()].filter((g) => g.ids.length === 1 && !g.locked && g.tray < 0);
        const want = Math.max(3, Math.round(singles.length * (0.05 + 0.07 * lvl(e))));
        for (let i = 0; i < want && singles.length; i++) {
          const g = singles[Math.floor(r() * singles.length)], [cx, cy] = e._center(g), a = r() * TAU, d = e.s * (1.3 + r() * 0.8);
          decoys.push({ pid: Math.floor(r() * e.pieces.length), x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, rot: e.cfg.rotate ? Math.floor(r() * 4) : 0, ph: r() * 10 });
        }
      }
      const tint = (p) => {
        if (p.holo) return p.holo;
        const cv = NX.canvas(e.sp, e.sp), x = cv.getContext('2d');
        x.drawImage(p.spr, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(60,240,255,0.16)'; x.fillRect(0, 0, e.sp, e.sp);
        x.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < e.sp; y += 3) x.fillRect(0, y, e.sp, 1);
        p.holo = cv; return cv;
      };
      const hitAt = (wx, wy) => decoys.findIndex((d) => Math.abs(wx - d.x) < e.s * 0.55 && Math.abs(wy - d.y) < e.s * 0.55);
      const pop = (i) => {
        const d = decoys.splice(i, 1)[0], t = now();
        for (let k = 0; k < 14; k++) { const ang = Math.random() * TAU, v = 0.6 + Math.random() * 1.2; e.effects.push({ type: 'p', shape: 'sq', x: d.x, y: d.y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, grav: 0, t0: t, dur: 600, color: k % 2 ? '#3ff0ff' : '#ff3dd0' }); }
        say(e, 'glitch'); e.dirty = true;
      };
      let lastT = 0;
      return {
        count: () => decoys.length,
        power() { if (!decoys.length) return false; while (decoys.length) pop(0); return true; },
        tapEmpty(wx, wy) { const i = hitAt(wx, wy); if (i < 0) return false; pop(i); return true; },
        tick(t) { if (!decoys.length) return false; if (t - lastT > 90) { lastT = t; return true; } return false; },
        under(ctx) {
          const t = now() / 1000, s = e.s, pad = e.pad;
          for (const d of decoys) {
            const p = e.pieces[d.pid]; if (!p || !p.spr) continue;
            const ph = (t + d.ph) % 4.2, glitch = ph > 3.9;
            ctx.save(); ctx.translate(d.x, d.y); ctx.rotate((d.rot * Math.PI) / 2);
            ctx.globalAlpha = glitch ? 0.35 + Math.random() * 0.3 : 0.97;
            ctx.drawImage(tint(p), -s / 2 - pad + (glitch ? (Math.random() - 0.5) * s * 0.12 : 0), -s / 2 - pad, e.sp, e.sp);
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        },
        save: () => ({ decoys }),
      };
    },

    /* Cronópolis · Bucle temporal: algunas piezas sueltas muestran su imagen en otra época (envejecida, en sepia)
       hasta que se unen a una pieza vecina; entonces vuelven al presente. */
    bucle(e, st) {
      const era = new Set(st && st.era ? st.era : []);
      if (!st) { const r = NX.rng((e.cfg.seed ^ 0xc10c) >>> 0); for (const g of e.groups.values()) if (g.ids.length === 1 && !g.locked && g.tray < 0 && r() < 0.3 + 0.25 * lvl(e)) era.add(g.ids[0]); atLeast(e, era, 2, e.cfg.seed ^ 0xe7a, (id) => era.add(id)); }
      const old = (p) => {
        if (p.old) return p.old;
        const cv = NX.canvas(e.sp, e.sp), x = cv.getContext('2d'), r = NX.rng(p.id * 59 + 11);
        x.drawImage(p.spr, 0, 0); x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, e.sp, e.sp);
        x.globalCompositeOperation = 'multiply'; x.fillStyle = '#c9a26b'; x.fillRect(0, 0, e.sp, e.sp);
        x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(60,40,20,0.55)'; x.lineWidth = Math.max(0.7, e.s * 0.01);
        for (let i = 0; i < 5; i++) { x.beginPath(); const y0 = r() * e.sp; x.moveTo(r() * e.sp, y0); x.lineTo(r() * e.sp, y0 + (r() - 0.5) * e.s * 0.6); x.stroke(); }
        const g = x.createRadialGradient(e.sp / 2, e.sp / 2, e.s * 0.2, e.sp / 2, e.sp / 2, e.sp * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,24,8,0.55)'); x.fillStyle = g; x.fillRect(0, 0, e.sp, e.sp);
        x.globalCompositeOperation = 'destination-in'; x.drawImage(p.spr, 0, 0);
        p.old = cv; return cv;
      };
      const back = (ids) => { let n = 0; for (const id of ids) if (era.delete(id)) { n++; const [cx, cy] = e._pieceCenter(e.pieces[id]); e.effects.push({ type: 'ring', x: cx, y: cy, t0: now(), dur: 700, color: '#ffe3a3' }); } if (n) { say(e, 'echo'); e.dirty = true; } };
      return {
        count: () => era.size,
        power() { if (!era.size) return false; back([...era]); return true; },
        spriteFor: (p, g) => (era.has(p.id) && g.ids.length === 1 ? old(p) : null),
        onDrop(groups, joined) { if (!joined) return; for (const g of groups) { const gg = e.groups.get(e.pieces[g.ids[0]].g); if (gg) back(gg.ids); } },
        save: () => ({ era: [...era] }),
      };
    },

    /* Nocturnia · Espejos: algunas piezas salen reflejadas, atrapadas en el espejo. No se pueden mover
       hasta darles la vuelta con un toque. */
    /* Evento de los Faroles · Farolillos: algunas piezas cuelgan de un farol de papel que sube despacio por la mesa
       (y vuelve a entrar por abajo). Mientras cuelgan no se pueden coger: toca el farol para soltarlo. */
    faroles(e, st) {
      const lan = new Set(st && st.lan ? st.lan : []);
      if (!st) { const r = NX.rng((e.cfg.seed ^ 0xfa201) >>> 0); for (const g of e.groups.values()) if (g.ids.length === 1 && !g.locked && g.tray < 0 && r() < 0.16 + 0.12 * lvl(e)) lan.add(g.ids[0]); atLeast(e, lan, 2, e.cfg.seed ^ 0xfa2, (id) => lan.add(id)); }
      let last = now(), lo = Infinity, hi = -Infinity;
      for (const g of e.groups.values()) if (g.tray < 0 && !g.locked) { const [, y] = e._center(g); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      if (!isFinite(lo)) { lo = -e.s * 3; hi = e.H + e.s * 3; }
      lo -= e.s * 1.5; hi += e.s * 1.5;
      const sp = e.s * (0.05 + 0.05 * lvl(e)); // piezas por segundo
      const free = (id) => { if (!lan.delete(id)) return; const [cx, cy] = e._pieceCenter(e.pieces[id]); e._burst(cx, cy - e.s * 0.6, true); e.effects.push({ type: 'ring', x: cx, y: cy - e.s * 0.6, t0: now(), dur: 520, color: '#ffb35c' }); say(e, 'reveal'); e.dirty = true; };
      return {
        count: () => lan.size,
        power() { if (!lan.size) return false; for (const id of [...lan]) free(id); return true; },
        canPick: (g) => !g.ids.some((id) => lan.has(id)),
        tap(g, p) { free(lan.has(p.id) ? p.id : g.ids.find((i) => lan.has(i))); },
        tick(t) {
          const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!lan.size) return false;
          let moved = false;
          for (const id of lan) {
            const g = e.groups.get(e.pieces[id].g); if (!g || g.ids.length > 1 || !loose(e, g)) { if (g && g.ids.length > 1) lan.delete(id); continue; }
            g.y -= sp * dt; g.x += Math.sin(t / 900 + id) * e.s * 0.04 * dt;
            const [, cy] = e._center(g); if (cy < lo) g.y += hi - lo; // sale por arriba y vuelve a entrar por abajo
            moved = true;
          }
          return moved;
        },
        decorate(ctx, p) {
          if (!lan.has(p.id)) return;
          const s = e.s, t = now() / 1000, sw = Math.sin(t * 1.3 + p.id) * s * 0.04;
          ctx.save(); ctx.translate(p.c * s + s / 2 + sw, p.r * s - s * 0.05);
          // hilo
          ctx.strokeStyle = 'rgba(255,220,170,.8)'; ctx.lineWidth = Math.max(1, s * 0.02); ctx.beginPath(); ctx.moveTo(0, s * 0.25); ctx.lineTo(-sw, -s * 0.15); ctx.stroke();
          // farol de papel con luz cálida
          const fl = 0.85 + 0.15 * Math.sin(t * 7 + p.id * 3), W = s * 0.52, H = s * 0.62, y0 = -s * 0.15 - H;
          const glow = ctx.createRadialGradient(0, y0 + H / 2, 0, 0, y0 + H / 2, s * 0.75); glow.addColorStop(0, `rgba(255,170,70,${0.45 * fl})`); glow.addColorStop(1, 'rgba(255,170,70,0)');
          ctx.fillStyle = glow; ctx.fillRect(-s, y0 - s * 0.4, s * 2, s * 1.6);
          const body = ctx.createLinearGradient(-W / 2, 0, W / 2, 0); body.addColorStop(0, '#b3261e'); body.addColorStop(0.5, `rgb(${Math.round(255 * fl)},${Math.round(120 * fl)},50)`); body.addColorStop(1, '#a1221b');
          ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, y0 + H / 2, W / 2, H / 2, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(80,10,10,.55)'; ctx.lineWidth = Math.max(1, s * 0.015);
          for (const k of [-0.25, 0, 0.25]) { ctx.beginPath(); ctx.ellipse(0, y0 + H / 2, Math.abs(W / 2 * (k * 2 || 0.001)) + 0.1, H / 2, 0, 0, TAU); ctx.stroke(); }
          ctx.fillStyle = '#2b1a10'; ctx.fillRect(-W * 0.3, y0 - s * 0.04, W * 0.6, s * 0.06); ctx.fillRect(-W * 0.3, y0 + H - s * 0.02, W * 0.6, s * 0.06);
          ctx.restore();
        },
        save: () => ({ lan: [...lan] }),
      };
    },
    /* ---------- Supervivencia: enemigos que atacan el marco mientras montas (lo controla NX.surv) ---------- */
    oleada(e) {
      const SV = NX.surv, W = e.W, H = e.H, s = e.s, foes = [];
      const P = SV.params(); // ritmo, tope, tipos y velocidad de esta oleada
      let next = now() + P.first, last = now(), uid = 0;
      const box = () => { let x0 = 0, y0 = 0, x1 = W, y1 = H; for (const g of e.groups.values()) if (g.tray < 0) { const [cx, cy] = e._center(g); x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy); } return [x0 - s * 1.6, y0 - s * 1.6, x1 + s * 1.6, y1 + s * 1.6]; };
      const TYPES = {
        sombra: { hp: 1, sp: 0.55, dmg: 5, r: 0.34, col: '#7a4cff', eye: '#d8c6ff' },
        veloz: { hp: 1, sp: 1.25, dmg: 3, r: 0.27, col: '#2fd3c9', eye: '#e6fffd' },
        bruto: { hp: 3, sp: 0.32, dmg: 11, r: 0.5, col: '#b3261e', eye: '#ffd166' },
        ladron: { hp: 1, sp: 0.9, dmg: 0, r: 0.3, col: '#c9a227', eye: '#fff3c4' },
      };
      const pick = () => { const w = P.types, tot = w.reduce((a, x) => a + x[1], 0); let r = Math.random() * tot; for (const [k, v] of w) { if ((r -= v) <= 0) return k; } return 'sombra'; };
      const EMERGE = 650; // ms que tarda en salir del portal (no se mueve ni ataca)
      function spawn(forceType, at, tut) {
        const type = forceType || pick(), T = TYPES[type], [x0, y0, x1, y1] = box(), side = Math.floor(Math.random() * 4), u = Math.random();
        let x = side === 0 ? x0 + (x1 - x0) * u : side === 1 ? x1 : side === 2 ? x0 + (x1 - x0) * u : x0, y = side === 0 ? y0 : side === 1 ? y0 + (y1 - y0) * u : side === 2 ? y1 : y0 + (y1 - y0) * u;
        if (at) { x = at[0]; y = at[1]; }
        else { // nunca sale pegado al marco: como mínimo a 3,5 piezas del borde, para que dé tiempo a reaccionar
          const m = s * 3.5, cx = W / 2, cy = H / 2, dx = x - cx, dy = y - cy, hx = W / 2 + m, hy = H / 2 + m;
          const k = Math.max(Math.abs(dx) / hx, Math.abs(dy) / hy); if (k < 1 && (dx || dy)) { x = cx + dx / k; y = cy + dy / k; }
        }
        NX.audio && NX.audio.play('portal');
        const f = { id: ++uid, type, x, y, tut: !!tut, hp: T.hp + (type === 'bruto' ? P.bruteBonus : 0), max: T.hp + (type === 'bruto' ? P.bruteBonus : 0), sp: T.sp * P.speed * s, r: T.r * s, dmg: T.dmg * P.dmgMul, atk: 0, born: now(), hit: 0, carry: null, flee: false, seed: Math.random() * 10 };
        if (type === 'ladron') { const loose = [...e.groups.values()].filter((g) => g.ids.length === 1 && !g.locked && g.tray < 0 && !foes.some((o) => o.carry === g.ids[0])); if (!loose.length) f.type = 'sombra', Object.assign(f, { sp: TYPES.sombra.sp * P.speed * s, dmg: TYPES.sombra.dmg * P.dmgMul }); else f.want = loose[Math.floor(Math.random() * loose.length)].ids[0]; }
        if (tut) { f.sp *= 0.45; f.dmg = 0; }
        foes.push(f); SV.onSpawn && SV.onSpawn(f.type); e.dirty = true; return f;
      }
      const target = (f) => { // punto del marco más cercano
        if (f.type === 'ladron' && !f.carry && !f.flee) { const p = e.pieces[f.want]; const g = p && e.groups.get(p.g); if (!g || g.ids.length > 1 || g.locked) { f.flee = true; } else return e._pieceCenter(p); }
        if (f.type === 'ladron' && (f.carry != null || f.flee)) { const [x0, y0, x1, y1] = box(), cx = W / 2, cy = H / 2, a = Math.atan2(f.y - cy, f.x - cx); return [cx + Math.cos(a) * (x1 - x0), cy + Math.sin(a) * (y1 - y0)]; }
        return [NX.clamp(f.x, 0, W), NX.clamp(f.y, 0, H)];
      };
      function kill(f, by) {
        f.dead = now(); SV.onKill && SV.onKill(f.type, by); NX.audio && NX.audio.play('poof', f.type);
        if (f.carry != null) { f.carry = null; }
        const t = now(); for (let k = 0; k < 12; k++) { const ang = Math.random() * TAU, v = 0.5 + Math.random(); e.effects.push({ type: 'p', shape: 'star', x: f.x, y: f.y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, grav: 0.2, t0: t, dur: 600, size: 0.08, color: TYPES[f.type].eye }); }
        e.effects.push({ type: 'ring', x: f.x, y: f.y, t0: t, dur: 420, color: TYPES[f.type].col });
      }
      function hurt(f, n, by) { if (f.dead) return; f.hp -= n; f.hit = now(); if (f.hp <= 0) kill(f, by); else NX.audio && NX.audio.play('zap'); }
      const hitAt = (x, y) => { const tol = 18 / Math.max(0.05, e.cam.z); let best = null, bd = Infinity; for (const f of foes) { if (f.dead) continue; const d = Math.hypot(f.x - x, f.y - y); if (d < f.r + tol && d < bd) { bd = d; best = f; } } return best; };
      return {
        count: () => foes.filter((f) => !f.dead).length,
        foes: () => foes.filter((f) => !f.dead).map((f) => ({ x: f.x, y: f.y, type: f.type, hp: f.hp, ready: now() - f.born > EMERGE })), // solo lectura (pruebas)
        // tutorial: hace salir un enemigo (lento y sin daño) junto a la pieza indicada o en el borde
        summon(type, nearPiece) { let at = null; if (nearPiece != null && e.pieces[nearPiece]) { const [px, py] = e._pieceCenter(e.pieces[nearPiece]), a = Math.random() * TAU; at = [px + Math.cos(a) * s * 1.1, py + Math.sin(a) * s * 1.1]; } return !!spawn(type, at, true); },
        // durante el primer paso del tutorial no se pueden coger piezas
        canPick: () => !(SV.blockPick && SV.blockPick()),
        // tocar un enemigo tiene prioridad sobre las piezas que haya debajo
        tapFirst(x, y) { const f = hitAt(x, y); if (!f) return false; hurt(f, 1, 'tap'); e.dirty = true; return true; },
        power() { for (const f of foes) if (!f.dead) kill(f, 'power'); return true; },
        clear() { for (const f of foes) if (!f.dead) { f.dead = now(); } },
        onDrop(groups, joined) {
          if (!joined || !SV.running()) return;
          // cada unión lanza una onda de luz que daña a los enemigos cercanos
          const g = e.groups.get(e.pieces[groups[0].ids[0]].g); if (!g) return; const [cx, cy] = e._center(g), R = s * (2.4 + Math.min(1.6, joined * 0.4));
          e.effects.push({ type: 'ring', x: cx, y: cy, t0: now(), dur: 520, color: '#f2c45a', r: R });
          for (const f of foes) if (!f.dead && Math.hypot(f.x - cx, f.y - cy) < R + f.r) hurt(f, 1, 'wave');
        },
        tick(t) {
          const dt = Math.min(0.05, (t - last) / 1000); last = t;
          // en pausa (solo: botón de pausa, menú, otra ventana, pestaña oculta) todo se congela, también los relojes
          if (SV.running() && SV.paused && SV.paused()) { const ms = dt * 1000; next += ms; for (const f of foes) { f.born += ms; if (f.atk) f.atk += ms; } return true; }
          if (!SV.running() || e.completedLock) return foes.length > 0;
          const alive = foes.filter((f) => !f.dead);
          if (!SV.scripted() && t >= next && alive.length < P.cap) { spawn(); next = t + P.every * (0.7 + Math.random() * 0.6); }
          for (const f of foes) {
            if (f.dead || t - f.born < EMERGE) continue;
            const [tx, ty] = target(f), dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy);
            if (f.type === 'ladron') {
              if (!f.carry && !f.flee && d < s * 0.45) { f.carry = f.want; NX.audio && NX.audio.play('whoosh'); SV.onSteal && SV.onSteal(); }
              if ((f.carry != null || f.flee) && d < s * 0.4) { f.dead = t; f.escaped = true; continue; } // se escapa: la pieza se queda allí lejos
              const v = f.sp * (f.carry != null ? 0.8 : 1) * dt; if (d > 0) { f.x += (dx / d) * Math.min(v, d); f.y += (dy / d) * Math.min(v, d); }
              if (f.carry != null) { const p = e.pieces[f.carry], g = p && e.groups.get(p.g); if (!g || g.ids.length > 1 || g.locked || (e.drag && e.drag.items && e.drag.items.some((it) => it.g === g))) f.carry = null, f.flee = true; else e._placeCenter(g, f.x, f.y + f.r * 0.6); }
              continue;
            }
            if (d > s * 0.3) { const v = f.sp * dt, wob = Math.sin(t / 300 + f.seed) * 0.35; f.x += (dx / d) * Math.min(v, d) + (-dy / d) * wob * v * 0.4; f.y += (dy / d) * Math.min(v, d) + (dx / d) * wob * v * 0.4; f.atk = 0; }
            else if (t - f.atk > 1000 && !f.tut) { f.atk = t; SV.hit(f.dmg, f.type); e.effects.push({ type: 'ring', x: f.x, y: f.y, t0: t, dur: 300, color: '#ff4d4d' }); }
          }
          for (let i = foes.length - 1; i >= 0; i--) if (foes[i].dead && t - foes[i].dead > 400) foes.splice(i, 1);
          return true;
        },
        overlay(ctx) {
          const z = e.cam.z, t = now(), W2 = e.w, H2 = e.h, M = 26;
          for (const f of foes) {
            const T = TYPES[f.type], [x, y] = toScreen(e, f.x, f.y), R = Math.max(7, f.r * z), age = t - f.born;
            // fuera de la vista: una flecha en el borde de la pantalla, más grande cuanto más cerca está
            if (!f.dead && (x < -R || y < -R || x > W2 + R || y > H2 + R)) {
              const cx = W2 / 2, cy = H2 / 2, a = Math.atan2(y - cy, x - cx), k = Math.min((cx - M) / Math.abs(Math.cos(a) || 1e-6), (cy - M) / Math.abs(Math.sin(a) || 1e-6));
              const ax = cx + Math.cos(a) * k, ay = cy + Math.sin(a) * k, dist = Math.hypot(x - ax, y - ay), sz = NX.clamp(16 - dist / 60, 8, 16) * (1 + 0.12 * Math.sin(t / 160 + f.seed));
              ctx.save(); ctx.translate(ax, ay); ctx.rotate(a); ctx.globalAlpha = 0.9; ctx.fillStyle = T.col; ctx.shadowColor = T.col; ctx.shadowBlur = 10;
              ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-sz * 0.7, -sz * 0.75); ctx.lineTo(-sz * 0.35, 0); ctx.lineTo(-sz * 0.7, sz * 0.75); ctx.closePath(); ctx.fill(); ctx.restore();
              continue;
            }
            // portal del que sale
            if (!f.dead && age < EMERGE + 250) {
              const k = Math.min(1, age / EMERGE), pr = R * (0.4 + 1.3 * k) * (age > EMERGE ? 1 - (age - EMERGE) / 250 : 1);
              ctx.save(); ctx.translate(x, y + R * 0.6); ctx.scale(1, 0.38); ctx.rotate(t / 180);
              ctx.strokeStyle = T.col; ctx.lineWidth = Math.max(1.5, R * 0.14); ctx.shadowColor = T.col; ctx.shadowBlur = R;
              for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.arc(0, 0, Math.max(1, pr * (1 - q * 0.22)), q * 2.1, q * 2.1 + 4.2); ctx.stroke(); }
              ctx.restore();
              if (age < EMERGE * 0.35) continue;
            }
            const fade = f.dead ? Math.max(0, 1 - (t - f.dead) / 400) : Math.min(1, Math.max(0, (age - EMERGE * 0.35) / (EMERGE * 0.65)));
            if (fade <= 0) continue;
            const flash = t - f.hit < 140, bob = Math.sin(t / 220 + f.seed) * R * 0.12, atk = f.atk && t - f.atk < 250;
            ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y + bob);
            // sombra en el suelo
            ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, R * 0.95, R * 0.8, R * 0.22, 0, 0, TAU); ctx.fill();
            // cuerpo: una llama de sombra con aura del color del tipo
            const gr = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.5); gr.addColorStop(0, flash ? '#ffffff' : T.col); gr.addColorStop(0.55, flash ? '#ffd0d0' : T.col + 'aa'); gr.addColorStop(1, T.col + '00');
            ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, R * 1.5, 0, TAU); ctx.fill();
            ctx.fillStyle = '#120b1c'; ctx.beginPath(); ctx.moveTo(-R * 0.8, R * 0.7);
            for (let k = 0; k <= 6; k++) { const a = Math.PI + (k / 6) * Math.PI, rr = R * (0.85 + 0.15 * Math.sin(t / 120 + k + f.seed)); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 1.15); }
            for (let k = 0; k <= 4; k++) { const xx = R * 0.8 - (k / 4) * R * 1.6; ctx.lineTo(xx, R * (0.7 + (k % 2 ? 0.25 : 0) + 0.08 * Math.sin(t / 90 + k))); }
            ctx.closePath(); ctx.fill(); ctx.strokeStyle = T.col; ctx.lineWidth = Math.max(1, R * 0.08); ctx.stroke();
            // ojos
            ctx.fillStyle = atk ? '#ff4d4d' : T.eye; ctx.shadowColor = T.eye; ctx.shadowBlur = R * 0.6;
            ctx.beginPath(); ctx.ellipse(-R * 0.3, -R * 0.15, R * 0.13, R * (atk ? 0.07 : 0.17), 0, 0, TAU); ctx.ellipse(R * 0.3, -R * 0.15, R * 0.13, R * (atk ? 0.07 : 0.17), 0, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
            if (f.type === 'ladron') { ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(R * 0.75, R * 0.35, R * 0.32, 0, TAU); ctx.fill(); ctx.fillStyle = '#6b4e0f'; ctx.fillRect(R * 0.6, R * 0.02, R * 0.3, R * 0.1); }
            if (f.type === 'bruto') { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(-R * 0.55, -R * 0.75); ctx.lineTo(-R * 0.35, -R * 1.15); ctx.lineTo(-R * 0.2, -R * 0.8); ctx.moveTo(R * 0.55, -R * 0.75); ctx.lineTo(R * 0.35, -R * 1.15); ctx.lineTo(R * 0.2, -R * 0.8); ctx.fill(); }
            if (f.max > 1 && !f.dead) for (let k = 0; k < f.max; k++) { ctx.fillStyle = k < f.hp ? '#ff6b6b' : 'rgba(255,255,255,.25)'; ctx.fillRect(-f.max * R * 0.16 + k * R * 0.32, -R * 1.45, R * 0.24, R * 0.12); }
            ctx.restore();
          }
        },
        save: () => null,
      };
    },
    espejos(e, st) {
      const mir = new Set(st && st.mir ? st.mir : []);
      if (!st) { const r = NX.rng((e.cfg.seed ^ 0x3333) >>> 0); for (const g of e.groups.values()) if (g.ids.length === 1 && !g.locked && g.tray < 0 && r() < 0.1 + 0.1 * lvl(e)) mir.add(g.ids[0]); atLeast(e, mir, 2, e.cfg.seed ^ 0x313, (id) => mir.add(id)); }
      const flipped = (p) => {
        if (p.mirror) return p.mirror;
        const cv = NX.canvas(e.sp, e.sp), x = cv.getContext('2d');
        x.save(); x.translate(e.sp, 0); x.scale(-1, 1); x.drawImage(p.spr, 0, 0); x.restore();
        x.globalCompositeOperation = 'destination-in'; x.drawImage(p.spr, 0, 0); x.globalCompositeOperation = 'source-atop';
        const g = x.createLinearGradient(0, 0, e.sp, e.sp); g.addColorStop(0, 'rgba(220,230,255,0.35)'); g.addColorStop(0.35, 'rgba(220,230,255,0)'); g.addColorStop(0.65, 'rgba(220,230,255,0)'); g.addColorStop(1, 'rgba(180,200,240,0.3)');
        x.fillStyle = g; x.fillRect(0, 0, e.sp, e.sp);
        p.mirror = cv; return cv;
      };
      const fix = (id) => { if (!mir.delete(id)) return; const [cx, cy] = e._pieceCenter(e.pieces[id]); e.effects.push({ type: 'ring', x: cx, y: cy, t0: now(), dur: 500, color: '#dfe8ff' }); say(e, 'reveal'); e.dirty = true; };
      return {
        count: () => mir.size,
        power() { if (!mir.size) return false; for (const id of [...mir]) fix(id); return true; },
        canPick: (g) => !g.ids.some((id) => mir.has(id)),
        tap(g, p) { fix(mir.has(p.id) ? p.id : g.ids.find((i) => mir.has(i))); },
        spriteFor: (p) => (mir.has(p.id) ? flipped(p) : null),
        save: () => ({ mir: [...mir] }),
      };
    },

    /* Frostheim · Hielo: algunas piezas llegan congeladas y hay que romper el hielo con tres toques */
    hielo(e, st) {
      const ice = new Map(st && st.hp ? st.hp : []);
      if (!st) { const r = NX.rng((e.cfg.seed ^ 0x51515) >>> 0); for (const g of e.groups.values()) if (g.ids.length === 1 && !g.locked && g.tray < 0 && r() < 0.16 + 0.16 * lvl(e)) ice.set(g.ids[0], 3); atLeast(e, ice, 2, e.cfg.seed ^ 0x1ce, (id) => ice.set(id, 3)); }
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
      const L0 = lvl(e), due = every(30000 - 12000 * L0, 45000 - 15000 * L0, 18000); let black = 0, lit = 0;
      return {
        power() { lit = now() + 30000; black = 0; return true; },
        tick(t) {
          if (t < lit) { e.fog = false; return false; }
          if (!e.fog) { e.fog = true; }
          let sc = 1.62 - 0.3 * L0 + Math.sin(t / 170) * 0.035 + Math.sin(t / 61) * 0.02;
          if (due(t)) { black = t; say(e, 'blackout'); }
          if (black && t - black < 3600) { const k = (t - black) / 3600; sc *= 0.35 + 0.65 * Math.pow(k, 3); }
          e.fogScale = sc; return true;
        },
      };
    },

    /* Akharet · Tormenta de arena: cada cierto tiempo una ráfaga arrastra las piezas sueltas */
    arena(e) {
      const L0 = lvl(e), due = every(30000 * (1 - 0.35 * L0), 42000 * (1 - 0.35 * L0), 20000); let storm = null, calm = 0;
      return {
        power() { calm = now() + 120000; storm = null; return true; },
        tick(t) {
          if (t < calm) { due(t); return false; }
          if (!storm && due(t)) { storm = { t0: t, a: Math.random() * TAU, pushed: false }; say(e, 'storm'); }
          if (!storm) return false;
          const k = t - storm.t0;
          if (!storm.pushed && k > 2400) {
            storm.pushed = true; const dx = Math.cos(storm.a), dy = Math.sin(storm.a);
            for (const g of e.groups.values()) { if (!loose(e, g) || g.ids.length > 2) continue; const d = e.s * (0.5 + Math.random() * 1.1) * (1 + 0.5 * L0); g.x += dx * d + (Math.random() - 0.5) * e.s * 0.3; g.y += dy * d + (Math.random() - 0.5) * e.s * 0.3; }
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
          const cx = e.W / 2, cy = e.H / 2, sp = e.s * 0.07 * (1 + lvl(e)); let moved = false;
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
      const L0 = lvl(e), due = every(36000 * (1 - 0.3 * L0), 50000 * (1 - 0.3 * L0), 22000), burnt = new Map(); let fly = null, shield = 0;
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
          else if (!fly && due(t)) { const vy0 = e.cam.y - e.h / 2 / e.cam.z, vh = e.h / e.cam.z; fly = { t0: t, y: vy0 + vh * (0.3 + Math.random() * 0.4), band: e.s * 1.7 * (1 + 0.4 * L0), dir: Math.random() < 0.5 ? 1 : -1, done: false }; say(e, 'dragon'); }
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
            const f = Math.pow(0.35 + 0.25 * lvl(e), dt); m.vx *= f; m.vy *= f;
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
      tapEmpty: any('tapEmpty') ? (x, y) => list.some((m) => m.tapEmpty && m.tapEmpty(x, y)) : null,
      tapFirst: any('tapFirst') ? (x, y) => list.some((m) => m.tapFirst && m.tapFirst(x, y)) : null,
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
    faroles: { icon: '♨', name: L('Farolillos', 'Paper lanterns'), desc: L('Algunas piezas cuelgan de un farol que sube despacio por la mesa. Toca el farol para soltar la pieza.', 'Some pieces hang from a lantern drifting slowly up the table. Tap the lantern to release the piece.') },
    nieve: { icon: '❅', name: L('Nevada', 'Snowfall'), desc: L('Algunas piezas llegan tapadas por la nieve: cógelas y sacúdelas para limpiarlas.', 'Some pieces arrive covered in snow: pick them up and shake them to clean them.') },
    enredaderas: { icon: '❦', name: L('Enredaderas', 'Vines'), desc: L('Unas lianas atan pares de piezas que no van juntas, como si ya estuvieran montadas. Toca la liana para cortarla. Cada cierto tiempo la selva vuelve a crecer y ata otras piezas de dos en dos.', 'Vines tie together pairs of pieces that do not belong together, as if already joined. Tap the vine to cut it. Every so often the jungle grows back and ties other pieces in pairs.') },
    hologramas: { icon: '◫', name: L('Hologramas', 'Holograms'), desc: L('Hay piezas falsas en la mesa. Parpadean de vez en cuando; tócalas y se deshacen.', 'There are fake pieces on the table. They flicker now and then; tap them and they dissolve.') },
    bucle: { icon: '◷', name: L('Bucle temporal', 'Time loop'), desc: L('Algunas piezas se ven en otra época, envejecidas, hasta que las unes a una vecina.', 'Some pieces show another era, aged, until you join them to a neighbour.') },
    espejos: { icon: '◧', name: L('Espejos', 'Mirrors'), desc: L('Algunas piezas salen reflejadas y atrapadas en el espejo: tócalas para darles la vuelta.', 'Some pieces come out mirrored and trapped in the glass: tap them to turn them around.') },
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
    faroles: { icon: '✂', price: 60, name: L('Tijeras de papel', 'Paper scissors'), desc: L('Corta los hilos de todos los faroles de la mesa.', 'Cuts the strings of every lantern on the table.') },
    nieve: { icon: '♨', price: 70, name: L('Brasero', 'Brazier'), desc: L('Derrite la nieve de todas las piezas tapadas.', 'Melts the snow off every covered piece.') },
    enredaderas: { icon: '✂', price: 70, name: L('Hoz', 'Sickle'), desc: L('Corta todas las lianas de la mesa.', 'Cuts every vine on the table.') },
    hologramas: { icon: '⌖', price: 60, name: L('Escáner', 'Scanner'), desc: L('Borra todos los hologramas de la mesa.', 'Wipes every hologram off the table.') },
    bucle: { icon: '⧗', price: 60, name: L('Reloj maestro', 'Master clock'), desc: L('Devuelve todas las piezas al presente.', 'Brings every piece back to the present.') },
    espejos: { icon: '◨', price: 50, name: L('Reflejo', 'Reflection'), desc: L('Da la vuelta a todas las piezas reflejadas.', 'Turns every mirrored piece around.') },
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
  const WORLD = { 'ev-navidad': 'nieve', 'ev-faroles': 'faroles', santuario: 'destellos', frostheim: 'hielo', nocturnia: ['apagon', 'espejos'], akharet: 'arena', sylvaria: 'enredaderas', neon: 'hologramas', abismo: 'corriente', eldoria: 'dragon', cronopolis: 'bucle', galeria: 'gris', cosmos: 'ingravidez' };
  // cada puzle de El Vacío junta dos mundos (como su ilustración) y sus dos peculiaridades;
  // la Primera Imagen reúne el color perdido de la Galería, la corriente del Abismo y los destellos del Santuario
  const VACIO = [['hielo', 'apagon'], ['arena', 'enredaderas'], ['hologramas', 'corriente'], ['dragon', 'bucle'], ['gris', 'espejos', 'destellos']];
  function forPuzzle(worldId, k) { if (worldId === 'vacio') return VACIO[k] || VACIO[0]; const m = WORLD[worldId]; return m ? (Array.isArray(m) ? m : [m]) : []; }
  function infoFor(worldId, k) {
    if (worldId === 'vacio') return { icon: '✺', name: L('Todo el multiverso', 'The whole multiverse'), desc: L('Cada puzle mezcla las peculiaridades de los mundos que has restaurado.', 'Each puzzle mixes the quirks of the worlds you restored.'), parts: forPuzzle(worldId, k).map((m) => INFO[m]) };
    const m = WORLD[worldId]; if (Array.isArray(m)) return { icon: INFO[m[0]].icon, name: L(m.map((x) => INFO[x].name.es).join(' y '), m.map((x) => INFO[x].name.en).join(' and ')), desc: L(m.map((x) => INFO[x].desc.es).join(' '), m.map((x) => INFO[x].desc.en).join(' ')), combo: true };
    return INFO[m] || null;
  }

  /* los personajes de cada mundo explican su peculiaridad, con su voz, antes del primer puzle */
  const TALK = {
    'ev-faroles': [['lin', L('Esta noche los faroles tiran de algunas piezas hacia el cielo. Mientras cuelguen no las podrás coger: toca el farol y la pieza bajará a la mesa.', 'Tonight the lanterns are pulling some pieces up into the sky. While they hang you cannot pick them up: tap the lantern and the piece will drop to the table.')]],
    'ev-navidad': [['klaus', L('La nieve de este invierno no es normal: tapa algunas piezas y no deja ver su dibujo. Cógelas y sacúdelas bien, y la nieve caerá sola.', 'This winter’s snow is not normal: it covers some pieces and hides their picture. Pick them up and give them a good shake, and the snow will fall off.')]],
    santuario: [['oren', L('Este lugar aún recuerda cómo era. Fíjate: a veces dos piezas que van juntas se encienden a la vez. Es el Nexo, echándote una mano.', 'This place still remembers how it was. Look: sometimes two pieces that belong together light up at once. That is the Nexus, lending you a hand.')]],
    frostheim: [['hilda', L('El frío de la Fractura ha congelado parte del tapiz. Si una pieza está atrapada en hielo, golpéala tres veces y se soltará.', 'The cold of the Fracture froze part of the tapestry. If a piece is trapped in ice, strike it three times and it will break free.')], ['yggr', L('Tres golpes. Ni uno menos. El hielo de aquí es antiguo.', 'Three strikes. Not one less. The ice here is old.')]],
    nocturnia: [['morvaine', L('En mi casa no hay luz, querido. Solo tu farol, y parpadea. Y cuidado con los espejos: algunas piezas se quedaron atrapadas dentro, del revés. Tócalas para sacarlas.', 'There is no light in my house, dear. Only your lantern, and it flickers. And mind the mirrors: some pieces got trapped inside, back to front. Tap them to set them free.')]],
    akharet: [['neferu', L('El desierto no se está quieto. Cuando oigas el viento, llegará arena que empujará las piezas sueltas. Las que ya hayas unido pesan más y aguantan.', 'The desert never stays still. When you hear the wind, sand will push the loose pieces. The ones you have joined are heavier and hold.')]],
    sylvaria: [['pip', L('¡Ojo con las lianas! Atan piezas que no tienen nada que ver y las dejan juntas para engañarte. Si ves una liana, córtala con un toque. Y no te confíes: cada cierto tiempo la selva vuelve a crecer.', 'Watch out for the vines! They tie pieces that have nothing to do with each other and leave them together to fool you. If you see a vine, cut it with a tap. And stay alert: every so often the jungle grows back.')]],
    neon: [['kaito', L('La ciudad está llena de hologramas, también en tu mesa: piezas que no existen. Se delatan con un parpadeo. Tócalas y desaparecen.', 'The city is full of holograms, on your table too: pieces that do not exist. A flicker gives them away. Tap them and they vanish.')]],
    abismo: [['marea', L('Aquí abajo todo flota en la corriente, también tus piezas. Las sueltas giran despacio alrededor del marco. Atrápalas al pasar.', 'Down here everything drifts in the current, your pieces too. Loose ones slowly circle the frame. Catch them as they pass.')]],
    eldoria: [['calder', L('Ignar vigila sus tierras desde el cielo. Cuando lo veas pasar, la franja que cruce quedará chamuscada un rato. Une esas piezas y se limpiarán.', 'Ignar watches his lands from the sky. When you see him pass, the strip he crosses stays scorched for a while. Join those pieces and they will clean up.')]],
    cronopolis: [['ada', L('Aquí el tiempo hace bucles. Algunas piezas se ven como eran hace un siglo, viejas y amarillas. Únelas a una vecina y volverán al presente.', 'Time loops around here. Some pieces look as they did a century ago, old and yellowed. Join them to a neighbour and they will return to the present.')]],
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
