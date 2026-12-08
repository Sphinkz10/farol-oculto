// Equilíbrio por mapa: bots contra bots, com e sem a expansão. Uso: npx vite-node scripts/sim-mapas.ts [N]
import { createMatch, applyMatch, botStep, winnerOf } from '../src/engine/modes';
import { MapKind } from '../src/data/mapas';
const N = Number(process.argv[2] ?? 300); const out: Record<string, string> = {};
for (const map of ['classico', 'nebulosa', 'aleatorio'] as MapKind[]) for (const exp of [false, true]) {
  let liga = 0, rounds = 0;
  for (let i = 1; i <= N; i++) {
    let m = createMatch('equipas', [{ name: 'a', bot: true, team: 'liga' }, { name: 'b', bot: true, team: 'heg' }], i * 31 + 7, 'veterano', { exp, map });
    for (let k = 0; k < 3000 && !winnerOf(m); k++) { const st = botStep(m)!; m = applyMatch(m, st.seat, st.action); }
    if (m.farol!.winner === 'liga') liga++; rounds += m.farol!.round;
  }
  out[`${map}${exp ? '+exp' : ''}`] = `Liga ${(liga / N * 100).toFixed(1)} % · ${(rounds / N).toFixed(1)} rondas`;
}
console.log(out);
