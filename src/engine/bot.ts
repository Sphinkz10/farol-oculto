// Bot de utilidade. Decide só a partir da View do seu assento (nunca vê o Farol nem as ordens do rival).
import { Faction, RULES, REGIONS } from '../data/regras';
import { topo } from '../data/mapas';
import { traitOf } from '../data/regras';
import { controls, planProgress } from './planos';
const M = (v: View) => topo(v);
import {
  View, Action, LEAD, MIS, leadersOf, reserve, missionsOf, poolOf, missionTargets, moveSources, activationTargets, opposers,
} from './game';

export type Difficulty = 'cadete' | 'veterano';
/** Pesos afinados com scripts/sim-v2.ts. */
export const TUNE = { hegPlan: 0.8, ligaPlan: 1.4 };

/** Estilos dos comandantes rivais. Mudam os pesos do bot, não as regras. */
export type PersonaId = 'estratega' | 'lamina' | 'farejador' | 'arquiteta';
export interface Persona { id: PersonaId; name: string; line: string; aggr: number; hunt: number; plan: number; mission: number }
export const PERSONAS: Record<PersonaId, Persona> = {
  estratega: { id: 'estratega', name: 'Comodoro Aurel', line: 'Equilibrado. Pesa cada jogada.', aggr: 0, hunt: 1, plan: 1, mission: 0 },
  lamina: { id: 'lamina', name: 'Capitã Sorva', line: 'Agressiva. Ataca sempre que tem vantagem.', aggr: 1.6, hunt: 0.9, plan: 0.6, mission: -0.5 },
  farejador: { id: 'farejador', name: 'Mestre Ilo', line: 'Caçador. Segue cada rasto e varre muito.', aggr: 0.2, hunt: 1.6, plan: 0.7, mission: 0.5 },
  arquiteta: { id: 'arquiteta', name: 'Doutora Velan', line: 'Paciente. Joga pelos planos secretos.', aggr: -0.5, hunt: 0.9, plan: 2.2, mission: 0.8 },
};
let P: Persona = PERSONAS.estratega;

function hashStr(str: string): number { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mkRng(seed: number) { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), t | 1); r ^= r + Math.imul(r ^ (r >>> 7), r | 61); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

/** Crença da Hegemonia sobre a localização do Farol, só a partir da informação observável. */
export function belief(v: View): Record<string, number> {
  const w: Record<string, number> = {}; for (const id of M(v).farolOptions) w[id] = 1;
  if (v.farol) { for (const id of M(v).farolOptions) w[id] = id === v.farol ? 1 : 0; return w; }
  const despisteRounds = new Set(v.log.filter(e => (e.kind === 'efeito' && e.text.includes('baralhou')) || (e.kind === 'poder' && e.text.includes('baralhado'))).map(e => e.round));
  const moved = Math.max(-1, ...v.intel.filter(i => i.kind === 'mudanca').map(i => i.round));
  for (const i of v.intel.filter(i => i.kind === 'sonda' || i.round >= moved && i.kind !== 'mudanca')) {
    if (i.kind === 'sonda' && i.system) w[i.system] = 0;
    if (i.kind === 'varrimento' && i.systems) for (const id of M(v).farolOptions) { const inA = i.systems.includes(id); if (inA !== i.hit && !(v.v2 && !i.hit && traitOf(id) === 'gruta')) w[id] = 0; }
    if (i.kind === 'rastro' && i.systems) for (const id of M(v).farolOptions) if (!i.systems.includes(id) || id === i.system) w[id] = 0;
    if (i.kind === 'sinal' && i.region && !despisteRounds.has(i.round + 1) && !despisteRounds.has(i.round))
      for (const id of M(v).farolOptions) if (M(v).systems.find(s => s.id === id)!.region === i.region) w[id] *= 4;
  }
  for (const id of M(v).farolOptions) if (v.ships[id].heg > 0) w[id] = 0;
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  if (sum === 0) { for (const id of M(v).farolOptions) w[id] = v.ships[id].heg > 0 ? 0 : 1; }
  const t = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  for (const id in w) w[id] /= t;
  return w;
}

