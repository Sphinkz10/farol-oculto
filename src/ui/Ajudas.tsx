import { topo } from '../data/mapas';
// Ajudas da v2: meta sempre à vista, planos secretos, poderes dos planetas, sugestões e probabilidades.
import React from 'react';
import { Faction, RULES, TRAITS, TraitId, traitOf, PLAN_REWARD, other } from '../data/regras';
import { View, Action, LEAD, MIS, leadersOf } from '../engine/game';
import { PLAN, planProgress } from '../engine/planos';
import { belief } from '../engine/bot';
import { missionOdds, combatOdds, pct } from '../engine/odds';
import { M } from './mapctx';
import { Sheet } from './kit';

// ---------- poderes ----------
export function TraitGlyph({ t, size = 14 }: { t: TraitId; size?: number }) {
  const p: Record<TraitId, React.ReactNode> = {
    estaleiro: <path d="M3 11 L8 6 M6 4 L10 8 L12 6 L8 2 Z" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
    antena: <><path d="M3 4 A6 6 0 0 0 10 11" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /><path d="M6.5 7.5 L10 4 M9 13 L5 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="10.5" cy="3.5" r="1.4" fill="currentColor" /></>,
    fortaleza: <path d="M7 1.5 L12 3.5 V7 C12 10 9.5 12 7 13 C4.5 12 2 10 2 7 V3.5 Z" fill="currentColor" />,
    santuario: <path d="M7 1 L8.6 5.2 L13 5.4 L9.6 8.2 L10.8 12.6 L7 10.1 L3.2 12.6 L4.4 8.2 L1 5.4 L5.4 5.2 Z" fill="currentColor" />,
    gruta: <path d="M1.5 12.5 C1.5 5 4 2 7 2 C10 2 12.5 5 12.5 12.5 Z M5 12.5 C5 9 6 7.5 7 7.5 C8 7.5 9 9 9 12.5" fill="currentColor" fillRule="evenodd" />,
  };
  return <svg viewBox="0 0 14 14" width={size} height={size} aria-hidden="true">{p[t]}</svg>;
}
export const traitLabel = (id: string) => { const t = traitOf(id); return t ? TRAITS[t] : null; };

// ---------- meta e planos ----------
export function goalText(v: View, me: Faction): string {
  const left = (v.maxRounds ?? RULES.maxRounds) - v.round + 1;
  if (me === 'liga' && v.fuga) return v.fuga.objective === 'saida' && v.fuga.exit ? `Leva o Farol até à saída em ${topo(v).sys[v.fuga.exit].name} até ao fim da ronda ${v.maxRounds}. O Saltar move-o.` : `Aguenta o Farol escondido até ao fim da ronda ${v.maxRounds}.`;
  if (me === 'liga') return `Chega a ${v.hopeGoal} de Esperança ou aguenta o Farol escondido até ao fim da ronda ${(v.maxRounds ?? RULES.maxRounds)}.`;
  if (v.farolRevealed) return `O Farol foi descoberto: toma-o antes do fim da ronda ${(v.maxRounds ?? RULES.maxRounds)} (${left === 1 ? 'última ronda' : `faltam ${left} rondas`}).`;
  const live = Object.values(belief(v)).filter(p => p > 0.001).length;
  return `Encontra e toma o Farol antes do fim da ronda ${(v.maxRounds ?? RULES.maxRounds)}. Ainda há ${live} esconderijo${live === 1 ? '' : 's'} possíve${live === 1 ? 'l' : 'is'}.`;
}

export function GoalStrip({ view, me, onOpen }: { view: View; me: Faction; onOpen: () => void }) {
  if (!view.v2) return null;
  return (
    <button className="goal-strip" onClick={onOpen} aria-label="Meta e planos secretos">
      <span className="goal"><b>Meta</b> {goalText(view, me)}</span>
      <span className="plan-chips">
        {view.myPlans.map(id => { const g = planProgress(view, id as any); const ok = g.have >= g.need;
          return <span key={id} className={`plan-chip ${ok ? 'ok' : ''}`}><span className="pn">{PLAN[id].name}</span><span className="pv">{ok ? 'feito' : `${Math.min(g.have, g.need)}/${g.need}`}</span></span>; })}
      </span>
    </button>
  );
}

