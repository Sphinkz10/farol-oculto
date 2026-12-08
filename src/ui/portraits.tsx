// Retratos do elenco: miniaturas pintadas, luz quente de cima à esquerda, contraluz ciano à direita.
import React from 'react';
import { LEAD } from '../engine/game';

const INK = '#1d1410';
const CY = '#91E6DD';

type Pal = { skin: [string, string, string]; cloth: [string, string, string]; bg: [string, string] };
const PAL: Record<string, Pal> = {
  ilda: { skin: ['#f6c9a3', '#e3a57f', '#b9775a'], cloth: ['#7d8a62', '#5b6b4a', '#3d4a31'], bg: ['#f0a477', '#7a3a14'] },
  bento: { skin: ['#c98d66', '#a8714f', '#7c4e34'], cloth: ['#8d6646', '#6d4b33', '#4a3121'], bg: ['#eea170', '#6b3010'] },
  mira: { skin: ['#ecbc95', '#d6a27c', '#a9735a'], cloth: ['#3f7a87', '#2f5f6b', '#1f4048'], bg: ['#f3b58a', '#7a3a14'] },
  oren: { skin: ['#f6dbc2', '#efc9a8', '#c49a7c'], cloth: ['#55303a', '#3a2228', '#24141a'], bg: ['#c66b7a', '#3a0f18'] },
  vexa: { skin: ['#dba582', '#c48f6c', '#94634a'], cloth: ['#7d878b', '#5d686d', '#3c4549'], bg: ['#b35b69', '#330c14'] },
  ines: { skin: ['#a87253', '#8a5a3f', '#5f3a27'], cloth: ['#6a2a36', '#4a1c26', '#2e0f17'], bg: ['#c66b7a', '#3a0f18'] },
  nadia: { skin: ['#e9c0a0', '#d4a183', '#a8765c'], cloth: ['#3a3f4a', '#262a33', '#15181d'], bg: ['#f0a477', '#5a2a10'] },
  saul: { skin: ['#9c6a4e', '#80533a', '#5a3826'], cloth: ['#8a6a3a', '#6b5028', '#4a3618'], bg: ['#eea170', '#6b3010'] },
  tobias: { skin: ['#f3d6bf', '#e2bea2', '#b48f74'], cloth: ['#2a2230', '#1a141f', '#0e0a12'], bg: ['#b35b69', '#2a0a12'] },
  rhea: { skin: ['#d9a988', '#c08c6c', '#8f624a'], cloth: ['#4a5560', '#343d46', '#20262c'], bg: ['#c66b7a', '#3a0f18'] },
};

