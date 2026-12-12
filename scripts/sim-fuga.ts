// Simula fugas completas com bots dos dois lados: taxa de vitória, partidas, casco final.
import { newRun, jump, reachable, finishBattle, takeReward, choose, leave, buy, yard, Run, node, PRICE, recruitable } from '../src/fuga/run';
import { ENC } from '../src/fuga/encontros';
import { applyMatch, botStep, winnerOf } from '../src/engine/modes';
import { viewFor, apply } from '../src/engine/game';
import { decide } from '../src/engine/bot';
import { cardMove } from '../src/fuga/botliga';
const N = Number(process.argv[2] ?? 200); const fresh = { name: 'Idris Kael', rank: 0, habits: { orla: 0, saltos: 0, truques: 0 }, counters: [], scars: [], defeats: 0, wins: 0 };
let wins = 0, battles = 0, bwins = 0, casco = 0, endLayer = 0, cards = 0, ms = 0; const byKind: Record<string, [number, number]> = {};
for (let i = 0; i < N; i++) {
  let r: Run = newRun(1000 + i, structuredClone(fresh) as any);
  for (let k = 0; k < 60 && r.stage.k !== 'end'; k++) {
    const st = r.stage;
    if (st.k === 'map') { const opts = reachable(r); r = jump(r, opts[(i + k) % opts.length]); continue; }
    if (st.k === 'battle') {
      let m = st.match; const t0 = Date.now();
      for (let s = 0; s < 4000 && !winnerOf(m); s++) {
        const v = viewFor(m.farol!, 'liga');
        const cm = process.env.NOCARDS ? null : cardMove(v); if (cm) { m = applyMatch(m, 0, { type: 'card', faction: 'liga', card: cm.card, target: cm.target ?? null }); cards++; continue; }
        const bs = botStep(m);
        if (bs) { m = applyMatch(m, bs.seat, bs.action); continue; }
        const a = decide(v, m.seed ^ 0xabc, 'veterano'); if (!a) break; m = applyMatch(m, 0, a as any);
      }
      ms += Date.now() - t0;
      const kind = node(r, st.node).kind; byKind[kind] ??= [0, 0]; byKind[kind][1]++; if (winnerOf(m) === 'liga') { byKind[kind][0]++; bwins++; }
      battles++; r = finishBattle(r, m); continue;
    }
    if (st.k === 'reward') { r = takeReward(r, st.picks[0] ?? null); continue; }
    if (st.k === 'event') { if (st.result) { r = leave(r); continue; } const e = ENC[st.ev]; const idx = e.choices.findIndex(c => !c.need || c.need(r)); r = choose(r, idx); continue; }
    if (st.k === 'shop') { try { if (r.casco <= 6 && r.cred >= PRICE.repair) r = buy(r, { repair: true }); else if (recruitable(r).length && r.cred >= PRICE.recruit) r = buy(r, { recruit: recruitable(r)[0] }); } catch { /* */ } r = leave(r); continue; }
    if (st.k === 'yard') { r = r.casco < 7 ? yard(r, { repair: true }) : yard(r, { upgrade: r.deck.find(c => c === 'saltar') ?? r.deck.find(c => !c.endsWith('+')) }); r = leave(r); continue; }
  }
  if (r.stage.k === 'end' && r.stage.won) wins++;
  casco += Math.max(0, r.casco); endLayer += r.at ? node(r, r.at).layer : 0;
}
console.log(`fugas ${N} · vitória ${(100 * wins / N).toFixed(0)}% · partidas/fuga ${(battles / N).toFixed(1)} · vitórias em partidas ${(100 * bwins / battles).toFixed(0)}% · casco final ${(casco / N).toFixed(1)} · camada média ${(endLayer / N).toFixed(2)} · cartas/partida ${(cards / battles).toFixed(1)} · ${(ms / battles).toFixed(0)} ms/partida`);
for (const [k, [w, n]] of Object.entries(byKind)) console.log(' ', k.padEnd(11), `${w}/${n}`, `${(100 * w / n).toFixed(0)}%`);
void apply;
