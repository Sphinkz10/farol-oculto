import { describe, it, expect } from 'vitest';
import { createMatch, applyMatch, botStep, winnerOf, viewMatch, MODES, Mode, Seat } from '../src/engine/modes';

function run(mode: Mode, layout: string, humans: number[] = [], seed = 3) {
  const L = MODES[mode].layouts.find(l => l.id === layout)!;
  const seats: Seat[] = L.teams.map((t, i) => ({ name: `J${i + 1}`, bot: !humans.includes(i), team: t }));
  // humanos jogados pela política de bot a partir da sua própria vista
  let m = createMatch(mode, seats.map(s => ({ ...s, bot: true })), seed);
  for (let i = 0; i < 3000 && !winnerOf(m); i++) { const st = botStep(m); if (!st) throw new Error('bloqueado'); m = applyMatch(m, st.seat, st.action); }
  return m;
}
describe('três modos', () => {
  for (const [mode, layouts] of [['equipas', ['1x1', '2x2', '3x3']], ['guerra', ['3x1', '3x2', '4x2']], ['livre', ['3', '6', '8']]] as [Mode, string[]][])
    for (const l of layouts) it(`${mode} ${l} termina com vencedor`, () => { const m = run(mode, l); expect(winnerOf(m)).toBeTruthy(); });

  it('equipas 2x2: cada comandante só usa os seus líderes e a fação espera pelos dois', () => {
    const seats: Seat[] = [{ name: 'A', bot: false, team: 'liga' }, { name: 'B', bot: false, team: 'liga' }, { name: 'C', bot: true, team: 'heg' }, { name: 'D', bot: true, team: 'heg' }];
    let m = createMatch('equipas', seats, 9);
    m = applyMatch(m, 0, { type: 'placeFarol', system: 'rocha' });
    const a = viewMatch(m, 0), b = viewMatch(m, 1);
    if (a.mode !== 'equipas' || b.mode !== 'equipas') throw 0;
    expect(a.myLeaders.length + b.myLeaders.length).toBe(3);
    expect(() => applyMatch(m, 0, { type: 'assign', faction: 'liga', orders: { propaganda: b.myLeaders[0] } })).toThrow();
    m = applyMatch(m, 0, { type: 'assign', faction: 'liga', orders: {} });
    expect(m.farol!.sealed.liga).toBe(false);
    m = applyMatch(m, 1, { type: 'assign', faction: 'liga', orders: {} });
    expect(m.farol!.sealed.liga).toBe(true);
  });
  it('rotas: as ordens dos outros não aparecem na vista', () => {
    const seats: Seat[] = ['s0', 's1', 's2'].map((t, i) => ({ name: `J${i}`, bot: false, team: t }));
    let m = createMatch('livre', seats, 4);
    const to = m.rotas!.fleets[0].at;
    m = applyMatch(m, 0, { type: 'order', seat: 0, to, posture: 'ataque' });
    const v1 = viewMatch(m, 1);
    expect(JSON.stringify(v1)).not.toContain('"ataque"');
    if (v1.mode !== 'equipas') expect(v1.v.submitted).toEqual([0]);
  });
});
