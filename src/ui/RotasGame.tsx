// Interface de Rotas de Contrato (Guerra de Fações e Cada um por si). Mesmas quatro faixas do Farol.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { REGIONS } from '../data/regras';
import { M, setMap } from './mapctx';
import { View } from '../engine/game';
import { CAction, C_RULES, TEAMS, SEAT_COLORS } from '../engine/contratos';
import { SeatView, teamLabel } from '../engine/modes';
import { GalaxyMap } from './Map';
import { GalaxyShare } from './MapThumb';
import { Lume, Icon } from './art';
import { Sheet, Info } from './kit';
import { sound } from './sound';

type RV = Extract<SeatView, { mode: 'guerra' | 'livre' }>;
const blank = (cv: { map: View['map']; closed: string[] }): View => ({ me: 'liga', round: 1, phase: 'command', hope: 0, turn: 'liga', passed: { liga: false, heg: false }, loyalty: Object.fromEntries(M().systems.map(s => [s.id, null])), ships: Object.fromEntries(M().systems.map(s => [s.id, { liga: 0, heg: 0 }])), hiddenLiga: null, farol: null, farolRevealed: false, myOrders: {}, rivalCommitted: 0, sealed: { liga: false, heg: false }, revealed: [], used: {}, leaderAt: {}, pending: null, queue: [], intel: [], log: [], probesLeft: 0, winner: null, winReason: '', decisive: '', stats: {} as any, exp: false, roster: { liga: [], heg: [] }, blocked: {}, usedOnce: [], hopeGoal: 6, map: cv.map, closed: cv.closed, myPlans: [], rivalPlans: 0, plansDone: { liga: [], heg: [] }, rs: { liga: { kills: 0, ok: [] }, heg: { kills: 0, ok: [] } }, v2: false });

export function teamColor(sv: { mode: string }, team: string) { return TEAMS[team] ? TEAMS[team].color : SEAT_COLORS[Number(team.slice(1)) % SEAT_COLORS.length] ?? '#8a969b'; }