export function decide(v: View, seed: number, diff: Difficulty = 'veterano', persona: PersonaId = 'estratega'): Action | null {
  P = PERSONAS[persona] ?? PERSONAS.estratega;
  const me = v.me; const r = mkRng(hashStr(JSON.stringify({ ...v, log: v.log.length })) ^ seed);
  const noise = diff === 'cadete' ? 0.35 : 0.08;
  const pick = <T>(opts: { a: T; s: number }[]): T | null => {
    if (!opts.length) return null;
    const scored = opts.map(o => ({ a: o.a, s: o.s + (r() - 0.5) * noise * 4 })).sort((x, y) => y.s - x.s);
    return scored[0].a;
  };
  if (v.winner) return null;

  if (v.phase === 'draft') {
    if (v.roster[me].length) return null;
    const pool = poolOf(me).map(l => ({ l, s: (me === 'heg' ? l.comando * 1.5 + l.intriga : l.intriga * 1.2 + l.comando) + r() * (diff === 'cadete' ? 3 : 0.8) })).sort((a, b) => b.s - a.s).map(x => x.l);
    const pick = pool.slice(0, 3);
    if (!pick.some(l => l.comando >= 2)) pick[2] = pool.find(l => l.comando >= 2 && !pick.includes(l)) ?? pick[2];
    return { type: 'draft', faction: me, leaders: pick.map(l => l.id) };
  }
  if (v.phase === 'farol' && me === 'liga') {
    const ex = v.fuga?.objective === 'saida' ? v.fuga.exit : undefined;
    const opts = M(v).farolOptions.filter(id => !ex || M(v).dist[id][ex] >= 2).map(id => ({ a: id, s: M(v).dist.coroa[id] * 1.2 + r() * 3 + (v.v2 && traitOf(id) === 'gruta' ? 1.5 : 0) + (v.v2 && traitOf(id) === 'fortaleza' ? 1 : 0) - (ex ? Math.max(0, M(v).dist[id][ex] - 2) * 2.5 : 0) }));
    return { type: 'placeFarol', system: pick(opts)! };
  }

  if (v.phase === 'assign' && !v.sealed[me]) return { type: 'assign', faction: me, orders: plan(v, r, diff) };

  if (v.phase === 'oppose' && v.pending && v.pending.faction !== me) {
    const opp = opposers(v, me).sort((a, b) => b.intriga - a.intriga)[0];
    if (!opp) return { type: 'oppose', faction: me, leader: null };
    const m = v.pending.mission; let want = 0.5;
    if (me === 'heg') want = m === 'propaganda' || m === 'sabotagem' ? 1 : m === 'despiste' ? 0.4 : 0.5;
    else {
      const area = v.pending.target ? [v.pending.target, ...M(v).adjAll[v.pending.target]] : [];
      want = m === 'varrimento' ? (v.farol && area.includes(v.farol) ? 1 : 0.15) : m === 'repressao' ? (v.hope > 0 ? 0.8 : 0.2) : 0.5;
    }
    return { type: 'oppose', faction: me, leader: r() < want ? opp.id : null };
  }

  if (v.phase === 'command' && v.turn === me && !v.passed[me]) {
    const acts: { a: Action; s: number }[] = [];
    // missões por revelar
    for (const mid of Object.keys(v.myOrders).filter(m => !v.revealed.includes(m))) {
      const m = MIS[mid];
      if (m.target === 'none') { acts.push({ a: { type: 'reveal', faction: me, mission: mid }, s: 5 + P.mission }); continue; }
      const t = bestMissionTarget(v, mid);
      if (t) acts.push({ a: { type: 'reveal', faction: me, mission: mid, target: t }, s: 5 + P.mission });
    }
    // ativações
    const res = reserve(v, me).sort((a, b) => b.comando - a.comando);
    if (res.length) {
      const leader = res[0];
      for (const t of activationTargets(v, me)) for (const src of moveSources(v, me, t)) {
        const sc = me === 'heg' ? scoreHegMove(v, t, src) : scoreLigaMove(v, t, src);
        if (sc > 0.4 - P.aggr * 0.15) acts.push({ a: { type: 'activate', faction: me, leader: leader.id, target: t, source: src }, s: sc });
      }
    }
    return pick(acts) ?? { type: 'pass', faction: me };
  }
  return null;
}

