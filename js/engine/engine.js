'use strict';
/* NEXO · motor de puzles en Canvas 2D.
   Modelo: cada pieza pertenece a un grupo. Un grupo tiene una transformación (x, y, rot en
   pasos de 90°) que lleva el "marco resuelto" al mundo. Dos grupos encajan cuando son vecinos
   y sus transformaciones coinciden (misma rotación y origen casi igual). El grupo situado
   en (0, 0) con rotación 0 está en su posición definitiva dentro del marco. */
(function () {
  const TAU = Math.PI * 2, HALF_PI = Math.PI / 2;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const rotV = (k, x, y) => (k === 0 ? [x, y] : k === 1 ? [-y, x] : k === 2 ? [-x, -y] : [y, -x]);
  const TRAY_NAMES = ['General', 'Cálidos', 'Verdes', 'Fríos', 'Oscuros', 'Claros'];

  /* las mesas son materiales procedurales: ver js/engine/tables.js */
  const TABLES = NX.mesas.TABLES;

  class Engine {
    constructor(canvas, trayCanvas, hooks) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      this.trayCv = trayCanvas; this.tctx = trayCanvas.getContext('2d');
      this.hooks = hooks || {};
      this.hctx = NX.canvas(2, 2).getContext('2d');
      this.cam = { x: 0, y: 0, z: 0.5 }; this.zoomT = null; this.camAnim = null;
      this.groups = new Map(); this.order = []; this.pieces = [];
      this.trays = TRAY_NAMES.map((name) => ({ name, list: [] }));
      this.trayIdx = 0; this.trayScroll = 0; this.trayOpen = true;
      this.sel = new Set(); this.effects = []; this.ptrs = new Map();
      this.drag = null; this.pan = null; this.box = null; this.pinch = null;
      this.hover = { x: 0, y: 0, sx: -1, sy: -1 };
      this.dirty = true; this.running = false; this.ghost = false;
      this.fx = 'destello'; this.reduced = false;
      this.setTable('nogal');
      this._bind();
    }

    /* ======================= carga ======================= */
    async load(cfg, image, saved, onProgress) {
      this.cfg = cfg; this.image = image;
      const { cols, rows } = cfg;
      const s = cfg.s;
      this.cols = cols; this.rows = rows; this.s = s; this.N = cols * rows;
      this.W = cols * s; this.H = rows * s;
      const sh = NX.Shapes(cols, rows, s, cfg.seed);
      this.pad = sh.pad;
      this.snapTol = s * (cfg.tight ? 0.2 : 0.27);
      const avg = NX.canvas(cols, rows), ac = avg.getContext('2d');
      ac.imageSmoothingQuality = 'high';
      const mid = NX.canvas(Math.min(this.W, cols * 8), Math.min(this.H, rows * 8));
      mid.getContext('2d').drawImage(image, 0, 0, mid.width, mid.height);
      ac.drawImage(mid, 0, 0, cols, rows);
      const ad = ac.getImageData(0, 0, cols, rows).data;
      const pad = this.pad, sp = Math.ceil(s + pad * 2), m = Math.ceil(s * 0.08), shs = Math.ceil((sp + 2 * m) / 2);
      this.sp = sp; this.shm = m;
      const lw = Math.max(1.2, s * 0.03);
      this.pieces = new Array(this.N);
      let t0 = performance.now();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const id = r * cols + c, path = sh.path(c, r);
          const spr = NX.canvas(sp, sp), x = spr.getContext('2d');
          x.translate(pad, pad);
          x.save(); x.clip(path);
          x.drawImage(image, -c * s, -r * s);
          x.lineWidth = lw * 2;
          x.save(); x.translate(lw * 0.7, lw * 0.7); x.strokeStyle = 'rgba(255,255,255,0.32)'; x.stroke(path); x.restore();
          x.save(); x.translate(-lw * 0.7, -lw * 0.7); x.strokeStyle = 'rgba(0,0,0,0.30)'; x.stroke(path); x.restore();
          x.lineWidth = Math.max(1, lw * 0.5); x.strokeStyle = 'rgba(0,0,0,0.38)'; x.stroke(path);
          x.restore();
          const shc = NX.canvas(shs, shs), y = shc.getContext('2d');
          y.shadowColor = 'rgba(0,0,0,0.55)'; y.shadowBlur = Math.max(2, s * 0.05); y.shadowOffsetX = 4000;
          y.scale(0.5, 0.5); y.translate(m + pad - 8000, m + pad);
          y.fillStyle = '#000'; y.fill(path);
          const R = ad[id * 4] / 255, G = ad[id * 4 + 1] / 255, B = ad[id * 4 + 2] / 255;
          this.pieces[id] = { id, c, r, g: id, path, spr, sh: shc, col: rgbToHsl(R, G, B) };
        }
        if (performance.now() - t0 > 40) { onProgress && onProgress((r + 1) / rows); await NX.sleep(0); t0 = performance.now(); }
      }
      this.groups.clear(); this.order = []; this.sel.clear(); this.effects = [];
      this.trays.forEach((t) => (t.list = []));
      if (saved && saved.groups) this.applyState(saved);
      else this._initial();
      this.completed = this.groups.size === 1 && this.N > 1 ? true : !!(saved && saved.done);
      this.ghost = false;
      this.fogScale = 1;
      // peculiaridad del mundo (solo campaña de un jugador)
      this.mech = cfg.mech && cfg.mech.length && NX.MECH ? NX.MECH.make(cfg.mech, this, saved && saved.mech) : null;
      this.resize();
      this.fit(true);
      this.dirty = true;
      this._progress();
      // el tamaño real del tablero y de la bandeja manda (animaciones de la bandeja, giro del iPad, barra de Safari…)
      if (window.ResizeObserver && !this._ro) {
        let q = 0;
        this._ro = new ResizeObserver(() => { if (q) return; q = setTimeout(() => { q = 0; const a = this.cv.getBoundingClientRect(), b = this.trayCv.getBoundingClientRect(); if (Math.abs(a.width - this.w) > 0.5 || Math.abs(a.height - this.h) > 0.5 || Math.abs(b.width - this.tw) > 0.5 || Math.abs(b.height - this.th) > 0.5) this.resize(); }, 16); });
        this._ro.observe(this.cv); this._ro.observe(this.trayCv);
      }
    }
    _newGroup(id, x, y, rot) {
      const g = { id, x, y, rot, rx: x, ry: y, ra: rot * HALF_PI, ids: [id], tray: -1, locked: false, anim: null, held: null, ext: null };
      this._ext(g);
      return g;
    }
    _ext(g) {
      let c0 = 1e9, c1 = -1, r0 = 1e9, r1 = -1;
      for (const id of g.ids) { const p = this.pieces[id]; if (p.c < c0) c0 = p.c; if (p.c > c1) c1 = p.c; if (p.r < r0) r0 = p.r; if (p.r > r1) r1 = p.r; }
      const s = this.s;
      g.ext = { c0, c1, r0, r1, cx: ((c0 + c1 + 1) * s) / 2, cy: ((r0 + r1 + 1) * s) / 2, rad: Math.hypot((c1 - c0 + 1) * s, (r1 - r0 + 1) * s) / 2 + this.pad };
    }
    _initial() {
      const rot = !!this.cfg.rotate, r = NX.rng((this.cfg.seed ^ 0x1234567) >>> 0);
      const ids = this.pieces.map((p) => p.id);
      for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      const toTray = this.cfg.start === 'bandeja';
      const spots = toTray ? [] : this._spots(ids.length, r);
      ids.forEach((id, k) => {
        const p = this.pieces[id], k4 = rot ? Math.floor(r() * 4) : 0;
        const g = this._newGroup(id, 0, 0, k4);
        if (toTray) { g.tray = 0; this.trays[0].list.push(id); }
        else this._placeCenter(g, spots[k][0], spots[k][1]);
        this.groups.set(id, g); this.order.push(id);
      });
    }
    /* Huecos libres alrededor del marco, ordenados por cercanía */
    _spots(n, r) {
      const s = this.s, cell = s * 1.42, W = this.W, H = this.H, m = s * 0.7;
      const out = [];
      // pantalla vertical (móvil): las piezas van en franjas encima y debajo del marco, no a los lados,
      // así la mesa es tan ancha como el marco y todo se ve más grande
      if (this.h > this.w * 1.25) {
        const cols = Math.max(1, Math.floor((W + 2 * m) / cell)), x0 = (W - cols * cell) / 2;
        for (let b = 0; out.length < n && b < 400; b++) for (const y of [-m - cell * (b + 1), H + m + cell * b]) for (let i = 0; i < cols && out.length < n; i++) out.push([x0 + i * cell + cell / 2 + (r() - 0.5) * cell * 0.18, y + cell / 2 + (r() - 0.5) * cell * 0.18]);
        return out.slice(0, n);
      }
      let ring = 0;
      while (out.length < n && ring < 400) {
        const x0 = -m - cell * (ring + 1), y0 = -m - cell * (ring + 1), x1 = W + m + cell * ring, y1 = H + m + cell * ring;
        const nx = Math.round((x1 - x0) / cell), ny = Math.round((y1 - y0) / cell);
        const ringPts = [];
        for (let i = 0; i <= nx; i++) { ringPts.push([x0 + i * cell, y0]); ringPts.push([x0 + i * cell, y1]); }
        for (let j = 1; j < ny; j++) { ringPts.push([x0, y0 + j * cell]); ringPts.push([x1, y0 + j * cell]); }
        ringPts.forEach((p) => out.push([p[0] + cell / 2 + (r() - 0.5) * cell * 0.18, p[1] + cell / 2 + (r() - 0.5) * cell * 0.18]));
        ring++;
      }
      return out.slice(0, n);
    }
    _center(g, useRender) {
      const e = g.ext;
      if (useRender) { const c = Math.cos(g.ra), sn = Math.sin(g.ra); return [g.rx + c * e.cx - sn * e.cy, g.ry + sn * e.cx + c * e.cy]; }
      const [a, b] = rotV(g.rot, e.cx, e.cy);
      return [g.x + a, g.y + b];
    }
    _placeCenter(g, wx, wy) {
      const [a, b] = rotV(g.rot, g.ext.cx, g.ext.cy);
      g.x = g.rx = wx - a; g.y = g.ry = wy - b; g.ra = g.rot * HALF_PI;
    }

    /* ======================= estado ======================= */
    serialize() {
      const rd = (v) => Math.round(v * 10) / 10;
      const groups = [];
      for (const id of this.order) {
        const g = this.groups.get(id); if (!g) continue;
        groups.push([g.id, rd(g.x), rd(g.y), g.rot, g.tray, g.locked ? 1 : 0, g.ids.length === 1 ? g.ids[0] : g.ids.slice()]);
      }
      const out = { groups, trays: this.trays.map((t) => t.list.slice()) };
      if (this.mech) out.mech = this.mech.parts.map((m) => (m.save ? m.save() : null));
      return out;
    }
    applyState(st) {
      this.groups.clear(); this.order = []; this.sel.clear();
      this.trays.forEach((t) => (t.list = []));
      const seen = new Uint8Array(this.N);
      const lockedIds = [], rest = [];
      for (const row of st.groups) {
        const [id, x, y, rot, tray, locked, idsRaw] = row;
        const ids = (Array.isArray(idsRaw) ? idsRaw : [idsRaw]).filter((i) => i >= 0 && i < this.N && !seen[i]);
        if (!ids.length) continue;
        ids.forEach((i) => (seen[i] = 1));
        const gid = Math.min(...ids);
        const g = { id: gid, x, y, rot: rot & 3, rx: x, ry: y, ra: (rot & 3) * HALF_PI, ids, tray: tray >= 0 && tray < this.trays.length ? tray : -1, locked: !!locked, anim: null, held: null, ext: null };
        ids.forEach((i) => (this.pieces[i].g = gid));
        this._ext(g);
        this.groups.set(gid, g);
        (g.locked ? lockedIds : rest).push(gid);
      }
      for (let i = 0; i < this.N; i++) if (!seen[i]) { const g = this._newGroup(i, 0, 0, 0); this._placeCenter(g, this.W + this.s * 2, -this.s * 2); this.groups.set(i, g); rest.push(i); }
      this.order = lockedIds.concat(rest);
      if (st.trays) st.trays.forEach((list, i) => { if (this.trays[i]) this.trays[i].list = list.filter((gid) => { const g = this.groups.get(gid); return g && g.tray === i; }); });
      for (const g of this.groups.values()) if (g.tray >= 0 && !this.trays[g.tray].list.includes(g.id)) this.trays[g.tray].list.push(g.id);
      this.dirty = true; this._drawTray();
    }

    /* ======================= vista ======================= */
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rc = this.cv.getBoundingClientRect();
      this.dpr = dpr; this.w = Math.max(1, rc.width); this.h = Math.max(1, rc.height);
      this.cv.width = Math.round(this.w * dpr); this.cv.height = Math.round(this.h * dpr);
      const tr = this.trayCv.getBoundingClientRect();
      this.tw = Math.max(1, tr.width); this.th = Math.max(1, tr.height);
      this.trayCv.width = Math.round(this.tw * dpr); this.trayCv.height = Math.round(this.th * dpr);
      this.lightCv = null; this.dirty = true; this._drawTray();
    }
    setTable(id) {
      this.tableId = TABLES[id] ? id : 'nogal';
      this.texQ = (this.dpr || window.devicePixelRatio || 1) >= 1.5 ? 2 : 1;       // tesela de 512 px CSS a la densidad real
      this.tableTex = NX.mesas.texture(this.tableId, 512 * this.texQ); this.tablePat = null; this.basePat = null; this.baseSig = null; this.lightCv = null; this.dirty = true;
    }
    bounds() {
      let x0 = 0, y0 = 0, x1 = this.W, y1 = this.H;
      for (const g of this.groups.values()) {
        if (g.tray >= 0) continue;
        const [cx, cy] = this._center(g); const rr = g.ext.rad;
        x0 = Math.min(x0, cx - rr); y0 = Math.min(y0, cy - rr); x1 = Math.max(x1, cx + rr); y1 = Math.max(y1, cy + rr);
      }
      return [x0, y0, x1, y1];
    }
    zoomToggle(sx, sy) {
      const z0 = this._fitZ || this.cam.z;
      if (this.cam.z < z0 * 1.6) this.zoomAt(Math.min(3, Math.max(2.2, 38 / (this.s * this.cam.z))), sx, sy);
      else this.fit(false);
    }
    fit(instant, frameOnly) {
      const [x0, y0, x1, y1] = frameOnly ? [-this.s * 0.5, -this.s * 0.5, this.W + this.s * 0.5, this.H + this.s * 0.5] : this.bounds();
      const z = Math.min((this.w * 0.92) / (x1 - x0), (this.h * 0.9) / (y1 - y0));
      this.zmin = Math.min(z * 0.5, 0.05); this.zmax = Math.max(3, z * 2);
      const tgt = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: NX.clamp(z, this.zmin, this.zmax) };
      if (!frameOnly) this._fitZ = tgt.z;
      this.zoomT = null;
      if (instant || this.reduced) { this.cam = tgt; this.camAnim = null; } else this.camAnim = tgt;
      this.dirty = true;
    }
    zoomAt(f, sx, sy) {
      if (sx == null) { sx = this.w / 2; sy = this.h / 2; }
      this.camAnim = null;
      const base = this.zoomT ? this.zoomT.z : this.cam.z;
      this.zoomT = { z: NX.clamp(base * f, this.zmin || 0.02, this.zmax || 4), sx, sy };
      if (this.reduced) this._stepZoom(1);
      this.dirty = true;
    }
    _stepZoom(k) {
      const t = this.zoomT; if (!t) return;
      const wx = this.cam.x + (t.sx - this.w / 2) / this.cam.z, wy = this.cam.y + (t.sy - this.h / 2) / this.cam.z;
      const nz = this.cam.z + (t.z - this.cam.z) * k;
      this.cam.z = nz; this.cam.x = wx - (t.sx - this.w / 2) / nz; this.cam.y = wy - (t.sy - this.h / 2) / nz;
      if (Math.abs(t.z - nz) / t.z < 0.002) this.zoomT = null;
      this.dirty = true;
    }
    toWorld(sx, sy) { return [this.cam.x + (sx - this.w / 2) / this.cam.z, this.cam.y + (sy - this.h / 2) / this.cam.z]; }

    /* ======================= bucle ======================= */
    start() {
      if (this.running) return; this.running = true;
      const loop = () => { if (!this.running) return; this._tick(); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
    stop() { this.running = false; }
    _tick() {
      if (this.zoomT) this._stepZoom(0.28);
      if (this.camAnim) {
        const a = this.camAnim, k = 0.16;
        this.cam.x += (a.x - this.cam.x) * k; this.cam.y += (a.y - this.cam.y) * k; this.cam.z += (a.z - this.cam.z) * k;
        if (Math.abs(a.z - this.cam.z) / a.z < 0.002 && Math.hypot(a.x - this.cam.x, a.y - this.cam.y) < 1) { this.cam = { ...a }; this.camAnim = null; }
        this.dirty = true;
      }
      if (this.mech && this.mech.tick && !this.completed && this.running && this.mech.tick(performance.now())) this.dirty = true;
      let anim = false;
      for (const g of this.groups.values()) {
        if (g.anim) {
          const A = g.anim; g.ra += (A.to - g.ra) * (this.reduced ? 1 : 0.3);
          if (Math.abs(A.to - g.ra) < 0.003) { g.ra = g.rot * HALF_PI; g.anim = null; }
          const c = Math.cos(g.ra), s = Math.sin(g.ra);
          if (g.anim) { g.rx = A.px - (c * A.lx - s * A.ly); g.ry = A.py - (s * A.lx + c * A.ly); } else { g.rx = g.x; g.ry = g.y; }
          anim = true;
        } else {
          const target = g.rot * HALF_PI;
          let d = target - g.ra; d -= Math.round(d / TAU) * TAU;
          if (Math.abs(d) > 0.002) { g.ra += d * 0.25; anim = true; } else g.ra = target;
          const dx = g.x - g.rx, dy = g.y - g.ry;
          if (Math.abs(dx) + Math.abs(dy) > 0.3) { const k = this.reduced ? 1 : 0.35; g.rx += dx * k; g.ry += dy * k; anim = true; } else { g.rx = g.x; g.ry = g.y; }
        }
      }
      if (anim || this.effects.length) this.dirty = true;
      if (this.dirty) { this.dirty = false; this._draw(); }
    }

    /* ======================= dibujo ======================= */
    _draw() {
      const ctx = this.ctx, dpr = this.dpr, z = this.cam.z;
      const ex = dpr * (this.w / 2 - this.cam.x * z), ey = dpr * (this.h / 2 - this.cam.y * z);
      const k = dpr * z, s = this.s;
      const M = this.completed ? null : this.mech;
      // Puzles enormes: las piezas quietas se pintan una vez en una capa guardada y en cada fotograma solo
      // se repinta lo que se mueve. La capa se rehace si cambia la cámara o cualquier pieza quieta.
      const useCache = this.N >= 1200 && !M && !this.fog;
      if (!useCache) { this._paintBase(ctx, ex, ey, k, null); this._paintGroups(ctx, ex, ey, k, this.order, M); }
      else {
        const stat = [], dyn = [];
        let sig = ((this.cam.x * 97) | 0) ^ ((this.cam.y * 89) | 0) ^ ((z * 1e5) | 0) ^ (this.cv.width << 3) ^ (this.cv.height << 13) ^ (this.ghost ? 7 : 0);
        for (const id of this.order) {
          const g = this.groups.get(id);
          if (!g || g.tray >= 0) continue;
          const moving = g.rx !== g.x || g.ry !== g.y || g.ra !== g.rot * HALF_PI || g.held || this.sel.has(id) || (this.drag && this.drag.set.has(id)) || g.anim;
          if (moving) dyn.push(id);
          else { stat.push(id); sig = (Math.imul(sig, 31) + id * 7 + ((g.x * 4) | 0) * 13 + ((g.y * 4) | 0) * 17 + g.rot + g.ids.length * 101) | 0; }
        }
        sig = (sig ^ stat.length) | 0;
        // Vista alejada: capa de toda la mesa en coordenadas del mundo (desplazar y hacer zoom = una sola imagen).
        let wsig = stat.length;
        for (const id of stat) { const g = this.groups.get(id); wsig = (Math.imul(wsig, 31) + id * 7 + ((g.x * 4) | 0) * 13 + ((g.y * 4) | 0) * 17 + g.rot + g.ids.length * 101) | 0; }
        if (wsig !== this.wSig) {
          let x0 = 0, y0 = 0, x1 = this.W, y1 = this.H;
          for (const id of stat) { const g = this.groups.get(id), e = g.ext, c = Math.cos(g.ra), sn = Math.sin(g.ra), cx = g.rx + c * e.cx - sn * e.cy, cy = g.ry + sn * e.cx + c * e.cy; if (cx - e.rad < x0) x0 = cx - e.rad; if (cy - e.rad < y0) y0 = cy - e.rad; if (cx + e.rad > x1) x1 = cx + e.rad; if (cy + e.rad > y1) y1 = cy + e.rad; }
          const MAXW = 3072, sc = Math.min(MAXW / (x1 - x0), MAXW / (y1 - y0), 1);
          const ww = Math.ceil((x1 - x0) * sc), wh = Math.ceil((y1 - y0) * sc);
          if (!this.wCv || this.wCv.width !== ww || this.wCv.height !== wh) { this.wCv = NX.canvas(ww, wh); this.wCtx = this.wCv.getContext('2d'); }
          this.wCtx.setTransform(1, 0, 0, 1, 0, 0); this.wCtx.clearRect(0, 0, ww, wh);
          this.wBox = { x0, y0, sc };
          const saved = this.cam; this.cam = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: sc };
          const sw = this.w, sh = this.h; this.w = ww; this.h = wh;
          this._paintGroups(this.wCtx, -x0 * sc, -y0 * sc, sc, stat, null, true);
          this.cam = saved; this.w = sw; this.h = sh; this.wSig = wsig;
        }
        if (this.wBox && k <= this.wBox.sc * 1.3) {
          this._paintBase(ctx, ex, ey, k, null);
          const r = k / this.wBox.sc;
          ctx.setTransform(r, 0, 0, r, ex + k * this.wBox.x0, ey + k * this.wBox.y0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(this.wCv, 0, 0);
          this._paintGroups(ctx, ex, ey, k, dyn, null);
          this._drawOverlays(ctx, ex, ey, k, M);
          return;
        }
        if (!this.baseCv || this.baseCv.width !== this.cv.width || this.baseCv.height !== this.cv.height) { this.baseCv = NX.canvas(this.cv.width, this.cv.height); this.baseCtx = this.baseCv.getContext('2d'); this.baseSig = null; this.basePat = null; }
        if (sig !== this.baseSig) { this._paintBase(this.baseCtx, ex, ey, k, 'base'); this._paintGroups(this.baseCtx, ex, ey, k, stat, null); this.baseSig = sig; }
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.baseCv, 0, 0);
        this._paintGroups(ctx, ex, ey, k, dyn, null);
      }
      this._drawOverlays(ctx, ex, ey, k, M);
    }
    _paintBase(ctx, ex, ey, k, which) {
      const dpr = this.dpr, z = this.cam.z;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const pk = which ? 'basePat' : 'tablePat';
      if (!this[pk]) this[pk] = ctx.createPattern(this.tableTex, 'repeat');
      const tq = dpr / (this.texQ || 1);
      try { this[pk].setTransform(new DOMMatrix([tq, 0, 0, tq, ex % (512 * dpr), ey % (512 * dpr)])); } catch (e) {}
      ctx.fillStyle = this[pk]; ctx.fillRect(0, 0, this.cv.width, this.cv.height);
      // luz de lámpara y viñeteado (fijos en pantalla, como la luz de una habitación)
      if (!this.lightCv || this.lightCv.width !== this.cv.width || this.lightCv.height !== this.cv.height) this.lightCv = NX.mesas.light(this.tableId, this.cv.width, this.cv.height);
      ctx.drawImage(this.lightCv, 0, 0);
      ctx.setTransform(k, 0, 0, k, ex, ey);
      // marco
      const s = this.s, W = this.W, H = this.H, fr = s * 0.12;
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; roundRect(ctx, -fr, -fr, W + fr * 2, H + fr * 2, fr * 1.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,240,220,0.22)'; ctx.lineWidth = Math.max(1 / z, s * 0.015); ctx.strokeRect(0, 0, W, H);
      if (this.ghost && this.image) { ctx.globalAlpha = 0.2; ctx.drawImage(this.image, 0, 0, W, H); ctx.globalAlpha = 1; }
      const M = this.completed ? null : this.mech;
      if (M && M.under) M.under(ctx);
    }
    _paintGroups(ctx, ex, ey, k, ids, M, world) {
      const z = this.cam.z, s = this.s;
      M = this.completed ? null : this.mech;
      // vista para recorte
      const vx0 = this.cam.x - this.w / 2 / z, vy0 = this.cam.y - this.h / 2 / z, vx1 = vx0 + this.w / z, vy1 = vy0 + this.h / z;
      const lowDetail = s * z < 22;
      const sp = this.sp, lod = !world && k < 0.42, sp2 = sp;
      const sprOf = (p) => { if (!lod) return p.spr; if (!p.lo) { const q = Math.max(8, Math.ceil(sp * 0.4)); p.lo = NX.canvas(q, q); const lc = p.lo.getContext('2d'); lc.imageSmoothingQuality = 'high'; lc.drawImage(p.spr, 0, 0, q, q); } return p.lo; };
      const pad = this.pad, m = this.shm;
      for (const id of ids) {
        const g = this.groups.get(id);
        if (!g || g.tray >= 0) continue;
        const H = g.held && g.held.x != null ? g.held : null;
        const gx = H ? H.x : g.rx, gy = H ? H.y : g.ry, ga = H ? (H.r & 3) * HALF_PI : g.ra;
        const c = Math.cos(ga), sn = Math.sin(ga), e = g.ext;
        const cx = gx + c * e.cx - sn * e.cy, cy = gy + sn * e.cx + c * e.cy;
        if (cx + e.rad < vx0 || cx - e.rad > vx1 || cy + e.rad < vy0 || cy - e.rad > vy1) continue;
        const lifted = (this.drag && this.drag.set.has(g.id)) || g.held;
        if (!lowDetail && !g.locked) {
          const ox = s * (lifted ? 0.1 : 0.035), oy = s * (lifted ? 0.17 : 0.06);
          ctx.setTransform(k * c, k * sn, -k * sn, k * c, ex + k * (gx + ox), ey + k * (gy + oy));
          ctx.globalAlpha = lifted ? 0.55 : 0.8;
          for (const pid of g.ids) { const p = this.pieces[pid]; ctx.drawImage(p.sh, p.c * s - pad - m, p.r * s - pad - m, sp + 2 * m, sp + 2 * m); }
          ctx.globalAlpha = 1;
        }
        ctx.setTransform(k * c, k * sn, -k * sn, k * c, ex + k * gx, ey + k * gy);
        for (const pid of g.ids) { const p = this.pieces[pid], alt = M && M.spriteFor ? M.spriteFor(p, g) : null; ctx.drawImage(alt || sprOf(p), p.c * s - pad, p.r * s - pad, sp2, sp2); }
        if (M && M.decorate) for (const pid of g.ids) M.decorate(ctx, this.pieces[pid], g);
        if (this.sel.has(g.id) || g.held) {
          ctx.strokeStyle = g.held ? g.held.color : '#ff8a5c'; ctx.lineWidth = Math.max(2 / z, s * 0.03);
          for (const pid of g.ids) { const p = this.pieces[pid]; ctx.save(); ctx.translate(p.c * s, p.r * s); ctx.stroke(p.path); ctx.restore(); }
        }
      }
    }
    _drawOverlays(ctx, ex, ey, k, M) {
      const dpr = this.dpr, z = this.cam.z;
      // etiquetas de jugadores remotos
      ctx.setTransform(k, 0, 0, k, ex, ey);
      for (const g of this.groups.values()) {
        if (!g.held || !g.held.name) continue;
        const H = g.held, a = (H.x != null ? (H.r & 3) * HALF_PI : g.ra), bx = H.x != null ? H.x : g.rx, by = H.x != null ? H.y : g.ry;
        const cx = bx + Math.cos(a) * g.ext.cx - Math.sin(a) * g.ext.cy, cy = by + Math.sin(a) * g.ext.cx + Math.cos(a) * g.ext.cy;
        label(ctx, g.held.name, cx, cy - g.ext.rad * 0.6, g.held.color, 1 / z);
      }
      if (this.remoteCursors) for (const rc of this.remoteCursors) { ctx.fillStyle = rc.color; ctx.beginPath(); ctx.arc(rc.x, rc.y, 6 / z, 0, TAU); ctx.fill(); label(ctx, rc.name, rc.x + 10 / z, rc.y - 10 / z, rc.color, 1 / z); }
      this._drawEffects(ctx, k, ex, ey);
      // visibilidad reducida: solo se ve la mesa alrededor del puntero
      if (this.fog && !this.completed) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const hx = this.hover.sx >= 0 ? this.hover.sx : this.w / 2, hy = this.hover.sy >= 0 ? this.hover.sy : this.h / 2, R = Math.max(140, Math.min(this.w, this.h) * 0.24) * (this.fogScale || 1);
        const fg = ctx.createRadialGradient(hx, hy, R * 0.5, hx, hy, R);
        fg.addColorStop(0, 'rgba(8,6,12,0)'); fg.addColorStop(1, 'rgba(8,6,12,0.95)');
        ctx.fillStyle = fg; ctx.fillRect(0, 0, this.w, this.h);
      }
      if (M && M.overlay) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); M.overlay(ctx, this.w, this.h, dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      if (this.box) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const b = this.box; ctx.fillStyle = 'rgba(255,138,92,0.12)'; ctx.strokeStyle = '#ff8a5c'; ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]); ctx.fillRect(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1), Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0));
        ctx.strokeRect(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1), Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0)); ctx.setLineDash([]);
      }
    }
    _drawEffects(ctx, k, ex, ey) {
      if (!this.effects.length) return;
      const now = performance.now();
      ctx.setTransform(k, 0, 0, k, ex, ey);
      const s = this.s;
      this.effects = this.effects.filter((f) => {
        const t = (now - f.t0) / f.dur;
        if (t >= 1) return false;
        if (t < 0) return true;
        if (f.type === 'ring') {
          ctx.strokeStyle = f.color; ctx.globalAlpha = (1 - t) * 0.9; ctx.lineWidth = s * 0.05 * (1 - t);
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r ? f.r * (0.15 + 0.85 * t) : s * (0.1 + t * 0.55), 0, TAU); ctx.stroke();
        } else if (f.type === 'p') {
          const e = 1 - Math.pow(1 - t, 2);
          const x = f.x + f.vx * e * s, y = f.y + f.vy * e * s + (f.grav || 0) * t * t * s;
          ctx.globalAlpha = 1 - t; ctx.fillStyle = f.color;
          if (f.shape === 'petal') { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 6 + f.vx); ctx.beginPath(); ctx.ellipse(0, 0, s * 0.06, s * 0.03, 0, 0, TAU); ctx.fill(); ctx.restore(); }
          else if (f.shape === 'star') { const R = s * (f.size || 0.05) * (1 - t * 0.4); ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3); ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? R * 0.45 : R, aa = (k * Math.PI) / 5; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); ctx.restore(); }
          else if (f.shape === 'sq') { const q = s * (f.size || 0.06); ctx.fillRect(x - q / 2, y - q / 2, q, q); }
          else { ctx.beginPath(); ctx.arc(x, y, s * f.size * (1 - t * 0.5), 0, TAU); ctx.fill(); }
        } else if (f.type === 'hint') {
          const a = 0.5 + 0.5 * Math.sin(t * Math.PI * 8);
          ctx.strokeStyle = '#ffd166'; ctx.globalAlpha = a * (1 - t * 0.6); ctx.lineWidth = s * 0.06;
          const g = this.groups.get(this.pieces[f.pid].g);
          if (g) { const [px, py] = this._pieceCenter(this.pieces[f.pid], true); ctx.beginPath(); ctx.arc(px, py, s * 0.75, 0, TAU); ctx.stroke(); }
        } else if (f.type === 'txt') {
          const e = 1 - Math.pow(1 - t, 3), sc = t < 0.15 ? 0.6 + t / 0.15 * 0.55 : 1.15 - Math.min(0.15, (t - 0.15));
          ctx.save(); ctx.translate(f.x, f.y - s * (0.4 + e * 0.9)); ctx.scale(sc, sc);
          ctx.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
          ctx.font = `700 ${s * 0.55}px Fraunces, Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.lineWidth = s * 0.08; ctx.strokeStyle = 'rgba(20,12,6,.85)'; ctx.strokeText(f.text, 0, 0);
          ctx.fillStyle = f.color; ctx.fillText(f.text, 0, 0); ctx.restore();
        } else if (f.type === 'shine') {
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, this.W, this.H); ctx.clip();
          const x = -this.W * 0.3 + t * this.W * 1.6;
          const gr = ctx.createLinearGradient(x - this.W * 0.15, 0, x + this.W * 0.15, this.H * 0.3);
          gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,250,230,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = gr; ctx.globalAlpha = 1; ctx.fillRect(0, 0, this.W, this.H); ctx.restore();
        }
        ctx.globalAlpha = 1;
        return true;
      });
    }
    _pieceCenter(p, useRender) {
      const g = this.groups.get(p.g), s = this.s, lx = p.c * s + s / 2, ly = p.r * s + s / 2;
      if (useRender) { const c = Math.cos(g.ra), sn = Math.sin(g.ra); return [g.rx + c * lx - sn * ly, g.ry + sn * lx + c * ly]; }
      const [a, b] = rotV(g.rot, lx, ly); return [g.x + a, g.y + b];
    }
    // texto que sube y se desvanece en el tablero (rachas, hitos)
    floatText(text, color = '#ffd166', at) { const p = at || this.lastBurst; if (!p) return; this.effects.push({ type: 'txt', x: p[0], y: p[1], text, color, t0: performance.now(), dur: 1100 }); this.dirty = true; }
    _burst(x, y, strong) {
      this.lastBurst = [x, y];
      if (this.reduced) { this.effects.push({ type: 'ring', x, y, t0: performance.now(), dur: 350, color: '#ffe3a3' }); return; }
      const now = performance.now(), ex = NX.FX_EXTRA && NX.FX_EXTRA[this.fx], fx = ex ? ex.like : this.fx;
      const cols = ex ? ex.cols : { destello: ['#fff3c4', '#ffd166', '#ffb36b'], ondas: ['#9be7ff', '#d6f6ff'], petalos: ['#ffb7c9', '#ffd1dc', '#ff8fab'], luciernagas: ['#e6ff8a', '#c5ff5a'], nieve: ['#ffffff', '#e4f4ff'], burbujas: ['#bff7ff', '#7ff0e0'], chispas: ['#ffd27a', '#ff8a3c', '#ff5a1f'], estrellas: ['#fff1b8', '#ffd166'], confeti: ['#ff5a7a', '#ffd166', '#63e2d4', '#b88cff', '#7cff8a'] }[fx] || ['#fff3c4'];
      if (fx === 'ondas') { for (let i = 0; i < 3; i++) this.effects.push({ type: 'ring', x, y, t0: now + i * 90, dur: 600, color: cols[i % 2] }); return; }
      this.effects.push({ type: 'ring', x, y, t0: now, dur: 420, color: cols[0] });
      const n = strong ? 14 : 8;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, v = 0.3 + Math.random() * 0.5;
        if (fx === 'nieve') this.effects.push({ type: 'p', x: x + (Math.random() - 0.5) * this.s * 0.8, y: y - this.s * 0.3, vx: (Math.random() - 0.5) * 0.3, vy: 0.2 + Math.random() * 0.4, t0: now, dur: 1100, size: 0.025 + Math.random() * 0.02, color: cols[i % 2] });
        else if (fx === 'burbujas') this.effects.push({ type: 'ring', x: x + (Math.random() - 0.5) * this.s * 0.6, y: y - Math.random() * this.s * 0.6, t0: now + i * 40, dur: 700, color: cols[i % 2] });
        else if (fx === 'chispas') this.effects.push({ type: 'p', x, y, vx: Math.cos(a) * v * 1.4, vy: -0.5 - Math.random() * 0.9, grav: 1.4, t0: now, dur: 700, size: 0.018, color: cols[i % 3] });
        else if (fx === 'estrellas') this.effects.push({ type: 'p', shape: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: now, dur: 800, size: 0.05, color: cols[i % 2] });
        else if (fx === 'confeti') this.effects.push({ type: 'p', shape: 'sq', x, y, vx: Math.cos(a) * v * 1.2, vy: Math.sin(a) * v - 0.6, grav: 1.2, t0: now, dur: 900, size: 0.05, color: cols[i % 5] });
        else if (fx === 'petalos') this.effects.push({ type: 'p', shape: 'petal', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 0.2, grav: 0.8, t0: now, dur: 900, color: cols[i % 3] });
        else if (fx === 'luciernagas') this.effects.push({ type: 'p', x, y, vx: (Math.random() - 0.5) * 0.5, vy: -0.4 - Math.random() * 0.6, t0: now, dur: 1200, size: 0.035, color: cols[i % 2] });
        else this.effects.push({ type: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: now, dur: 520, size: 0.03, color: cols[i % 3] });
      }
    }
    celebrate() {
      const now = performance.now();
      this.effects.push({ type: 'shine', t0: now + 200, dur: 1600 });
      // ondas de luz desde el centro del cuadro
      if (!this.reduced) for (let i = 0; i < 4; i++) this.effects.push({ type: 'ring', x: this.W / 2, y: this.H / 2, r: Math.hypot(this.W, this.H) * 0.7, t0: now + 120 + i * 220, dur: 1300, color: ['#fff3c4', '#ffd166', '#b88cff', '#7fe0d0'][i] });
      if (!this.reduced) for (let i = 0; i < 70; i++) {
        const x = Math.random() * this.W, y = -this.s;
        this.effects.push({ type: 'p', shape: this.fx === 'petalos' ? 'petal' : null, x, y, vx: (Math.random() - 0.5) * 1.5, vy: Math.random() * 2, grav: this.H / this.s * 0.9, t0: now + Math.random() * 900, dur: 2200, size: 0.05, color: ['#ffd166', '#ff8a5c', '#9be7ff', '#c5ff5a', '#ffb7c9'][i % 5] });
      }
      this.dirty = true;
    }

    /* ======================= bandejas ======================= */
    _drawTray() {
      const c = this.tctx; if (!c || !this.pieces.length) return;
      const dpr = this.dpr || 1, tw = this.tw, th = this.th;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, tw, th);
      const list = this.trays[this.trayIdx].list, cell = this._cell();
      const rows = Math.max(1, Math.floor(th / cell)), colsN = Math.ceil(list.length / rows);
      this.trayMax = Math.max(0, colsN * cell - tw + 8);
      this.trayScroll = NX.clamp(this.trayScroll, 0, this.trayMax);
      const first = Math.max(0, Math.floor(this.trayScroll / cell) - 1), last = Math.ceil((this.trayScroll + tw) / cell) + 1;
      const s = this.s, pad = this.pad;
      for (let col = first; col < Math.min(colsN, last); col++) {
        for (let row = 0; row < rows; row++) {
          const i = col * rows + row; if (i >= list.length) break;
          const g = this.groups.get(list[i]); if (!g) continue;
          const e = g.ext, bw = (e.c1 - e.c0 + 1) * s + pad, bh = (e.r1 - e.r0 + 1) * s + pad;
          const sc = (cell * 0.84) / Math.max(bw, bh);
          const x = col * cell - this.trayScroll + cell / 2 + 4, y = row * cell + cell / 2 + (th - rows * cell) / 2;
          if (this.drag && this.drag.set.has(g.id)) continue;
          c.setTransform(dpr, 0, 0, dpr, 0, 0);
          c.translate(x, y); c.rotate(g.rot * HALF_PI); c.scale(sc, sc); c.translate(-e.cx, -e.cy);
          for (const pid of g.ids) { const p = this.pieces[pid], alt = this.mech && this.mech.spriteFor ? this.mech.spriteFor(p, g) : null; c.drawImage(alt || p.spr, p.c * s - pad, p.r * s - pad); }
        }
      }
      if (!list.length) {
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = 'rgba(255,240,225,0.45)'; c.font = '500 14px Figtree, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(NX.t('tray.empty'), tw / 2, th / 2);
      }
      this.hooks.onTrays && this.hooks.onTrays(this.trays.map((t) => t.list.length));
    }
    _cell() { return this.th < 90 ? Math.max(40, this.th - 8) : 76; }
    _trayHit(sx, sy) {
      const cell = this._cell(), list = this.trays[this.trayIdx].list, rows = Math.max(1, Math.floor(this.th / cell));
      const col = Math.floor((sx - 4 + this.trayScroll) / cell), row = Math.floor((sy - (this.th - rows * cell) / 2) / cell);
      if (row < 0 || row >= rows || col < 0) return -1;
      const i = col * rows + row; return i < list.length ? i : -1;
    }
    setTray(i) { this.trayIdx = i; this.trayScroll = 0; this._drawTray(); }
    _toTray(g, ti) {
      if (g.locked) return false;
      if (g.tray >= 0) this.trays[g.tray].list = this.trays[g.tray].list.filter((x) => x !== g.id);
      g.tray = ti; this.trays[ti].list.push(g.id); this.sel.delete(g.id);
      return true;
    }
    _fromTray(g) {
      if (g.tray < 0) return;
      this.trays[g.tray].list = this.trays[g.tray].list.filter((x) => x !== g.id); g.tray = -1;
    }
    sortToTrays() {
      const moved = [];
      for (const g of this.groups.values()) {
        if (g.locked || g.ids.length > 1 || g.held || (g.tray > 0) || (this.mech && this.mech.canPick && !this.mech.canPick(g))) continue;
        const [h, sa, l] = this.pieces[g.ids[0]].col;
        let t;
        if (l < 0.22) t = 4; else if (l > 0.8 || (sa < 0.12 && l > 0.6)) t = 5; else if (sa < 0.12) t = 4;
        else if (h < 50 || h >= 330) t = 1; else if (h < 170) t = 2; else t = 3;
        this._toTray(g, t); moved.push(g.id);
      }
      this._drawTray(); this.dirty = true;
      this._emit({ type: 'tray', ids: moved });
      return moved.length;
    }
    /* Ordena las piezas sueltas de la mesa en filas alrededor del marco, agrupadas por tono */
    arrange(byColor) {
      const loose = [];
      for (const id of this.order) { const g = this.groups.get(id); if (g && g.tray < 0 && !g.locked && !g.held && !(this.mech && this.mech.canPick && !this.mech.canPick(g))) loose.push(g); }
      if (byColor) loose.sort((a, b) => keyCol(this.pieces[a.ids[0]].col) - keyCol(this.pieces[b.ids[0]].col) || b.ids.length - a.ids.length);
      else loose.sort((a, b) => b.ids.length - a.ids.length);
      const singles = loose.filter((g) => g.ids.length === 1), multi = loose.filter((g) => g.ids.length > 1);
      const spots = this._spots(singles.length, NX.rng(this.order.length + 3));
      if (byColor) spots.sort((a, b) => Math.atan2(a[1] - this.H / 2, a[0] - this.W / 2) - Math.atan2(b[1] - this.H / 2, b[0] - this.W / 2) || 0);
      singles.forEach((g, i) => { const [a, b] = rotV(g.rot, g.ext.cx, g.ext.cy); g.x = spots[i][0] - a; g.y = spots[i][1] - b; });
      let y = this.H + this.s * 2 + Math.ceil(singles.length / Math.max(1, 2 * (this.cols + this.rows))) * this.s * 1.5;
      let x = -this.s;
      multi.forEach((g) => {
        const e = g.ext, w = (g.rot % 2 ? e.r1 - e.r0 + 1 : e.c1 - e.c0 + 1) * this.s;
        if (x + w > this.W + this.s) { x = -this.s; y += this.s * 4; }
        const [a, b] = rotV(g.rot, e.cx, e.cy); g.x = x + w / 2 - a; g.y = y - b; x += w + this.s * 0.8;
      });
      this.dirty = true;
      this._emit({ type: 'move', ids: loose.map((g) => g.id) });
    }

    /* ======================= interacción ======================= */
    _bind() {
      const cv = this.cv;
      cv.addEventListener('pointerdown', (e) => this._down(e));
      this.trayCv.addEventListener('pointerdown', (e) => this._trayDown(e));
      window.addEventListener('pointermove', (e) => this._move(e));
      window.addEventListener('pointerup', (e) => this._up(e));
      window.addEventListener('pointercancel', (e) => this._up(e, true));
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      this.trayCv.addEventListener('contextmenu', (e) => e.preventDefault());
      cv.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rc = cv.getBoundingClientRect();
        let dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
        if (this.drag && !e.ctrlKey) { if (Math.abs(dy) > 30) this.rotateDragged(dy > 0 ? 1 : -1); return; }
        this.zoomAt(Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX - rc.left, e.clientY - rc.top);
      }, { passive: false });
      this.trayCv.addEventListener('wheel', (e) => { e.preventDefault(); this.trayScroll += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY); this._drawTray(); }, { passive: false });
      cv.addEventListener('dblclick', (e) => {
        if (e.pointerType === 'touch' || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) return;
        const rc = cv.getBoundingClientRect(), [wx, wy] = this.toWorld(e.clientX - rc.left, e.clientY - rc.top);
        const hit = this.pickAt(wx, wy); if (hit) this.rotate([hit.g], 1, [wx, wy]);
      });
    }
    pickAt(wx, wy) {
      if (this.readOnly) return null;
      const s = this.s;
      for (let i = this.order.length - 1; i >= 0; i--) {
        const g = this.groups.get(this.order[i]); if (!g || g.tray >= 0) continue;
        const c = Math.cos(g.ra), sn = Math.sin(g.ra), dx = wx - g.rx, dy = wy - g.ry;
        const lx = c * dx + sn * dy, ly = -sn * dx + c * dy, e = g.ext;
        if (lx < e.c0 * s - this.pad || lx > (e.c1 + 1) * s + this.pad || ly < e.r0 * s - this.pad || ly > (e.r1 + 1) * s + this.pad) continue;
        const cc = Math.floor(lx / s), cr = Math.floor(ly / s);
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const pc = cc + dc, pr = cr + dr;
          if (pc < 0 || pr < 0 || pc >= this.cols || pr >= this.rows) continue;
          const p = this.pieces[pr * this.cols + pc];
          if (p.g !== g.id) continue;
          if (this.hctx.isPointInPath(p.path, lx - pc * s, ly - pr * s)) return { g, p };
        }
      }
      return null;
    }
    _local(e) { const rc = this.cv.getBoundingClientRect(); return [e.clientX - rc.left, e.clientY - rc.top]; }
    _down(e) {
      if (this.completedLock) return;
      const [sx, sy] = this._local(e);
      this.ptrs.set(e.pointerId, { x: sx, y: sy, type: e.pointerType });
      try { this.cv.setPointerCapture(e.pointerId); } catch (err) {}
      const touches = [...this.ptrs.values()].filter((p) => p.type === 'touch');
      if (e.pointerType === 'touch' && touches.length === 2) {
        if (this.drag) { this.rotateDragged(1); return; }
        this.pan = null; this.box = null;
        const [a, b] = touches; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
        return;
      }
      const [wx, wy] = this.toWorld(sx, sy);
      // con el dedo no hay «pasar por encima»: la luz de la niebla (Nocturnia, visibilidad reducida) va a donde se toca
      if (e.pointerType !== 'mouse') { this.hover = { x: wx, y: wy, sx, sy }; if (this.fog) this.dirty = true; }
      if (e.button === 1) { this.pan = { id: e.pointerId, sx, sy, cx: this.cam.x, cy: this.cam.y }; return; }
      if (e.button !== 2 && this.mech && this.mech.tapFirst && this.mech.tapFirst(wx, wy)) return; // un enemigo bajo el dedo gana a las piezas
      let hit = this.pickAt(wx, wy);
      // un holograma (u otro objeto de la peculiaridad) que está justo bajo el dedo gana a la pieza «de al lado»
      if (!hit && e.button !== 2 && this.mech && this.mech.tapEmpty && this.mech.tapEmpty(wx, wy)) return;
      // con el dedo, una pieza pequeña se coge aunque el toque caiga justo al lado
      if (!hit && e.pointerType === 'touch') {
        const r = 16 / this.cam.z;
        for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) { hit = this.pickAt(wx + dx, wy + dy); if (hit) break; }
      }
      if (!hit && e.button !== 2 && this.mech && this.mech.tapEmpty && this.mech.tapEmpty(wx, wy)) return;
      // doble toque en la mesa vacía: acercar ahí; otra vez, volver a ver toda la mesa
      if (!hit && e.button !== 2) {
        const now = performance.now(), lt = this._lastEmpty;
        if (lt && now - lt.t < 320 && Math.hypot(sx - lt.x, sy - lt.y) < 40) { this._lastEmpty = null; this.zoomToggle(sx, sy); return; }
        this._lastEmpty = { t: now, x: sx, y: sy };
      }
      if (e.button === 2) {
        if (hit && !hit.g.locked) { const list = this.sel.has(hit.g.id) ? [...this.sel].map((i) => this.groups.get(i)).filter(Boolean) : [hit.g]; this.rotate(list, e.shiftKey ? -1 : 1, list.length > 1 ? null : [wx, wy]); }
        else this.pan = { id: e.pointerId, sx, sy, cx: this.cam.x, cy: this.cam.y };
        return;
      }
      if (hit && !hit.g.locked && !hit.g.held && this.mech && this.mech.canPick && !this.mech.canPick(hit.g)) { this.mech.tap(hit.g, hit.p); return; }
      if (hit && !hit.g.locked && !hit.g.held) {
        if (e.ctrlKey || e.metaKey) { this.sel.has(hit.g.id) ? this.sel.delete(hit.g.id) : this.sel.add(hit.g.id); this.dirty = true; return; }
        // doble toque táctil = rotar
        if (e.pointerType === 'touch') {
          const now = performance.now();
          if (this._lastTap && now - this._lastTap.t < 320 && this._lastTap.g === hit.g.id) { this.rotate([hit.g], 1, [wx, wy]); this._lastTap = null; return; }
          this._lastTap = { t: now, g: hit.g.id };
        }
        const list = this.sel.has(hit.g.id) ? [...this.sel].map((i) => this.groups.get(i)).filter((g) => g && !g.locked && g.tray < 0) : [hit.g];
        if (!this.sel.has(hit.g.id)) this.sel.clear();
        this._startDrag(list, wx, wy, e.pointerId, sx, sy);
        return;
      }
      if (e.shiftKey) { this.box = { id: e.pointerId, x0: sx, y0: sy, x1: sx, y1: sy }; return; }
      if (this.sel.size) { this.sel.clear(); this.dirty = true; }
      this.pan = { id: e.pointerId, sx, sy, cx: this.cam.x, cy: this.cam.y };
    }
    _startDrag(list, wx, wy, pid, sx, sy) {
      if (this.mech && this.mech.canPick) list = list.filter((g) => this.mech.canPick(g));
      if (!list.length) return;
      if (this.mech && this.mech.onPick) this.mech.onPick(list);
      const set = new Set(list.map((g) => g.id));
      this.drag = { id: pid, set, items: list.map((g) => ({ g, ox: g.x - wx, oy: g.y - wy })), sx, sy, moved: false, wx, wy };
      for (const g of list) { g.anim = null; g.rx = g.x; g.ry = g.y; this._toTop(g.id); }
      this.hooks.onPick && this.hooks.onPick(list);
      this.dirty = true;
    }
    _toTop(id) { const i = this.order.indexOf(id); if (i >= 0) this.order.splice(i, 1); this.order.push(id); }
    _trayDown(e) {
      if (this.readOnly || this.completedLock) return;
      const rc = this.trayCv.getBoundingClientRect(), sx = e.clientX - rc.left, sy = e.clientY - rc.top;
      const i = this._trayHit(sx, sy);
      if (i < 0) { this.trayPan = { id: e.pointerId, x: e.clientX, s: this.trayScroll }; return; }
      const g = this.groups.get(this.trays[this.trayIdx].list[i]); if (!g) return;
      if (e.button === 2) { g.rot = (g.rot + 1) & 3; g.ra = g.rot * HALF_PI; this._drawTray(); this._emit({ type: 'move', ids: [g.id] }); return; }
      const [ms, my] = this._local(e);
      const [wx, wy] = this.toWorld(ms, my);
      this._fromTray(g);
      this._placeCenter(g, wx, wy);
      this.sel.clear();
      this.ptrs.set(e.pointerId, { x: ms, y: my, type: e.pointerType });
      this._startDrag([g], wx, wy, e.pointerId, ms, my);
      this.drag.fromTray = true; this.drag.moved = true;
      this._drawTray();
    }
    _move(e) {
      const [sx, sy] = this._local(e);
      const pt = this.ptrs.get(e.pointerId); if (pt) { pt.x = sx; pt.y = sy; }
      const [wx, wy] = this.toWorld(sx, sy);
      this.hover = { x: wx, y: wy, sx, sy };
      if (this.fog) this.dirty = true;
      this.hooks.onPointer && this.hooks.onPointer(wx, wy);
      if (this.trayPan && this.trayPan.id === e.pointerId) { this.trayScroll = this.trayPan.s - (e.clientX - this.trayPan.x); this._drawTray(); return; }
      if (this.pinch) {
        const t = [...this.ptrs.values()].filter((p) => p.type === 'touch'); if (t.length < 2) return;
        const [a, b] = t, d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        const f = d / Math.max(1, this.pinch.d), [wx0, wy0] = this.toWorld(this.pinch.cx, this.pinch.cy);
        this.cam.z = NX.clamp(this.cam.z * f, this.zmin || 0.02, this.zmax || 4);
        this.cam.x = wx0 - (cx - this.w / 2) / this.cam.z; this.cam.y = wy0 - (cy - this.h / 2) / this.cam.z;
        this.pinch = { d, cx, cy }; this.zoomT = null; this.camAnim = null; this.dirty = true; return;
      }
      if (this.drag && this.drag.id === e.pointerId) {
        const d = this.drag;
        if (!d.moved && Math.hypot(sx - d.sx, sy - d.sy) > 3) d.moved = true;
        for (const it of d.items) { it.g.x = it.g.rx = wx + it.ox; it.g.y = it.g.ry = wy + it.oy; if (it.g.anim) { it.g.anim.px += wx - d.wx; it.g.anim.py += wy - d.wy; } }
        const tt = performance.now();
        if (d.lt && tt > d.lt) { const dt = (tt - d.lt) / 1000; d.vx = (d.vx || 0) * 0.5 + ((wx - d.wx) / dt) * 0.5; d.vy = (d.vy || 0) * 0.5 + ((wy - d.wy) / dt) * 0.5; }
        d.lt = tt;
        d.wx = wx; d.wy = wy;
        const over = this.hooks.trayHover ? this.hooks.trayHover(e.clientX, e.clientY) : -1;
        d.overTray = over;
        this.hooks.onDragMove && this.hooks.onDragMove(d.items.map((it) => it.g));
        // desplazamiento automático en los bordes
        const edge = 28; let px = 0, py = 0;
        if (sx < edge) px = -1; else if (sx > this.w - edge) px = 1;
        if (sy < edge) py = -1; else if (sy > this.h - edge && over < 0) py = 1;
        this._autoPan = px || py ? [px, py, e] : null;
        if (this._autoPan && !this._apTimer) this._apTimer = setInterval(() => this._autoPanStep(), 16);
        this.dirty = true; return;
      }
      if (this.pan && this.pan.id === e.pointerId) {
        this.cam.x = this.pan.cx - (sx - this.pan.sx) / this.cam.z; this.cam.y = this.pan.cy - (sy - this.pan.sy) / this.cam.z;
        this.camAnim = null; this.zoomT = null; this.dirty = true; return;
      }
      if (this.box && this.box.id === e.pointerId) { this.box.x1 = sx; this.box.y1 = sy; this.dirty = true; }
    }
    _autoPanStep() {
      if (!this._autoPan || !this.drag) { clearInterval(this._apTimer); this._apTimer = null; return; }
      const [px, py] = this._autoPan, sp = 9 / this.cam.z;
      this.cam.x += px * sp; this.cam.y += py * sp;
      for (const it of this.drag.items) { it.g.x += px * sp; it.g.y += py * sp; it.g.rx = it.g.x; it.g.ry = it.g.y; }
      this.drag.wx += px * sp; this.drag.wy += py * sp;
      this.dirty = true;
    }
    _up(e, cancel) {
      this.ptrs.delete(e.pointerId);
      if (this.trayPan && this.trayPan.id === e.pointerId) { this.trayPan = null; return; }
      if (this.pinch) { if ([...this.ptrs.values()].filter((p) => p.type === 'touch').length < 2) this.pinch = null; return; }
      if (this.drag && this.drag.id === e.pointerId) {
        const d = this.drag; this.drag = null; this._autoPan = null;
        const groups = d.items.map((it) => it.g);
        const over = this.hooks.trayHover ? this.hooks.trayHover(e.clientX, e.clientY, true) : -1;
        if (over >= 0 && !cancel) {
          groups.forEach((g) => this._toTray(g, over));
          this._drawTray(); this.hooks.onDrop && this.hooks.onDrop(groups, 0, true);
          this._emit({ type: 'tray', ids: groups.map((g) => g.id) });
        } else {
          let joined = 0; const merges = [];
          for (const g of groups) { if (!this.groups.has(g.id) && !this.groups.has(this.pieces[g.ids[0]].g)) continue; const res = this._snap(this.groups.get(this.pieces[g.ids[0]].g)); joined += res.joined; merges.push(...res.merges); }
          if (this.mech && this.mech.onDrop) this.mech.onDrop(groups, joined, d.lt ? { vx: d.vx || 0, vy: d.vy || 0, t: d.lt } : null);
          this.hooks.onDrop && this.hooks.onDrop(groups, joined, false);
          this._emit({ type: 'move', ids: groups.map((g) => this.pieces[g.ids[0]].g), merges, joined });
          if (d.fromTray) this._drawTray();
        }
        this.dirty = true; return;
      }
      if (this.pan && this.pan.id === e.pointerId) { this.pan = null; return; }
      if (this.box && this.box.id === e.pointerId) {
        const b = this.box; this.box = null;
        const [ax, ay] = this.toWorld(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1)), [bx, by] = this.toWorld(Math.max(b.x0, b.x1), Math.max(b.y0, b.y1));
        for (const g of this.groups.values()) {
          if (g.tray >= 0 || g.locked || g.held || (this.mech && this.mech.canPick && !this.mech.canPick(g))) continue;
          const [cx, cy] = this._center(g); if (cx >= ax && cx <= bx && cy >= ay && cy <= by) this.sel.add(g.id);
        }
        this.hooks.onSelect && this.hooks.onSelect(this.sel.size);
        this.dirty = true;
      }
    }
    rotateDragged(dir) {
      if (!this.drag) return;
      this.rotate(this.drag.items.map((it) => it.g), dir, [this.drag.wx, this.drag.wy], true);
      for (const it of this.drag.items) { it.ox = it.g.x - this.drag.wx; it.oy = it.g.y - this.drag.wy; }
    }
    /* Gira grupos 90° alrededor de un punto (o de su centro) */
    rotate(list, dir, pivot, noEmit) {
      list = list.filter((g) => g && !g.locked && g.tray < 0);
      if (!list.length) return;
      for (const g of list) {
        const P = pivot || this._center(g);
        const [lx, ly] = rotV((4 - g.rot) & 3, P[0] - g.x, P[1] - g.y);
        const nr = (g.rot + dir + 4) & 3;
        const [qx, qy] = rotV(nr, lx, ly);
        const cr = Math.cos(g.ra), sr = Math.sin(g.ra);
        g.anim = { px: P[0], py: P[1], lx: cr * (P[0] - g.rx) + sr * (P[1] - g.ry), ly: -sr * (P[0] - g.rx) + cr * (P[1] - g.ry), to: g.ra + dir * HALF_PI };
        g.rot = nr; g.x = P[0] - qx; g.y = P[1] - qy;
      }
      this.hooks.onRotate && this.hooks.onRotate(list);
      if (!noEmit && !this.drag) {
        let joined = 0; const merges = [];
        for (const g of list) { const cur = this.groups.get(this.pieces[g.ids[0]].g); if (cur) { const r = this._snap(cur); joined += r.joined; merges.push(...r.merges); } }
        if (joined) this.hooks.onDrop && this.hooks.onDrop(list, joined, false);
        this._emit({ type: 'move', ids: list.map((g) => this.pieces[g.ids[0]].g), merges, joined });
      }
      this.dirty = true;
    }
    rotateHovered(dir) {
      if (this.readOnly) return;
      if (this.drag) return this.rotateDragged(dir);
      if (this.sel.size) return this.rotate([...this.sel].map((i) => this.groups.get(i)), dir, null);
      const h = this.pickAt(this.hover.x, this.hover.y);
      if (h) this.rotate([h.g], dir, [this.hover.x, this.hover.y]);
    }
    selectAll() { for (const g of this.groups.values()) if (g.tray < 0 && !g.locked && !g.held && !(this.mech && this.mech.canPick && !this.mech.canPick(g))) this.sel.add(g.id); this.dirty = true; return this.sel.size; }
    clearSel() { this.sel.clear(); this.dirty = true; }

    /* ======================= encaje ======================= */
    _snap(g) {
      const res = { joined: 0, merges: [] };
      if (!g || g.tray >= 0) return res;
      const tol = this.snapTol, cols = this.cols, rows = this.rows;
      let guard = 0, changed = true;
      while (changed && guard++ < 50) {
        changed = false;
        const cand = new Map(), joints = [];
        for (const id of g.ids) {
          const p = this.pieces[id];
          for (const [dc, dr] of DIRS) {
            const c = p.c + dc, r = p.r + dr;
            if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
            const q = this.pieces[r * cols + c];
            if (q.g === g.id) continue;
            const h = this.groups.get(q.g);
            if (!h || h.tray >= 0 || h.held || h.rot !== g.rot) continue;
            if (this.drag && this.drag.set.has(h.id)) continue;
            if (Math.hypot(h.x - g.x, h.y - g.y) > tol) continue;
            cand.set(h.id, h);
            joints.push([p, dc, dr]);
          }
        }
        if (cand.size) {
          const all = [g, ...cand.values()];
          let anchor = all.find((x) => x.locked);
          if (!anchor) { anchor = g; for (const h of cand.values()) if (h.ids.length > anchor.ids.length) anchor = h; }
          const before = all.map((x) => x.id);
          for (const x of all) if (x !== anchor) { x.x = anchor.x; x.y = anchor.y; }
          const pts = joints.map(([p, dc, dr]) => { const [a, b] = this._pieceCenter(p); const [ox, oy] = rotV(anchor.rot, dc * this.s / 2, dr * this.s / 2); return [a + ox, b + oy]; });
          g = this._merge(anchor, all.filter((x) => x !== anchor));
          res.merges.push([g.id, before]);
          res.joined += joints.length;
          pts.slice(0, 6).forEach(([x, y], i) => this._burst(x, y, i === 0 && pts.length > 2));
          changed = true;
        }
        if (!g.locked && g.rot === 0 && Math.hypot(g.x, g.y) <= tol && this.cfg.lockPlaced !== false) {
          g.x = 0; g.y = 0; g.locked = true; changed = true;
          const i = this.order.indexOf(g.id); if (i >= 0) this.order.splice(i, 1);
          let k = 0; while (k < this.order.length && this.groups.get(this.order[k]) && this.groups.get(this.order[k]).locked) k++;
          this.order.splice(k, 0, g.id);
          this.sel.delete(g.id);
          res.placed = true;
          const [cx, cy] = this._center(g); this._burst(cx, cy, true);
          res.merges.push([g.id, [g.id], 'lock']);
        }
      }
      if (res.joined || res.placed) this._progress();
      return res;
    }
    _merge(anchor, others) {
      if (!others.length) return anchor;
      const ids = new Set([anchor.id, ...others.map((o) => o.id)]);
      let newId = anchor.id;
      for (const o of others) {
        newId = Math.min(newId, o.id);
        anchor.ids.push(...o.ids);
        if (o.locked) anchor.locked = true;
        this.groups.delete(o.id);
      }
      const wasSel = [...ids].some((i) => this.sel.has(i));
      ids.forEach((i) => this.sel.delete(i));
      let top = -1;
      this.order.forEach((id, i) => { if (ids.has(id)) top = i; });
      const out = [];
      this.order.forEach((id, i) => { if (!ids.has(id)) out.push(id); else if (i === top) out.push(newId); });
      if (top < 0) out.push(newId);
      this.order = out;
      if (anchor.locked) { const i = this.order.indexOf(newId); this.order.splice(i, 1); this.order.unshift(newId); }
      this.groups.delete(anchor.id);
      anchor.id = newId;
      this.groups.set(newId, anchor);
      if (wasSel && !anchor.locked) this.sel.add(newId);
      for (const id of anchor.ids) this.pieces[id].g = newId;
      this._ext(anchor);
      return anchor;
    }
    _progress() {
      const total = this.N, groups = [...this.groups.values()];
      const links = total - groups.length;
      let placed = 0; for (const g of groups) if (g.locked) placed += g.ids.length;
      this.hooks.onProgress && this.hooks.onProgress({ links, total, groups: groups.length, placed, pct: total > 1 ? links / (total - 1) : 1 });
      if (groups.length === 1 && total > 1 && !this.completed) {
        this.completed = true;
        const g = groups[0];
        g.rot = 0; g.x = 0; g.y = 0; g.locked = true; g.anim = null; this._fromTray(g);
        this.sel.clear();
        setTimeout(() => this.celebrate(), 250);
        this.hooks.onComplete && this.hooks.onComplete();
      }
    }
    _emit(ev) { this.hooks.onAction && this.hooks.onAction(ev); }

    /* ======================= ayudas ======================= */
    hint() {
      const cand = [];
      for (const g of this.groups.values()) {
        if (g.tray >= 0 || g.held) continue;
        for (const id of g.ids) {
          const p = this.pieces[id];
          for (const [dc, dr] of DIRS) {
            const c = p.c + dc, r = p.r + dr; if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) continue;
            const q = this.pieces[r * this.cols + c]; if (q.g === g.id) continue;
            const h = this.groups.get(q.g); if (!h || h.tray >= 0) continue;
            cand.push([p, q, g.ids.length + h.ids.length]);
          }
        }
      }
      if (!cand.length) return false;
      cand.sort((a, b) => a[2] - b[2]);
      const pick = cand[Math.floor(Math.random() * Math.min(cand.length, 12))];
      const now = performance.now();
      this.effects.push({ type: 'hint', pid: pick[0].id, t0: now, dur: 2600 }, { type: 'hint', pid: pick[1].id, t0: now, dur: 2600 });
      const [ax, ay] = this._pieceCenter(pick[0]), [bx, by] = this._pieceCenter(pick[1]);
      const vx0 = this.cam.x - this.w / 2 / this.cam.z, vx1 = this.cam.x + this.w / 2 / this.cam.z, vy0 = this.cam.y - this.h / 2 / this.cam.z, vy1 = this.cam.y + this.h / 2 / this.cam.z;
      const inView = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;
      if (!inView(ax, ay) || !inView(bx, by)) {
        const z = Math.min(this.cam.z, (this.w * 0.7) / (Math.abs(ax - bx) + this.s * 3), (this.h * 0.7) / (Math.abs(ay - by) + this.s * 3));
        this.camAnim = { x: (ax + bx) / 2, y: (ay + by) / 2, z: NX.clamp(z, this.zmin, this.zmax) };
      }
      this.dirty = true;
      return true;
    }
    focusPieces() {
      this.fit(false);
    }

    /* ======================= red ======================= */
    /* Aplica un movimiento recibido de otro jugador: fusiones y posiciones absolutas */
    applyRemote(msg) {
      let needSync = false;
      if (Array.isArray(msg.m)) for (const step of msg.m) {
        const [nid, olds, kind] = step;
        if (kind === 'lock') continue;
        const gs = olds.map((id) => this.groups.get(id)).filter(Boolean);
        if (gs.length !== olds.length) { needSync = true; continue; }
        if (this.drag && gs.some((g) => this.drag.set.has(g.id))) this.drag = null;
        const anchor = gs.find((g) => g.locked) || gs[0];
        this._merge(anchor, gs.filter((g) => g !== anchor));
        void nid;
      }
      if (Array.isArray(msg.g)) for (const row of msg.g) {
        const [id, x, y, rot, tray, locked] = row;
        const g = this.groups.get(id); if (!g) { needSync = true; continue; }
        if (this.drag && this.drag.set.has(id)) this.drag = null;
        if (tray >= 0 && g.tray !== tray) this._toTray(g, tray);
        else if (tray < 0 && g.tray >= 0) { this._fromTray(g); this._toTop(g.id); }
        g.x = x; g.y = y; if (g.rot !== (rot & 3)) { g.rot = rot & 3; }
        if (locked && !g.locked) { g.locked = true; const i = this.order.indexOf(g.id); this.order.splice(i, 1); this.order.unshift(g.id); }
        else if (!locked) this._toTop(g.id);
        g.held = null;
      }
      this._drawTray(); this.dirty = true; this._progress();
      return !needSync;
    }
    describe(ids) {
      const out = [];
      for (const id of ids) { const g = this.groups.get(id); if (g) out.push([g.id, Math.round(g.x * 10) / 10, Math.round(g.y * 10) / 10, g.rot, g.tray, g.locked ? 1 : 0]); }
      return out;
    }
    setHeld(map) {
      for (const g of this.groups.values()) g.held = null;
      // la posición de quien arrastra solo se dibuja; la posición real llega con su movimiento final
      for (const [gid, info] of map) { const g = this.groups.get(gid); if (g && !g.locked && g.tray < 0 && !(this.drag && this.drag.set.has(gid))) g.held = info; }
      this.dirty = true;
    }
  }

  function rgbToHsl(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function keyCol([h, s, l]) { if (s < 0.15) return 400 + l * 100; return h; }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function label(ctx, text, x, y, color, u) {
    ctx.font = `600 ${13 * u}px Figtree, system-ui, sans-serif`;
    const w = ctx.measureText(text).width + 12 * u;
    ctx.fillStyle = color; roundRect(ctx, x - w / 2, y - 11 * u, w, 22 * u, 11 * u); ctx.fill();
    ctx.fillStyle = '#16110e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 0.5 * u);
  }

  NX.Engine = Engine;
  NX.TABLES = TABLES;
  NX.TRAY_NAMES = TRAY_NAMES;
  NX.tableTexture = (id) => NX.mesas.texture(id, 512);
})();
