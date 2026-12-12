// A Fuga do Farol: uma viagem por setores. Este módulo é puro (sem React) e determinístico pela semente.
import { createMatch, winnerOf, Match } from '../engine/modes';
import type { FugaCfg, GameState } from '../engine/game';
import { generateMap, mapFor } from '../data/mapas';
import { topo } from '../data/mapas';
import { CARDS, cardOf, baseId } from '../data/cartas';
import { LEADERS } from '../data/regras';
import { Hunter, learn, Counter, loadHunter } from './cacador';
import { ENCOUNTERS } from './encontros';

export type NodeKind = 'patrulha' | 'elite' | 'encontro' | 'estaleiro' | 'mercado' | 'tempestade' | 'bloqueio';
export interface RNode { id: string; layer: number; kind: NodeKind; next: string[]; x: number }
export type Moral = 'alta' | 'normal' | 'baixa';
export interface Crew { id: string; moral: Moral; wounds: number; fallen?: boolean }
export type Stage =
  | { k: 'map' }
  | { k: 'battle'; node: string; match: Match }
  | { k: 'reward'; node: string; won: boolean; picks: string[]; notes: string[]; learned: string[] }
  | { k: 'event'; node: string; ev: string; result?: string }
  | { k: 'shop'; node: string; stock: string[]; bought: string[] }
  | { k: 'yard'; node: string; done?: string }
  | { k: 'end'; won: boolean; why: string };
export interface Run {
  v: 1; seed: number; rng: number; sector: string;
  nodes: RNode[]; at: string | null; visited: string[];
  casco: number; cascoMax: number; comb: number; cred: number; hope: number;
  crew: Crew[]; deck: string[]; seenEvents: string[];
  hunter: Hunter; stage: Stage; diary: { node: string; text: string }[]; battles: number; score: number;
}

export const KIND_NAME: Record<NodeKind, string> = { patrulha: 'Patrulha', elite: 'Elite', encontro: 'Encontro', estaleiro: 'Estaleiro', mercado: 'Mercado', tempestade: 'Tempestade', bloqueio: 'Bloqueio' };
export const KIND_HELP: Record<NodeKind, string> = {
  patrulha: 'Partida de 3 rondas contra uma patrulha.',
  elite: 'Partida contra o Caçador. Mais difícil, melhor recompensa.',
  encontro: 'Uma cena com escolhas.',
  estaleiro: 'Reparar o casco, melhorar ou tirar uma carta.',
  mercado: 'Comprar cartas, reparações ou recrutar.',
  tempestade: 'Partida na nebulosa: rotas a fechar, recompensa maior.',
  bloqueio: 'O chefe: o Caçador fecha o Portal de Vau. 5 rondas.',
};
export const SECTOR = 'Orla de Ferrum';
const START_CREW = ['ilda', 'mira', 'bento'];
const BASE_DECK = ['saltar', 'saltar', 'reforcos', 'reforcos', 'ruido', 'sabotar'];
const PRICE = { card: 4, rare: 6, repair: 4, recruit: 6, remove: 3 };
export { PRICE };

