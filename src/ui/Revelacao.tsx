// Revelação no fim da partida: onde estava o Farol, o que a Hegemonia sabia e o que cada lado escondia, ronda a ronda.
import React, { useMemo, useState } from 'react';
import { View, GameEvent } from '../engine/game';
import { Faction, RULES } from '../data/regras';
import { PLAN } from '../engine/planos';
import { GalaxyMap } from './Map';
import { M } from './mapctx';
import { I } from './icons';

const SIDE: Record<string, string> = { liga: 'Liga', heg: 'Hegemonia' };
const KEEP = new Set(['farol', 'mover', 'efeito', 'sinal', 'sonda', 'revelar', 'tentativa', 'combate', 'revelar-farol', 'plano', 'poder', 'tempestade', 'selar', 'draft', 'chegada']);

export function Revelacao({ view, me, onClose }: { view: View; me: Faction; onClose: () => void }) {
  const r = view.reveal!;
  const rounds = Math.max(1, view.round);
  const [round, setRound] = useState(rounds);
  const T = M();
  // juntar eventos iguais vistos pelos dois lados; marcar os que só um lado viu
  const events = useMemo(() => {
    const out: (GameEvent & { only?: string })[] = [];
    for (const e of r.log) {
      if (!KEEP.has(e.kind) || e.round !== round) continue;
      out.push({ ...e, only: e.vis === 'all' ? undefined : e.vis });
    }
    return out;
  }, [round]);
  const shown = { ...view, farol: r.farol, farolRevealed: true };
  const probed = new Set(r.probes);
  const lastSignal = [...r.signals].reverse().find(i => i.round <= round)?.region ?? null;
  return (
    <section className="scr reveal">
      <div className="bar"><button className="icon-btn" onClick={onClose} aria-label="Voltar">{I.back}</button><h2>Revelação</h2><span /></div>
      <div className="plate stripe reveal-head">
        <span className="led" /><div><b>O Farol estava em {r.farol ? T.sys[r.farol].name : '—'}</b><span>{probed.size} sistemas sondados · {r.sweeps.length} varrimento{r.sweeps.length === 1 ? '' : 's'} · {view.winReason}</span></div>
      </div>
      <div className="board" style={{ flex: '0 0 34%' }}>
        <GalaxyMap view={shown as View} selected={r.farol} onSelect={() => {}} eliminated={probed} signalRegion={lastSignal} interactive={false} />
      </div>
      <div className="tabs4" style={{ gridTemplateColumns: `repeat(${rounds}, 1fr)` }} role="group" aria-label="Ronda">
        {Array.from({ length: rounds }, (_, i) => <button key={i} aria-pressed={round === i + 1} onClick={() => setRound(i + 1)}>R{i + 1}</button>)}
      </div>
      <div className="reveal-list">
        {events.length === 0 && <p className="lead-in">Nada de especial nesta ronda.</p>}
        {events.map(e => (
          <div key={e.seq} className={`it ${e.faction ?? ''}`}>
            <span className="k">{e.only ? `Só a ${SIDE[e.only]} viu` : e.faction ? SIDE[e.faction] : 'Galáxia'}</span>
            <span>{e.text}</span>
          </div>
        ))}
        <p className="sec-t" style={{ marginTop: 12 }}>Planos secretos</p>
        {(['liga', 'heg'] as Faction[]).map(f => (
          <div key={f} className={`it ${f}`}>
            <span className="k">{SIDE[f]}{f === me ? ' (tu)' : ''}</span>
            <span>{view.plansDone[f].length ? <>Cumpriu: {view.plansDone[f].map(id => PLAN[id].name).join(', ')}. </> : 'Não cumpriu nenhum. '}{r.plans[f].length ? <>Ficaram por cumprir: {r.plans[f].map(id => PLAN[id].name).join(', ')}.</> : null}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
export const roundsOf = () => RULES.maxRounds;
