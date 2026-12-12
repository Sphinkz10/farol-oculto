// Motor puro e determinístico do Farol Oculto. Ver docs/regras.md.
import {
  RULES, SYSTEMS, ROUTES, LEADERS, MISSIONS, START_SHIPS, HEG_CAPITAL,
  Faction, RegionId, other, MissionDef,
} from '../data/regras';
import { MapDef, CLASSIC, topo, rollStorm } from '../data/mapas';
import { PLANS, PLAN_REWARD, traitOf, TRAITS } from '../data/regras';
import { RoundStats, blankRS, PLAN, planDone, controls, withTrait } from './planos';
import { cardOf, upgraded, TRUQUES } from '../data/cartas';

export type Phase = 'draft' | 'farol' | 'assign' | 'command' | 'oppose' | 'end';
export type Vis = 'all' | Faction;

export interface Intel { kind: 'sonda' | 'sinal' | 'varrimento' | 'rastro' | 'mudanca'; round: number; system?: string; region?: RegionId; systems?: string[]; hit?: boolean }
export interface CombatRound { att: number[]; def: number[]; attLoss: number; defLoss: number }
export interface GameEvent {
  seq: number; round: number; vis: Vis; kind: string; text: string; faction?: Faction;
  system?: string; from?: string; combat?: { system: string; attacker: Faction; rounds: CombatRound[]; winner: Faction | null; farol: boolean; start?: { att: number; def: number } };
  roll?: { att: number[]; def: number[] | null; ok: boolean };
  /** Líderes da Liga presentes num combate (a Fuga usa isto para os ferimentos). */
  who?: string[]; card?: string;
}
/** Partida dentro de uma Fuga: objetivo, baralho e o que o Caçador aprendeu. */
export interface FugaCfg {
  maxRounds: number; objective: 'aguentar' | 'saida'; exit?: string;
  deck: string[]; energyMax: number; draw: number;
  counters: string[]; rank: number; moral?: Record<string, 'alta' | 'normal' | 'baixa'>;
  /** Sondas extra da Hegemonia por ronda (e logo no início). */
  probes?: number;
}
export interface FugaState extends FugaCfg {
  hand: string[]; pile: string[]; discard: string[]; energy: number;
  echo: string | null; echoSig: string | null; ghost: boolean; ambush: number; cascoGain: number; eclipse: boolean; cancelled: boolean; played: string[];
}
export interface QueueItem { faction: Faction; count: number; ready: number }
export interface Pending { faction: Faction; mission: string; leader: string; target: string | null }
export interface Stats { missionsOk: number; missionsFail: number; shipsDestroyed: number; combatsWon: number; opposed: number }

export interface GameState {
  seed: number; rng: number; round: number; phase: Phase; hope: number;
  loyalty: Record<string, Faction | null>;
  ships: Record<string, Record<Faction, number>>;
  farol: string | null; farolRevealed: boolean;
  probeDeck: string[];
  orders: Record<Faction, Record<string, string>>; sealed: Record<Faction, boolean>;
  revealed: string[]; used: Record<string, boolean>; leaderAt: Record<string, string | null>;
  turn: Faction; passed: Record<Faction, boolean>; pending: Pending | null;
  queue: QueueItem[]; despiste: boolean;
  intel: Record<Faction, Intel[]>;
  log: GameEvent[]; seq: number;
  winner: Faction | null; winReason: string; decisive: string;
  stats: Record<Faction, Stats>;
  actionIds: string[];
  exp: boolean; roster: Record<Faction, string[]>; blocked: Record<string, number>; usedOnce: string[]; skipProbes: number; hopeGoal: number;
  /** Mapa da partida (ausente em partidas antigas: Clássico) e rotas fechadas pela tempestade. */
  map?: MapDef; closed?: string[];
  /** Regras v2 (ausentes em partidas antigas). */
  plans?: Record<Faction, string[]>; planDeck?: Record<Faction, string[]>; plansDone?: Record<Faction, string[]>; rs?: Record<Faction, RoundStats>;
  fuga?: FugaState;
}

export type Action =
  | { id?: string; type: 'placeFarol'; system: string }
  | { id?: string; type: 'draft'; faction: Faction; leaders: string[] }
  | { id?: string; type: 'assign'; faction: Faction; orders: Record<string, string> }
  | { id?: string; type: 'activate'; faction: Faction; leader: string; target: string; source: string; count?: number }
  | { id?: string; type: 'reveal'; faction: Faction; mission: string; target?: string | null }
  | { id?: string; type: 'oppose'; faction: Faction; leader: string | null }
  | { id?: string; type: 'pass'; faction: Faction }
  | { id?: string; type: 'card'; faction: Faction; card: string; target?: string | null };

// ---------- grafo ----------
export const SYS = Object.fromEntries(SYSTEMS.map(s => [s.id, s]));
export const LEAD = Object.fromEntries(LEADERS.map(l => [l.id, l]));
export const MIS: Record<string, MissionDef> = Object.fromEntries(MISSIONS.map(m => [m.id, m]));
export const ADJ: Record<string, string[]> = Object.fromEntries(SYSTEMS.map(s => [s.id, [] as string[]]));
for (const [a, b] of ROUTES) { ADJ[a].push(b); ADJ[b].push(a); }
export const FAROL_OPTIONS = SYSTEMS.filter(s => s.loyal !== 'heg').map(s => s.id);
export function distances(from: string): Record<string, number> {
  const d: Record<string, number> = { [from]: 0 }; const q = [from];
  while (q.length) { const c = q.shift()!; for (const n of ADJ[c]) if (d[n] === undefined) { d[n] = d[c] + 1; q.push(n); } }
  return d;
}
/** Topologia do mapa da partida, com as rotas fechadas nesta ronda. */
export const T = (s: { map?: MapDef; closed?: string[] }) => topo(s);
export const DIST: Record<string, Record<string, number>> = Object.fromEntries(SYSTEMS.map(s => [s.id, distances(s.id)]));

