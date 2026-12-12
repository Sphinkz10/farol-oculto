// Contrato comum aos três modos: pessoa → lugar → frota/fação → equipa vencedora.
// Usado igual pelo cliente (solo) e pelo servidor (salas). A versão das regras fica guardada na partida.
import { Faction, other, LEADERS } from '../data/regras';
import { GameState, Action, View, newGame, apply, viewFor, leadersOf , FugaCfg } from './game';
import { decide, Difficulty, PersonaId } from './bot';
import { MapKind, mapFor } from '../data/mapas';
import { CState, CAction, CView, newContracts, applyC, viewC, botC, TEAMS } from './contratos';

export type Mode = 'equipas' | 'guerra' | 'livre';
export const RULES_VERSION = '2026.12.08-v2';
export interface Seat { name: string; bot: boolean; team: string }
export interface Layout { id: string; label: string; teams: string[] } // uma entrada por lugar

export const MODES: Record<Mode, { name: string; line: string; win: string; layouts: Layout[] }> = {
  equipas: {
    name: 'Equipas', line: 'Liga contra Hegemonia. Os colegas dividem os líderes da fação.',
    win: 'A Liga ganha com 6 de Esperança ou se o Farol aguentar 6 rondas; a Hegemonia ganha se tomar o Farol.',
    layouts: [
      { id: '1x1', label: '1 contra 1', teams: ['liga', 'heg'] },
      { id: '2x1', label: '2 contra 1', teams: ['liga', 'liga', 'heg'] },
      { id: '2x2', label: '2 contra 2', teams: ['liga', 'liga', 'heg', 'heg'] },
      { id: '3x3', label: '3 contra 3', teams: ['liga', 'liga', 'liga', 'heg', 'heg', 'heg'] },
    ],
  },
  guerra: {
    name: 'Guerra de Fações', line: 'Três ou quatro fações disputam contratos; podem fazer tréguas.',
    win: 'Ganha a fação com mais pontos de entregas ao fim de 6 rondas.',
    layouts: [
      { id: '3x1', label: '3 fações', teams: ['liga', 'heg', 'cor'] },
      { id: '4x1', label: '4 fações', teams: ['liga', 'heg', 'cor', 'mer'] },
      { id: '3x2', label: '3 duplas', teams: ['liga', 'liga', 'heg', 'heg', 'cor', 'cor'] },
      { id: '4x2', label: '4 duplas', teams: ['liga', 'liga', 'heg', 'heg', 'cor', 'cor', 'mer', 'mer'] },
    ],
  },
  livre: {
    name: 'Cada um por si', line: 'Cada frota joga sozinha e entrega contratos para somar pontos.',
    win: 'Ganha quem tiver mais pontos ao fim de 6 rondas; desempate por entregas, naves e lugar.',
    layouts: [3, 4, 5, 6, 8].map(n => ({ id: `${n}`, label: `${n} frotas`, teams: Array.from({ length: n }, (_, i) => `s${i}`) })),
  },
};

export interface Match {
  mode: Mode; version: string; seed: number; seats: Seat[]; diff: Difficulty; persona?: PersonaId; exp?: boolean; map?: MapKind; mapSeed?: number | null;
  farol?: GameState; owners?: Record<string, number>; partial?: Record<number, Record<string, string>>;
  rotas?: CState;
}
export type MatchAction = Action | CAction;

export function teamLabel(m: { mode: Mode; seats: Seat[] }, team: string): string {
  if (m.mode === 'livre') return m.seats[Number(team.slice(1))]?.name ?? team;
  if (m.mode === 'guerra') return TEAMS[team].name;
  return team === 'liga' ? 'Liga Livre' : 'Hegemonia';
}