// ---------- aleatório ----------
export function rnd(r: { rng: number }): number {
  let t = (r.rng = (r.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T,>(r: Run, a: T[]): T => a[Math.floor(rnd(r) * a.length)];

// ---------- tripulação e baralho ----------
export const cardsOfLeader = (id: string) => CARDS.filter(c => c.leader === id).map(c => c.id);
export const hasCrew = (r: Run, id: string) => r.crew.some(c => c.id === id && !c.fallen);
export const liveCrew = (r: Run) => r.crew.filter(c => !c.fallen);
export function addCard(r: Run, id: string) { r.deck.push(id); }
export function addCrew(r: Run, id: string): boolean {
  if (hasCrew(r, id) || liveCrew(r).length >= 4) return false;
  r.crew.push({ id, moral: 'normal', wounds: 0 }); r.deck.push(...cardsOfLeader(id)); return true;
}
export function moral(r: Run, id: string, d: 1 | -1) {
  const c = r.crew.find(x => x.id === id && !x.fallen); if (!c) return;
  const order: Moral[] = ['baixa', 'normal', 'alta']; c.moral = order[Math.max(0, Math.min(2, order.indexOf(c.moral) + d))];
}
/** Fere um tripulante ao acaso (ou o indicado). Devolve o nome de quem ficou ferido. */
export function wound(r: Run, id?: string): string | null {
  const live = liveCrew(r); const c = id ? live.find(x => x.id === id) : live[Math.floor(rnd(r) * live.length)];
  if (!c) return null;
  c.wounds++;
  const name = leaderName(c.id);
  if (c.wounds > 2) { c.fallen = true; r.deck = r.deck.filter(k => cardOf(k).leader !== c.id); r.diary.push({ node: r.at ?? '', text: `${name} caiu e não volta a esta fuga.` }); }
  return name;
}
export const leaderName = (id: string) => LEADERS.find(l => l.id === id)?.name.split(' ')[0] ?? id;

// ---------- criação ----------
export function newRun(seed: number, hunter: Hunter = loadHunter()): Run {
  const r: Run = {
    v: 1, seed, rng: seed >>> 0, sector: SECTOR, nodes: [], at: null, visited: [],
    casco: 10, cascoMax: 10, comb: 4, cred: 5, hope: 0,
    crew: START_CREW.map(id => ({ id, moral: 'normal' as Moral, wounds: 0 })), deck: [...BASE_DECK, ...START_CREW.flatMap(cardsOfLeader)], seenEvents: [],
    hunter: structuredClone(hunter), stage: { k: 'map' }, diary: [], battles: 0, score: 0,
  };
  r.nodes = buildMap(r);
  r.diary.push({ node: '', text: `A fuga começou na ${SECTOR}. ${hunter.name} vem atrás de ti.` });
  return r;
}
/** 5 camadas: 4 escolhas de rota e o Bloqueio. */
function buildMap(r: Run): RNode[] {
  const layers: NodeKind[][] = [
    ['patrulha', 'encontro'],
    [pick(r, ['patrulha', 'tempestade']), 'encontro', pick(r, ['mercado', 'patrulha'])],
    ['elite', pick(r, ['patrulha', 'tempestade']), 'encontro'],
    ['estaleiro', pick(r, ['mercado', 'encontro'])],
    ['bloqueio'],
  ];
  // baralhar a ordem dentro de cada camada (exceto a última)
  for (const l of layers.slice(0, 4)) for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd(r) * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  const nodes: RNode[] = [];
  layers.forEach((l, li) => l.forEach((kind, i) => nodes.push({ id: `n${li}${i}`, layer: li, kind, next: [], x: l.length === 1 ? 0.5 : i / (l.length - 1) })));
  for (const n of nodes) {
    const nx = nodes.filter(m => m.layer === n.layer + 1);
    if (!nx.length) continue;
    const sorted = [...nx].sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x));
    n.next = sorted.slice(0, nx.length === 1 ? 1 : 2).map(m => m.id);
  }
  // cada nó tem pelo menos uma entrada
  for (const m of nodes.filter(m => m.layer > 0)) if (!nodes.some(n => n.next.includes(m.id))) {
    const prev = nodes.filter(n => n.layer === m.layer - 1).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0]; prev.next.push(m.id);
  }
  return nodes;
}
export const node = (r: Run, id: string) => r.nodes.find(n => n.id === id)!;
export function reachable(r: Run): string[] {
  if (r.stage.k !== 'map') return [];
  if (!r.at) return r.nodes.filter(n => n.layer === 0).map(n => n.id);
  return node(r, r.at).next;
}

