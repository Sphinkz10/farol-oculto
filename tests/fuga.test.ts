import { describe, it, expect } from 'vitest';
import { newRun, jump, reachable, finishBattle, takeReward, choose, leave, buy, yard, Run, node } from '../src/fuga/run';
import { ENC } from '../src/fuga/encontros';
import { applyMatch, botStep, winnerOf, createMatch } from '../src/engine/modes';
import { viewFor, apply, newGame, cardCost } from '../src/engine/game';
import { decide } from '../src/engine/bot';
import { cardMove } from '../src/fuga/botliga';
import { learn } from '../src/fuga/cacador';
import { topo, generateMap } from '../src/data/mapas';

const fresh = () => ({ name: 'Idris Kael', rank: 0, habits: { orla: 0, saltos: 0, truques: 0 }, counters: [] as string[], scars: [] as string[], defeats: 0, wins: 0 });
function play(seed: number): Run {
  let r = newRun(seed, fresh());
  for (let k = 0; k < 60 && r.stage.k !== 'end'; k++) {
    const st = r.stage;
    if (st.k === 'map') { r = jump(r, reachable(r)[k % reachable(r).length]); continue; }
    if (st.k === 'battle') {
      let m = st.match;
      for (let s = 0; s < 4000 && !winnerOf(m); s++) {
        const v = viewFor(m.farol!, 'liga'); const cm = cardMove(v);
        if (cm) { m = applyMatch(m, 0, { type: 'card', faction: 'liga', card: cm.card, target: cm.target ?? null }); continue; }
        const bs = botStep(m); if (bs) { m = applyMatch(m, bs.seat, bs.action); continue; }
        const a = decide(v, m.seed ^ 7, 'veterano'); if (!a) break; m = applyMatch(m, 0, a as any);
      }
      r = finishBattle(r, m); continue;
    }
    if (st.k === 'reward') { r = takeReward(r, st.picks[0] ?? null); continue; }
    if (st.k === 'event') { if (st.result) { r = leave(r); continue; } r = choose(r, ENC[st.ev].choices.findIndex(c => !c.need || c.need(r))); continue; }
    if (st.k === 'shop') { r = leave(r); continue; }
    if (st.k === 'yard') { r = leave(yard(r, { repair: true })); continue; }
  }
  return r;
}

describe('Fuga do Farol', () => {
  it('uma fuga acaba sempre, e é determinista pela semente', () => {
    for (const seed of [3, 17, 41]) {
      const a = play(seed), b = play(seed);
      expect(a.stage.k).toBe('end');
      expect(JSON.stringify(a.diary)).toBe(JSON.stringify(b.diary));
    }
  });
  it('o mapa tem 5 camadas, o Bloqueio no fim e todos os nós alcançáveis', () => {
    const r = newRun(99, fresh());
    expect(r.nodes.filter(n => n.layer === 4).map(n => n.kind)).toEqual(['bloqueio']);
    for (const n of r.nodes.filter(n => n.layer > 0)) expect(r.nodes.some(p => p.next.includes(n.id))).toBe(true);
    expect(reachable(r).length).toBe(2);
  });
  it('saltar gasta combustível; sem combustível custa casco', () => {
    let r = newRun(5, fresh()); r.comb = 0; const c = r.casco;
    r = jump(r, reachable(r)[0]);
    expect(r.casco).toBe(c - 2);
  });
  it('as cartas custam energia e o Saltar move o Farol para um vizinho', () => {
    const map = generateMap(1234); const t = topo({ map, closed: [] });
    let s = newGame(7, { map, fuga: { maxRounds: 3, objective: 'aguentar', deck: Array(10).fill('saltar'), energyMax: 3, draw: 4, counters: [], rank: 0 } });
    const far = t.farolOptions.find(x => t.adj[x].some(y => s.ships[y].heg === 0))!;
    s = apply(s, { type: 'placeFarol', system: far });
    expect(s.fuga!.hand.length).toBe(4);
    const to = t.adj[far].find(y => s.ships[y].heg === 0)!;
    s = apply(s, { type: 'card', faction: 'liga', card: 'saltar', target: to });
    expect(s.farol).toBe(to); expect(s.fuga!.energy).toBe(2);
    expect(cardCost(s.fuga!, 'saltar+')).toBe(0);
    s = apply(s, { type: 'card', faction: 'liga', card: 'saltar', target: far });
    s = apply(s, { type: 'card', faction: 'liga', card: 'saltar', target: to });
    expect(() => apply(s, { type: 'card', faction: 'liga', card: 'saltar', target: far })).toThrow(/energia/);
  });
  it('na partida de saída o Farol tem de começar a 2 saltos ou mais', () => {
    const map = generateMap(77); const t = topo({ map, closed: [] }); const exit = t.farolOptions[0];
    const s = newGame(1, { map, fuga: { maxRounds: 3, objective: 'saida', exit, deck: ['saltar'], energyMax: 3, draw: 4, counters: [], rank: 0 } });
    const near = t.farolOptions.find(x => x !== exit && t.dist[x][exit] === 1);
    if (near) expect(() => apply(s, { type: 'placeFarol', system: near })).toThrow(/2 saltos/);
  });
  it('o Caçador aprende um hábito à terceira vez', () => {
    const h = fresh();
    expect(learn(h, { saltos: 2 })).toHaveLength(0);
    expect(learn(h, { saltos: 1 }).map(c => c.id)).toEqual(['rasto-quente']);
  });
  it('o mercado cobra e não deixa ficar a dever', () => {
    let r = newRun(8, fresh()); r.stage = { k: 'shop', node: 'n00', stock: ['saltar'], bought: [] }; r.cred = 4;
    r = buy(r, { card: 'saltar' }); expect(r.cred).toBe(0);
    expect(() => buy(r, { repair: true })).toThrow();
  });
});
void createMatch; void node;