function Base({ id, p }: { id: string; p: Pal }) {
  const [sl, sb, sd] = p.skin; const [cl, cb, cd] = p.cloth;
  return (
    <>
      {/* ombros */}
      <path d="M14 124 C14 96 34 84 60 84 C86 84 106 96 106 124 Z" fill={cb} stroke={INK} strokeWidth="1.6" />
      <path d="M14 124 C14 100 28 90 44 87 C34 96 30 110 30 124 Z" fill={cl} opacity=".55" />
      <path d="M106 124 C106 102 96 92 84 88 C92 98 94 112 92 124 Z" fill={cd} opacity=".6" />
      <path d="M100 108 C102 113 103 118 104 124" stroke={CY} strokeWidth="1.6" fill="none" opacity=".6" />
      {/* pescoço */}
      <path d="M50 70 L50 88 C54 92 66 92 70 88 L70 70 Z" fill={sb} stroke={INK} strokeWidth="1.4" />
      <path d="M50 78 C56 84 64 84 70 78 L70 72 L50 72 Z" fill={sd} opacity=".6" />
      {/* orelhas */}
      <ellipse cx="38.5" cy="56" rx="4.5" ry="7" fill={sb} stroke={INK} strokeWidth="1.3" />
      <ellipse cx="81.5" cy="56" rx="4.5" ry="7" fill={sd} stroke={INK} strokeWidth="1.3" />
      {/* cabeça */}
      <path d="M38 50 C38 30 48 22 60 22 C72 22 82 30 82 50 C82 66 74 78 60 78 C46 78 38 66 38 50 Z" fill={sb} stroke={INK} strokeWidth="1.6" />
      <path d="M44 38 C48 28 56 25 62 25 C54 30 48 38 46 50 C44 56 44 62 46 68 C40 60 40 46 44 38 Z" fill={sl} opacity=".7" />
      <path d="M80 48 C80 62 74 74 62 77 C72 70 76 60 76 48 Z" fill={sd} opacity=".55" />
      <path d="M81 44 C82 52 81 60 78 66" stroke={CY} strokeWidth="1.5" fill="none" opacity=".55" />
      {/* bochechas e nariz */}
      <ellipse cx="47" cy="61" rx="5" ry="3" fill="#e47a6a" opacity=".28" />
      <ellipse cx="73" cy="61" rx="4.5" ry="3" fill="#e47a6a" opacity=".22" />
      <path d="M61 50 C62 56 64 59 62 61 C60 62 58 61.5 57 61" stroke={sd} strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </>
  );
}
const Eyes = ({ y = 51, look = 1.2, iris = '#3b2a1e', lid = false }: { y?: number; look?: number; iris?: string; lid?: boolean }) => (
  <>
    {[49.5, 70.5].map((x, i) => (
      <g key={i}>
        <ellipse cx={x} cy={y} rx="5" ry="3.6" fill="#fffaf2" stroke={INK} strokeWidth="1.1" />
        <circle cx={x + look} cy={y + 0.3} r="2.5" fill={iris} />
        <circle cx={x + look - 0.8} cy={y - 0.7} r=".9" fill="#fff" />
        {lid && <path d={`M${x - 5.2} ${y - 0.6} Q ${x} ${y - 3.2} ${x + 5.2} ${y - 0.6}`} stroke={INK} strokeWidth="2" fill="none" />}
      </g>
    ))}
  </>
);
const Brows = ({ y = 44, tilt = 0, color = INK, w = 2.4 }: { y?: number; tilt?: number; color?: string; w?: number }) => (
  <>
    <path d={`M44 ${y + tilt} Q 49.5 ${y - 2.5} 55 ${y - tilt * 0.3}`} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" />
    <path d={`M65 ${y - tilt * 0.3} Q 70.5 ${y - 2.5} 76 ${y + tilt}`} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" />
  </>
);
const Mouth = ({ d, fill }: { d: string; fill?: string }) => <path d={d} stroke={INK} strokeWidth="1.6" fill={fill ?? 'none'} strokeLinecap="round" strokeLinejoin="round" />;