// ---------- saltar para um nó ----------
export function jump(prev: Run, id: string): Run {
  const r = structuredClone(prev);
  if (!reachable(r).includes(id)) throw new Error('Esse nó não está ao alcance.');
  if (r.comb > 0) r.comb--; else { r.casco -= 2; r.diary.push({ node: id, text: 'Sem combustível: o salto forçado custou 2 de casco.' }); }
  r.at = id; r.visited.push(id);
  if (r.casco <= 0) return end(r, false, 'O casco do Farol cedeu no salto.');
  const n = node(r, id);
  switch (n.kind) {
    case 'encontro': {
      const left = ENCOUNTERS.filter(e => !r.seenEvents.includes(e.id));
      const e = pick(r, left.length ? left : ENCOUNTERS); r.seenEvents.push(e.id);
      r.stage = { k: 'event', node: id, ev: e.id }; break;
    }
    case 'mercado': r.stage = { k: 'shop', node: id, stock: offer(r, 3, 0.25), bought: [] }; break;
    case 'estaleiro': r.stage = { k: 'yard', node: id }; break;
    default: r.stage = { k: 'battle', node: id, match: battleFor(r, n) };
  }
  return r;
}

/** Configuração da partida de um nó de combate. */
export function battleCfg(r: Run, n: RNode): { cfg: FugaCfg; map: 'aleatorio' | 'nebulosa'; mapSeed: number; diff: 'cadete' | 'veterano'; hunter: boolean } {
  const hunter = n.kind === 'elite' || n.kind === 'bloqueio';
  const objective: FugaCfg['objective'] = n.kind === 'patrulha' && rnd(r) < 0.5 ? 'saida' : 'aguentar';
  const mapSeed = Math.floor(rnd(r) * 1e9);
  const map = n.kind === 'tempestade' ? 'nebulosa' : 'aleatorio';
  const cfg: FugaCfg = {
    maxRounds: n.kind === 'bloqueio' ? 5 : n.kind === 'elite' ? 4 : 3, objective, probes: n.kind === 'bloqueio' ? 3 : 2,
    deck: [...r.deck], energyMax: 3, draw: 4,
    counters: hunter ? [...r.hunter.counters] : [], rank: hunter ? Math.min(3, r.hunter.rank + (n.kind === 'bloqueio' ? 2 : 0)) : 0,
    moral: Object.fromEntries(liveCrew(r).map(c => [c.id, c.moral])),
  };
  if (objective === 'saida') {
    const m = mapFor(map, mapSeed, mapSeed); const t = topo({ map: m, closed: [] });
    const far = t.farolOptions.filter(x => t.sys[x].region === 'orla');
    cfg.exit = (far.length ? far : t.farolOptions)[Math.floor(rnd(r) * (far.length || t.farolOptions.length))];
  }
  return { cfg, map, mapSeed, diff: 'veterano', hunter };
}
function battleFor(r: Run, n: RNode): Match {
  const b = battleCfg(r, n);
  const seats = [{ name: 'Tu', bot: false, team: 'liga' as const }, { name: b.hunter ? r.hunter.name : 'Patrulha', bot: true, team: 'heg' as const }];
  return createMatch('equipas', seats, Math.floor(rnd(r) * 1e9), b.diff, { map: b.map, mapSeed: b.mapSeed, fuga: b.cfg, crew: liveCrew(r).map(c => c.id) });
}

