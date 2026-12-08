import { describe, it, expect } from 'vitest';
import { newGame, apply, viewFor, GameState } from '../src/engine/game';
import { decide } from '../src/engine/bot';
import { RULES } from '../src/data/regras';
import { playOut } from '../scripts/sim';

const started = (seed = 7, farol = 'rocha'): GameState => apply(newGame(seed), { type: 'placeFarol', system: farol });

describe('motor', () => {
  it('é determinístico pela seed', () => {
    const a = playOut(42), b = playOut(42);
    expect(a.winner).toBe(b.winner); expect(a.log.length).toBe(b.log.length); expect(a.hope).toBe(b.hope);
  });
  it('acaba sempre com vencedor dentro do número de rondas', () => {
    for (let i = 1; i <= 60; i++) { const s = playOut(i); expect(s.winner).not.toBeNull(); expect(s.round).toBeLessThanOrEqual(RULES.maxRounds); }
  });
  it('não aceita o Farol num sistema da Hegemonia', () => {
    expect(() => apply(newGame(1), { type: 'placeFarol', system: 'coroa' })).toThrow();
  });
  it('recusa jogar fora da vez', () => {
    let s = started();
    s = apply(s, { type: 'assign', faction: 'liga', orders: {} });
    s = apply(s, { type: 'assign', faction: 'heg', orders: {} });
    expect(s.phase).toBe('command'); expect(s.turn).toBe('liga');
    expect(() => apply(s, { type: 'pass', faction: 'heg' })).toThrow();
  });
  it('ignora uma ação repetida com o mesmo id', () => {
    let s = started();
    s = apply(s, { id: 'a1', type: 'assign', faction: 'liga', orders: { propaganda: 'mira' } });
    const again = apply(s, { id: 'a1', type: 'assign', faction: 'liga', orders: { propaganda: 'mira' } });
    expect(again).toBe(s);
  });
  it('não deixa um líder sem Intriga tentar uma missão', () => {
    const s = started();
    expect(() => apply(s, { type: 'assign', faction: 'heg', orders: { varrimento: 'vexa' } })).toThrow();
  });
});

describe('segredos', () => {
  it('a vista da Hegemonia não mostra o Farol nem as naves escondidas', () => {
    const s = started(3, 'rocha');
    const v = viewFor(s, 'heg');
    expect(v.farol).toBeNull();
    expect(v.ships.rocha.liga).toBe(0);
    expect(JSON.stringify(v.log)).not.toContain('Rocha Calma');
    expect(JSON.stringify(v)).not.toContain('"rocha","farolRevealed"');
  });
  it('a vista da Hegemonia não revela as missões da Liga antes de reveladas', () => {
    let s = started();
    s = apply(s, { type: 'assign', faction: 'liga', orders: { despiste: 'mira' } });
    const v = viewFor(s, 'heg');
    expect(v.myOrders).toEqual({}); expect(v.rivalCommitted).toBe(1);
    expect(JSON.stringify(v)).not.toContain('despiste');
  });
  it('o bot decide igual em posições que não consegue distinguir', () => {
    const a = started(11, 'rocha');
    const b: GameState = structuredClone(a);
    b.farol = 'neve'; b.ships.rocha.liga -= RULES.farolStart; b.ships.neve.liga += RULES.farolStart;
    b.log = b.log.map(e => e.vis === 'liga' ? { ...e, text: e.text.replace('Rocha Calma', 'Poço de Neve'), system: 'neve' } : e);
    const va = viewFor(a, 'heg'), vb = viewFor(b, 'heg');
    expect(JSON.stringify(va)).toBe(JSON.stringify(vb));
    expect(decide(va, 99)).toEqual(decide(vb, 99));
  });
});
