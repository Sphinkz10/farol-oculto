// Ecrãs da Fuga do Farol: início, mapa de setores, encontros, mercado, estaleiro, recompensas e fim.
import React, { useEffect, useState } from 'react';
import {
  Run, RNode, newRun, loadRun, saveRun, jump, reachable, node, finishBattle, takeReward, choose, leave, buy, yard,
  KIND_NAME, KIND_HELP, PRICE, recruitable, liveCrew, leaderName, deckCounts, cardsOfLeader,
} from '../../fuga/run';
import { ENC } from '../../fuga/encontros';
import { COUNTER, RANKS, HUNTER_LINES, loadHunter, saveHunter } from '../../fuga/cacador';
import type { Match } from '../../engine/modes';
import { cardOf } from '../../data/cartas';
import { CardFace } from './Cartas';
import { NodeGlyph, HunterArt, SceneArt } from './arte';
import { Sheet } from '../kit';
import { Icon } from '../art';
import { PortraitArt } from '../portraits';
import { Ficha } from '../Ficha';
import { sound } from '../sound';

type BattleRender = (m: Match, onChange: (m: Match) => void, onDone: (m: Match) => void, onExit: () => void) => React.ReactNode;

export function Fuga({ onExit, renderBattle }: { onExit: () => void; renderBattle: BattleRender }) {
  const [run, setRunRaw] = useState<Run | null>(() => loadRun());
  const [scene, setScene] = useState<{ k: 'jump'; name: string; kind: RNode['kind'] } | { k: 'hunter'; boss: boolean; learned: string[] } | null>(null);
  const [sheet, setSheet] = useState<'deck' | 'crew' | 'diary' | 'hunter' | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const setRun = (r: Run | null) => { setRunRaw(r); saveRun(r); if (r) saveHunter(r.hunter); setErr(null); };
  const tryRun = (f: () => Run) => { try { setRun(f()); } catch (e) { setErr((e as Error).message); } };

  if (!run) return <FugaStart onBack={onExit} onStart={() => { const r = newRun(Math.floor(Math.random() * 1e9)); setRun(r); setScene({ k: 'hunter', boss: false, learned: [] }); }} />;

  const st = run.stage;
  if (st.k === 'battle' && !scene) return <>{renderBattle(st.match, m => setRun({ ...run, stage: { ...st, match: m } }), m => setRun(finishBattle(run, m)), onExit)}</>;

  const goNode = (id: string) => {
    const n = node(run, id);
    const next = jump(run, id); setRun(next); sound.move();
    setScene({ k: 'jump', name: KIND_NAME[n.kind], kind: n.kind });
    setTimeout(() => setScene(n.kind === 'elite' || n.kind === 'bloqueio' ? { k: 'hunter', boss: n.kind === 'bloqueio', learned: [] } : null), 1400);
  };

  return (
    <section className="scr fuga">
      <div className="bar"><button className="icon-btn" onClick={onExit} aria-label="Voltar ao Início">{Icon.back}</button><h2>A Fuga do Farol</h2><button className="icon-btn" onClick={() => setSheet('diary')} aria-label="Diário de bordo">{Icon.log}</button></div>
      <ResBar run={run} onDeck={() => setSheet('deck')} onCrew={() => setSheet('crew')} onHunter={() => setSheet('hunter')} />
      {err && <p className="c-body" role="alert" style={{ color: '#ffb4a0' }}>{err}</p>}
      {st.k === 'map' && <SectorMap run={run} onPick={goNode} />}
      {st.k === 'reward' && <Reward run={run} onPick={c => { setRun(takeReward(run, c)); sound.success(); }} />}
      {st.k === 'event' && <EventView run={run} onChoose={i => tryRun(() => choose(run, i))} onLeave={() => setRun(leave(run))} />}
      {st.k === 'shop' && <Shop run={run} onBuy={w => tryRun(() => buy(run, w))} onLeave={() => setRun(leave(run))} />}
      {st.k === 'yard' && <Yard run={run} onDo={w => tryRun(() => yard(run, w))} onLeave={() => setRun(leave(run))} />}
      {st.k === 'end' && <End run={run} onNew={() => { setRun(newRun(Math.floor(Math.random() * 1e9), loadHunter())); }} onHome={() => { setRun(null); onExit(); }} />}

      {scene?.k === 'jump' && <div className="jump-scene" role="status" onClick={() => setScene(null)}><div className="streaks" /><div className="js-tx"><span className="ic"><NodeGlyph kind={scene.kind} size={34} /></span><b>{scene.name}</b><span>{run.sector}</span></div></div>}
      {scene?.k === 'hunter' && <HunterSpeech run={run} boss={scene.boss} onGo={() => setScene(null)} />}
      {sheet === 'deck' && <Sheet title={`Baralho · ${run.deck.length} cartas`} onClose={() => setSheet(null)}><div className="deck-grid">{deckCounts(run.deck).map(([c, n]) => <div key={c} className="deck-cell"><CardFace id={c} compact />{n > 1 && <span className="n">×{n}</span>}</div>)}</div></Sheet>}
      {sheet === 'crew' && <CrewSheet run={run} onClose={() => setSheet(null)} />}
      {sheet === 'hunter' && <Sheet title={run.hunter.name} onClose={() => setSheet(null)}><HunterCard run={run} /></Sheet>}
      {sheet === 'diary' && <Sheet title="Diário de bordo" onClose={() => setSheet(null)}><ol className="diary">{run.diary.map((d, i) => <li key={i}>{d.text}</li>)}</ol></Sheet>}
    </section>
  );
}

