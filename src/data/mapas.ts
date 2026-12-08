// Mapas do Farol Oculto. Cada mapa reutiliza os mesmos 14 "lugares" (capital, partidas da Liga,
// população e lealdade), por isso o equilíbrio mantém-se; mudam posições, rotas, nomes e aspeto.
import { SYSTEMS, ROUTES, SystemDef, RegionId } from './regras';

export type MapKind = 'aleatorio' | 'nebulosa' | 'classico';
export type Layout = 'bandas' | 'invertido' | 'anel';
export interface MapDef {
  id: string; kind: MapKind; name: string; layout: Layout;
  systems: SystemDef[]; routes: [string, string][];
  /** Rotas que atravessam a nebulosa: a tempestade fecha metade delas em cada ronda. */
  storm?: [string, string][];
  /** Quantas rotas da nebulosa fecham por ronda (por omissão, metade). */
  stormClose?: number;
  /** Contorno da nebulosa, em coordenadas do mapa. */
  nebula?: string;
}
export const MAP_KINDS: { id: MapKind; name: string; line: string }[] = [
  { id: 'aleatorio', name: 'Galáxia nova', line: 'Uma galáxia diferente em cada partida.' },
  { id: 'nebulosa', name: 'Nebulosa Partida', line: 'Uma nebulosa corta o mapa e as tempestades fecham rotas em cada ronda.' },
  { id: 'classico', name: 'Clássico', line: 'O mapa de sempre, para treinar.' },
];

export const CLASSIC: MapDef = { id: 'classico', kind: 'classico', name: 'Primeira Travessia', layout: 'bandas', systems: SYSTEMS, routes: ROUTES };

const at = (id: string, x: number, y: number, name: string, hue: number, lore: string, extra: Partial<SystemDef> = {}): SystemDef => {
  const base = SYSTEMS.find(s => s.id === id)!;
  return { ...base, x, y, name, hue, lore, ring: false, bands: 2, ...extra };
};

// ---------- Nebulosa Partida: um rio de gás corta a galáxia ao meio ----------
export const NEBULOSA: MapDef = {
  id: 'nebulosa', kind: 'nebulosa', name: 'Nebulosa Partida', layout: 'bandas',
  systems: [
    at('coroa', 128, 70, 'Trono de Vidro', 340, 'Torres espelhadas de onde a Hegemonia vigia a nebulosa.', { ring: true, bands: 3 }),
    at('ferrum', 52, 140, 'Forja Rubra', 12, 'Fornalhas do tamanho de luas.', { bands: 4 }),
    at('iris', 292, 92, 'Sentinela', 268, 'Posto de guarda na margem leste do rio de gás.'),
    at('nadir', 262, 176, 'Vela Quieta', 205, 'Estação de velas solares paradas no vento da nebulosa.'),
    at('vau', 46, 262, 'Sal-Gema', 45, 'Desertos de cristal que cegam os pilotos.', { bands: 1 }),
    at('cinza', 132, 222, 'Monte Ferrugem', 22, 'Montanhas cor de cobre.', { bands: 3 }),
    at('mares', 312, 258, 'Lago Parado', 180, 'Um oceano inteiro sem marés.', { ring: true }),
    at('pedra', 248, 316, 'Recife', 60, 'Cintura de asteroides cheia de naufrágios.', { bands: 1 }),
    at('talio', 106, 336, 'Charco Azul', 150, 'Pântanos que brilham à noite.', { bands: 3 }),
    at('fim', 52, 430, 'Porto Errante', 30, 'Cidade que muda de órbita todos os anos; casa da Liga.'),
    at('rocha', 128, 488, 'Cova da Lua', 225, 'Lua cheia de minas abandonadas.', { bands: 1 }),
    at('ambar', 254, 436, 'Seara Alta', 40, 'Campos de trigo sob cúpulas, leais à Liga.', { ring: true }),
    at('vigilia', 322, 364, 'Mirante', 250, 'Observatório nas nuvens, meio esquecido.'),
    at('neve', 322, 488, 'Granja Fria', 192, 'Quintas sob cúpulas de gelo.', { bands: 1 }),
  ],
  routes: [
    ['coroa', 'ferrum'], ['ferrum', 'cinza'], ['ferrum', 'vau'], ['ferrum', 'talio'], ['vau', 'cinza'], ['cinza', 'talio'], ['vau', 'talio'],
    ['vau', 'fim'], ['talio', 'fim'], ['talio', 'rocha'], ['fim', 'rocha'],
    ['iris', 'nadir'], ['iris', 'mares'], ['nadir', 'mares'], ['nadir', 'pedra'], ['mares', 'pedra'], ['mares', 'vigilia'],
    ['pedra', 'vigilia'], ['pedra', 'ambar'], ['vigilia', 'ambar'], ['vigilia', 'neve'], ['ambar', 'neve'],
    ['coroa', 'iris'], ['rocha', 'ambar'],
    ['coroa', 'nadir'], ['cinza', 'nadir'], ['cinza', 'pedra'], ['talio', 'pedra'], ['talio', 'ambar'],
  ],
  storm: [['coroa', 'nadir'], ['cinza', 'nadir'], ['cinza', 'pedra'], ['talio', 'pedra'], ['talio', 'ambar']],
  nebula: 'M196 -30 C 232 60, 176 140, 214 220 S 160 360, 198 420 S 170 520, 186 580 L 150 580 C 136 520, 166 440, 150 400 S 190 300, 170 230 S 196 80, 160 -30 Z',
};

