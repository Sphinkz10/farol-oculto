// Cartas da Fuga: a face completa e as peças pequenas que aparecem na mão e nas recompensas.
import React from 'react';
import { cardOf, upgraded, KIND_NAME } from '../../data/cartas';
import type { FugaCfg, View } from '../../engine/game';
import { PortraitArt } from '../portraits';
import { LEADERS } from '../../data/regras';

/** Os campos da vista que o custo de uma carta precisa. */
export const cardCfg = (F: NonNullable<View['fuga']>): FugaCfg => ({ maxRounds: F.maxRounds, objective: F.objective, deck: [], energyMax: F.energyMax ?? 3, draw: 4, counters: F.counters, rank: F.rank, moral: F.moral });

const KIND_ICON: Record<string, React.ReactNode> = {
  manobra: <path d="M4 16 L12 4 L20 16 M8 16 L12 10 L16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />,
  truque: <><circle cx="12" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="11" r="2.2" fill="currentColor" /><path d="M3 11 h3 M18 11 h3" stroke="currentColor" strokeWidth="2" strokeDasharray="1.5 2" /></>,
  missao: <path d="M12 3 L14.5 9 L21 9.5 L16 13.8 L17.6 20 L12 16.6 L6.4 20 L8 13.8 L3 9.5 L9.5 9 Z" fill="currentColor" />,
  reacao: <path d="M12 3 L20 7 V12 C20 16.5 16.5 19.5 12 21 C7.5 19.5 4 16.5 4 12 V7 Z M9 12 l2.2 2.2 L15.5 9.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
};
export function KindIcon({ k, size = 18 }: { k: string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{KIND_ICON[k]}</svg>;
}

export function CardFace({ id, cost, compact }: { id: string; cost?: number; compact?: boolean }) {
  const c = cardOf(id); const l = c.leader ? LEADERS.find(x => x.id === c.leader) : null;
  return (
    <div className={`card-face ${c.kind} ${compact ? 'compact' : ''} ${c.rare ? 'rare' : ''}`}>
      <div className="cf-top">
        <span className="cf-cost" aria-label={`Custa ${cost ?? c.cost} de energia`}>{cost ?? c.cost}</span>
        <span className="cf-kind"><KindIcon k={c.kind} size={14} />{KIND_NAME[c.kind]}{c.rare ? ' · rara' : ''}</span>
      </div>
      <b className="cf-name">{c.name}{upgraded(id) ? ' +' : ''}</b>
      <p className="cf-text">{c.text}{upgraded(id) ? ' Melhorada: custa menos 1.' : ''}</p>
      <div className="cf-foot">{l ? <><PortraitArt id={l.id} size={compact ? 26 : 34} /><span>{l.name.split(' ')[0]}</span></> : <span className="cf-base">Carta do Farol</span>}</div>
    </div>
  );
}
