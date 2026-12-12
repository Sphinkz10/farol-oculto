import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RULES, REGIONS, Faction, other } from '../data/regras';
import { M, setMap } from './mapctx';
import { View, GameEvent, Action, LEAD, MIS, leadersOf, poolOf, missionsOf, reserve, missionTargets, moveSources, activationTargets, opposers, cardTargets, cardCost } from '../engine/game';
import { CardFace, cardCfg } from './fuga/Cartas';
import { cardOf } from '../data/cartas';
import { belief } from '../engine/bot';
import { SeatView } from '../engine/modes';
import { GalaxyMap } from './Map';
import { GalaxyShare } from './MapThumb';
import { Portrait, Lume, Icon, Emblem } from './art';
import { Sheet, Toggle, Info } from './kit';
import { sound } from './sound';
import { useTutorial, CoachBox } from './Tutorial';
import { Revelacao } from './Revelacao';
import { I } from './icons';
import { GoalStrip, PlansSheet, HintSheet, TraitGlyph, traitLabel } from './Ajudas';
import { decide } from '../engine/bot';
import { missionOdds, combatOdds, pct } from '../engine/odds';
import type { PersonaId } from '../engine/bot';
import { Ficha } from './Ficha';
import { traitOf } from '../data/regras';

export interface Settings { diff: 'cadete' | 'veterano'; brief: boolean; sound: boolean; persona?: PersonaId; /** ajudas (ligadas por omissão) */ odds?: boolean; hint?: boolean }
const Fname = (f: Faction) => (f === 'liga' ? 'A Liga' : 'A Hegemonia');
const short = (f: Faction) => (f === 'liga' ? 'Liga' : 'Hegemonia');
const PROBES = 10; // 11 esconderijos em todos os mapas, menos o escolhido
export function revealableV(v: View, mine: Set<string>): string[] {
  return Object.keys(v.myOrders).filter(mid => mine.has(v.myOrders[mid]) && !v.revealed.includes(mid) && (MIS[mid].target === 'none' || missionTargets(v, MIS[mid]).length > 0));
}


type Overlay =
  | { k: 'assign' } | { k: 'reveal' } | { k: 'activate'; target: string } | { k: 'oppose' }
  | { k: 'combat'; ev: GameEvent } | { k: 'refresh'; evs: GameEvent[]; round: number } | { k: 'log' } | { k: 'pause' }
  | { k: 'system'; id: string } | { k: 'leader'; id: string } | { k: 'plans' } | { k: 'hint' } | { k: 'card'; id: string } | null;

