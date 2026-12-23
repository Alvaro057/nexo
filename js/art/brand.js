'use strict';
/* NEXO · identidad visual: logotipo, iconografía, ornamentos, texturas, el Restaurador (Vesper),
   retratos de personajes, dorso de carta y sobres. Todo vectorial y original. */
(function () {
  const B = (NX.brand = {});
  const enc = (svg) => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';

  /* ---------- pieza de puzle como motivo ---------- */
  B.piecePath = function (s = 20) {
    const k = s / 20;
    return `M${2 * k} ${2 * k}h${5 * k}c0-${2.2 * k} ${4 * k}-${2.2 * k} ${4 * k} 0h${7 * k}v${6 * k}c${2.2 * k} 0 ${2.2 * k} ${4 * k} 0 ${4 * k}v${6 * k}h-${6 * k}c0 ${2.2 * k}-${4 * k} ${2.2 * k}-${4 * k} 0h-${6 * k}v-${6 * k}c-${2.2 * k} 0-${2.2 * k}-${4 * k} 0-${4 * k}z`;
  };

  /* ---------- iconos (24×24, trazo) ---------- */
  const I = {
    pass: '<path d="M6 3h12v18l-6-4-6 4z"/><path d="M12 7l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    campaign: '<path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6z"/><circle cx="12" cy="11" r="1.6"/>',
    free: '<path d="M4 4h6c0-2 4-2 4 0h6v6c2 0 2 4 0 4v6h-6c0-2-4-2-4 0H4v-6c2 0 2-4 0-4z"/>',
    multi: '<path d="M3 6h5c0-2 3-2 3 0h3v5c2 0 2 3 0 3v4H3z"/><path d="M14 9h3c0-2 3-2 3 0h1v12h-8"/>',
    album: '<path d="M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-5a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h5z"/>',
    museum: '<path d="M3 9l9-5 9 5"/><path d="M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18"/>',
    packs: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 8l8 5 8-5"/><circle cx="12" cy="13" r="2.2"/>',
    custom: '<path d="M12 3c-3 0-5 2.5-5 6v3l-3 9h16l-3-9V9c0-3.5-2-6-5-6z"/><path d="M10 10h4"/>',
    challenges: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9"/>',
    settings: '<path d="M10.3 2.6h3.4l.5 2.4a7.4 7.4 0 0 1 1.9 1.1l2.3-.8 1.7 2.9-1.8 1.6a7.6 7.6 0 0 1 0 2.2l1.8 1.6-1.7 2.9-2.3-.8a7.4 7.4 0 0 1-1.9 1.1l-.5 2.4h-3.4l-.5-2.4a7.4 7.4 0 0 1-1.9-1.1l-2.3.8-1.7-2.9 1.8-1.6a7.6 7.6 0 0 1 0-2.2L3.9 8.2l1.7-2.9 2.3.8a7.4 7.4 0 0 1 1.9-1.1z"/><circle cx="12" cy="12" r="3"/>',
    social: '<circle cx="8" cy="9" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14 15c.9-.6 1.9-1 3-1 2.8 0 5 2.2 5 5"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    ref: '<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    ghost: '<path d="M5 21V10a7 7 0 0 1 14 0v11l-3-2-2 2-2-2-2 2-2-2z"/>',
    hint: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    sort: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    rotate: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    zin: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>',
    zout: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/>',
    sound: '<path d="M11 5L6 9H2v6h4l5 4z"/><path class="w" d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    full: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7l2.5 5-2.5 5-2.5-5z"/>',
    shard: '<path d="M12 2l5 8-5 12-5-12z"/><path d="M7 10h10"/>',
    dust: '<path d="M5 18l3-8 3 5 2-9 3 7 3-4"/><circle cx="6" cy="6" r="1"/><circle cx="18" cy="4" r="1"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  B.icon = (n, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ''}</svg>`;

  /* ---------- logotipo ---------- */
  B.logo = function (opts = {}) {
    const sub = opts.sub !== false;
    return `<svg viewBox="0 0 440 ${sub ? 170 : 130}" role="img" aria-label="NEXO — The Multiverse Restorer" style="width:100%;height:auto;display:block;overflow:visible">
      <defs>
        <linearGradient id="lgG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c6"/><stop offset=".45" stop-color="#e3bf76"/><stop offset=".55" stop-color="#b8883e"/><stop offset="1" stop-color="#f0d394"/></linearGradient>
        <linearGradient id="lgR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9fff6"/><stop offset="1" stop-color="#2fb3a6"/></linearGradient>
        <filter id="lgGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
      </defs>
      <g font-family="Fraunces, Georgia, serif" font-weight="700" font-size="120" fill="url(#lgG)" stroke="#3b2610" stroke-width="2.5" style="font-variation-settings:'SOFT' 100,'WONK' 1">
        <text x="4" y="112">N</text><text x="104" y="112">E</text><text x="324" y="112">O</text>
      </g>
      <g transform="translate(260 68) scale(.92)">
        <path d="M-58-46l26 0 32 34 32-34h26L12 0l46 46H32L0 12l-32 34h-26L-12 0z" fill="url(#lgG)" stroke="#3b2610" stroke-width="2.5"/>
        <path d="M-40-30L-6 2M6-2l34-28M-38 32L-4-2M4 2l34 30" stroke="url(#lgR)" stroke-width="3" fill="none" filter="url(#lgGlow)"/>
        <path d="M-40-30L-6 2M6-2l34-28M-38 32L-4-2M4 2l34 30" stroke="#d9fffb" stroke-width="1.2" fill="none"/>
        <path d="M0-14l8 14-8 14-8-14z" fill="url(#lgR)" stroke="#e8fffc" stroke-width="1"><animate attributeName="opacity" values="1;.55;1" dur="3.2s" repeatCount="indefinite"/></path>
      </g>
      ${sub ? `<g fill="#d9cbb0" font-family="Alegreya Sans, sans-serif" font-weight="700" font-size="17" letter-spacing="7" text-anchor="middle"><text x="220" y="158">THE MULTIVERSE RESTORER</text></g>
      <path d="M4 152h14M422 152h14" stroke="#a8803f" stroke-width="1.5"/>` : ''}
    </svg>`;
  };

  /* ---------- ornamentos y texturas (variables CSS) ---------- */
  B.installCSS = function () {
    const corner = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="none" stroke="#d4b072" stroke-width="1.6"><path d="M2 38V10a8 8 0 0 1 8-8h28"/><path d="M8 38V14a6 6 0 0 1 6-6h24" opacity=".5"/><path d="M14 14c4-1 6 2 4 5s-6 1-5-2" /><path d="M2 2l6 6" /><circle cx="2.5" cy="2.5" r="2" fill="#d4b072"/></svg>`;
    const rule = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 14" fill="none" stroke="#d4b072" stroke-width="1.2"><path d="M0 7h96M144 7h96"/><path d="M120 1l7 6-7 6-7-6z" fill="#d4b072"/><path d="M104 7l6-4M104 7l6 4M136 7l-6-4M136 7l-6 4"/></svg>`;
    const shard = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12"><path d="M6 0l4 5-4 7-4-7z" fill="#63e2d4"/></svg>`;
    const lock = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#f1e6cf" stroke-width="1.8"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
    const r = document.documentElement.style;
    r.setProperty('--orn-corner', enc(corner));
    r.setProperty('--orn-rule', enc(rule));
    r.setProperty('--shard', enc(shard));
    r.setProperty('--lock', enc(lock));
    // terciopelo: ruido fino para superficies
    const cv = NX.canvas(160, 160), c = cv.getContext('2d'), img = c.createImageData(160, 160), rr = NX.rng(77);
    for (let i = 0; i < img.data.length; i += 4) { const v = rr() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 10; }
    c.putImageData(img, 0, 0);
    r.setProperty('--tex-velvet', `url(${cv.toDataURL()})`);
    r.setProperty('--cardback', `url(${B.cardBackURL()})`);
  };
  B.cardBackURL = function () {
    const W = 250, H = 350, cv = NX.canvas(W, H), c = cv.getContext('2d');
    const g = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, H * 0.7); g.addColorStop(0, '#3b2b58'); g.addColorStop(1, '#130d1c');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(212,176,114,.55)'; c.lineWidth = 1.2;
    for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(W / 2, H / 2, 20 + i * 9, 0, Math.PI * 2); c.globalAlpha = 0.12 + (i % 3 === 0 ? 0.2 : 0); c.stroke(); }
    c.globalAlpha = 1;
    c.save(); c.translate(W / 2, H / 2); c.rotate(Math.PI / 4); c.strokeStyle = '#d4b072'; c.lineWidth = 2; c.strokeRect(-46, -46, 92, 92); c.restore();
    c.save(); c.translate(W / 2 - 26, H / 2 - 26); c.scale(2.6, 2.6); c.fillStyle = '#63e2d4'; c.fill(new Path2D(B.piecePath(20))); c.restore();
    c.strokeStyle = '#d4b072'; c.lineWidth = 3; c.strokeRect(10, 10, W - 20, H - 20); c.lineWidth = 1; c.strokeRect(18, 18, W - 36, H - 36);
    return cv.toDataURL('image/png');
  };

  /* ---------- el Restaurador: Vesper ---------- */
  B.SKINS = {
    indigo: { cloak: ['#2c3a7a', '#141a40'], trim: '#d4b072', armor: '#262338', name: { es: 'Índigo del Nexo', en: 'Nexus Indigo' } },
    ceniza: { cloak: ['#5d5a63', '#24222a'], trim: '#c9c1b0', armor: '#2a2830', name: { es: 'Ceniza errante', en: 'Wandering Ash' } },
    carmesi: { cloak: ['#7a1f2e', '#33101a'], trim: '#e0b66a', armor: '#2b1a22', name: { es: 'Carmesí de Eldoria', en: 'Eldorian Crimson' } },
    esmeralda: { cloak: ['#1f6a52', '#0c2c24'], trim: '#d8c27a', armor: '#1d2a26', name: { es: 'Esmeralda de Sylvaria', en: 'Sylvarian Emerald' } },
    escarcha: { cloak: ['#9cc4e0', '#3a5a7a'], trim: '#eef6ff', armor: '#2a3442', name: { es: 'Escarcha de Frostheim', en: 'Frostheim Rime' } },
    solsticio: { cloak: ['#b0283a', '#4a0e18'], trim: '#f4efe6', armor: '#2a2024', name: { es: 'Capa del Solsticio', en: 'Solstice Cloak' } },
    arena: { cloak: ['#c49a5a', '#5e3f1e'], trim: '#3fb6c4', armor: '#3a2a1a', name: { es: 'Arena de Akharet', en: 'Akharet Sand' } },
    neon: { cloak: ['#2a1050', '#0a0418'], trim: '#ff3dd0', armor: '#14102a', name: { es: 'Neón nocturno', en: 'Night Neon' } },
    alba: { cloak: ['#f2ead8', '#b9a98a'], trim: '#d4b072', armor: '#e6dcc8', name: { es: 'Alba restaurada', en: 'Restored Dawn' } },
    vacio: { cloak: ['#0b0712', '#000000'], trim: '#63e2d4', armor: '#0d0a14', stars: true, name: { es: 'Manto del Vacío', en: 'Void Mantle' } },
    // aspectos de la Tienda del día
    pizarra: { cloak: ['#4a5560', '#1e242b'], trim: '#9aa8b4', armor: '#232a31', name: { es: 'Pizarra', en: 'Slate' } },
    musgo: { cloak: ['#4f6b3a', '#1f2c16'], trim: '#c8b47a', armor: '#262c1e', name: { es: 'Musgo del camino', en: 'Wayside Moss' } },
    vino: { cloak: ['#6b2436', '#2a0d16'], trim: '#c9a45c', armor: '#2a1a20', name: { es: 'Burdeos', en: 'Burgundy' } },
    cobre: { cloak: ['#9a5a32', '#3e2010'], trim: '#f0b27a', armor: '#3a261a', name: { es: 'Cobre bruñido', en: 'Burnished Copper' } },
    tormenta: { cloak: ['#35517a', '#121c30'], trim: '#cfe3ff', armor: '#1e2636', name: { es: 'Azul tormenta', en: 'Storm Blue' } },
    otono: { cloak: ['#b3602a', '#4a1f0c'], trim: '#f2c45a', armor: '#3a2416', name: { es: 'Hojas de otoño', en: 'Autumn Leaves' } },
    marea: { cloak: ['#0f6f78', '#062a30'], trim: '#9ff5ea', armor: '#0f2a2e', name: { es: 'Marea abisal', en: 'Abyssal Tide' } },
    sakura: { cloak: ['#e8a6c0', '#8a4a66'], trim: '#fff2f6', armor: '#4a2a3a', name: { es: 'Cerezo en flor', en: 'Cherry Blossom' } },
    eclipse: { cloak: ['#141018', '#000000'], trim: '#ffcf6a', armor: '#1a1420', name: { es: 'Eclipse', en: 'Eclipse' } },
    aurora: { cloak: ['#2b6f6a', '#2a1450'], trim: '#9cffc8', armor: '#1a1a30', name: { es: 'Aurora boreal', en: 'Northern Lights' } },
    cristal: { cloak: ['#bfe0f0', '#6a7ab0'], trim: '#ffffff', armor: '#8aa0c8', name: { es: 'Cristal prismático', en: 'Prismatic Crystal' } },
    fenix: { cloak: ['#e2541c', '#5a1006'], trim: '#ffd36a', armor: '#3a1408', name: { es: 'Fénix', en: 'Phoenix' } },
    astral: { cloak: ['#1a2a6a', '#050a20'], trim: '#cfe0ff', armor: '#0c1230', stars: true, name: { es: 'Manto astral', en: 'Astral Mantle' } },
    oro: { cloak: ['#d9a531', '#6a4408'], trim: '#63e2d4', armor: '#4a3008', name: { es: 'Oro del Nexo', en: 'Nexus Gold' } },
  };
  // Aspectos con retrato pintado (assets/art/vesper-skin-<clave>.webp). Se añaden según llegan las imágenes;
  // mientras, el aspecto se dibuja con el Vesper vectorial.
  B.SKIN_IMG = { indigo: 'assets/art/vesper-etapa4.webp' };
  for (const k of ['arena', 'carmesi', 'ceniza', 'escarcha', 'esmeralda', 'neon', 'vacio', 'alba', 'musgo', 'vino', 'cobre', 'tormenta', 'otono', 'marea', 'sakura', 'eclipse', 'aurora', 'cristal', 'fenix', 'astral', 'oro', 'pizarra', 'solsticio']) B.SKIN_IMG[k] = `assets/art/vesper-skin-${k}.webp`;
  B.AURAS = { rift: '#63e2d4', oro: '#f2c45a', violeta: '#b88cff', brasa: '#ff8a5c', prisma: 'prism', esmeralda: '#4ee08a', escarcha: '#bfe8ff', rubi: '#ff4d6d', solar: '#ffb347', menta: '#7fffd0', polar: '#a8c8ff', nebulosa: '#e58cff', ninguna: null };
  B.restorer = function (o = {}) {
    const sk = B.SKINS[o.skin] || B.SKINS.indigo, stage = NX.clamp(o.stage || 1, 1, 4), acc = o.acc || {}, aura = B.AURAS[o.aura || 'rift'], id = 'v' + Math.floor(Math.random() * 1e6);
    const prism = aura === 'prism', rift = prism ? `url(#${id}pr)` : aura || '#63e2d4', auraCol = prism ? '#ff9ee8' : aura || '#63e2d4';
    const piece = B.piecePath(12), T = sk.trim, still = !!o.still;
    const wind = still ? '' : `<animateTransform attributeName="transform" type="skewX" values="0;2.2;0;-1;0" dur="6.5s" repeatCount="indefinite"/>`;
    const orbit = still ? '' : `<animateTransform attributeName="transform" type="rotate" from="0 252 104" to="360 252 104" dur="12s" repeatCount="indefinite"/>`;
    const lw = (a, b) => (stage >= 2 ? a : b);
    return `<svg viewBox="0 0 300 450" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Vesper">
    <defs>
      <linearGradient id="${id}c" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${sk.cloak[0]}"/><stop offset="1" stop-color="${sk.cloak[1]}"/></linearGradient>
      <linearGradient id="${id}cd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${sk.cloak[1]}"/><stop offset=".6" stop-color="${sk.cloak[0]}"/><stop offset="1" stop-color="${sk.cloak[1]}"/></linearGradient>
      <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a5470"/><stop offset=".45" stop-color="${sk.armor}"/><stop offset="1" stop-color="#0c0a12"/></linearGradient>
      <radialGradient id="${id}au" cx=".55" cy=".45" r=".55"><stop offset="0" stop-color="${auraCol}" stop-opacity="${aura ? 0.45 : 0}"/><stop offset="1" stop-color="${auraCol}" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}pr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7ff"/><stop offset=".33" stop-color="#f9f"/><stop offset=".66" stop-color="#ff9"/><stop offset="1" stop-color="#7ff"/></linearGradient>
      <radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${prism ? '#e9b8ff' : auraCol}"/><stop offset="1" stop-color="${prism ? '#e9b8ff' : auraCol}" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}rim" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${auraCol}" stop-opacity=".55"/><stop offset=".25" stop-color="${auraCol}" stop-opacity="0"/></linearGradient>
    </defs>
    <ellipse cx="170" cy="210" rx="150" ry="215" fill="url(#${id}au)"/>
    ${stage >= 4 || acc.halo ? `<g>${Array.from({ length: 11 }, (_, i) => { const a = -Math.PI + 0.25 + i * ((Math.PI - 0.5) / 10); const x = 150 + Math.cos(a) * 62, y = 76 + Math.sin(a) * 58; return `<path d="M${x} ${y - 8}l4 8-4 11-4-11z" fill="${rift}" opacity=".9" transform="rotate(${(a * 180) / Math.PI + 90} ${x} ${y})"/>`; }).join('')}</g>` : ''}
    <g>${wind}
      <path d="M112 118 C86 200 66 300 44 432 Q130 446 214 438 C252 424 286 392 298 344 C268 318 236 236 190 118 Z" fill="url(#${id}c)"/>
      <path d="M214 438 C252 424 286 392 298 344" fill="none" stroke="${T}" stroke-width="${lw(3, 1.5)}"/>
      <path d="M44 432 Q130 446 214 438" fill="none" stroke="${T}" stroke-width="${lw(3, 1.5)}"/>
      ${sk.stars ? Array.from({ length: 46 }, (_, i) => `<circle cx="${60 + ((i * 53) % 220)}" cy="${170 + ((i * 97) % 260)}" r="${0.6 + (i % 3) * 0.5}" fill="#cff" opacity=".75"/>`).join('') : ''}
      <path d="M240 300 C252 340 262 370 270 392 M200 250 C214 320 222 380 224 436" stroke="rgba(0,0,0,.28)" stroke-width="9" fill="none"/>
    </g>
    <path d="M136 300 L132 404 L150 406 L152 300 Z M156 300 L162 406 L180 402 L172 300 Z" fill="#14101b"/>
    <path d="M128 396 l24 2 2 34 -32 0 z M160 398 l22 -2 8 34 -32 2 z" fill="url(#${id}a)" stroke="${T}" stroke-width="1"/>
    <path d="M130 410h22M162 410h22" stroke="${T}" stroke-width="1"/>
    <path d="M124 126 L178 126 L174 228 L128 228 Z" fill="url(#${id}a)" stroke="#07050b" stroke-width="1.5"/>
    <path d="M151 132 V222 M130 162 q21 12 42 0 M131 192 q20 10 40 0" stroke="${T}" stroke-width="${lw(1.6, 0.9)}" fill="none" opacity="${lw(1, 0.55)}"/>
    ${stage >= 3 ? `<path d="M132 140 q19 20 38 0 M136 214 q15 -12 30 0" stroke="${T}" stroke-width="1.3" fill="none"/>` : ''}
    <path d="M151 146 l8 13 -8 15 -8 -15 z" fill="url(#${id}g)"/><path d="M151 146 l8 13 -8 15 -8 -15 z" fill="none" stroke="#fff" stroke-width=".8"/>
    ${still ? '' : `<circle cx="151" cy="160" r="18" fill="url(#${id}g)" opacity=".35"><animate attributeName="r" values="14;22;14" dur="3s" repeatCount="indefinite"/></circle>`}
    <path d="M124 226 h54 v10 h-54z" fill="#15111c" stroke="${T}" stroke-width="1.2"/><path d="M146 224 h12 v14 h-12z" fill="${T}"/>
    <path d="M134 236 L170 236 L176 330 L128 330 Z" fill="url(#${id}cd)"/>
    <path transform="translate(141 270)" d="${B.piecePath(20)}" fill="none" stroke="${T}" stroke-width="1.6"/>
    <path d="M134 236 L128 330 M170 236 L176 330" stroke="${T}" stroke-width="1.2"/>
    <path d="M116 122 C104 200 98 300 90 432 L138 436 C132 360 130 280 136 196 C138 160 134 132 126 122 Z" fill="url(#${id}c)" stroke="rgba(0,0,0,.35)" stroke-width="1"/>
    <path d="M116 122 C104 200 98 300 90 432" fill="none" stroke="url(#${id}rim)" stroke-width="6"/>
    <path d="M90 432 L138 436" stroke="${T}" stroke-width="${lw(2.5, 1.2)}"/>
    <path d="M108 236 q-4 14 6 20 q10 0 10 -12 l-6 -12z" fill="url(#${id}a)" stroke="${T}" stroke-width="1"/>
    <path d="M178 128 C196 132 214 150 224 170 L212 178 C204 162 192 150 176 146 Z" fill="#1a1522"/>
    <path d="M212 178 L224 170 C236 150 242 130 246 116 L234 112 C228 130 220 150 212 166 Z" fill="#1a1522"/>
    <path d="M232 106 q8 -8 18 0 l-2 14 q-10 6 -18 -2 z" fill="url(#${id}a)" stroke="${T}" stroke-width="1"/>
    <path d="M206 166 l14 -6 6 12 -14 8z" fill="url(#${id}a)" stroke="${T}" stroke-width="${lw(1.2, 0.6)}"/>
    <circle cx="252" cy="80" r="34" fill="url(#${id}g)" opacity=".55"/>
    <g>${orbit}${[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return `<path d="${piece}" transform="translate(${252 + Math.cos(a) * 40 - 6} ${80 + Math.sin(a) * 40 - 6}) rotate(${i * 50} 6 6)" fill="${i % 2 ? T : rift}" opacity=".92"/>`; }).join('')}</g>
    <circle cx="252" cy="80" r="21" fill="none" stroke="${T}" stroke-width="2.5"/><circle cx="252" cy="80" r="16" fill="none" stroke="${T}" stroke-width=".8" stroke-dasharray="3 3"/>
    <path d="M252 64 l9 15 -9 17 -9 -17 z" fill="${rift}" stroke="#fff" stroke-width="1"/>
    <path d="M241 106 L252 98 L262 106" stroke="${T}" stroke-width="1.5" fill="none" opacity=".6"/>
    <path d="M110 128 C112 110 130 104 151 104 C172 104 190 110 192 128 C193 140 184 146 176 146 L126 146 C116 146 108 140 110 128 Z" fill="${acc.frost ? '#a9d4f0' : `url(#${id}a)`}" stroke="${T}" stroke-width="${lw(2, 1)}"/>
    ${stage >= 3 ? `<path d="M114 132 C122 118 136 114 151 114 C166 114 180 118 188 132" stroke="${T}" stroke-width="1.3" fill="none"/><path d="M104 136 l-10 10 M198 136 l10 10" stroke="${T}" stroke-width="3"/><path d="M100 130 q-8 2 -10 12 M202 130 q8 2 10 12" stroke="${acc.frost ? '#eaf6ff' : T}" stroke-width="2" fill="none"/>` : ''}
    <path d="M151 30 C124 32 114 56 115 86 C116 104 124 116 136 124 L151 132 L166 124 C178 116 186 104 187 86 C188 56 178 32 151 30 Z" fill="url(#${id}c)" stroke="rgba(0,0,0,.5)" stroke-width="1.5"/>
    <path d="M151 30 C134 38 128 56 131 80" stroke="rgba(255,255,255,.14)" stroke-width="3" fill="none"/>
    <path d="M187 86 C188 56 178 32 151 30" stroke="url(#${id}rim)" stroke-width="4" fill="none"/>
    <path d="M151 52 C136 54 130 70 131 88 C132 102 140 112 151 116 C162 112 170 102 171 88 C172 70 166 54 151 52 Z" fill="#05030a"/>
    ${acc.mask ? `<path d="M134 80 q17 -8 34 0 l-3 16 q-14 6 -28 0z" fill="${T}"/><path d="M140 85 h8 M154 85 h8" stroke="#05030a" stroke-width="2.6"/>` : `<g><path d="M141 84 l6 1.5" stroke="${rift}" stroke-width="2.4" stroke-linecap="round"/><path d="M161 84 l-6 1.5" stroke="${rift}" stroke-width="2.4" stroke-linecap="round"/>${still ? '' : `<animate attributeName="opacity" values="1;1;.1;1" keyTimes="0;.92;.95;1" dur="5s" repeatCount="indefinite"/>`}</g>`}
    <path d="M128 126 L151 168 L174 126" fill="none" stroke="${T}" stroke-width="${lw(2.2, 1.2)}"/>
    ${acc.scarf ? `<path d="M126 124 q25 18 50 0 l3 11 q-28 22 -56 0z" fill="#b8423a"/><path d="M168 132 l30 46 -9 5 -27 -44z" fill="#9a3530"/>` : ''}
    ${acc.crown ? `<g fill="${rift}" stroke="#fff" stroke-width=".6"><path d="M132 40 l3 -16 6 14z"/><path d="M145 32 l6 -22 6 22z"/><path d="M162 38 l5 -14 3 16z"/></g>` : ''}
    </svg>`;
  };

  /* ---------- retratos de personajes ---------- */
  B.portrait = function (p = {}) {
    const id = 'p' + Math.floor(Math.random() * 1e6), bg = p.bg || '#2a2138', garb = p.garb || '#3a3050', skin = p.skin || '#c99a74', acc = p.accent || '#d4b072';
    const motif = {
      hood: `<path d="M50 10 C26 12 18 34 20 60 L80 60 C82 34 74 12 50 10Z" fill="${garb}"/><ellipse cx="50" cy="48" rx="15" ry="18" fill="#05030a"/><circle cx="44" cy="47" r="1.6" fill="${acc}"/><circle cx="56" cy="47" r="1.6" fill="${acc}"/>`,
      crown: `<path d="M34 26 l4 -12 6 8 6 -12 6 12 6 -8 4 12z" fill="${acc}"/>`,
      helm: `<path d="M30 44 C30 22 70 22 70 44 L70 52 L30 52Z" fill="#8a8f9c"/><path d="M48 18 l2 -10 2 10" stroke="#c43" stroke-width="5"/><rect x="34" y="40" width="32" height="4" fill="#222"/>`,
      veil: `<path d="M26 36 C26 10 74 10 74 36 L80 92 L20 92Z" fill="${garb}" opacity=".85"/>`,
      goggles: `<rect x="31" y="34" width="16" height="10" rx="4" fill="${acc}"/><rect x="53" y="34" width="16" height="10" rx="4" fill="${acc}"/><path d="M47 39h6" stroke="#222" stroke-width="2"/>`,
      horns: `<path d="M34 28 C26 18 24 8 30 4 C30 14 36 20 40 24Z M66 28 C74 18 76 8 70 4 C70 14 64 20 60 24Z" fill="${acc}"/>`,
      fins: `<path d="M28 40 l-12 -10 6 18z M72 40 l12 -10 -6 18z" fill="${acc}"/>`,
      mask: `<path d="M34 36 q16 -8 32 0 l-3 14 q-13 6 -26 0z" fill="${acc}"/>`,
      ears: `<path d="M30 40 l-14 -14 10 20z M70 40 l14 -14 -10 20z" fill="${skin}"/>`,
      halo: `<ellipse cx="50" cy="16" rx="20" ry="5" fill="none" stroke="${acc}" stroke-width="3"/>`,
      beard: `<path d="M36 52 q14 26 28 0 q-6 8 -14 8 q-8 0 -14 -8z" fill="${p.hair || '#ddd'}"/>`,
      ghost: `<ellipse cx="50" cy="46" rx="20" ry="24" fill="#cfe6ee" opacity=".7"/>`,
      star: `<path d="M50 6l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="${acc}"/>`,
      gear: `<circle cx="50" cy="14" r="8" fill="none" stroke="${acc}" stroke-width="4" stroke-dasharray="4 3"/>`,
    };
    const hair = p.hair && !p.noHair ? `<path d="M30 40 C28 18 72 18 70 40 C66 30 60 26 50 26 C40 26 34 30 30 40Z" fill="${p.hair}"/>` : '';
    const face = p.motif === 'hood' || p.motif === 'ghost' ? '' : `<ellipse cx="50" cy="44" rx="17" ry="20" fill="${skin}"/><path d="M41 44 h6 M53 44 h6" stroke="#1a1010" stroke-width="2.2" stroke-linecap="round"/><path d="M45 55 h10" stroke="#5a3020" stroke-width="1.3"/><path d="M50 24 C62 26 68 36 67 46 C66 56 60 62 50 64 C58 56 60 40 50 24Z" fill="rgba(0,0,0,.28)"/>`;
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><radialGradient id="${id}" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="#0c0812"/></radialGradient></defs>
      <rect width="100" height="100" fill="url(#${id})"/>
      <path d="M14 100 C16 74 32 64 50 64 C68 64 84 74 86 100Z" fill="${garb}"/><path d="M40 64 L50 80 L60 64" fill="none" stroke="${acc}" stroke-width="2"/>
      ${p.motif === 'veil' ? motif.veil : ''}${face}${p.motif === 'ghost' ? motif.ghost + '<circle cx="44" cy="44" r="2" fill="#123"/><circle cx="56" cy="44" r="2" fill="#123"/>' : ''}${hair}${p.motif && p.motif !== 'veil' && p.motif !== 'ghost' ? motif[p.motif] || '' : ''}${p.motif2 ? motif[p.motif2] || '' : ''}
      <path d="M0 0h100v100H0z" fill="none" stroke="rgba(212,176,114,.4)" stroke-width="2"/>
    </svg>`;
  };

  /* ---------- sobres ---------- */
  /* sobres pintados (assets/art/sobre-<tipo>.webp); el dibujo vectorial queda como respaldo */
  const PACK_IMG = ['nexo', 'restaurador', 'mundos', 'artistico', 'historico', 'epico', 'legendario', 'temporada', 'misterioso'];
  B.envelope = function (type) {
    // Obras Maestras usa el sello del templo-museo y Fotografía el del globo (viajes y paisajes)
    const img = { mundos: 'historico', historico: 'mundos' }[type] || type;
    if (PACK_IMG.includes(type)) return `<img class="envimg" src="assets/art/sobre-${img}.webp" alt="" draggable="false">`;
    return B.envelopeSVG(type);
  };
  B.envelopeSVG = function (type) {
    const T = {
      restaurador: ['#3a2c55', '#d4b072', 'shard'], mundos: ['#1f4a5a', '#7fe0d0', 'map'], artistico: ['#5a2a3a', '#f0b8a0', 'brush'],
      historico: ['#4a3a22', '#e8d090', 'column'], epico: ['#3a1f6a', '#c9a0ff', 'star'], legendario: ['#6a4a10', '#ffe08a', 'crown'],
      temporada: ['#1f3a2a', '#ff8a8a', 'snow'], misterioso: ['#121018', '#63e2d4', 'eye'],
    }[type] || ['#3a2c55', '#d4b072', 'shard'];
    const [base, seal, em] = T, id = 'e' + Math.floor(Math.random() * 1e6);
    const emblem = {
      shard: '<path d="M0-14l8 12-8 16-8-16z"/>', map: '<path d="M-12-8l8-3 8 3 8-3v16l-8 3-8-3-8 3z"/>', brush: '<path d="M-10 10l14-18 6 4-14 18z M-10 10l-4 6 6-2z"/>',
      column: '<path d="M-12-10h24M-9-10v18M-3-10v18M3-10v18M9-10v18M-13 10h26"/>', star: '<path d="M0-13l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z"/>',
      crown: '<path d="M-13 8l-2-14 8 6 7-10 7 10 8-6-2 14z"/>', snow: '<path d="M0-13v26M-11-6l22 12M-11 6l22-12"/>', eye: '<path d="M-14 0s6-9 14-9 14 9 14 9-6 9-14 9-14-9-14-9z"/><circle r="4"/>',
    }[em];
    return `<svg viewBox="0 0 150 200" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${base}"/><stop offset="1" stop-color="#0c0812"/></linearGradient>
      <pattern id="${id}p" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h10" stroke="rgba(255,255,255,.05)"/></pattern></defs>
      <rect x="4" y="4" width="142" height="192" rx="6" fill="url(#${id})" stroke="${seal}" stroke-width="2"/>
      <rect x="4" y="4" width="142" height="192" rx="6" fill="url(#${id}p)"/>
      <rect x="12" y="12" width="126" height="176" rx="3" fill="none" stroke="${seal}" stroke-opacity=".45"/>
      <path d="M4 64 L75 108 L146 64" fill="none" stroke="${seal}" stroke-width="1.5" stroke-opacity=".7"/>
      <g transform="translate(75 108)"><circle r="24" fill="#7a1f24"/><circle r="24" fill="none" stroke="#4a0e12" stroke-width="3"/><circle r="18" fill="none" stroke="rgba(255,200,180,.35)"/>
      <g fill="none" stroke="${seal}" stroke-width="2.2" stroke-linejoin="round">${emblem}</g></g>
    </svg>`;
  };
})();

/* Retratos pintados de los personajes (assets/art/pj-<id>.webp). Si falta alguno, se dibuja el retrato vectorial. */
(function () {
  const PJ = ['vesper', 'oren', 'hilda', 'yggr', 'morvaine', 'corvus', 'neferu', 'sekhem', 'pip', 'aelis', 'kaito', 'mira', 'marea', 'thalos', 'calder', 'ignar', 'ada', 'curador', 'solri', 'aurel', 'klaus'];
  NX.brand.PJ = PJ;
  NX.brand.face = (id) => {
    if (PJ.includes(id)) return `<img class="pjface" src="assets/art/pj-${id}.webp" alt="">`;
    const ch = NX.CHARS && NX.CHARS[id];
    return NX.brand.portrait(ch ? ch.p : {});
  };
})();

/* Insignias pintadas de los 8 rangos (assets/art/rango-1..8.webp) */
NX.brand.rankImg = (lv, cls = 'rankimg') => `<img class="${cls}" src="assets/art/rango-${NX.profile.rankIdx(lv) + 1}.webp" alt="" draggable="false">`;
