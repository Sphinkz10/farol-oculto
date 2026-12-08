// Campanha: lista das missões, briefing com os três objetivos e o bloco de estrelas do fim de partida.
import React, { useState } from 'react';
import { CAMPAIGN, Scenario, goalText, loadStars, unlocked, totalStars } from '../data/campanha';
import { PERSONAS } from '../engine/bot';
import { MAP_KINDS } from '../data/mapas';
import { Icon, Emblem } from './art';
import { Sheet } from './kit';
import { I } from './icons';

export function Stars({ n, of = 3, size = 16 }: { n: number; of?: number; size?: number }) {
  return <span className="stars" aria-label={`${n} de ${of} estrelas`}>{Array.from({ length: of }, (_, i) =>
    <svg key={i} viewBox="0 0 20 20" width={size} height={size} className={i < n ? 'on' : ''}><path d="M10 1.5 L12.6 7 L18.5 7.6 L14 11.6 L15.3 17.6 L10 14.5 L4.7 17.6 L6 11.6 L1.5 7.6 L7.4 7 Z" /></svg>)}</span>;
}

export function Campanha({ onBack, onPlay }: { onBack: () => void; onPlay: (sc: Scenario) => void }) {
  const stars = loadStars(); const [open, setOpen] = useState<Scenario | null>(null);
  const total = totalStars(stars);
  return (
    <section className="scr">
      <div className="bar"><button className="icon-btn" onClick={onBack} aria-label="Voltar">{Icon.back}</button><h2>Campanha</h2><span className="camp-total"><Stars n={1} of={1} size={14} />{total}/{CAMPAIGN.length * 3}</span></div>
      <p className="lead-in" style={{ margin: '0 2px 10px' }}>Sete missões, alternando entre a Liga e a Hegemonia. Cada uma tem um rival com o seu estilo e três estrelas para ganhar.</p>
      <div className="camp-list">
        {CAMPAIGN.map((sc, i) => {
          const ok = unlocked(i, stars); const s = stars[sc.id] ?? 0;
          return (
            <button key={sc.id} className={`camp ${sc.side}`} disabled={!ok} onClick={() => setOpen(sc)}>
              <span className="num">{sc.n}</span>
              <span className="tx"><b>{sc.title}</b><span>{sc.side === 'liga' ? 'Liga' : 'Hegemonia'} · contra {PERSONAS[sc.persona].name}</span></span>
              {ok ? <Stars n={s} /> : <span className="ic lk" aria-label="Bloqueada">{I.lock}</span>}
            </button>
          );
        })}
      </div>
      {open && <Sheet title={`${open.n} · ${open.title}`} onClose={() => setOpen(null)} foot={<button className="btn wide" onClick={() => onPlay(open)}>Começar missão</button>}>
        <div className="brief-head"><Emblem f={open.side} size={40} /><p>{open.brief}</p></div>
        <div className="list">
          <div className="it"><span className="k">Jogas</span><span>{open.side === 'liga' ? 'Liga Livre: esconde o Farol' : 'Hegemonia: encontra o Farol'}</span></div>
          <div className="it"><span className="k">Rival</span><span><b>{PERSONAS[open.persona].name}</b> · {PERSONAS[open.persona].line}</span></div>
          <div className="it"><span className="k">Mapa</span><span>{MAP_KINDS.find(m => m.id === open.map)?.name}{open.exp ? ' · com Sangue Novo' : ''}{open.diff === 'cadete' ? ' · rival cadete' : ''}</span></div>
        </div>
        <p className="sec-t">Objetivos</p>
        <div className="goals">{open.goals.map((g, i) => <div key={i} className={`goal ${i < (stars[open.id] ?? 0) ? 'done' : ''}`}><Stars n={i < (stars[open.id] ?? 0) ? 1 : 0} of={1} />{goalText(g, open.side)}</div>)}</div>
        <p className="note">As estrelas só contam se ganhares. Guarda-se o teu melhor resultado.</p>
      </Sheet>}
    </section>
  );
}

/** Bloco no ecrã final: estrelas desta partida e o que falta. */
export function CampEnd({ sc, met, onNext }: { sc: Scenario; met: boolean[]; onNext?: () => void }) {
  return (
    <div className="camp-end">
      <div className="ce-top"><span className="lbl">Missão {sc.n} · {sc.title}</span><Stars n={met.filter(Boolean).length} size={26} /></div>
      <div className="goals">{sc.goals.map((g, i) => <div key={i} className={`goal ${met[i] ? 'done' : ''}`}><Stars n={met[i] ? 1 : 0} of={1} />{goalText(g, sc.side)}</div>)}</div>
      {onNext && <button className="btn wide" onClick={onNext}>Próxima missão</button>}
    </div>
  );
}