/** Divide os líderes de cada fação pelos seus lugares. Lugares bot numa fação com humanos entregam os líderes ao primeiro humano (capitão). */
function owners(seats: Seat[], roster?: Record<Faction, string[]>): Record<string, number> {
  const o: Record<string, number> = {};
  for (const f of ['liga', 'heg'] as Faction[]) {
    const idx = seats.map((s, i) => ({ s, i })).filter(x => x.s.team === f);
    const humans = idx.filter(x => !x.s.bot);
    leadersOf(f, roster && roster[f].length ? { roster } : undefined).forEach((l, k) => {
      const seat = idx[k % idx.length]; o[l.id] = seat.s.bot && humans.length ? humans[0].i : seat.i;
    });
  }
  return o;
}

export function createMatch(mode: Mode, seats: Seat[], seed: number, diff: Difficulty = 'veterano', opts: { exp?: boolean; map?: MapKind; mapSeed?: number | null; persona?: PersonaId; fuga?: FugaCfg; crew?: string[] } = {}): Match {
  const m: Match = { mode, version: RULES_VERSION, seed, seats, diff, ...(opts.persona && opts.persona !== 'estratega' ? { persona: opts.persona } : {}), exp: !!opts.exp && mode === 'equipas', map: opts.map ?? 'classico', mapSeed: opts.map === 'aleatorio' ? opts.mapSeed ?? null : null };
  const map = mapFor(m.map, seed, m.mapSeed);
  if (mode === 'equipas') { m.farol = newGame(seed, { exp: m.exp, map, fuga: opts.fuga, crew: opts.crew }); m.owners = owners(seats, m.farol.roster); m.partial = {}; }
  else m.rotas = newContracts(mode, seed, seats.map(s => s.team), seats.map(s => s.name), map);
  return normalizeBotOwners(m);
}

export const captainOf = (m: Match, f: string) => { const h = m.seats.findIndex(s => s.team === f && !s.bot); return h >= 0 ? h : m.seats.findIndex(s => s.team === f); };
const factionHumans = (m: Match, f: string) => m.seats.map((s, i) => ({ s, i })).filter(x => x.s.team === f && !x.s.bot).map(x => x.i);
const leadersOfSeat = (m: Match, seat: number) => LEADERS.filter(l => m.owners![l.id] === seat).map(l => l.id);

export function applyMatch(prev: Match, seat: number, a: MatchAction): Match {
  const m: Match = { ...prev };
  if (m.mode !== 'equipas') { m.rotas = applyC(m.rotas!, { ...(a as CAction), seat }); return m; }
  const s = m.farol!; const f = m.seats[seat].team as Faction; const act = a as Action;
  if ('faction' in act && act.faction !== f) throw new Error('Esse lugar não pertence a essa fação.');
  const mine = new Set(leadersOfSeat(m, seat));
  switch (act.type) {
    case 'draft': { const cap = captainOf(m, f); if (cap !== seat) throw new Error('Quem escolhe a tripulação é o capitão da fação.'); m.farol = apply(s, act); if (m.farol.phase !== 'draft') return normalizeBotOwners({ ...m, owners: owners(m.seats, m.farol.roster) }); return m; }
    case 'placeFarol': if (f !== 'liga') throw new Error('Só a Liga esconde o Farol.'); break;
    case 'activate': if (!mine.has(act.leader)) throw new Error('Esse líder é de outro comandante.'); break;
    case 'oppose': if (act.leader && !mine.has(act.leader)) throw new Error('Esse líder é de outro comandante.'); break;
    case 'reveal': if (!mine.has(s.orders[f][act.mission])) throw new Error('Essa missão é de outro comandante.'); break;
    case 'assign': {
      for (const lid of Object.values(act.orders)) if (!mine.has(lid)) throw new Error('Só podes atribuir os teus líderes.');
      const humans = factionHumans(m, f).length ? factionHumans(m, f) : [seat];
      m.partial = { ...m.partial, [seat]: act.orders };
      if (!humans.every(i => m.partial![i])) return m; // espera pelos colegas
      const merged: Record<string, string> = {};
      for (const i of humans) Object.assign(merged, m.partial![i]);
      for (const i of humans) delete m.partial![i];
      m.farol = apply(s, { ...act, orders: merged });
      return m;
    }
  }
  m.farol = apply(s, act);
  return m;
}

