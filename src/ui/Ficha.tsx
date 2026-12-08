// Ficha completa de uma personagem: retrato, valores explicados, história e como jogar com ela.
import React from 'react';
import { LEADERS } from '../data/regras';
import { BIOS, STAT_HELP } from '../data/elenco';
import { PortraitArt, TeamEmblem } from './portraits';

export function Pips({ n, of = 3, c }: { n: number; of?: number; c: string }) {
  return <span className="pips">{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? 'on' : ''} style={i < n ? { background: c } : undefined} />)}</span>;
}

export function Ficha({ id, compact }: { id: string; compact?: boolean }) {
  const l = LEADERS.find(x => x.id === id)!; const b = BIOS[id];
  return (
    <div className={`ficha ${l.faction}`}>
      <div className="fi-top">
        <PortraitArt id={id} size={compact ? 96 : 124} />
        <div className="fi-id">
          <span className="fi-fac"><TeamEmblem team={l.faction} size={16} />{l.faction === 'liga' ? 'Liga Livre' : 'Hegemonia'}{l.exp ? ' · Sangue Novo' : ''}</span>
          <b className="fi-name">{l.name}</b>
          <span className="fi-role">{l.title}{b ? ` · ${b.role}` : ''}</span>
          <div className="fi-stats">
            <span>Comando</span><Pips n={l.comando} c="var(--liga)" />
            <span>Intriga</span><Pips n={l.intriga} c="var(--holo)" />
          </div>
        </div>
      </div>
      {l.ability && <div className="fi-ability"><span className="lbl">Habilidade</span><p>{l.ability}</p></div>}
      {b && <>
        <p className="fi-story">{b.story}</p>
        <p className="sec-t">Como jogar</p>
        <ul className="fi-play">{b.play.map((t, i) => <li key={i}>{t}</li>)}</ul>
        <div className="fi-rel">
          <div><span className="lbl">Combina com</span><p>{b.pairs}</p></div>
          <div><span className="lbl">Cuidado com</span><p>{b.vs}</p></div>
        </div>
      </>}
      {!compact && <p className="fi-help">{STAT_HELP.comando}<br />{STAT_HELP.intriga}</p>}
    </div>
  );
}
