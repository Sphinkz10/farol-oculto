// Retratos do elenco, estilo v3: bustos adultos em placa chanfrada, luz de cena quente e contraluz da fação.
// Cada líder tem uma silhueta própria (capacete, chapéu, capuz, gola, viseira) para se reconhecer pequeno.
import React from 'react';
import { LEAD } from '../engine/game';

type F = { skin: string; shade: string; eye?: string; brow?: string; mouth?: 'flat' | 'smirk' | 'stern'; narrow?: boolean; old?: boolean; jaw?: number };
function face(o: F) {
  const eye = o.eye ?? '#17110e', brow = o.brow ?? eye, j = o.jaw ?? 0;
  const ey = o.narrow ? 1.6 : 2.4;
  const mouth = o.mouth === 'smirk' ? 'M45.5 60.5 C48.5 61.6 52 61.2 55.5 59' : o.mouth === 'stern' ? 'M45 61 H55' : 'M45.5 60.5 C48.5 61.8 51.5 61.8 54.5 60.5';
  return `<path d="M${36 - j} 34 C${36 - j} 22 ${64 + j} 22 ${64 + j} 34 L${64 + j} 50 C${64 + j} 62 56 70 50 70 C44 70 ${36 - j} 62 ${36 - j} 50 Z" fill="${o.skin}"/>
<path d="M50 70 C56 70 ${64 + j} 62 ${64 + j} 50 L${64 + j} 36 C60 44 58 56 50 62 Z" fill="${o.shade}" opacity=".55"/>
<path d="M40.5 46 C42 ${46 - ey} 45 ${46 - ey} 46.5 46 C45 ${46 + ey * .5} 42 ${46 + ey * .5} 40.5 46 Z M53.5 46 C55 ${46 - ey} 58 ${46 - ey} 59.5 46 C58 ${46 + ey * .5} 55 ${46 + ey * .5} 53.5 46 Z" fill="${eye}"/>
<path d="M39.5 ${o.narrow ? 42.6 : 42} C42 40.5 45 40.5 47 ${o.narrow ? 42.4 : 41.6} M53 ${o.narrow ? 42.4 : 41.6} C55 40.5 58 40.5 60.5 ${o.narrow ? 42.6 : 42}" stroke="${brow}" stroke-width="1.7" fill="none" stroke-linecap="round"/>
<path d="M50 47 L48.5 55 C49.5 56 51 56 52 55.4" stroke="${o.shade}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
<path d="${mouth}" stroke="#4a241e" stroke-width="1.6" fill="none" stroke-linecap="round"/>
${o.old ? `<path d="M41 52 C42 55 43 56 44.5 57 M59 52 C58 55 57 56 55.5 57 M44 38.5 C46 38 48 38 49 38.4" stroke="${o.shade}" stroke-width="1" fill="none" opacity=".8"/>` : ''}`;
}
const body = (c: string, c2: string) => `<path d="M14 100 C16 80 30 72 50 72 C70 72 84 80 86 100 Z" fill="${c}"/><path d="M14 100 C16 84 26 76 36 74 L42 100 Z" fill="${c2}"/>`;

const RIM: Record<string, string> = { liga: '#ffb067', heg: '#ff6a7e' };
const BG: Record<string, [string, string]> = {
  ilda: ['#3a2416', '#120b07'], bento: ['#2c2a1c', '#0d0c08'], mira: ['#16303a', '#071116'], nadia: ['#1c2430', '#07090d'], saul: ['#352816', '#100b05'],
  oren: ['#2a1218', '#0a0406'], vexa: ['#24262c', '#08090b'], ines: ['#2e1016', '#0b0305'], tobias: ['#1a1418', '#060406'], rhea: ['#1d2228', '#070809'],
};

