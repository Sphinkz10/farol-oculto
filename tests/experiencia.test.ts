import { describe, it, expect } from 'vitest';
import { createMatch, applyMatch, botStep, awaiting, viewMatch } from '../src/engine/modes';
import { PERSONAS, PersonaId } from '../src/engine/bot';
import { CAMPAIGN, goalsMet } from '../src/data/campanha';
import { viewFor } from '../src/engine/game';
import { topo } from '../src/data/mapas';

const bots = (seed: number, persona?: PersonaId) => createMatch('equipas', [{ name: 'a', bot: true, team: 'liga' }, { name: 'b', bot: true, team: 'heg' }], seed, 'veterano', { map: 'aleatorio', persona });
const run = (m: ReturnType<typeof bots>) => { for (let k = 0; k < 3000 && !m.farol!.winner; k++) { const st = botStep(m); if (!st) break; m = applyMatch(m, st.seat, st.action); } return m; };

describe('rivais com estilo', () => {
  it('cada estilo acaba partidas e é determinista', () => {
    for (const p of Object.keys(PERSONAS) as PersonaId[]) {
      const a = run(bots(77, p)), b = run(bots(77, p));
      expect(a.farol!.winner).toBeTruthy();
      expect(a.farol!.seq).toBe(b.farol!.seq);
    }
  });
  it('estilos diferentes jogam de maneira diferente', () => {
    const seqs = new Set((Object.keys(PERSONAS) as PersonaId[]).map(p => JSON.stringify(run(bots(31, p)).farol!.log.map(e => e.kind))));
    expect(seqs.size).toBeGreaterThan(1);
  });
});

describe('campanha', () => {
  it('sete missões com três objetivos e o primeiro é ganhar', () => {
    expect(CAMPAIGN).toHaveLength(7);
    for (const c of CAMPAIGN) { expect(c.goals[0].k).toBe('win'); expect(c.goals).toHaveLength(3); }
  });
  it('sem vitória não há estrelas; com vitória conta pelo menos uma', () => {
    const c = CAMPAIGN[0];
    for (let seed = 1; seed < 6; seed++) {
      const m = run(bots(seed));
      const met = goalsMet(c, viewFor(m.farol!, 'liga'));
      if (m.farol!.winner !== 'liga') expect(met.some(Boolean)).toBe(false);
      else expect(met[0]).toBe(true);
    }
  });
});

describe('partidas por turnos', () => {
  it('awaiting diz quem tem de jogar', () => {
    let m = createMatch('equipas', [{ name: 'Ana', bot: false, team: 'liga' }, { name: 'Rui', bot: false, team: 'heg' }], 5, 'veterano', { map: 'classico' });
    expect(awaiting(m, 0)).toBe(true);  // a Liga esconde o Farol
    expect(awaiting(m, 1)).toBe(false);
    m = applyMatch(m, 0, { type: 'placeFarol', system: topo(m.farol!).farolOptions[0] } as any);
    expect(awaiting(m, 0)).toBe(true);  // ambos planeiam em segredo
    expect(awaiting(m, 1)).toBe(true);
    m = applyMatch(m, 0, { type: 'assign', faction: 'liga', orders: {} } as any);
    expect(awaiting(m, 0)).toBe(false);
    expect(awaiting(m, 1)).toBe(true);
  });
});
