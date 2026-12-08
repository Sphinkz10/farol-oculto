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
}
const W = 360, H = 540;

function seeded(n: number) { let t = n; return () => { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; }; }
const STARS = (() => { const r = seeded(9); return Array.from({ length: 140 }, () => ({ x: r() * W, y: r() * H, s: r() * 1.3 + 0.2, o: r() * 0.7 + 0.2 })); })();

export function GalaxyMap({ view, selected, onSelect, marks, sources, eliminated, heat, signalRegion, style = 'A', interactive = true, tokens, cargo, flights }: Props) {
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

  return (
    <svg ref={svgRef} className="map" viewBox={`-14 4 ${W + 28} ${H - 22}`} preserveAspectRatio="xMidYMid meet"
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel} aria-label="Mapa galáctico">
      <defs>
        <radialGradient id="neb1" cx=".25" cy=".35" r=".5"><stop offset="0" stopColor="#3a5f7a" stopOpacity=".55" /><stop offset="1" stopColor="#111820" stopOpacity="0" /></radialGradient>
        <radialGradient id="neb2" cx=".8" cy=".75" r=".55"><stop offset="0" stopColor="#7a3d3a" stopOpacity=".45" /><stop offset="1" stopColor="#111820" stopOpacity="0" /></radialGradient>
        <radialGradient id="neb3" cx=".5" cy=".08" r=".45"><stop offset="0" stopColor="#5a2a3a" stopOpacity=".6" /><stop offset="1" stopColor="#111820" stopOpacity="0" /></radialGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="3" /></filter>
        <filter id="mblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30" /></filter>
        <radialGradient id="shade" cx=".3" cy=".25" r=".85"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient>
        {SYSTEMS.map(s => (
          <radialGradient key={s.id} id={`pl-${s.id}`} cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor={`hsl(${s.hue} 32% 76%)`} /><stop offset=".55" stopColor={`hsl(${s.hue} 24% 46%)`} /><stop offset="1" stopColor={`hsl(${s.hue} 28% 16%)`} />
          </radialGradient>
        ))}
      </defs>
      <g transform={`translate(${W / 2 + tf.x} ${H / 2 + tf.y}) scale(${tf.k}) translate(${-W / 2} ${-H / 2})`} style={{ transition: drag.current ? 'none' : 'transform .25s ease' }}>
        {/* pintura: uma zona calma por região */}
        <rect x={-200} y={-200} width={W + 400} height={H + 400} style={{ fill: 'var(--sky1, #12284a)' }} />
        {layout === 'anel' ? <>
          <ellipse cx={W / 2} cy={280} rx={150 * 0.81} ry={222 * 0.81} style={{ fill: 'var(--sky2, #163158)' }} />
          <ellipse cx={W / 2} cy={280} rx={150 * 0.53} ry={222 * 0.53} style={{ fill: 'var(--sky1, #12284a)' }} />
        </> : <rect x={-200} y={202} width={W + 400} height={170} style={{ fill: 'var(--sky2, #163158)' }} />}
        <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="url(#neb2)" opacity=".5" />
        <ellipse cx={70} cy={120} rx={170} ry={110} style={{ fill: 'var(--neb1, #6b4fa0)' }} opacity=".16" filter="url(#mblur)" />
        <ellipse cx={300} cy={430} rx={180} ry={120} style={{ fill: 'var(--neb2, #c9783f)' }} opacity=".14" filter="url(#mblur)" />
        {STARS.map((st, i) => <circle key={i} cx={st.x} cy={st.y} r={st.s * 0.8} fill="#dfe8ee" opacity={st.o * 0.6} />)}
        {map?.nebula && <g className="nebula">
          <path d={map.nebula} fill="#8a6fd1" opacity=".32" filter="url(#mblur)" />
          <path d={map.nebula} fill="#b49cff" opacity=".14" filter="url(#glow)" />
        </g>}
        {labels.map(([r, x, y, anchor]) => (
          <text key={r} x={x} y={y} textAnchor={anchor} fontFamily="Nunito" fontWeight="800" fontSize={11 * ui} fill={signalRegion === r ? '#91E6DD' : '#8fb0c9'}>{REGIONS[r]}{layout === 'anel' ? ({ interior: ' · centro', media: ' · meio', orla: ' · fora' } as Record<string, string>)[r] : ''}{signalRegion === r ? ' · sinal' : ''}</text>
        ))}
        {/* rotas */}
        {routes.map(([a, b]) => {
          const hot = selected && sources && ((a.id === selected && sources.has(b.id)) || (b.id === selected && sources.has(a.id)));
          const k = routeKey(a.id, b.id);
          if (closed.has(k)) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; return <g key={k} className="route-closed">
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#c0566a" strokeWidth={1.4} strokeDasharray="3 6" opacity=".55" />
            <g transform={`translate(${mx} ${my}) scale(${ui})`}><circle r="8" fill="#2a1830" stroke="#c0566a" strokeWidth="1.6" /><path d="M1.5 -5 L-3 1 L0 1 L-1.5 5 L3 -1 L0 -1 Z" fill="#ffcf6a" /></g>
          </g>; }
          return <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={hot ? '#91E6DD' : stormy.has(k) ? '#b49cff' : '#4a6f95'} strokeWidth={hot ? 2.5 : 1.6} strokeDasharray={stormy.has(k) && !hot ? '6 4' : undefined} strokeLinecap="round" />;
        })}
        {/* sistemas */}
        {SYSTEMS.map(s => {
          const r = (11 + s.pop * 3) * scale; const sh = view.ships[s.id]; const loyal = view.loyalty[s.id];
          const isSel = selected === s.id; const marked = marks?.has(s.id); const src = sources?.has(s.id); const elim = eliminated?.has(s.id);
          const farolHere = view.farol === s.id;
          const hp = heat?.[s.id] ?? 0;
          const tokenOff = style === 'C' ? r + 4 : r * 0.75;
          return (
            <g key={s.id} data-sys={s.id} role="button" tabIndex={interactive ? 0 : -1} aria-label={`${s.name}, ${REGIONS[s.region]}${view.v2 && traitOf(s.id) ? `, ${traitOf(s.id)}` : ''}${sh.liga ? `, ${sh.liga} naves da Liga` : ''}${sh.heg ? `, ${sh.heg} naves da Hegemonia` : ''}${marked ? ', disponível' : ''}`}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(s.id); } }} style={{ cursor: 'pointer', outline: 'none' }} opacity={elim ? 0.45 : 1}>
              <circle cx={s.x} cy={s.y} r={Math.max(26, r + 10)} fill="transparent" />
              {hp > 0.05 && <circle cx={s.x} cy={s.y} r={r + 10} fill="#9a4453" opacity={Math.min(0.4, hp * 1.2)} filter="url(#glow)" />}
              {isSel ? <circle cx={s.x} cy={s.y} r={r + 7} fill="rgba(145,230,221,.15)" stroke="#91E6DD" strokeWidth="3" />
                : marked ? <circle cx={s.x} cy={s.y} r={r + 6} fill="none" stroke="#91E6DD" strokeWidth="2" opacity=".85" />
                : src ? <circle cx={s.x} cy={s.y} r={r + 6} fill="none" stroke="#91E6DD" strokeWidth="1.5" opacity=".5" /> : null}
              {s.ring && <ellipse cx={s.x} cy={s.y} rx={r * 1.7} ry={r * 0.45} fill="none" stroke={`hsl(${s.hue} 40% 70%)`} strokeWidth="2.2" opacity=".7" transform={`rotate(-18 ${s.x} ${s.y})`} />}
              <circle cx={s.x} cy={s.y} r={r + 3} fill="none" stroke={`hsl(${s.hue} 70% 70%)`} strokeWidth="3" opacity=".22" />
              <circle cx={s.x} cy={s.y} r={r} fill={`url(#pl-${s.id})`} stroke="#0b1016" strokeWidth="1.2" />
              {Array.from({ length: s.bands ?? 1 }, (_, i) => (
                <path key={i} d={`M${s.x - r * 0.92} ${s.y - r * 0.5 + i * r * 0.45} Q ${s.x} ${s.y - r * 0.28 + i * r * 0.45} ${s.x + r * 0.92} ${s.y - r * 0.5 + i * r * 0.45}`} stroke={`hsl(${s.hue} 45% 30%)`} strokeWidth="1.6" fill="none" opacity=".55" />
              ))}
              <circle cx={s.x} cy={s.y} r={r} fill="url(#shade)" />
              <path d={`M${s.x - r * 0.8} ${s.y - r * 0.45} A ${r} ${r} 0 0 1 ${s.x + r * 0.2} ${s.y - r * 0.95}`} stroke="#fff" strokeOpacity=".45" strokeWidth="1.4" fill="none" strokeLinecap="round" />
              {s.ring && <path d={`M${s.x - r * 1.62} ${s.y + r * 0.5} Q ${s.x} ${s.y + r * 0.95} ${s.x + r * 1.62} ${s.y - r * 0.55}`} fill="none" stroke={`hsl(${s.hue} 40% 75%)`} strokeWidth="2.2" opacity=".8" />}
              {/* lealdade */}
              {loyal && <circle cx={s.x} cy={s.y} r={r + 2.5} fill="none" stroke={loyal === 'liga' ? '#D7773F' : '#9a4453'} strokeWidth="2" />}
              {elim && <path d={`M${s.x - r * 0.7} ${s.y + r * 0.7} L${s.x + r * 0.7} ${s.y - r * 0.7}`} stroke="#0d1319" strokeWidth="3" strokeLinecap="round" />}
              {farolHere && <FarolGlyph x={s.x} y={s.y + 1} s={0.8} />}
              {view.v2 && traitOf(s.id) && <g transform={`translate(${s.x - r * 0.95} ${s.y - r * 0.95}) scale(${ui})`} className="trait-badge" style={{ color: '#E8CA99' }}>
                <circle r="8.5" fill="#1a2232" stroke="#E8CA99" strokeWidth="1.6" /><g transform="translate(-6 -6)"><TraitGlyph t={traitOf(s.id)!} size={12} /></g>
              </g>}
              {/* rótulo */}
              <text x={s.x} y={s.y + r + (style === 'B' ? 16 : 14) * ui} textAnchor="middle" fontFamily="Nunito" fontWeight="800" fontSize={(style === 'B' ? 12.5 : 11.5) * ui} fill="#eef1ee" stroke="#0b1016" strokeWidth="3" paintOrder="stroke">{s.name}</text>
              {/* peças */}
              {!tokens && sh.liga > 0 && <ShipChip f="liga" n={sh.liga} x={s.x - r - 4} y={s.y - r * 0.55} k={ui} />}
              {!tokens && sh.heg > 0 && <ShipChip f="heg" n={sh.heg} x={s.x + r + 4} y={s.y - r * 0.55} k={ui} />}
              {(tokens?.[s.id] ?? []).map((t, i, all) => {
                const ang = (-150 + (all.length === 1 ? 0 : i * Math.min(48, 300 / all.length))) * Math.PI / 180;
                const tx = s.x + Math.cos(ang) * (r + 8 * ui), ty = s.y + Math.sin(ang) * (r + 8 * ui);
                return <GenChip key={i} {...t} x={tx} y={ty} k={ui} />;
              })}
              {cargo?.[s.id] && <g transform={`translate(${s.x + r + 6} ${s.y + r * 0.4}) scale(${ui})`}><rect x="-9" y="-8" width="18" height="16" rx="3" fill="#E8CA99" stroke="#0d1319" strokeWidth="2" /><text y="4" textAnchor="middle" fontSize="11" fontWeight="900" fill="#3a2610">{cargo[s.id]}</text></g>}
            </g>
          );
        })}
        {(flights ?? []).map(f => {
          const a = SYSTEMS.find(x => x.id === f.from), b = SYSTEMS.find(x => x.id === f.to); if (!a || !b) return null;
          const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
          return <g key={f.id} transform={`translate(${a.x} ${a.y})`}>
            <line x1={0} y1={0} x2={b.x - a.x} y2={b.y - a.y} stroke={f.color} strokeWidth="2.5" strokeDasharray="4 5" className="trail" />
            <g className="fly" style={{ ['--dx' as any]: `${b.x - a.x}px`, ['--dy' as any]: `${b.y - a.y}px` }}>
              <g transform={`rotate(${ang})`}><path d="M-11 -6 L12 0 L-11 6 L-6 0 Z" fill={f.color} stroke="#fff" strokeWidth="1.4" /><circle cx={-12} r="2.4" fill="#ffd59a" /></g>
            </g>
          </g>;
        })}
      </g>
    </svg>
  );
}

function ShipChip({ f, n, x, y, k = 1 }: { f: Faction; n: number; x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {f === 'liga' ? <circle r="8.5" fill="#D7773F" stroke="#0d1319" strokeWidth="2" />
        : <path d="M0 -10 L10 0 L0 10 L-10 0 Z" fill="#9a4453" stroke="#0d1319" strokeWidth="2" />}
      <text y="3.8" textAnchor="middle" fontFamily="Nunito" fontSize="11" fontWeight="900" fill="#fff">{n}</text>
    </g>
  );
}

function GenChip({ color, shape, n, ring, x, y, k = 1 }: { color: string; shape: 'circle' | 'diamond'; n: number; ring?: boolean; x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {shape === 'circle' ? <circle r="8.5" fill={color} stroke={ring ? '#E8CA99' : '#0d1319'} strokeWidth="2" /> : <path d="M0 -10 L10 0 L0 10 L-10 0 Z" fill={color} stroke={ring ? '#E8CA99' : '#0d1319'} strokeWidth="2" />}
      <text y="3.8" textAnchor="middle" fontFamily="Nunito" fontSize="11" fontWeight="900" fill="#fff">{n}</text>
    </g>
  );
}
