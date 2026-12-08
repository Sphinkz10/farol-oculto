// Ecrã de Feitos: patente, experiência, feitos e títulos para recolher.
import React, { useState } from 'react';
import { FEATS, Feat, Profile, loadProfile, levelOf, featDone, claim, setTitle } from './perfil';
import { I, IconId } from './icons';
import { sound } from './sound';

const TIER: Record<Feat['tier'], [string, string]> = { oiro: ['#ffd890', '#a8691f'], prata: ['#eef1f4', '#7d848d'], bronze: ['#f0b48a', '#7a3d1a'] };
export function Medal({ f, size = 52 }: { f: Feat; size?: number }) {
  const [a, b] = TIER[f.tier]; const id = `md-${f.id}-${size}`;
  return (
    <svg className="medal" viewBox="0 0 52 52" width={size} height={size} aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <path d="M26 1 L49 13.5 V38.5 L26 51 L3 38.5 V13.5 Z" fill={`url(#${id})`} />
      <path d="M26 5 L45.5 15.8 V36.2 L26 47 L6.5 36.2 V15.8 Z" fill="#14161a" />
      <g transform="translate(13 13)" style={{ color: a }}><svg width="26" height="26" viewBox="0 0 32 32"><g fill="currentColor">{((I[f.icon as IconId] as React.ReactElement).props as { children: React.ReactNode }).children}</g></svg></g>
    </svg>
  );
}

export function RankBadge({ level, size = 84 }: { level: number; size?: number }) {
  return (
    <div className="rank-hex" style={{ width: size, height: size }}>
      <svg viewBox="0 0 86 86" width={size} height={size}><path d="M43 3 L80 23 V63 L43 83 L6 63 V23 Z" fill="#14161a" stroke="#4a4e55" strokeWidth="2" /><path d="M43 3 L80 23 V63" fill="none" stroke="var(--amber)" strokeWidth="4" /></svg>
      <div className="n" style={{ fontSize: size * .4 }}>{level}</div>
    </div>
  );
}

export function Feitos() {
  const [p, setP] = useState<Profile>(loadProfile);
  const [grp, setGrp] = useState<'todos' | Feat['group']>('todos');
  const L = levelOf(p.xp);
  const list = FEATS.filter(f => grp === 'todos' || f.group === grp)
    .sort((a, b) => Number(featDone(p, b) && !p.claimed.includes(b.id)) - Number(featDone(p, a) && !p.claimed.includes(a.id)) || Number(p.claimed.includes(a.id)) - Number(p.claimed.includes(b.id)));
  const titles = FEATS.filter(f => p.claimed.includes(f.id)).map(f => f.title);
  return (
    <div className="page">
      <h2 className="page-t">Feitos</h2>
      <div className="plate stripe rank-card">
        <RankBadge level={L.level} />
        <div className="tx">
          <div className="lbl" style={{ color: 'var(--amber)' }}>Patente</div>
          <b>{L.rank}</b>
          <span>{L.into} / {L.need} de experiência · {p.games} partida{p.games === 1 ? '' : 's'}</span>
          <div className="xpbar"><i style={{ width: `${Math.min(100, L.into / L.need * 100)}%` }} /></div>
        </div>
      </div>
      {titles.length > 0 && <div className="field"><div className="lbl">O teu título</div>
        <div className="gal-row" style={{ marginTop: 0 }}>{titles.map(t => <button key={t} className="gal-chip" aria-pressed={p.title === t} onClick={() => { setP(setTitle(p.title === t ? null : t)); sound.select(); }}>{t}</button>)}</div></div>}
      <div className="tabs4" role="group" aria-label="Filtrar feitos">{([['todos', 'Todos'], ['liga', 'Liga'], ['heg', 'Hegemonia'], ['mapas', 'Mapas']] as const).map(([k, n]) =>
        <button key={k} aria-pressed={grp === k} onClick={() => setGrp(k)}>{n}</button>)}</div>
      <div className="list" style={{ gap: 7 }}>
        {list.map(f => {
          const have = Math.min(f.have(p), f.goal); const done = featDone(p, f); const got = p.claimed.includes(f.id);
          return (
            <div key={f.id} className={`plate ach ${!done && have === 0 ? 'lock' : ''}`}>
              <Medal f={f} />
              <div className="tx"><b>{f.name}</b><span>{f.text}</span>{!got && <div className="pbar"><i style={{ width: `${have / f.goal * 100}%` }} /></div>}</div>
              {done && !got ? <button className="btn sm" onClick={() => { setP(claim(f.id)); sound.success(); }}>Recolher</button>
                : <div className="rw"><small>{got ? 'Título ganho' : `${have}/${f.goal} · título`}</small><b>{f.title}</b></div>}
            </div>
          );
        })}
      </div>
      <p className="foot-note">Recolher um feito dá 100 de experiência e um título para mostrares.</p>
    </div>
  );
}