export function PlansSheet({ view, me, onClose }: { view: View; me: Faction; onClose: () => void }) {
  const rival = other(me);
  return (
    <Sheet title="Meta e planos" onClose={onClose} info={<>No fim de cada ronda, cada lado cumpre no máximo um plano e tira outro do baralho. Os planos cumpridos ficam à vista de todos.<br /><br />Plano da Liga: {PLAN_REWARD.liga}. Plano da Hegemonia: {PLAN_REWARD.heg}.</>}
      foot={<button className="btn" onClick={onClose}>Continuar</button>}>
      <p className="lead-in">{goalText(view, me)}</p>
      <p className="sec-t">Os teus planos secretos · {PLAN_REWARD[me]} cada</p>
      <div className="plans">
        {view.myPlans.map(id => { const g = planProgress(view, id as any); const ok = g.have >= g.need;
          return <div key={id} className={`plan-card ${ok ? 'ok' : ''}`}>
            <div className="ph"><b>{PLAN[id].name}</b><span>{ok ? 'Cumpre-se no fim da ronda' : `${Math.min(g.have, g.need)} de ${g.need}`}</span></div>
            <p>{PLAN[id].text}</p>
            <div className="bar"><i style={{ width: `${Math.min(1, g.have / g.need) * 100}%` }} /></div>
          </div>; })}
      </div>
      <p className="note">{rival === 'liga' ? 'A Liga' : 'A Hegemonia'} tem {view.rivalPlans} plano{view.rivalPlans === 1 ? '' : 's'} secreto{view.rivalPlans === 1 ? '' : 's'}: {PLAN_REWARD[rival]} por cada um.</p>
      {(view.plansDone.liga.length + view.plansDone.heg.length > 0) && <>
        <p className="sec-t">Já cumpridos</p>
        <div className="list">{(['liga', 'heg'] as Faction[]).flatMap(f => view.plansDone[f].map(id => <div key={f + id} className="it"><span className="k">{f === 'liga' ? 'Liga' : 'Hegem.'}</span><span><b>{PLAN[id].name}</b> · {PLAN[id].text}</span></div>))}</div>
      </>}
    </Sheet>
  );
}

// ---------- sugestão ----------
/** Explica em linguagem simples a jogada que o bot faria no teu lugar. */
export function explain(a: Action, v: View): { what: string; why: string } {
  const me = v.me; const T = M(); const nm = (id: string) => T.sys[id].name; const first = (id: string) => LEAD[id].name.split(' ')[0];
  switch (a.type) {
    case 'assign': {
      const o = Object.entries(a.orders); const res = leadersOf(me, v).filter(l => !Object.values(a.orders).includes(l.id));
      return { what: o.length ? o.map(([m, l]) => `${first(l)} em ${MIS[m].name}`).join(', ') + (res.length ? `; ${res.map(l => first(l.id)).join(' e ')} de reserva` : '') : 'Todos de reserva',
        why: me === 'liga' ? 'Missões dão Esperança e cumprem planos. Quem fica de reserva move naves e pode travar as missões da Hegemonia.' : 'Varrimentos e sondas encolhem a lista de esconderijos. Quem tem mais Comando fica de reserva para atacar.' };
    }
    case 'reveal': {
      const m = MIS[a.mission]; const l = LEAD[v.myOrders[a.mission]];
      const odds = m.kind === 'attempt' ? ` Hipótese de sucesso: ${pct(missionOdds(l.intriga))}.` : '';
      return { what: `Revelar ${m.name}${a.target ? ` em ${nm(a.target)}` : ''}`, why: `${m.text}${odds}` };
    }
    case 'activate': {
      const n = a.count ?? v.ships[a.source][me]; const enemy = v.ships[a.target][other(me)];
      const why: string[] = [];
      if (enemy) why.push(`Combate contra ${enemy}: ganhas ${pct(combatOdds(n, enemy, LEAD[a.leader].comando, traitOf(a.target) === 'fortaleza' ? RULES.fortressDice : 0))} das vezes.`);
      if (me === 'heg' && !v.farolRevealed) { const b = belief(v)[a.target] ?? 0; if (b > 0.04) why.push(`O Farol pode estar aí (${pct(b)}).`); }
      const planHit = v.myPlans.filter(id => { const before = planProgress(v, id as any).have; const after = planProgress({ ...v, ships: { ...v.ships, [a.target]: { ...v.ships[a.target], [me]: v.ships[a.target][me] + n }, [a.source]: { ...v.ships[a.source], [me]: v.ships[a.source][me] - n } } }, id as any).have; return after > before; });
      if (planHit.length) why.push(`Avança o plano «${PLAN[planHit[0]].name}».`);
      const t = traitOf(a.target); if (t && !why.length) why.push(`${TRAITS[t].name}: ${TRAITS[t].text}`);
      if (me === 'liga' && a.target === v.farol) why.push('Reforça o Farol antes que a Hegemonia chegue.');
      return { what: `Levar ${n} nave${n > 1 ? 's' : ''} de ${nm(a.source)} para ${nm(a.target)} com ${first(a.leader)}`, why: why.join(' ') || 'Aproxima as tuas naves de onde vão ser precisas.' };
    }
    case 'pass': return { what: 'Passar', why: 'Não há jogada que valha o risco agora. Guarda os líderes de reserva para travar o rival.' };
    default: return { what: 'Continuar', why: '' };
  }
}

export function HintSheet({ action, view, canDo, onDo, onClose }: { action: Action | null; view: View; canDo: boolean; onDo: () => void; onClose: () => void }) {
  const e = action ? explain(action, view) : null;
  return (
    <Sheet title="Sugestão" onClose={onClose} foot={<><button className="btn sec" onClick={onClose}>Fecho eu</button>{e && canDo && <button className="btn" onClick={onDo}>Fazer isto</button>}</>} two>
      {e ? <><p className="hint-what">{e.what}</p><p className="lead-in">{e.why}</p></> : <p className="lead-in">Agora não há nada a decidir. Espera pelo rival.</p>}
      <p className="note">É o que um jogador experiente faria com o que tu vês. Podes desligar as sugestões na pausa.</p>
    </Sheet>
  );
}
export { traitOf };