function art(id: string, rim: string): string {
  switch (id) {
    case 'ilda': return `${body('#c4581d', '#7d3510')}<path d="M38 72 H62 L60 80 H40 Z" fill="#2b2d33"/><rect x="44" y="84" width="12" height="6" rx="1" fill="#ddd5c3"/><path d="M22 88 H34 M66 88 H78" stroke="#ddd5c3" stroke-width="2"/>
${face({ skin: '#d49a74', shade: '#7c4a33' })}
<path d="M33 40 C31 20 69 20 67 40 C66 30 60 25 50 25 C40 25 34 30 33 40 Z" fill="#8a3a1a"/>
<path d="M30 42 C28 16 72 16 70 42 L67 44 C67 26 60 21 50 21 C40 21 33 26 33 44 Z" fill="#e6dfcf" stroke="#1b1a17" stroke-width="1"/>
<path d="M34 24 C40 16 60 16 66 24 L64 29 C58 23 42 23 36 29 Z" fill="#253038"/>
<rect x="27" y="38" width="6" height="12" rx="2" fill="#a59c88"/><rect x="67" y="38" width="6" height="12" rx="2" fill="#a59c88"/>`;
    case 'bento': return `${body('#4a3a26', '#2a2016')}<path d="M50 72 L40 100 H60 Z" fill="#2a2016"/><path d="M34 70 C40 78 60 78 66 70 L68 80 C60 86 40 86 32 80 Z" fill="#8a2f2a"/>
${face({ skin: '#b9805a', shade: '#5e3a26', mouth: 'smirk' })}
<path d="M37 52 C38 64 44 72 50 72 C56 72 62 64 63 52 C60 60 56 63 50 63 C44 63 40 60 37 52 Z" fill="#2b2119"/><path d="M44 60 C47 58.5 53 58.5 56 60" stroke="#2b2119" stroke-width="3" stroke-linecap="round"/>
<path d="M33 40 C32 30 38 26 50 26 C62 26 68 30 67 40 C62 37 38 37 33 40 Z" fill="#000" opacity=".45"/>
<ellipse cx="50" cy="36" rx="34" ry="7" fill="#3a2c1c"/><path d="M34 35 C34 18 66 18 66 35 Z" fill="#4a3a26"/><path d="M34 31 H66 V35 H34 Z" fill="#8a6a3a"/>`;
    case 'mira': return `${body('#2e4a52', '#183036')}<path d="M50 74 L46 100 H54 Z" fill="#183036"/>
<path d="M26 100 C24 70 30 30 50 26 C70 30 76 70 74 100 L66 100 C68 72 64 46 50 42 C36 46 32 72 34 100 Z" fill="#1f363d"/>
${face({ skin: '#c99a7e', shade: '#6e4a3a' })}
<path d="M35 44 C34 32 40 27 50 27 C60 27 66 32 65 44 C62 36 58 33 50 33 C42 33 38 36 35 44 Z" fill="#2a1a14"/>
<rect x="37" y="33" width="11" height="7" rx="3" fill="#ffb547" stroke="#1b1a17" stroke-width="1.5"/><rect x="52" y="33" width="11" height="7" rx="3" fill="#ffb547" stroke="#1b1a17" stroke-width="1.5"/><path d="M48 36 H52" stroke="#1b1a17" stroke-width="2"/>
<path d="M64 46 C70 46 70 56 64 56" stroke="#a59c88" stroke-width="2.4" fill="none"/><path d="M64 56 L58 60" stroke="#a59c88" stroke-width="1.6"/><circle cx="57.5" cy="60.5" r="1.6" fill="#5ad2ff"/>`;
    case 'nadia': return `${body('#262a33', '#15181d')}
<path d="M24 100 C22 66 28 24 50 20 C72 24 78 66 76 100 L68 100 C70 70 66 44 50 40 C34 44 30 70 32 100 Z" fill="#30353f"/>
${face({ skin: '#d8ae90', shade: '#6e4a3a', narrow: true, mouth: 'stern' })}
<path d="M36 54 C40 52 60 52 64 54 L63 66 C58 72 42 72 37 66 Z" fill="#1d2027"/><path d="M38 58 H62 M39 62 H61" stroke="#3a3f4a" stroke-width="1.2"/>
<path d="M32 44 C30 26 40 21 50 21 C60 21 70 26 68 44 C64 32 58 29 50 29 C42 29 36 32 32 44 Z" fill="#1d2027"/>
<path d="M33 48 C30 46 29 40 33 38" stroke="#5ad2ff" stroke-width="2" fill="none"/><circle cx="32" cy="48" r="1.8" fill="#5ad2ff"/>`;
    case 'saul': return `${body('#6b5028', '#4a3618')}<path d="M36 74 L40 100 H46 L44 76 Z M64 74 L60 100 H54 L56 76 Z" fill="#8a6a3a"/><rect x="58" y="84" width="9" height="12" rx="1" fill="#2b2d33"/><path d="M60 88 H65" stroke="#ffb547" stroke-width="1.5"/>
${face({ skin: '#9c6a4e', shade: '#4e3020', jaw: 2, mouth: 'flat' })}
<path d="M36 52 C37 66 44 73 50 73 C56 73 63 66 64 52 C60 61 56 64 50 64 C44 64 40 61 36 52 Z" fill="#3a2a1e"/>
<path d="M35 38 C34 27 41 23 50 23 C59 23 66 27 65 38 C62 32 56 30 50 30 C44 30 38 32 35 38 Z" fill="#5e3e2a"/>
<path d="M34 40 H66 V48 H34 Z" fill="#2b2d33"/><circle cx="43" cy="44" r="4.6" fill="#1a3a2a" stroke="#8a8f98" stroke-width="1.6"/><circle cx="57" cy="44" r="4.6" fill="#1a3a2a" stroke="#8a8f98" stroke-width="1.6"/><path d="M40.5 42.5 L42 41.5 M54.5 42.5 L56 41.5" stroke="#9fffd0" stroke-width="1" opacity=".8"/>`;
    case 'oren': return `${body('#1d1418', '#0e090b')}<path d="M34 72 L50 80 L66 72 L64 100 H36 Z" fill="#2a1d22"/><path d="M42 74 L50 86 L58 74" stroke="#c2283f" stroke-width="2.4" fill="none"/><circle cx="40" cy="88" r="2" fill="#b9a888"/><circle cx="40" cy="94" r="2" fill="#b9a888"/>
<path d="M34 64 L38 76 H62 L66 64 L62 70 H38 Z" fill="#3a2a30"/>
${face({ skin: '#ead0b8', shade: '#8a6a58', old: true, mouth: 'flat', brow: '#8a8f98' })}
<path d="M35 42 C33 26 42 21 50 21 C60 21 67 26 65 42 C63 31 58 27 50 27 C43 27 37 31 35 42 Z" fill="#b8bcc2"/><path d="M38 30 C44 26 56 26 62 30" stroke="#e9ecef" stroke-width="1.2" fill="none"/>
<circle cx="56.5" cy="46" r="4.8" fill="none" stroke="#d8dce2" stroke-width="1.6"/><path d="M60.5 49 C62 56 61 64 58 70" stroke="#d8dce2" stroke-width=".8" fill="none"/><path d="M54 44 L56 43" stroke="#fff" stroke-width="1.2"/>`;
    case 'vexa': return `${body('#3c4549', '#20262c')}
<path d="M28 74 L36 64 H64 L72 74 L70 86 H30 Z" fill="#5d686d" stroke="#0b0c0f" stroke-width="1"/><path d="M32 74 H68 M34 80 H66" stroke="#2a2f33" stroke-width="1.4"/><path d="M36 64 L50 70 L64 64" stroke="#c2283f" stroke-width="2.4" fill="none"/>
${face({ skin: '#cf9a78', shade: '#6e4430', narrow: true, mouth: 'stern', jaw: 1 })}
<path d="M58 40 L62 54" stroke="#e8b8a0" stroke-width="1.2" opacity=".8"/>
<path d="M35 40 C34 30 40 27 50 27 C60 27 66 30 65 40 C62 36 56 34 50 34 C44 34 38 36 35 40 Z" fill="#2a1e1a"/>
<path d="M31 36 C31 22 69 22 69 36 Z" fill="#1d2025"/><path d="M28 36 H72 L70 40 H30 Z" fill="#14161a"/><path d="M33 33 H67" stroke="#c2283f" stroke-width="2.2"/><path d="M47 25 L50 22 L53 25 L50 28 Z" fill="#d8b46a"/>`;
    case 'ines': return `${body('#4a1c26', '#2e0f17')}
<path d="M18 84 L30 76 H42 L36 86 Z M82 84 L70 76 H58 L64 86 Z" fill="#c8a45a" stroke="#0b0c0f" stroke-width="1"/><path d="M20 84 L34 85 M80 84 L66 85" stroke="#8a6a2a" stroke-width="2"/><path d="M38 74 H62 L60 82 H40 Z" fill="#1d0a10"/>
${face({ skin: '#8a5a3f', shade: '#3e2416', mouth: 'stern', brow: '#120c0a' })}
<path d="M36 42 C35 31 41 27 50 27 C59 27 65 31 64 42 C61 36 57 34 50 34 C43 34 39 36 36 42 Z" fill="#120c0a"/>
<path d="M32 36 C30 24 46 20 58 22 C68 24 72 30 70 36 Z" fill="#6e1020"/><path d="M32 36 H70" stroke="#0b0c0f" stroke-width="1.5"/><circle cx="40" cy="31" r="2.4" fill="#c8a45a"/>`;
    case 'tobias': return `${body('#1a141f', '#0e0a12')}
<path d="M32 76 L36 56 L42 66 L50 74 L58 66 L64 56 L68 76 Z" fill="#2a2230" stroke="#0b0c0f" stroke-width="1"/><path d="M36 56 L42 66 M64 56 L58 66" stroke="#c2283f" stroke-width="1.6"/><rect x="47" y="86" width="6" height="6" rx="1" fill="#b9a888"/>
${face({ skin: '#ecd2bd', shade: '#8a6a5a', narrow: true, mouth: 'smirk', eye: '#2a1e2a', brow: '#6a5a60' })}
<path d="M36 40 C35 27 42 22 50 22 C58 22 65 27 64 40 C62 31 57 28 50 28 C43 28 38 31 36 40 Z" fill="#d8c0ae"/>
<path d="M40 30 L44 26 M60 30 L56 26 M50 23 V28" stroke="#8a2a3a" stroke-width="1.4" opacity=".8"/>`;
    case 'rhea': return `${body('#343d46', '#20262c')}<path d="M30 74 H70 L72 86 H28 Z" fill="#4a5560" stroke="#0b0c0f" stroke-width="1"/><path d="M40 78 H60" stroke="#c2283f" stroke-width="2"/>
${face({ skin: '#c08c6c', shade: '#5e3a28', mouth: 'stern' })}
<path d="M30 46 C28 18 72 18 70 46 L66 46 C66 30 60 26 50 26 C40 26 34 30 34 46 Z" fill="#4a5560" stroke="#0b0c0f" stroke-width="1"/>
<path d="M33 40 H67 L65 50 H35 Z" fill="#12151a" stroke="#0b0c0f" stroke-width="1"/><path d="M37 45 H63" stroke="#ff4d5e" stroke-width="2.4"/><path d="M37 45 H63" stroke="#ffb0b8" stroke-width=".8"/><circle cx="57" cy="45" r="2.6" fill="none" stroke="#ff4d5e" stroke-width="1"/>
<path d="M66 40 L74 36 V48 L68 48" fill="#343d46" stroke="#0b0c0f" stroke-width="1"/><circle cx="72" cy="42" r="1.4" fill="#ff4d5e"/>`;
  }
  return '';
}

