import { createMatch, applyMatch, botStep, winnerOf } from '../src/engine/modes';
const N = Number(process.argv[2] ?? 300); let liga = 0, rounds = 0; const picks: Record<string, number> = {};
for (let i = 1; i <= N; i++) {
  let m = createMatch('equipas', [{ name: 'a', bot: true, team: 'liga' }, { name: 'b', bot: true, team: 'heg' }], i * 31, 'veterano', { exp: true });
  for (let k = 0; k < 3000 && !winnerOf(m); k++) { const st = botStep(m)!; m = applyMatch(m, st.seat, st.action); }
  if (m.farol!.winner === 'liga') liga++; rounds += m.farol!.round;
  for (const id of [...m.farol!.roster.liga, ...m.farol!.roster.heg]) picks[id] = (picks[id] ?? 0) + 1;
}
console.log(JSON.stringify({ N, ligaPct: (liga / N * 100).toFixed(1), rondas: (rounds / N).toFixed(2), picks }));
