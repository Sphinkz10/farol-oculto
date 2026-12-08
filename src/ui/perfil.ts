// Perfil local do jogador: experiência, patente, feitos e títulos. Fica só neste aparelho.
import type { SeatView } from '../engine/modes';

export interface Profile {
  xp: number; games: number; online: number;
  wins: { liga: number; heg: number; rotas: number };
  hopeWins: number; fastFinds: number; plans: number; nebulaWins: number; expWins: number;
  galaxies: string[]; recorded: string[]; claimed: string[]; title: string | null;
}
const K = 'farol-perfil';
const blank = (): Profile => ({ xp: 0, games: 0, online: 0, wins: { liga: 0, heg: 0, rotas: 0 }, hopeWins: 0, fastFinds: 0, plans: 0, nebulaWins: 0, expWins: 0, galaxies: [], recorded: [], claimed: [], title: null });
export function loadProfile(): Profile { try { return { ...blank(), ...JSON.parse(localStorage.getItem(K) ?? '{}') }; } catch { return blank(); } }
function save(p: Profile) { try { localStorage.setItem(K, JSON.stringify(p)); } catch { /* */ } }

// ---------- patentes ----------
const RANKS = ['Recruta', 'Cadete', 'Alferes', 'Tenente', 'Comandante', 'Capitão de fragata', 'Capitão de frota', 'Comodoro', 'Almirante', 'Lenda da Orla'];
/** Cada nível pede um pouco mais: 200, 300, 400… de experiência. */
export function levelOf(xp: number) {
  let lvl = 1, need = 200, left = xp;
  while (left >= need && lvl < RANKS.length) { left -= need; lvl++; need += 100; }
  return { level: lvl, rank: RANKS[lvl - 1], into: left, need: lvl >= RANKS.length ? left || 1 : need };
}

// ---------- feitos ----------
export interface Feat { id: string; name: string; text: string; icon: string; tier: 'bronze' | 'prata' | 'oiro'; group: 'liga' | 'heg' | 'mapas' | 'geral'; goal: number; have: (p: Profile) => number; title: string }
export const FEATS: Feat[] = [
  { id: 'primeira', name: 'Primeira travessia', text: 'Termina uma partida.', icon: 'ship', tier: 'bronze', group: 'geral', goal: 1, have: p => p.games, title: 'Faroleiro' },
  { id: 'luz', name: 'Luz que não se apaga', text: 'Ganha 10 partidas como Liga.', icon: 'flame', tier: 'oiro', group: 'liga', goal: 10, have: p => p.wins.liga, title: 'Guardião' },
  { id: 'voz', name: 'Acende a Orla', text: 'Ganha como Liga por Esperança.', icon: 'horn', tier: 'prata', group: 'liga', goal: 1, have: p => p.hopeWins, title: 'Voz da Liga' },
  { id: 'olho', name: 'Olho da Hegemonia', text: 'Toma o Farol antes da ronda 4.', icon: 'eye', tier: 'prata', group: 'heg', goal: 1, have: p => p.fastFinds, title: 'Caçador' },
  { id: 'cerco', name: 'Cerco fechado', text: 'Ganha 5 partidas como Hegemonia.', icon: 'radar', tier: 'oiro', group: 'heg', goal: 5, have: p => p.wins.heg, title: 'Inquisidor' },
  { id: 'planos', name: 'Mestre de planos', text: 'Cumpre 20 planos secretos.', icon: 'key', tier: 'prata', group: 'geral', goal: 20, have: p => p.plans, title: 'Estratega' },
  { id: 'cartografo', name: 'Cartógrafo', text: 'Joga 5 Galáxias novas diferentes.', icon: 'star', tier: 'bronze', group: 'mapas', goal: 5, have: p => p.galaxies.length, title: 'Cartógrafo' },
  { id: 'tempestade', name: 'Através da tempestade', text: 'Ganha na Nebulosa Partida.', icon: 'dish', tier: 'prata', group: 'mapas', goal: 1, have: p => p.nebulaWins, title: 'Piloto de tempestade' },
  { id: 'sangue', name: 'Sangue novo', text: 'Ganha com a expansão Sangue Novo.', icon: 'crew', tier: 'bronze', group: 'geral', goal: 1, have: p => p.expWins, title: 'Recrutador' },
  { id: 'tripulacao', name: 'Tripulação', text: 'Termina 3 partidas online.', icon: 'crew', tier: 'bronze', group: 'geral', goal: 3, have: p => p.online, title: 'Camarada' },
  { id: 'contratos', name: 'Contratos cumpridos', text: 'Ganha uma partida de Rotas de Contrato.', icon: 'hammer', tier: 'bronze', group: 'mapas', goal: 1, have: p => p.wins.rotas, title: 'Mercador' },
];
export const featDone = (p: Profile, f: Feat) => f.have(p) >= f.goal;
export const toClaim = (p: Profile) => FEATS.filter(f => featDone(p, f) && !p.claimed.includes(f.id));
export function claim(id: string): Profile { const p = loadProfile(); if (!p.claimed.includes(id)) { p.claimed.push(id); p.xp += 100; if (!p.title) p.title = FEATS.find(f => f.id === id)!.title; } save(p); return p; }
export function setTitle(t: string | null): Profile { const p = loadProfile(); p.title = t; save(p); return p; }

/** Regista o fim de uma partida (uma vez por chave). Devolve os feitos que ficaram prontos a recolher. */
export function recordGame(sv: SeatView, key: string, opts: { online?: boolean; coach?: boolean } = {}): { xp: number; feats: Feat[] } | null {
  const p = loadProfile(); if (p.recorded.includes(key)) return null;
  const before = new Set(toClaim(p).map(f => f.id));
  p.recorded = [...p.recorded.slice(-60), key]; p.games++; if (opts.online) p.online++;
  let xp = 40;
  if (sv.mode === 'equipas') {
    const v = sv.v; const me = sv.team as 'liga' | 'heg'; const won = v.winner === me;
    const mine = v.plansDone?.[me]?.length ?? 0; p.plans += mine; xp += mine * 15;
    if (v.map?.kind === 'aleatorio' && !p.galaxies.includes(v.map.id)) p.galaxies = [...p.galaxies, v.map.id].slice(-50);
    if (won) {
      xp += 60; p.wins[me]++;
      if (me === 'liga' && v.hope >= v.hopeGoal) p.hopeWins++;
      if (me === 'heg' && v.round < 4) p.fastFinds++;
      if (v.map?.kind === 'nebulosa') p.nebulaWins++;
      if (v.exp) p.expWins++;
    }
  } else if (sv.v.winner === sv.team) { xp += 60; p.wins.rotas++; }
  if (opts.coach) xp = Math.max(xp, 80);
  p.xp += xp; save(p);
  return { xp, feats: toClaim(p).filter(f => !before.has(f.id)) };
}