const FEATURES: Record<string, React.ReactNode> = {
  ilda: <>
    <path d="M30 98 C22 104 16 112 10 122 L26 124 C28 114 34 104 44 96 Z" fill="#D7773F" stroke={INK} strokeWidth="1.4" />
    <path d="M44 88 C52 96 68 96 76 88 L80 96 C68 104 52 104 40 96 Z" fill="#e8894e" stroke={INK} strokeWidth="1.4" />
    <path d="M36 44 C34 24 50 14 62 15 C76 16 86 26 84 46 C80 36 74 32 66 31 C58 36 46 38 36 44 Z" fill="#a4421c" stroke={INK} strokeWidth="1.5" />
    <path d="M44 30 C52 22 64 20 72 24" stroke="#d9683a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <path d="M38 34 L82 34 L80 26 L40 26 Z" fill="#5d686d" stroke={INK} strokeWidth="1.3" />
    <circle cx="50" cy="30" r="6" fill="#2a3946" stroke={INK} strokeWidth="1.3" /><circle cx="70" cy="30" r="6" fill="#2a3946" stroke={INK} strokeWidth="1.3" />
    <circle cx="50" cy="30" r="4" fill={CY} /><circle cx="70" cy="30" r="4" fill={CY} /><circle cx="48.5" cy="28.5" r="1.3" fill="#fff" /><circle cx="68.5" cy="28.5" r="1.3" fill="#fff" />
    <Eyes /><Brows y={44.5} tilt={-1.2} color="#7a2e12" />
    <Mouth d="M53 67 Q 60 72 67 66" />
  </>,
  bento: <>
    <path d="M44 86 L60 100 L76 86 L82 96 L60 112 L38 96 Z" fill="#c9a640" opacity=".0" />
    <path d="M46 88 L60 104 L74 88" stroke="#3b2a1e" strokeWidth="2" fill="none" />
    <path d="M40 66 C42 76 50 82 60 82 C70 82 78 76 80 66 C76 72 70 74 60 74 C50 74 44 72 40 66 Z" fill="#3b2a1e" opacity=".85" />
    <path d="M10 36 C26 28 94 28 110 36 C100 40 20 40 10 36 Z" fill="#3b2a1e" stroke={INK} strokeWidth="1.5" />
    <path d="M38 34 C38 14 82 14 82 34 Z" fill="#4e3727" stroke={INK} strokeWidth="1.5" />
    <rect x="38.5" y="28.5" width="43" height="5" fill="#D7773F" />
    <path d="M44 20 C50 16 60 15 66 16" stroke="#6b4c37" strokeWidth="2" fill="none" strokeLinecap="round" />
    <Eyes look={-1} /><Brows y={44} tilt={1} color="#2a1d14" w={3} />
    <Mouth d="M53 67 Q 60 70 67 67" />
  </>,
  mira: <>
    <path d="M80 44 C90 56 90 76 84 96 C82 104 84 112 88 118 L80 120 C74 110 76 100 78 92 C82 76 80 60 76 50 Z" fill="#2a1d18" stroke={INK} strokeWidth="1.3" />
    {[72, 84, 96, 108].map(y => <path key={y} d={`M78 ${y} q 4 3 8 0`} stroke="#5a4034" strokeWidth="1.5" fill="none" />)}
    <path d="M36 50 C32 24 48 16 60 16 C74 16 88 26 84 50 C80 34 70 28 60 28 C50 28 40 34 36 50 Z" fill="#2a1d18" stroke={INK} strokeWidth="1.5" />
    <path d="M46 24 C54 20 64 20 70 22" stroke="#5a4034" strokeWidth="2" fill="none" strokeLinecap="round" />
    <Eyes look={0.6} iris="#2f5f6b" />
    <circle cx="49.5" cy="51" r="7" fill="rgba(232,202,153,.18)" stroke="#b58a3a" strokeWidth="2.2" />
    <circle cx="70.5" cy="51" r="7" fill="rgba(232,202,153,.18)" stroke="#b58a3a" strokeWidth="2.2" />
    <path d="M56.5 50 h7" stroke="#b58a3a" strokeWidth="2" />
    <Brows y={41.5} tilt={0.8} color="#2a1d18" w={2} />
    <Mouth d="M55 67 Q 60 70 65 67" />
    <rect x="24" y="100" width="34" height="10" rx="5" fill="#E8CA99" stroke={INK} strokeWidth="1.3" transform="rotate(-18 41 105)" />
  </>,
  oren: <>
    <path d="M42 84 L52 70 L60 84 L68 70 L78 84 L74 98 L60 92 L46 98 Z" fill="#793641" stroke={INK} strokeWidth="1.4" />
    <path d="M37 46 C35 24 52 16 62 16 C76 16 86 26 83 46 C80 36 76 30 70 28 C62 26 52 27 46 31 C42 35 39 40 37 46 Z" fill="#17171c" stroke={INK} strokeWidth="1.5" />
    <path d="M46 26 C56 20 70 20 78 26" stroke="#4a4a58" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    <Eyes lid look={0.8} iris="#4a3a30" />
    <circle cx="70.5" cy="51" r="7.2" fill="rgba(165,175,179,.22)" stroke="#e3e8ea" strokeWidth="2.4" />
    <path d="M76 55 C80 62 80 70 76 78" stroke="#d9e0e2" strokeWidth="1.1" fill="none" />
    <Brows y={43} tilt={-1.8} />
    <Mouth d="M53 67.5 Q 62 69 67 66" />
  </>,
  vexa: <>
    <path d="M24 100 L36 80 L50 90 L60 84 L70 90 L84 80 L96 100 L84 106 L60 96 L36 106 Z" fill="#A5AFB3" stroke={INK} strokeWidth="1.4" />
    <path d="M34 92 L46 90 M74 90 L86 92" stroke="#5d686d" strokeWidth="1.5" />
    <circle cx="40" cy="98" r="1.6" fill="#5d686d" /><circle cx="80" cy="98" r="1.6" fill="#5d686d" />
    <path d="M39 44 C40 28 50 22 60 22 C70 22 80 28 81 44 C76 34 68 30 60 30 C52 30 44 34 39 44 Z" fill="#b38a6e" opacity=".55" />
    <path d="M46 40 L54 60" stroke="#8c3a3a" strokeWidth="1.8" strokeLinecap="round" />
    <Eyes look={0.2} iris="#3a2c26" lid />
    <Brows y={45} tilt={-2.5} w={3} />
    <Mouth d="M52 68 L68 68" />
  </>,
  ines: <>
    <path d="M14 104 L36 98 L36 108 L14 112 Z M106 104 L84 98 L84 108 L106 112 Z" fill="#e0b04a" stroke={INK} strokeWidth="1.2" />
    {[18, 24, 30].map(x => <path key={x} d={`M${x} 112 l -1 6`} stroke="#e0b04a" strokeWidth="2" />)}
    {[90, 96, 102].map(x => <path key={x} d={`M${x} 112 l 1 6`} stroke="#e0b04a" strokeWidth="2" />)}
    <path d="M35 58 C30 30 46 20 60 20 C76 20 90 30 85 58 L82 64 C82 46 76 36 60 36 C46 36 38 46 38 64 Z" fill="#141414" stroke={INK} strokeWidth="1.5" />
    <path d="M34 30 L86 30 L84 18 C74 10 46 10 36 18 Z" fill="#793641" stroke={INK} strokeWidth="1.4" />
    <rect x="35" y="27" width="50" height="4.5" fill="#e0b04a" />
    <path d="M30 32 L90 32 L88 36 L32 36 Z" fill="#24141a" />
    <Eyes look={1.4} iris="#2a1a12" />
    <Brows y={44} tilt={-0.6} />
    <Mouth d="M54 67 Q 60 69.5 66 67" />
  </>,
  nadia: <>
    <path d="M30 70 C26 40 40 14 60 14 C80 14 94 40 90 70 C88 84 84 96 82 104 L74 100 C78 86 80 72 80 58 C80 40 72 28 60 28 C48 28 40 40 40 58 C40 72 42 86 46 100 L38 104 C34 96 32 84 30 70 Z" fill="#262a33" stroke={INK} strokeWidth="1.5" />
    <path d="M40 40 C44 30 52 26 60 26 C68 26 76 30 80 40 C72 34 66 33 60 33 C54 33 48 34 40 40 Z" fill="#3a2418" />
    <Eyes look={1.6} iris="#3b2a1e" />
    <Brows y={44} tilt={-1.4} color="#3a2418" w={2.2} />
    <Mouth d="M54 67 Q 60 68.5 66 66.5" />
    <path d="M80 52 C86 52 88 58 86 64" stroke="#91E6DD" strokeWidth="2.4" fill="none" /><circle cx="86" cy="65" r="2.5" fill="#91E6DD" />
  </>,
  saul: <>
    <path d="M38 40 C38 22 82 22 82 40 C76 32 68 30 60 30 C52 30 44 32 38 40 Z" fill="#2a1d14" stroke={INK} strokeWidth="1.4" />
    <rect x="40" y="32" width="40" height="9" rx="4.5" fill="#3c4549" stroke={INK} strokeWidth="1.3" />
    <circle cx="50" cy="36.5" r="5" fill="#2a3946" stroke="#c9a640" strokeWidth="1.6" /><circle cx="70" cy="36.5" r="5" fill="#2a3946" stroke="#c9a640" strokeWidth="1.6" />
    <circle cx="48.5" cy="35" r="1.4" fill="#91E6DD" /><circle cx="68.5" cy="35" r="1.4" fill="#91E6DD" />
    <path d="M40 64 C44 76 52 80 60 80 C68 80 76 76 80 64 C74 70 68 71 60 71 C52 71 46 70 40 64 Z" fill="#2a1d14" />
    <Eyes look={0.4} iris="#2a1a12" />
    <Brows y={45.5} tilt={0.6} color="#2a1d14" w={2.8} />
    <Mouth d="M53 66 Q 60 70 67 66" />
    <path d="M36 92 L52 100 L48 108 L32 100 Z" fill="#c9a640" stroke={INK} strokeWidth="1.2" />
  </>,
  tobias: <>
    <path d="M40 84 L44 70 L60 78 L76 70 L80 84 L72 104 L60 96 L48 104 Z" fill="#e8e2d6" stroke={INK} strokeWidth="1.4" />
    <path d="M38 44 C36 24 52 18 62 18 C74 18 84 26 82 42 C76 32 68 28 60 30 C52 30 44 34 38 44 Z" fill="#d9d4cc" stroke={INK} strokeWidth="1.4" />
    <path d="M46 26 C54 22 66 22 74 26" stroke="#fff" strokeWidth="2" fill="none" />
    <Eyes look={0.2} iris="#4a5a6a" lid />
    <Brows y={44} tilt={-2} color="#8a8478" w={2.4} />
    <Mouth d="M53 67 L67 67" />
    <circle cx="84" cy="104" r="5" fill="#c9a640" stroke={INK} strokeWidth="1.2" /><circle cx="84" cy="104" r="2" fill="#793641" />
  </>,
  rhea: <>
    <path d="M36 52 C32 28 48 16 62 16 C78 16 90 28 84 52 C82 40 76 32 70 30 L60 34 L50 30 C44 34 40 42 36 52 Z" fill="#5a1f2a" stroke={INK} strokeWidth="1.5" />
    <path d="M84 40 C92 50 92 66 86 76" stroke="#5a1f2a" strokeWidth="6" fill="none" strokeLinecap="round" />
    <rect x="40" y="45" width="40" height="11" rx="3" fill="#1a2028" stroke="#A5AFB3" strokeWidth="1.6" />
    <rect x="44" y="48" width="32" height="5" rx="2" fill="#c66b7a" opacity=".85" />
    <circle cx="70" cy="50.5" r="2" fill="#fff" />
    <Brows y={42} tilt={-1.8} color="#3a1018" w={2.4} />
    <Mouth d="M54 68 Q 61 66 67 68" />
  </>,
};