// ---------- fim de uma partida ----------
export function finishBattle(prev: Run, m: Match): Run {
  const r = structuredClone(prev); const st = r.stage; if (st.k !== 'battle') return r;
  const s = m.farol as GameState; const w = winnerOf(m); if (!w) return r;
  const n = node(r, st.node); const won = w === 'liga'; const F = s.fuga!;
  const notes: string[] = []; r.battles++;
  // o que o Caçador aprendeu (aprende em todas as partidas; usa nas dele)
  const truques = F.played.filter(c => cardOf(c).kind === 'truque').length;
  const fresh: Counter[] = learn(r.hunter, { orla: s.farol && topo(s).sys[s.log.find(e => e.kind === 'farol' && e.system)?.system ?? s.farol]?.region === 'orla' ? 1 : 0, saltos: F.played.filter(c => c === 'saltar').length, truques });
  for (const c of fresh) r.diary.push({ node: st.node, text: `O Caçador aprendeu «${c.name}»: ${c.text}` });
  // tripulação ferida em combates perdidos
  for (const e of s.log) if (e.kind === 'combate' && e.combat && e.combat.winner !== 'liga' && e.who?.length) for (const id of e.who) { const v = wound(r, id); if (v) notes.push(`${v} ficou ferido em combate.`); }
  r.hope += s.hope;
  if (F.cascoGain) { r.casco = Math.min(r.cascoMax + F.cascoGain, r.casco + F.cascoGain); notes.push(`O Saul reparou ${F.cascoGain} de casco.`); }
  const hunterHere = n.kind === 'elite' || n.kind === 'bloqueio';
  if (won) {
    const mult = n.kind === 'tempestade' ? 1.5 : n.kind === 'elite' ? 2 : 1;
    const cred = Math.round(3 * mult), comb = n.kind === 'elite' ? 2 : 1;
    r.cred += cred; r.comb += comb; notes.unshift(`Vitória. +${cred} créditos e +${comb} combustível.`);
    for (const c of liveCrew(r)) if (c.moral === 'baixa') c.moral = 'normal';
    const lucky = pick(r, liveCrew(r)); if (lucky) { lucky.moral = 'alta'; notes.push(`${leaderName(lucky.id)} ficou de moral alta.`); }
    if (hunterHere) { r.hunter.scars.push(r.sector); r.hunter.defeats++; notes.push('O Caçador leva uma cicatriz desta derrota.'); }
    r.score += n.kind === 'bloqueio' ? 50 : n.kind === 'elite' ? 20 : 10;
    r.diary.push({ node: st.node, text: `${KIND_NAME[n.kind]}: ${s.winReason}` });
    if (n.kind === 'bloqueio') return end(r, true, 'O Farol atravessou o Portal de Vau.');
  } else {
    const took = /tomou/.test(s.winReason); const loss = n.kind === 'bloqueio' ? 99 : took ? 5 : 4;
    r.casco -= loss; notes.unshift(n.kind === 'bloqueio' ? 'O Bloqueio fechou-se sobre o Farol.' : `Derrota. O Farol perdeu ${loss} de casco.`);
    if (hunterHere) { r.hunter.rank = Math.min(3, r.hunter.rank + 1); r.hunter.wins++; notes.push('O Caçador subiu de posto.'); }
    r.diary.push({ node: st.node, text: `${KIND_NAME[n.kind]}: ${s.winReason}` });
    if (r.casco <= 0) return end(r, false, n.kind === 'bloqueio' ? 'O Caçador fechou o Portal de Vau com o Farol do lado de cá.' : 'O casco do Farol cedeu.');
  }
  r.stage = { k: 'reward', node: st.node, won, picks: won ? offer(r, 3, n.kind === 'elite' ? 0.5 : 0.1) : [], notes, learned: fresh.map(c => c.id) };
  return r;
}
function end(r: Run, won: boolean, why: string): Run {
  r.stage = { k: 'end', won, why };
  r.score += r.hope * 2 + Math.max(0, r.casco) * 3 + liveCrew(r).length * 5;
  r.diary.push({ node: r.at ?? '', text: why });
  return r;
}

/** Cartas que podem aparecer: base, as dos líderes vivos e algumas raras. */
export function offer(r: Run, n: number, rareChance: number): string[] {
  const live = new Set(liveCrew(r).map(c => c.id));
  const pool = CARDS.filter(c => !c.rare && (!c.leader || live.has(c.leader))).map(c => c.id);
  const rares = CARDS.filter(c => c.rare).map(c => c.id);
  const out: string[] = [];
  while (out.length < n) {
    const c = rnd(r) < rareChance ? pick(r, rares) : pick(r, pool);
    if (!out.includes(c)) out.push(c);
    if (out.length >= pool.length + rares.length) break;
  }
  return out;
}

