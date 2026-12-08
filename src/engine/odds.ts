// Probabilidades exatas para as ajudas: missões (4–6 em d6) e combates (5–6 em d6, até 3 rondas).
import { RULES } from '../data/regras';

function binom(n: number, p: number): number[] {
  const out = [1]; for (let i = 0; i < n; i++) { const nx = new Array(out.length + 1).fill(0); out.forEach((q, k) => { nx[k] += q * (1 - p); nx[k + 1] += q * p; }); out.splice(0, out.length, ...nx); }
  return out;
}
const pMission = (7 - RULES.missionHit) / 6, pCombat = (7 - RULES.combatHit) / 6;
/** Hipótese de uma missão ter sucesso: sem oposição precisa de 1 sucesso; com oposição, de mais sucessos do que o rival. */
export function missionOdds(att: number, opp = 0): number {
  const a = binom(att, pMission);
  if (!opp) return 1 - a[0];
  const d = binom(opp, pMission); let s = 0;
  a.forEach((pa, i) => d.forEach((pd, j) => { if (i > j) s += pa * pd; }));
  return s;
}
/** Hipótese de o atacante ficar sozinho no sistema. bonusA/bonusD: dados extra (Comando, escudo, Fortaleza). */
export function combatOdds(att: number, def: number, bonusA = 0, bonusD = 0): number {
  let dist = new Map<string, number>([[`${att},${def}`, 1]]);
  for (let r = 0; r < RULES.maxCombatRounds; r++) {
    const next = new Map<string, number>();
    for (const [k, p] of dist) {
      const [a, d] = k.split(',').map(Number);
      if (a === 0 || d === 0) { next.set(k, (next.get(k) ?? 0) + p); continue; }
      const ha = binom(Math.min(RULES.maxShipDice, a) + bonusA, pCombat), hd = binom(Math.min(RULES.maxShipDice, d) + bonusD, pCombat);
      ha.forEach((pa, i) => hd.forEach((pd, j) => { const key = `${Math.max(0, a - j)},${Math.max(0, d - i)}`; next.set(key, (next.get(key) ?? 0) + p * pa * pd); }));
    }
    dist = next;
  }
  let win = 0; for (const [k, p] of dist) { const [a, d] = k.split(',').map(Number); if (a > 0 && d === 0) win += p; }
  return win;
}
export const pct = (x: number) => `${Math.round(x * 100)} %`;
