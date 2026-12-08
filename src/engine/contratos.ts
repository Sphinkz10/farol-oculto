// Rotas de Contrato: motor para Guerra de Fações (3–4 fações, 1–2 frotas cada) e Cada um por si (3–8 frotas).
// Ordens simultâneas e secretas; resolução determinística pela seed. Ver docs/regras-contratos.md.
import { ADJ } from './game';
import { MapDef, CLASSIC, topo, rollStorm } from '../data/mapas';
const T = (s: { map?: MapDef; closed?: string[] }) => topo(s);

export type CMode = 'guerra' | 'livre';
export interface Fleet { seat: number; team: string; home: string; at: string; ships: number; cargo: number | null; points: number; deliveries: number; sunk: number }
export interface Contract { id: number; from: string; to: string; value: number; carrier: number | null; done: boolean }
export interface Order { to: string; posture: 'comercio' | 'ataque' }
export interface Truce { a: string; b: string; until: number; accepted: boolean; by: string }
export interface CEvent { seq: number; round: number; vis: 'all' | string[]; text: string; system?: string }
export interface CState {
  mode: CMode; seed: number; rng: number; round: number; maxRounds: number; nextId: number; seq: number;
  fleets: Fleet[]; contracts: Contract[]; orders: Record<number, Order>; truces: Truce[]; log: CEvent[];
  winner: string | null; winReason: string; actionIds: string[]; names: string[];
  map?: MapDef; closed?: string[];
}
export type CAction =
  | { id?: string; type: 'order'; seat: number; to: string; posture: Order['posture'] }
  | { id?: string; type: 'truce'; seat: number; with: string }
  | { id?: string; type: 'acceptTruce'; seat: number; with: string };

export const C_RULES = { maxRounds: 6, startShips: 3, maxShips: 6, move: 2, hit: 5, respawnShips: 2, truceRounds: 2 };
export const TEAMS: Record<string, { name: string; color: string; trait: string }> = {
  liga: { name: 'Liga Livre', color: '#D7773F', trait: 'Rotas rápidas: move até 3 saltos.' },
  heg: { name: 'Hegemonia', color: '#9a4453', trait: 'Artilharia: +1 dado em combate.' },
  cor: { name: 'Corsários da Cinza', color: '#4f7fa8', trait: 'Abordagem: ao afundar um cargueiro rouba a carga.' },
  mer: { name: 'Guilda Mercante', color: '#c9a640', trait: 'Contabilidade: +1 ponto por entrega.' },
};
export const SEAT_COLORS = ['#D7773F', '#9a4453', '#4f7fa8', '#c9a640', '#5aa36f', '#7d5ab5', '#c45f9a', '#8a969b'];
const HOMES = ['fim', 'coroa', 'neve', 'vau', 'pedra', 'ambar', 'ferrum', 'vigilia'];

