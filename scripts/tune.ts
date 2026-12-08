import { RULES } from '../src/data/regras';
import * as D from '../src/data/regras';
import { playOut } from './sim';
const base = { hopeToWin: 5, sabotageHope: 1, probesPerRound: 1, endWinner: 'heg', hegBuildBonus: 0, farolShield: 2, maxRounds: 6 };
const combos: any[] = JSON.parse(process.argv[2]);
for (const c of combos) {
  Object.assign(RULES, base, c);
  let l = 0, far = 0, rounds = 0, hope = 0; const N = Number(process.argv[3] ?? 300);
  for (let i = 1; i <= N; i++) { const s = playOut(i + 1000); if (s.winner === 'liga') l++; if (s.winReason.includes('tomou')) far++; rounds += s.round; hope += s.hope; }
  console.log(JSON.stringify(c), 'liga%', (l / N * 100).toFixed(1), 'farolTomado%', (far / N * 100).toFixed(1), 'rondas', (rounds / N).toFixed(2), 'esp', (hope/N).toFixed(2));
}
