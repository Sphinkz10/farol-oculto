// Ilustrações v3: diagramas holográficos dos modos e as três cenas da história de abertura.
import React from 'react';

const HOLO = '#5ad2ff';
function rnd(seed: number) { let t = seed; return () => { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; }; }
function Stars({ n, w, h, seed = 3 }: { n: number; w: number; h: number; seed?: number }) {
  const r = rnd(seed); return <g>{Array.from({ length: n }, (_, i) => <circle key={i} cx={r() * w} cy={r() * h} r={r() * 1 + .3} fill="#e9f7ff" opacity={r() * .6 + .2} />)}</g>;
}
/** Nave da fação, vista de cima (a Liga com asas em delta, a Hegemonia em cunha). */
export function Craft({ x, y, rot = 0, f = 'liga', s = 1, col }: { x: number; y: number; rot?: number; f?: 'liga' | 'heg'; s?: number; col?: string }) {
  const c = col ?? (f === 'liga' ? '#e3742b' : '#c2283f');
  const d = f === 'liga' ? 'M-9 0 L6 -5 L11 0 L6 5 Z M-2 -3 L1 -9 L4 -3 Z M-2 3 L1 9 L4 3 Z' : 'M-10 -4 L8 -6 L12 0 L8 6 L-10 4 L-6 0 Z M-4 -5 L0 -10 L4 -6 Z';
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><circle cx={-11} r="3" fill="#ffd49a" opacity=".7" /><path d={d} fill={c} stroke="#05080c" strokeWidth="1" /></g>;
}
function Beacon({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cy="-30" r="22" fill="#ffb547" opacity=".22" /><path d="M-6 0 L-4 -26 H4 L6 0 Z" fill="#cfc6b2" stroke="#05080c" strokeWidth="1.2" />
    <path d="M-5 -12 H5 L5.4 -7 H-5.4 Z" fill="#8e3340" /><rect x="-5" y="-34" width="10" height="8" fill="#ffd49a" stroke="#05080c" strokeWidth="1.2" /><path d="M-6 -34 L0 -40 L6 -34 Z" fill="#2b2e34" />
    <path d="M6 -31 L70 -46 V-18 Z" fill="#ffd49a" opacity=".12" /></g>;
}
function Grid({ w, h }: { w: number; h: number }) {
  return <g stroke={HOLO} strokeOpacity=".08">{Array.from({ length: Math.ceil(w / 16) }, (_, i) => <path key={'x' + i} d={`M${i * 16} 0 V${h}`} />)}{Array.from({ length: Math.ceil(h / 16) }, (_, i) => <path key={'y' + i} d={`M0 ${i * 16} H${w}`} />)}</g>;
}

/** Ilustração de cada modo. */
export function ModeArt({ mode }: { mode: 'equipas' | 'guerra' | 'livre' }) {
  return <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="160" height="90" fill="#04090d" /><Grid w={160} h={90} /><Stars n={14} w={160} h={90} seed={mode.length} />
    {mode === 'equipas' && <>
      <path d="M20 90 C26 70 50 64 70 66 C86 68 96 78 98 90 Z" fill="#1a1d22" stroke="#2b2e34" />
      <Beacon x={56} y={72} s={.9} />
      <Craft x={30} y={30} rot={20} /><Craft x={18} y={46} rot={10} s={.8} />
      <Craft x={136} y={30} rot={200} f="heg" /><Craft x={144} y={54} rot={196} f="heg" s={.8} />
      <circle cx="116" cy="60" r="16" fill="none" stroke="#ff4d5e" strokeWidth="1.4" strokeDasharray="3 4" /><circle cx="116" cy="60" r="7" fill="none" stroke="#ff4d5e" strokeWidth="1.4" opacity=".7" />
    </>}
    {mode === 'guerra' && <>
      <circle cx="80" cy="46" r="15" fill="#2f6f6a" /><circle cx="80" cy="46" r="15" fill="none" stroke={HOLO} strokeOpacity=".6" />
      <path d="M30 18 L80 46 L130 18 M30 74 L80 46 L130 74" stroke={HOLO} strokeOpacity=".3" strokeDasharray="3 4" />
      <Craft x={28} y={18} rot={30} /><Craft x={132} y={18} rot={150} f="heg" /><Craft x={28} y={74} rot={-30} col="#3f7fb8" /><Craft x={132} y={74} rot={210} col="#d9a43a" />
    </>}
    {mode === 'livre' && <>
      <circle cx="80" cy="46" r="10" fill="#a8824e" /><path d="M74 40 H86 V52 H74 Z" fill="#ffb547" stroke="#05080c" strokeWidth="1.2" />
      {['#e3742b', '#c2283f', '#3f7fb8', '#d9a43a', '#5aa36f', '#8a5ad0'].map((c, i) => { const a = i / 6 * Math.PI * 2; return <Craft key={c} x={80 + Math.cos(a) * 52} y={46 + Math.sin(a) * 32} rot={a * 180 / Math.PI + 180} col={c} s={.85} />; })}
    </>}
  </svg>;
}

/** História de abertura em 3 imagens. */
export function StoryArt({ step }: { step: number }) {
  return <svg viewBox="0 0 320 240" aria-hidden="true" className="story-art">
    <defs>
      <radialGradient id="st-bg" cx=".5" cy=".35" r=".8"><stop offset="0" stopColor="#14243a" /><stop offset="1" stopColor="#04070b" /></radialGradient>
      <radialGradient id="st-pl" cx=".3" cy=".3" r=".9"><stop offset="0" stopColor="#f1c27a" /><stop offset=".5" stopColor="#b86a2e" /><stop offset="1" stopColor="#1a0b05" /></radialGradient>
      <filter id="st-b"><feGaussianBlur stdDeviation="14" /></filter>
    </defs>
    <rect width="320" height="240" fill="url(#st-bg)" /><Stars n={60} w={320} h={240} seed={step + 2} />
    {step === 0 && <>
      <ellipse cx="240" cy="70" rx="120" ry="60" fill="#3a2a5a" opacity=".5" filter="url(#st-b)" />
      <circle cx="262" cy="64" r="40" fill="url(#st-pl)" />
      <path d="M60 240 C70 190 130 170 180 176 C226 182 250 206 256 240 Z" fill="#14161a" stroke="#2b2e34" />
      <Beacon x={158} y={186} s={1.6} />
      <Craft x={60} y={70} rot={12} s={1.4} /><Craft x={36} y={96} rot={8} s={1.1} />
    </>}
    {step === 1 && <>
      <Grid w={320} h={240} />
      {[40, 72, 104].map(r => <circle key={r} cx="160" cy="124" r={r} fill="none" stroke="#ff4d5e" strokeWidth="1.4" opacity={1.25 - r / 104} strokeDasharray="5 6" />)}
      <path d="M160 124 L240 60" stroke="#ff4d5e" strokeWidth="2" opacity=".8" /><circle cx="160" cy="124" r="5" fill="#ff4d5e" />
      <Craft x={60} y={56} rot={30} f="heg" s={1.8} /><Craft x={270} y={192} rot={210} f="heg" s={1.5} /><Craft x={272} y={46} rot={150} f="heg" s={1.4} />
      <text x="160" y="226" textAnchor="middle" fontFamily="Saira Semi Condensed" fontWeight="700" fontSize="10" letterSpacing="3" fill="#ff8a96">VARRIMENTO · 3 ESCONDERIJOS POSSÍVEIS</text>
    </>}
    {step === 2 && <>
      <path d="M0 240 C40 200 100 190 140 196 L140 240 Z" fill="#14161a" />
      <Beacon x={70} y={210} s={1.3} />
      <g transform="translate(150 54)"><path d="M6 0 H156 L162 6 V28 L156 34 H6 L0 28 V6 Z" fill="#0b0d10" stroke="#3a3e45" />
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={8 + i * 15} y="10" width="12" height="14" fill={i < 7 ? '#e3742b' : '#23272d'} />)}</g>
      <text x="231" y="108" textAnchor="middle" fontFamily="Saira Condensed" fontWeight="800" fontSize="16" letterSpacing="2" fill="#ddd5c3">ESPERANÇA 7/10</text>
      <Craft x={190} y={160} rot={-20} s={1.5} /><Craft x={226} y={188} rot={-15} s={1.2} /><Craft x={286} y={148} rot={200} f="heg" s={1.4} />
      <path d="M200 156 L272 150" stroke="#ffd59a" strokeWidth="2" strokeDasharray="3 4" />
    </>}
  </svg>;
}