function rand(s: CState) { let t = (s.rng = (s.rng + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const d6 = (s: CState) => 1 + Math.floor(rand(s) * 6);
const ev = (s: CState, text: string, vis: CEvent['vis'] = 'all', system?: string) => s.log.push({ seq: ++s.seq, round: s.round, vis, text, system });
export const trait = (s: CState, team: string, t: string) => s.mode === 'guerra' && team === t;
export const moveRange = (s: CState, f: Fleet) => C_RULES.move + (trait(s, f.team, 'liga') ? 1 : 0);
export const reachable = (s: CState, f: Fleet) => T(s).ids.filter(id => T(s).dist[f.at][id] <= moveRange(s, f));
export const teamName = (s: CState, team: string) => s.mode === 'guerra' ? TEAMS[team].name : s.names?.[Number(team.slice(1))] ?? `Frota ${Number(team.slice(1)) + 1}`;

function spawn(s: CState) {
  const want = Math.max(2, Math.ceil(s.fleets.length * 0.75) + 1);
  let guard = 0;
  while (s.contracts.filter(c => !c.done && c.carrier === null).length < want && guard++ < 50) {
    const ids = T(s).ids;
    const from = ids[Math.floor(rand(s) * ids.length)]; const to = ids[Math.floor(rand(s) * ids.length)];
    const d = T(s).dist[from][to]; if (d < 2) continue;
    if (s.contracts.some(c => !c.done && c.from === from)) continue;
    const c: Contract = { id: s.nextId++, from, to, value: d + 1, carrier: null, done: false };
    s.contracts.push(c); ev(s, `Novo contrato: carga de ${T(s).sys[from].name} para ${T(s).sys[to].name}, vale ${c.value}.`, 'all', from);
  }
}

export function newContracts(mode: CMode, seed: number, teams: string[], names: string[] = [], map: MapDef = CLASSIC): CState {
  const s: CState = { map, closed: [], names, mode, seed, rng: seed >>> 0, round: 1, maxRounds: C_RULES.maxRounds, nextId: 1, seq: 0, fleets: [], contracts: [], orders: {}, truces: [], log: [], winner: null, winReason: '', actionIds: [] };
  teams.forEach((team, i) => { const home = HOMES[i % HOMES.length]; s.fleets.push({ seat: i, team, home, at: home, ships: C_RULES.startShips, cargo: null, points: 0, deliveries: 0, sunk: 0 }); });
  storm(s); spawn(s); return s;
}
function storm(s: CState) {
  if (!s.map?.storm?.length) return;
  s.closed = rollStorm(s.map, () => rand(s));
  ev(s, s.closed.length ? `Tempestade na nebulosa: fechadas ${s.closed.map(k => k.split('|').map(id => T(s).sys[id].name).join('–')).join(', ')}.` : 'A nebulosa acalmou: todas as rotas abertas.');
}

export function applyC(prev: CState, a: CAction): CState {
  if (a.id && prev.actionIds.includes(a.id)) return prev;
  if (prev.winner) throw new Error('A partida acabou.');
  const s: CState = structuredClone(prev);
  if (a.id) { s.actionIds.push(a.id); if (s.actionIds.length > 64) s.actionIds.shift(); }
  const f = s.fleets[a.seat]; if (!f) throw new Error('Lugar inválido.');
  if (a.type === 'order') {
    if (!reachable(s, f).includes(a.to)) throw new Error('Esse sistema está longe demais.');
    s.orders[a.seat] = { to: a.to, posture: a.posture };
    if (Object.keys(s.orders).length === s.fleets.length) resolve(s);
    return s;
  }
  if (s.mode !== 'guerra') throw new Error('Tréguas só existem na Guerra de Fações.');
  const other = a.with; if (!TEAMS[other] || other === f.team || !s.fleets.some(x => x.team === other)) throw new Error('Fação inválida.');
  const pair = (t: Truce) => (t.a === f.team && t.b === other) || (t.a === other && t.b === f.team);
  if (a.type === 'truce') {
    if (s.truces.some(t => pair(t) && t.until >= s.round)) throw new Error('Já existe uma proposta ou trégua.');
    s.truces.push({ a: f.team, b: other, until: s.round + C_RULES.truceRounds - 1, accepted: false, by: f.team });
    ev(s, `${TEAMS[f.team].name} propôs tréguas a ${TEAMS[other].name} até à ronda ${s.round + C_RULES.truceRounds - 1}.`, [f.team, other]);
  } else {
    const t = s.truces.find(t => pair(t) && !t.accepted && t.by === other && t.until >= s.round);
    if (!t) throw new Error('Não há proposta para aceitar.');
    t.accepted = true; ev(s, `Tréguas entre ${TEAMS[t.a].name} e ${TEAMS[t.b].name} até à ronda ${t.until}.`, [t.a, t.b]);
  }
  return s;
}

export const atTruce = (s: CState, a: string, b: string) => s.truces.some(t => t.accepted && t.until >= s.round && ((t.a === a && t.b === b) || (t.a === b && t.b === a)));

function resolve(s: CState) {
  const name = (f: Fleet) => teamName(s, f.team);
  // 1. movimento
  for (const f of s.fleets) { const o = s.orders[f.seat]; f.at = o.to; }
  ev(s, `Ronda ${s.round}: todas as frotas moveram-se.`);
  // 2. combate: cada frota em ataque luta contra a frota inimiga mais forte no mesmo sistema
  for (const sys of new Set(s.fleets.map(f => f.at))) {
    const here = s.fleets.filter(f => f.at === sys && f.ships > 0).sort((a, b) => a.seat - b.seat);
    for (const att of here.filter(f => s.orders[f.seat].posture === 'ataque')) {
      if (att.ships <= 0) continue;
      const foes = here.filter(f => f.team !== att.team && f.ships > 0 && !atTruce(s, f.team, att.team)).sort((a, b) => b.ships - a.ships || a.seat - b.seat);
      const def = foes[0]; if (!def) continue;
      const ra = Array.from({ length: att.ships + (trait(s, att.team, 'heg') ? 1 : 0) }, () => d6(s));
      const rd = Array.from({ length: def.ships + (trait(s, def.team, 'heg') ? 1 : 0) }, () => d6(s));
      const ha = ra.filter(x => x >= C_RULES.hit).length, hd = rd.filter(x => x >= C_RULES.hit).length;
      def.ships = Math.max(0, def.ships - ha); att.ships = Math.max(0, att.ships - hd);
      ev(s, `Combate em ${T(s).sys[sys].name}: ${name(att)} [${ra.join(' ')}] contra ${name(def)} [${rd.join(' ')}]. ${name(def)} perde ${ha}, ${name(att)} perde ${hd}.`, 'all', sys);
      for (const [x, y] of [[def, att], [att, def]] as const) if (x.ships === 0) sink(s, x, y);
    }
  }
  // 3. entregas e cargas (desempate: mais naves, depois lugar mais baixo)
  for (const f of [...s.fleets].sort((a, b) => b.ships - a.ships || a.seat - b.seat)) {
    if (f.ships === 0) continue;
    if (f.cargo !== null) {
      const c = s.contracts.find(c => c.id === f.cargo)!;
      if (c.to === f.at) {
        const pts = c.value + (trait(s, f.team, 'mer') ? 1 : 0);
        f.points += pts; f.deliveries++; c.done = true; c.carrier = null; f.cargo = null;
        ev(s, `${name(f)} entregou a carga em ${T(s).sys[f.at].name}: +${pts} pontos.`, 'all', f.at);
      }
    }
    if (f.cargo === null) {
      const c = s.contracts.filter(c => !c.done && c.carrier === null && c.from === f.at).sort((a, b) => b.value - a.value)[0];
      if (c) { c.carrier = f.seat; f.cargo = c.id; ev(s, `${name(f)} carregou em ${T(s).sys[f.at].name} com destino a ${T(s).sys[c.to].name}.`, 'all', f.at); }
    }
  }
  // 4. reforços e regresso dos afundados
  for (const f of s.fleets) { if (f.ships === 0) { f.at = f.home; f.ships = C_RULES.respawnShips; } else f.ships = Math.min(C_RULES.maxShips, f.ships + 1); }
  s.orders = {};
  if (s.round >= s.maxRounds) return finish(s);
  s.round++; storm(s); spawn(s);
}
function sink(s: CState, lost: Fleet, by: Fleet) {
  lost.sunk++;
  ev(s, `${teamName(s, lost.team)} foi afundada e volta a casa com ${C_RULES.respawnShips} naves.`, 'all', lost.at);
  if (lost.cargo === null) return;
  const c = s.contracts.find(c => c.id === lost.cargo)!; lost.cargo = null;
  if (trait(s, by.team, 'cor') && by.cargo === null && by.ships > 0) { c.carrier = by.seat; by.cargo = c.id; ev(s, `${teamName(s, by.team)} abordou e roubou a carga.`, 'all', lost.at); }
  else { c.carrier = null; c.from = lost.at; ev(s, `A carga ficou à deriva em ${T(s).sys[lost.at].name}.`, 'all', lost.at); }
}

export function standings(s: CState) {
  const teams = [...new Set(s.fleets.map(f => f.team))];
  return teams.map(t => {
    const fl = s.fleets.filter(f => f.team === t);
    return { team: t, points: fl.reduce((a, f) => a + f.points, 0), deliveries: fl.reduce((a, f) => a + f.deliveries, 0), ships: fl.reduce((a, f) => a + f.ships, 0), seat: Math.min(...fl.map(f => f.seat)) };
  }).sort((a, b) => b.points - a.points || b.deliveries - a.deliveries || b.ships - a.ships || a.seat - b.seat);
}
function finish(s: CState) {
  const st = standings(s); s.winner = st[0].team;
  const tie = st[1] && st[1].points === st[0].points;
  s.winReason = `${teamName(s, st[0].team)} venceu com ${st[0].points} pontos${tie ? ' (desempate: entregas, depois naves, depois lugar)' : ''}.`;
  ev(s, s.winReason);
}

export interface CView { mode: CMode; seat: number; team: string; round: number; maxRounds: number; fleets: Fleet[]; contracts: Contract[]; myOrder: Order | null; submitted: number[]; truces: Truce[]; log: CEvent[]; winner: string | null; winReason: string; standings: ReturnType<typeof standings>; map: MapDef; closed: string[] }
export function viewC(s: CState, seat: number): CView {
  const team = s.fleets[seat].team;
  return {
    mode: s.mode, seat, team, round: s.round, maxRounds: s.maxRounds, fleets: structuredClone(s.fleets), contracts: structuredClone(s.contracts),
    myOrder: s.orders[seat] ?? null, submitted: Object.keys(s.orders).map(Number),
    truces: s.truces.filter(t => t.a === team || t.b === team), log: s.log.filter(e => e.vis === 'all' || e.vis.includes(team)),
    winner: s.winner, winReason: s.winReason, standings: standings(s),
    map: s.map ?? CLASSIC, closed: [...(s.closed ?? [])],
  };
}

/** Bot gananciosa: só usa a vista do seu lugar. */
export function botC(v: CView): CAction | null {
  if (v.winner || v.myOrder) return null;
  const me = v.fleets[v.seat];
  const pend = v.truces.find(t => !t.accepted && t.by !== v.team && t.until >= v.round);
  if (pend && (v.seat + v.round) % 2 === 0) return { type: 'acceptTruce', seat: v.seat, with: pend.by };
  const range = C_RULES.move + (v.mode === 'guerra' && me.team === 'liga' ? 1 : 0);
  const reach = T(v).ids.filter(id => T(v).dist[me.at][id] <= range);
  const toward = (goal: string) => reach.sort((a, b) => T(v).dist[a][goal] - T(v).dist[b][goal] || a.localeCompare(b))[0];
  const truce = (t: string) => v.truces.some(x => x.accepted && x.until >= v.round && (x.a === t || x.b === t));
  const prey = v.fleets.filter(f => f.team !== me.team && f.cargo !== null && f.ships < me.ships && reach.includes(f.at) && !truce(f.team)).sort((a, b) => a.ships - b.ships)[0];
  if (me.cargo !== null) {
    const c = v.contracts.find(c => c.id === me.cargo)!;
    return { type: 'order', seat: v.seat, to: toward(c.to), posture: 'comercio' };
  }
  if (prey && me.ships >= 3) return { type: 'order', seat: v.seat, to: prey.at, posture: 'ataque' };
  const open = v.contracts.filter(c => !c.done && c.carrier === null);
  const best = open.map(c => ({ c, s: c.value / (T(v).dist[me.at][c.from] + T(v).dist[c.from][c.to] + 1) })).sort((a, b) => b.s - a.s || a.c.id - b.c.id)[0];
  return { type: 'order', seat: v.seat, to: best ? toward(best.c.from) : me.at, posture: 'comercio' };
}
export { ADJ };