function plan(v: View, r: () => number, diff: Difficulty): Record<string, string> {
  const me = v.me; const o: Record<string, string> = {};
  const rnd = () => (diff === 'cadete' ? r() : 0.5 + r() * 0.5);
  const avail = new Set(missionsOf(me, v).map(m => m.id));
  const team = leadersOf(me, v).slice().sort((a, b) => b.intriga - a.intriga || a.comando - b.comando);
  const free = () => team.filter(l => !Object.values(o).includes(l.id));
  const put = (mid: string, lid?: string) => { if (lid && avail.has(mid) && !o[mid]) o[mid] = lid; };
  if (me === 'liga') {
    const threat = v.farol ? M(v).systems.some(s => v.ships[s.id].heg > 0 && M(v).dist[v.farol!][s.id] <= 2) : false;
    if (threat && avail.has('mudanca') && missionTargets(v, MIS.mudanca).length) put('mudanca', 'nadia');
    put('propaganda', free()[0]?.intriga ? free()[0].id : undefined);
    const loyal = M(v).systems.filter(x => v.loyalty[x.id] === 'liga').length;
    if (avail.has('contrabando') && loyal >= 5) put('contrabando', free().filter(l => l.intriga > 0).sort((a, b) => a.intriga - b.intriga)[0]?.id);
    else put('sabotagem', free().find(l => l.intriga > 0)?.id);
    if (diff === 'cadete' && r() < 0.3) delete o.sabotagem;
    if (!threat) {
      const last = free().sort((a, b) => b.comando - a.comando)[0];
      if (last) { const m = last.intriga > 0 ? (avail.has('rotafalsa') && rnd() > 0.7 ? 'rotafalsa' : rnd() > 0.55 ? 'despiste' : 'angariar') : 'angariar'; put(m, last.id); }
    }
  } else {
    const b = belief(v); const cands = Object.values(b).filter(x => x > 0.02).length;
    if (avail.has('inquisicao') && cands > 2) put('inquisicao', 'tobias');
    const top = free()[0];
    if (v.hope >= 3 && rnd() > 0.4 && P.hunt <= 1) { /* guarda o melhor em Intriga para se opor */ } else if (cands > 1 && top?.intriga) put('varrimento', top.id);
    if (v.myPlans.includes('varredura') && cands > 1) put('varrimento', free().find(l => l.intriga > 0)?.id);
    if (v.myPlans.includes('mao') && missionTargets(v, MIS.repressao).length) put('repressao', free().filter(l => l.intriga > 0).sort((a, b) => a.comando - b.comando)[0]?.id);
    const sec = free().filter(l => l.intriga > 0).sort((a, b) => a.comando - b.comando)[0];
    if (v.probesLeft > 0 && cands > 3 && rnd() > 0.5) put('interrogatorio', sec?.id);
    else if (missionTargets(v, MIS.repressao).length && v.hope > 0 && rnd() > 0.5) put('repressao', sec?.id);
    const weak = free().sort((a, b) => a.comando - b.comando)[0];
    if (weak && free().length > 1) {
      const bestC = Object.entries(b).sort((x, y) => y[1] - x[1])[0];
      if (avail.has('bloqueio') && weak.intriga > 0 && bestC && bestC[1] > 0.3) put('bloqueio', weak.id);
      else if (avail.has('patrulha') && v.probesLeft > 0) put('patrulha', weak.id);
      else if (v.round <= 2 && rnd() > 0.6) put('mobilizar', weak.id);
    }
  }
  return o;
}

/** Sistemas que ajudam os meus planos secretos (e os poderes que valem a pena), com um peso. */
function planWants(v: View): Record<string, number> {
  const me = v.me; const T = M(v); const w: Record<string, number> = {};
  const add = (ids: string[], x: number) => { for (const id of ids) w[id] = (w[id] ?? 0) + x; };
  const open = (p: string) => v.myPlans.includes(p) && (() => { const g = planProgress(v, p as any); return g.have < g.need; })();
  const notMine = (ids: string[]) => ids.filter(id => !controls(v, me, id));
  const trait = (t: string) => T.ids.filter(id => traitOf(id) === t);
  const region = (r: string) => T.ids.filter(id => T.sys[id].region === r);
  if (me === 'liga') {
    if (open('faixa')) add(notMine(region('media')).filter(id => v.ships[id].heg === 0), 1);
    if (open('estaleiro')) add(notMine(trait('estaleiro')), 1.2);
    if (open('antena')) add(notMine(trait('antena')), 1.2);
    if (open('revolta')) add(notMine(trait('santuario')), 1.2);
    if (open('frentes')) add(T.ids.filter(id => v.ships[id].liga === 0 && v.ships[id].heg === 0), 0.5);
    add(notMine(trait('estaleiro')), 0.3); add(notMine(trait('antena')), 0.3);
  } else {
    if (open('ordem')) add(notMine(region('interior')), 1.2);
    if (open('cerco')) add(region('orla').filter(id => v.ships[id].heg === 0), 0.9);
    if (open('vigilancia')) add(notMine(trait('antena')), 1.2);
    if (open('industria')) add(notMine(trait('estaleiro')), 1.2);
    if (open('ocupacao')) add(T.ids.filter(id => v.loyalty[id] === 'liga' && v.ships[id].heg === 0), 1);
    add(notMine(trait('antena')), 0.3); add(notMine(trait('estaleiro')), 0.3);
  }
  return w;
}

