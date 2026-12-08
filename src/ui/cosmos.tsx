// Imagens espaciais cinematográficas. As cores vêm das variáveis do tema ativo (--sky*, --neb*, --planet*, --glow).
import React from 'react';

const v = (name: string) => ({ stopColor: `var(${name})` });
function Field({ n, w, h, seed }: { n: number; w: number; h: number; seed: number }) {
  return <>{Array.from({ length: n }, (_, i) => {
    const x = (i * 137.5 + seed * 41) % w, y = (i * 71.3 + seed * 13) % h, big = i % 23 === 0;
    return <circle key={i} cx={x} cy={y} r={big ? 1.3 : (i % 3) * 0.3 + 0.35} fill="#fff" opacity={big ? 0.95 : 0.25 + (i % 5) * 0.12} />;
  })}</>;
}
function Defs({ id }: { id: string }) {
  return <defs>
    <linearGradient id={`${id}-sky`} x1="0" y1="0" x2=".3" y2="1"><stop offset="0" style={v('--sky1')} /><stop offset=".6" style={v('--sky2')} /><stop offset="1" style={v('--sky3')} /></linearGradient>
    <radialGradient id={`${id}-n1`} cx=".5" cy=".5" r=".5"><stop offset="0" style={{ ...v('--neb1'), stopOpacity: 0.55 }} /><stop offset="1" style={{ ...v('--neb1'), stopOpacity: 0 }} /></radialGradient>
    <radialGradient id={`${id}-n2`} cx=".5" cy=".5" r=".5"><stop offset="0" style={{ ...v('--neb2'), stopOpacity: 0.45 }} /><stop offset="1" style={{ ...v('--neb2'), stopOpacity: 0 }} /></radialGradient>
    <radialGradient id={`${id}-pl`} cx=".7" cy=".25" r=".95"><stop offset="0" style={v('--planet1')} /><stop offset=".55" style={v('--planet2')} /><stop offset="1" stopColor="#05070b" /></radialGradient>
    <radialGradient id={`${id}-sun`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff" /><stop offset=".15" style={v('--glow')} /><stop offset="1" style={{ ...v('--glow'), stopOpacity: 0 }} /></radialGradient>
    <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" style={{ ...v('--glow'), stopOpacity: 0.55 }} /><stop offset="1" style={{ ...v('--glow'), stopOpacity: 0 }} /></linearGradient>
    <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3a4450" /><stop offset=".45" stopColor="#c9d2d8" /><stop offset="1" stopColor="#2a323b" /></linearGradient>
    <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
  </defs>;
}
const Silhouette = ({ x, y, r = 0, s = 1, c = '#cfd6dc' }: { x: number; y: number; r?: number; s?: number; c?: string }) =>
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><path d="M-16 -2 L10 -3 L18 0 L10 3 L-16 2 L-12 0 Z M-6 -3 L-12 -9 L-2 -3 Z M-6 3 L-12 9 L-2 3 Z" fill={c} /><circle cx="-17" cy="0" r="1.6" style={{ fill: 'var(--glow)' }} /></g>;

/** Estação-farol: torre fina sobre um fragmento de rocha, com feixe. */
function Station({ x, y, s = 1, id }: { x: number; y: number; s?: number; id: string }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -70 L300 -110 L300 -30 Z" fill={`url(#${id}-beam)`} />
    <path d="M0 -70 L-300 -120 L-300 -40 Z" fill={`url(#${id}-beam)`} opacity=".5" />
    <path d="M-46 10 L-30 -6 L-8 -10 L20 -6 L44 6 L30 18 L-20 20 Z" fill="#20262e" stroke="#3a4450" strokeWidth="1.2" />
    <path d="M-30 -6 L-8 -10 L4 2 L-24 6 Z" fill="#323b46" />
    <path d="M-5 -8 L-3 -62 L3 -62 L5 -8 Z" fill={`url(#${id}-metal)`} />
    <rect x="-7" y="-72" width="14" height="10" rx="1.5" fill="#1a2028" stroke="#c9d2d8" strokeWidth="1" />
    <circle cx="0" cy="-67" r="4" style={{ fill: 'var(--glow)' }} /><circle cx="0" cy="-67" r="16" fill={`url(#${id}-sun)`} opacity=".9" />
    <path d="M-10 -40 h20 M-8 -26 h16" stroke="#c9d2d8" strokeWidth="1" opacity=".6" />
    <circle cx="0" cy="-76" r="1.2" fill="#ff5a5a" />
  </g>;
}

/** Abertura: limbo de planeta, sol distante, nebulosa e a estação do Farol. */
export function CosmosHero({ height = '100%' }: { height?: number | string }) {
  const id = 'ch';
  return <svg viewBox="0 0 360 300" width="100%" height={height} preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="hero">
    <Defs id={id} />
    <rect width="360" height="300" fill={`url(#${id}-sky)`} />
    <ellipse cx="80" cy="80" rx="140" ry="70" fill={`url(#${id}-n1)`} filter={`url(#${id}-blur)`} />
    <ellipse cx="300" cy="150" rx="120" ry="80" fill={`url(#${id}-n2)`} filter={`url(#${id}-blur)`} />
    <Field n={110} w={360} h={300} seed={4} />
    <circle cx="300" cy="48" r="40" fill={`url(#${id}-sun)`} />
    <circle cx="70" cy="430" r="230" fill={`url(#${id}-pl)`} />
    <circle cx="70" cy="430" r="230" fill="none" style={{ stroke: 'var(--glow)' }} strokeWidth="2.5" opacity=".7" />
    <circle cx="70" cy="430" r="236" fill="none" style={{ stroke: 'var(--glow)' }} strokeWidth="8" opacity=".12" />
    <Station x={250} y={196} s={1.05} id={id} />
    <Silhouette x={120} y={120} r={-12} s={0.9} />
    <Silhouette x={150} y={140} r={-10} s={0.6} />
    <Silhouette x={318} y={228} r={190} s={0.7} c="#e3a8b0" />
  </svg>;
}

/** Arte dos cartões do Início, no mesmo registo. */
export function CosmosTile({ kind }: { kind: 'treino' | 'solo' | 'amigos' }) {
  const id = `ct-${kind}`;
  return <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <Defs id={id} />
    <rect width="160" height="100" fill={`url(#${id}-sky)`} />
    <Field n={28} w={160} h={100} seed={kind.length} />
    {kind === 'treino' && <>
      {[16, 30, 44].map(r => <circle key={r} cx="80" cy="58" r={r} fill="none" style={{ stroke: 'var(--glow)' }} strokeOpacity={0.7 - r / 80} strokeWidth="1.2" />)}
      <path d="M80 58 L124 30" style={{ stroke: 'var(--glow)' }} strokeWidth="1.5" opacity=".8" />
      {[[40, 40], [118, 70], [64, 82], [104, 42]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.5" fill="#cfd6dc" />)}
      <path d="M40 40 L64 82 L118 70 L104 42 Z" fill="none" stroke="#cfd6dc" strokeOpacity=".35" />
      <g transform="translate(80 58)"><path d="M-3 0 L-2 -16 L2 -16 L3 0 Z" fill="#c9d2d8" /><circle cy="-18" r="3" style={{ fill: 'var(--glow)' }} /></g>
    </>}
    {kind === 'solo' && <>
      <circle cx="150" cy="150" r="100" fill={`url(#${id}-pl)`} />
      <circle cx="150" cy="150" r="100" fill="none" style={{ stroke: 'var(--glow)' }} strokeWidth="1.5" opacity=".7" />
      <Silhouette x={52} y={40} r={-15} s={1.1} /><Silhouette x={80} y={56} r={-12} s={0.7} /><Silhouette x={36} y={66} r={-18} s={0.55} />
    </>}
    {kind === 'amigos' && <>
      <circle cx="80" cy="50" r="10" fill="#1a2028" stroke="#c9d2d8" strokeWidth="1.2" />
      {[0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * (Math.PI * 2 / 5); const x = 80 + Math.cos(a) * 34, y = 50 + Math.sin(a) * 30; return <g key={i}><path d={`M80 50 L${x} ${y}`} style={{ stroke: 'var(--glow)' }} strokeOpacity=".5" strokeDasharray="2 3" /><Silhouette x={x} y={y} r={a * 180 / Math.PI + 180} s={0.6} c={['#D7773F', '#c66b7a', '#7fa7cc', '#d9b85a', '#cfd6dc'][i]} /></g>; })}
    </>}
  </svg>;
}

/** Fundo dos menus. */
export function CosmosSky() {
  const id = 'cs';
  return <svg className="sky" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <Defs id={id} />
    <rect width="400" height="800" fill={`url(#${id}-sky)`} />
    <ellipse cx="60" cy="160" rx="200" ry="120" fill={`url(#${id}-n1)`} filter={`url(#${id}-blur)`} />
    <ellipse cx="360" cy="620" rx="200" ry="160" fill={`url(#${id}-n2)`} filter={`url(#${id}-blur)`} />
    <Field n={160} w={400} h={800} seed={9} />
  </svg>;
}

export const THEMES = [
  { id: 'ambar', name: 'Âmbar' },
  { id: 'ferrugem', name: 'Ferrugem' },
  { id: 'gelo', name: 'Gelo profundo' },
  { id: 'eclipse', name: 'Eclipse' },
] as const;
export type ThemeId = typeof THEMES[number]['id'];