export function RotasGame({ sv, act, onPause, onRematch, onExit }: { sv: RV; act: (a: CAction) => void; onPause: () => void; onRematch: () => void; onExit: () => void }) {
  const v = sv.v; const me = v.fleets[sv.seat];
  setMap(v);
  const [sel, setSel] = useState<string | null>(null);
  const [posture, setPosture] = useState<'comercio' | 'ataque'>('comercio');
  const [ov, setOv] = useState<null | 'log' | 'truce' | 'rank' | { k: 'round'; r: number }>(null);
  const lastRound = useRef(v.round);
  const prevAt = useRef(v.fleets.map(f => f.at));
  const [flights, setFlights] = useState<{ id: string; from: string; to: string; color: string }[]>([]);
  useEffect(() => { const fl = v.fleets.map((f, i) => ({ id: `r${v.round}-${i}`, from: prevAt.current[i], to: f.at, color: teamColor(sv, f.team) })).filter(x => x.from && x.from !== x.to); prevAt.current = v.fleets.map(f => f.at); if (fl.length) { setFlights(fl); setTimeout(() => setFlights([]), 1700); } }, [v.round, v.winner]);
  const bg = useMemo(() => blank(v), [v.map.id, v.closed.join()]);
  useEffect(() => { if (v.round !== lastRound.current && !v.winner) { const r = lastRound.current; lastRound.current = v.round; setSel(null); sound.move(); const t = setTimeout(() => { setOv({ k: 'round', r }); sound.produce(); }, 1500); return () => clearTimeout(t); } }, [v.round]);
  useEffect(() => { if (v.winner) (v.standings[0].team === sv.team ? sound.win() : sound.lose()); }, [v.winner]);
  const name = (team: string) => teamLabel(sv, team);
  const reach = new Set(M().ids.filter(id => M().dist[me.at][id] <= C_RULES.move + (sv.mode === 'guerra' && me.team === 'liga' ? 1 : 0)));
  const tokens: Record<string, { color: string; shape: 'circle' | 'diamond'; n: number; ring?: boolean }[]> = {};
  for (const f of v.fleets) (tokens[f.at] ??= []).push({ color: teamColor(sv, f.team), shape: f.cargo !== null ? 'diamond' : 'circle', n: f.ships, ring: f.seat === sv.seat });
  const cargo: Record<string, number> = {};
  for (const c of v.contracts) if (!c.done && c.carrier === null) cargo[c.from] = Math.max(cargo[c.from] ?? 0, c.value);
  const myC = me.cargo !== null ? v.contracts.find(c => c.id === me.cargo)! : null;
  const waiting = v.fleets.length - v.submitted.length;
  const myRank = v.standings.findIndex(s => s.team === sv.team) + 1;
  const leader = v.standings[0];
  const lastEv = v.log[v.log.length - 1];

  if (v.winner) {
    const won = v.standings[0].team === sv.team;
    return (
      <section className="scr">
        <div className="end-top">
          <Lume size={88} className="lume-hero" />
          <h1 style={{ color: won ? 'var(--ciano)' : '#ffb4a0' }}>{won ? 'Vitória' : `${myRank}.º lugar`}</h1>
          <p className="why">{v.winReason}</p>
          <div className="console" style={{ width: '100%' }}>
            {v.standings.map((s, i) => <div key={s.team} className="c-head"><span className="chip" style={{ background: teamColor(sv, s.team) }}>{i + 1}.º</span><b style={{ fontSize: 15 }}>{name(s.team)}{s.team === sv.team ? ' (tu)' : ''}</b><span className="meta"><span className="chip">{s.points} pts</span><span className="chip">{s.deliveries} entregas</span></span></div>)}
          </div>
        </div>
        <GalaxyShare map={v.map} />
      <div className="actions"><button className="btn sec" onClick={onExit}>Menu</button><button className="btn" onClick={onRematch}>Desforra</button></div>
      </section>
    );
  }

  let title = 'Dá a ordem da tua frota'; let body: React.ReactNode = myC ? <>Levas carga para <b>{M().sys[myC.to].name}</b> ({M().dist[me.at][myC.to]} saltos, vale {myC.value}).</> : <>Os números em caixas são contratos à espera em cada sistema. Toca num sistema com anel para lá ir.</>;
  if (sel) { title = M().sys[sel].name; const here = v.contracts.filter(c => !c.done && c.carrier === null && c.from === sel); const fl = v.fleets.filter(f => f.at === sel && f.seat !== sv.seat);
    body = <>{here.length ? <>Contrato para <b>{M().sys[here[0].to].name}</b>, vale {here[0].value}. </> : null}{fl.length ? <>Lá estão: {fl.map(f => `${name(f.team)} (${f.ships})`).join(', ')}. </> : null}{!here.length && !fl.length ? REGIONS[M().sys[sel].region] : null}</>; }
  if (v.myOrder) { title = 'Ordem dada'; body = <>Vais para <b>{M().sys[v.myOrder.to].name}</b> em {v.myOrder.posture === 'ataque' ? 'ataque' : 'comércio'}. À espera de {waiting} frota{waiting > 1 ? 's' : ''}.</>; }

  return (
    <section className="scr">
      <header className="score">
        <button className="icon-btn" aria-label="Pausa" onClick={onPause}>{Icon.menu}</button>
        <div className="team turn" style={{ ['--tc' as any]: teamColor(sv, sv.team) }}>
          <span className="nm"><b className="mine">{sv.mode === 'guerra' ? TEAMS[sv.team].name.split(' ')[0] : 'Tu'} · {myRank}.º</b></span>
          <span className="val"><b>{v.standings[myRank - 1].points}</b> pts · <b>{me.ships}</b> naves</span>
        </div>
        <div className="dial"><div className="n">{v.round}<span className="of">/{v.maxRounds}</span></div><div className="phase-name">{v.myOrder ? 'Espera' : 'Ordens'}</div></div>
        <button className="team heg" style={{ ['--tc' as any]: teamColor(sv, leader.team), border: 0, cursor: 'pointer', color: 'inherit', font: 'inherit' }} onClick={() => setOv('rank')}>
          <span className="nm"><b>{leader.team === sv.team ? 'Vais à frente' : name(leader.team)}</b></span>
          <span className="val">Lidera com <b>{leader.points}</b> pts</span>
        </button>
        <button className="icon-btn" aria-label="Registo" onClick={() => setOv('log')}>{Icon.log}</button>
      </header>

      <div className="board">
        <GalaxyMap view={bg} selected={sel} onSelect={id => { setSel(id === sel ? null : id); sound.select(); }} marks={v.myOrder ? new Set() : reach} tokens={tokens} cargo={cargo} flights={flights} />
        <div className="map-tools">
          <button aria-label="Aproximar" onClick={() => window.dispatchEvent(new CustomEvent('mapcmd', { detail: 'in' }))}>+</button>
          <button aria-label="Afastar" onClick={() => window.dispatchEvent(new CustomEvent('mapcmd', { detail: 'out' }))}>−</button>
          <button aria-label="Ver o mapa todo" onClick={() => { setSel(null); window.dispatchEvent(new CustomEvent('mapcmd', { detail: 'reset' })); }}>{Icon.center}</button>
        </div>
      </div>

      <button className="ticker" onClick={() => setOv('log')}><span className="dot" /><span className="t">{lastEv?.text ?? 'A partida começou.'}</span><span className="all">Registo</span></button>

      <div className="console">
        <div className="c-head"><h3>{title}</h3><div className="meta"><span className="chip" style={{ background: teamColor(sv, sv.team), color: '#fff' }}>{M().sys[me.at].name}</span><Info title={title}><p>{body}</p><p className="lead-in">Comércio carrega e entrega contratos (caixas com o valor). Ataque luta com a frota inimiga mais forte no destino.</p></Info></div></div>
        {!v.myOrder && <div className="seg" role="group" aria-label="Postura">
          <button aria-pressed={posture === 'comercio'} onClick={() => setPosture('comercio')}>Comércio</button>
          <button aria-pressed={posture === 'ataque'} onClick={() => setPosture('ataque')}>Ataque</button>
        </div>}
      </div>

      <div className={`actions ${sv.mode === 'guerra' ? '' : 'one'}`}>
        {sv.mode === 'guerra' && <button className="btn sec" onClick={() => setOv('truce')}>Tréguas{v.truces.some(t => !t.accepted && t.by !== sv.team && t.until >= v.round) ? ' •' : ''}</button>}
        {v.myOrder ? <div className="waiting"><span className="spin" />Faltam {waiting}</div>
          : <button className="btn" disabled={!sel || !reach.has(sel)} onClick={() => { act({ type: 'order', seat: sv.seat, to: sel!, posture }); sound.seal(); }}>{sel && reach.has(sel) ? (sel === me.at ? 'Ficar aqui' : `Ir para ${M().sys[sel].name}`) : 'Escolhe o destino'}</button>}
      </div>

      {ov === 'log' && <Sheet title="Registo" onClose={() => setOv(null)}><div className="list">{[...v.log].reverse().map(e => <div key={e.seq} className="it"><span className="k">Ronda {e.round}</span><span>{e.text}</span></div>)}</div></Sheet>}
      {ov === 'rank' && <Sheet title="Classificação" onClose={() => setOv(null)}><div className="list">{v.standings.map((s, i) => <div key={s.team} className="it"><span className="k">{i + 1}.º</span><span style={{ flex: 1 }}><b>{name(s.team)}</b>{s.team === sv.team ? ' (tu)' : ''}<br /><span className="lead-in">{s.points} pts · {s.deliveries} entregas · {s.ships} naves</span></span></div>)}</div>
        {sv.mode === 'guerra' && <p className="lead-in">{TEAMS[sv.team].name}: {TEAMS[sv.team].trait}</p>}</Sheet>}
      {ov === 'truce' && <Sheet title="Tréguas" onClose={() => setOv(null)} info={`Uma trégua aceite impede combate entre as duas fações durante ${C_RULES.truceRounds} rondas. Só as fações envolvidas a veem.`}>
        <div className="opts">{[...new Set(v.fleets.map(f => f.team))].filter(t => t !== sv.team).map(t => {
          const tr = v.truces.find(x => (x.a === t || x.b === t) && x.until >= v.round);
          const incoming = tr && !tr.accepted && tr.by === t;
          return <button key={t} className="opt" disabled={!!tr && !incoming} onClick={() => { act(incoming ? { type: 'acceptTruce', seat: sv.seat, with: t } : { type: 'truce', seat: sv.seat, with: t }); setOv(null); }}>
            <span className="slot" style={{ background: TEAMS[t].color, borderStyle: 'solid' }} /><span className="tx"><b>{TEAMS[t].name}</b><span>{tr ? (tr.accepted ? `Em tréguas até à ronda ${tr.until}` : incoming ? 'Propôs-te tréguas: toca para aceitar' : 'Proposta enviada') : 'Propor tréguas'}</span></span></button>;
        })}</div>
      </Sheet>}
      {typeof ov === 'object' && ov?.k === 'round' && <Sheet title={`Fim da ronda ${ov.r}`} onClose={() => setOv(null)} foot={<button className="btn" onClick={() => setOv(null)}>Ronda {v.round}</button>}>
        <div className="list">{v.log.filter(e => e.round === ov.r && !e.text.startsWith('Novo contrato') && !e.text.includes('todas as frotas')).map(e => <div key={e.seq} className="it"><span>{e.text}</span></div>)}</div>
        <p className="lead-in">{v.log.filter(e => e.round === ov.r + 1 && e.text.startsWith('Novo contrato')).length || 'Sem'} novos contratos no mapa (caixas com o valor).</p>
      </Sheet>}
    </section>
  );
}