// ---------- escolhas fora de combate ----------
export function takeReward(prev: Run, card: string | null): Run {
  const r = structuredClone(prev); if (r.stage.k !== 'reward') return r;
  if (card && r.stage.picks.includes(card)) r.deck.push(card);
  r.stage = { k: 'map' }; return r;
}
export function choose(prev: Run, i: number): Run {
  const r = structuredClone(prev); const st = r.stage; if (st.k !== 'event' || st.result) return r;
  const e = ENCOUNTERS.find(x => x.id === st.ev)!; const c = e.choices[i];
  if (!c || (c.need && !c.need(r))) throw new Error('Essa escolha não está disponível.');
  const out = c.apply(r, () => rnd(r));
  r.diary.push({ node: st.node, text: `${e.title}: ${out}` });
  (r.stage as Extract<Stage, { k: 'event' }>).result = out;
  if (r.casco <= 0) return end(r, false, 'O casco do Farol cedeu.');
  return r;
}
export function leave(prev: Run): Run { const r = structuredClone(prev); r.stage = { k: 'map' }; return r; }
export function buy(prev: Run, what: { card?: string; repair?: boolean; recruit?: string; remove?: string }): Run {
  const r = structuredClone(prev); const st = r.stage; if (st.k !== 'shop') return r;
  if (what.card) { const p = cardOf(what.card).rare ? PRICE.rare : PRICE.card; if (r.cred < p || !st.stock.includes(what.card) || st.bought.includes(what.card)) throw new Error('Não dá.'); r.cred -= p; r.deck.push(what.card); st.bought.push(what.card); }
  if (what.repair) { if (r.cred < PRICE.repair || r.casco >= r.cascoMax) throw new Error('Não dá.'); r.cred -= PRICE.repair; r.casco = Math.min(r.cascoMax, r.casco + 3); }
  if (what.recruit) { if (r.cred < PRICE.recruit || !addCrew(r, what.recruit)) throw new Error('Não dá.'); r.cred -= PRICE.recruit; }
  if (what.remove) { const i = r.deck.indexOf(what.remove); if (r.cred < PRICE.remove || i < 0 || r.deck.length <= 6) throw new Error('Não dá.'); r.cred -= PRICE.remove; r.deck.splice(i, 1); }
  return r;
}
export function yard(prev: Run, what: { repair?: boolean; upgrade?: string; remove?: string }): Run {
  const r = structuredClone(prev); const st = r.stage; if (st.k !== 'yard' || st.done) return r;
  if (what.repair) { r.casco = Math.min(r.cascoMax, r.casco + 4); st.done = 'O casco do Farol foi reparado (+4).'; }
  else if (what.upgrade) { const i = r.deck.indexOf(what.upgrade); if (i < 0 || what.upgrade.endsWith('+')) throw new Error('Não dá.'); r.deck[i] = what.upgrade + '+'; st.done = `${cardOf(what.upgrade).name} foi melhorada: custa menos 1.`; }
  else if (what.remove) { const i = r.deck.indexOf(what.remove); if (i < 0 || r.deck.length <= 6) throw new Error('Não dá.'); r.deck.splice(i, 1); st.done = `${cardOf(what.remove).name} saiu do baralho.`; }
  return r;
}
export const recruitable = (r: Run) => ['saul', 'nadia'].filter(id => !r.crew.some(c => c.id === id));
export const deckCounts = (deck: string[]) => { const m = new Map<string, number>(); for (const c of deck) m.set(c, (m.get(c) ?? 0) + 1); return [...m.entries()].sort((a, b) => baseId(a[0]).localeCompare(baseId(b[0]))); };

// ---------- guardar ----------
const K = 'farol-fuga';
export function loadRun(): Run | null { try { const r = JSON.parse(localStorage.getItem(K) ?? 'null'); return r?.v === 1 ? r : null; } catch { return null; } }
export function saveRun(r: Run | null) { try { if (r) localStorage.setItem(K, JSON.stringify(r)); else localStorage.removeItem(K); } catch { /* */ } }
void generateMap;
