'use strict';
/* NEXO · sonido 100 % sintetizado con Web Audio: sin archivos de audio externos ni licencias de terceros.
   Tres buses independientes (música, efectos, ambiente) + música generativa propia de cada mundo. */
(function () {
  let ac = null, master, bus = {}, noiseBuf = null, rev = null;
  const st = { music: 0.55, sfx: 0.75, amb: 0.45, muted: false, snd: 'madera' };

  function ensure() {
    if (ac) { if (ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); return true; } // iPad/iPhone: «interrupted» tras una llamada o al volver a la app
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.connect(ac.destination);
      for (const k of ['music', 'sfx', 'amb']) { bus[k] = ac.createGain(); bus[k].connect(master); }
      const len = ac.sampleRate * 2; noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // reverberación sintética (ruido con caída exponencial)
      rev = ac.createConvolver();
      const rl = ac.sampleRate * 3, rb = ac.createBuffer(2, rl, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const x = rb.getChannelData(c); for (let i = 0; i < rl; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 2.6); }
      rev.buffer = rb; const rg = ac.createGain(); rg.gain.value = 0.32; rev.connect(rg); rg.connect(bus.music);
      apply();
      // iOS solo arranca el audio dentro de un toque: un búfer mudo lo desbloquea del todo
      try { const sb = ac.createBufferSource(); sb.buffer = ac.createBuffer(1, 1, 22050); sb.connect(ac.destination); sb.start(0); } catch (e) {}
      if (ac.state !== 'running') ac.resume().catch(() => {});
      return true;
    } catch (e) { ac = null; return false; }
  }
  // en Safari el audio se puede quedar en pausa (cambiar de app, bloquear la pantalla, una llamada): el siguiente toque lo reanuda
  const wake = () => { if (ac && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); };
  for (const ev of ['touchend', 'click', 'keydown']) window.addEventListener(ev, wake, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  function apply() {
    if (!ac) return;
    const t = ac.currentTime;
    master.gain.setTargetAtTime(st.muted ? 0 : 1, t, 0.05);
    bus.music.gain.setTargetAtTime(st.music * 0.6, t, 0.2);
    bus.sfx.gain.setTargetAtTime(st.sfx, t, 0.05);
    bus.amb.gain.setTargetAtTime(st.amb * 0.55, t, 0.3);
  }
  function noise(t, dur, type, freq, q, gain, dest) {
    const src = ac.createBufferSource(); src.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || bus.sfx);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  }
  function tone(t, freq, dur, type, gain, dest, glide, att = 0.006) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || bus.sfx); o.start(t); o.stop(t + dur + 0.05);
    return g;
  }
  const jitter = () => 1 + (Math.random() - 0.5) * 0.08;

  const SFX = {
    pick() { const t = ac.currentTime; noise(t, 0.05, 'bandpass', 2400 * jitter(), 1.2, 0.18); tone(t, 900 * jitter(), 0.04, 'sine', 0.05); },
    drop() { const t = ac.currentTime; noise(t, 0.09, 'lowpass', 600, 0.7, 0.32); tone(t, 140 * jitter(), 0.09, 'sine', 0.18); },
    rotate() { const t = ac.currentTime; noise(t, 0.12, 'bandpass', 1500, 2, 0.08); },
    snap(n = 1, streak = 1) {
      const t = ac.currentTime, j = jitter() * (1 + Math.min(10, Math.max(0, streak - 1)) * 0.045); // cada unión de la racha suena un poco más aguda
      if (st.snd === 'cristal') { tone(t, 1760 * j, 0.5, 'sine', 0.12); tone(t + 0.02, 2637 * j, 0.45, 'sine', 0.07); if (n > 1) tone(t + 0.06, 3520 * j, 0.4, 'sine', 0.05); }
      else if (st.snd === 'gota') { tone(t, 1400 * j, 0.12, 'sine', 0.14, null, 600 * j); tone(t + 0.07, 2100 * j, 0.1, 'sine', 0.05, null, 900 * j); }
      else if (st.snd === 'koto') { tone(t, 392 * j, 0.6, 'triangle', 0.13); tone(t, 784 * j, 0.35, 'sawtooth', 0.025); noise(t, 0.02, 'bandpass', 3000, 2, 0.15); if (n > 1) tone(t + 0.07, 587 * j, 0.5, 'triangle', 0.08); }
      else if (st.snd === 'campana') { tone(t, 880 * j, 1.1, 'sine', 0.09); tone(t, 2420 * j, 0.6, 'sine', 0.03); tone(t, 1320 * j, 0.8, 'sine', 0.04); }
      else if (st.snd === 'retro') { tone(t, 660 * j, 0.06, 'square', 0.05); tone(t + 0.06, 990 * j, 0.09, 'square', 0.045); if (n > 1) tone(t + 0.12, 1320 * j, 0.1, 'square', 0.04); }
      else if (st.snd === 'suave') { tone(t, 523 * j, 0.25, 'triangle', 0.16); tone(t + 0.05, 784 * j, 0.3, 'triangle', 0.1); }
      else { noise(t, 0.035, 'bandpass', 1900 * j, 3, 0.55); noise(t + 0.045, 0.05, 'bandpass', 1100 * j, 4, 0.4); tone(t + 0.04, 220 * j, 0.12, 'sine', 0.16); }
    },
    chime() { const t = ac.currentTime; tone(t, 1046, 0.35, 'sine', 0.07); tone(t + 0.06, 1568, 0.4, 'sine', 0.05); tone(t + 0.12, 2093, 0.45, 'sine', 0.035); },
    place() { const t = ac.currentTime; tone(t, 392, 0.3, 'sine', 0.1); tone(t + 0.07, 587, 0.35, 'sine', 0.08); },
    complete() { const t = ac.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(t + i * 0.11, f, 1.2, 'sine', 0.11); tone(t + i * 0.11, f * 2, 0.6, 'triangle', 0.025); }); },
    restore() { const t = ac.currentTime; [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => { tone(t + i * 0.16, f, 2.4, 'sine', 0.09); tone(t + i * 0.16, f * 1.5, 1.6, 'triangle', 0.02); }); noise(t, 2.5, 'highpass', 5000, 0.5, 0.05); },
    coin() { const t = ac.currentTime; tone(t, 1318, 0.12, 'square', 0.035); tone(t + 0.08, 1760, 0.25, 'square', 0.035); },
    ui() { const t = ac.currentTime; tone(t, 660, 0.05, 'sine', 0.05); },
    hover() { const t = ac.currentTime; tone(t, 1200, 0.03, 'sine', 0.02); },
    page() { const t = ac.currentTime; noise(t, 0.18, 'bandpass', 3200, 0.8, 0.12); },
    error() { const t = ac.currentTime; tone(t, 220, 0.15, 'triangle', 0.08, null, 160); },
    // supervivencia
    zap() { const t = ac.currentTime; tone(t, 880 * jitter(), 0.08, 'square', 0.04, null, 440); noise(t, 0.06, 'highpass', 3000, 0.7, 0.12); },
    poof(type) { const t = ac.currentTime, f = type === 'bruto' ? 0.6 : type === 'veloz' ? 1.4 : 1; noise(t, 0.28, 'bandpass', 900 * f * jitter(), 1.4, 0.35); tone(t, 620 * f * jitter(), 0.22, 'triangle', 0.08, null, 1400 * f); tone(t + 0.05, 1240 * f, 0.18, 'sine', 0.04); },
    portal() { const t = ac.currentTime; tone(t, 160 * jitter(), 0.5, 'sine', 0.05, null, 420, 0.2); noise(t, 0.45, 'bandpass', 600, 3, 0.05); },
    hurt() { const t = ac.currentTime; tone(t, 110, 0.22, 'sine', 0.22, null, 55); noise(t, 0.12, 'lowpass', 400, 0.7, 0.3); },
    heart() { const t = ac.currentTime; tone(t, 62, 0.14, 'sine', 0.3, null, 48); tone(t + 0.18, 58, 0.16, 'sine', 0.22, null, 44); },
    level() { const t = ac.currentTime; [392, 494, 587, 784].forEach((f, i) => tone(t + i * 0.09, f, 0.7, 'triangle', 0.09)); },
    // sobres
    packShake() { const t = ac.currentTime; noise(t, 0.25, 'bandpass', 900, 1, 0.12); },
    packTear() { const t = ac.currentTime; noise(t, 0.45, 'highpass', 2500, 0.7, 0.35); noise(t + 0.1, 0.3, 'bandpass', 1400, 1.5, 0.2); },
    flip(r = 0) {
      const t = ac.currentTime; noise(t, 0.12, 'bandpass', 2600, 1, 0.12);
      if (r >= 2) [659, 880, 1175].slice(0, r - 1).forEach((f, i) => tone(t + 0.05 + i * 0.07, f, 0.7, 'sine', 0.08));
      if (r >= 4) { [1047, 1319, 1568, 2093].forEach((f, i) => tone(t + 0.25 + i * 0.08, f, 1.6, 'sine', 0.07)); noise(t + 0.2, 1.5, 'highpass', 6000, 0.5, 0.06); }
      if (r === 5) [523, 784, 1047].forEach((f) => tone(t + 0.6, f, 3, 'triangle', 0.05));
    },
    dust() { const t = ac.currentTime; for (let i = 0; i < 6; i++) tone(t + i * 0.03, 2000 + Math.random() * 2000, 0.08, 'sine', 0.025); },
    whoosh() { const t = ac.currentTime; const src = ac.createBufferSource(); src.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.28); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); src.connect(f); f.connect(g); g.connect(bus.sfx); src.start(t); src.stop(t + 0.45); },
    start() { const t = ac.currentTime; SFX.whoosh(); [262, 392, 523, 659, 784].forEach((f, i) => { tone(t + 0.05 + i * 0.06, f, 1.6, 'triangle', 0.07); tone(t + 0.05 + i * 0.06, f * 2, 0.9, 'sine', 0.03); }); noise(t + 0.1, 1.4, 'highpass', 6000, 0.5, 0.05); },
    chat() { const t = ac.currentTime; tone(t, 880, 0.08, 'sine', 0.04); tone(t + 0.06, 1320, 0.1, 'sine', 0.03); },
  };

  /* ---------- música compuesta por mundo ----------
     Todo sintetizado con Web Audio (sin archivos ni licencias). Cada mundo tiene su propia partitura:
     escala, compás, tempo, progresión de acordes, una melodía escrita a mano, un acompañamiento
     (arpegio, bajo, acordes) y una percusión con sus propios instrumentos. Las cinemáticas usan
     arreglos aparte: el tema del mundo en versión orquestal lenta, o los temas del prólogo y del epílogo. */
  const SC = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], phryg: [0, 1, 3, 5, 7, 8, 10], penta: [0, 2, 4, 7, 9], hijaz: [0, 1, 4, 5, 7, 8, 10], whole: [0, 2, 4, 6, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], mixo: [0, 2, 4, 5, 7, 9, 10] };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ----- instrumentos ----- */
  function vca(o, t, a, peak, d) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(o); return g; }
  function osc(type, f, t, end, dest, detune = 0) { const x = ac.createOscillator(); x.type = type; x.frequency.setValueAtTime(f, t); x.detune.value = detune; x.connect(dest); x.start(t); x.stop(end + 0.05); return x; }
  const INS = {
    // cuerda pulsada (arpa, laúd, clave): diente de sierra + triángulo con filtro que se cierra
    pluck(o, t, f, d, v, bright = 7) { const g = vca(o, t, 0.004, v, d); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5; lp.frequency.setValueAtTime(Math.min(16000, f * bright), t); lp.frequency.exponentialRampToValueAtTime(f * 1.1, t + d * 0.6); lp.connect(g); osc('triangle', f, t, t + d, lp); osc('sawtooth', f, t, t + d, lp, 4).connect(lp); },
    harp(o, t, f, d, v) { INS.pluck(o, t, f, Math.max(d, 1.6), v, 5); },
    oud(o, t, f, d, v) { INS.pluck(o, t, f, Math.min(d, 0.9), v, 11); },
    harpsi(o, t, f, d, v) { INS.pluck(o, t, f, Math.min(d, 1.1), v * 0.8, 18); INS.pluck(o, t, f * 2, 0.4, v * 0.25, 18); },
    pizz(o, t, f, d, v) { INS.pluck(o, t, f, 0.35, v, 4); },
    // campana FM (celesta, caja de música, campanas)
    bell(o, t, f, d, v, ratio = 3.5, idx = 1.6) { const g = vca(o, t, 0.003, v, Math.max(d, 1.8)); const c = ac.createOscillator(); c.frequency.value = f; const m = ac.createOscillator(); m.frequency.value = f * ratio; const mg = ac.createGain(); mg.gain.setValueAtTime(f * idx, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 1.2); m.connect(mg); mg.connect(c.frequency); c.connect(g); c.start(t); m.start(t); c.stop(t + d + 2); m.stop(t + d + 2); },
    celesta(o, t, f, d, v) { INS.bell(o, t, f, 1.4, v, 4, 0.9); },
    musicbox(o, t, f, d, v) { INS.bell(o, t, f, 1.0, v, 7.1, 0.7); },
    glass(o, t, f, d, v) { INS.bell(o, t, f, 3.5, v, 2.76, 0.5); },
    toll(o, t, f, d, v) { INS.bell(o, t, f, 5, v, 1.41, 3.2); },
    // láminas
    marimba(o, t, f, d, v) { const g = vca(o, t, 0.002, v, 0.6); osc('sine', f, t, t + 0.7, g); const g2 = vca(o, t, 0.001, v * 0.35, 0.08); osc('sine', f * 4, t, t + 0.12, g2); },
    kalimba(o, t, f, d, v) { const g = vca(o, t, 0.002, v, 0.9); osc('sine', f, t, t + 1, g); const g2 = vca(o, t, 0.001, v * 0.3, 0.05); osc('sine', f * 5.4, t, t + 0.08, g2); },
    // piano suave
    piano(o, t, f, d, v) { const g = vca(o, t, 0.004, v, Math.min(2.6, d + 0.8)); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + 1.5); lp.connect(g); osc('triangle', f, t, t + d + 2.6, lp); osc('sine', f * 2, t, t + d + 2.6, lp, 3); },
    // colchones sostenidos
    pad(o, t, f, d, v, type = 'sawtooth', cut = 1100, att = 0.35) { const g = ac.createGain(); const a = d * att, r = Math.min(1.5, d * 0.4); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + d - 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + r); g.connect(o); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; lp.connect(g); osc(type, f, t, t + d + r, lp, -7); osc(type, f, t, t + d + r, lp, 7); },
    strings(o, t, f, d, v) { INS.pad(o, t, f, d, v * 0.55, 'sawtooth', 1500, 0.4); },
    choir(o, t, f, d, v) { INS.pad(o, t, f, d, v * 0.7, 'triangle', 1800, 0.45); },
    glasspad(o, t, f, d, v) { INS.pad(o, t, f, d, v * 0.9, 'sine', 3000, 0.5); INS.pad(o, t, f * 2, d, v * 0.25, 'sine', 4000, 0.6); },
    organ(o, t, f, d, v) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.08); g.gain.setValueAtTime(v, t + d); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.5); g.connect(o); [[1, 1], [2, 0.5], [3, 0.25], [4, 0.18]].forEach(([h, a]) => { const gg = ac.createGain(); gg.gain.value = a; gg.connect(g); osc('sine', f * h, t, t + d + 0.5, gg); }); },
    synthpad(o, t, f, d, v) { INS.pad(o, t, f, d, v * 0.5, 'sawtooth', 900, 0.15); },
    // voces solistas
    lead(o, t, f, d, v, type = 'sine', vib = 0.006, breath = 0, glide = 0, att = 0.05) {
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setValueAtTime(v * 0.85, t + Math.max(att, d - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.25); g.connect(o);
      const x = ac.createOscillator(); x.type = type; if (glide) { x.frequency.setValueAtTime(f * Math.pow(2, -glide / 12), t); x.frequency.exponentialRampToValueAtTime(f, t + 0.12); } else x.frequency.setValueAtTime(f, t);
      const l = ac.createOscillator(); l.frequency.value = 5.2; const lg = ac.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * vib, t + Math.min(0.5, d)); l.connect(lg); lg.connect(x.frequency);
      let dst = g; if (type !== 'sine') { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, f * 5); lp.connect(g); dst = lp; }
      x.connect(dst); x.start(t); l.start(t); x.stop(t + d + 0.3); l.stop(t + d + 0.3);
      if (breath) noise(t, d * 0.9, 'bandpass', f * 2, 2, breath * v, o);
    },
    flute(o, t, f, d, v) { INS.lead(o, t, f, d, v, 'sine', 0.007, 0.25, 0, 0.07); },
    ney(o, t, f, d, v) { INS.lead(o, t, f, d, v, 'triangle', 0.012, 0.45, 1.2, 0.09); },
    horn(o, t, f, d, v) { INS.lead(o, t, f, d, v * 0.55, 'sawtooth', 0.004, 0, 0, 0.09); },
    violin(o, t, f, d, v) { INS.lead(o, t, f, d, v * 0.45, 'sawtooth', 0.009, 0, 0.4, 0.14); },
    square(o, t, f, d, v) { INS.lead(o, t, f, d, v * 0.35, 'square', 0.003, 0, 0, 0.01); },
    whale(o, t, f, d, v) { INS.lead(o, t, f, d, v, 'sine', 0.018, 0.1, 3, 0.6); },
    vocal(o, t, f, d, v) { INS.lead(o, t, f, d, v * 0.8, 'triangle', 0.01, 0.15, 0.5, 0.2); },
    // bajos
    bass(o, t, f, d, v) { const g = vca(o, t, 0.01, v, d * 0.95); osc('sine', f, t, t + d, g); osc('triangle', f * 2, t, t + d, vca(g, t, 0.01, 0.25, d * 0.5)); },
    synbass(o, t, f, d, v) { const g = vca(o, t, 0.005, v * 0.6, d * 0.9); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6; lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + d * 0.8); lp.connect(g); osc('sawtooth', f, t, t + d, lp); },
    drone(o, t, f, d, v) { INS.pad(o, t, f, d, v, 'sawtooth', 300, 0.3); },
    // percusión
    kick(o, t, v) { const g = vca(o, t, 0.002, v, 0.35); const x = ac.createOscillator(); x.frequency.setValueAtTime(150, t); x.frequency.exponentialRampToValueAtTime(42, t + 0.2); x.connect(g); x.start(t); x.stop(t + 0.4); },
    snare(o, t, v) { noise(t, 0.16, 'highpass', 1800, 0.7, v * 0.8, o); tone(t, 190, 0.08, 'triangle', v * 0.4, o); },
    hat(o, t, v) { noise(t, 0.04, 'highpass', 8000, 0.7, v * 0.5, o); },
    shaker(o, t, v) { noise(t, 0.07, 'bandpass', 6500, 1.5, v * 0.5, o); },
    taiko(o, t, v) { const g = vca(o, t, 0.003, v * 1.3, 0.7); const x = ac.createOscillator(); x.frequency.setValueAtTime(95, t); x.frequency.exponentialRampToValueAtTime(48, t + 0.4); x.connect(g); x.start(t); x.stop(t + 0.8); noise(t, 0.12, 'lowpass', 900, 0.8, v * 0.5, o); },
    doum(o, t, v) { const g = vca(o, t, 0.002, v, 0.4); const x = ac.createOscillator(); x.frequency.setValueAtTime(120, t); x.frequency.exponentialRampToValueAtTime(80, t + 0.25); x.connect(g); x.start(t); x.stop(t + 0.5); },
    tek(o, t, v) { noise(t, 0.05, 'bandpass', 3200, 2.5, v * 0.7, o); },
    tick(o, t, v) { noise(t, 0.02, 'bandpass', 4200, 6, v * 0.9, o); },
    tock(o, t, v) { noise(t, 0.03, 'bandpass', 1500, 6, v * 0.9, o); },
    heart(o, t, v) { INS.kick(o, t, v * 0.8); INS.kick(o, t + 0.18, v * 0.5); },
    timp(o, t, v, f = 65) { const g = vca(o, t, 0.01, v, 1.6); osc('sine', f, t, t + 1.8, g); noise(t, 0.3, 'lowpass', 400, 0.8, v * 0.4, o); },
    drop(o, t, v) { const f = 900 + Math.random() * 1400; tone(t, f, 0.18, 'sine', v * 0.5, o, f * 1.6); },
  };

  /* ----- partituras ----- (mel: [grado de la escala o null = silencio, duración en semicorcheas]) */
  const THEMES = {
    menu: { root: 50, sc: 'dorian', bpm: 66, prog: [0, 5, 3, 4], pad: ['choir', 0.05], arp: ['harp', 0.06, 2, [0, 1, 2, 3, 2, 1, 2, 1], 1], bass: ['bass', 0.08, 'x.......x.......'],
      mel: ['flute', 0.07, 1, [[0, 4], [4, 4], [3, 2], [4, 2], [5, 4], [4, 8], [2, 8], [3, 4], [4, 2], [5, 2], [7, 8], [6, 12], [null, 4]]] },
    santuario: { root: 50, sc: 'dorian', bpm: 68, prog: [0, 3, 5, 4], pad: ['choir', 0.045], arp: ['harp', 0.07, 2, [0, 2, 1, 3, 2, 1, 0, 2], 1], bass: ['bass', 0.07, 'x.......x.......'],
      mel: ['flute', 0.075, 1, [[4, 4], [5, 2], [4, 2], [2, 8], [3, 4], [4, 4], [5, 8], [7, 6], [6, 2], [4, 8], [5, 4], [4, 4], [1, 8]]], sparkle: ['celesta', 0.025, 0.3] },
    frostheim: { root: 52, sc: 'lydian', bpm: 58, prog: [0, 1, 4, 0], pad: ['glasspad', 0.05], arp: ['celesta', 0.045, 4, [0, 2, 1, 3], 2],
      mel: ['glass', 0.06, 1, [[7, 8], [6, 4], [4, 4], [8, 8], [7, 8], [4, 4], [6, 4], [7, 8], [3, 12], [null, 4]]], sparkle: ['glass', 0.02, 0.5] },
    nocturnia: { root: 45, sc: 'harm', bpm: 84, beats: 3, prog: [0, 3, 4, 0], pad: ['organ', 0.03], waltz: ['harpsi', 0.05], bass: ['bass', 0.09, 'x...........'],
      mel: ['violin', 0.09, 1, [[4, 6], [5, 2], [4, 4], [3, 8], [2, 4], [1, 6], [2, 2], [4, 4], [0, 12]]], toll: ['toll', 0.05, 4] },
    akharet: { root: 50, sc: 'hijaz', bpm: 92, prog: [0, 1, 0, 6], drone: 0.03, arp: ['oud', 0.08, 2, [0, 0, 1, 0, 2, 1, 0, 1], 0],
      mel: ['ney', 0.08, 1, [[4, 2], [5, 2], [4, 2], [2, 2], [1, 8], [2, 4], [4, 4], [5, 6], [4, 2], [7, 4], [5, 2], [4, 2], [2, 4], [1, 4], [0, 16]]],
      drums: { doum: 'x.....x...x.....', tek: '...x.x...x.x..xx' } },
    sylvaria: { root: 55, sc: 'penta', bpm: 100, prog: [0, 3, 1, 4], pad: ['choir', 0.03], arp: ['kalimba', 0.07, 2, [0, 1, 2, 1, 3, 2, 1, 2], 1], bass: ['bass', 0.06, 'x.....x...x.....'],
      mel: ['flute', 0.07, 2, [[5, 2], [6, 2], [7, 4], [6, 2], [5, 2], [3, 4], [4, 4], [5, 4], [3, 8], [5, 2], [6, 2], [7, 4], [8, 4], [7, 4], [6, 4], [5, 4], [5, 8]]],
      drums: { shaker: 'x.xxx.xxx.xxx.xx' }, birds: true },
    neon: { root: 45, sc: 'minor', bpm: 112, prog: [0, 5, 2, 6], pad: ['synthpad', 0.05], arp: ['square', 0.05, 1, [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 2, 3], 1], bass: ['synbass', 0.1, 'x.x.x.x.x.x.x.x.'],
      mel: ['square', 0.09, 1, [[7, 3], [7, 3], [6, 2], [4, 4], [2, 4], [5, 3], [5, 3], [4, 2], [2, 8], [4, 3], [4, 3], [2, 2], [1, 4], [2, 4], [0, 16]]],
      drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xx' } },
    abismo: { root: 41, sc: 'dorian', bpm: 48, prog: [0, 4, 3, 0], pad: ['glasspad', 0.05], bass: ['drone', 0.04, 'x...............'],
      mel: ['whale', 0.07, 1, [[4, 16], [null, 8], [2, 8], [5, 16], [1, 12], [null, 4]]], drops: 0.6 },
    eldoria: { root: 48, sc: 'mixo', bpm: 96, prog: [0, 6, 3, 4], pad: ['strings', 0.06], arp: ['pizz', 0.06, 2, [0, 2, 1, 2, 0, 2, 1, 2], 0], bass: ['bass', 0.09, 'x.....x.x.......'],
      mel: ['horn', 0.1, 0, [[0, 4], [4, 6], [3, 2], [4, 4], [6, 8], [4, 8], [3, 4], [4, 2], [3, 2], [2, 4], [1, 4], [0, 12], [null, 4]]],
      drums: { taiko: 'x.....x.x...x...', snare: '..............xx' } },
    cronopolis: { root: 50, sc: 'major', bpm: 108, prog: [0, 4, 5, 3], arp: ['marimba', 0.06, 2, [0, 2, 1, 2, 0, 2, 1, 3], 0], bass: ['pizz', 0.08, 'x...x...x...x...', -1],
      mel: ['musicbox', 0.06, 1, [[0, 2], [2, 2], [4, 2], [7, 2], [4, 2], [2, 2], [4, 4], [1, 2], [4, 2], [6, 2], [8, 2], [6, 2], [4, 2], [6, 4], [2, 2], [4, 2], [5, 2], [9, 2], [7, 2], [5, 2], [4, 4], [3, 2], [5, 2], [7, 2], [5, 2], [4, 8]]],
      drums: { tick: 'x...x...x...x...', tock: '..x...x...x...x.' } },
    galeria: { root: 53, sc: 'major', bpm: 70, prog: [0, 3, 4, 0], alberti: ['piano', 0.05], bass: ['bass', 0.05, 'x...............'],
      mel: ['piano', 0.085, 1, [[4, 4], [4, 2], [5, 2], [6, 4], [4, 4], [3, 4], [3, 2], [4, 2], [5, 8], [4, 4], [3, 4], [2, 4], [1, 4], [0, 16]]] },
    cosmos: { root: 48, sc: 'whole', bpm: 50, prog: [0, 2, 1, 3], pad: ['glasspad', 0.05], arp: ['bell', 0.03, 1, [0, 2, 1, 3, 2, 0, 3, 1, 0, 2, 1, 3, 2, 0, 3, 1], 2, 0.45],
      mel: ['vocal', 0.06, 1, [[5, 6], [4, 2], [3, 8], [6, 16], [4, 6], [3, 2], [1, 8], [2, 16]]], sparkle: ['bell', 0.02, 0.7] },
    vacio: { root: 44, sc: 'phryg', bpm: 60, prog: [0, 1, 5, 0], pad: ['synthpad', 0.045], bass: ['drone', 0.05, 'x...............'], cluster: true,
      mel: ['violin', 0.08, 0, [[0, 4], [1, 4], [0, 8], [null, 16], [5, 4], [4, 4], [1, 8], [null, 16]]], drums: { heart: 'x.......x.......' }, toll: ['toll', 0.04, 2] },
    // cinemáticas de la historia
    prologo: { root: 50, sc: 'minor', bpm: 60, prog: [0, 5, 3, 4], pad: ['strings', 0.075], bass: ['drone', 0.05, 'x...............'], timp: 2, choir: 0.04,
      mel: ['violin', 0.1, 0, [[0, 4], [4, 4], [3, 2], [4, 2], [5, 4], [4, 8], [2, 8], [3, 4], [4, 2], [5, 2], [7, 8], [6, 12], [null, 4]], true] },
    epilogo: { root: 50, sc: 'major', bpm: 70, prog: [0, 4, 5, 3], pad: ['strings', 0.075], arp: ['harp', 0.06, 2, [0, 1, 2, 3, 2, 1, 2, 1], 1], bass: ['bass', 0.08, 'x.......x.......'], timp: 4, choir: 0.045,
      mel: ['horn', 0.11, 0, [[0, 4], [4, 4], [3, 2], [4, 2], [5, 4], [4, 8], [2, 8], [3, 4], [4, 2], [5, 2], [7, 8], [7, 12], [null, 4]], true], sparkle: ['celesta', 0.025, 0.6] },
    navidad: { root: 55, sc: 'major', bpm: 96, prog: [0, 3, 4, 0], pad: ['choir', 0.035], arp: ['musicbox', 0.05, 2, [0, 1, 2, 1, 0, 1, 2, 1], 1], bass: ['pizz', 0.08, 'x...x...x...x...', -1],
      mel: ['celesta', 0.07, 1, [[2, 2], [2, 2], [2, 4], [2, 2], [2, 2], [2, 4], [2, 2], [4, 2], [0, 3], [1, 1], [2, 8], [3, 2], [3, 2], [3, 3], [3, 1], [3, 2], [2, 2], [2, 2], [2, 2]]], drums: { shaker: 'x.x.x.x.x.x.x.x.' } },
    // Festival de los Faroles: pentatónica, flauta y campanillas, tambor suave
    faroles: { root: 57, sc: 'penta', bpm: 84, prog: [0, 3, 4, 0], pad: ['strings', 0.04], arp: ['harp', 0.05, 2, [0, 2, 1, 3, 2, 1, 2, 0], 1], bass: ['pizz', 0.07, 'x.......x...x...', -1],
      mel: ['flute', 0.075, 1, [[0, 4], [2, 2], [3, 2], [4, 6], [3, 2], [2, 4], [0, 4], [4, 4], [5, 2], [4, 2], [3, 8], [null, 8]]], sparkle: ['celesta', 0.025, 0.5], drums: { heart: 'x.......x.......' } },
    halloween: { root: 45, sc: 'harm', bpm: 88, beats: 3, prog: [0, 5, 4, 0], pad: ['organ', 0.03], waltz: ['harpsi', 0.05], bass: ['bass', 0.08, 'x...........'],
      mel: ['violin', 0.08, 1, [[0, 4], [2, 4], [3, 4], [4, 8], [3, 4], [6, 6], [5, 2], [4, 4], [0, 12]]], toll: ['toll', 0.05, 4] },
    verano: { root: 53, sc: 'mixo', bpm: 104, prog: [0, 4, 6, 3], arp: ['marimba', 0.07, 2, [0, 2, 1, 2, 0, 2, 1, 2], 1], bass: ['bass', 0.08, 'x..x..x...x..x..'],
      mel: ['flute', 0.07, 1, [[4, 3], [5, 3], [4, 2], [2, 8], [4, 3], [5, 3], [7, 2], [6, 8], [4, 3], [2, 3], [1, 2], [2, 8], [0, 16]]], drums: { shaker: 'x.xxx.xxx.xxx.xx', kick: 'x.......x.......' } },
  };
  // Igualación de volumen medida renderizando cada tema (RMS): así ningún mundo suena más fuerte que otro.
  const VOL = { menu: 0.54, frostheim: 0.42, nocturnia: 0.61, akharet: 0.65, sylvaria: 0.63, abismo: 0.41, eldoria: 0.46, cronopolis: 0.92, galeria: 1.13, cosmos: 0.41, vacio: 0.69, prologo: 0.45, epilogo: 0.4, navidad: 0.62, halloween: 0.62, verano: 0.63, santuario: 0.61, neon: 0.61 };
  // Versión de cinemática de cada mundo: el mismo tema, más lento, sin percusión, con cuerdas, coro y timbales.
  function cineTheme(id) {
    const B = THEMES[id] || THEMES.menu;
    return { ...B, bpm: Math.round(B.bpm * 0.8), drums: null, birds: false, timp: 2, choir: 0.035, pad: ['strings', 0.065], mel: B.mel && [B.mel[0] === 'square' ? 'violin' : B.mel[0], B.mel[1], B.mel[2], B.mel[3], true] };
  }

  let mus = null;
  function startMusic(id) {
    if (mus && mus.id === id) return;
    stopMusic();
    if (!ensure()) return;
    const T = id.startsWith('cine:') ? cineTheme(id.slice(5)) : THEMES[id] || THEMES.menu, gain = (VOL[id] || (id.startsWith('cine:') ? 0.45 : 0.6));
    const sc = SC[T.sc] || SC.major, r = NX.rng(NX.hash('mus' + id)), beats = T.beats || 4, spb = beats * 4;
    const out = ac.createGain(); out.gain.setValueAtTime(0.0001, ac.currentTime); out.gain.linearRampToValueAtTime(gain, ac.currentTime + 3);
    out.connect(bus.music); const send = ac.createGain(); send.gain.value = 0.7; out.connect(send); send.connect(rev);
    const step = 60 / T.bpm / 4, barT = step * spb;
    const deg = (d, oct = 0) => { const n = sc.length, o = Math.floor(d / n); return T.root + sc[((d % n) + n) % n] + 12 * (o + oct); };
    const play = (name, t, midi, durSteps, v) => INS[name](out, t, mtof(midi), durSteps * step, v);
    // melodía: posiciones absolutas
    const mel = T.mel ? T.mel[3] : [], melTot = mel.reduce((a, n) => a + n[1], 0), melBars = Math.max(1, Math.round(melTot / spb));
    const melAt = []; { let p = 0; for (const n of mel) { melAt.push([p, n[0], n[1]]); p += n[1]; } }
    let next = ac.currentTime + 0.15, bar = 0;
    const m = (mus = { id, out, timer: 0 });
    function schedBar(t) {
      const d = T.prog[bar % T.prog.length], ch = [deg(d), deg(d + 2), deg(d + 4), deg(d + 6)];
      if (T.pad) for (const n of ch.slice(0, 3)) INS[T.pad[0]](out, t, mtof(n), barT, T.pad[1]);
      if (T.cluster) INS.synthpad(out, t, mtof(ch[0] + 1), barT, 0.02);
      if (T.choir) for (const n of ch.slice(0, 3)) INS.choir(out, t, mtof(n + 12), barT, T.choir);
      if (T.drone) INS.drone(out, t, mtof(T.root - 12), barT, T.drone);
      if (T.bass) { const [ins, v, pat, oct = -1] = T.bass; for (let i = 0; i < spb; i++) if (pat[i] === 'x') play(ins, t + i * step, ch[0] + 12 * oct, ins === 'drone' ? spb : 4, v); }
      if (T.arp) { const [ins, v, st, seq, oct, p = 1] = T.arp; for (let i = 0, k = 0; i < spb; i += st, k++) if (r() < p) play(ins, t + i * step, ch[seq[k % seq.length]] + 12 * oct, st * 1.5, v * (k % 4 === 0 ? 1 : 0.8)); }
      if (T.waltz) { for (const b of [1, 2]) for (const n of ch.slice(1, 3)) play(T.waltz[0], t + b * 4 * step, n, 3, T.waltz[1]); }
      if (T.alberti) { const seq = [0, 2, 1, 2]; for (let i = 0; i < spb; i += 2) play(T.alberti[0], t + i * step, ch[seq[(i / 2) % 4]], 2, T.alberti[1]); }
      if (T.mel) {
        const cyc = Math.floor(bar / melBars), pos = (bar % melBars) * spb, always = T.mel[4];
        if (always || cyc % 2 === 1 || melBars === 1 && bar % 2 === 1) for (const [p, n, len] of melAt) if (n != null && p >= pos && p < pos + spb) play(T.mel[0], t + (p - pos) * step, deg(n, T.mel[2]), len, T.mel[1] * (0.9 + r() * 0.2));
      }
      if (T.drums && bar >= T.prog.length / 2) for (const k in T.drums) { const pat = T.drums[k]; for (let i = 0; i < spb; i++) if (pat[i % pat.length] === 'x') INS[k](out, t + i * step, 0.16); }
      if (T.timp && bar % T.timp === 0) { INS.timp(out, t, 0.12, mtof(deg(d, -2))); if (bar % (T.timp * 2) === T.timp) for (let i = 0; i < 6; i++) INS.timp(out, t + barT - 0.5 + i * 0.07, 0.03 + i * 0.012, mtof(deg(d + 4, -2))); }
      if (T.toll && bar % T.toll[2] === 0) INS[T.toll[0]](out, t, mtof(deg(0, 1)), 5, T.toll[1]);
      if (T.sparkle && r() < T.sparkle[2]) for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) play(T.sparkle[0], t + (Math.floor(r() * spb)) * step, deg(Math.floor(r() * 7), 2), 4, T.sparkle[1]);
      if (T.drops) for (let i = 0; i < 3; i++) if (r() < T.drops) INS.drop(out, t + r() * barT, 0.05);
      if (T.birds && r() < 0.5) { const f = 2600 + r() * 1400, s = t + r() * barT; for (let k = 0; k < 3; k++) tone(s + k * 0.09, f, 0.07, 'sine', 0.02, out, f * 1.25); }
      bar++;
    }
    const loop = () => { if (mus !== m) return; while (next < ac.currentTime + 1.2) { schedBar(next); next += barT; } m.timer = setTimeout(loop, 300); };
    loop();
  }
  function stopMusic() {
    if (!mus || !ac) { mus = null; return; }
    const m = mus; mus = null; clearTimeout(m.timer);
    m.out.gain.cancelScheduledValues(ac.currentTime); m.out.gain.setTargetAtTime(0.0001, ac.currentTime, 0.5);
    setTimeout(() => { try { m.out.disconnect(); } catch (e) {} }, 4000);
  }

  /* ---------- ambientes ---------- */
  const AMB = {
    lluvia: { noise: ['lowpass', 1800, 0.22] }, viento: { noise: ['bandpass', 500, 0.16], lfo: 0.08 }, bosque: { noise: ['lowpass', 900, 0.1], birds: true },
    agua: { noise: ['lowpass', 500, 0.2], lfo: 0.15 }, ciudad: { noise: ['lowpass', 300, 0.18], hum: 60 }, espacio: { drone: [55, 82.5], noise: ['lowpass', 200, 0.05] },
    vacio: { drone: [46, 69.3], noise: ['bandpass', 300, 0.06], lfo: 0.05 }, fuego: { noise: ['bandpass', 1200, 0.1], crackle: true }, reloj: { noise: ['lowpass', 400, 0.06], tick: true },
    museo: { noise: ['lowpass', 260, 0.05], drone: [110] }, santuario: { noise: ['lowpass', 700, 0.07], drone: [73.4, 110], lfo: 0.06 },
  };
  let amb = null;
  function startAmbient(kind) {
    if (amb && amb.kind === kind) return;
    stopAmbient();
    if (!ensure()) return;
    const A = AMB[kind] || AMB.lluvia, t = ac.currentTime, nodes = [];
    const out = ac.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(1, t + 3); out.connect(bus.amb);
    if (A.noise) {
      const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = ac.createBiquadFilter(); f.type = A.noise[0]; f.frequency.value = A.noise[1];
      const g = ac.createGain(); g.gain.value = A.noise[2];
      if (A.lfo) { const l = ac.createOscillator(); l.frequency.value = A.lfo; const lg = ac.createGain(); lg.gain.value = A.noise[2] * 0.6; l.connect(lg); lg.connect(g.gain); l.start(); nodes.push(l); }
      src.connect(f); f.connect(g); g.connect(out); src.start(); nodes.push(src);
    }
    for (const f of A.drone || []) { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = ac.createGain(); g.gain.value = 0.05; o.connect(g); g.connect(out); o.start(); nodes.push(o); }
    if (A.hum) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = A.hum; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180; const g = ac.createGain(); g.gain.value = 0.02; o.connect(f); f.connect(g); g.connect(out); o.start(); nodes.push(o); }
    const iv = setInterval(() => {
      if (!ac || !amb) return; const t2 = ac.currentTime;
      if (A.birds && Math.random() < 0.5) { const f = 2400 + Math.random() * 1600; for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) tone(t2 + k * 0.09, f, 0.07, 'sine', 0.03, out, f * 1.3); }
      if (A.crackle) for (let k = 0; k < 4; k++) if (Math.random() < 0.6) noise(t2 + Math.random() * 1.5, 0.02, 'highpass', 3000, 1, 0.12, out);
      if (A.tick) { noise(t2, 0.02, 'bandpass', 3500, 4, 0.12, out); noise(t2 + 0.9, 0.02, 'bandpass', 2600, 4, 0.1, out); }
    }, 1800);
    amb = { kind, out, nodes, iv };
  }
  function stopAmbient() {
    if (!amb || !ac) { amb = null; return; }
    const a = amb; amb = null; clearInterval(a.iv);
    a.out.gain.setTargetAtTime(0, ac.currentTime, 0.5);
    setTimeout(() => { a.nodes.forEach((n) => { try { n.stop(); } catch (e) {} }); try { a.out.disconnect(); } catch (e) {} }, 2500);
  }

  NX.audio = {
    THEMES, AMB,
    unlock: ensure,
    play(name, arg, arg2) { if (st.muted || !SFX[name] || !ensure()) return; try { SFX[name](arg, arg2); } catch (e) {} },
    set(opts) { Object.assign(st, opts); apply(); },
    get: () => ({ ...st }),
    music(id) { if (!id || id === 'off') stopMusic(); else startMusic(id); },
    ambient(kind) { if (!kind || kind === 'off') stopAmbient(); else startAmbient(kind); },
    current: () => ({ music: mus && mus.id, amb: amb && amb.kind }),
    state: () => (ac ? ac.state : 'none'),
  };
})();
