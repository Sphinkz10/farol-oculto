// Dados puros da missão «Primeira travessia». Ver docs/regras.md.
export type Faction = 'liga' | 'heg';
export type RegionId = 'interior' | 'media' | 'orla';

export interface SystemDef {
  id: string; name: string; region: RegionId; x: number; y: number;
  pop: number; loyal: Faction | null; hue: number; ring?: boolean; bands?: number; lore: string;
}
export interface LeaderDef {
  id: string; faction: Faction; name: string; title: string; comando: number; intriga: number;
  prop: string; attitude: string; exp?: boolean; ability?: string;
}
export type MissionKind = 'attempt' | 'resolve';
export type TargetRule = 'none' | 'noHeg' | 'hasHeg' | 'any' | 'farolAdj';
export interface MissionDef {
  id: string; faction: Faction; name: string; kind: MissionKind; target: TargetRule; text: string; exp?: boolean; leader?: string; once?: boolean;
}

export const RULES = {
  maxRounds: 6,
  hopeToWin: 6,
  signalTruth: 2 / 3,
  missionHit: 4,
  combatHit: 5,
  maxCombatRounds: 3,
  maxShipDice: 6,
  farolShield: 1,
  buildMin: 1,
  buildMax: 3,
  probesPerRound: 2,
  sabotageHope: 0,
  endWinner: 'liga' as 'liga' | 'heg',
  hegBuildBonus: 2,
  moveRange: 2,
  farolStart: 1,
  combatHope: 1,
  plansHand: 2,
  plansPerRound: 1,
  /** Na v2 a Liga tem mais fontes de Esperança (planos, Santuário), por isso a meta sobe. */
  v2HopeBonus: 4,
  fortressDice: 2,
};

export const REGIONS: Record<RegionId, string> = {
  interior: 'Anel Interior', media: 'Faixa Média', orla: 'Orla',
};

export const SYSTEMS: SystemDef[] = [
  { id: 'coroa', name: 'Coroa Velha', region: 'interior', x: 180, y: 70, pop: 2, loyal: 'heg', hue: 350, ring: true, bands: 3, lore: 'Capital de cúpulas douradas, onde a Hegemonia assina os decretos.' },
  { id: 'ferrum', name: 'Ferrum', region: 'interior', x: 82, y: 118, pop: 2, loyal: 'heg', hue: 20, bands: 4, lore: 'Forjas orbitais que nunca apagam.' },
  { id: 'iris', name: 'Bastião Íris', region: 'interior', x: 278, y: 118, pop: 1, loyal: 'heg', hue: 280, bands: 2, lore: 'Fortaleza-lua que guarda a rota do leste.' },
  { id: 'nadir', name: 'Nadir', region: 'interior', x: 180, y: 172, pop: 1, loyal: null, hue: 200, bands: 2, lore: 'Estação de quarentena, neutral por tradição.' },
  { id: 'vau', name: 'Vau de Sal', region: 'media', x: 52, y: 236, pop: 1, loyal: null, hue: 40, bands: 1, lore: 'Planícies brancas de salinas e mineiros desconfiados.' },
  { id: 'cinza', name: 'Cinza Alta', region: 'media', x: 136, y: 262, pop: 1, loyal: null, hue: 15, bands: 3, lore: 'Vulcões que escurecem o céu durante meses.' },
  { id: 'mares', name: 'Marés de Orvalho', region: 'media', x: 236, y: 248, pop: 2, loyal: null, hue: 175, ring: true, bands: 2, lore: 'Oceano inteiro com cidades flutuantes.' },
  { id: 'pedra', name: 'Pedra Lume', region: 'media', x: 318, y: 214, pop: 0, loyal: null, hue: 55, bands: 1, lore: 'Asteroide de cristal, só faroleiros lá vivem.' },
  { id: 'talio', name: 'Estuário Tálio', region: 'media', x: 186, y: 334, pop: 1, loyal: null, hue: 130, bands: 3, lore: 'Deltas verdes onde se cruzam três rotas.' },
  { id: 'fim', name: 'Fim-de-Linha', region: 'orla', x: 50, y: 392, pop: 1, loyal: 'liga', hue: 28, bands: 2, lore: 'Último porto antes do vazio; aqui nasceu a Liga.' },
  { id: 'rocha', name: 'Rocha Calma', region: 'orla', x: 118, y: 466, pop: 0, loyal: null, hue: 220, bands: 1, lore: 'Rochedo sem vento, cheio de grutas.' },
  { id: 'ambar', name: 'Âmbar Frio', region: 'orla', x: 222, y: 446, pop: 1, loyal: 'liga', hue: 35, ring: true, bands: 2, lore: 'Gelo cor de mel e quintas de estufa.' },
  { id: 'vigilia', name: 'Vigília', region: 'orla', x: 306, y: 360, pop: 0, loyal: null, hue: 250, bands: 2, lore: 'Antiga estação de escuta, meio abandonada.' },
  { id: 'neve', name: 'Poço de Neve', region: 'orla', x: 306, y: 480, pop: 1, loyal: null, hue: 190, bands: 1, lore: 'Mundo gelado com poços termais profundos.' },
];

