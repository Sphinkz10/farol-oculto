// Som original sintetizado em tempo real com Web Audio. Nada de amostras externas.
let ctx: AudioContext | null = null; let master: GainNode | null = null; let sfx: GainNode | null = null; let mus: GainNode | null = null;
let ambient: { stop: () => void } | null = null;
const state = { on: true, sfxVol: 0.7, musVol: 0.35 };

function ensure() {
  if (!state.on) return null;
  try {
    if (!ctx) {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx!.createGain(); master.connect(ctx!.destination);
      sfx = ctx!.createGain(); sfx.gain.value = state.sfxVol; sfx.connect(master);
      mus = ctx!.createGain(); mus.gain.value = state.musVol; mus.connect(master);
      document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });
    }
    if (ctx!.state === 'suspended' && !document.hidden) ctx!.resume();
    return ctx;
  } catch { return null; }
}
function tone(freq: number, dur: number, type: OscillatorType = 'triangle', vol = 0.25, when = 0, slide?: number) {
  const c = ensure(); if (!c || !sfx) return; const t = c.currentTime + when;
  const o = c.createOscillator(); const g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur: number, vol = 0.2, when = 0, freq = 1200) {
  const c = ensure(); if (!c || !sfx) return; const t = c.currentTime + when;
  const b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(); src.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.9;
  const g = c.createGain(); g.gain.value = vol; src.connect(f); f.connect(g); g.connect(sfx); src.start(t);
}

export const sound = {
  setOn(v: boolean) { state.on = v; if (!v) { ambient?.stop(); ambient = null; ctx?.suspend(); } else ensure(); },
  get on() { return state.on; },
  unlock() { ensure(); },
  select() { tone(880, 0.07, 'square', 0.08); },
  seal() { noise(0.12, 0.35, 0, 500); tone(110, 0.25, 'square', 0.15); tone(165, 0.2, 'triangle', 0.12, 0.05); },
  reveal() { [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.16, i * 0.06)); },
  success() { [659, 880].forEach((f, i) => tone(f, 0.2, 'triangle', 0.18, i * 0.08)); },
  intercept() { tone(520, 0.35, 'sawtooth', 0.1, 0, 180); noise(0.2, 0.15, 0.05, 900); },
  move() { noise(0.35, 0.18, 0, 2400); tone(220, 0.3, 'sine', 0.08, 0, 330); },
  clash() { for (let i = 0; i < 4; i++) { noise(0.12, 0.3, i * 0.09, 300 + i * 200); tone(90 + i * 20, 0.1, 'square', 0.12, i * 0.09); } },
  produce() { for (let i = 0; i < 3; i++) tone(1200, 0.04, 'square', 0.06, i * 0.07); tone(330, 0.15, 'triangle', 0.1, 0.22); },
  ping() { tone(1320, 0.12, 'sine', 0.12); tone(1320, 0.12, 'sine', 0.06, 0.18); },
  alarm() { for (let i = 0; i < 3; i++) tone(740, 0.14, 'square', 0.12, i * 0.22, 520); },
  liga() { [392, 494, 587].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, i * 0.04)); },
  heg() { [98, 117, 147].forEach((f, i) => tone(f, 0.6, 'sawtooth', 0.07, i * 0.02)); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.45, 'triangle', 0.16, i * 0.12)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.14, i * 0.15)); },
  ambientOn() {
    const c = ensure(); if (!c || !mus || ambient) return;
    const o1 = c.createOscillator(), o2 = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
    o1.type = 'sawtooth'; o1.frequency.value = 55; o2.type = 'sawtooth'; o2.frequency.value = 55.6;
    f.type = 'lowpass'; f.frequency.value = 220; lfo.frequency.value = 0.07; lg.gain.value = 90; lfo.connect(lg); lg.connect(f.frequency);
    g.gain.value = 0.12; o1.connect(f); o2.connect(f); f.connect(g); g.connect(mus);
    [o1, o2, lfo].forEach(o => o.start());
    ambient = { stop: () => { try { [o1, o2, lfo].forEach(o => o.stop()); } catch { /* */ } } };
  },
  ambientOff() { ambient?.stop(); ambient = null; },
};
