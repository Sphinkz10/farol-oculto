import { describe, it, expect } from 'vitest';
import { galaxyCode, parseGalaxyCode, generateMap, NEBULOSA, CLASSIC, connected, topo, rollStorm, hegReach, mapFor } from '../src/data/mapas';
import { createMatch, applyMatch, botStep, winnerOf, viewMatch } from '../src/engine/modes';
import { SYSTEMS } from '../src/data/regras';

const ids = SYSTEMS.map(s => s.id);
describe('mapas', () => {
  it('a galáxia nova é sempre válida e igual para a mesma semente', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const m = generateMap(seed * 101);
      expect(m.kind).toBe('aleatorio');
      expect(m.systems.map(s => s.id).sort()).toEqual([...ids].sort());
      expect(connected(ids, m.routes)).toBe(true);
      const h = hegReach(ids, m.routes); expect(h).toBeGreaterThanOrEqual(18); expect(h).toBeLessThanOrEqual(20);
      const t = topo({ map: m });
      for (const s of m.systems.filter(s => s.region === 'orla')) expect(t.dist.coroa[s.id]).toBeGreaterThanOrEqual(3);
      expect(m.routes.some(([a, b]) => { const r = [t.sys[a].region, t.sys[b].region]; return r.includes('interior') && r.includes('orla'); })).toBe(false);
    }
    expect(generateMap(42)).toEqual(generateMap(42));
    expect(generateMap(42).routes).not.toEqual(generateMap(43).routes);
  });
  it('a tempestade nunca parte a nebulosa', () => {
    let x = 1; const r = () => ((x = (x * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let i = 0; i < 200; i++) {
      const closed = rollStorm(NEBULOSA, r);
      expect(closed.length).toBeGreaterThan(0);
      expect(connected(ids, topo({ map: NEBULOSA, closed }).open)).toBe(true);
    }
    expect(rollStorm(CLASSIC, r)).toEqual([]);
  });
  it('partidas acabam em todos os mapas e o mapa chega à vista', () => {
    for (const kind of ['aleatorio', 'nebulosa', 'classico'] as const) for (const mode of ['equipas', 'livre'] as const) {
      const seats = mode === 'equipas' ? [{ name: 'a', bot: true, team: 'liga' }, { name: 'b', bot: true, team: 'heg' }] : [0, 1, 2].map(i => ({ name: `f${i}`, bot: true, team: `f${i}` }));
      let m = createMatch(mode, seats, 77, 'veterano', { map: kind });
      for (let k = 0; k < 4000 && !winnerOf(m); k++) { const st = botStep(m)!; m = applyMatch(m, st.seat, st.action); }
      expect(winnerOf(m)).toBeTruthy();
      const v = viewMatch(m, 0) as any;
      expect(v.v.map.id).toBe(mapFor(kind, 77).id);
    }
  });
  it('a nebulosa muda as rotas abertas entre rondas', () => {
    let m = createMatch('equipas', [{ name: 'a', bot: true, team: 'liga' }, { name: 'b', bot: true, team: 'heg' }], 5, 'veterano', { map: 'nebulosa' });
    const seen = new Set<string>();
    for (let k = 0; k < 4000 && !winnerOf(m); k++) { seen.add(m.farol!.closed!.join()); const st = botStep(m)!; m = applyMatch(m, st.seat, st.action); }
    expect(seen.size).toBeGreaterThan(1);
    expect(m.farol!.log.some(e => e.kind === 'tempestade')).toBe(true);
  });
  it('partidas antigas sem mapa continuam no Clássico', () => {
    const m = createMatch('equipas', [{ name: 'a', bot: true, team: 'liga' }, { name: 'b', bot: true, team: 'heg' }], 9);
    delete (m.farol as any).map; delete (m.farol as any).closed;
    const st = botStep(m)!; const n = applyMatch(m, st.seat, st.action);
    expect((viewMatch(n, 0) as any).v.map.id).toBe('classico');
  });
  it('o código da galáxia guarda a semente e repete o mapa', () => {
    for (const seed of [0, 1, 31, 123456, 2 ** 31 - 1, 0xffffffff]) {
      const c = galaxyCode(seed); expect(c).toHaveLength(7); expect(parseGalaxyCode(c)).toBe(seed);
      expect(parseGalaxyCode(`${c.slice(0, 3)}-${c.slice(3)}`.toLowerCase())).toBe(seed);
    }
    expect(parseGalaxyCode('ABC')).toBeNull(); expect(parseGalaxyCode('ZZZZZZZ')).toBeNull();
    const seats = [{ name: 'a', bot: true, team: 'liga' }, { name: 'b', bot: true, team: 'heg' }];
    const a = createMatch('equipas', seats, 1, 'veterano', { map: 'aleatorio', mapSeed: 999 });
    const b = createMatch('equipas', seats, 2, 'veterano', { map: 'aleatorio', mapSeed: 999 });
    expect(a.farol!.map).toEqual(b.farol!.map);
    expect(createMatch('equipas', seats, 3, 'veterano', { map: 'aleatorio' }).farol!.map!.id).not.toBe(a.farol!.map!.id);
  });
});
