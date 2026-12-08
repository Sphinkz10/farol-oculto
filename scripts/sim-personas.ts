// Mede a taxa de vitória de cada estilo de rival (bot contra bot, ambos veteranos).
import { createMatch, botStep, applyMatch } from '../src/engine/modes';
import { PERSONAS, PersonaId } from '../src/engine/bot';
const N = Number(process.argv[2] ?? 150);
for (const pid of Object.keys(PERSONAS) as PersonaId[]) {
  let liga = 0, rounds = 0;
  for (let i = 0; i < N; i++) {
    let m = createMatch('equipas', [{ name: 'a', bot: true, team: 'liga' }, { name: 'b', bot: true, team: 'heg' }], 9000 + i, 'veterano', { map: 'aleatorio', persona: pid });
    for (let k = 0; k < 2000 && !m.farol!.winner; k++) { const st = botStep(m); if (!st) break; m = applyMatch(m, st.seat, st.action); }
    if (m.farol!.winner === 'liga') liga++; rounds += m.farol!.round;
  }
  console.log(pid.padEnd(10), 'Liga', (100 * liga / N).toFixed(0) + '%', 'rondas', (rounds / N).toFixed(2));
}
