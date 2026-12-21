'use strict';
/* NEXO · utilidades compartidas (azar con semilla, ruido, almacenamiento, DOM) */
const NX = (window.NX = window.NX || {});

NX.rng = function (seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
NX.hash = function (str) {
  let h = 2166136261 >>> 0;
  str = String(str);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
NX.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
NX.lerp = (a, b, t) => a + (b - a) * t;
NX.range = (r, a, b) => a + (b - a) * r();
NX.pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
NX.hsl = (h, s, l, a = 1) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;

/* Ruido de valor 2D con fbm */
NX.noise = function (seed) {
  const r = NX.rng(seed);
  const p = new Uint8Array(512), v = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; v[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const sm = (t) => t * t * (3 - 2 * t);
  function n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const a = v[p[p[X] + Y]], b = v[p[p[X + 1] + Y]], c = v[p[p[X] + Y + 1]], d = v[p[p[X + 1] + Y + 1]];
    const u = sm(xf), w = sm(yf);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  }
  n2.fbm = function (x, y, oct = 4) {
    let s = 0, amp = 0.5, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { s += amp * n2(x * f, y * f); norm += amp; amp *= 0.5; f *= 2.03; }
    return s / norm;
  };
  return n2;
};

/* Almacenamiento local tolerante a fallos */
NX.LS = {
  get(k, d) {
    try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  },
  set(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};

/* IndexedDB para fotos e ilustraciones (blobs grandes) */
NX.IDB = (function () {
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res) => {
      try {
        const req = indexedDB.open('nexo-mr', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('blobs');
        req.onsuccess = () => res(req.result);
        req.onerror = () => res(null);
      } catch (e) { res(null); }
    });
    return dbp;
  }
  return {
    async put(key, val) {
      const db = await open(); if (!db) return false;
      return new Promise((res) => {
        try {
          const tx = db.transaction('blobs', 'readwrite');
          tx.objectStore('blobs').put(val, key);
          tx.oncomplete = () => res(true); tx.onerror = () => res(false);
        } catch (e) { res(false); }
      });
    },
    async set(key, val) { return this.put(key, val); },
    async del(key) {
      const db = await open(); if (!db) return false;
      return new Promise((res) => { try { const tx = db.transaction('blobs', 'readwrite'); tx.objectStore('blobs').delete(key); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); } });
    },
    async get(key) {
      const db = await open(); if (!db) return null;
      return new Promise((res) => {
        try {
          const req = db.transaction('blobs').objectStore('blobs').get(key);
          req.onsuccess = () => res(req.result ?? null); req.onerror = () => res(null);
        } catch (e) { res(null); }
      });
    },
  };
})();

/* Fechas locales */
NX.dayKey = function (d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
NX.yesterdayKey = function () { const d = new Date(); d.setDate(d.getDate() - 1); return NX.dayKey(d); };
NX.weekKey = function (d = new Date()) {
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (t.getDay() + 6) % 7; // lunes = 0
  t.setDate(t.getDate() - day);
  return 'w' + NX.dayKey(t);
};
NX.fmtTime = function (ms) {
  if (ms == null || !isFinite(ms)) return '—';
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(ss)}` : `${m}:${p(ss)}`;
};
NX.fmtNum = (n) => Math.round(n).toLocaleString('es-ES');

/* DOM */
NX.$ = (s, r = document) => r.querySelector(s);
NX.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
NX.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
NX.canvas = function (w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
};
NX.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
NX.uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
NX.debounce = function (fn, ms) {
  let t = 0;
  const d = function () { clearTimeout(t); t = setTimeout(fn, ms); };
  d.flush = function () { clearTimeout(t); fn(); };
  return d;
};
