/*
 * Hero sound effects, synthesised with Web Audio (no audio files to load or license).
 * Nothing plays until the visitor turns sound on: the AudioContext is created inside that click.
 */
export function createSfx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(ctx.destination);

  const noise = (() => {
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  })();

  const env = (g, t, peak, attack, decay) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  };
  const burst = (t, { type = 'lowpass', freq = 800, q = 0.7, peak = 0.3, attack = 0.005, decay = 0.08, sweepTo } = {}) => {
    const src = ctx.createBufferSource(); src.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + attack + decay);
    const g = ctx.createGain(); env(g, t, peak, attack, decay);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random() * 0.5); src.stop(t + attack + decay + 0.05);
  };
  const tone = (t, { type = 'sine', from, to = from, peak = 0.3, attack = 0.005, decay = 0.3, lp } = {}) => {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(from, t);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
    const g = ctx.createGain(); env(g, t, peak, attack, decay);
    let node = o;
    if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; node = o.connect(f); }
    node.connect(g).connect(master);
    o.start(t); o.stop(t + attack + decay + 0.05);
  };
  const now = () => ctx.currentTime + 0.01;

  // A looping sizzle (bright filtered noise plus random crackles) whose level follows the scroll.
  const sizzleSrc = ctx.createBufferSource(); sizzleSrc.buffer = noise; sizzleSrc.loop = true;
  const sizzleHp = ctx.createBiquadFilter(); sizzleHp.type = 'highpass'; sizzleHp.frequency.value = 1400;
  const sizzleBp = ctx.createBiquadFilter(); sizzleBp.type = 'bandpass'; sizzleBp.frequency.value = 4200; sizzleBp.Q.value = 0.6;
  const sizzleGain = ctx.createGain(); sizzleGain.gain.value = 0;
  sizzleSrc.connect(sizzleHp).connect(sizzleBp).connect(sizzleGain).connect(master);
  sizzleSrc.start();
  let sizzleLevel = 0;
  const crackle = setInterval(() => {
    if (sizzleLevel > 0.05 && Math.random() < sizzleLevel * 0.6) burst(now(), { type: 'highpass', freq: 2500 + Math.random() * 3000, peak: 0.05 + Math.random() * 0.08 * sizzleLevel, attack: 0.001, decay: 0.015 + Math.random() * 0.02 });
  }, 55);

  return {
    resume: () => ctx.resume(),
    close: () => { clearInterval(crackle); ctx.close(); },
    // 0 = silent, 1 = a full pan of oil
    sizzle(level) { sizzleLevel = level; sizzleGain.gain.setTargetAtTime(level * 0.11, ctx.currentTime, 0.15); },
    // knife through a raw banana onto a wooden board
    chop() { const t = now(); burst(t, { type: 'bandpass', freq: 2600, q: 1.5, peak: 0.12, attack: 0.002, decay: 0.03 }); tone(t + 0.02, { from: 180, to: 90, peak: 0.25, decay: 0.07 }); },
    // a slice landing in hot oil
    plip() { const t = now(); tone(t, { from: 900, to: 420, peak: 0.06, decay: 0.08 }); burst(t, { type: 'highpass', freq: 3000, peak: 0.12, attack: 0.002, decay: 0.25 }); },
    // steel ladle against brass
    clink() { const t = now(); [2100, 3170, 4460].forEach((f, i) => tone(t, { from: f, peak: 0.07 / (i + 1), decay: 0.5 - i * 0.1 })); },
    // salt from the spoon, a soft rattle
    shake() { let t = now(); for (let i = 0; i < 7; i++) { burst(t, { type: 'highpass', freq: 5000, peak: 0.05, attack: 0.002, decay: 0.03 }); t += 0.04 + Math.random() * 0.03; } },
    // the scale reaching 250 g
    beep() { const t = now(); tone(t, { type: 'square', from: 1760, peak: 0.05, decay: 0.12, lp: 3000 }); },
    // the heat sealer clamping, with a short hiss
    press() { const t = now(); tone(t, { from: 110, to: 60, peak: 0.35, decay: 0.15 }); burst(t + 0.05, { type: 'highpass', freq: 2500, peak: 0.1, attack: 0.05, decay: 0.4 }); },
    // the rubber stamp
    stamp() { const t = now(); tone(t, { from: 160, to: 70, peak: 0.4, decay: 0.12 }); burst(t, { freq: 600, peak: 0.25, decay: 0.06 }); },
    // soft sandal on a wooden counter
    step() { const t = now(); burst(t, { freq: 520, peak: 0.22, decay: 0.07 }); tone(t, { from: 140, to: 70, peak: 0.18, decay: 0.08 }); },
    // the thread being tugged, then twanging free
    twang() { const t = now(); tone(t, { type: 'triangle', from: 196, to: 186, peak: 0.28, decay: 0.9, lp: 1800 }); tone(t, { type: 'sine', from: 392, to: 380, peak: 0.1, decay: 0.6 }); },
    // the packet falling
    whoosh() { const t = now(); burst(t, { type: 'bandpass', freq: 260, sweepTo: 1600, q: 1.2, peak: 0.25, attack: 0.5, decay: 0.45 }); },
    // the packet landing on the counter
    thud() { const t = now(); tone(t, { from: 130, to: 42, peak: 0.6, decay: 0.32 }); burst(t, { freq: 320, peak: 0.35, decay: 0.16 }); },
    // chips spilling out: a handful of tiny, bright cracks
    crunch() {
      let t = now() + 0.03;
      for (let i = 0; i < 9; i++) { burst(t, { type: 'highpass', freq: 1800 + Math.random() * 2200, peak: 0.16 + Math.random() * 0.12, attack: 0.002, decay: 0.025 + Math.random() * 0.03 }); t += 0.025 + Math.random() * 0.05; }
    },
    // Kunju's big bite: a dense, crackly snap with a low body, then crumbly tail
    bite() {
      let t = now() + 0.02;
      burst(t, { type: 'bandpass', freq: 900, peak: 0.28, attack: 0.002, decay: 0.06 });
      for (let i = 0; i < 16; i++) { burst(t, { type: 'highpass', freq: 1400 + Math.random() * 3200, peak: 0.12 + Math.random() * 0.14 * (1 - i / 20), attack: 0.002, decay: 0.02 + Math.random() * 0.035 }); t += 0.012 + Math.random() * 0.03; }
    },
    // a soft chew: a few quiet, muffled crunches
    chew() {
      let t = now() + 0.02;
      for (let i = 0; i < 5; i++) { burst(t, { type: 'bandpass', freq: 1200 + Math.random() * 1600, peak: 0.07 + Math.random() * 0.05, attack: 0.003, decay: 0.03 + Math.random() * 0.03 }); t += 0.03 + Math.random() * 0.04; }
    },
    // the sparkle when Kunju waves
    chime() { const t = now(); [880, 1108.7, 1318.5].forEach((f, i) => tone(t + i * 0.09, { from: f, peak: 0.08, decay: 0.7 })); },
  };
}