export const ROUTES: [string, string][] = [
  ['coroa', 'ferrum'], ['coroa', 'iris'], ['coroa', 'nadir'], ['ferrum', 'nadir'], ['iris', 'nadir'],
  ['ferrum', 'vau'], ['ferrum', 'cinza'], ['nadir', 'cinza'], ['nadir', 'mares'], ['iris', 'mares'], ['iris', 'pedra'],
  ['vau', 'cinza'], ['cinza', 'talio'], ['mares', 'talio'], ['mares', 'pedra'], ['pedra', 'vigilia'],
  ['vau', 'fim'], ['cinza', 'fim'], ['talio', 'rocha'], ['talio', 'ambar'], ['vigilia', 'ambar'], ['vigilia', 'neve'],
  ['ambar', 'neve'], ['fim', 'rocha'], ['rocha', 'ambar'],
];

export const LEADERS: LeaderDef[] = [
  { id: 'ilda', faction: 'liga', name: 'Ilda Varga', title: 'Capitã', comando: 2, intriga: 1, prop: 'lenço de piloto', attitude: 'Atira-se primeiro e pede desculpa depois.' },
  { id: 'bento', faction: 'liga', name: 'Bento Arrais', title: 'Contrabandista', comando: 1, intriga: 2, prop: 'chapéu de aba larga', attitude: 'Conhece todos os portos e todos os subornos.' },
  { id: 'mira', faction: 'liga', name: 'Mira Solano', title: 'Cartógrafa', comando: 0, intriga: 3, prop: 'óculos de latão', attitude: 'Lê rotas como quem lê pessoas.' },
  { id: 'oren', faction: 'heg', name: 'Oren Castelar', title: 'Prefeito', comando: 1, intriga: 3, prop: 'monóculo de aço', attitude: 'Paciente como uma armadilha.' },
  { id: 'vexa', faction: 'heg', name: 'Vexa Draum', title: 'Almirante', comando: 3, intriga: 0, prop: 'gola alta de placas', attitude: 'Prefere uma frota a um argumento.' },
  { id: 'ines', faction: 'heg', name: 'Inês Hale', title: 'Comissária', comando: 2, intriga: 1, prop: 'capa de dragonas', attitude: 'Cumpre ordens e conta quem não cumpre.' },
  // Expansão Sangue Novo
  { id: 'nadia', faction: 'liga', name: 'Nadia Ferro', title: 'Espiã', comando: 1, intriga: 2, prop: 'capuz e auricular', attitude: 'Nunca dorme duas noites no mesmo porto.', exp: true, ability: 'Missão Mudança: muda o Farol para um sistema vizinho, uma vez por partida.' },
  { id: 'saul', faction: 'liga', name: 'Saul Brandão', title: 'Engenheiro', comando: 2, intriga: 1, prop: 'óculos de soldador', attitude: 'Remenda cascos com o que houver.', exp: true, ability: 'Estaleiro: o Farol começa com mais 1 nave.' },
  { id: 'tobias', faction: 'heg', name: 'Tobias Krane', title: 'Inquisidor', comando: 1, intriga: 2, prop: 'colarinho alto e anel de selo', attitude: 'Faz perguntas a que já sabe responder.', exp: true, ability: 'Missão Inquisição: recebe um sinal sempre verdadeiro.' },
  { id: 'rhea', faction: 'heg', name: 'Rhea Voss', title: 'Caçadora', comando: 3, intriga: 1, prop: 'viseira de mira', attitude: 'Segue rastos que mais ninguém vê.', exp: true, ability: 'Rompe-escudos: quando ataca, o Farol não tem escudo.' },
];