export function PortraitArt({ id, size = 48, title, frame = true }: { id: string; size?: number; title?: string; frame?: boolean }) {
  const l = LEAD[id]; const f = l.faction; const uid = `p-${id}-${size}-${frame ? 1 : 0}`;
  const [b0, b1] = BG[id] ?? ['#222', '#000'];
  const c = 10; const cut = `M${c} 0 H100 V${100 - c} L${100 - c} 100 H0 V${c} Z`;
  const html = `<defs><radialGradient id="${uid}b" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="${b0}"/><stop offset="1" stop-color="${b1}"/></radialGradient>
<radialGradient id="${uid}v" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
<clipPath id="${uid}c"><path d="${cut}"/></clipPath></defs>
<g clip-path="url(#${uid}c)"><rect width="100" height="100" fill="url(#${uid}b)"/><circle cx="${f === 'liga' ? 22 : 78}" cy="18" r="40" fill="${RIM[f]}" opacity=".08"/>${art(id, RIM[f])}<rect width="100" height="100" fill="url(#${uid}v)"/></g>
${frame ? `<path d="${cut}" fill="none" stroke="${f === 'liga' ? '#e3742b' : '#c2283f'}" stroke-width="2.4" opacity=".85"/><path d="M0 ${c} L${c} 0" stroke="#ddd5c3" stroke-width="1.5" opacity=".5"/>` : ''}`;
  return <svg className="portrait" viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={title ?? `${l.title} ${l.name}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Emblemas das quatro fações: forma + cor + símbolo, em chapa de metal. */
export function TeamEmblem({ team, size = 28 }: { team: string; size?: number }) {
  const s = size; const plate = (fill: string, d: string, body: React.ReactNode) => <svg viewBox="0 0 32 32" width={s} height={s} aria-hidden="true"><path d={d} fill={fill} stroke="#0b0c0f" strokeWidth="1.4" />{body}</svg>;
  switch (team) {
    case 'liga': return plate('#e3742b', 'M8 2 H24 L30 8 V24 L24 30 H8 L2 24 V8 Z', <><path d="M13 25 L14.4 12 L17.6 12 L19 25 Z" fill="#1d0d03" /><rect x="13.6" y="7" width="4.8" height="4.6" fill="#fff3d6" /><path d="M18 9 L26 6.5 V11.5 L18 10.4 Z" fill="#fff3d6" opacity=".7" /></>);
    case 'heg': return plate('#c2283f', 'M16 2 L30 16 L16 30 L2 16 Z', <path d="M10 19 L16 8.5 L22 19 L16 16 Z" fill="#f2e6e8" />);
    case 'cor': return plate('#3f7fb8', 'M16 3 L29 28 H3 Z', <path d="M11 24 C13 18 19 18 21 24 M16 12 L16 21" stroke="#e8eef4" strokeWidth="2" fill="none" strokeLinecap="round" />);
    case 'mer': return plate('#d9a43a', 'M16 2 L28 9 V23 L16 30 L4 23 V9 Z', <circle cx="16" cy="16" r="6" fill="none" stroke="#1d1203" strokeWidth="2.4" />);
  }
  return null;
}
