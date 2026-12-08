// Miniatura de um mapa para o seletor: as rotas e os sistemas, desenhados a partir dos dados reais.
import React, { useMemo } from 'react';
import { MapKind, mapFor, generateMap, MapDef, galaxyCode, formatCode } from '../data/mapas';
import { isSaved, toggleGalaxy, galaxyLink } from './galaxias';

const LOY: Record<string, string> = { liga: '#D7773F', heg: '#9a4453' };
export function MapThumb({ kind, map }: { kind: MapKind; map?: MapDef }) {
  // "Galáxia nova" mostra três galáxias geradas sobrepostas, para dizer "muda sempre".
  const maps = useMemo(() => map ? [map] : kind === 'aleatorio' ? [generateMap(11), generateMap(29)] : [mapFor(kind, 1)], [kind, map]);
  return (
    <svg className="map-thumb" viewBox="0 0 360 540" aria-hidden="true">
      <rect width="360" height="540" rx="36" style={{ fill: 'var(--sky1, #12284a)' }} />
      {maps.map((m, mi) => (
        <g key={mi} opacity={maps.length > 1 ? (mi === 0 ? 1 : 0.35) : 1} transform={maps.length > 1 && mi === 1 ? 'translate(14 10)' : undefined}>
          {m.nebula && <path d={m.nebula} fill="#8a6fd1" opacity=".45" />}
          {m.routes.map(([a, b]) => { const A = m.systems.find(s => s.id === a)!, B = m.systems.find(s => s.id === b)!; const st = m.storm?.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
            return <line key={a + b} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={st ? '#b49cff' : '#6d90b5'} strokeWidth="7" strokeDasharray={st ? '16 10' : undefined} strokeLinecap="round" />; })}
          {m.systems.map(s => <circle key={s.id} cx={s.x} cy={s.y} r={16 + s.pop * 5} fill={s.loyal ? LOY[s.loyal] : `hsl(${s.hue} 30% 62%)`} stroke="#0b1016" strokeWidth="5" />)}
        </g>
      ))}
      {kind === 'aleatorio' && !map && <g transform="translate(286 470)"><rect x="-42" y="-42" width="84" height="84" rx="18" fill="#E8CA99" stroke="#0b1016" strokeWidth="6" /><circle cx="-16" cy="-16" r="9" fill="#0b1016" /><circle cx="16" cy="16" r="9" fill="#0b1016" /><circle cx="16" cy="-16" r="9" fill="#0b1016" /><circle cx="-16" cy="16" r="9" fill="#0b1016" /></g>}
    </svg>
  );
}

/** No fim da partida: o código da galáxia, para guardar ou partilhar. */
export function GalaxyShare({ map }: { map: MapDef }) {
  const seed = map.kind === 'aleatorio' ? Number(map.id.replace('galaxia-', '')) : NaN;
  const [saved, setSaved] = React.useState(() => !Number.isNaN(seed) && isSaved(seed));
  const [msg, setMsg] = React.useState<string | null>(null);
  if (Number.isNaN(seed)) return null;
  const code = galaxyCode(seed);
  const share = async () => {
    const url = galaxyLink(code); const text = `Joga esta galáxia no Farol Oculto: ${formatCode(code)}`;
    try { if (navigator.share) { await navigator.share({ title: 'Farol Oculto', text, url }); return; } } catch { /* cancelado */ return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); setMsg('Link copiado'); } catch { setMsg(formatCode(code)); }
    setTimeout(() => setMsg(null), 2200);
  };
  return (
    <div className="galaxy-share">
      <MapThumb kind="aleatorio" map={map} />
      <div className="gs-tx"><span>Esta galáxia</span><b>{formatCode(code)}</b></div>
      <div className="gs-btns">
        <button className="btn sm sec" aria-pressed={saved} onClick={() => setSaved(toggleGalaxy(seed))}>{saved ? 'Guardada' : 'Guardar'}</button>
        <button className="btn sm" onClick={share}>{msg ?? 'Partilhar'}</button>
      </div>
    </div>
  );
}