function FugaStart({ onBack, onStart }: { onBack: () => void; onStart: () => void }) {
  const h = loadHunter();
  return (
    <section className="scr fuga">
      <div className="bar"><button className="icon-btn" onClick={onBack} aria-label="Voltar">{Icon.back}</button><h2>A Fuga do Farol</h2><span /></div>
      <div className="fuga-hero"><SceneArt scene="salto" /><div className="fh-tx"><b>Leva o Farol até ao Portal de Vau.</b><span>4 saltos pela {`Orla de Ferrum`} e o Bloqueio final. Cerca de 20 minutos.</span></div></div>
      <div className="list">
        <div className="it"><span className="k">Rota</span><span>Escolhes o caminho no mapa de setores: patrulhas, encontros, mercado, estaleiro.</span></div>
        <div className="it"><span className="k">Cartas</span><span>Cada líder traz as suas. Em cada ronda compras 4 e tens 3 de energia.</span></div>
        <div className="it"><span className="k">Perigo</span><span>Se o casco do Farol chegar a 0, a fuga acaba. Quem cai em combate não volta.</span></div>
      </div>
      <div className="hunter-mini"><HunterArt size={64} /><div><b>{h.name}</b><span>{RANKS[h.rank]} · {h.counters.length ? `conhece ${h.counters.length} hábito${h.counters.length > 1 ? 's' : ''} teu${h.counters.length > 1 ? 's' : ''}` : 'ainda não te conhece'}</span></div></div>
      <button className="btn wide play-big" onClick={onStart}>Começar a fuga</button>
    </section>
  );
}

function ResBar({ run, onDeck, onCrew, onHunter }: { run: Run; onDeck: () => void; onCrew: () => void; onHunter: () => void }) {
  return (
    <div className="resbar">
      <div className="hull" aria-label={`Casco ${run.casco} de ${run.cascoMax}`}><span className="lbl">Casco</span><div className="hb">{Array.from({ length: run.cascoMax }, (_, i) => <i key={i} className={i < run.casco ? 'on' : ''} />)}</div><b>{Math.max(0, run.casco)}</b></div>
      <div className="res"><span title="Combustível">⛽ {run.comb}</span><span title="Créditos">◈ {run.cred}</span><span title="Esperança">✦ {run.hope}</span></div>
      <div className="res-btns">
        <button onClick={onDeck}>Baralho <b>{run.deck.length}</b></button>
        <button onClick={onCrew}>Tripulação <b>{liveCrew(run).length}</b></button>
        <button onClick={onHunter}>Caçador <b>{RANKS[run.hunter.rank].slice(0, 3)}</b></button>
      </div>
    </div>
  );
}

