// Campanha curta: sete missões encadeadas, cada uma com um cenário fixo e três estrelas.
import type { Faction } from './regras';
import type { MapKind } from './mapas';
import type { PersonaId, Difficulty } from '../engine/bot';
import type { View } from '../engine/game';

export type Goal =
  | { k: 'win' }
  | { k: 'hope' }                 // Liga: ganhar por Esperança
  | { k: 'plans'; n: number }      // cumprir n planos secretos
  | { k: 'fast'; round: number }   // ganhar até à ronda indicada
  | { k: 'probes'; n: number };    // Hegemonia: ganhar com sondas por gastar

export interface Scenario {
  id: string; n: number; title: string; side: Faction; brief: string;
  map: MapKind; mapSeed?: number; seed: number; diff: Difficulty; persona: PersonaId; exp?: boolean;
  goals: [Goal, Goal, Goal];
}

export const CAMPAIGN: Scenario[] = [
  { id: 'c1', n: 1, title: 'Primeira luz', side: 'liga', map: 'classico', seed: 101, diff: 'cadete', persona: 'estratega',
    brief: 'A Orla acordou. Esconde o Farol e mantém-no aceso enquanto a primeira patrulha da Hegemonia o procura.',
    goals: [{ k: 'win' }, { k: 'plans', n: 1 }, { k: 'hope' }] },
  { id: 'c2', n: 2, title: 'Do outro lado', side: 'heg', map: 'classico', seed: 202, diff: 'cadete', persona: 'arquiteta',
    brief: 'Agora vestes a farda. A Doutora Velan esconde-se e joga pelos planos. Encontra-a antes que a Esperança suba.',
    goals: [{ k: 'win' }, { k: 'fast', round: 5 }, { k: 'plans', n: 1 }] },
  { id: 'c3', n: 3, title: 'Tempestade', side: 'liga', map: 'nebulosa', seed: 303, diff: 'veterano', persona: 'farejador',
    brief: 'A nebulosa fecha rotas a cada ronda e o Mestre Ilo segue cada rasto. Usa a tempestade para te esconder.',
    goals: [{ k: 'win' }, { k: 'plans', n: 2 }, { k: 'hope' }] },
  { id: 'c4', n: 4, title: 'Mapa sem nome', side: 'heg', map: 'aleatorio', mapSeed: 4404, seed: 404, diff: 'veterano', persona: 'lamina',
    brief: 'Uma galáxia que ninguém cartografou. A Capitã Sorva lidera a Liga e ataca sem medo. Quebra-lhe as frotas.',
    goals: [{ k: 'win' }, { k: 'plans', n: 2 }, { k: 'fast', round: 4 }] },
  { id: 'c5', n: 5, title: 'Sangue novo', side: 'liga', map: 'aleatorio', mapSeed: 5505, seed: 505, diff: 'veterano', persona: 'lamina', exp: true,
    brief: 'Chegam novos recrutas e a Hegemonia também tem caras novas. Escolhe bem a tripulação antes de esconder o Farol.',
    goals: [{ k: 'win' }, { k: 'plans', n: 2 }, { k: 'hope' }] },
  { id: 'c6', n: 6, title: 'O cerco paciente', side: 'heg', map: 'nebulosa', seed: 606, diff: 'veterano', persona: 'arquiteta', exp: true,
    brief: 'A Doutora Velan voltou, agora com a nebulosa do lado dela. Poupa as sondas e fecha o cerco.',
    goals: [{ k: 'win' }, { k: 'probes', n: 1 }, { k: 'plans', n: 2 }] },
  { id: 'c7', n: 7, title: 'A última travessia', side: 'liga', map: 'aleatorio', mapSeed: 7707, seed: 707, diff: 'veterano', persona: 'farejador', exp: true,
    brief: 'Tudo o que aprendeste, contra o melhor caçador da Hegemonia. Se o Farol aguentar, a Orla é livre.',
    goals: [{ k: 'win' }, { k: 'plans', n: 3 }, { k: 'hope' }] },
];

export function goalText(g: Goal, side: Faction): string {
  switch (g.k) {
    case 'win': return side === 'liga' ? 'Ganhar a partida' : 'Tomar o Farol';
    case 'hope': return 'Ganhar por Esperança';
    case 'plans': return g.n === 1 ? 'Cumprir um plano secreto' : `Cumprir ${g.n} planos secretos`;
    case 'fast': return `Ganhar até à ronda ${g.round}`;
    case 'probes': return g.n === 1 ? 'Ganhar com uma sonda por gastar' : `Ganhar com ${g.n} sondas por gastar`;
  }
}

/** Que objetivos ficaram cumpridos. Sem vitória não há estrelas. */
export function goalsMet(sc: Scenario, v: View): boolean[] {
  const won = v.winner === sc.side;
  return sc.goals.map(g => {
    if (!won) return false;
    switch (g.k) {
      case 'win': return true;
      case 'hope': return v.hope >= v.hopeGoal;
      case 'plans': return (v.plansDone?.[sc.side]?.length ?? 0) >= g.n;
      case 'fast': return v.round <= g.round;
      case 'probes': return (v.probesLeft ?? 0) >= g.n;
    }
  });
}

const K = 'farol-campanha';
export function loadStars(): Record<string, number> { try { return JSON.parse(localStorage.getItem(K) ?? '{}'); } catch { return {}; } }
/** Guarda o melhor resultado. Devolve as estrelas desta partida. */
export function saveStars(id: string, met: boolean[]): number {
  const n = met.filter(Boolean).length; const all = loadStars();
  if (n > (all[id] ?? 0)) { all[id] = n; try { localStorage.setItem(K, JSON.stringify(all)); } catch { /* */ } }
  return n;
}
export const unlocked = (i: number, stars = loadStars()) => i === 0 || (stars[CAMPAIGN[i - 1].id] ?? 0) > 0;
export const totalStars = (stars = loadStars()) => CAMPAIGN.reduce((a, c) => a + (stars[c.id] ?? 0), 0);
