import { ORIGIN } from './origin';
// Galáxias guardadas neste aparelho (só a semente; o mapa volta a ser gerado igual).
const K = 'farol-galaxias';
export interface Saved { seed: number; at: number }
export function savedGalaxies(): Saved[] { try { const v = JSON.parse(localStorage.getItem(K) ?? '[]'); return Array.isArray(v) ? v.filter(x => typeof x?.seed === 'number') : []; } catch { return []; } }
export function isSaved(seed: number) { return savedGalaxies().some(g => g.seed === seed); }
export function toggleGalaxy(seed: number): boolean {
  const all = savedGalaxies(); const has = all.some(g => g.seed === seed);
  const next = has ? all.filter(g => g.seed !== seed) : [{ seed, at: Date.now() }, ...all].slice(0, 12);
  try { localStorage.setItem(K, JSON.stringify(next)); } catch { /* */ }
  return !has;
}
export const galaxyLink = (code: string) => `${ORIGIN}/?galaxia=${code}`;