export const MISSIONS: MissionDef[] = [
  { id: 'propaganda', faction: 'liga', name: 'Propaganda', kind: 'attempt', target: 'noHeg', text: '+1 Esperança e o sistema fica leal à Liga.' },
  { id: 'sabotagem', faction: 'liga', name: 'Sabotagem', kind: 'attempt', target: 'hasHeg', text: 'Destrói 1 nave da Hegemonia.' },
  { id: 'despiste', faction: 'liga', name: 'Despiste', kind: 'attempt', target: 'none', text: 'O sinal da Hegemonia nesta ronda aponta para a região errada.' },
  { id: 'angariar', faction: 'liga', name: 'Angariar', kind: 'resolve', target: 'none', text: '+1 nave na fila, pronta na próxima ronda.' },
  { id: 'varrimento', faction: 'heg', name: 'Varrimento', kind: 'attempt', target: 'any', text: 'Revela se o Farol está no alvo ou num vizinho.' },
  { id: 'interrogatorio', faction: 'heg', name: 'Interrogatório', kind: 'attempt', target: 'none', text: 'Tira mais 1 carta de sonda.' },
  { id: 'repressao', faction: 'heg', name: 'Repressão', kind: 'attempt', target: 'hasHeg', text: 'O sistema fica leal à Hegemonia e a Esperança desce 1.' },
  { id: 'mobilizar', faction: 'heg', name: 'Mobilizar', kind: 'resolve', target: 'none', text: '+2 naves na fila, prontas na próxima ronda.' },
  // Expansão Sangue Novo
  { id: 'contrabando', faction: 'liga', name: 'Contrabando', kind: 'attempt', target: 'none', text: '+1 Esperança se a Liga tiver 5 ou mais sistemas leais.', exp: true },
  { id: 'rotafalsa', faction: 'liga', name: 'Rota falsa', kind: 'attempt', target: 'none', text: 'A Hegemonia lança menos 1 sonda na próxima renovação. Uma vez por partida.', exp: true, once: true },
  { id: 'mudanca', faction: 'liga', name: 'Mudança', kind: 'attempt', target: 'farolAdj', text: 'O Farol e as suas naves passam para um sistema vizinho ainda não sondado. A Hegemonia fica a saber a região. Uma vez por partida.', exp: true, leader: 'nadia', once: true },
  { id: 'bloqueio', faction: 'heg', name: 'Bloqueio', kind: 'attempt', target: 'any', text: 'Nenhuma nave da Liga entra ou sai desse sistema até ao fim da próxima ronda.', exp: true },
  { id: 'patrulha', faction: 'heg', name: 'Patrulha', kind: 'resolve', target: 'none', text: 'Lança já 1 sonda.', exp: true },
  { id: 'inquisicao', faction: 'heg', name: 'Inquisição', kind: 'attempt', target: 'none', text: 'Recebe um sinal sempre verdadeiro sobre a região do Farol.', exp: true, leader: 'tobias' },
];

export const START_SHIPS: Record<string, Partial<Record<Faction, number>>> = {
  coroa: { heg: 3 }, ferrum: { heg: 2 }, iris: { heg: 2 }, fim: { liga: 1 }, ambar: { liga: 1 },
};
export const HEG_CAPITAL = 'coroa';

export const FACTION_NAME: Record<Faction, string> = { liga: 'Liga Livre', heg: 'Hegemonia Carmesim' };
export const other = (f: Faction): Faction => (f === 'liga' ? 'heg' : 'liga');

