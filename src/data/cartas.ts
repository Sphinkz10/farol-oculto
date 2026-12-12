// Cartas da Fuga do Farol (lado da Liga). Cada líder traz as suas; as de base vêm com o Farol.
export type CardKind = 'manobra' | 'truque' | 'missao' | 'reacao';
export type CardTarget = 'none' | 'farolAdj' | 'decoy' | 'convert' | 'hegNear' | 'ligaShips';

export interface CardDef {
  id: string; name: string; leader: string | null; cost: number; kind: CardKind; target: CardTarget; text: string;
  /** Raras só aparecem como recompensa de elite ou no mercado. */
  rare?: boolean;
}

export const CARDS: CardDef[] = [
  // base
  { id: 'saltar', name: 'Saltar', leader: null, cost: 1, kind: 'manobra', target: 'farolAdj', text: 'O Farol e as naves dele passam para um sistema vizinho. A Hegemonia recebe um sinal da região de onde saiu.' },
  { id: 'reforcos', name: 'Reforços', leader: null, cost: 1, kind: 'manobra', target: 'none', text: '+1 nave no Farol, já.' },
  { id: 'ruido', name: 'Ruído', leader: null, cost: 1, kind: 'truque', target: 'none', text: 'O próximo sinal da Hegemonia aponta para a região errada.' },
  { id: 'sabotar', name: 'Sabotar', leader: null, cost: 1, kind: 'missao', target: 'hegNear', text: 'Destrói 1 nave da Hegemonia num sistema vizinho de naves tuas.' },
  // Ilda
  { id: 'emboscada', name: 'Emboscada', leader: 'ilda', cost: 2, kind: 'reacao', target: 'none', text: 'Armadilha: no próximo combate em que defendes, +2 dados.' },
  { id: 'vigia', name: 'Vigia', leader: 'ilda', cost: 0, kind: 'manobra', target: 'none', text: 'Compra 2 cartas.' },
  // Mira
  { id: 'falso-farol', name: 'Falso Farol', leader: 'mira', cost: 1, kind: 'truque', target: 'decoy', text: 'Põe um eco num sistema. O próximo varrimento que o apanhar dá positivo, e o próximo sinal aponta para a região do eco.' },
  { id: 'radio-pirata', name: 'Rádio Pirata', leader: 'mira', cost: 2, kind: 'missao', target: 'none', text: '+1 Esperança por cada sistema leal à Liga ao lado do Farol (máximo 2).' },
  // Bento
  { id: 'rota-fantasma', name: 'Rota Fantasma', leader: 'bento', cost: 1, kind: 'truque', target: 'none', text: 'O próximo movimento de naves de ou para o Farol não deixa rasto, e um Saltar não dá sinal.' },
  { id: 'aliciar', name: 'Aliciar', leader: 'bento', cost: 2, kind: 'missao', target: 'convert', text: 'Um sistema sem naves da Hegemonia passa a leal à Liga. +1 Esperança.' },
  // Saul
  { id: 'casco-soldado', name: 'Casco Soldado', leader: 'saul', cost: 1, kind: 'manobra', target: 'none', text: '+1 nave no Farol e +1 de casco no fim da partida.' },
  // Nadia
  { id: 'salto-emergencia', name: 'Salto de Emergência', leader: 'nadia', cost: 2, kind: 'manobra', target: 'farolAdj', text: 'O Farol passa para um vizinho sem dar sinal nem rasto.' },
  // raras
  { id: 'eclipse', name: 'Eclipse', leader: null, cost: 2, kind: 'truque', target: 'none', text: 'A Hegemonia não lança sondas na próxima renovação.', rare: true },
  { id: 'frota-escondida', name: 'Frota Escondida', leader: null, cost: 2, kind: 'manobra', target: 'ligaShips', text: '+2 naves num sistema onde já tens naves.', rare: true },
];
export const CARD: Record<string, CardDef> = Object.fromEntries(CARDS.map(c => [c.id, c]));

/** Uma carta melhorada no estaleiro tem o sufixo «+» e custa menos 1. */
export const baseId = (id: string) => id.replace(/\+$/, '');
export const cardOf = (id: string) => CARD[baseId(id)];
export const upgraded = (id: string) => id.endsWith('+');
export const KIND_NAME: Record<CardKind, string> = { manobra: 'Manobra', truque: 'Truque', missao: 'Missão', reacao: 'Reação' };
export const TRUQUES = CARDS.filter(c => c.kind === 'truque').map(c => c.id);
