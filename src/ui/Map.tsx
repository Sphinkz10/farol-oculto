// Mapa galáctico em camadas: pintura, rotas, planetas, rótulos, peças, áreas de toque.
import React, { useMemo, useRef, useState, useEffect } from 'react';
import { LEADERS, REGIONS, Faction, RegionId } from '../data/regras';
import { topo, routeKey } from '../data/mapas';
import { traitOf } from '../data/regras';
import { TraitGlyph } from './Ajudas';
import { View } from '../engine/game';
import { FarolGlyph } from './art';

export type MapStyle = 'A' | 'B' | 'C';
interface Props {
  view: View; selected: string | null; onSelect: (id: string) => void;
  marks?: Set<string>; sources?: Set<string>; eliminated?: Set<string>; heat?: Record<string, number>;
  signalRegion?: string | null; style?: MapStyle; interactive?: boolean;
  tokens?: Record<string, { color: string; shape: 'circle' | 'diamond'; n: number; ring?: boolean }[]>;
  cargo?: Record<string, number>;
  flights?: { id: string; from: string; to: string; color: string }[];
  ping?: { id: string; key: number } | null;
  exit?: string;
}
const W = 360, H = 540;

function seeded(n: number) { let t = n; return () => { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; }; }
const STARS = (() => { const r = seeded(9); return Array.from({ length: 140 }, () => ({ x: r() * W, y: r() * H, s: r() * 1.3 + 0.2, o: r() * 0.7 + 0.2 })); })();

