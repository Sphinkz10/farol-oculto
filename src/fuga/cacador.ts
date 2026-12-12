// O Caçador: um comandante fixo da Hegemonia que aprende os hábitos do jogador entre partidas.
export type Habit = 'orla' | 'saltos' | 'truques';
export interface Counter { id: string; habit: Habit; name: string; text: string; line: string }

export const COUNTERS: Counter[] = [
  { id: 'olhos-orla', habit: 'orla', name: 'Olhos na Orla', text: 'As sondas dele procuram primeiro na Orla.', line: 'Gostas das pontas da galáxia, comandante. As minhas sondas também.' },
  { id: 'rasto-quente', habit: 'saltos', name: 'Rasto Quente', text: 'Cada Saltar mostra-lhe o sistema exato de onde o Farol saiu.', line: 'Saltas sempre que te aperto. Já sei ler o calor que deixas.' },
  { id: 'contra-espionagem', habit: 'truques', name: 'Contra-Espionagem', text: 'Anula o primeiro Truque que jogas em cada ronda.', line: 'Ecos, ruído, rotas falsas. Conheço o teu repertório.' },
];
export const COUNTER: Record<string, Counter> = Object.fromEntries(COUNTERS.map(c => [c.id, c]));
export const HABIT_LIMIT = 3;
export const RANKS = ['Tenente', 'Capitão', 'Comodoro', 'Almirante'];

export interface Hunter { name: string; rank: number; habits: Record<Habit, number>; counters: string[]; scars: string[]; defeats: number; wins: number }
export const HUNTER_NAME = 'Idris Kael';
export const HUNTER_LINES = {
  intro: 'A Hegemonia mandou-me buscar o teu Farol. Não costumo voltar de mãos vazias.',
  elite: 'Mais um salto, comandante. Cada um ensina-me alguma coisa sobre ti.',
  boss: 'O Portal de Vau está fechado. Daqui não sais.',
  rankUp: 'Obrigado pela promoção, comandante.',
  scar: 'Isto não fica assim.',
  defeated: 'Desta vez escapaste. A galáxia é pequena.',
};

const K = 'farol-cacador';
export function loadHunter(): Hunter {
  try { const h = JSON.parse(localStorage.getItem(K) ?? 'null'); if (h?.habits) return h; } catch { /* */ }
  return { name: HUNTER_NAME, rank: 0, habits: { orla: 0, saltos: 0, truques: 0 }, counters: [], scars: [], defeats: 0, wins: 0 };
}
export function saveHunter(h: Hunter) { try { localStorage.setItem(K, JSON.stringify(h)); } catch { /* */ } }

/** Junta hábitos de uma partida. Devolve as contra-medidas novas que o Caçador aprendeu. */
export function learn(h: Hunter, add: Partial<Record<Habit, number>>): Counter[] {
  const fresh: Counter[] = [];
  for (const [k, n] of Object.entries(add) as [Habit, number][]) {
    h.habits[k] = (h.habits[k] ?? 0) + n;
    const c = COUNTERS.find(x => x.habit === k)!;
    if (h.habits[k] >= HABIT_LIMIT && !h.counters.includes(c.id)) { h.counters.push(c.id); fresh.push(c); }
  }
  return fresh;
}