// ---------- Galáxia nova: gerada a partir da semente ----------
const POOL: { name: string; lore: string; hue: number; ring?: boolean; bands?: number }[] = [
  { name: 'Lanterna Funda', lore: 'Um poço de luz no fundo de uma cratera.', hue: 48 },
  { name: 'Ilha Sem Norte', lore: 'Aqui nenhuma bússola funciona.', hue: 200, bands: 1 },
  { name: 'Ninho de Corvos', lore: 'Antiga base de piratas, ainda com armadilhas.', hue: 280 },
  { name: 'Fumo Lento', lore: 'Atmosfera densa e quente como uma estufa.', hue: 18, bands: 3 },
  { name: 'Terra Nova', lore: 'Colónia recente, ainda por pintar.', hue: 120 },
  { name: 'Âncora', lore: 'Doca seca onde se reparam cargueiros.', hue: 210, bands: 1 },
  { name: 'Torre de Cal', lore: 'Farol antigo, apagado há séculos.', hue: 55, bands: 1 },
  { name: 'Vale dos Ecos', lore: 'Desfiladeiros que repetem as vozes.', hue: 25, bands: 3 },
  { name: 'Brasa', lore: 'Mundo-vulcão de rios incandescentes.', hue: 8, bands: 4 },
  { name: 'Pó de Estrela', lore: 'Um anel de poeira dourada.', hue: 42, ring: true },
  { name: 'Cais Velho', lore: 'Porto de pescadores de gelo.', hue: 190 },
  { name: 'Bruma', lore: 'Coberto de nevoeiro todo o ano.', hue: 220, bands: 1 },
  { name: 'Pedra Negra', lore: 'Rocha escura que engole a luz.', hue: 260, bands: 1 },
  { name: 'Jardim Suspenso', lore: 'Florestas em plataformas a flutuar.', hue: 135, ring: true },
  { name: 'Casa da Moeda', lore: 'Onde a Hegemonia cunha o seu ouro.', hue: 35 },
  { name: 'Duas Luas', lore: 'Marés que nunca se repetem.', hue: 170, ring: true },
  { name: 'Lume Verde', lore: 'Auroras verdes de polo a polo.', hue: 140, bands: 3 },
  { name: 'Ferro Doce', lore: 'Minas de onde sai metal macio como cera.', hue: 15 },
  { name: 'Ventania', lore: 'Tempestades que nunca acabam.', hue: 195, bands: 4 },
  { name: 'Monte Claro', lore: 'Picos de sal que refletem o sol.', hue: 50, bands: 1 },
  { name: 'Grão Fino', lore: 'Desertos de areia branca e silos.', hue: 38 },
  { name: 'Beira-Vazio', lore: 'O último sítio onde ainda se vê estrelas.', hue: 240 },
  { name: 'Coral', lore: 'Mares rasos cor-de-rosa.', hue: 350, ring: true },
  { name: 'Recanto', lore: 'Pequena lua de contrabandistas.', hue: 300, bands: 1 },
  { name: 'Estufa', lore: 'Pomares debaixo de vidro.', hue: 100 },
  { name: 'Oficina', lore: 'Estaleiro de naves remendadas.', hue: 28, bands: 3 },
];
const CAPITALS = [
  { name: 'Alta Corte', lore: 'Capital de mármore e decretos.', hue: 345 },
  { name: 'Cidadela Rubra', lore: 'Muralhas vermelhas à volta de um sol pequeno.', hue: 355 },
  { name: 'Palácio Cinzento', lore: 'Onde a Hegemonia guarda os mapas.', hue: 330 },
];

