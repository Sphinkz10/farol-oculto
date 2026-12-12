// Bot simples que joga as cartas da Liga. Serve para equilibrar a Fuga em simulação.
import type { View } from '../engine/game';
import { cardCost, cardTargets } from '../engine/game';
import { cardOf } from '../data/cartas';
import { topo } from '../data/mapas';

export function cardMove(v: View): { card: string; target?: string } | null {
  const F = v.fuga; if (!F?.hand?.length || !v.farol || v.winner) return null;
  if (!(v.phase === 'assign' || (v.phase === 'command' && v.turn === 'liga'))) return null;
  const t = topo(v); const far = v.farol; const energy = F.energy ?? 0;
  const cfg = { maxRounds: F.maxRounds, objective: F.objective, deck: [], energyMax: 3, draw: 4, counters: F.counters, rank: F.rank, moral: F.moral };
  const can = (id: string) => cardCost(cfg, id) <= energy;
  const q = { ...v, fuga: undefined } as any;
  const targets = (id: string) => cardTargets(q, id);
  const hegNear = (x: string) => [x, ...t.adj[x]].reduce((a, y) => a + v.ships[y].heg, 0);
  const danger = v.farolRevealed || hegNear(far) > v.ships[far].liga;
  const has = (id: string) => F.hand!.find(h => h.replace(/\+$/, '') === id && can(h));
  const go = (id: string, target?: string) => { const h = has(id); return h ? { card: h, target } : null; };
  if (has('vigia')) return go('vigia');
  // fugir para a saída ou do perigo
  for (const id of ['salto-emergencia', 'saltar']) if (has(id)) {
    const ts = targets(id); if (!ts.length) continue;
    if (F.objective === 'saida' && F.exit) { const best = ts.filter(x => t.dist[x][F.exit!] < t.dist[far][F.exit!]).sort((a, b) => hegNear(a) - hegNear(b))[0]; if (best) return go(id, best); }
    else if (danger) { const best = [...ts].sort((a, b) => hegNear(a) - hegNear(b))[0]; if (best && hegNear(best) < hegNear(far)) return go(id, best); }
  }
  if (danger) for (const id of ['emboscada', 'casco-soldado', 'reforcos', 'frota-escondida']) if (has(id) && !(id === 'emboscada' && (F.ambush ?? 0) > 0)) return go(id, id === 'frota-escondida' ? far : undefined);
  if (has('sabotar')) { const ts = targets('sabotar'); if (ts.length) return go('sabotar', ts.sort((a, b) => t.dist[a][far] - t.dist[b][far])[0]); }
  if (has('falso-farol') && !F.echo) { const ts = targets('falso-farol').filter(x => t.sys[x].region !== t.sys[far].region); if (ts.length) return go('falso-farol', ts[Math.floor(ts.length / 2)]); }
  if (has('eclipse')) return go('eclipse');
  if (has('radio-pirata') && t.adj[far].some(x => v.loyalty[x] === 'liga')) return go('radio-pirata');
  if (has('aliciar')) { const ts = targets('aliciar'); if (ts.length) return go('aliciar', ts.sort((a, b) => t.dist[a][far] - t.dist[b][far])[0]); }
  if (has('casco-soldado')) return go('casco-soldado');
  if (has('reforcos') && energy >= 2) return go('reforcos');
  if (has('ruido') && v.phase === 'assign') return go('ruido');
  void cardOf;
  return null;
}