export function FarolGame({ sv, act, settings, setSettings, onExit, onRematch, onBlock, room, coach, onCoachDone, endExtra, rematchLabel, onUndo }: { onUndo?: () => void; endExtra?: React.ReactNode; rematchLabel?: string; sv: Extract<SeatView, { mode: 'equipas' }>; act: (a: Action) => void; settings: Settings; setSettings: (s: Settings) => void; onExit: () => void; onRematch: () => void; onBlock?: (b: boolean) => void; room?: React.ReactNode; coach?: boolean; onCoachDone?: () => void }) {
  const me = sv.team as Faction; const bot = other(me); const view = sv.v; const mine = new Set(sv.myLeaders);
  setMap(view);
  const [sel, setSel] = useState<string | null>(null);
  const [ov, setOv] = useState<Overlay>(null);
  const [fresh, setFresh] = useState(0);
  const [ping, setPing] = useState<{ id: string; key: number } | null>(null);
  const [cardT, setCardT] = useState<string | null>(null);
  const F = view.fuga;
  const cardPhase = !!F?.hand && !view.winner && (view.phase === 'assign' || (view.phase === 'command' && view.turn === 'liga'));
  useEffect(() => { if (cardT && (!cardPhase || !F?.hand?.includes(cardT))) setCardT(null); }, [cardPhase, F?.hand?.length]);
  const [summary, setSummary] = useState<string[] | null>(null);
  const turnMark = useRef(0); const wasMyTurn = useRef(false);
  const [flights, setFlights] = useState<{ id: string; from: string; to: string; color: string }[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const seen = useRef(view.log.length ? view.log[view.log.length - 1].seq - (view.log.length < 4 ? 99 : 0) : 0);
  const queue = useRef<Overlay[]>([]);


  useEffect(() => {
    const nw = view.log.filter(e => e.seq > seen.current); if (!nw.length) return;
    seen.current = Math.max(...nw.map(e => e.seq));
    let block: GameEvent[] | null = null;
    for (const e of nw) {
      if (e.kind === 'renovacao') block = [];
      if (block) { block.push(e); continue; }
      playFor(e, me);
      if (e.faction && e.faction !== me && e.system && ['mover', 'revelar', 'efeito', 'combate', 'revelar-farol'].includes(e.kind)) setPing({ id: e.system, key: e.seq });
      if (e.kind === 'mover' && e.from && e.system) { const f = { id: `f${e.seq}`, from: e.from, to: e.system, color: e.faction === 'liga' ? '#D7773F' : '#c66b7a' }; setFlights(x => [...x, f]); setTimeout(() => setFlights(x => x.filter(y => y.id !== f.id)), 1700); }
      if (e.kind === 'combate' && e.combat) { queue.current.push({ k: 'combat', ev: e }); if (!settings.brief) { window.dispatchEvent(new CustomEvent('mapcmd', { detail: { focus: e.combat.system } })); setTimeout(() => window.dispatchEvent(new CustomEvent('mapcmd', { detail: 'reset' })), 2600); } }
    }
    setFresh(f => f + 1);
    if (block && block.length && !view.winner) { sound.produce(); queue.current.push({ k: 'refresh', evs: block, round: view.round - 1 }); }
    if (!ov && queue.current.length) setOv(queue.current.shift()!);
  }, [view.log.length]);
  useEffect(() => { if (!ov && queue.current.length) setOv(queue.current.shift()!); }, [ov]);
  useEffect(() => { if (view.winner) { view.winner === me ? sound.win() : sound.lose(); } }, [view.winner]);
  useEffect(() => { if (settings.sound) sound.ambientOn(); return () => sound.ambientOff(); }, [settings.sound]);

  const blocking = !!ov && (ov.k === 'combat' || ov.k === 'refresh' || ov.k === 'pause');
  useEffect(() => { if (coach && view.winner) onCoachDone?.(); }, [view.winner]);
  useEffect(() => { if (view.phase === 'oppose' && view.pending && view.pending.faction !== me && opposers(view, me).some(l => mine.has(l.id)) && !ov) setOv({ k: 'oppose' }); }, [view.phase, view.pending, ov]);

  const myTurnT = view.phase === 'command' && view.turn === me && !view.passed[me];
  const tut = useTutorial(!!coach && me === 'liga', { view, me, ov: ov?.k ?? null, myTurn: myTurnT, sel }, onCoachDone);
  const coachEl = tut.step ? <CoachBox step={tut.step} index={tut.index} total={tut.total} onNext={tut.next} onSkip={tut.skip} /> : null;
  useEffect(() => { onBlock?.(blocking || !!tut.step?.button); });
  useEffect(() => {
    const last = view.log.length ? view.log[view.log.length - 1].seq : 0;
    if (myTurnT && !wasMyTurn.current) {
      const evs = view.log.filter(e => e.seq > turnMark.current && e.faction === other(me) && ['mover', 'revelar', 'tentativa', 'efeito', 'combate', 'chegada', 'passar'].includes(e.kind)).map(e => e.text);
      wasMyTurn.current = true;
      if (evs.length && turnMark.current > 0) { setSummary(evs.slice(-3)); const t = setTimeout(() => setSummary(null), 5200); return () => clearTimeout(t); }
      return;
    }
    if (!myTurnT && wasMyTurn.current) turnMark.current = last;
    if (!turnMark.current) turnMark.current = last;
    wasMyTurn.current = myTurnT;
  }, [myTurnT, view.log.length]);
  if (view.winner) return <End view={view} me={me} onRematch={onRematch} onExit={onExit} extra={endExtra} rematchLabel={rematchLabel} />;
  if (view.phase === 'draft') return <DraftPick view={view} me={me} captain={sv.captain} onPick={ids => act({ type: 'draft', faction: me, leaders: ids })} />;
  if (view.phase === 'farol') return <FarolPick view={view} me={me} onPick={id => act({ type: 'placeFarol', system: id })} room={room} coachEl={coachEl} />;

  const myTurn = view.phase === 'command' && view.turn === me && !view.passed[me];
  const myRes = reserve(view, me).filter(l => mine.has(l.id));
  const canMove = myTurn && myRes.length > 0;
  const cardMarks = cardT ? new Set(cardTargets(view as any, cardT)) : null;
  const actTargets = cardMarks ?? (canMove ? new Set(activationTargets(view, me)) : new Set<string>());
  const heat = me === 'heg' && !view.farolRevealed ? belief(view) : undefined;
  const elim = me === 'heg' ? new Set(view.intel.filter(i => i.kind === 'sonda').map(i => i.system!)) : undefined;
  const lastSignal = me === 'heg' ? [...view.intel].reverse().find(i => i.kind === 'sinal')?.region ?? null : null;
  const sources = sel && actTargets.has(sel) ? new Set(moveSources(view, me, sel)) : undefined;
  const myReveal = revealableV(view, mine);
  const canReveal = myTurn && myReveal.length > 0;
  const lastEv = [...view.log].reverse().find(e => !['renovacao', 'ronda', 'construir'].includes(e.kind));

  // ---- consola: o que está a acontecer e o que podes fazer ----
  let title = ''; let body: React.ReactNode = null; let meta: React.ReactNode = null;
  let primary: React.ReactNode = null; let secondary: React.ReactNode = null;
  const selS = sel ? M().sys[sel] : null;
  if (selS) {
    title = selS.name;
    const tr = view.v2 ? traitLabel(selS.id) : null;
    meta = <>{tr && <span className="chip trait"><TraitGlyph t={traitOf(selS.id)!} size={12} />{tr.name}</span>}<span className="chip">{REGIONS[selS.region]}</span>{view.ships[selS.id].liga > 0 && <span className="chip liga">{view.ships[selS.id].liga}</span>}{view.ships[selS.id].heg > 0 && <span className="chip heg">{view.ships[selS.id].heg}</span>}</>;
    body = actTargets.has(selS.id) ? <>Podes trazer naves para aqui de <b>{moveSources(view, me, selS.id).map(x => M().sys[x].name).join(', ')}</b>.{tr ? <> {tr.text}</> : null}</> : <>{tr ? <><b>{tr.name}.</b> {tr.text} </> : null}{selS.lore}</>;
  }
  if (view.phase === 'assign' && !view.sealed[me] && sv.submitted) {
    if (!selS) { title = 'Ordens enviadas'; body = <>À espera {sv.waitingMates.length === 1 ? 'de ' + sv.seats[sv.waitingMates[0]].name : 'dos colegas'}.</>; }
    primary = <div className="waiting"><span className="spin" />À espera dos colegas</div>;
  } else if (view.phase === 'assign' && !view.sealed[me]) {
    if (!selS) { title = '1 · Planear em segredo'; body = <>Escolhe os líderes que vão em missão. Os outros ficam de <b>reserva</b> para mover frotas e travar o rival.</>; }
    primary = <button className="btn" onClick={() => setOv({ k: 'assign' })}>Atribuir líderes</button>;
  } else if (view.phase === 'assign') {
    if (!selS) { title = 'Ordens seladas'; body = <>À espera {bot === 'liga' ? 'da Liga' : 'da Hegemonia'}.</>; }
    primary = <div className="waiting"><span className="spin" />À espera {bot === 'liga' ? 'da Liga' : 'da Hegemonia'}</div>;
  } else if (myTurn) {
    if (!selS) { title = '2 · A tua vez de agir'; body = canReveal ? <>Revela uma missão, ou toca num sistema com anel ciano para mover naves.</> : actTargets.size ? <>Toca num sistema com anel ciano para mover naves, ou passa.</> : <>Já não tens ações. Passa para continuar.</>; }
    secondary = <button className="btn sec" onClick={() => { act({ type: 'pass', faction: me }); setSel(null); }}>Passar</button>;
    primary = sel && actTargets.has(sel) ? <button className="btn" onClick={() => setOv({ k: 'activate', target: sel })}>Mover naves para aqui</button>
      : canReveal ? <button className="btn" onClick={() => setOv({ k: 'reveal' })}>Revelar missão</button>
      : <button className="btn" disabled>{actTargets.size ? 'Escolhe um sistema' : 'Sem ações'}</button>;
  } else if (view.phase === 'oppose' && view.pending?.faction === me) {
    if (!selS) { title = 'Missão em curso'; body = <>{Fname(bot)} decide se se opõe.</>; }
    primary = <div className="waiting"><span className="spin" />{Fname(bot)} decide</div>;
  } else {
    if (!selS) { title = view.passed[me] ? 'Passaste' : `Vez ${bot === 'liga' ? 'da Liga' : 'da Hegemonia'}`; body = view.passed[me] ? <>{Fname(bot)} continua até passar também.</> : <>{Fname(bot)} está a decidir.</>; }
    primary = <div className="waiting"><span className="spin" />{Fname(bot)} a jogar</div>;
  }
  const farolAt = me === 'liga' ? view.farol : null;
  const threatD = farolAt ? Math.min(99, ...M().systems.filter(x => view.ships[x.id].heg > 0).map(x => M().dist[farolAt][x.id])) : 99;
  const myQueue = view.queue.filter(q => q.faction === me).reduce((a, q) => a + q.count, 0);
  const hintOn = settings.hint !== false && ((view.phase === 'assign' && !view.sealed[me] && !sv.submitted) || myTurn);
  const hintAction = ov?.k === 'hint' ? (() => { const a = decide(view, 1, 'veterano'); if (a?.type === 'assign') return { ...a, orders: Object.fromEntries(Object.entries(a.orders).filter(([, l]) => mine.has(l))) }; return a; })() : null;
  const hintCanDo = !!hintAction && (hintAction.type !== 'activate' || mine.has(hintAction.leader));

  return (
    <section className="scr">
      <div data-coach="score" style={{ borderRadius: 14 }}><Scoreboard view={view} me={me} onMenu={() => setOv({ k: 'pause' })} onLog={() => setOv({ k: 'log' })} /></div>
      <div data-coach="goal" style={{ borderRadius: 14 }}><GoalStrip view={view} me={me} onOpen={() => setOv({ k: 'plans' })} /></div>

      <div className="board" data-coach="map">
        <GalaxyMap view={view} selected={sel} onSelect={id => { if (cardT && cardMarks) { if (cardMarks.has(id)) { act({ type: 'card', faction: 'liga', card: cardT, target: id }); setCardT(null); sound.success(); } return; } setSel(id === sel ? null : id); sound.select(); }}
          marks={actTargets} sources={cardT ? undefined : sources} eliminated={elim} heat={heat} signalRegion={lastSignal} flights={flights} ping={ping} exit={F?.objective === 'saida' ? F.exit : undefined} />
        {cardT && <div className="card-aim" role="status"><span>Toca num sistema marcado para <b>{cardOf(cardT).name}</b></span><button className="btn sec" onClick={() => setCardT(null)}>Cancelar</button></div>}
        <div className="map-tools">
          <button aria-label="Aproximar" onClick={() => window.dispatchEvent(new CustomEvent('mapcmd', { detail: 'in' }))}>+</button>
          <button aria-label="Afastar" onClick={() => window.dispatchEvent(new CustomEvent('mapcmd', { detail: 'out' }))}>−</button>
          <button aria-label="Ver o mapa todo" onClick={() => { setSel(null); window.dispatchEvent(new CustomEvent('mapcmd', { detail: 'reset' })); }}>{Icon.center}</button>
        </div>
      </div>

      <button data-coach="ticker" className={`ticker ${fresh ? 'fresh' : ''}`} key={fresh} onClick={() => setOv({ k: 'log' })} aria-label="Abrir registo">
        <span className={`dot ${lastEv?.faction ?? ''}`} /><span className="t">{lastEv?.text ?? 'A partida começou.'}</span><span className="all">Registo</span>
      </button>

      {F?.hand && !view.winner && <div className="hand" data-coach="hand" aria-label="As tuas cartas">
        <span className="energy" aria-label={`Energia ${F.energy} de ${F.energyMax}`}>{Array.from({ length: F.energyMax ?? 3 }, (_, i) => <i key={i} className={i < (F.energy ?? 0) ? 'on' : ''} />)}</span>
        {F.hand.length ? F.hand.map((c, i) => { const cost = cardCost(cardCfg(F), c); const ok = cardPhase && cost <= (F.energy ?? 0); return <button key={c + i} className={`mini-card ${cardOf(c).kind} ${ok ? '' : 'off'} ${cardT === c ? 'aim' : ''}`} onClick={() => setOv({ k: 'card', id: c })}><b>{cost}</b><span>{cardOf(c).name}</span></button>; }) : <span className="hand-empty">Sem cartas nesta ronda</span>}
        <span className="pile" aria-label={`${F.pile} no baralho, ${F.discard} usadas`}>{F.pile}</span>
      </div>}
      <div className="console" data-coach="console">
        <div className="c-head"><h3>{title}</h3><div className="meta">{meta ?? (myQueue ? <span className="chip">Fila +{myQueue}</span> : null)}<Info title={title}><p>{body}</p><p className="lead-in">{advice(view, me, heat)}</p></Info>{selS && <button className="chip" style={{ border: 0, cursor: 'pointer' }} onClick={() => setOv({ k: 'system', id: selS.id })}>Ficha</button>}</div></div>
        {err && <p className="c-body" role="alert" style={{ color: '#ffb4a0' }}>{err}</p>}
        <div className="team-row">
          {leadersOf(me, view).map(l => {
            const mission = Object.entries(view.myOrders).find(([, lid]) => lid === l.id)?.[0];
            const at = view.leaderAt[l.id];
            const owner = !mine.has(l.id) ? sv.seats[Object.keys(sv.seats).map(Number).find(i => sv.seats[i].team === me && i !== sv.seat) ?? 0]?.name : null;
            const st = owner && !mission ? owner : mission ? MIS[mission].name : at ? M().sys[at].name : view.used[l.id] ? 'Usado' : 'Reserva';
            const cls = (!mine.has(l.id) ? 'off ' : '') + (!view.used[l.id] ? 'res' : mission || at ? '' : 'off');
            return <button key={l.id} className={`lead ${cls}`} onClick={() => setOv({ k: 'leader', id: l.id })} aria-label={`${l.name}: ${st}`}><Portrait id={l.id} size={32} /><span className="tx"><b>{l.name.split(' ')[0]}</b><span>{st}</span></span></button>;
          })}
        </div>
      </div>

      <div data-coach="actions" className={`actions ${secondary ? '' : 'one'} ${onUndo ? 'with-undo' : hintOn ? 'with-hint' : ''}`}>{onUndo ? <button className="undo" onClick={onUndo} aria-label="Desfazer a última jogada"><span className="ic">{I.back}</span>Desfazer</button> : hintOn && <button className="icon-btn hint-btn" aria-label="Sugestão" onClick={() => setOv({ k: 'hint' })}>?</button>}{secondary}{primary}</div>

      {summary && !ov && !coachEl && <div className={`rival-sum ${other(me)}`} onClick={() => setSummary(null)} role="status"><b>{other(me) === 'heg' ? 'A Hegemonia jogou' : 'A Liga jogou'}</b>{summary.map((t, i) => <p key={i}>{t}</p>)}</div>}
      {coachEl}

      {ov?.k === 'assign' && <AssignSheet odds={settings.odds !== false} me={me} mine={mine} view={view} onClose={() => setOv(null)} onSeal={o => { act({ type: 'assign', faction: me, orders: o }); sound.seal(); setOv(null); }} />}
      {ov?.k === 'reveal' && <RevealSheet odds={settings.odds !== false} view={view} opts={myReveal} me={me} onClose={() => setOv(null)} onPick={(m, t) => { act({ type: 'reveal', faction: me, mission: m, target: t }); setOv(null); setSel(null); }} />}
      {ov?.k === 'activate' && <ActivateSheet odds={settings.odds !== false} view={view} me={me} mine={mine} target={ov.target} onClose={() => setOv(null)} onGo={(l, s, n) => { act({ type: 'activate', faction: me, leader: l, target: ov.target, source: s, count: n }); setOv(null); setSel(null); }} />}
      {ov?.k === 'oppose' && view.pending && <OpposeSheet odds={settings.odds !== false} view={view} me={me} mine={mine} onAnswer={l => { act({ type: 'oppose', faction: me, leader: l }); setOv(null); }} />}
      {ov?.k === 'combat' && <CombatSheet ev={ov.ev} me={me} brief={settings.brief} onClose={() => setOv(null)} />}
      {ov?.k === 'refresh' && <RefreshSheet evs={ov.evs} round={ov.round} onClose={() => setOv(null)} />}
      {ov?.k === 'log' && <LogSheet view={view} onClose={() => setOv(null)} />}
      {ov?.k === 'plans' && <PlansSheet view={view} me={me} onClose={() => setOv(null)} />}
      {ov?.k === 'hint' && <HintSheet view={view} action={hintAction} canDo={hintCanDo} onClose={() => setOv(null)} onDo={() => { if (hintAction) { act(hintAction); if (hintAction.type === 'assign') sound.seal(); } setOv(null); setSel(null); }} />}
      {ov?.k === 'system' && <SystemSheet view={view} id={ov.id} onClose={() => setOv(null)} />}
      {ov?.k === 'leader' && <LeaderSheet id={ov.id} onClose={() => setOv(null)} />}
      {ov?.k === 'card' && F && (() => {
        const c = ov.id; const cost = cardCost(cardCfg(F), c); const needs = cardOf(c).target !== 'none'; const ts = needs ? cardTargets(view as any, c) : [];
        const why = !cardPhase ? (view.phase === 'command' ? 'Espera pela tua vez.' : 'Agora não se jogam cartas.') : cost > (F.energy ?? 0) ? `Falta energia (tens ${F.energy}).` : needs && !ts.length ? 'Não há alvos para esta carta agora.' : null;
        return <Sheet title={cardOf(c).name} onClose={() => setOv(null)} foot={<button className="btn wide" disabled={!!why} onClick={() => { if (needs) { setCardT(c); setSel(null); } else { act({ type: 'card', faction: 'liga', card: c }); sound.success(); } setOv(null); }}>{why ?? (needs ? 'Escolher o alvo' : `Jogar · ${cost} de energia`)}</button>}>
          <CardFace id={c} cost={cost} />
        </Sheet>;
      })()}
      {ov?.k === 'pause' && <Sheet title="Pausa" onClose={() => setOv(null)} foot={<><button className="btn sec" onClick={onExit}>Sair</button><button className="btn" onClick={() => setOv(null)}>Continuar</button></>} two>
        <p className="lead-in">A partida fica guardada neste aparelho.</p>
        <Toggle label="Som" hint="Efeitos e ambiente" on={settings.sound} onChange={v => setSettings({ ...settings, sound: v })} />
        <Toggle label="Modo breve" hint="Combates sem animação" on={settings.brief} onChange={v => setSettings({ ...settings, brief: v })} />
        <VibToggle />
        <p className="sec-t">Ajudas</p>
        <Toggle label="Probabilidades" hint="Hipótese de sucesso antes de decidires" on={settings.odds !== false} onChange={v => setSettings({ ...settings, odds: v })} />
        <Toggle label="Botão de sugestão" hint="O «?» que diz o que farias de melhor" on={settings.hint !== false} onChange={v => setSettings({ ...settings, hint: v })} />
      </Sheet>}
    </section>
  );
}

function Scoreboard({ view, me, onMenu, onLog }: { view: View; me: Faction; onMenu: () => void; onLog: () => void }) {
  const phase = view.phase === 'assign' ? 0 : 1;
  const turnF: Faction | null = view.phase === 'command' ? view.turn : null;
  const used = PROBES - view.probesLeft;
  return (
    <header className="score">
      <button className="icon-btn" aria-label="Pausa" onClick={onMenu}>{Icon.menu}</button>
      <div className={`team liga ${turnF === 'liga' ? 'turn' : ''}`} style={{ ['--tc' as any]: '#D7773F' }} aria-label={`Liga: Esperança ${view.hope} de ${view.hopeGoal}`}>
        <span className="nm"><b className={me === 'liga' ? 'mine' : ''}>{me === 'liga' ? 'Liga · tu' : 'Liga'}</b></span>
        {view.fuga ? <div className="meter">{Array.from({ length: Math.min(10, Math.max(view.hope, 5)) }, (_, i) => <i key={i} className={i < view.hope ? 'on' : ''} />)}</div> : <div className="meter">{Array.from({ length: view.hopeGoal }, (_, i) => <i key={i} className={i < view.hope ? 'on' : ''} />)}</div>}
        <span className="val"><span className="w">Esperança </span><b>{view.fuga ? view.hope : `${view.hope}/${view.hopeGoal}`}</b></span>
      </div>
      <div className="dial" aria-label={`Ronda ${view.round} de ${view.maxRounds ?? RULES.maxRounds}`}>
        <div className="n">{view.round}<span className="of">/{view.maxRounds ?? RULES.maxRounds}</span></div>
        <div className="phase-icons" aria-label={['Atribuição', 'Comando', 'Renovação'][phase]}>{PHASE_ICONS.map((ic, i) => <i key={i} className={i === phase ? 'on' : ''}>{ic}</i>)}</div>
      </div>
      <div className={`team heg ${turnF === 'heg' ? 'turn' : ''}`} style={{ ['--tc' as any]: '#c66b7a' }} aria-label={`Hegemonia: ${used} sondas de ${PROBES}`}>
        <span className="nm"><b className={me === 'heg' ? 'mine' : ''}>{me === 'heg' ? 'Hegem. · tu' : 'Hegemonia'}</b></span>
        <div className="meter">{Array.from({ length: PROBES }, (_, i) => <i key={i} className={i < used ? 'on' : ''} />)}</div>
        <span className="val"><span className="w">Sondas </span><b>{used}/{PROBES}</b></span>
      </div>
      <button className="icon-btn" aria-label="Registo" onClick={onLog}>{Icon.log}</button>
    </header>
  );
}

function playFor(e: GameEvent, me: Faction) {
  buzz(e, me);
  switch (e.kind) {
    case 'selar': return sound.seal();
    case 'revelar': return sound.reveal();
    case 'tentativa': return e.roll?.ok === (e.faction === me) ? sound.success() : sound.intercept();
    case 'mover': return sound.move();
    case 'combate': return sound.clash();
    case 'sonda': case 'sinal': return sound.ping();
    case 'revelar-farol': return sound.alarm();
  }
}

/** Vibração nos momentos-chave (Android; o iPhone não deixa vibrar a partir da web). */
function buzz(e: GameEvent, me: Faction) {
  let off = false; try { off = localStorage.getItem('farol-vib') === '0'; } catch { /* */ }
  if (off || typeof navigator === 'undefined' || !navigator.vibrate) return;
  const p: Record<string, number[]> = { combate: [30, 60, 40], 'revelar-farol': [180, 80, 180], plano: [15, 40, 15], tentativa: (e as any).roll?.ok === (e.faction === me) ? [20] : [60], sonda: [10] };
  if (p[e.kind]) navigator.vibrate(p[e.kind]);
}

function VibToggle() {
  const get = () => { try { return localStorage.getItem('farol-vib') !== '0'; } catch { return true; } };
  const [on, setOn] = useState(get);
  if (typeof navigator === 'undefined' || !navigator.vibrate) return null;
  return <Toggle label="Vibração" hint="Nos combates, missões e na revelação" on={on} onChange={v => { try { localStorage.setItem('farol-vib', v ? '1' : '0'); } catch { /* */ } setOn(v); if (v) navigator.vibrate(30); }} />;
}

function advice(v: View, me: Faction, heat?: Record<string, number>): string {
  const view = v;
  if (me === 'heg') {
    if (v.farolRevealed && v.farol) return `O Farol está em ${M().sys[v.farol].name}. Junta naves e entra.`;
    const top = Object.entries(heat ?? {}).sort((a, b) => b[1] - a[1]);
    const live = top.filter(([, p]) => p > 0.01).length;
    if (v.phase === 'assign') return v.hope >= view.hopeGoal - 2 ? `Esperança em ${v.hope}: guarda o teu melhor em Intriga de reserva para travar a Propaganda.` : `${live} sistemas ainda podem esconder o Farol. Um Varrimento corta muitos de uma vez.`;
    return top[0] ? `Mais provável: ${M().sys[top[0][0]].name} (${Math.round(top[0][1] * 100)} %). Os sistemas mais vermelhos são os mais prováveis.` : 'Avança para a Orla.';
  }
  const f = v.farol!;
  const threat = M().systems.filter(s => v.ships[s.id].heg > 0).map(s => ({ s, d: M().dist[f][s.id] })).sort((a, b) => a.d - b.d)[0];
  if (threat && threat.d <= 2) return `Naves da Hegemonia em ${threat.s.name}, a ${threat.d} salto${threat.d > 1 ? 's' : ''} do Farol. Reforça-o ou deixa alguém de reserva.`;
  if (v.phase === 'assign') return 'Propaganda dá Esperança. Guarda um líder com Intriga para travar as missões do rival.';
  if (v.fuga?.objective === 'saida' && v.fuga.exit) { const d = M().dist[f][v.fuga.exit]; return d === 0 ? 'O Farol está na saída. Aguenta até ao fim da ronda.' : `A saída está a ${d} salto${d > 1 ? 's' : ''}. Joga Saltar para lá chegar.`; }
  if (v.fuga) return `Aguenta o Farol até ao fim da ronda ${v.maxRounds}. As cartas ajudam a esconder e a reforçar.`;
  return `Faltam ${view.hopeGoal - v.hope} de Esperança, ou aguentar até ao fim da ronda ${view.maxRounds ?? RULES.maxRounds}.`;
}

// ================= Folhas =================
function AssignSheet({ odds, me, mine, view, onClose, onSeal }: { odds: boolean; me: Faction; mine: Set<string>; view: View; onClose: () => void; onSeal: (o: Record<string, string>) => void }) {
  const [orders, setOrders] = useState<Record<string, string>>({});
  const [pickL, setPickL] = useState<string | null>(null);
  const assigned = new Set(Object.values(orders));
  const myL = leadersOf(me, view).filter(l => mine.has(l.id));
  const res = myL.filter(l => !assigned.has(l.id));
  const tap = (mid: string) => {
    const o = { ...orders }; const who = o[mid];
    if (who && (!pickL || pickL === who)) delete o[mid];
    else if (pickL) { for (const k of Object.keys(o)) if (o[k] === pickL) delete o[k]; o[mid] = pickL; setPickL(null); }
    setOrders(o); sound.select();
  };
  return (
    <Sheet title="Atribuição" onClose={onClose} info={<>Toca num líder e depois numa missão. Quem fica de reserva move naves e trava o rival.<br />{missionsOf(me, view).map(m => <span key={m.id}><br /><b>{m.name}</b>: {m.text}</span>)}</>}
      foot={<><p className="sum">De reserva: <b>{res.length ? res.map(l => l.name.split(' ')[0]).join(', ') : 'ninguém'}</b></p><button className="btn sec" onClick={() => { setOrders({}); setPickL(null); }}>Limpar</button><button className="btn" onClick={() => onSeal(orders)}>Selar ordens</button></>} two>
      <div className="picks">
        {myL.map(l => (
          <button key={l.id} className="pick" aria-pressed={pickL === l.id} onClick={() => { setPickL(pickL === l.id ? null : l.id); sound.select(); }}>
            <Portrait id={l.id} size={48} /><b>{l.name.split(' ')[0]}</b><span className="stat">Com {l.comando} · Int {l.intriga}</span>
            <span style={{ color: assigned.has(l.id) ? 'var(--ligaL)' : 'var(--ciano)' }}>{assigned.has(l.id) ? MIS[Object.keys(orders).find(k => orders[k] === l.id)!].name : 'Reserva'}</span>
          </button>
        ))}
      </div>
      <div className="opts">
        {missionsOf(me, view).map(m => {
          const who = orders[m.id]; const L = pickL ? LEAD[pickL] : null;
          const blocked = !!L && m.kind === 'attempt' && L.intriga < 1;
          return (
            <button key={m.id} className="opt" aria-pressed={!!who} disabled={!who && (!pickL || blocked)} onClick={() => tap(m.id)}>
              {who ? <Portrait id={who} size={40} /> : <span className="slot">+</span>}
              <span className="tx"><b>{m.name}</b></span>
              {blocked ? <span className="side">Sem Intriga</span> : odds && m.kind === 'attempt' && (L || who) ? <span className="side odds">{pct(missionOdds((L ?? LEAD[who!]).intriga))}</span> : m.kind === 'resolve' ? <span className="side">Certa</span> : null}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

function RevealSheet({ odds, view, opts, me, onClose, onPick }: { odds: boolean; view: View; opts: string[]; me: Faction; onClose: () => void; onPick: (m: string, t: string | null) => void }) {
  const [m, setM] = useState<string | null>(opts.length === 1 ? opts[0] : null); const [t, setT] = useState<string | null>(null);
  const mis = m ? MIS[m] : null; const targets = mis ? missionTargets(view, mis) : [];
  const need = !!mis && mis.target !== 'none';
  const dice = mis ? LEAD[view.myOrders[mis.id]].intriga : 0;
  return (
    <Sheet title="Revelar missão" onClose={onClose} info={mis ? <>{mis.text} {mis.kind === 'resolve' ? 'Resolve-se logo.' : `${dice} dado${dice > 1 ? 's' : ''}; cada 4–6 é um sucesso.`}</> : 'Escolhe a missão e o alvo.'}
      foot={<><button className="btn sec" onClick={onClose}>Cancelar</button><button className="btn" disabled={!mis || (need && !t)} onClick={() => onPick(m!, t)}>{!mis ? 'Escolhe a missão' : need && !t ? 'Escolhe o alvo' : 'Revelar'}</button></>} two>
      {odds && mis?.kind === 'attempt' && (() => { const best = leadersOf(other(me), view).filter(l => !view.used[l.id] && l.intriga > 0).sort((a, b) => b.intriga - a.intriga)[0];
        return <div className="odds-box"><b>{pct(missionOdds(dice))}</b><span>de sucesso{best ? <> · {pct(missionOdds(dice, best.intriga))} se {best.name.split(' ')[0]} se opuser</> : ' · o rival não tem ninguém para se opor'}</span></div>; })()}
      <p className="sec-t">Missão</p>
      <div className="opts">{opts.map(id => (
        <button key={id} className="opt" aria-pressed={m === id} onClick={() => { setM(id); setT(null); sound.select(); }}>
          <Portrait id={view.myOrders[id]} size={40} /><span className="tx"><b>{MIS[id].name}</b></span>
        </button>))}
      </div>
      {need && <>
        <p className="sec-t">Alvo</p>
        <div className="opts">{targets.map(id => (
          <button key={id} className="opt" aria-pressed={t === id} onClick={() => { setT(id); sound.select(); }}>
            <span className="tx"><b>{M().sys[id].name}</b><span>{REGIONS[M().sys[id].region]}{view.ships[id].heg ? ` · ${view.ships[id].heg} naves da Hegemonia` : ''}</span></span>
          </button>))}
        </div>
      </>}
    </Sheet>
  );
}

function ActivateSheet({ odds, view, me, mine, target, onClose, onGo }: { odds: boolean; view: View; me: Faction; mine: Set<string>; target: string; onClose: () => void; onGo: (l: string, s: string, n: number) => void }) {
  const res = reserve(view, me).filter(l => mine.has(l.id)).sort((a, b) => b.comando - a.comando);
  const srcs = moveSources(view, me, target).sort((a, b) => view.ships[b][me] - view.ships[a][me]);
  const [l, setL] = useState(res[0]?.id); const [s, setS] = useState(srcs[0]); const max = s ? view.ships[s][me] : 0; const [n, setN] = useState(max);
  useEffect(() => setN(s ? view.ships[s][me] : 0), [s]);
  const enemy = view.ships[target][other(me)];
  let conseq = `O líder fica em ${M().sys[target].name} até ao fim da ronda e as naves não podem sair de lá.`;
  if (enemy) conseq = `Combate contra ${enemy} nave${enemy > 1 ? 's' : ''}. Lanças ${Math.min(n, 6)} dado${n > 1 ? 's' : ''} + ${LEAD[l!]?.comando ?? 0} pelo Comando; cada 5–6 destrói uma nave.`;
  else if (me === 'heg' && !view.farolRevealed && M().farolOptions.includes(target)) conseq = `Se o Farol estiver em ${M().sys[target].name}, é revelado e há combate. Se não estiver, risca-se da lista.`;
  else if (me === 'liga' && target === view.farol) conseq = 'As naves entram no Farol e ficam escondidas.';
  else if (me === 'liga' && s === view.farol) conseq = 'Sair do Farol deixa rasto: a Hegemonia fica a saber que está perto.';
  return (
    <Sheet title={`Mover para ${M().sys[target].name}`} onClose={onClose} info={conseq}
      foot={<><button className="btn sec" onClick={onClose}>Cancelar</button><button className="btn" disabled={!l || !s} onClick={() => onGo(l!, s!, n)}>Mover {n} nave{n > 1 ? 's' : ''}</button></>} two>
      <p className="sec-t">Líder que comanda</p>
      <div className="picks">{res.map(x => <button key={x.id} className="pick" aria-pressed={l === x.id} onClick={() => setL(x.id)}><Portrait id={x.id} size={44} /><b>{x.name.split(' ')[0]}</b><span>Comando {x.comando}</span></button>)}</div>
      <p className="sec-t">Naves de</p>
      <div className="opts">{srcs.map(id => (
        <button key={id} className="opt" aria-pressed={s === id} onClick={() => setS(id)}>
          <span className="tx"><b>{M().sys[id].name}</b><span>{view.ships[id][me]} nave{view.ships[id][me] > 1 ? 's' : ''}</span></span><span className="side">{M().dist[id][target]} salto{M().dist[id][target] > 1 ? 's' : ''}</span>
        </button>))}
      </div>
      {max > 1 && <div className="stepper"><span>Quantas naves</span><div className="ctl"><button className="icon-btn" aria-label="Menos" onClick={() => setN(Math.max(1, n - 1))}>−</button><b>{n}</b><button className="icon-btn" aria-label="Mais" onClick={() => setN(Math.min(max, n + 1))}>+</button></div></div>}
      {enemy > 0 && (odds ? (() => { const defL = leadersOf(other(me), view).filter(x => view.leaderAt[x.id] === target).reduce((a, x) => Math.max(a, x.comando), 0);
        const bD = defL + (traitOf(target) === 'fortaleza' && view.v2 ? RULES.fortressDice : 0) + (me === 'heg' && target === view.farol && view.leaderAt.rhea !== target ? RULES.farolShield : 0);
        return <div className="odds-box"><b>{pct(combatOdds(n, enemy, LEAD[l!]?.comando ?? 0, bD))}</b><span>de vitória · {n} contra {enemy}{bD ? ` (+${bD} dados a defender)` : ''}</span></div>; })() : <p className="note">Combate: {n} contra {enemy}</p>)}
    </Sheet>
  );
}

function OpposeSheet({ odds, view, me, mine, onAnswer }: { odds: boolean; view: View; me: Faction; mine: Set<string>; onAnswer: (l: string | null) => void }) {
  const p = view.pending!; const m = MIS[p.mission]; const opp = opposers(view, me).filter(l => mine.has(l.id)).sort((a, b) => b.intriga - a.intriga);
  const [l, setL] = useState<string | null>(opp[0]?.id ?? null);
  const d = LEAD[p.leader].intriga;
  return (
    <Sheet title="Travar a missão?" onClose={() => onAnswer(null)} closable={false} info={<>{m.text} {LEAD[p.leader].name} lança {d} dado{d > 1 ? 's' : ''}; se te opuseres, precisa de mais sucessos do que tu. O teu líder fica usado.</>}
      foot={<><button className="btn sec" onClick={() => onAnswer(null)}>Deixar</button><button className="btn" disabled={!l} onClick={() => onAnswer(l)}>Opor com {l ? LEAD[l].name.split(' ')[0] : '…'}</button></>} two>
      <div className="opt" style={{ cursor: 'default' }}><Portrait id={p.leader} size={44} /><span className="tx"><b>{m.name}{p.target ? ` em ${M().sys[p.target].name}` : ''}</b></span></div>
      {odds && <div className="odds-box"><b>{pct(missionOdds(d))}</b><span>de a missão passar se deixares{l ? <> · {pct(missionOdds(d, LEAD[l].intriga))} se {LEAD[l].name.split(' ')[0]} se opuser</> : ''}</span></div>}
      <div className="picks">{opp.map(x => <button key={x.id} className="pick" aria-pressed={l === x.id} onClick={() => setL(x.id)}><Portrait id={x.id} size={44} /><b>{x.name.split(' ')[0]}</b><span>Intriga {x.intriga}</span></button>)}</div>
    </Sheet>
  );
}

function CombatSheet({ ev, me, brief, onClose }: { ev: GameEvent; me: Faction; brief: boolean; onClose: () => void }) {
  const c = ev.combat!; const [shown, setShown] = useState(brief ? c.rounds.length : 1);
  useEffect(() => { if (shown >= c.rounds.length) return; const t = setTimeout(() => { setShown(shown + 1); sound.clash(); }, 900); return () => clearTimeout(t); }, [shown]);
  const def = other(c.attacker); const done = shown >= c.rounds.length;
  return (
    <Sheet title={`Combate em ${M().sys[c.system].name}`} onClose={onClose}
      foot={done ? <button className="btn" onClick={onClose}>Continuar</button> : <button className="btn sec" onClick={() => setShown(c.rounds.length)}>Saltar animação</button>}>
      <CombatScene c={c} shown={shown} />
      {c.rounds.slice(0, shown).map((r, i) => (
        <div key={i} className="cbt">
          <div className="r"><span>Ronda {i + 1} · {short(c.attacker)} ataca</span><span>perde {r.attLoss}</span></div>
          <div className="dice">{r.att.map((d, j) => <span key={j} className={`die ${d >= RULES.combatHit ? 'hit' : ''}`}>{d}</span>)}</div>
          <div className="r"><span>{short(def)} defende</span><span>perde {r.defLoss}</span></div>
          <div className="dice">{r.def.map((d, j) => <span key={j} className={`die ${d >= RULES.combatHit ? 'hit' : ''}`}>{d}</span>)}</div>
        </div>
      ))}
      {done && <div className="big-result" style={{ color: c.winner === me ? 'var(--ciano)' : c.winner ? '#ffb4a0' : 'var(--tx)' }}>{c.winner === me ? 'Vitória' : c.winner ? 'Derrota' : 'Empate'}</div>}
    </Sheet>
  );
}

function RefreshSheet({ evs, round, onClose }: { evs: GameEvent[]; round: number; onClose: () => void }) {
  const items = evs.filter(e => !['renovacao', 'ronda'].includes(e.kind));
  const k = (x: string) => ({ chegada: 'Chegada', sonda: 'Sonda', sinal: 'Sinal', construir: 'Fila', plano: 'Plano', poder: 'Poder', tempestade: 'Tempestade' } as Record<string, string>)[x] ?? 'Nota';
  return (
    <Sheet title={`Fim da ronda ${round}`} onClose={onClose} foot={<button className="btn" onClick={onClose}>Começar ronda {round + 1}</button>}>
      <div className="list">{items.map(e => <div key={e.seq} className="it"><span className="k">{k(e.kind)}</span><span>{e.text}</span></div>)}</div>
    </Sheet>
  );
}

function LogSheet({ view, onClose }: { view: View; onClose: () => void }) {
  return (
    <Sheet title="Registo" onClose={onClose}>
      <div className="list">{[...view.log].reverse().map(e => <div key={e.seq} className="it"><span className="k">Ronda {e.round}</span><span>{e.text}</span></div>)}</div>
    </Sheet>
  );
}

function SystemSheet({ view, id, onClose }: { view: View; id: string; onClose: () => void }) {
  const s = M().sys[id]; const loy = view.loyalty[id];
  const elim = view.me === 'heg' && view.intel.some(i => i.kind === 'sonda' && i.system === id);
  return (
    <Sheet title={s.name} onClose={onClose}>
      <p className="lead-in">{s.lore}</p>
      <div className="kv">
        {view.v2 && traitLabel(id) && <><span>Poder</span><b>{traitLabel(id)!.name} · {traitLabel(id)!.text}</b></>}
        <span>Região</span><b>{REGIONS[s.region]}</b>
        <span>População</span><b>{s.pop}</b>
        <span>Lealdade</span><b>{loy ? (loy === 'liga' ? 'Liga' : 'Hegemonia') : 'Neutral'}</b>
        <span>Naves</span><b>{view.ships[id].liga} da Liga · {view.ships[id].heg} da Hegemonia</b>
        <span>Vizinhos</span><b>{Object.keys(M().dist[id]).filter(x => M().dist[id][x] === 1).map(x => M().sys[x].name).join(', ')}</b>
      </div>
      {view.me === 'liga' && view.farol === id && <p className="note">O teu Farol está aqui.</p>}
      {elim && <p className="note">Sondado: o Farol não está aqui.</p>}
    </Sheet>
  );
}

function LeaderSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const l = LEAD[id];
  return (
    <Sheet title={l.name} onClose={onClose} foot={<button className="btn wide" onClick={onClose}>Voltar ao jogo</button>}>
      <Ficha id={id} compact />
    </Sheet>
  );
}

function FarolPick({ view, me, onPick, coachEl }: { view: View; me: Faction; onPick: (id: string) => void; room?: React.ReactNode; coachEl?: React.ReactNode }) {
  const [sel, setSel] = useState<string | null>(null);
  if (me === 'heg') return <section className="scr"><div className="end-top"><Lume size={96} className="lume-hero" /><h1>A caça vai começar</h1><p className="sub">A Liga está a esconder o Farol. O primeiro sinal chega já a seguir.</p></div></section>;
  const F = view.fuga; const ex = F?.objective === 'saida' ? F.exit : undefined;
  const opts = new Set(M().farolOptions.filter(id => !ex || M().dist[id][ex] >= 2));
  return (
    <section className="scr">
      <div className="bar"><span /><h2>Esconde o Farol</h2><span /></div>
      {F && <div className="fuga-goal" role="status"><b>{ex ? 'Objetivo: chegar à saída' : 'Objetivo: aguentar'}</b><span>{ex ? `Leva o Farol até ${M().sys[ex].name} (marcada com SAÍDA) até ao fim da ronda ${F.maxRounds}. Tem de começar a 2 saltos ou mais; usa as cartas Saltar.` : `Mantém o Farol escondido até ao fim da ronda ${F.maxRounds}.`}{F.rank > 0 ? ` O Caçador trouxe mais ${F.rank} nave${F.rank > 1 ? 's' : ''}.` : ''}</span></div>}
      <div className="board"><GalaxyMap view={view} selected={sel} onSelect={id => { if (opts.has(id)) { setSel(id); sound.select(); } }} marks={opts} exit={ex} /></div>
      <div className="console">
        <div className="c-head"><h3>{sel ? M().sys[sel].name : 'Onde fica o Farol?'}</h3>{sel && <div className="meta">{view.v2 && traitLabel(sel) && <span className="chip trait"><TraitGlyph t={traitOf(sel)!} size={12} />{traitLabel(sel)!.name}</span>}<span className="chip">{REGIONS[M().sys[sel].region]}</span><span className="chip">{M().dist.coroa[sel]} saltos da capital</span></div>}</div>
        <p className="c-body">{sel ? (view.v2 && traitLabel(sel) ? `${traitLabel(sel)!.text} ` : '') + M().sys[sel].lore : 'Só tu vês esta escolha. Longe do Anel Interior é mais seguro; mais perto do centro chegas depressa a todo o lado.'}</p>
      </div>
      <div className="actions one"><button className="btn liga" disabled={!sel} onClick={() => sel && onPick(sel)}>{sel ? `Esconder em ${M().sys[sel].name}` : 'Toca num sistema com anel'}</button></div>
      {coachEl}
    </section>
  );
}

function End({ view, me, onRematch, onExit, extra, rematchLabel }: { view: View; me: Faction; onRematch: () => void; onExit: () => void; extra?: React.ReactNode; rematchLabel?: string }) {
  const won = view.winner === me;
  const [rev, setRev] = useState(false);
  if (rev && view.reveal) return <Revelacao view={view} me={me} onClose={() => setRev(false)} />;
  const rows: [string, keyof View['stats']['liga']][] = [['Missões ganhas', 'missionsOk'], ['Missões falhadas', 'missionsFail'], ['Naves destruídas', 'shipsDestroyed'], ['Oposições', 'opposed']];
  return (
    <section className="scr">
      <div className="end-top">
        <Lume size={96} className="lume-hero" />
        <h1 style={{ color: won ? 'var(--ciano)' : '#ffb4a0' }}>{won ? 'Vitória' : 'Derrota'}</h1>
        <p className="why">{view.winReason}</p>
        {view.decisive && <p className="sub">Jogada decisiva: {view.decisive}.{view.farol ? ` O Farol estava em ${M().sys[view.farol].name}.` : ''}</p>}
        <div className="tally">
          <span className="h l">Liga{me === 'liga' ? ' (tu)' : ''}</span><span /><span className="h rr">Hegemonia{me === 'heg' ? ' (tu)' : ''}</span>
          {rows.map(([lab, k]) => <React.Fragment key={k}><b className="l">{view.stats.liga[k]}</b><span className="c">{lab}</span><b className="rr">{view.stats.heg[k]}</b></React.Fragment>)}
        </div>
      </div>
      {extra}
      {view.reveal && <button className="resume" onClick={() => setRev(true)}><span className="ic" style={{ width: 30, height: 30, color: 'var(--amber)', flex: 'none' }}>{I.eye}</span><span className="tx"><b>Ver a revelação</b><span>Onde estava o Farol, o que cada lado sabia e os planos secretos</span></span><span className="go">Abrir</span></button>}
      <GalaxyShare map={view.map} />
      <div className="actions"><button className="btn sec" onClick={onExit}>Menu</button><button className="btn" onClick={onRematch}>{rematchLabel ?? 'Desforra'}</button></div>
    </section>
  );
}

const PHASE_ICONS = [
  <svg key="a" viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" /><path d="M5 7 V5 a3 3 0 0 1 6 0 V7" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>,
  <svg key="c" viewBox="0 0 16 16"><path d="M2 8 L12 3 L9 8 L12 13 Z" fill="currentColor" /></svg>,
  <svg key="r" viewBox="0 0 16 16"><path d="M13 8 a5 5 0 1 1 -2 -4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M11 1 L12 5 L8 5 Z" fill="currentColor" /></svg>,
];

/** Cena do combate: as duas frotas frente a frente; disparos e explosões ronda a ronda. */
function CombatScene({ c, shown }: { c: NonNullable<GameEvent['combat']>; shown: number }) {
  const def = other(c.attacker);
  const col = (f: Faction) => (f === 'liga' ? '#D7773F' : '#9a4453');
  const start = c.start ?? { att: c.rounds.reduce((a, r) => a + r.attLoss, 0) + 1, def: c.rounds.reduce((a, r) => a + r.defLoss, 0) + 1 };
  const lostBefore = (k: 'attLoss' | 'defLoss') => c.rounds.slice(0, Math.max(0, shown - 1)).reduce((a, r) => a + r[k], 0);
  const last = c.rounds[shown - 1];
  const side = (f: Faction, n: number, gone: number, newly: number, left: boolean) => Array.from({ length: Math.min(n, 8) }, (_, i) => {
    const rows = Math.ceil(Math.min(n, 8) / 2); const x = left ? 52 + (i % 2) * 34 : 268 - (i % 2) * 34, y = 65 - (rows - 1) * 15 + Math.floor(i / 2) * 30;
    const dead = i >= n - gone - newly; const boom = dead && i < n - gone;
    if (i >= n - gone && !boom) return null;
    return <g key={`${f}${i}-${shown}`} transform={`translate(${x} ${y})`}>
      {!dead && <g transform={`rotate(${left ? 0 : 180}) scale(1.35)`}><path d="M-16 -2 L10 -3 L18 0 L10 3 L-16 2 L-12 0 Z M-6 -3 L-12 -9 L-2 -3 Z M-6 3 L-12 9 L-2 3 Z" fill={col(f)} stroke="#fff" strokeWidth=".8" /><circle cx={-17} r="2" fill="#ffd59a" /></g>}
      {boom && <><circle r="10" fill="#ffd59a" className="boom" /><circle r="6" fill="#ff7a3a" className="boom" /></>}
    </g>;
  });
  const beams = (n: number, fromLeft: boolean) => Array.from({ length: Math.min(n, 6) }, (_, i) => {
    const y1 = 45 + (i % 3) * 20, y2 = 50 + ((i + 1) % 3) * 18;
    return <line key={`${fromLeft}${i}-${shown}`} x1={fromLeft ? 110 : 210} y1={y1} x2={fromLeft ? 240 : 80} y2={y2} stroke={fromLeft ? col(c.attacker) : col(def)} strokeWidth="2.5" className="beam" style={{ animationDelay: `${i * 0.08}s` }} />;
  });
  return (
    <svg viewBox="0 0 320 130" className="cscene" aria-hidden="true">
      {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 97) % 320} cy={(i * 41) % 130} r=".8" fill="#fff" opacity=".4" />)}
      <circle cx="160" cy="200" r="110" style={{ fill: 'var(--planet2, #5a3220)' }} opacity=".7" /><circle cx="160" cy="200" r="110" fill="none" style={{ stroke: 'var(--glow, #ffcf8a)' }} strokeWidth="2" opacity=".5" />
      <text x="160" y="22" textAnchor="middle" fontFamily="Saira Condensed" fontSize="14" fill="#fff" opacity=".85">Ronda {Math.max(1, shown)}</text>
      {c.farol && <g transform="translate(290 118)"><path d="M-6 0 L-4 -30 L4 -30 L6 0 Z" fill="#E8CA99" /><circle cy="-34" r="5" fill="#ffd59a" /></g>}
      {side(c.attacker, start.att, lostBefore('attLoss'), last ? last.attLoss : 0, true)}
      {side(def, start.def, lostBefore('defLoss'), last ? last.defLoss : 0, false)}
      {last && beams(last.defLoss, true)}{last && beams(last.attLoss, false)}
    </svg>
  );
}

/** Expansão Sangue Novo: o capitão escolhe 3 de 5 líderes. */
function DraftPick({ view, me, captain, onPick }: { view: View; me: Faction; captain: boolean; onPick: (ids: string[]) => void }) {
  const [sel, setSel] = useState<string[]>([]); const [info, setInfo] = useState<string | null>(null);
  const done = view.roster[me].length > 0;
  const pool = poolOf(me);
  if (done || !captain) return <section className="scr"><div className="end-top"><Lume size={90} className="lume-hero" /><h1>{done ? 'Tripulação pronta' : 'O capitão escolhe'}</h1><p className="sub">{done ? `À espera ${me === 'liga' ? 'da Hegemonia' : 'da Liga'}.` : 'O primeiro comandante da tua fação escolhe os 3 líderes.'}</p><span className="spin" /></div></section>;
  return (
    <section className="scr">
      <div className="bar"><span /><h2>Escolhe 3 líderes</h2><Info title="Sangue Novo"><p>Cada fação leva 3 dos 5 líderes. As missões exclusivas só aparecem se o líder for escolhido.</p></Info></div>
      <div className="form">
        <div className="draft">{pool.map(l => {
          const on = sel.includes(l.id);
          return <div key={l.id} className="draft-wrap"><button className="draft-card" aria-pressed={on} disabled={!on && sel.length >= 3} onClick={() => { setSel(on ? sel.filter(x => x !== l.id) : [...sel, l.id]); sound.select(); }}>
            <Portrait id={l.id} size={76} />
            <span className="tx"><b>{l.name}{l.exp ? <em>novo</em> : null}</b><span className="bars"><i style={{ width: `${l.comando * 33}%` }} /><i className="b" style={{ width: `${l.intriga * 33}%` }} /></span>
              <span className="st">Comando {l.comando} · Intriga {l.intriga}</span>{l.ability && <span className="ab">{l.ability}</span>}</span>
          </button><button className="draft-info" aria-label={`Ficha de ${l.name}`} onClick={() => setInfo(l.id)}>Ficha</button></div>;
        })}</div>
      </div>
      {info && <LeaderSheet id={info} onClose={() => setInfo(null)} />}
      <div className="actions one"><button className="btn" disabled={sel.length !== 3} onClick={() => onPick(sel)}>{sel.length === 3 ? 'Confirmar tripulação' : `Escolhe mais ${3 - sel.length}`}</button></div>
    </section>
  );
}