/** Medalhão com retrato: metal escovado, rebite no topo, interior na cor da fação. */
export function PortraitArt({ id, size = 48, title, frame = true }: { id: string; size?: number; title?: string; frame?: boolean }) {
  const l = LEAD[id]; const p = PAL[id]; const liga = l.faction === 'liga';
  const g = `g-${id}-${size}`;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={title ?? `${l.title} ${l.name}`}>
      <defs>
        <radialGradient id={`${g}-bg`} cx="35%" cy="25%" r="85%"><stop offset="0" stopColor={p.bg[0]} /><stop offset="1" stopColor={p.bg[1]} /></radialGradient>
        <linearGradient id={`${g}-m`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2f5f6" /><stop offset=".5" stopColor="#b9c3c8" /><stop offset="1" stopColor="#6b777c" /></linearGradient>
        <clipPath id={`${g}-c`}><circle cx="60" cy="60" r="52" /></clipPath>
      </defs>
      {frame && (liga ? <circle cx="60" cy="60" r="59" fill={`url(#${g}-m)`} stroke="#3b4448" strokeWidth="1.5" />
        : <path d="M60 1 L112 30 L112 90 L60 119 L8 90 L8 30 Z" fill={`url(#${g}-m)`} stroke="#3b4448" strokeWidth="1.5" />)}
      <circle cx="60" cy="60" r="52" fill={`url(#${g}-bg)`} />
      <g clipPath={`url(#${g}-c)`}>
        <circle cx="30" cy="22" r="40" fill="#fff6d8" opacity=".12" />
        <Base id={id} p={p} />
        {FEATURES[id]}
      </g>
      <circle cx="60" cy="60" r="52" fill="none" stroke="#1d1410" strokeOpacity=".5" strokeWidth="1.5" />
      {frame && <circle cx="60" cy="6.5" r="2.6" fill="#8d989d" stroke="#3b4448" strokeWidth=".8" />}
    </svg>
  );
}

