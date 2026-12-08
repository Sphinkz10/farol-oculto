// Cenas ilustradas para menus, modos e a história de abertura. SVG original.
import React from 'react';
import { PortraitArt, TeamEmblem } from './portraits';
import { Lume } from './art';

const Stars = ({ n = 30, w = 320, h = 200, seed = 3 }: { n?: number; w?: number; h?: number; seed?: number }) => <>{Array.from({ length: n }, (_, i) => <circle key={i} cx={(i * 97 + seed * 31) % w} cy={(i * 53 + seed * 17) % h} r={(i % 3) * 0.4 + 0.5} fill="#fff" opacity={0.35 + (i % 4) * 0.15} />)}</>;
const Planet = ({ x, y, r, c1, c2, ring }: { x: number; y: number; r: number; c1: string; c2: string; ring?: string }) => {
  const id = `p${x}${y}${r}`;
  return <g>
    <defs><radialGradient id={id} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></radialGradient></defs>
    {ring && <ellipse cx={x} cy={y} rx={r * 1.8} ry={r * 0.45} fill="none" stroke={ring} strokeWidth="3" opacity=".7" transform={`rotate(-15 ${x} ${y})`} />}
    <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
  </g>;
};
export const Ship = ({ x, y, rot = 0, c = '#D7773F', edge = '#E8CA99', s = 1 }: { x: number; y: number; rot?: number; c?: string; edge?: string; s?: number }) =>
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><path d="M-12 -7 L14 0 L-12 7 L-6 0 Z" fill={c} stroke={edge} strokeWidth="1.6" strokeLinejoin="round" /><path d="M-14 -2 L-20 0 L-14 2" fill="#ffd59a" /></g>;
const Tower = ({ x, y, s = 1, glow = true }: { x: number; y: number; s?: number; glow?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {glow && <circle r="22" cy="-46" fill="#ffe2a8" opacity=".28" />}
    <path d="M-9 0 L-6 -38 L6 -38 L9 0 Z" fill="#E8CA99" stroke="#3a2610" strokeWidth="2" />
    <path d="M-7.5 -14 h15 M-6.8 -26 h13.6" stroke="#D7773F" strokeWidth="4" />
    <rect x="-8" y="-52" width="16" height="13" rx="2" fill="#ffd59a" stroke="#3a2610" strokeWidth="2" />
    <path d="M-10 -52 L0 -62 L10 -52 Z" fill="#793641" stroke="#3a2610" strokeWidth="2" />
  </g>
);

/** Fundo de céu vivo usado nos ecrãs de menu. */
export function SkyBg() {
  return <svg className="sky" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c3a63" /><stop offset=".55" stopColor="#2a5a7e" /><stop offset="1" stopColor="#3b6f86" /></linearGradient>
      <radialGradient id="sky-n1" cx=".2" cy=".25" r=".5"><stop offset="0" stopColor="#7d5ab5" stopOpacity=".5" /><stop offset="1" stopColor="#7d5ab5" stopOpacity="0" /></radialGradient>
      <radialGradient id="sky-n2" cx=".85" cy=".7" r=".5"><stop offset="0" stopColor="#D7773F" stopOpacity=".35" /><stop offset="1" stopColor="#D7773F" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width="400" height="800" fill="url(#sky-g)" /><rect width="400" height="800" fill="url(#sky-n1)" /><rect width="400" height="800" fill="url(#sky-n2)" />
    <Stars n={70} w={400} h={800} seed={7} />
  </svg>;
}

/** Cartões do Início. */
export function TileArt({ kind }: { kind: 'treino' | 'solo' | 'amigos' }) {
  if (kind === 'treino') return <svg viewBox="0 0 160 110" aria-hidden="true"><Stars n={12} w={160} h={110} /><Planet x={128} y={26} r={16} c1="#b6e6df" c2="#2f8f86" /><g transform="translate(46 14)"><Lume size={78} /></g><rect x="96" y="62" width="50" height="34" rx="6" fill="#fff6e6" stroke="#3a2610" strokeWidth="2" /><path d="M104 74 h34 M104 82 h26" stroke="#D7773F" strokeWidth="3" strokeLinecap="round" /></svg>;
  if (kind === 'solo') return <svg viewBox="0 0 160 110" aria-hidden="true"><Stars n={12} w={160} h={110} seed={5} /><Planet x={130} y={30} r={20} c1="#e3a8b0" c2="#793641" ring="#c66b7a" /><Tower x={58} y={100} s={0.9} /><Ship x={112} y={78} rot={200} c="#9a4453" edge="#A5AFB3" /><Ship x={134} y={92} rot={196} c="#9a4453" edge="#A5AFB3" s={0.8} /></svg>;
  return <svg viewBox="0 0 160 110" aria-hidden="true"><Stars n={12} w={160} h={110} seed={9} />
    <g transform="translate(14 26)"><PortraitArt id="ilda" size={54} /></g><g transform="translate(54 18)"><PortraitArt id="bento" size={54} /></g><g transform="translate(94 26)"><PortraitArt id="oren" size={54} /></g>
    <rect x="44" y="82" width="72" height="20" rx="10" fill="#fff6e6" stroke="#3a2610" strokeWidth="2" /><text x="80" y="96" textAnchor="middle" fontFamily="Lilita One" fontSize="12" fill="#3a2610">CÓDIGO</text></svg>;
}

/** Ilustração de cada modo. */
export function ModeArt({ mode }: { mode: 'equipas' | 'guerra' | 'livre' }) {
  return <svg viewBox="0 0 160 90" aria-hidden="true">
    <Stars n={14} w={160} h={90} seed={mode.length} />
    {mode === 'equipas' && <>
      <Tower x={44} y={84} s={0.8} />
      <Ship x={30} y={30} rot={20} /><Ship x={18} y={50} rot={10} s={0.8} />
      <Ship x={130} y={34} rot={200} c="#9a4453" edge="#A5AFB3" /><Ship x={142} y={58} rot={196} c="#9a4453" edge="#A5AFB3" s={0.8} />
      <circle cx="112" cy="62" r="18" fill="none" stroke="#91E6DD" strokeWidth="2" strokeDasharray="4 4" />
      <circle cx="112" cy="62" r="8" fill="none" stroke="#91E6DD" strokeWidth="2" opacity=".7" />
    </>}
    {mode === 'guerra' && <>
      <Planet x={80} y={48} r={20} c1="#b6e6df" c2="#2f6f6a" />
      <g transform="translate(18 10)"><TeamEmblem team="liga" size={28} /></g><g transform="translate(114 10)"><TeamEmblem team="heg" size={28} /></g>
      <g transform="translate(18 54)"><TeamEmblem team="cor" size={28} /></g><g transform="translate(114 54)"><TeamEmblem team="mer" size={28} /></g>
      <Ship x={56} y={30} rot={30} s={0.7} /><Ship x={104} y={30} rot={150} c="#9a4453" edge="#A5AFB3" s={0.7} /><Ship x={56} y={68} rot={-30} c="#4f7fa8" edge="#c9d8e6" s={0.7} /><Ship x={104} y={68} rot={210} c="#c9a640" edge="#f3e2a8" s={0.7} />
    </>}
    {mode === 'livre' && <>
      <Planet x={80} y={50} r={14} c1="#f3e2a8" c2="#a8824e" />
      <rect x="74" y="44" width="12" height="10" rx="2" fill="#E8CA99" stroke="#3a2610" strokeWidth="1.5" />
      {['#D7773F', '#9a4453', '#4f7fa8', '#c9a640', '#5aa36f', '#7d5ab5'].map((c, i) => { const a = i / 6 * Math.PI * 2; return <Ship key={c} x={80 + Math.cos(a) * 46} y={48 + Math.sin(a) * 30} rot={a * 180 / Math.PI + 180} c={c} edge="#fff" s={0.75} />; })}
    </>}
  </svg>;
}

/** História de abertura em 3 imagens. */
export function StoryArt({ step }: { step: number }) {
  return <svg viewBox="0 0 320 240" aria-hidden="true" className="story-art">
    <defs><linearGradient id="st-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c3a63" /><stop offset="1" stopColor="#3b6f86" /></linearGradient></defs>
    <rect width="320" height="240" rx="24" fill="url(#st-bg)" /><Stars n={40} w={320} h={240} seed={step + 2} />
    {step === 0 && <>
      <Planet x={70} y={70} r={20} c1="#cfe0ea" c2="#4f7fa8" /><Planet x={250} y={60} r={14} c1="#f3e2a8" c2="#a8824e" /><Planet x={250} y={170} r={22} c1="#b6e6df" c2="#2f6f6a" ring="#91E6DD" />
      <path d="M96 196 C100 170 130 160 160 162 C192 164 214 178 218 196 C196 214 118 214 96 196 Z" fill="#4b5d6c" stroke="#1d2a36" strokeWidth="2" />
      <Tower x={158} y={170} s={1.1} />
      <path d="M40 120 C80 100 120 100 140 110" stroke="#fff" strokeWidth="2" strokeDasharray="4 6" fill="none" opacity=".4" />
      <g transform="translate(20 168)"><PortraitArt id="mira" size={60} /></g>
    </>}
    {step === 1 && <>
      <Planet x={160} y={120} r={30} c1="#cfe0ea" c2="#4f7fa8" />
      {[50, 80, 110].map(r => <circle key={r} cx="160" cy="120" r={r} fill="none" stroke="#91E6DD" strokeWidth="2" opacity={1.2 - r / 110} strokeDasharray="6 6" />)}
      <Ship x={60} y={60} rot={30} c="#9a4453" edge="#A5AFB3" s={1.4} /><Ship x={270} y={190} rot={210} c="#9a4453" edge="#A5AFB3" s={1.2} /><Ship x={270} y={50} rot={150} c="#9a4453" edge="#A5AFB3" s={1.1} />
      <g transform="translate(236 160)"><PortraitArt id="oren" size={64} /></g>
    </>}
    {step === 2 && <>
      <Tower x={88} y={210} s={1.3} />
      <g transform="translate(150 60)">
        <rect width="150" height="24" rx="12" fill="#1d2a36" stroke="#fff" strokeOpacity=".3" />
        {[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x={6 + i * 23.5} y="6" width="19" height="12" rx="4" fill={i < 4 ? '#D7773F' : '#3c5468'} />)}
      </g>
      <text x="225" y="104" textAnchor="middle" fontFamily="Lilita One" fontSize="18" fill="#E8CA99">Esperança 4/6</text>
      <Ship x={190} y={160} rot={-20} s={1.3} /><Ship x={230} y={190} rot={-15} s={1.1} /><Ship x={276} y={150} rot={200} c="#9a4453" edge="#A5AFB3" s={1.2} />
      <path d="M200 156 L268 150" stroke="#ffd59a" strokeWidth="2" strokeDasharray="3 4" />
    </>}
  </svg>;
}