const W = 360, H = 540;

// ---------- códigos de galáxia: a semente em 7 letras fáceis de ditar ----------
const ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // sem 0/O, 1/I
export function galaxyCode(seed: number): string {
  let n = seed >>> 0, out = '';
  for (let i = 0; i < 7; i++) { out = ALPHA[n % 32] + out; n = Math.floor(n / 32); }
  return out;
}
export function parseGalaxyCode(raw: string): number | null {
  const c = raw.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/I/g, '1');
  if (c.length !== 7 || [...c].some(ch => !ALPHA.includes(ch))) return null;
  const n = [...c].reduce((a, ch) => a * 32 + ALPHA.indexOf(ch), 0);
  return n <= 0xffffffff ? n : null;
}
export const formatCode = (code: string) => `${code.slice(0, 3)}-${code.slice(3)}`;
function rng(seed: number) { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), t | 1); r ^= r + Math.imul(r ^ (r >>> 7), r | 61); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

function bfs(ids: string[], edges: [string, string][], from: string) {
  const adj: Record<string, string[]> = Object.fromEntries(ids.map(i => [i, []]));
  for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
  const d: Record<string, number> = { [from]: 0 }; const q = [from];
  while (q.length) { const c = q.shift()!; for (const n of adj[c]) if (d[n] === undefined) { d[n] = d[c] + 1; q.push(n); } }
  return d;
}
export const connected = (ids: string[], edges: [string, string][]) => Object.keys(bfs(ids, edges, ids[0])).length === ids.length;

function zone(layout: Layout, region: RegionId, r: () => number): { x: number; y: number } {
  if (layout === 'anel') {
    const [lo, hi] = region === 'interior' ? [0.36, 0.46] : region === 'media' ? [0.6, 0.74] : [0.88, 1];
    const a = r() * Math.PI * 2, k = lo + r() * (hi - lo);
    return { x: W / 2 + Math.cos(a) * 150 * k, y: H / 2 + 10 + Math.sin(a) * 222 * k };
  }
  const band = { interior: [56, 168], media: [226, 340], orla: [392, 490] }[region];
  const [y0, y1] = layout === 'invertido' ? [H - band[1], H - band[0]] : band;
  return { x: 40 + r() * 280, y: y0 + r() * (y1 - y0) };
}

/** Gera uma galáxia válida a partir da semente: ligada, sem atalhos do Anel Interior à Orla,
 *  e com a Orla a pelo menos 3 saltos da capital. */