// ---------- rng ----------
function rand(s: GameState): number {
  let t = (s.rng = (s.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const d6 = (s: GameState) => 1 + Math.floor(rand(s) * 6);
const roll = (s: GameState, n: number) => Array.from({ length: Math.max(0, n) }, () => d6(s));
function shuffle<T>(s: GameState, a: T[]): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const blankStats = (): Stats => ({ missionsOk: 0, missionsFail: 0, shipsDestroyed: 0, combatsWon: 0, opposed: 0 });

export const BASE_ROSTER: Record<Faction, string[]> = { liga: LEADERS.filter(l => l.faction === 'liga' && !l.exp).map(l => l.id), heg: LEADERS.filter(l => l.faction === 'heg' && !l.exp).map(l => l.id) };
export function newGame(seed: number, opts: { exp?: boolean; map?: MapDef; fuga?: FugaCfg; crew?: string[] } = {}): GameState {
  const map = opts.map ?? CLASSIC; const s0 = { map };
  const ships: GameState['ships'] = {}; const loyalty: GameState['loyalty'] = {};
  for (const s of T(s0).systems) { ships[s.id] = { liga: START_SHIPS[s.id]?.liga ?? 0, heg: START_SHIPS[s.id]?.heg ?? 0 }; loyalty[s.id] = s.loyal; }
  if (opts.exp) ships[HEG_CAPITAL].heg += 2; // Sangue Novo: a Hegemonia responde à Liga reforçada
  const g: GameState = {
    map, closed: [],
    hopeGoal: RULES.hopeToWin + (opts.exp ? 1 : 0) + RULES.v2HopeBonus, exp: !!opts.exp, roster: opts.exp ? { liga: [], heg: [] } : structuredClone(BASE_ROSTER), blocked: {}, usedOnce: [], skipProbes: 0,
    seed, rng: seed >>> 0, round: 1, phase: opts.exp ? 'draft' : 'farol', hope: 0, loyalty, ships, farol: null, farolRevealed: false, probeDeck: [],
    orders: { liga: {}, heg: {} }, sealed: { liga: false, heg: false }, revealed: [], used: {}, leaderAt: {},
    turn: 'liga', passed: { liga: false, heg: false }, pending: null, queue: [], despiste: false,
    intel: { liga: [], heg: [] }, log: [], seq: 0, winner: null, winReason: '', decisive: '',
    stats: { liga: blankStats(), heg: blankStats() }, actionIds: [],
  };
  storm(g);
  g.planDeck = { liga: shuffle(g, PLANS.filter(p => p.faction === 'liga').map(p => p.id)), heg: shuffle(g, PLANS.filter(p => p.faction === 'heg').map(p => p.id)) };
  g.plans = { liga: [], heg: [] }; g.plansDone = { liga: [], heg: [] }; g.rs = blankRS();
  for (const f of ['liga', 'heg'] as Faction[]) drawPlans(g, f);
  if (opts.fuga) {
    const F = opts.fuga;
    g.fuga = { ...structuredClone(F), hand: [], pile: shuffle(g, [...F.deck]), discard: [], energy: F.energyMax, echo: null, echoSig: null, ghost: false, ambush: 0, cascoGain: 0, eclipse: false, cancelled: false, played: [] };
    g.hopeGoal = 99; g.exp = false; g.phase = 'farol';
    g.roster = { liga: [...(opts.crew ?? BASE_ROSTER.liga)], heg: [...BASE_ROSTER.heg] };
    g.ships[HEG_CAPITAL].heg += F.rank;
    // nas partidas curtas da Fuga não há planos secretos: as cartas fazem esse papel
    g.plans = { liga: [], heg: [] }; g.planDeck = { liga: [], heg: [] };
  }
  return g;
}
export const fugaRounds = (s: { fuga?: { maxRounds: number } }) => s.fuga?.maxRounds ?? RULES.maxRounds;
/** Custo real de uma carta: melhorada −1, líder de moral alta −1, de moral baixa +1. */
export function cardCost(F: FugaCfg, id: string): number {
  const c = cardOf(id); const m = c.leader ? F.moral?.[c.leader] : undefined;
  return Math.max(0, c.cost - (upgraded(id) ? 1 : 0) - (m === 'alta' ? 1 : 0) + (m === 'baixa' ? 1 : 0));
}
function drawCards(s: GameState, n: number) {
  const F = s.fuga!;
  for (let i = 0; i < n; i++) {
    if (!F.pile.length) { F.pile = shuffle(s, F.discard); F.discard = []; }
    const c = F.pile.shift(); if (c) F.hand.push(c);
  }
}
/** Alvos legais de uma carta (vista da Liga). */
export function cardTargets(s: Q & { fuga?: FugaState }, id: string): string[] {
  const c = cardOf(id); const t = T(s); const far = s.farol;
  switch (c.target) {
    case 'none': return [];
    case 'farolAdj': return far ? t.adj[far].filter(x => s.ships[x].heg === 0 && !isBlocked(s, x)) : [];
    case 'decoy': return t.farolOptions.filter(x => x !== far);
    case 'convert': return t.ids.filter(x => s.ships[x].heg === 0 && s.loyalty[x] !== 'liga');
    case 'hegNear': return t.ids.filter(x => s.ships[x].heg > 0 && [x, ...t.adj[x]].some(y => s.ships[y].liga > 0));
    case 'ligaShips': return t.ids.filter(x => s.ships[x].liga > 0);
  }
}
function moveFarol(s: GameState, to: string, quiet: boolean) {
  const from = s.farol!; const F = s.fuga!;
  s.ships[to].liga += s.ships[from].liga; s.ships[from].liga = 0; s.farol = to;
  s.probeDeck = s.probeDeck.filter(x => x !== to); if (T(s).farolOptions.includes(from)) s.probeDeck.push(from);
  const was = s.farolRevealed; s.farolRevealed = false;
  ev(s, { vis: 'liga', kind: 'efeito', faction: 'liga', system: to, text: `O Farol saltou de ${T(s).sys[from].name} para ${T(s).sys[to].name}${was ? ' e voltou a esconder-se' : ''}.` });
  if (quiet) { ev(s, { vis: 'heg', kind: 'efeito', faction: 'liga', text: was ? 'O Farol desapareceu do radar.' : 'Nada nos sensores.' }); return; }
  const rn = REG[T(s).sys[from].region];
  s.intel.heg.push({ kind: 'sinal', round: s.round, region: T(s).sys[from].region });
  if (F.counters.includes('rasto-quente')) {
    s.intel.heg.push({ kind: 'rastro', round: s.round, system: from, systems: [from, ...T(s).adj[from]] });
    ev(s, { vis: 'heg', kind: 'sinal', faction: 'liga', system: from, text: `O Caçador farejou o salto: o Farol saiu de ${T(s).sys[from].name} para um vizinho.` });
    ev(s, { vis: 'liga', kind: 'efeito', faction: 'heg', text: 'O Caçador apanhou o rasto exato do salto.' });
  } else ev(s, { vis: 'heg', kind: 'sinal', faction: 'liga', text: `O Farol saltou: ficou rasto na ${rn}.` });
}
const REG: Record<string, string> = { interior: 'Anel Interior', media: 'Faixa Média', orla: 'Orla' };
function playCard(s: GameState, id: string, target: string | null) {
  const F = s.fuga!; const c = cardOf(id);
  const at = (x: string) => T(s).sys[x].name;
  switch (c.id) {
    case 'saltar': moveFarol(s, target!, F.ghost); F.ghost = false; break;
    case 'salto-emergencia': moveFarol(s, target!, true); break;
    case 'reforcos': s.ships[s.farol!].liga += 1; ev(s, { vis: 'liga', kind: 'efeito', faction: 'liga', system: s.farol!, text: '+1 nave no Farol.' }); ev(s, { vis: 'heg', kind: 'efeito', faction: 'liga', text: 'A Liga reforçou o Farol escondido.' }); break;
    case 'casco-soldado': s.ships[s.farol!].liga += 1; F.cascoGain++; ev(s, { vis: 'liga', kind: 'efeito', faction: 'liga', system: s.farol!, text: 'O Saul soldou um casco: +1 nave no Farol.' }); break;
    case 'ruido': s.despiste = true; ev(s, { vis: 'liga', kind: 'efeito', faction: 'liga', text: 'O próximo sinal vai sair errado.' }); break;
    case 'sabotar': s.ships[target!].heg -= 1; s.stats.liga.shipsDestroyed++; ev(s, { vis: 'all', kind: 'efeito', faction: 'liga', system: target!, text: `Sabotagem: uma nave da Hegemonia explodiu em ${at(target!)}.` }); break;
    case 'emboscada': F.ambush += 2; ev(s, { vis: 'liga', kind: 'efeito', faction: 'liga', text: 'Emboscada armada: +2 dados no próximo combate em que defendes.' }); break;
    case 'vigia': drawCards(s, 2); ev(s, { vis: 'liga', kind: 'efeito', faction: 'liga', text: 'A Ilda vigiou as rotas: +2 cartas.' }); break;
    case 'falso-farol': F.echo = target!; F.echoSig = target!; ev(s, { vis: 'liga', kind: 'efeito', faction: 'liga', system: target!, text: `Eco do Farol posto em ${at(target!)}.` }); break;
    case 'radio-pirata': { const n = Math.min(2, T(s).adj[s.farol!].filter(x => s.loyalty[x] === 'liga').length); ev(s, { vis: 'all', kind: 'efeito', faction: 'liga', text: `Rádio Pirata: Esperança +${n}.` }); addHope(s, n, 'Rádio Pirata'); break; }
    case 'rota-fantasma': F.ghost = true; ev(s, { vis: 'liga', kind: 'efeito', faction: 'liga', text: 'O próximo movimento do Farol não deixa rasto.' }); break;
    case 'aliciar': s.loyalty[target!] = 'liga'; ev(s, { vis: 'all', kind: 'efeito', faction: 'liga', system: target!, text: `${at(target!)} juntou-se à Liga. Esperança +1.` }); addHope(s, 1, 'Aliciar'); break;
    case 'eclipse': F.eclipse = true; ev(s, { vis: 'all', kind: 'efeito', faction: 'liga', text: 'Eclipse: a Hegemonia não lança sondas na próxima renovação.' }); break;
    case 'frota-escondida': s.ships[target!].liga += 2; ev(s, { vis: s.farol === target ? 'liga' : 'all', kind: 'efeito', faction: 'liga', system: target!, text: `+2 naves da Liga em ${at(target!)}.` }); break;
  }
}
function drawPlans(s: GameState, f: Faction) {
  while (s.plans![f].length < RULES.plansHand && s.planDeck![f].length) s.plans![f].push(s.planDeck![f].shift()!);
}
function storm(s: GameState) {
  if (!s.map?.storm?.length) return;
  s.closed = rollStorm(s.map, () => rand(s));
  const names = s.closed.map(k => k.split('|').map(id => T(s).sys[id].name).join('–'));
  ev(s, { vis: 'all', kind: 'tempestade', text: names.length ? `Tempestade na nebulosa: fechadas ${names.join(', ')} nesta ronda.` : 'A nebulosa acalmou: todas as rotas abertas.' });
}

function ev(s: GameState, e: Omit<GameEvent, 'seq' | 'round'>) { s.log.push({ ...e, seq: ++s.seq, round: s.round }); }
function win(s: GameState, f: Faction, reason: string, decisive: string) {
  if (s.winner) return; s.winner = f; s.winReason = reason; s.decisive = decisive; s.phase = 'end'; s.pending = null;
  ev(s, { vis: 'all', kind: 'fim', faction: f, text: reason });
}
function addHope(s: GameState, n: number, why: string) {
  s.hope = Math.max(0, s.hope + n);
  if (s.hope >= s.hopeGoal) win(s, 'liga', `A esperança chegou a ${s.hopeGoal}: a Orla levanta-se com a Liga.`, why);
}

// ---------- consultas ----------
export type Q = { map?: MapDef; closed?: string[]; ships: GameState['ships']; used: Record<string, boolean>; leaderAt: Record<string, string | null>; loyalty: GameState['loyalty']; roster?: Record<Faction, string[]>; exp?: boolean; blocked?: Record<string, number>; round?: number; farol?: string | null; usedOnce?: string[] };
type RosterLike = { roster?: Record<Faction, string[]>; exp?: boolean; usedOnce?: string[] } | undefined;
/** Líderes em jogo de uma fação (com a expansão, os 3 escolhidos). */
export const leadersOf = (f: Faction, s?: RosterLike) => LEADERS.filter(l => l.faction === f && (s?.roster && s.roster[f].length ? s.roster[f].includes(l.id) : !l.exp));
/** Todos os líderes que uma fação pode escolher. */
export const poolOf = (f: Faction, exp = true) => LEADERS.filter(l => l.faction === f && (exp || !l.exp));
/** Missões disponíveis: base, mais as da expansão; as exclusivas só com o seu líder. */
export const missionsOf = (f: Faction, s?: RosterLike) => MISSIONS.filter(m => m.faction === f && (!m.exp || (s?.exp && (!m.leader || leadersOf(f, s).some(l => l.id === m.leader)) && !(m.once && s.usedOnce?.includes(m.id)))));
export const reserve = (s: Q, f: Faction) => leadersOf(f, s).filter(l => !s.used[l.id]);
const locked = (s: Q, f: Faction, sys: string) => leadersOf(f, s).some(l => s.leaderAt[l.id] === sys);
const isBlocked = (s: Q, sys: string) => (s.blocked?.[sys] ?? -1) >= (s.round ?? 0);

/** Alvos legais de uma missão, só com informação visível à própria fação. */
export function missionTargets(s: Q, m: MissionDef): string[] {
  const all = [...T(s).ids];
  const hegVisible = (id: string) => s.ships[id].heg > 0;
  switch (m.target) {
    case 'none': return [];
    case 'any': return all;
    case 'noHeg': return all.filter(id => !hegVisible(id) && s.loyalty[id] !== 'liga');
    case 'hasHeg': return all.filter(id => hegVisible(id) && (m.id !== 'repressao' || s.loyalty[id] !== 'heg'));
    case 'farolAdj': return s.farol ? T(s).adj[s.farol].filter(id => T(s).farolOptions.includes(id) && !hegVisible(id)) : [];
  }
}
export function revealable(s: GameState, f: Faction): string[] {
  return Object.keys(s.orders[f]).filter(mid => !s.revealed.includes(mid) && (MIS[mid].target === 'none' || missionTargets(s, MIS[mid]).length > 0));
}
export function moveSources(s: Q, f: Faction, target: string): string[] {
  if (f === 'liga' && isBlocked(s, target)) return [];
  return T(s).ids.filter(src => src !== target && T(s).dist[src][target] <= RULES.moveRange && s.ships[src][f] > 0 && !locked(s, f, src) && !(f === 'liga' && isBlocked(s, src)));
}
export function activationTargets(s: Q, f: Faction): string[] {
  return T(s).ids.filter(t => moveSources(s, f, t).length > 0);
}
export function canAct(s: GameState, f: Faction): boolean {
  if (revealable(s, f).length) return true;
  return reserve(s, f).length > 0 && activationTargets(s, f).length > 0;
}
export function opposers(s: Q, f: Faction) { return reserve(s, f).filter(l => l.intriga > 0); }

// ---------- aplicação ----------
export function apply(prev: GameState, a: Action): GameState {
  if (a.id && prev.actionIds.includes(a.id)) return prev; // idempotente
  if (prev.phase === 'end') throw new Error('A partida acabou.');
  const s: GameState = structuredClone(prev);
  if (a.id) { s.actionIds.push(a.id); if (s.actionIds.length > 64) s.actionIds.shift(); }
  switch (a.type) {
    case 'draft': {
      if (s.phase !== 'draft') throw new Error('A tripulação já foi escolhida.');
      const ids = [...new Set(a.leaders)];
      if (ids.length !== 3 || ids.some(id => LEAD[id]?.faction !== a.faction)) throw new Error('Escolhe 3 líderes da tua fação.');
      if (s.roster[a.faction].length) throw new Error('Essa fação já escolheu.');
      s.roster[a.faction] = ids;
      ev(s, { vis: 'all', kind: 'draft', faction: a.faction, text: `${a.faction === 'liga' ? 'A Liga' : 'A Hegemonia'} escolheu ${ids.map(id => LEAD[id].name.split(' ')[0]).join(', ')}.` });
      if (s.roster.liga.length && s.roster.heg.length) s.phase = 'farol';
      return s;
    }
    case 'placeFarol': {
      if (s.phase !== 'farol') throw new Error('Fora de fase.');
      if (!T(s).farolOptions.includes(a.system)) throw new Error('O Farol não pode ficar num sistema leal à Hegemonia.');
      if (s.fuga?.objective === 'saida' && s.fuga.exit && T(s).dist[a.system][s.fuga.exit] < 2) throw new Error('Esconde o Farol a pelo menos 2 saltos da saída.');
      s.farol = a.system; s.ships[a.system].liga += RULES.farolStart + (leadersOf('liga', s).some(l => l.id === 'saul') ? 1 : 0);
      s.probeDeck = shuffle(s, T(s).farolOptions.filter(x => x !== a.system));
      if (s.fuga?.counters.includes('olhos-orla')) s.probeDeck = [...s.probeDeck.filter(x => T(s).sys[x].region === 'orla'), ...s.probeDeck.filter(x => T(s).sys[x].region !== 'orla')];
      if (s.fuga) drawCards(s, s.fuga.draw);
      s.phase = 'assign';
      ev(s, { vis: 'liga', kind: 'farol', faction: 'liga', system: a.system, text: `O Farol foi escondido em ${T(s).sys[a.system].name}.` });
      ev(s, { vis: 'heg', kind: 'farol', faction: 'liga', text: 'A Liga escondeu o Farol algures na galáxia.' });
      signal(s); // sinal inicial
      for (let i = 0; i < (s.fuga?.probes ?? 0); i++) probe(s, 'Sonda');
      return s;
    }
    case 'assign': {
      if (s.phase !== 'assign' || s.sealed[a.faction]) throw new Error('Ordens já seladas ou fora de fase.');
      const seen = new Set<string>();
      for (const [mid, lid] of Object.entries(a.orders)) {
        const m = MIS[mid], l = LEAD[lid];
        if (!m || !l || m.faction !== a.faction || l.faction !== a.faction) throw new Error('Ordem inválida.');
        if (!leadersOf(a.faction, s).some(x => x.id === lid) || !missionsOf(a.faction, s).some(x => x.id === mid)) throw new Error('Essa missão ou líder não está em jogo.');
        if (seen.has(lid)) throw new Error('Um líder só pode ter uma missão.');
        if (m.kind === 'attempt' && l.intriga < 1) throw new Error(`${l.name} não tem Intriga para ${m.name}.`);
        seen.add(lid);
      }
      s.orders[a.faction] = { ...a.orders }; s.sealed[a.faction] = true;
      for (const lid of seen) s.used[lid] = true;
      ev(s, { vis: 'all', kind: 'selar', faction: a.faction, text: `${a.faction === 'liga' ? 'A Liga' : 'A Hegemonia'} selou ordens com ${seen.size} líder${seen.size === 1 ? '' : 'es'} em missão.` });
      if (s.sealed.liga && s.sealed.heg) { s.phase = 'command'; s.turn = 'liga'; s.passed = { liga: false, heg: false }; settleTurn(s); }
      return s;
    }
    case 'card': {
      const F = s.fuga;
      if (!F || a.faction !== 'liga') throw new Error('Não há cartas nesta partida.');
      if (!(s.phase === 'assign' || (s.phase === 'command' && s.turn === 'liga'))) throw new Error('Agora não podes jogar cartas.');
      const i = F.hand.indexOf(a.card); if (i < 0) throw new Error('Essa carta não está na tua mão.');
      const cost = cardCost(F, a.card); if (cost > F.energy) throw new Error('Falta energia.');
      const c = cardOf(a.card); let target: string | null = null;
      if (c.target !== 'none') { if (!a.target || !cardTargets(s, a.card).includes(a.target)) throw new Error('Alvo inválido para esta carta.'); target = a.target; }
      F.hand.splice(i, 1); F.discard.push(a.card); F.energy -= cost; F.played.push(c.id);
      if (TRUQUES.includes(c.id) && F.counters.includes('contra-espionagem') && !F.cancelled) {
        F.cancelled = true;
        ev(s, { vis: 'all', kind: 'carta', faction: 'liga', card: c.id, text: `O Caçador anulou ${c.name}: já conhecia esse truque.` });
        return s;
      }
      ev(s, { vis: 'liga', kind: 'carta', faction: 'liga', card: c.id, text: `Jogaste ${c.name}.` });
      if (c.kind !== 'truque') ev(s, { vis: 'heg', kind: 'carta', faction: 'liga', card: c.id, text: `A Liga jogou ${c.name}.` });
      playCard(s, a.card, target);
      return s;
    }
    case 'pass': {
      mustTurn(s, a.faction); s.passed[a.faction] = true;
      ev(s, { vis: 'all', kind: 'passar', faction: a.faction, text: `${a.faction === 'liga' ? 'A Liga' : 'A Hegemonia'} passou.` });
      nextTurn(s); return s;
    }
    case 'activate': {
      mustTurn(s, a.faction);
      const f = a.faction; const l = LEAD[a.leader];
      if (!l || l.faction !== f || s.used[l.id]) throw new Error('Esse líder não está de reserva.');
      if (!T(s).sys[a.target] || !T(s).sys[a.source] || a.source === a.target || T(s).dist[a.source][a.target] > RULES.moveRange) throw new Error('Essas naves estão longe demais.');
      if (s.ships[a.source][f] < 1 || locked(s, f, a.source)) throw new Error('Essas naves não podem sair.');
      const n = Math.max(1, Math.min(a.count ?? s.ships[a.source][f], s.ships[a.source][f]));
      s.used[l.id] = true; s.leaderAt[l.id] = a.target;
      s.ships[a.source][f] -= n; s.ships[a.target][f] += n;
      const hiddenFrom = f === 'liga' && !s.farolRevealed && a.source === s.farol;
      const hiddenTo = f === 'liga' && !s.farolRevealed && a.target === s.farol;
      const tName = T(s).sys[a.target].name, sName = T(s).sys[a.source].name;
      if (f === 'liga' && (hiddenFrom || hiddenTo)) {
        ev(s, { vis: 'liga', kind: 'mover', faction: f, system: a.target, text: `${l.name} levou ${n} nave${n > 1 ? 's' : ''} de ${sName} para ${tName}.` });
        ev(s, { vis: 'heg', kind: 'mover', faction: f, system: hiddenTo ? a.source : a.target,
          text: hiddenTo ? `Naves da Liga saíram de ${sName} por uma rota oculta.` : `${n} nave${n > 1 ? 's' : ''} da Liga surgi${n > 1 ? 'ram' : 'u'} em ${tName}, vindas de uma rota oculta.` });
        s.intel.heg.push({ kind: 'rastro', round: s.round, system: hiddenTo ? a.source : a.target, systems: T(s).ids.filter(x => T(s).dist[x][hiddenTo ? a.source : a.target] <= RULES.moveRange) });
      } else {
        ev(s, { vis: 'all', kind: 'mover', faction: f, system: a.target, from: a.source, text: `${l.name} levou ${n} nave${n > 1 ? 's' : ''} de ${sName} para ${tName}.` });
      }
      if (f === 'heg' && a.target === s.farol && !s.farolRevealed) {
        s.farolRevealed = true;
        ev(s, { vis: 'all', kind: 'revelar-farol', faction: 'heg', system: a.target, text: `O Farol foi descoberto em ${tName}!` });
      }
      if (s.ships[a.target].liga > 0 && s.ships[a.target].heg > 0 || (f === 'heg' && a.target === s.farol)) combat(s, a.target, f, a.source);
      if (f === 'heg' && a.target === s.farol && s.ships[a.target].heg > 0 && s.ships[a.target].liga === 0)
        win(s, 'heg', `A Hegemonia tomou o Farol em ${tName}.`, `${l.name} entrou em ${tName}`);
      if (!s.winner) nextTurn(s);
      return s;
    }
    case 'reveal': {
      mustTurn(s, a.faction);
      const m = MIS[a.mission]; const lid = s.orders[a.faction][a.mission];
      if (!m || !lid || s.revealed.includes(m.id)) throw new Error('Essa missão não está atribuída.');
      let target: string | null = null;
      if (m.target !== 'none') {
        if (!a.target || !missionTargets(s, m).includes(a.target)) throw new Error('Alvo inválido para esta missão.');
        target = a.target;
      }
      s.revealed.push(m.id);
      const l = LEAD[lid];
      ev(s, { vis: 'all', kind: 'revelar', faction: a.faction, system: target ?? undefined, text: `${l.name} revelou ${m.name}${target ? ` em ${T(s).sys[target].name}` : ''}.` });
      if (m.kind === 'resolve') { resolveMission(s, a.faction, m.id, target, lid); if (!s.winner) nextTurn(s); return s; }
      if (opposers(s, other(a.faction)).length) { s.pending = { faction: a.faction, mission: m.id, leader: lid, target }; s.phase = 'oppose'; return s; }
      attempt(s, { faction: a.faction, mission: m.id, leader: lid, target }, null);
      if (!s.winner) nextTurn(s);
      return s;
    }
    case 'oppose': {
      if (s.phase !== 'oppose' || !s.pending || a.faction === s.pending.faction) throw new Error('Não há missão para opor.');
      let opp: string | null = null;
      if (a.leader) {
        const l = LEAD[a.leader];
        if (!l || l.faction !== a.faction || s.used[l.id] || l.intriga < 1) throw new Error('Esse líder não pode opor-se.');
        s.used[l.id] = true; opp = l.id; s.stats[a.faction].opposed++;
      }
      const p = s.pending; s.pending = null; s.phase = 'command';
      attempt(s, p, opp);
      if (!s.winner) nextTurn(s);
      return s;
    }
  }
}

function mustTurn(s: GameState, f: Faction) {
  if (s.phase !== 'command') throw new Error('Não é a fase de comando.');
  if (s.turn !== f) throw new Error('Não é a tua vez.');
}

function attempt(s: GameState, p: Pending, opp: string | null) {
  const att = roll(s, LEAD[p.leader].intriga); const def = opp ? roll(s, LEAD[opp].intriga) : null;
  const hits = (r: number[]) => r.filter(x => x >= RULES.missionHit).length;
  const ok = def ? hits(att) > hits(def) : hits(att) >= 1;
  const m = MIS[p.mission];
  ev(s, { vis: 'all', kind: 'tentativa', faction: p.faction, roll: { att, def, ok },
    text: `${m.name}: ${ok ? 'sucesso' : 'falhou'}${opp ? ` contra ${LEAD[opp].name}` : ''}.` });
  if (ok) { s.stats[p.faction].missionsOk++; s.rs?.[p.faction].ok.push({ m: p.mission, t: p.target }); resolveMission(s, p.faction, p.mission, p.target, p.leader); }
  else s.stats[p.faction].missionsFail++;
}

function resolveMission(s: GameState, f: Faction, mid: string, target: string | null, lid: string) {
  const who = LEAD[lid].name;
  switch (mid) {
    case 'propaganda': { const n = s.plans && traitOf(target!) === 'santuario' ? 2 : 1; s.loyalty[target!] = 'liga'; ev(s, { vis: 'all', kind: 'efeito', faction: f, system: target!, text: `${T(s).sys[target!].name} junta-se à Liga. Esperança +${n}.` }); addHope(s, n, `Propaganda de ${who} em ${T(s).sys[target!].name}`); break; }
    case 'sabotagem': s.ships[target!].heg = Math.max(0, s.ships[target!].heg - 1); s.stats.liga.shipsDestroyed++; if (s.rs) s.rs.liga.kills++; ev(s, { vis: 'all', kind: 'efeito', faction: f, system: target!, text: `Uma nave da Hegemonia explodiu em ${T(s).sys[target!].name}. Esperança +1.` }); if (RULES.sabotageHope) addHope(s, RULES.sabotageHope, `Sabotagem de ${who} em ${T(s).sys[target!].name}`); break;
    case 'despiste': s.despiste = true; ev(s, { vis: 'liga', kind: 'efeito', faction: f, text: 'O próximo sinal da Hegemonia vai apontar para a região errada.' }); ev(s, { vis: 'heg', kind: 'efeito', faction: f, text: 'A Liga baralhou as comunicações. Desconfia do próximo sinal.' }); break;
    case 'angariar': s.queue.push({ faction: 'liga', count: 1, ready: s.round + 1 }); ev(s, { vis: 'all', kind: 'efeito', faction: f, text: `A Liga angariou 1 nave, pronta na ronda ${s.round + 1}.` }); break;
    case 'varrimento': {
      const area = [target!, ...T(s).adjAll[target!]]; let hit = !!s.farol && area.includes(s.farol) && !(s.plans && traitOf(s.farol) === 'gruta');
      if (!hit && s.fuga?.echo && area.includes(s.fuga.echo)) { hit = true; s.fuga.echo = null; }
      s.intel.heg.push({ kind: 'varrimento', round: s.round, system: target!, systems: area, hit });
      ev(s, { vis: 'heg', kind: 'efeito', faction: f, system: target!, text: hit ? `Varrimento positivo: o Farol está em ${T(s).sys[target!].name} ou num vizinho!` : `Varrimento negativo: o Farol não está em ${T(s).sys[target!].name} nem nos vizinhos.` });
      ev(s, { vis: 'liga', kind: 'efeito', faction: f, system: target!, text: hit ? 'O varrimento apanhou o sinal do Farol.' : 'O varrimento não encontrou nada.' });
      break;
    }
    case 'interrogatorio': probe(s, 'Interrogatório'); break;
    case 'repressao': { const n = s.plans && traitOf(target!) === 'santuario' ? 2 : 1; s.loyalty[target!] = 'heg'; ev(s, { vis: 'all', kind: 'efeito', faction: f, system: target!, text: `${T(s).sys[target!].name} foi submetido à Hegemonia. Esperança −${n}.` }); addHope(s, -n, ''); break; }
    case 'contrabando': {
      const n = T(s).systems.filter(x => s.loyalty[x.id] === 'liga').length;
      if (n >= 5) { ev(s, { vis: 'all', kind: 'efeito', faction: f, text: `O contrabando chegou a ${n} sistemas leais. Esperança +1.` }); addHope(s, 1, `Contrabando de ${who}`); }
      else ev(s, { vis: 'all', kind: 'efeito', faction: f, text: 'O contrabando não encontrou portos suficientes (precisa de 5 sistemas leais).' });
      break;
    }
    case 'rotafalsa': s.usedOnce.push('rotafalsa'); s.skipProbes++; ev(s, { vis: 'all', kind: 'efeito', faction: f, text: 'Rotas falsas espalhadas: a Hegemonia lança menos 1 sonda na próxima renovação.' }); break;
    case 'mudanca': {
      const from = s.farol!; const to = target!;
      s.usedOnce.push('mudanca');
      if (!s.probeDeck.includes(to)) { ev(s, { vis: 'all', kind: 'efeito', faction: f, text: 'A Mudança falhou: a rota estava vigiada por uma sonda.' }); break; }
      s.intel.heg.push({ kind: 'mudanca', round: s.round });
      s.intel.heg.push({ kind: 'sinal', round: s.round, region: T(s).sys[to].region });
      s.ships[to].liga += s.ships[from].liga; s.ships[from].liga = 0; s.farol = to;
      s.probeDeck = s.probeDeck.filter(x => x !== to); s.probeDeck.push(from);
      ev(s, { vis: 'liga', kind: 'efeito', faction: f, system: to, text: `${who} mudou o Farol de ${T(s).sys[from].name} para ${T(s).sys[to].name}.` });
      ev(s, { vis: 'heg', kind: 'efeito', faction: f, text: `A Liga mudou o Farol de sítio. A mudança deixou rasto na ${({ interior: 'Anel Interior', media: 'Faixa Média', orla: 'Orla' } as Record<string, string>)[T(s).sys[to].region]}.` });
      break;
    }
    case 'bloqueio': s.blocked[target!] = s.round + 1; ev(s, { vis: 'all', kind: 'efeito', faction: f, system: target!, text: `${T(s).sys[target!].name} está bloqueado à Liga até ao fim da ronda ${s.round + 1}.` }); break;
    case 'patrulha': probe(s, 'Patrulha'); break;
    case 'inquisicao': {
      const region = T(s).sys[s.farol!].region; s.intel.heg.push({ kind: 'sinal', round: s.round, region });
      ev(s, { vis: 'heg', kind: 'sinal', faction: f, text: `Inquisição: o Farol está de certeza na ${({ interior: 'Anel Interior', media: 'Faixa Média', orla: 'Orla' } as Record<string, string>)[region]}.` });
      ev(s, { vis: 'liga', kind: 'efeito', faction: f, text: 'A Inquisição arrancou um sinal verdadeiro sobre o Farol.' });
      break;
    }
    case 'mobilizar': s.queue.push({ faction: 'heg', count: 2, ready: s.round + 1 }); ev(s, { vis: 'all', kind: 'efeito', faction: f, text: `A Hegemonia mobilizou 2 naves, prontas na ronda ${s.round + 1}.` }); break;
  }
}

function probe(s: GameState, why: string) {
  const c = s.probeDeck.shift();
  if (!c) { ev(s, { vis: 'heg', kind: 'sonda', faction: 'heg', text: 'Já não há sondas por lançar.' }); return; }
  s.intel.heg.push({ kind: 'sonda', round: s.round, system: c });
  ev(s, { vis: 'heg', kind: 'sonda', faction: 'heg', system: c, text: `${why}: o Farol não está em ${T(s).sys[c].name}.` });
  ev(s, { vis: 'liga', kind: 'sonda', faction: 'heg', text: why === 'Sonda' ? 'A Hegemonia lançou uma sonda.' : `A Hegemonia lançou uma sonda extra (${why.toLowerCase()}).` });
}
function signal(s: GameState) {
  if (!s.farol) return;
  const truth = T(s).sys[s.farol].region; const regions: RegionId[] = ['interior', 'media', 'orla'];
  const honest = !s.despiste && rand(s) < RULES.signalTruth;
  const wrong = regions.filter(r => r !== truth); let region = honest ? truth : wrong[Math.floor(rand(s) * wrong.length)];
  if (s.fuga?.echoSig) { region = T(s).sys[s.fuga.echoSig].region; s.fuga.echoSig = null; }
  s.intel.heg.push({ kind: 'sinal', round: s.round, region });
  const rn = { interior: 'Anel Interior', media: 'Faixa Média', orla: 'Orla' }[region];
  ev(s, { vis: 'heg', kind: 'sinal', faction: 'heg', text: `Sinal intercetado: o Farol parece estar na ${rn}. Fiável 2 vezes em 3.` });
  ev(s, { vis: 'liga', kind: 'sinal', faction: 'heg', text: s.despiste ? 'O despiste resultou: a Hegemonia recebeu um sinal falso.' : 'A Hegemonia intercetou um sinal do Farol.' });
  s.despiste = false;
}

function combat(s: GameState, sys: string, attacker: Faction, source: string) {
  const defender = other(attacker); const rounds: CombatRound[] = [];
  const isFarol = sys === s.farol;
  const lead = (f: Faction) => leadersOf(f, s).filter(l => s.leaderAt[l.id] === sys).reduce((a, l) => Math.max(a, l.comando), 0);
  const rheaHere = s.leaderAt.rhea === sys && attacker === 'heg';
  const shield = isFarol && !rheaHere ? RULES.farolShield : 0;
  const startHeg = s.ships[sys].heg; const start = { att: s.ships[sys][attacker], def: s.ships[sys][defender] };
  for (let r = 0; r < RULES.maxCombatRounds && s.ships[sys].liga > 0 && s.ships[sys].heg > 0 || (r === 0 && isFarol && attacker === 'heg' && s.ships[sys].heg > 0); r++) {
    const fort = s.plans && traitOf(sys) === 'fortaleza' ? RULES.fortressDice : 0;
    const amb = s.fuga && defender === 'liga' ? s.fuga.ambush : 0;
    const dice = (f: Faction) => Math.min(RULES.maxShipDice, s.ships[sys][f]) + lead(f) + (f === 'liga' ? shield + (f === defender ? amb : 0) : 0) + (f === defender ? fort : 0);
    const att = roll(s, dice(attacker)), def = roll(s, dice(defender));
    const h = (x: number[]) => x.filter(v => v >= RULES.combatHit).length;
    const defLoss = Math.min(s.ships[sys][defender], h(att)), attLoss = Math.min(s.ships[sys][attacker], h(def));
    s.ships[sys][defender] -= defLoss; s.ships[sys][attacker] -= attLoss;
    s.stats[attacker].shipsDestroyed += defLoss; s.stats[defender].shipsDestroyed += attLoss;
    if (s.rs) { s.rs[attacker].kills += defLoss; s.rs[defender].kills += attLoss; }
    rounds.push({ att, def, attLoss, defLoss });
  }
  if (s.fuga && defender === 'liga') s.fuga.ambush = 0;
  const who = leadersOf('liga', s).filter(l => s.leaderAt[l.id] === sys).map(l => l.id);
  let winner: Faction | null = null;
  if (s.ships[sys].liga > 0 && s.ships[sys].heg === 0) winner = 'liga';
  else if (s.ships[sys].heg > 0 && s.ships[sys].liga === 0) winner = 'heg';
  else if (s.ships[sys].heg > 0 && s.ships[sys].liga > 0) { s.ships[source][attacker] += s.ships[sys][attacker]; s.ships[sys][attacker] = 0; winner = defender; }
  if (winner) s.stats[winner].combatsWon++;
  const name = T(s).sys[sys].name;
  const text = winner === null ? `Combate em ${name}: as duas frotas foram destruídas.`
    : `Combate em ${name}: ${winner === 'liga' ? 'a Liga' : 'a Hegemonia'} ${winner === attacker ? 'venceu' : 'resistiu'}.`;
  ev(s, { vis: 'all', kind: 'combate', faction: attacker, system: sys, text, who, combat: { system: sys, attacker, rounds, winner, farol: isFarol, start } });
  if (startHeg > 0 && s.ships[sys].heg === 0 && winner === 'liga' && RULES.combatHope) addHope(s, RULES.combatHope, `Vitória da Liga em ${name}`);
}

function nextTurn(s: GameState) { if (!s.passed[other(s.turn)]) s.turn = other(s.turn); settleTurn(s); }
function settleTurn(s: GameState) {
  for (let i = 0; i < 4; i++) {
    if (s.passed.liga && s.passed.heg) return refresh(s);
    if (!s.passed[s.turn] && canAct(s, s.turn)) return;
    if (!s.passed[s.turn]) s.passed[s.turn] = true;
    s.turn = other(s.turn);
  }
  if (s.passed.liga && s.passed.heg) refresh(s);
}

function refresh(s: GameState) {
  ev(s, { vis: 'all', kind: 'renovacao', text: `Renovação da ronda ${s.round}.` });
  scorePlans(s); if (s.winner) return;
  if (s.fuga && s.round >= s.fuga.maxRounds) {
    if (s.fuga.objective === 'saida' && s.farol !== s.fuga.exit) win(s, 'heg', 'O Farol não chegou ao ponto de salto a tempo.', `Fim da ronda ${s.round} longe da saída`);
    else win(s, 'liga', s.fuga.objective === 'saida' ? 'O Farol chegou ao ponto de salto e escapou.' : 'O Farol aguentou: a patrulha perdeu-lhe o rasto.', `Fim da ronda ${s.round}`);
    return;
  }
  if (!s.fuga && s.round >= RULES.maxRounds) {
    if (RULES.endWinner === 'heg') win(s, 'heg', 'O cerco fechou-se antes de a esperança se espalhar.', `Fim da ronda ${s.round} com Esperança ${s.hope}`);
    else win(s, 'liga', 'O Farol resistiu escondido até ao fim: a Hegemonia desistiu da caça.', `Fim da ronda ${s.round} sem o Farol tomado`);
    return;
  }
  s.used = {}; s.leaderAt = {}; s.orders = { liga: {}, heg: {} }; s.sealed = { liga: false, heg: false }; s.revealed = [];
  // chegadas
  for (const q of s.queue.filter(q => q.ready <= s.round + 0 + 0 && q.ready === s.round)) deploy(s, q);
  s.queue = s.queue.filter(q => q.ready !== s.round);
  const hegAnt = s.plans ? withTrait(s, 'antena').filter(id => controls(hegCtx(s), 'heg', id)) : [];
  const ligaAnt = s.plans ? withTrait(s, 'antena').filter(id => controls(s, 'liga', id) && !(id === s.farol && !s.farolRevealed)) : [];
  const fugaP = s.fuga ? (s.fuga.eclipse ? -99 : (s.fuga.rank >= 2 ? 1 : 0) + (s.fuga.probes ?? 0)) : 0;
  if (s.fuga?.eclipse) { s.fuga.eclipse = false; ev(s, { vis: 'all', kind: 'efeito', text: 'O Eclipse cegou as sondas da Hegemonia.' }); }
  for (let i = 0; i < RULES.probesPerRound + (s.exp ? 1 : 0) - s.skipProbes + hegAnt.length + fugaP; i++) probe(s, i >= RULES.probesPerRound + (s.exp ? 1 : 0) - s.skipProbes ? 'Antena' : 'Sonda');
  if (ligaAnt.length) { s.despiste = true; ev(s, { vis: 'all', kind: 'poder', faction: 'liga', system: ligaAnt[0], text: `A Liga controla a Antena de ${T(s).sys[ligaAnt[0]].name}: o sinal desta ronda vem baralhado.` }); }
  if (s.skipProbes) ev(s, { vis: 'all', kind: 'efeito', text: 'As rotas falsas custaram uma sonda à Hegemonia.' });
  s.skipProbes = 0;
  signal(s);
  for (const f of ['liga', 'heg'] as Faction[]) {
    const loyal = T(s).systems.filter(x => s.loyalty[x.id] === f && x.pop > 0 && s.ships[x.id][other(f)] === 0).length;
    const n = Math.min(RULES.buildMax, Math.max(RULES.buildMin, loyal)) + (f === 'liga' ? 1 : RULES.hegBuildBonus);
    s.queue.push({ faction: f, count: n, ready: s.round + 1 });
    ev(s, { vis: 'all', kind: 'construir', faction: f, text: `${f === 'liga' ? 'A Liga' : 'A Hegemonia'} pôs ${n} nave${n > 1 ? 's' : ''} na fila, prontas na ronda ${s.round + 1}.` });
  }
  if (s.plans) for (const id of withTrait(s, 'estaleiro')) for (const f of ['liga', 'heg'] as Faction[]) {
    if (!controls(ctxFor(s, f), f, id) || (f === 'liga' && id === s.farol && !s.farolRevealed)) continue;
    s.ships[id][f] += 1;
    if (f === 'heg' && id === s.farol && !s.farolRevealed) { // os reforços dão com o Farol
      s.farolRevealed = true; ev(s, { vis: 'all', kind: 'revelar-farol', faction: 'heg', system: id, text: `Os reforços do Estaleiro encontraram o Farol em ${T(s).sys[id].name}!` });
      combat(s, id, 'heg', id);
      if (s.ships[id].heg > 0 && s.ships[id].liga === 0) { win(s, 'heg', `A Hegemonia tomou o Farol em ${T(s).sys[id].name}.`, `Reforços do Estaleiro em ${T(s).sys[id].name}`); return; }
      continue;
    }
    ev(s, { vis: 'all', kind: 'poder', faction: f, system: id, text: `O Estaleiro de ${T(s).sys[id].name} deu 1 nave ${f === 'liga' ? 'à Liga' : 'à Hegemonia'}.` });
  }
  if (s.rs) s.rs = blankRS();
  s.round++; s.phase = 'assign'; s.turn = 'liga'; s.passed = { liga: false, heg: false };
  if (s.fuga) { const F = s.fuga; F.discard.push(...F.hand); F.hand = []; F.energy = F.energyMax; F.cancelled = false; drawCards(s, F.draw); }
  ev(s, { vis: 'all', kind: 'ronda', text: `Começa a ronda ${s.round} de ${fugaRounds(s)}.` });
  storm(s);
}
/** O que a Hegemonia vê: o Farol escondido não tem naves. Os efeitos da Hegemonia usam isto para não denunciarem o Farol. */
function hegCtx(s: GameState): GameState {
  if (!s.farol || s.farolRevealed) return s;
  return { ...s, ships: { ...s.ships, [s.farol]: { liga: 0, heg: s.ships[s.farol].heg } } };
}
const ctxFor = (s: GameState, f: Faction) => (f === 'heg' ? hegCtx(s) : s);
function scorePlans(s: GameState) {
  if (!s.plans) return;
  for (const f of ['liga', 'heg'] as Faction[]) {
    const done = s.plans[f].filter(id => planDone(ctxFor(s, f), id as any)).slice(0, RULES.plansPerRound);
    for (const id of done) {
      s.plans[f] = s.plans[f].filter(x => x !== id); s.plansDone![f].push(id);
      ev(s, { vis: 'all', kind: 'plano', faction: f, text: `${f === 'liga' ? 'A Liga' : 'A Hegemonia'} cumpriu o plano «${PLAN[id].name}»: ${PLAN_REWARD[f]}.` });
      if (f === 'liga') addHope(s, 1, `Plano «${PLAN[id].name}»`);
      else { addHope(s, -1, ''); probe(s, 'Plano'); }
      if (s.winner) return;
    }
    drawPlans(s, f);
  }
}
function deploy(s: GameState, q: QueueItem) {
  let at: string | null = null;
  if (q.faction === 'liga') at = s.farol;
  else {
    const cands = [HEG_CAPITAL, ...T(s).ids].filter(id => s.loyalty[id] === 'heg' && s.ships[id].liga === 0);
    at = cands[0] ?? T(s).ids.find(id => s.ships[id].heg > 0) ?? null;
  }
  if (!at) return;
  s.ships[at][q.faction] += q.count;
  const n = q.count;
  if (q.faction === 'liga' && !s.farolRevealed) {
    ev(s, { vis: 'liga', kind: 'chegada', faction: 'liga', system: at, text: `Chegaram ${n} nave${n > 1 ? 's' : ''} ao Farol.` });
    ev(s, { vis: 'heg', kind: 'chegada', faction: 'liga', text: `Chegaram ${n} nave${n > 1 ? 's' : ''} da Liga ao Farol escondido.` });
  } else ev(s, { vis: 'all', kind: 'chegada', faction: q.faction, system: at, text: `Chegaram ${n} nave${n > 1 ? 's' : ''} ${q.faction === 'liga' ? 'da Liga' : 'da Hegemonia'} a ${T(s).sys[at].name}.` });
}

// ---------- vista por assento ----------
export interface View {
  me: Faction; round: number; phase: Phase; hope: number; turn: Faction; passed: Record<Faction, boolean>;
  loyalty: GameState['loyalty']; ships: GameState['ships']; hiddenLiga: number | null;
  farol: string | null; farolRevealed: boolean;
  myOrders: Record<string, string>; rivalCommitted: number; sealed: Record<Faction, boolean>;
  revealed: string[]; used: Record<string, boolean>; leaderAt: Record<string, string | null>;
  pending: Pending | null; queue: QueueItem[]; intel: Intel[]; log: GameEvent[];
  probesLeft: number; winner: Faction | null; winReason: string; decisive: string; stats: GameState['stats'];
  exp: boolean; roster: Record<Faction, string[]>; blocked: Record<string, number>; usedOnce: string[]; hopeGoal: number;
  map: MapDef; closed: string[];
  /** v2: os meus planos (secretos), quantos tem o rival, os cumpridos (públicos) e o balanço da ronda. */
  myPlans: string[]; rivalPlans: number; plansDone: Record<Faction, string[]>; rs: Record<Faction, RoundStats>; v2: boolean;
  /** Só no fim: tudo o que estava escondido, para a revelação. */
  maxRounds?: number;
  fuga?: { objective: 'aguentar' | 'saida'; exit?: string; maxRounds: number; rank: number; counters: string[]; hand?: string[]; energy?: number; energyMax?: number; pile?: number; discard?: number; echo?: string | null; ghost?: boolean; ambush?: number; moral?: FugaCfg['moral'] };
  reveal?: { farol: string | null; log: GameEvent[]; plans: Record<Faction, string[]>; probes: string[]; sweeps: Intel[]; signals: Intel[] };
}
export function viewFor(s: GameState, me: Faction): View {
  const hide = me === 'heg' && !s.farolRevealed && !s.winner && !!s.farol;
  const ships = structuredClone(s.ships); let hiddenLiga: number | null = null;
  const leaderAt = { ...s.leaderAt };
  if (hide) {
    hiddenLiga = ships[s.farol!].liga; ships[s.farol!].liga = 0;
    for (const l of leadersOf('liga', s)) if (leaderAt[l.id] === s.farol) leaderAt[l.id] = null;
  }
  const rival = other(me);
  const used: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(s.used)) used[k] = v;
  return {
    me, round: s.round, phase: s.phase, hope: s.hope, turn: s.turn, passed: { ...s.passed },
    loyalty: { ...s.loyalty }, ships, hiddenLiga, farol: me === 'liga' || !hide ? s.farol : null, farolRevealed: s.farolRevealed,
    myOrders: { ...s.orders[me] }, rivalCommitted: Object.keys(s.orders[rival]).length, sealed: { ...s.sealed },
    revealed: [...s.revealed], used, leaderAt, pending: s.pending ? { ...s.pending } : null,
    queue: s.queue.map(q => ({ ...q })), intel: s.intel[me].map(i => ({ ...i })),
    log: s.log.filter(e => e.vis === 'all' || e.vis === me), probesLeft: s.probeDeck.length,
    winner: s.winner, winReason: s.winReason, decisive: s.decisive, stats: structuredClone(s.stats),
    hopeGoal: s.hopeGoal, exp: s.exp, roster: structuredClone(s.roster), blocked: { ...s.blocked }, usedOnce: [...s.usedOnce],
    map: s.map ?? CLASSIC, closed: [...(s.closed ?? [])],
    myPlans: [...(s.plans?.[me] ?? [])], rivalPlans: s.plans?.[rival].length ?? 0, plansDone: structuredClone(s.plansDone ?? { liga: [], heg: [] }), rs: structuredClone(s.rs ?? blankRS()), v2: !!s.plans,
    maxRounds: fugaRounds(s),
    fuga: s.fuga ? { objective: s.fuga.objective, exit: s.fuga.exit, maxRounds: s.fuga.maxRounds, rank: s.fuga.rank, counters: [...s.fuga.counters],
      ...(me === 'liga' ? { hand: [...s.fuga.hand], energy: s.fuga.energy, energyMax: s.fuga.energyMax, pile: s.fuga.pile.length, discard: s.fuga.discard.length, echo: s.fuga.echo, ghost: s.fuga.ghost, ambush: s.fuga.ambush, moral: { ...(s.fuga.moral ?? {}) } } : {}) } : undefined,
    reveal: s.winner ? { farol: s.farol, log: s.log.map(e => ({ ...e })), plans: structuredClone(s.plans ?? { liga: [], heg: [] }), probes: s.intel.heg.filter(i => i.kind === 'sonda').map(i => i.system!), sweeps: s.intel.heg.filter(i => i.kind === 'varrimento').map(i => ({ ...i })), signals: s.intel.heg.filter(i => i.kind === 'sinal').map(i => ({ ...i })) } : undefined,
  };
}
