'use strict';
/* NEXO · sonido 100 % sintetizado con Web Audio: sin archivos de audio externos ni licencias de terceros.
   Tres buses independientes (música, efectos, ambiente) + música generativa propia de cada mundo. */
(function () {
  let ac = null, master, bus = {}, noiseBuf = null, rev = null;
  const st = { music: 0.55, sfx: 0.75, amb: 0.45, muted: false, snd: 'madera' };

  function ensure() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return true; }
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
      return true;
    } catch (e) { ac = null; return false; }
  }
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
    snap(n = 1) {
      const t = ac.currentTime, j = jitter();
      if (st.snd === 'cristal') { tone(t, 1760 * j, 0.5, 'sine', 0.12); tone(t + 0.02, 2637 * j, 0.45, 'sine', 0.07); if (n > 1) tone(t + 0.06, 3520 * j, 0.4, 'sine', 0.05); }
      else if (st.snd === 'suave') { tone(t, 523 * j, 0.25, 'triangle', 0.16); tone(t + 0.05, 784 * j, 0.3, 'triangle', 0.1); }
      else { noise(t, 0.035, 'bandpass', 1900 * j, 3, 0.55); noise(t + 0.045, 0.05, 'bandpass', 1100 * j, 4, 0.4); tone(t + 0.04, 220 * j, 0.12, 'sine', 0.16); }
    },
    place() { const t = ac.currentTime; tone(t, 392, 0.3, 'sine', 0.1); tone(t + 0.07, 587, 0.35, 'sine', 0.08); },
    complete() { const t = ac.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(t + i * 0.11, f, 1.2, 'sine', 0.11); tone(t + i * 0.11, f * 2, 0.6, 'triangle', 0.025); }); },
    restore() { const t = ac.currentTime; [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => { tone(t + i * 0.16, f, 2.4, 'sine', 0.09); tone(t + i * 0.16, f * 1.5, 1.6, 'triangle', 0.02); }); noise(t, 2.5, 'highpass', 5000, 0.5, 0.05); },
    coin() { const t = ac.currentTime; tone(t, 1318, 0.12, 'square', 0.035); tone(t + 0.08, 1760, 0.25, 'square', 0.035); },
    ui() { const t = ac.currentTime; tone(t, 660, 0.05, 'sine', 0.05); },
    hover() { const t = ac.currentTime; tone(t, 1200, 0.03, 'sine', 0.02); },
    page() { const t = ac.currentTime; noise(t, 0.18, 'bandpass', 3200, 0.8, 0.12); },
    error() { const t = ac.currentTime; tone(t, 220, 0.15, 'triangle', 0.08, null, 160); },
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

  /* ---------- música generativa por mundo ----------
     Cada tema define escala, tónica, tempo y timbres. Un planificador con anticipación encadena
     acordes (pad), un arpegio y un bajo; las variaciones salen de un generador con semilla. */
  const SC = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], phryg: [0, 1, 3, 5, 7, 8, 10], penta: [0, 2, 4, 7, 9], hira: [0, 2, 3, 7, 8], whole: [0, 2, 4, 6, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10], harm: [0, 2, 3, 5, 7, 8, 11] };
  const THEMES = {
    menu: { root: 50, sc: 'dorian', bpm: 64, prog: [0, 5, 3, 4], pad: 'sine', arp: 'triangle', arpP: 0.55, bass: true, bell: 0.2 },
    santuario: { root: 50, sc: 'dorian', bpm: 66, prog: [0, 3, 5, 4], pad: 'sine', arp: 'triangle', arpP: 0.6, bass: true, bell: 0.25 },
    frostheim: { root: 52, sc: 'lydian', bpm: 58, prog: [0, 1, 4, 0], pad: 'sine', arp: 'sine', arpP: 0.5, bass: false, bell: 0.5 },
    nocturnia: { root: 45, sc: 'harm', bpm: 56, prog: [0, 5, 3, 4], pad: 'sawtooth', arp: 'triangle', arpP: 0.35, bass: true, bell: 0.15, dark: true },
    akharet: { root: 50, sc: 'phryg', bpm: 76, prog: [0, 1, 0, 6], pad: 'triangle', arp: 'triangle', arpP: 0.65, bass: true, bell: 0.1 },
    sylvaria: { root: 55, sc: 'penta', bpm: 72, prog: [0, 3, 1, 4], pad: 'sine', arp: 'sine', arpP: 0.7, bass: false, bell: 0.35 },
    neon: { root: 45, sc: 'minor', bpm: 96, prog: [0, 5, 2, 6], pad: 'sawtooth', arp: 'square', arpP: 0.85, bass: true, bell: 0, pulse: true },
    abismo: { root: 41, sc: 'dorian', bpm: 50, prog: [0, 4, 3, 0], pad: 'sine', arp: 'sine', arpP: 0.3, bass: true, bell: 0.2, dark: true },
    eldoria: { root: 48, sc: 'mixo', bpm: 80, prog: [0, 6, 3, 4], pad: 'triangle', arp: 'triangle', arpP: 0.6, bass: true, bell: 0.15 },
    cronopolis: { root: 50, sc: 'major', bpm: 84, prog: [0, 4, 5, 3], pad: 'triangle', arp: 'square', arpP: 0.75, bass: true, bell: 0.3, tick: true },
    galeria: { root: 53, sc: 'major', bpm: 62, prog: [0, 3, 1, 4], pad: 'sine', arp: 'triangle', arpP: 0.5, bass: true, bell: 0.3 },
    cosmos: { root: 48, sc: 'whole', bpm: 54, prog: [0, 2, 1, 3], pad: 'sine', arp: 'sine', arpP: 0.45, bass: false, bell: 0.45 },
    vacio: { root: 44, sc: 'phryg', bpm: 52, prog: [0, 1, 5, 0], pad: 'sawtooth', arp: 'sine', arpP: 0.3, bass: true, bell: 0.25, dark: true },
    navidad: { root: 55, sc: 'major', bpm: 92, prog: [0, 3, 4, 0], pad: 'sine', arp: 'triangle', arpP: 0.8, bass: true, bell: 0.7 },
    halloween: { root: 45, sc: 'harm', bpm: 88, prog: [0, 5, 6, 4], pad: 'sawtooth', arp: 'square', arpP: 0.6, bass: true, bell: 0.1 },
    verano: { root: 53, sc: 'mixo', bpm: 100, prog: [0, 4, 6, 3], pad: 'triangle', arp: 'triangle', arpP: 0.8, bass: true, bell: 0.2 },
  };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  let mus = null;
  function startMusic(id) {
    if (mus && mus.id === id) return;
    stopMusic();
    if (!ensure()) return;
    const T = THEMES[id] || THEMES.menu, sc = SC[T.sc], r = NX.rng(NX.hash('mus' + id));
    const out = ac.createGain(); out.gain.setValueAtTime(0, ac.currentTime); out.gain.linearRampToValueAtTime(1, ac.currentTime + 4);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = T.dark ? 1400 : 2600;
    out.connect(lp); lp.connect(bus.music); lp.connect(rev);
    const beat = 60 / T.bpm, bar = beat * 4;
    const deg = (d, oct = 0) => { const n = sc.length, o = Math.floor(d / n); return T.root + sc[((d % n) + n) % n] + 12 * (o + oct); };
    let next = ac.currentTime + 0.2, chord = 0;
    const m = (mus = { id, out, timer: 0 });
    function schedBar(t) {
      const d = T.prog[chord % T.prog.length]; chord++;
      const notes = [deg(d), deg(d + 2), deg(d + 4), deg(d + 6, 0)];
      // pad
      for (const n of notes.slice(0, 3)) { const g = tone(t, mtof(n), bar * 1.05, T.pad, T.pad === 'sawtooth' ? 0.012 : 0.03, out, null, bar * 0.35); }
      // bajo
      if (T.bass) { tone(t, mtof(deg(d, -1)), bar * 0.9, 'sine', 0.07, out, null, 0.05); if (T.pulse) for (let i = 1; i < 4; i++) tone(t + i * beat, mtof(deg(d, -1)), beat * 0.5, 'sine', 0.045, out); }
      // arpegio
      for (let i = 0; i < 8; i++) {
        if (r() > T.arpP) continue;
        const n = notes[Math.floor(r() * notes.length)] + 12 + (r() < 0.2 ? 12 : 0);
        tone(t + i * beat * 0.5, mtof(n), beat * 1.4, T.arp, T.arp === 'square' ? 0.012 : 0.035, out);
      }
      // campanas
      if (r() < T.bell) { const n = deg(d + Math.floor(r() * 5), 2); tone(t + beat * Math.floor(r() * 4), mtof(n), 3, 'sine', 0.03, out); tone(t + beat * 2, mtof(n) * 2.01, 2, 'sine', 0.008, out); }
      if (T.tick) for (let i = 0; i < 4; i++) noise(t + i * beat, 0.03, 'highpass', 6000, 1, 0.03, out);
    }
    const loop = () => { if (mus !== m) return; while (next < ac.currentTime + 1.5) { schedBar(next); next += bar; } m.timer = setTimeout(loop, 400); };
    loop();
  }
  function stopMusic() {
    if (!mus || !ac) { mus = null; return; }
    const m = mus; mus = null; clearTimeout(m.timer);
    m.out.gain.setTargetAtTime(0, ac.currentTime, 0.6);
    setTimeout(() => { try { m.out.disconnect(); } catch (e) {} }, 3500);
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
    play(name, arg) { if (st.muted || !SFX[name] || !ensure()) return; try { SFX[name](arg); } catch (e) {} },
    set(opts) { Object.assign(st, opts); apply(); },
    get: () => ({ ...st }),
    music(id) { if (!id || id === 'off') stopMusic(); else startMusic(id); },
    ambient(kind) { if (!kind || kind === 'off') stopAmbient(); else startAmbient(kind); },
    current: () => ({ music: mus && mus.id, amb: amb && amb.kind }),
    state: () => (ac ? ac.state : 'none'),
  };
})();
