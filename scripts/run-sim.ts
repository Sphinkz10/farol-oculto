import { playOut } from './sim';
const N = Number(process.argv[2] ?? 400);
const res = { liga: 0, heg: 0, farol: 0, cerco: 0, rounds: 0, hope: 0 };
for (let i = 1; i <= N; i++) {
  const s = playOut(i);
  res[s.winner!]++; res.rounds += s.round; res.hope += s.hope;
  if (s.winReason.includes('tomou')) res.farol++; if (s.winReason.includes('resistiu')) res.cerco++;
}
console.log(JSON.stringify({ N, ligaPct: (res.liga / N * 100).toFixed(1), hegPct: (res.heg / N * 100).toFixed(1), farolTomado: res.farol, sobrevivencia: res.cerco, rondasMedia: (res.rounds / N).toFixed(2), esperancaMedia: (res.hope / N).toFixed(2) }));

