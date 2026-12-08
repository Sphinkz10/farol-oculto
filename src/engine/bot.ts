// Bot de utilidade. Decide só a partir da View do seu assento (nunca vê o Farol nem as ordens do rival).
import { Faction, RULES, SYSTEMS, REGIONS } from '../data/regras';
import {
  View, Action, ADJ, DIST, LEAD, MIS, FAROL_OPTIONS, leadersOf, reserve, missionTargets, moveSources, activationTargets, opposers,
} from './game';

export type Difficulty = 'cadete' | 'veterano';

function hashStr(str: string): number { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mkRng(seed: number) { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), t | 1); r ^= r + Math.imul(r ^ (r >>> 7), r | 61); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

/** Crença da Hegemonia sobre a localização do Farol, só a partir da informação observável. */
export function belief(v: View): Record<string, number> {
  const w: Record<string, number> = {}; for (const id of FAROL_OPTIONS) w[id] = 1;
  if (v.farol) { for (const id of FAROL_OPTIONS) w[id] = id === v.farol ? 1 : 0; return w; }
  const despisteRounds = new Set(v.log.filter(e => e.kind === 'efeito' && e.text.includes('baralhou')).map(e => e.round));
  for (const i of v.intel) {
    if (i.kind === 'sonda' && i.system) w[i.system] = 0;
    if (i.kind === 'varrimento' && i.systems) for (const id of FAROL_OPTIONS) { const inA = i.systems.includes(id); if (inA !== i.hit) w[id] = 0; }
    if (i.kind === 'rastro' && i.systems) for (const id of FAROL_OPTIONS) if (!i.systems.includes(id) || id === i.system) w[id] = 0;
    if (i.kind === 'sinal' && i.region && !despisteRounds.has(i.round + 1) && !despisteRounds.has(i.round))
      for (const id of FAROL_OPTIONS) if (SYSTEMS.find(s => s.id === id)!.region === i.region) w[id] *= 4;
  }
  for (const id of FAROL_OPTIONS) if (v.ships[id].heg > 0) w[id] = 0;
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  if (sum === 0) { for (const id of FAROL_OPTIONS) w[id] = v.ships[id].heg > 0 ? 0 : 1; }
  const t = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  for (const id in w) w[id] /= t;
  return w;
}

export function decide(v: View, seed: number, diff: Difficulty = 'veterano'): Action | null {
  const me = v.me; const r = mkRng(hashStr(JSON.stringify({ ...v, log: v.log.length })) ^ seed);
  const noise = diff === 'cadete' ? 0.35 : 0.08;
  const pick = <T>(opts: { a: T; s: number }[]): T | null => {
    if (!opts.length) return null;
    const scored = opts.map(o => ({ a: o.a, s: o.s + (r() - 0.5) * noise * 4 })).sort((x, y) => y.s - x.s);
    return scored[0].a;
  };
  if (v.winner) return null;

  if (v.phase === 'farol' && me === 'liga') {
    const opts = FAROL_OPTIONS.map(id => ({ a: id, s: DIST.coroa[id] * 1.2 + r() * 3 }));
    return { type: 'placeFarol', system: pick(opts)! };
  }

  if (v.phase === 'assign' && !v.sealed[me]) return { type: 'assign', faction: me, orders: plan(v, r, diff) };

  if (v.phase === 'oppose' && v.pending && v.pending.faction !== me) {
    const opp = opposers(v, me).sort((a, b) => b.intriga - a.intriga)[0];
    if (!opp) return { type: 'oppose', faction: me, leader: null };
    const m = v.pending.mission; let want = 0.5;
    if (me === 'heg') want = m === 'propaganda' || m === 'sabotagem' ? 1 : m === 'despiste' ? 0.4 : 0.5;
    else {
      const area = v.pending.target ? [v.pending.target, ...ADJ[v.pending.target]] : [];
      want = m === 'varrimento' ? (v.farol && area.includes(v.farol) ? 1 : 0.15) : m === 'repressao' ? (v.hope > 0 ? 0.8 : 0.2) : 0.5;
    }
    return { type: 'oppose', faction: me, leader: r() < want ? opp.id : null };
  }

  if (v.phase === 'command' && v.turn === me && !v.passed[me]) {
    const acts: { a: Action; s: number }[] = [];
    // missões por revelar
    for (const mid of Object.keys(v.myOrders).filter(m => !v.revealed.includes(m))) {
      const m = MIS[mid];
      if (m.target === 'none') { acts.push({ a: { type: 'reveal', faction: me, mission: mid }, s: 5 }); continue; }
      const t = bestMissionTarget(v, mid);
      if (t) acts.push({ a: { type: 'reveal', faction: me, mission: mid, target: t }, s: 5 });
    }
    // ativações
    const res = reserve(v, me).sort((a, b) => b.comando - a.comando);
    if (res.length) {
      const leader = res[0];
      for (const t of activationTargets(v, me)) for (const src of moveSources(v, me, t)) {
        const sc = me === 'heg' ? scoreHegMove(v, t, src) : scoreLigaMove(v, t, src);
        if (sc > 0.4) acts.push({ a: { type: 'activate', faction: me, leader: leader.id, target: t, source: src }, s: sc });
      }
    }
    return pick(acts) ?? { type: 'pass', faction: me };
  }
  return null;
}