/** Emblemas das quatro fações (forma + cor + símbolo). */
export function TeamEmblem({ team, size = 28 }: { team: string; size?: number }) {
  const s = size;
  switch (team) {
    case 'liga': return <svg viewBox="0 0 32 32" width={s} height={s} aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#D7773F" stroke="#E8CA99" strokeWidth="2" /><path d="M13 25 L14.4 12 L17.6 12 L19 25 Z" fill="#E8CA99" /><rect x="13.6" y="7" width="4.8" height="4.6" rx="1" fill="#fff6d8" /><path d="M18 9 L27 6 M18 10 L27 13" stroke="#fff6d8" strokeWidth="1.4" strokeLinecap="round" /></svg>;
    case 'heg': return <svg viewBox="0 0 32 32" width={s} height={s} aria-hidden="true"><path d="M16 2 L30 16 L16 30 L2 16 Z" fill="#9a4453" stroke="#A5AFB3" strokeWidth="2" /><path d="M10 19 L16 9 L22 19 L16 16.5 Z" fill="#dfe5e7" /></svg>;
    case 'cor': return <svg viewBox="0 0 32 32" width={s} height={s} aria-hidden="true"><path d="M16 3 L29 28 L3 28 Z" fill="#4f7fa8" stroke="#c9d8e6" strokeWidth="2" strokeLinejoin="round" /><path d="M11 24 C13 18 19 18 21 24 M16 13 L16 22" stroke="#e8eef4" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>;
    case 'mer': return <svg viewBox="0 0 32 32" width={s} height={s} aria-hidden="true"><rect x="3" y="3" width="26" height="26" rx="5" fill="#c9a640" stroke="#f3e2a8" strokeWidth="2" /><path d="M9 12 h14 v11 h-14 Z M9 12 l7 -4 l7 4" fill="none" stroke="#3a2a06" strokeWidth="2" strokeLinejoin="round" /><path d="M16 15 v5" stroke="#3a2a06" strokeWidth="2" /></svg>;
    default: return <svg viewBox="0 0 32 32" width={s} height={s} aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#8a969b" /></svg>;
  }
}
