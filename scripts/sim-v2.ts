// Diagnóstico das regras v2: como se ganha, que planos se cumprem. Uso: npx vite-node scripts/sim-v2.ts [N] [mapa] [exp]
import { createMatch, applyMatch, botStep, winnerOf } from '../src/engine/modes';
import { MapKind } from '../src/data/mapas';
const N = Number(process.argv[2] ?? 200); const map = (process.argv[3] ?? 'classico') as MapKind; const exp = process.argv[4] === 'exp';
let liga = 0; const why: Record<string, number> = {}; const done: Record<string, number> = {}; let pl = 0, ph = 0, rounds = 0;
for (let i = 1; i <= N; i++) {
  let m = createMatch('equipas', [{ name: 'a', bot: true, team: 'liga' }, { name: 'b', bot: true, team: 'heg' }], i * 53 + 11, 'veterano', { exp, map });
  for (let k = 0; k < 3000 && !winnerOf(m); k++) { const st = botStep(m)!; m = applyMatch(m, st.seat, st.action); }
  const g = m.farol!; if (g.winner === 'liga') liga++; rounds += g.round;
  const w = g.winner + ':' + (g.winReason.includes('esperança') ? 'esperança' : g.winReason.includes('resistiu') ? 'fim' : 'farol'); why[w] = (why[w] ?? 0) + 1;
  for (const id of [...g.plansDone!.liga, ...g.plansDone!.heg]) done[id] = (done[id] ?? 0) + 1;
  pl += g.plansDone!.liga.length; ph += g.plansDone!.heg.length;
}
console.log(JSON.stringify({ map, exp, liga: (liga / N * 100).toFixed(1), rondas: (rounds / N).toFixed(1), why, planosLiga: (pl / N).toFixed(2), planosHeg: (ph / N).toFixed(2), done }));
