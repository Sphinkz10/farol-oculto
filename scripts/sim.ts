import { newGame, apply, viewFor, GameState } from '../src/engine/game';
import { decide, Difficulty } from '../src/engine/bot';
import { Faction } from '../src/data/regras';

export function playOut(seed: number, dl: Difficulty = 'veterano', dh: Difficulty = 'veterano'): GameState {
  let s = newGame(seed);
  for (let i = 0; i < 2000 && !s.winner; i++) {
    let moved = false;
    for (const f of ['liga', 'heg'] as Faction[]) {
      const a = decide(viewFor(s, f), seed * 7 + (f === 'liga' ? 1 : 2), f === 'liga' ? dl : dh);
      if (a) { s = apply(s, a); moved = true; break; }
    }
    if (!moved) throw new Error('Bloqueado na fase ' + s.phase + ' vez ' + s.turn);
  }
  return s;
}