function plan(v: View, r: () => number, diff: Difficulty): Record<string, string> {
  const me = v.me; const o: Record<string, string> = {};
  const rnd = () => (diff === 'cadete' ? r() : 0.5 + r() * 0.5);
  if (me === 'liga') {
    const threat = v.farol ? SYSTEMS.some(s => v.ships[s.id].heg > 0 && DIST[v.farol!][s.id] <= 2) : false;
    o.propaganda = 'mira';
    o.sabotagem = 'bento';
    if (!threat) o[rnd() > 0.55 ? 'despiste' : 'angariar'] = 'ilda';
    if (diff === 'cadete' && r() < 0.3) delete o.sabotagem;
  } else {
    const b = belief(v); const cands = Object.values(b).filter(x => x > 0.02).length;
    if (v.hope >= 3 && rnd() > 0.4) { /* guarda o Oren para opor-se */ } else if (cands > 1) o.varrimento = 'oren';
    if (v.probesLeft > 0 && cands > 3 && rnd() > 0.5) o.interrogatorio = 'ines';
    else if (missionTargets(v, MIS.repressao).length && v.hope > 0 && rnd() > 0.5) o.repressao = 'ines';
    if (v.round <= 2 && !o.interrogatorio && !o.repressao && rnd() > 0.6) o.mobilizar = 'ines';
  }
  return o;
}

function bestMissionTarget(v: View, mid: string): string | null {
  const ts = missionTargets(v, MIS[mid]); if (!ts.length) return null;
  const nearestHeg = (id: string) => Math.min(99, ...SYSTEMS.filter(s => v.ships[s.id].heg > 0).map(s => DIST[id][s.id]));
  const score = (id: string): number => {
    switch (mid) {
      case 'propaganda': return SYSTEMS.find(s => s.id === id)!.pop * 2 + nearestHeg(id);
      case 'sabotagem': return -v.ships[id].heg + (v.farol ? 4 - DIST[v.farol][id] : 0);
      case 'repressao': return SYSTEMS.find(s => s.id === id)!.pop + (v.loyalty[id] === 'liga' ? 2 : 0);
      case 'varrimento': { const b = belief(v); const mass = [id, ...ADJ[id]].reduce((a, x) => a + (b[x] ?? 0), 0); return -Math.abs(mass - 0.5) + (mass > 0.9 ? -0.5 : 0); }
      default: return 0;
    }
  };
  return ts.sort((a, b) => score(b) - score(a))[0];
}

function scoreHegMove(v: View, t: string, src: string): number {
  const b = belief(v); const n = v.ships[src].heg; let s = 0;
  for (const [c, w] of Object.entries(b)) s += w * (DIST[src][c] - DIST[t][c]) * 1.6;
  s += (b[t] ?? 0) * 8;
  const liga = v.ships[t].liga;
  if (liga > 0) s += n > liga + 1 ? 2 + liga : -3;
  if (src === 'coroa' && n <= 2) s -= 0.6;
  if (n === 1) s -= 0.5;
  if (v.round >= RULES.maxRounds - 1 && v.hope >= RULES.hopeToWin - 1) s += liga > 0 ? 1 : 0;
  return s;
}

function scoreLigaMove(v: View, t: string, src: string): number {
  const n = v.ships[src].liga; const heg = v.ships[t].heg; const f = v.farol; let s = 0;
  if (f && t === f) { const threat = ADJ[f].some(x => v.ships[x].heg > 0); s += threat ? 3 : -1; }
  if (heg > 0) s += n >= heg + 2 ? 2.5 + heg * 0.5 : -4;
  if (f && src === f) s -= 1.5; // sair do Farol deixa rasto
  if (f && heg === 0 && t !== f) s += (DIST[f][src] - DIST[f][t]) * 0.3 - 0.6;
  return s;
}

export const regionName = (r: keyof typeof REGIONS) => REGIONS[r];
export { LEAD, leadersOf };
