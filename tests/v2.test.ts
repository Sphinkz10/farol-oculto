import { describe, it, expect } from 'vitest';
import { newGame, apply, viewFor, GameState } from '../src/engine/game';
import { planProgress, controls } from '../src/engine/planos';
import { PLANS, RULES } from '../src/data/regras';

const started = (seed = 7, farol = 'rocha'): GameState => apply(newGame(seed), { type: 'placeFarol', system: farol });

describe('regras v2', () => {
  it('cada lado começa com 2 planos secretos e a meta de Esperança sobe', () => {
    const s = newGame(3);
    expect(s.plans!.liga).toHaveLength(2); expect(s.plans!.heg).toHaveLength(2);
    expect(s.hopeGoal).toBe(RULES.hopeToWin + RULES.v2HopeBonus);
    const vh = viewFor(s, 'heg');
    expect(vh.myPlans).toEqual(s.plans!.heg); expect(vh.rivalPlans).toBe(2);
    expect(JSON.stringify(vh)).not.toContain(`"${s.plans!.liga[0]}"`);
  });
  it('controlo: naves sem rival, ou lealdade sem naves rivais', () => {
    const s = started();
    expect(controls(s, 'heg', 'coroa')).toBe(true);
    expect(controls(s, 'liga', 'fim')).toBe(true);
    expect(controls(s, 'liga', 'nadir')).toBe(false);
  });
  it('Propaganda num Santuário vale 2', () => {
    let s = started(); s.phase = 'command'; s.turn = 'liga';
    s.orders.liga = { propaganda: 'mira' }; s.used.mira = true;
    s.rng = 1; // tenta até acertar
    for (let i = 0; i < 50; i++) {
      const t = structuredClone(s); t.rng = i;
      const n = apply(t, { type: 'reveal', faction: 'liga', mission: 'propaganda', target: 'mares' });
      const after = n.phase === 'oppose' ? apply(n, { type: 'oppose', faction: 'heg', leader: null }) : n;
      if (after.loyalty.mares === 'liga') { expect(after.hope).toBe(2); return; }
    }
    throw new Error('nunca acertou');
  });
  it('o Varrimento não encontra o Farol nas grutas', () => {
    let s = started(5, 'rocha'); s.phase = 'command'; s.turn = 'heg';
    s.orders.heg = { varrimento: 'oren' }; s.used.oren = true;
    for (let i = 0; i < 40; i++) {
      const t = structuredClone(s); t.rng = i;
      let n = apply(t, { type: 'reveal', faction: 'heg', mission: 'varrimento', target: 'rocha' });
      if (n.phase === 'oppose') n = apply(n, { type: 'oppose', faction: 'liga', leader: null });
      const sw = n.intel.heg.find(x => x.kind === 'varrimento'); if (sw) { expect(sw.hit).toBe(false); return; }
    }
    throw new Error('nunca acertou');
  });
  it('Estaleiro dá 1 nave a quem o controla na renovação', () => {
    let s = started(); s.phase = 'command'; s.turn = 'liga';
    const before = s.ships.ferrum.heg;
    s = apply(s, { type: 'pass', faction: 'liga' }); s = apply(s, { type: 'pass', faction: 'heg' });
    expect(s.round).toBe(2);
    expect(s.ships.ferrum.heg).toBe(before + 1);
  });
  it('os planos medem o progresso e todos têm regra', () => {
    const s = started();
    for (const p of PLANS) { const g = planProgress(s, p.id); expect(g.need).toBeGreaterThan(0); expect(g.have).toBeGreaterThanOrEqual(0); }
    expect(planProgress(s, 'rede').have).toBe(2);
  });
});
import { missionOdds, combatOdds } from '../src/engine/odds';
describe('probabilidades', () => {
  it('batem com contas simples', () => {
    expect(missionOdds(1)).toBeCloseTo(0.5); expect(missionOdds(2)).toBeCloseTo(0.75);
    expect(missionOdds(1, 1)).toBeCloseTo(0.25);
    expect(combatOdds(6, 1)).toBeGreaterThan(0.9); expect(combatOdds(1, 6)).toBeLessThan(0.05);
    expect(combatOdds(3, 3, 0, 2)).toBeLessThan(combatOdds(3, 3));
  });
});