export function GalaxyMap({ view, selected, onSelect, marks, sources, eliminated, heat, signalRegion, style = 'A', interactive = true, tokens, cargo, flights, ping, exit }: Props) {
  const [tf, setTf] = useState({ k: 1, x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ moved: number; startDist?: number; startK?: number } | null>(null);
  const scale = style === 'B' ? 1.3 : style === 'C' ? 0.9 : 1.1;
  // Em ecrãs baixos o mapa encolhe: rótulos e peças crescem para continuarem legíveis.
  const [fit, setFit] = useState(1);
  useEffect(() => {
    const el = svgRef.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); if (r.width) setFit(Math.min(r.width / W, r.height / H)); });
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const ui = Math.max(1, Math.min(1.45, 0.95 / (fit * tf.k || 1)));

  useEffect(() => { (window as any).__mapReset = () => setTf({ k: 1, x: 0, y: 0 }); }, []);
  useEffect(() => {
    const h = (e: Event) => { const d = (e as CustomEvent).detail; if (d === 'in') setTf(t => clampTf({ ...t, k: Math.min(2.6, t.k * 1.3) })); else if (d === 'out') setTf(t => clampTf({ ...t, k: Math.max(1, t.k / 1.3) })); else if (d === 'reset') setTf({ k: 1, x: 0, y: 0 }); else if (typeof d === 'object' && d.focus) focus(d.focus); };
    window.addEventListener('mapcmd', h); return () => window.removeEventListener('mapcmd', h);
  });
  function clampTf(t: { k: number; x: number; y: number }) {
    const maxX = (W * t.k - W) / 2 + 30, maxY = (H * t.k - H) / 2 + 30;
    return { k: t.k, x: Math.max(-maxX, Math.min(maxX, t.x)), y: Math.max(-maxY, Math.min(maxY, t.y)) };
  }
  const T = topo(view); const SYSTEMS = T.systems; const map = view.map; const layout = map?.layout ?? 'bandas';
  const closed = new Set(view.closed ?? []); const stormy = new Set((map?.storm ?? []).map(([a, b]) => routeKey(a, b)));
  function focus(id: string) { const s = SYSTEMS.find(x => x.id === id); if (!s) return; setTf(t => { const k = Math.max(t.k, 1.6); return clampTf({ k, x: (W / 2 - s.x) * k, y: (H / 2 - s.y) * k }); }); }
  const toSvg = (dx: number) => { const el = svgRef.current; if (!el) return dx; const r = el.getBoundingClientRect(); return dx * Math.max(W / r.width, H / r.height); };

  const onDown = (e: React.PointerEvent) => { if (!interactive) return; (e.currentTarget as Element).setPointerCapture?.(e.pointerId); ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!drag.current) drag.current = { moved: 0 };
    if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; drag.current.startDist = Math.hypot(a.x - b.x, a.y - b.y); drag.current.startK = tf.k; } };
  const onMove = (e: React.PointerEvent) => {
    const p = ptrs.current.get(e.pointerId); if (!p || !drag.current) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current.moved += Math.abs(dx) + Math.abs(dy);
    if (ptrs.current.size === 2 && drag.current.startDist) { const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); setTf(t => clampTf({ ...t, k: Math.max(1, Math.min(2.6, drag.current!.startK! * d / drag.current!.startDist!)) })); }
    else if (tf.k > 1.01) setTf(t => clampTf({ ...t, x: t.x + toSvg(dx), y: t.y + toSvg(dy) }));
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current; ptrs.current.delete(e.pointerId);
    if (ptrs.current.size === 0) {
      if (d && d.moved < 8) { const el = (document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest('[data-sys]'); const id = el?.getAttribute('data-sys'); if (id) onSelect(id); }
      drag.current = null;
    }
  };
  const onWheel = (e: React.WheelEvent) => { if (!interactive) return; setTf(t => clampTf({ ...t, k: Math.max(1, Math.min(2.6, t.k * (e.deltaY < 0 ? 1.12 : 1 / 1.12))) })); };

  const routes = useMemo(() => (map?.routes ?? []).map(([a, b]) => [T.sys[a], T.sys[b]] as const), [map?.id]);
  const labels: [RegionId, number, number, 'start' | 'middle'][] = layout === 'anel'
    ? [['interior', -6, 478, 'start'], ['media', -6, 495, 'start'], ['orla', -6, 512, 'start']]
    : layout === 'invertido' ? [['orla', -6, 18, 'start'], ['media', -6, 220, 'start'], ['interior', -6, 512, 'start']]
    : [['interior', -6, 18, 'start'], ['media', -6, 220, 'start'], ['orla', -6, 512, 'start']];
  const me = view.me;
  const leaderPins: Record<string, string[]> = {};
  for (const l of LEADERS) { const at = view.leaderAt[l.id]; if (at) (leaderPins[at] ??= []).push(l.id); }

  const HOLO = '#5ad2ff';
  const ring = (cx: number, cy: number, r: number) => `M${cx - r} ${cy - r * .55} V${cy - r} H${cx - r * .55} M${cx + r * .55} ${cy - r} H${cx + r} V${cy - r * .55} M${cx + r} ${cy + r * .55} V${cy + r} H${cx + r * .55} M${cx - r * .55} ${cy + r} H${cx - r} V${cy + r * .55}`;
  return (
    <svg ref={svgRef} className="map" viewBox={`-14 4 ${W + 28} ${H - 22}`} preserveAspectRatio="xMidYMid meet"
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel} aria-label="Mesa tática">
      <defs>
        <radialGradient id="tbl" cx=".5" cy=".45" r=".65"><stop offset="0" stopColor="#0f2a3a" /><stop offset="1" stopColor="#03080c" /></radialGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" /></filter>
        <filter id="glow6" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id="mblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26" /></filter>
        <radialGradient id="vign" cx=".5" cy=".5" r=".75"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".7" /></radialGradient>
        {SYSTEMS.map(s => (
          <React.Fragment key={s.id}>
            <radialGradient id={`pl-${s.id}`} cx=".32" cy=".28" r=".85"><stop offset="0" stopColor={`hsl(${s.hue} 45% 78%)`} /><stop offset=".45" stopColor={`hsl(${s.hue} 38% 48%)`} /><stop offset=".85" stopColor={`hsl(${s.hue} 45% 16%)`} /><stop offset="1" stopColor="#020304" /></radialGradient>
            <clipPath id={`cp-${s.id}`}><circle cx={s.x} cy={s.y} r={(11 + s.pop * 3) * scale} /></clipPath>
          </React.Fragment>
        ))}
      </defs>
      <g style={{ transform: `translate(${W / 2 + tf.x}px, ${H / 2 + tf.y}px) scale(${tf.k}) translate(${-W / 2}px, ${-H / 2}px)`, transition: drag.current?.moved ? 'none' : 'transform .5s cubic-bezier(.2,.7,.2,1)' }}>
        {/* mesa: fundo, grelha, anéis de alcance e zonas das regiões */}
        <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="url(#tbl)" />
        {Array.from({ length: 16 }, (_, i) => <path key={'gx' + i} d={`M${-30 + i * 30} -60 V${H + 60}`} stroke={HOLO} strokeOpacity=".06" />)}
        {Array.from({ length: 22 }, (_, i) => <path key={'gy' + i} d={`M-60 ${i * 30} H${W + 60}`} stroke={HOLO} strokeOpacity=".06" />)}
        {layout === 'anel'
          ? [0.53, 0.81].map(k => <ellipse key={k} cx={W / 2} cy={280} rx={150 * k} ry={222 * k} fill="none" stroke={HOLO} strokeOpacity=".22" strokeDasharray="3 6" />)
          : <><rect x={-200} y={202} width={W + 400} height={170} fill={HOLO} opacity=".035" /><path d={`M-200 202 H${W + 200} M-200 372 H${W + 200}`} stroke={HOLO} strokeOpacity=".2" strokeDasharray="3 6" /></>}
        {STARS.map((st, i) => <circle key={i} cx={st.x} cy={st.y} r={st.s * 0.6} fill="#cfefff" opacity={st.o * 0.35} />)}
        {map?.nebula && <g className="nebula">
          <path d={map.nebula} fill="#8a6fd1" opacity=".35" filter="url(#mblur)" />
          <path d={map.nebula} fill="none" stroke="#b49cff" strokeOpacity=".35" strokeDasharray="2 5" />
        </g>}
        {labels.map(([r, x, y, anchor]) => (
          <g key={r}>
            <text x={x} y={y} textAnchor={anchor} fontFamily="Saira Semi Condensed" fontWeight="700" fontSize={9 * ui} letterSpacing="2.2" fill={signalRegion === r ? '#ffb547' : HOLO} opacity={signalRegion === r ? 1 : .6}>{REGIONS[r].toUpperCase()}{layout === 'anel' ? ({ interior: ' · CENTRO', media: ' · MEIO', orla: ' · FORA' } as Record<string, string>)[r] : ''}{signalRegion === r ? ' · SINAL' : ''}</text>
          </g>
        ))}
        {/* hiperfaixas */}
        {routes.map(([a, b]) => {
          const hot = selected && sources && ((a.id === selected && sources.has(b.id)) || (b.id === selected && sources.has(a.id)));
          const k = routeKey(a.id, b.id);
          if (closed.has(k)) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; return <g key={k} className="route-closed">
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#ff4d5e" strokeWidth={1.3} strokeDasharray="3 6" opacity=".6" />
            <g transform={`translate(${mx} ${my}) scale(${ui})`}><path d="M0 -9 L8 -4.5 V4.5 L0 9 L-8 4.5 V-4.5 Z" fill="#14070a" stroke="#ff4d5e" strokeWidth="1.4" /><path d="M1.5 -5 L-3 1 L0 1 L-1.5 5 L3 -1 L0 -1 Z" fill="#ffb547" /></g>
          </g>; }
          const st = stormy.has(k);
          return <g key={k}>
            {hot && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={HOLO} strokeWidth={5} opacity=".5" filter="url(#glow)" />}
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={hot ? '#d6f6ff' : st ? '#b49cff' : HOLO} strokeWidth={hot ? 2 : 1.2} strokeOpacity={hot ? 1 : st ? .75 : .38} strokeDasharray={st && !hot ? '6 4' : undefined} strokeLinecap="round" />
          </g>;
        })}
        {/* sistemas */}
        {SYSTEMS.map(s => {
          const r = (11 + s.pop * 3) * scale; const sh = view.ships[s.id]; const loyal = view.loyalty[s.id];
          const isSel = selected === s.id; const marked = marks?.has(s.id); const src = sources?.has(s.id); const elim = eliminated?.has(s.id);
          const farolHere = view.farol === s.id; const hp = heat?.[s.id] ?? 0;
          const col = loyal === 'liga' ? '#e3742b' : loyal === 'heg' ? '#c2283f' : null;
          return (
            <g key={s.id} data-sys={s.id} role="button" tabIndex={interactive ? 0 : -1} aria-label={`${s.name}, ${REGIONS[s.region]}${view.v2 && traitOf(s.id) ? `, ${traitOf(s.id)}` : ''}${sh.liga ? `, ${sh.liga} naves da Liga` : ''}${sh.heg ? `, ${sh.heg} naves da Hegemonia` : ''}${marked ? ', disponível' : ''}`}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(s.id); } }} style={{ cursor: 'pointer', outline: 'none' }} opacity={elim ? 0.4 : 1}>
              <circle cx={s.x} cy={s.y} r={Math.max(26, r + 12)} fill="transparent" />
              {hp > 0.05 && <circle cx={s.x} cy={s.y} r={r + 12} fill="#ff3b52" opacity={Math.min(0.5, hp * 1.4)} filter="url(#glow6)" />}
              <circle cx={s.x} cy={s.y} r={r + 5} fill={`hsl(${s.hue} 70% 60%)`} opacity=".16" filter="url(#glow6)" />
              {s.ring && <ellipse cx={s.x} cy={s.y} rx={r * 1.75} ry={r * 0.42} fill="none" stroke={`hsl(${s.hue} 40% 75%)`} strokeWidth="1.6" opacity=".55" transform={`rotate(-16 ${s.x} ${s.y})`} />}
              <circle cx={s.x} cy={s.y} r={r} fill={`url(#pl-${s.id})`} />
              <g clipPath={`url(#cp-${s.id})`} opacity=".38">{Array.from({ length: s.bands ?? 1 }, (_, i) => <path key={i} d={`M${s.x - r} ${s.y - r * .5 + i * r * .42} Q${s.x} ${s.y - r * .3 + i * r * .42 + (i % 2) * 3} ${s.x + r} ${s.y - r * .52 + i * r * .42}`} stroke={`hsl(${s.hue} 30% 22%)`} strokeWidth={1.2 + (i % 2)} fill="none" />)}</g>
              <path d={`M${s.x - r * .92} ${s.y + r * .25} A${r} ${r} 0 0 0 ${s.x + r * .35} ${s.y + r * .94}`} stroke={`hsl(${s.hue} 80% 82%)`} strokeWidth="1.3" fill="none" opacity=".7" />
              {s.ring && <path d={`M${s.x - r * 1.62} ${s.y + r * 0.42} Q ${s.x} ${s.y + r * 0.9} ${s.x + r * 1.62} ${s.y - r * 0.5}`} fill="none" stroke={`hsl(${s.hue} 40% 78%)`} strokeWidth="1.8" opacity=".75" />}
              {col && <circle cx={s.x} cy={s.y} r={r + 4} fill="none" stroke={col} strokeWidth="2.2" strokeDasharray={`${(r + 4) * 1.25} ${(r + 4) * .32}`} />}
              {src && !isSel && <circle cx={s.x} cy={s.y} r={r + 8} fill="none" stroke={HOLO} strokeWidth="1.4" opacity=".7" />}
              {marked && !isSel && <circle cx={s.x} cy={s.y} r={r + 8} fill="none" stroke={HOLO} strokeWidth="2" strokeDasharray="4 4" className="mark-spin" style={{ transformOrigin: `${s.x}px ${s.y}px` }} />}
              {isSel && <><path d={ring(s.x, s.y, r + 11)} stroke="#ffb547" strokeWidth="2.4" fill="none" /><circle cx={s.x} cy={s.y} r={r + 11} fill="#ffb547" opacity=".08" /></>}
              {elim && <path d={`M${s.x - r} ${s.y + r} L${s.x + r} ${s.y - r}`} stroke="#ff4d5e" strokeWidth="2" strokeLinecap="round" opacity=".8" />}
              {farolHere && <><circle cx={s.x} cy={s.y} r={r + 10} fill="#ffb547" opacity=".22" filter="url(#glow6)" /><FarolGlyph x={s.x} y={s.y + 1} s={0.8} /></>}
              {view.v2 && traitOf(s.id) && <g transform={`translate(${s.x} ${s.y - r - 9 * ui}) scale(${ui})`} style={{ color: '#ffb547' }}>
                <path d="M0 -8.5 L7.4 -4.25 V4.25 L0 8.5 L-7.4 4.25 V-4.25 Z" fill="#05080c" stroke="#ffb547" strokeWidth="1.3" /><g transform="translate(-6 -6)"><TraitGlyph t={traitOf(s.id)!} size={12} /></g>
              </g>}
              <text x={s.x} y={s.y + r + (style === 'B' ? 15 : 13) * ui} textAnchor="middle" fontFamily="Saira Condensed" fontWeight="700" fontSize={(style === 'B' ? 11.5 : 10.5) * ui} letterSpacing="1" fill={isSel ? '#ffe1b0' : '#e9f7ff'} stroke="#03080c" strokeWidth="3" paintOrder="stroke">{s.name.toUpperCase()}</text>
              {!tokens && sh.liga > 0 && <Fleet f="liga" n={sh.liga} x={s.x - r - 8} y={s.y - r * 0.6} k={ui} />}
              {!tokens && sh.heg > 0 && <Fleet f="heg" n={sh.heg} x={s.x + r + 8} y={s.y - r * 0.6} k={ui} />}
              {(tokens?.[s.id] ?? []).map((t, i, all) => {
                const ang = (-150 + (all.length === 1 ? 0 : i * Math.min(48, 300 / all.length))) * Math.PI / 180;
                const tx = s.x + Math.cos(ang) * (r + 9 * ui), ty = s.y + Math.sin(ang) * (r + 9 * ui);
                return <GenChip key={i} {...t} x={tx} y={ty} k={ui} />;
              })}
              {cargo?.[s.id] && <g transform={`translate(${s.x + r + 7} ${s.y + r * 0.45}) scale(${ui})`}><path d="M-9 -5 L-5 -9 H9 V5 L5 9 H-9 Z" fill="#ffb547" stroke="#1d1203" strokeWidth="1.4" /><text y="4" textAnchor="middle" fontFamily="Saira Condensed" fontSize="11" fontWeight="800" fill="#1d1203">{cargo[s.id]}</text></g>}
            </g>
          );
        })}
        {(flights ?? []).map(f => {
          const a = SYSTEMS.find(x => x.id === f.from), b = SYSTEMS.find(x => x.id === f.to); if (!a || !b) return null;
          const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
          return <g key={f.id} transform={`translate(${a.x} ${a.y})`}>
            <line x1={0} y1={0} x2={b.x - a.x} y2={b.y - a.y} stroke={f.color} strokeWidth="2" strokeDasharray="3 5" className="trail" />
            <g className="fly" style={{ ['--dx' as any]: `${b.x - a.x}px`, ['--dy' as any]: `${b.y - a.y}px` }}>
              <g transform={`rotate(${ang})`}><circle cx={-12} r="5" fill="#ffd49a" opacity=".6" filter="url(#glow)" /><path d="M-10 -6 L12 0 L-10 6 L-6 0 Z" fill={f.color} stroke="#05080c" strokeWidth="1.2" /></g>
            </g>
          </g>;
        })}
        {exit && T.sys[exit] && <g className="exit-mark" pointerEvents="none" transform={`translate(${T.sys[exit].x} ${T.sys[exit].y})`}>
          <circle r={30} fill="none" stroke="#7fd8ff" strokeWidth="2.5" strokeDasharray="6 5" className="mark-spin" />
          <circle r={38} fill="none" stroke="#7fd8ff" strokeOpacity=".35" strokeWidth="1.5" />
          <text y={-44} textAnchor="middle" fontSize={15 * ui} fontWeight="800" fill="#bfeeff" style={{ letterSpacing: '.14em' }}>SAÍDA</text>
        </g>}
        {ping && T.sys[ping.id] && <circle key={ping.key} className="ping" cx={T.sys[ping.id].x} cy={T.sys[ping.id].y} r={22} fill="none" stroke={view.me === 'liga' ? '#ff4d5e' : '#ffb547'} strokeWidth="3" pointerEvents="none" />}
        <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="url(#vign)" pointerEvents="none" />
      </g>
    </svg>
  );
}

