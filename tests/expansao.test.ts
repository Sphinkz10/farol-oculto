import { describe, it, expect } from 'vitest';
import { createMatch, applyMatch, botStep, winnerOf, viewMatch } from '../src/engine/modes';
import { newGame, apply, viewFor, missionsOf, leadersOf } from '../src/engine/game';

describe('expansão Sangue Novo', () => {
  it('começa pela escolha da tripulação e só aceita 3 líderes da fação', () => {
    let s = newGame(5, { exp: true });
    expect(s.phase).toBe('draft');
    expect(() => apply(s, { type: 'draft', faction: 'liga', leaders: ['mira', 'nadia'] })).toThrow();
    expect(() => apply(s, { type: 'draft', faction: 'liga', leaders: ['mira', 'nadia', 'oren'] })).toThrow();
    s = apply(s, { type: 'draft', faction: 'liga', leaders: ['mira', 'nadia', 'saul'] });
    s = apply(s, { type: 'draft', faction: 'heg', leaders: ['oren', 'vexa', 'rhea'] });
    expect(s.phase).toBe('farol');
    expect(leadersOf('liga', s).map(l => l.id).sort()).toEqual(['mira', 'nadia', 'saul']);
    const ms = missionsOf('liga', s).map(m => m.id);
    expect(ms).toContain('mudanca'); expect(ms).toContain('contrabando');
    expect(missionsOf('heg', s).map(m => m.id)).not.toContain('inquisicao');
  });
  it('Saul dá mais uma nave ao Farol', () => {
    let s = newGame(5, { exp: true });
    s = apply(s, { type: 'draft', faction: 'liga', leaders: ['mira', 'nadia', 'saul'] });
    s = apply(s, { type: 'draft', faction: 'heg', leaders: ['oren', 'vexa', 'rhea'] });
    s = apply(s, { type: 'placeFarol', system: 'rocha' });
    expect(s.ships.rocha.liga).toBe(2);
  });
  it('a Hegemonia não vê a tripulação como segredo, mas também não vê o Farol', () => {
    let s = newGame(5, { exp: true });
    s = apply(s, { type: 'draft', faction: 'liga', leaders: ['mira', 'nadia', 'saul'] });
    s = apply(s, { type: 'draft', faction: 'heg', leaders: ['oren', 'vexa', 'rhea'] });
    s = apply(s, { type: 'placeFarol', system: 'rocha' });
    expect(viewFor(s, 'heg').farol).toBeNull();
  });
  it('partidas completas com bots e com humanos em equipa', () => {
    for (let i = 1; i <= 30; i++) {
      let m = createMatch('equipas', [{ name: 'a', bot: true, team: 'liga' }, { name: 'b', bot: true, team: 'heg' }], i, 'veterano', { exp: true });
      for (let k = 0; k < 3000 && !winnerOf(m); k++) { const st = botStep(m)!; m = applyMatch(m, st.seat, st.action); }
      expect(winnerOf(m)).toBeTruthy();
    }
  });
  it('em equipa, só o capitão escolhe e depois cada um recebe líderes', () => {
    let m = createMatch('equipas', [{ name: 'A', bot: false, team: 'liga' }, { name: 'B', bot: false, team: 'liga' }, { name: 'C', bot: true, team: 'heg' }], 3, 'veterano', { exp: true });
    expect(() => applyMatch(m, 1, { type: 'draft', faction: 'liga', leaders: ['mira', 'nadia', 'saul'] })).toThrow();
    m = applyMatch(m, 0, { type: 'draft', faction: 'liga', leaders: ['mira', 'nadia', 'saul'] });
    for (let k = 0; k < 5; k++) { const st = botStep(m); if (!st) break; m = applyMatch(m, st.seat, st.action); }
    const a = viewMatch(m, 0), b = viewMatch(m, 1);
    if (a.mode === 'equipas' && b.mode === 'equipas') expect([...a.myLeaders, ...b.myLeaders].sort()).toEqual(['mira', 'nadia', 'saul']);
  });
});