export type SeatView =
  | { mode: 'equipas'; seat: number; team: string; seats: Seat[]; myLeaders: string[]; waitingMates: number[]; submitted: boolean; v: View; version: string; captain: boolean }
  | { mode: 'guerra' | 'livre'; seat: number; team: string; seats: Seat[]; v: CView; version: string };

export function viewMatch(m: Match, seat: number): SeatView {
  const team = m.seats[seat].team;
  if (m.mode === 'equipas') {
    const humans = factionHumans(m, team);
    return { mode: 'equipas', seat, team, seats: m.seats, myLeaders: leadersOfSeat(m, seat), version: m.version, captain: captainOf(m, team) === seat,
      waitingMates: humans.filter(i => !m.partial?.[i]), submitted: !!m.partial?.[seat], v: viewFor(m.farol!, team as Faction) };
  }
  return { mode: m.mode, seat, team, seats: m.seats, v: viewC(m.rotas!, seat), version: m.version };
}

/** Este lugar tem de jogar agora? Serve para a lista de partidas e para os avisos. */
export function awaiting(m: Match, seat: number): boolean {
  if (winnerOf(m) || m.seats[seat]?.bot) return false;
  return awaitingView(viewMatch(m, seat));
}
export function awaitingView(sv: SeatView): boolean {
  if (sv.v.winner) return false;
  const seat = sv.seat;
  if (sv.mode !== 'equipas') return !sv.v.winner && !sv.v.submitted.includes(seat);
  const v = sv.v; const f = sv.team as Faction;
  switch (v.phase) {
    case 'draft': return sv.captain && !v.roster[f].length;
    case 'farol': return f === 'liga' && sv.captain;
    case 'assign': return !sv.submitted && !v.sealed[f] && sv.myLeaders.length > 0;
    case 'oppose': return !!v.pending && v.pending.faction !== f;
    case 'command': return v.turn === f && !v.passed[f];
    default: return false;
  }
}

/** Próxima jogada de um lugar bot, ou null. Para fações sem humanos o bot joga a fação inteira. */
export function botStep(m: Match): { seat: number; action: MatchAction } | null {
  if (m.mode !== 'equipas') {
    for (let i = 0; i < m.seats.length; i++) if (m.seats[i].bot) { const a = botC(viewC(m.rotas!, i)); if (a) return { seat: i, action: a }; }
    return null;
  }
  for (const f of ['liga', 'heg'] as Faction[]) {
    if (factionHumans(m, f).length) continue;
    const seat = m.seats.findIndex(s => s.team === f);
    const a = decide(viewFor(m.farol!, f), m.seed ^ 0x5eed, m.diff, m.persona);
    if (a) return { seat, action: a.type === 'assign' ? a : a };
  }
  return null;
}
/** Todos os líderes de uma fação de bots pertencem ao primeiro lugar dela para efeitos de validação. */
export function normalizeBotOwners(m: Match): Match {
  if (m.mode !== 'equipas') return m;
  const o = { ...m.owners! };
  for (const f of ['liga', 'heg'] as Faction[]) if (!factionHumans(m, f).length) { const first = m.seats.findIndex(s => s.team === f); for (const l of leadersOf(f, m.farol!)) o[l.id] = first; }
  return { ...m, owners: o };
}

export function winnerOf(m: Match): string | null { return m.mode === 'equipas' ? m.farol!.winner : m.rotas!.winner; }
export function isMyTurn(sv: SeatView): boolean {
  if (sv.mode === 'equipas') {
    const v = sv.v; if (v.winner) return false;
    if (v.phase === 'draft') return sv.captain && !v.roster[sv.team as Faction].length;
    if (v.phase === 'farol') return sv.team === 'liga';
    if (v.phase === 'assign') return !v.sealed[sv.team as Faction] && !sv.submitted;
    if (v.phase === 'oppose') return !!v.pending && v.pending.faction !== sv.team;
    return v.turn === sv.team && !v.passed[sv.team as Faction];
  }
  return !sv.v.winner && !sv.v.myOrder;
}
export { other };