export function generateMap(seed: number): MapDef {
  const r = rng(seed ^ 0x9e3779b9);
  const layouts: Layout[] = ['bandas', 'invertido', 'anel'];
  const first = Math.floor(r() * layouts.length);
  for (let li = 0; li < layouts.length * 4; li++) { const m = tryLayout(seed, layouts[(first + Math.floor(li / 4)) % layouts.length], r); if (m) return m; }
  return CLASSIC;
}
function tryLayout(seed: number, layout: Layout, r: () => number): MapDef | null {
  const slots = SYSTEMS;
  for (let attempt = 0; attempt < 150; attempt++) {
    const pts: Record<string, { x: number; y: number }> = {};
    let ok = true;
    for (const s of slots) {
      let p: { x: number; y: number } | null = null;
      for (let t = 0; t < 120 && !p; t++) {
        const c = s.id === 'coroa' && layout === 'anel' ? { x: W / 2 + (r() - 0.5) * 30, y: H / 2 + (r() - 0.5) * 30 } : zone(layout, s.region, r);
        // longe o suficiente e sem nomes encavalitados (os rótulos ficam por baixo de cada planeta)
        if (Object.values(pts).every(q => Math.hypot(q.x - c.x, q.y - c.y) >= (layout === 'anel' ? 58 : 64) && !(Math.abs(q.x - c.x) < 92 && Math.abs(q.y - c.y) < 36))) p = c;
      }
      if (!p) { ok = false; break; }
      pts[s.id] = p;
    }
    if (!ok) continue;
    const ids = slots.map(s => s.id); const reg = Object.fromEntries(slots.map(s => [s.id, s.region]));
    // Grafo de Gabriel: rotas curtas que não passam por cima de outros sistemas.
    let edges: [string, string][] = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i], b = ids[j];
      if ((reg[a] === 'interior' && reg[b] === 'orla') || (reg[a] === 'orla' && reg[b] === 'interior')) continue;
      const m = { x: (pts[a].x + pts[b].x) / 2, y: (pts[a].y + pts[b].y) / 2 }; const rad = Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y) / 2;
      if (ids.every(c => c === a || c === b || Math.hypot(pts[c].x - m.x, pts[c].y - m.y) > rad * 1.04)) edges.push([a, b]);
    }
    const len = (e: [string, string]) => Math.hypot(pts[e[0]].x - pts[e[1]].x, pts[e[0]].y - pts[e[1]].y);
    // corta rotas compridas e nós com rotas a mais, sem partir o grafo
    for (const e of [...edges].sort((a, b) => len(b) - len(a))) {
      const deg = (n: string) => edges.filter(x => x[0] === n || x[1] === n).length;
      if ((len(e) > 165 || deg(e[0]) > 5 || deg(e[1]) > 5) && deg(e[0]) > 2 && deg(e[1]) > 2) {
        const rest = edges.filter(x => x !== e); if (connected(ids, rest)) edges = rest;
      }
    }
    if (!connected(ids, edges)) { continue; } if (edges.length < 21 || edges.length > 29) continue;
    if (ids.filter(i => edges.filter(x => x[0] === i || x[1] === i).length < 2).length > 1) continue;
    // Reatribui os papéis (capital, bases da Hegemonia, partidas da Liga) aos pontos para que a caça
    // tenha a mesma dificuldade do Clássico: medido por 'alcance' da Hegemonia sobre os esconderijos.
    const best = assignRoles(ids, edges, layout, r);
    if (!best) continue;
    const ren = (x: string) => best[x] ?? x;
    edges = edges.map(([a, b]) => [ren(a), ren(b)] as [string, string]);
    const moved: Record<string, { x: number; y: number }> = {}; for (const id of ids) moved[ren(id)] = pts[id];
    Object.assign(pts, moved);
    // nomes e aspeto
    const pool = [...POOL]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const cap = CAPITALS[Math.floor(r() * CAPITALS.length)];
    const systems: SystemDef[] = slots.map(s => {
      const look = s.id === 'coroa' ? { ...cap, ring: true, bands: 3 } : pool.pop()!;
      return { ...s, x: Math.round(pts[s.id].x), y: Math.round(pts[s.id].y), name: look.name, lore: look.lore, hue: look.hue, ring: !!look.ring, bands: look.bands ?? 2 };
    });
    return { id: `galaxia-${seed >>> 0}`, kind: 'aleatorio', name: `Galáxia ${formatCode(galaxyCode(seed))}`, layout, systems, routes: edges };
  }
  return null;
}

const HEG_BASES = ['coroa', 'ferrum', 'iris'];
function permutations<T>(a: T[]): T[][] { if (a.length <= 1) return [a]; return a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])); }
/** Medida de equilíbrio: soma, por esconderijo possível, da distância à base da Hegemonia mais próxima. */
export function hegReach(ids: string[], edges: [string, string][]) {
  const d = HEG_BASES.map(h => bfs(ids, edges, h));
  return SYSTEMS.filter(s => s.loyal !== 'heg').reduce((a, s) => a + Math.min(...d.map(x => x[s.id])), 0);
}
function assignRoles(ids: string[], edges: [string, string][], layout: Layout, r: () => number): Record<string, string> | null {
  const inner = ['coroa', 'ferrum', 'iris', 'nadir'], outer = ['fim', 'rocha', 'ambar', 'vigilia', 'neve'];
  const D = Object.fromEntries(inner.map(i => [i, bfs(ids, edges, i)])); // só as bases precisam de distâncias
  const media = SYSTEMS.filter(s => s.region === 'media').map(s => s.id);
  // Todos os papéis da Orla são esconderijos, por isso a soma só depende de quem fica com cada ponto do Anel Interior.
  const good: string[][] = [];
  for (const ip of permutations(layout === 'anel' ? inner.slice(1) : inner).map(p => (layout === 'anel' ? ['coroa', ...p] : p))) {
    // ip[i] = papel do ponto inner[i]
    const pt = (role: string) => inner[ip.indexOf(role)];
    const bases = HEG_BASES.map(pt);
    const near = (x: string) => Math.min(...bases.map(b => D[b][x]));
    const h = near(pt('nadir')) + [...media, ...outer].reduce((acc, x) => acc + near(x), 0);
    if (h < 18 || h > 20) continue;
    if (outer.some(o => D[pt('coroa')][o] < 3)) continue;
    // a capital não pode ficar longe de tudo: soma das distâncias aos esconderijos como no Clássico (30) ou menos
    if (D[pt('coroa')][pt('nadir')] + [...media, ...outer].reduce((acc, x) => acc + D[pt('coroa')][x], 0) > 29) continue;
    good.push(ip);
  }
  if (!good.length) return null;
  const ip = good[Math.floor(r() * good.length)];
  const adj = new Set(edges.map(([a, b]) => `${a}|${b}`));
  for (let t = 0; t < 40; t++) {
    const op = [...outer]; for (let i = op.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [op[i], op[j]] = [op[j], op[i]]; }
    const fimPt = outer[op.indexOf('fim')], ambarPt = outer[op.indexOf('ambar')];
    if (adj.has(`${fimPt}|${ambarPt}`) || adj.has(`${ambarPt}|${fimPt}`)) continue;
    const m: Record<string, string> = {}; inner.forEach((p, i) => (m[p] = ip[i])); outer.forEach((p, i) => (m[p] = op[i]));
    return m;
  }
  return null;
}