// ================= Regras v2: poderes dos planetas e planos secretos =================
export type TraitId = 'estaleiro' | 'antena' | 'fortaleza' | 'santuario' | 'gruta';
export const TRAITS: Record<TraitId, { name: string; short: string; text: string }> = {
  estaleiro: { name: 'Estaleiro', short: '+1 nave', text: 'No fim de cada ronda, quem o controla ganha 1 nave aqui.' },
  antena: { name: 'Antena', short: 'sinais', text: 'Hegemonia a controlar: +1 sonda por ronda. Liga a controlar: o sinal dessa ronda sai baralhado.' },
  fortaleza: { name: 'Fortaleza', short: '+2 dados', text: 'Quem defende aqui lança mais 2 dados em combate.' },
  santuario: { name: 'Santuário', short: '×2', text: 'Propaganda aqui dá +2 Esperança; Repressão aqui tira 2.' },
  gruta: { name: 'Grutas', short: 'esconde', text: 'O Varrimento nunca encontra o Farol aqui. Só as sondas o descartam.' },
};
/** Os poderes pertencem aos lugares, por isso são iguais em todos os mapas (e o equilíbrio mantém-se). */
export const SLOT_TRAITS: Record<string, TraitId> = {
  ferrum: 'estaleiro', vau: 'estaleiro', nadir: 'antena', vigilia: 'antena',
  iris: 'fortaleza', cinza: 'fortaleza', mares: 'santuario', rocha: 'gruta',
};
export const traitOf = (id: string): TraitId | undefined => SLOT_TRAITS[id];

export type PlanId =
  | 'faixa' | 'golpe' | 'rede' | 'palacio' | 'estaleiro' | 'antena' | 'frentes' | 'revolta'
  | 'ordem' | 'mao' | 'cerco' | 'caca' | 'vigilancia' | 'industria' | 'varredura' | 'ocupacao';
export interface PlanDef { id: PlanId; faction: Faction; name: string; text: string }
export const PLANS: PlanDef[] = [
  { id: 'faixa', faction: 'liga', name: 'Bandeira na Faixa', text: 'Controla 2 sistemas da Faixa Média.' },
  { id: 'golpe', faction: 'liga', name: 'Golpe de mão', text: 'Destrói 2 naves da Hegemonia nesta ronda.' },
  { id: 'rede', faction: 'liga', name: 'Rede de apoio', text: 'Tem 5 sistemas leais à Liga.' },
  { id: 'palacio', faction: 'liga', name: 'Fogo no palácio', text: 'Ganha uma missão no Anel Interior nesta ronda.' },
  { id: 'estaleiro', faction: 'liga', name: 'Estaleiros livres', text: 'Controla os 2 Estaleiros.' },
  { id: 'antena', faction: 'liga', name: 'Ouvidos no céu', text: 'Controla uma Antena.' },
  { id: 'frentes', faction: 'liga', name: 'Três frentes', text: 'Tem naves em 3 sistemas.' },
  { id: 'revolta', faction: 'liga', name: 'Revolta', text: 'Controla o Santuário.' },
  { id: 'ordem', faction: 'heg', name: 'Ordem no Interior', text: 'Controla os 4 sistemas do Anel Interior.' },
  { id: 'mao', faction: 'heg', name: 'Mão de ferro', text: 'Ganha uma Repressão nesta ronda.' },
  { id: 'cerco', faction: 'heg', name: 'Cerco à Orla', text: 'Tem naves num sistema da Orla.' },
  { id: 'caca', faction: 'heg', name: 'Caçada', text: 'Destrói 2 naves da Liga nesta ronda.' },
  { id: 'vigilancia', faction: 'heg', name: 'Vigilância', text: 'Controla uma Antena.' },
  { id: 'industria', faction: 'heg', name: 'Indústria', text: 'Controla os 2 Estaleiros.' },
  { id: 'varredura', faction: 'heg', name: 'Varredura', text: 'Ganha um Varrimento nesta ronda.' },
  { id: 'ocupacao', faction: 'heg', name: 'Ocupação', text: 'Tem naves num sistema leal à Liga.' },
];
export const PLAN_REWARD: Record<Faction, string> = { liga: '+1 Esperança', heg: 'Esperança −1 e 1 sonda' };