/** Frota: uma nave da fação e o número de naves numa placa. */
function Fleet({ f, n, x, y, k = 1 }: { f: Faction; n: number; x: number; y: number; k?: number }) {
  const col = f === 'liga' ? '#e3742b' : '#c2283f', dark = f === 'liga' ? '#5a2408' : '#3a0610';
  const shape = f === 'liga' ? 'M-9 0 L6 -5 L11 0 L6 5 Z M-2 -3 L1 -9 L4 -3 Z M-2 3 L1 9 L4 3 Z' : 'M-10 -4 L8 -6 L12 0 L8 6 L-10 4 L-6 0 Z M-4 -5 L0 -10 L4 -6 Z';
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <g transform={f === 'heg' ? 'scale(-1 1)' : undefined}><circle cx={-10} r="2.4" fill="#ffd49a" filter="url(#glow)" /><path d={shape} fill={col} stroke={dark} strokeWidth="1" /></g>
      <g transform={`translate(${f === 'liga' ? -2 : 2} 11)`}><path d="M-8 -6 L-5 -9 H8 V3 L5 6 H-8 Z" fill="#05080c" stroke={col} strokeWidth="1.2" /><text y="1.6" textAnchor="middle" fontFamily="Saira Condensed" fontSize="10.5" fontWeight="800" fill="#fff">{n}</text></g>
    </g>
  );
}

function GenChip({ color, shape, n, ring, x, y, k = 1 }: { color: string; shape: 'circle' | 'diamond'; n: number; ring?: boolean; x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {shape === 'circle' ? <path d="M-9 -4 L-4 -9 H9 V4 L4 9 H-9 Z" fill={color} stroke={ring ? '#ffb547' : '#05080c'} strokeWidth="1.8" /> : <path d="M0 -10 L10 0 L0 10 L-10 0 Z" fill={color} stroke={ring ? '#ffb547' : '#05080c'} strokeWidth="1.8" />}
      <text y="3.8" textAnchor="middle" fontFamily="Saira Condensed" fontSize="11" fontWeight="800" fill="#fff">{n}</text>
    </g>
  );
}