/** Semente própria do mapa: com um código de galáxia, a mesma galáxia volta sempre. */
export function mapFor(kind: MapKind | undefined, seed: number, mapSeed?: number | null): MapDef {
  if (kind === 'nebulosa') return NEBULOSA;
  if (kind === 'aleatorio') return generateMap(mapSeed ?? seed);
  return CLASSIC;
}

// ---------- topologia (com rotas fechadas pela tempestade) ----------
export interface Topo {
  systems: SystemDef[]; ids: string[]; sys: Record<string, SystemDef>;
  adj: Record<string, string[]>; adjAll: Record<string, string[]>; dist: Record<string, Record<string, number>>;
  farolOptions: string[]; open: [string, string][];
}
const cache = new Map<string, Topo>();
export const routeKey = key;
export function topo(src?: { map?: MapDef; closed?: string[] }): Topo {
  const map = src?.map ?? CLASSIC; const closed = src?.closed ?? [];
  const k = `${map.id}#${closed.join(',')}`;
  const hit = cache.get(k); if (hit) return hit;
  const ids = map.systems.map(s => s.id);
  const open = map.routes.filter(([a, b]) => !closed.includes(key(a, b)));
  const mk = (es: [string, string][]) => { const adj: Record<string, string[]> = Object.fromEntries(ids.map(i => [i, [] as string[]])); for (const [a, b] of es) { adj[a].push(b); adj[b].push(a); } return adj; };
  const t: Topo = {
    systems: map.systems, ids, sys: Object.fromEntries(map.systems.map(s => [s.id, s])),
    adj: mk(open), adjAll: mk(map.routes), dist: Object.fromEntries(ids.map(i => [i, bfs(ids, open, i)])),
    farolOptions: map.systems.filter(s => s.loyal !== 'heg').map(s => s.id), open,
  };
  for (const a of ids) for (const b of ids) if (t.dist[a][b] === undefined) t.dist[a][b] = 99;
  // partilhado entre partidas: congelado para ninguém o ordenar por engano
  Object.freeze(t.ids); Object.freeze(t.farolOptions); for (const a of ids) { Object.freeze(t.adj[a]); Object.freeze(t.adjAll[a]); Object.freeze(t.dist[a]); }
  if (cache.size > 300) cache.clear();
  cache.set(k, t); return t;
}

/** Escolhe que rotas da nebulosa fecham nesta ronda, sem nunca partir a galáxia. */
export function rollStorm(map: MapDef | undefined, rand: () => number): string[] {
  if (!map?.storm?.length) return [];
  const order = [...map.storm]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const ids = map.systems.map(s => s.id); const closed: string[] = [];
  for (const [a, b] of order.slice(0, map.stormClose ?? Math.ceil(order.length / 2))) {
    const k = key(a, b); const open = map.routes.filter(([x, y]) => ![...closed, k].includes(key(x, y)));
    if (connected(ids, open)) closed.push(k);
  }
  return closed.sort();
}