function SectorMap({ run, onPick }: { run: Run; onPick: (id: string) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const can = new Set(reachable(run)); const W = 340, H = 430, layers = 5;
  const pos = (n: RNode) => ({ x: 40 + n.x * (W - 80), y: H - 40 - n.layer * ((H - 80) / (layers - 1)) });
  const S = sel ? node(run, sel) : null;
  return (
    <div className="sector">
      <p className="sec-hint">{run.at ? 'Escolhe o próximo salto.' : 'Escolhe o primeiro salto.'} <span>Cada salto gasta 1 de combustível.</span></p>
      <svg viewBox={`0 0 ${W} ${H}`} className="sector-map" role="img" aria-label="Mapa de setores">
        <defs><radialGradient id="sm-bg" cx=".5" cy=".1" r=".9"><stop offset="0" stopColor="#3a1820" /><stop offset="1" stopColor="#07090c" stopOpacity="0" /></radialGradient></defs>
        <rect width={W} height={H} fill="url(#sm-bg)" />
        {run.nodes.flatMap(n => n.next.map(m => { const a = pos(n), b = pos(node(run, m)); const walked = run.visited.includes(n.id) && run.visited.includes(m); const open = run.at === n.id && can.has(m); return <line key={n.id + m} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={`sm-link ${walked ? 'walked' : ''} ${open ? 'open' : ''}`} />; }))}
        {run.nodes.map(n => { const p = pos(n); const v = run.visited.includes(n.id); const here = run.at === n.id; const ok = can.has(n.id);
          return <g key={n.id} className={`sm-node ${n.kind} ${v ? 'done' : ''} ${ok ? 'ok' : ''} ${here ? 'here' : ''} ${sel === n.id ? 'sel' : ''}`} transform={`translate(${p.x} ${p.y})`} onClick={() => ok && setSel(n.id)} role={ok ? 'button' : undefined} aria-label={`${KIND_NAME[n.kind]}${ok ? ', disponível' : ''}`}>
            {ok && <circle r={n.kind === 'bloqueio' ? 34 : 27} className="sm-glow" />}
            <circle r={n.kind === 'bloqueio' ? 26 : 20} className="sm-disc" />
            <g transform={`translate(${n.kind === 'bloqueio' ? -15 : -12} ${n.kind === 'bloqueio' ? -15 : -12})`}><NodeGlyph kind={n.kind} size={n.kind === 'bloqueio' ? 30 : 24} /></g>
            {here && <path d="M0 -36 l7 -10 h-14 z" className="sm-here" />}
          </g>; })}
        <text x={W / 2} y={18} textAnchor="middle" className="sm-label">PORTAL DE VAU</text>
      </svg>
      {S && <Sheet title={KIND_NAME[S.kind]} onClose={() => setSel(null)} foot={<button className="btn wide" onClick={() => { setSel(null); onPick(S.id); }}>Saltar para aqui</button>}>
        <div className="node-help"><span className={`nh-ic ${S.kind}`}><NodeGlyph kind={S.kind} size={30} /></span><p>{KIND_HELP[S.kind]}</p></div>
        {(S.kind === 'elite' || S.kind === 'bloqueio') && <p className="note">O Caçador está aqui ({RANKS[Math.min(3, run.hunter.rank + (S.kind === 'bloqueio' ? 2 : 0))]}).{run.hunter.counters.length ? ` Já conhece: ${run.hunter.counters.map(c => COUNTER[c].name).join(', ')}.` : ''}</p>}
        {run.comb === 0 && <p className="note" style={{ color: '#ffb4a0' }}>Sem combustível: este salto custa 2 de casco.</p>}
      </Sheet>}
    </div>
  );
}

function HunterCard({ run }: { run: Run }) {
  const h = run.hunter;
  return <div className="hunter-card">
    <div className="hc-top"><HunterArt size={88} /><div><b>{h.name}</b><span>{RANKS[h.rank]} da Hegemonia</span><span className="lead-in">Vitórias sobre ti: {h.wins} · derrotas: {h.defeats}</span></div></div>
    <p className="sec-t">O que já sabe de ti</p>
    {h.counters.length ? <div className="list">{h.counters.map(c => <div key={c} className="it"><span style={{ flex: 1 }}><b>{COUNTER[c].name}</b><br /><span className="lead-in">{COUNTER[c].text}</span></span></div>)}</div> : <p className="lead-in">Nada ainda. Se repetires um hábito 3 vezes (esconder na Orla, Saltar, Truques), ele aprende uma resposta.</p>}
    <p className="sec-t">Hábitos que está a observar</p>
    <div className="habits">{(['orla', 'saltos', 'truques'] as const).map(k => <div key={k}><span>{({ orla: 'Esconder na Orla', saltos: 'Saltar', truques: 'Truques' })[k]}</span><div className="hb">{[0, 1, 2].map(i => <i key={i} className={i < Math.min(3, h.habits[k]) ? 'on' : ''} />)}</div></div>)}</div>
  </div>;
}

function HunterSpeech({ run, boss, onGo }: { run: Run; boss: boolean; onGo: () => void }) {
  const h = run.hunter; const first = run.battles === 0 && !boss && run.visited.length === 0;
  const line = first ? HUNTER_LINES.intro : boss ? HUNTER_LINES.boss : h.counters.length ? COUNTER[h.counters[h.counters.length - 1]].line : HUNTER_LINES.elite;
  return (
    <div className="hunter-speech" role="dialog" aria-label="O Caçador fala">
      <div className="hs-card">
        <HunterArt size={120} />
        <span className="hs-rank">{RANKS[Math.min(3, h.rank + (boss ? 2 : 0))]} {h.name}</span>
        <p className="hs-line">«{line}»</p>
        {!first && h.counters.length > 0 && <p className="note">Contra ti traz: {h.counters.map(c => COUNTER[c].name).join(', ')}.</p>}
        <button className="btn wide" onClick={onGo}>{first ? 'Fugir' : 'Enfrentá-lo'}</button>
      </div>
    </div>
  );
}

function Reward({ run, onPick }: { run: Run; onPick: (c: string | null) => void }) {
  const st = run.stage as Extract<Run['stage'], { k: 'reward' }>;
  return (
    <div className="stage-pane">
      <h3 className={`res-title ${st.won ? 'won' : 'lost'}`}>{st.won ? 'Partida ganha' : 'Partida perdida'}</h3>
      <ul className="notes">{st.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
      {st.learned.length > 0 && <div className="learned">{st.learned.map(c => <p key={c}><b>O Caçador aprendeu «{COUNTER[c].name}».</b> {COUNTER[c].text}</p>)}</div>}
      {st.picks.length > 0 ? <>
        <p className="sec-t">Escolhe uma carta para o baralho</p>
        <div className="pick-row">{st.picks.map(c => <button key={c} className="pick" onClick={() => onPick(c)}><CardFace id={c} compact /></button>)}</div>
        <button className="btn sec wide" onClick={() => onPick(null)}>Não levar nenhuma</button>
      </> : <button className="btn wide" onClick={() => onPick(null)}>Voltar ao mapa</button>}
    </div>
  );
}

function EventView({ run, onChoose, onLeave }: { run: Run; onChoose: (i: number) => void; onLeave: () => void }) {
  const st = run.stage as Extract<Run['stage'], { k: 'event' }>; const e = ENC[st.ev];
  return (
    <div className="stage-pane event">
      <div className="ev-art"><SceneArt scene={e.scene} /></div>
      <h3>{e.title}</h3>
      <p className="ev-text">{e.text}</p>
      {st.result ? <><p className="ev-result">{st.result}</p><button className="btn wide" onClick={onLeave}>Continuar</button></>
        : <div className="choices">{e.choices.map((c, i) => { const ok = !c.need || c.need(run); return <button key={i} className="choice" disabled={!ok} onClick={() => onChoose(i)}><b>{c.label}</b>{(c.cost || (!ok && c.needText)) && <span>{!ok && c.needText ? c.needText : c.cost}</span>}</button>; })}</div>}
    </div>
  );
}

function Shop({ run, onBuy, onLeave }: { run: Run; onBuy: (w: { card?: string; repair?: boolean; recruit?: string; remove?: string }) => void; onLeave: () => void }) {
  const st = run.stage as Extract<Run['stage'], { k: 'shop' }>; const [rm, setRm] = useState(false);
  return (
    <div className="stage-pane">
      <h3>Mercado de Vau Baixo</h3>
      <p className="lead-in">Tens {run.cred} créditos.</p>
      <div className="pick-row">{st.stock.map(c => { const p = cardOf(c).rare ? PRICE.rare : PRICE.card; const got = st.bought.includes(c); return <button key={c} className="pick" disabled={got || run.cred < p} onClick={() => onBuy({ card: c })}><CardFace id={c} compact /><span className="price">{got ? 'Comprada' : `${p} créditos`}</span></button>; })}</div>
      <div className="shop-list">
        <button className="choice" disabled={run.cred < PRICE.repair || run.casco >= run.cascoMax} onClick={() => onBuy({ repair: true })}><b>Reparar o casco (+3)</b><span>{PRICE.repair} créditos</span></button>
        {recruitable(run).map(id => <button key={id} className="choice" disabled={run.cred < PRICE.recruit || liveCrew(run).length >= 4} onClick={() => onBuy({ recruit: id })}><b>Recrutar {leaderName(id)}</b><span>{PRICE.recruit} créditos · traz {cardsOfLeader(id).map(c => cardOf(c).name).join(' e ')}</span></button>)}
        <button className="choice" disabled={run.cred < PRICE.remove || run.deck.length <= 6} onClick={() => setRm(true)}><b>Tirar uma carta do baralho</b><span>{PRICE.remove} créditos</span></button>
      </div>
      <button className="btn wide" onClick={onLeave}>Sair do mercado</button>
      {rm && <DeckPick run={run} title="Que carta sai?" onPick={c => { onBuy({ remove: c }); setRm(false); }} onClose={() => setRm(false)} />}
    </div>
  );
}

function Yard({ run, onDo, onLeave }: { run: Run; onDo: (w: { repair?: boolean; upgrade?: string; remove?: string }) => void; onLeave: () => void }) {
  const st = run.stage as Extract<Run['stage'], { k: 'yard' }>; const [pickFor, setPickFor] = useState<'upgrade' | 'remove' | null>(null);
  return (
    <div className="stage-pane">
      <h3>Estaleiro de Ferrum</h3>
      {st.done ? <><p className="ev-result">{st.done}</p><button className="btn wide" onClick={onLeave}>Voltar ao mapa</button></> : <>
        <p className="lead-in">Só há tempo para uma coisa.</p>
        <div className="shop-list">
          <button className="choice" onClick={() => onDo({ repair: true })}><b>Reparar o casco</b><span>+4 de casco (tens {run.casco} de {run.cascoMax})</span></button>
          <button className="choice" onClick={() => setPickFor('upgrade')}><b>Melhorar uma carta</b><span>Passa a custar menos 1 de energia</span></button>
          <button className="choice" disabled={run.deck.length <= 6} onClick={() => setPickFor('remove')}><b>Tirar uma carta</b><span>Um baralho mais curto traz as boas mais vezes</span></button>
        </div>
      </>}
      {pickFor && <DeckPick run={run} title={pickFor === 'upgrade' ? 'Que carta melhoras?' : 'Que carta sai?'} filter={pickFor === 'upgrade' ? c => !c.endsWith('+') : undefined} onPick={c => { onDo(pickFor === 'upgrade' ? { upgrade: c } : { remove: c }); setPickFor(null); }} onClose={() => setPickFor(null)} />}
    </div>
  );
}

function DeckPick({ run, title, filter, onPick, onClose }: { run: Run; title: string; filter?: (c: string) => boolean; onPick: (c: string) => void; onClose: () => void }) {
  return <Sheet title={title} onClose={onClose}><div className="deck-grid">{deckCounts(run.deck).filter(([c]) => !filter || filter(c)).map(([c, n]) => <button key={c} className="deck-cell pick" onClick={() => onPick(c)}><CardFace id={c} compact />{n > 1 && <span className="n">×{n}</span>}</button>)}</div></Sheet>;
}

function CrewSheet({ run, onClose }: { run: Run; onClose: () => void }) {
  const [f, setF] = useState<string | null>(null);
  const moralTx = { alta: 'Moral alta: as cartas dele custam menos 1', normal: 'Moral normal', baixa: 'Moral baixa: as cartas dele custam mais 1' };
  return <Sheet title="Tripulação" onClose={onClose}>
    <div className="roster">{run.crew.map(c => <button key={c.id} className={`roster-row liga ${c.fallen ? 'fallen' : ''}`} onClick={() => setF(c.id)}>
      <PortraitArt id={c.id} size={56} />
      <span className="tx"><b>{leaderName(c.id)}</b><span>{c.fallen ? 'Caiu nesta fuga' : moralTx[c.moral]}</span><span>{c.fallen ? '' : `Ferimentos ${c.wounds} de 2${c.wounds === 2 ? ' · mais um e cai' : ''}`}</span></span>
    </button>)}</div>
    {f && <Sheet title={leaderName(f)} onClose={() => setF(null)}><Ficha id={f} compact /></Sheet>}
  </Sheet>;
}

function End({ run, onNew, onHome }: { run: Run; onNew: () => void; onHome: () => void }) {
  const st = run.stage as Extract<Run['stage'], { k: 'end' }>;
  useEffect(() => { (st.won ? sound.success : sound.alarm)(); }, []);
  return (
    <div className="stage-pane end-run">
      <div className="ev-art"><SceneArt scene="fim" /></div>
      <h3 className={`res-title ${st.won ? 'won' : 'lost'}`}>{st.won ? 'O Farol escapou' : 'O Farol apagou-se'}</h3>
      <p className="ev-text">{st.why}</p>
      <div className="score-row"><div><b>{run.score}</b><span>pontos</span></div><div><b>{run.battles}</b><span>partidas</span></div><div><b>{liveCrew(run).length}</b><span>tripulantes</span></div></div>
      <p className="sec-t">Diário de bordo</p>
      <ol className="diary">{run.diary.map((d, i) => <li key={i}>{d.text}</li>)}</ol>
      <div className="two-btn"><button className="btn sec" onClick={onHome}>Início</button><button className="btn" onClick={onNew}>Nova fuga</button></div>
    </div>
  );
}