function bestMissionTarget(v: View, mid: string): string | null {
  const ts = missionTargets(v, MIS[mid]); if (!ts.length) return null;
  const nearestHeg = (id: string) => Math.min(99, ...M(v).systems.filter(s => v.ships[s.id].heg > 0).map(s => M(v).dist[id][s.id]));
  const score = (id: string): number => {
    switch (mid) {
      case 'propaganda': return M(v).systems.find(s => s.id === id)!.pop * 2 + nearestHeg(id) + (traitOf(id) === 'santuario' ? 4 : 0) + (planWants(v)[id] ?? 0) * 2;
      case 'sabotagem': return -v.ships[id].heg + (v.farol ? 4 - M(v).dist[v.farol][id] : 0) + (v.myPlans.includes('palacio') && M(v).sys[id].region === 'interior' ? 3 : 0);
      case 'repressao': return M(v).systems.find(s => s.id === id)!.pop + (v.loyalty[id] === 'liga' ? 2 : 0) + (traitOf(id) === 'santuario' ? 3 : 0);
      case 'mudanca': return nearestHeg(id) * 2 + (M(v).systems.find(s => s.id === id)!.pop);
      case 'bloqueio': { const b = belief(v); return [id, ...M(v).adj[id]].reduce((a, x) => a + (b[x] ?? 0), 0) + (v.ships[id].liga > 0 ? 0.5 : 0); }
      case 'varrimento': { const b = belief(v); const mass = [id, ...M(v).adjAll[id]].reduce((a, x) => a + (b[x] ?? 0), 0); return -Math.abs(mass - 0.5) + (mass > 0.9 ? -0.5 : 0); }
      default: return 0;
    }
  };
  return ts.sort((a, b) => score(b) - score(a))[0];
}

function scoreHegMove(v: View, t: string, src: string): number {
  const b = belief(v); const n = v.ships[src].heg; let s = 0;
  for (const [c, w] of Object.entries(b)) s += w * (M(v).dist[src][c] - M(v).dist[t][c]) * 1.6 * P.hunt;
  s += (b[t] ?? 0) * 8 * P.hunt;
  const liga = v.ships[t].liga;
  if (liga > 0) s += n > liga + 1 ? 2 + liga + P.aggr : -3 + Math.max(0, P.aggr) * (n > liga ? 1.5 : 0);
  if (src === 'coroa' && n <= 2) s -= 0.6;
  if (v.loyalty[src] === 'heg' && v.ships[src].heg <= n && (b[t] ?? 0) < 0.25 && v.round < 5) s -= 0.9; // não deixar sistemas leais vazios à mercê da Propaganda
  if (n === 1) s -= 0.5;
  if (v.round >= (v.maxRounds ?? RULES.maxRounds) - 1 && v.hope >= v.hopeGoal - 1) s += liga > 0 ? 1 : 0;
  if (liga === 0) s += (planWants(v)[t] ?? 0) * TUNE.hegPlan * P.plan;
  return s;
}

function scoreLigaMove(v: View, t: string, src: string): number {
  const n = v.ships[src].liga; const heg = v.ships[t].heg; const f = v.farol; let s = 0;
  if (f && t === f) { const threat = M(v).adj[f].some(x => v.ships[x].heg > 0); s += threat ? 3 : -1; }
  if (heg > 0) s += n >= heg + 2 ? 2.5 + heg * 0.5 + P.aggr : -4 + Math.max(0, P.aggr) * (n > heg ? 2 : 0);
  if (f && src === f) s -= 1.5; // sair do Farol deixa rasto
  if (f && heg === 0 && t !== f) s += (M(v).dist[f][src] - M(v).dist[f][t]) * 0.3 - 0.6;
  if (heg === 0) s += (planWants(v)[t] ?? 0) * TUNE.ligaPlan * P.plan;
  return s;
}

export const regionName = (r: keyof typeof REGIONS) => REGIONS[r];
export { LEAD, leadersOf };
