// Navegação: abertura (ponte de comando) → modo → sala → partida, a solo ou com amigos.
import React, { useEffect, useMemo, useState } from 'react';
import { createMatch, applyMatch, viewMatch, botStep, winnerOf, Match, Mode, MODES, MatchAction, Seat } from '../engine/modes';
import { TEAMS } from '../engine/contratos';
import { Action } from '../engine/game';
import { FarolGame, Settings } from './FarolGame';
import { RotasGame, teamColor } from './RotasGame';
import { Lume, Icon, Emblem } from './art';
import { Sheet, Toggle } from './kit';
import { useNet, PubRoom, savedRoom, savedName, rememberName } from './net';
import { sound } from './sound';

type Screen = { k: 'menu' } | { k: 'mode'; friends: boolean } | { k: 'join'; code?: string } | { k: 'solo' } | { k: 'room' };
interface Solo { match: Match; seat: number; settings: Settings }
const SK = 'farol-solo-v2';
const loadSolo = (): Solo | null => { try { const s = localStorage.getItem(SK); return s ? JSON.parse(s) : null; } catch { return null; } };
const saveSolo = (s: Solo | null) => { try { s ? localStorage.setItem(SK, JSON.stringify(s)) : localStorage.removeItem(SK); } catch { /* */ } };
const inviteCode = () => { const m = location.pathname.match(/\/s\/([A-Z0-9]{4,6})/i); return m ? m[1].toUpperCase() : null; };
const hosted = !/claude/.test(location.hostname);

export default function App() {
  const invite = inviteCode();
  const [screen, setScreen] = useState<Screen>(invite ? { k: 'join', code: invite } : { k: 'menu' });
  const [solo, setSolo] = useState<Solo | null>(() => loadSolo());
  const [settings, setSettings] = useState<Settings>(() => loadSolo()?.settings ?? { diff: 'veterano', brief: false, sound: true });
  const net = useNet(hosted);
  useEffect(() => { sound.setOn(settings.sound); }, [settings.sound]);
  useEffect(() => { if (net.room && screen.k === 'join') setScreen({ k: 'room' }); }, [net.room]);
  useEffect(() => { if (net.gone && (screen.k === 'room' || screen.k === 'join')) { setScreen({ k: 'join' }); } }, [net.gone]);
  useEffect(() => { document.body.className = 'f-liga'; }, [screen.k]);
  const go = (s: Screen) => { sound.unlock(); setScreen(s); if (s.k === 'menu' && hosted && location.pathname !== '/') history.replaceState(null, '', '/'); };
  useEffect(() => { if (screen.k === 'room' && net.room && hosted && location.pathname !== `/s/${net.room.code}`) history.replaceState(null, '', `/s/${net.room.code}`); }, [screen.k, net.room?.code]);

  const startSolo = (mode: Mode, layout: string, mySeat: number, s: Settings) => {
    const L = MODES[mode].layouts.find(l => l.id === layout)!;
    const seats: Seat[] = L.teams.map((team, i) => ({ name: i === mySeat ? 'Tu' : `Bot ${i + 1}`, bot: i !== mySeat, team }));
    const sv: Solo = { match: createMatch(mode, seats, (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, s.diff), seat: mySeat, settings: s };
    setSolo(sv); saveSolo(sv); setSettings(s); go({ k: 'solo' });
  };

  let body: React.ReactNode;
  if (screen.k === 'menu') body = <Menu solo={solo} room={net.room && savedRoom() ? net.room : null} online={hosted && net.online !== 'unavailable'}
    onSolo={() => go({ k: 'mode', friends: false })} onFriends={() => go({ k: 'mode', friends: true })} onCode={() => go({ k: 'join' })}
    onResumeSolo={() => go({ k: 'solo' })} onResumeRoom={() => go({ k: 'room' })} />;
  else if (screen.k === 'mode') body = <ModeScreen friends={screen.friends} settings={settings} onBack={() => go({ k: 'menu' })}
    onSolo={startSolo} onCreate={(mode, layout, diff, name) => { rememberName(name); net.send({ t: 'create', mode, layout, diff, name }); go({ k: 'room' }); }} />;
  else if (screen.k === 'join') body = <JoinScreen code={screen.code} err={net.gone ? 'Essa sala já não existe. Pede um convite novo.' : net.err} online={net.online} onBack={() => go({ k: 'menu' })}
    onJoin={(code, name) => { rememberName(name); net.send({ t: 'join', code, name }); }} />;
  else if (screen.k === 'solo' && solo) body = <SoloGame key={solo.match.seed} solo={solo} settings={settings}
    setSettings={s => { setSettings(s); const n = { ...solo, settings: s }; setSolo(n); saveSolo(n); }}
    onChange={m => { const n = { ...solo, match: m }; setSolo(n); saveSolo(winnerOf(m) ? null : n); }}
    onExit={() => go({ k: 'menu' })} onRematch={() => go({ k: 'mode', friends: false })} />;
  else if (screen.k === 'room') {
    if (!net.room) body = <Waiting text={net.online === 'on' ? 'A abrir a sala…' : 'A ligar ao servidor…'} onBack={() => { net.leave(); go({ k: 'menu' }); }} />;
    else if (net.room.status === 'playing' && net.sv) body = <OnlineGame room={net.room} sv={net.sv} net={net} settings={settings} setSettings={setSettings} onExit={() => go({ k: 'menu' })} />;
    else body = <RoomScreen room={net.room} err={net.err} online={net.online} send={net.send} onLeave={() => { net.leave(); go({ k: 'menu' }); }} />;
  } else body = <Waiting text="A carregar…" onBack={() => go({ k: 'menu' })} />;
  return <div id="app">{body}</div>;
}

function Waiting({ text, onBack }: { text: string; onBack: () => void }) {
  return <section className="scr"><div className="end-top"><Lume size={90} className="lume-hero" /><p className="sub">{text}</p></div><button className="btn sec wide" onClick={onBack}>Voltar ao início</button></section>;
}

// ================= Abertura: ponte de comando =================
function Menu({ solo, room, online, onSolo, onFriends, onCode, onResumeSolo, onResumeRoom }: { solo: Solo | null; room: PubRoom | null; online: boolean; onSolo: () => void; onFriends: () => void; onCode: () => void; onResumeSolo: () => void; onResumeRoom: () => void }) {
  const [how, setHow] = useState(false);
  const soloLive = solo && !winnerOf(solo.match) ? solo : null;
  return (
    <section className="scr">
      <div className="menu-top">
        <Lume size={104} className="lume-hero" />
        <div className="logo"><span className="k">Uma caça entre estrelas</span><h1>Farol Oculto</h1></div>
        <p className="pitch">Esconde, caça, entrega e trai. Três modos para jogar sozinho ou com amigos.</p>
      </div>
      <div className="menu-actions">
        {room && <button className="btn wide" onClick={onResumeRoom}>Voltar à sala {room.code}{room.status === 'playing' ? ' · a jogar' : ''}</button>}
        {!room && soloLive && <button className="btn wide" onClick={onResumeSolo}>Retomar · {MODES[soloLive.match.mode].name} · ronda {soloLive.match.mode === 'equipas' ? soloLive.match.farol!.round : soloLive.match.rotas!.round}</button>}
        <button className={`btn wide ${room || soloLive ? 'sec' : ''}`} onClick={onFriends} disabled={!online}>Jogar com amigos</button>
        <button className="btn sec wide" onClick={onSolo}>Jogar a solo</button>
        <div className="row2"><button className="linkish" onClick={onCode} disabled={!online}>Tenho um código</button><button className="linkish" onClick={() => setHow(true)}>Como jogar</button></div>
        {!online && <p className="foot-note">Jogar com amigos funciona no endereço público do jogo.</p>}
      </div>
      {how && <Sheet title="Como jogar" onClose={() => setHow(false)} foot={<button className="btn wide" onClick={() => setHow(false)}>Percebi</button>}>
        <div className="list">{(Object.keys(MODES) as Mode[]).map(m => <div key={m} className="it"><span className="k">{MODES[m].name}</span><span>{MODES[m].line} {MODES[m].win}</span></div>)}</div>
      </Sheet>}
    </section>
  );
}

// ================= Escolha de modo =================
function ModeScreen({ friends, settings, onBack, onSolo, onCreate }: { friends: boolean; settings: Settings; onBack: () => void; onSolo: (m: Mode, l: string, seat: number, s: Settings) => void; onCreate: (m: Mode, l: string, d: Settings['diff'], name: string) => void }) {
  const [mode, setMode] = useState<Mode>('equipas');
  const [layout, setLayout] = useState<Record<Mode, string>>({ equipas: '1x1', guerra: '4x1', livre: '4' });
  const [seat, setSeat] = useState(0);
  const [s, setS] = useState(settings);
  const [name, setName] = useState(savedName());
  const [more, setMore] = useState(false);
  const L = MODES[mode].layouts.find(l => l.id === layout[mode])!;
  const myTeams = [...new Set(L.teams)];
  useEffect(() => setSeat(0), [mode, layout]);
  return (
    <section className="scr">
      <div className="bar"><button className="icon-btn" onClick={onBack} aria-label="Voltar">{Icon.back}</button><h2>{friends ? 'Jogar com amigos' : 'Jogar a solo'}</h2><span /></div>
      <div className="form">
        {friends && <div className="field"><div className="lbl">O teu nome</div><input className="inp" value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Como te vão ver na sala" /></div>}
        <div className="field"><div className="lbl">Modo</div>
          <div className="opts">{(Object.keys(MODES) as Mode[]).map(m => (
            <button key={m} className="opt" aria-pressed={mode === m} onClick={() => { setMode(m); sound.select(); }}>
              <ModeIcon m={m} /><span className="tx"><b>{MODES[m].name}</b><span>{MODES[m].line}</span></span>
            </button>))}</div>
        </div>
        <div className="field"><div className="lbl">Lugares</div>
          <div className="seg wrap" role="group">{MODES[mode].layouts.map(l => <button key={l.id} aria-pressed={layout[mode] === l.id} onClick={() => setLayout({ ...layout, [mode]: l.id })}>{l.label}</button>)}</div>
          <p className="hint">{MODES[mode].win}</p>
        </div>
        {!friends && mode !== 'livre' && <div className="field"><div className="lbl">O teu lado</div>
          <div className="seg wrap" role="group">{myTeams.map(t => <button key={t} aria-pressed={L.teams[seat] === t} onClick={() => setSeat(L.teams.indexOf(t))}>{mode === 'guerra' ? TEAMS[t].name : t === 'liga' ? 'Liga Livre' : 'Hegemonia'}</button>)}</div>
          {mode === 'guerra' && <p className="hint">{TEAMS[L.teams[seat]].trait}</p>}
        </div>}
        <button className="linkish" onClick={() => setMore(!more)} aria-expanded={more}>{more ? 'Menos opções' : 'Mais opções: bots, som e animações'}</button>
        {more && <div className="field" style={{ display: 'grid', gap: 8 }}>
          <div className="seg" role="group" aria-label="Dificuldade dos bots"><button aria-pressed={s.diff === 'cadete'} onClick={() => setS({ ...s, diff: 'cadete' })}>Bots cadetes</button><button aria-pressed={s.diff === 'veterano'} onClick={() => setS({ ...s, diff: 'veterano' })}>Bots veteranos</button></div>
          <Toggle label="Modo breve" hint="Combates sem animação" on={s.brief} onChange={v => setS({ ...s, brief: v })} />
          <Toggle label="Som" hint="Efeitos e ambiente da ponte" on={s.sound} onChange={v => setS({ ...s, sound: v })} />
        </div>}
      </div>
      {friends ? <button className="btn wide" disabled={!name.trim()} onClick={() => onCreate(mode, layout[mode], s.diff, name.trim())}>{name.trim() ? 'Criar sala' : 'Escreve o teu nome'}</button>
        : <button className="btn wide" onClick={() => onSolo(mode, layout[mode], seat, s)}>Começar · {L.label}</button>}
    </section>
  );
}
function ModeIcon({ m }: { m: Mode }) {
  if (m === 'equipas') return <span className="mi"><Emblem f="liga" size={20} /><Emblem f="heg" size={20} /></span>;
  if (m === 'guerra') return <span className="mi">{['liga', 'heg', 'cor', 'mer'].map(t => <i key={t} style={{ background: TEAMS[t].color }} />)}</span>;
  return <span className="mi">{['#D7773F', '#9a4453', '#4f7fa8', '#c9a640', '#5aa36f', '#7d5ab5'].map(c => <i key={c} className="sm" style={{ background: c }} />)}</span>;
}

// ================= Entrar com código =================
function JoinScreen({ code: initial, err, online, onBack, onJoin }: { code?: string; err: string | null; online: string; onBack: () => void; onJoin: (c: string, n: string) => void }) {
  const [code, setCode] = useState(initial ?? ''); const [name, setName] = useState(savedName());
  const ok = code.trim().length >= 4 && name.trim().length > 0 && online === 'on';
  return (
    <section className="scr">
      <div className="bar"><button className="icon-btn" onClick={onBack} aria-label="Voltar">{Icon.back}</button><h2>{initial ? 'Convite recebido' : 'Entrar numa sala'}</h2><span /></div>
      <div className="form">
        {initial ? <div className="note">Foste convidado para a sala <b>{initial}</b>. Escreve o teu nome para entrar.</div> : null}
        {!initial && <div className="field"><div className="lbl">Código da sala</div><input className="inp code" value={code} maxLength={6} autoCapitalize="characters" autoComplete="off" onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="ABCDE" /></div>}
        <div className="field"><div className="lbl">O teu nome</div><input className="inp" value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Como te vão ver na sala" /></div>
        {err && <div className="note" role="alert" style={{ borderLeftColor: '#ffb4a0' }}>{err}</div>}
        {online !== 'on' && <p className="hint">A ligar ao servidor…</p>}
      </div>
      <button className="btn wide" disabled={!ok} onClick={() => onJoin(code.trim(), name.trim())}>Entrar na sala</button>
    </section>
  );
}

// ================= Sala =================
function RoomScreen({ room, err, online, send, onLeave }: { room: PubRoom; err: string | null; online: string; send: (m: object) => void; onLeave: () => void }) {
  const [setup, setSetup] = useState(false); const [copied, setCopied] = useState(false);
  const host = room.host === room.you; const me = room.seats[room.you];
  const L = MODES[room.mode].layouts.find(l => l.id === room.layout)!;
  const teams = [...new Set(L.teams)];
  const missing = room.seats.filter(s => !s.bot && (!s.taken || !s.ready));
  const link = `${location.origin}/s/${room.code}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } };
  const label = (t: string) => room.mode === 'livre' ? null : room.mode === 'guerra' ? TEAMS[t].name : t === 'liga' ? 'Liga Livre' : 'Hegemonia';
  return (
    <section className="scr">
      <div className="bar"><button className="icon-btn" onClick={onLeave} aria-label="Sair da sala">{Icon.back}</button><h2>Sala {room.code}</h2><span /></div>
      <div className="form">
        <div className="console">
          <div className="c-head"><h3>{MODES[room.mode].name} · {L.label}</h3>{host && <div className="meta"><button className="chip" style={{ border: 0, cursor: 'pointer' }} onClick={() => setSetup(true)}>Mudar</button></div>}</div>
          <p className="c-body" style={{ WebkitLineClamp: 4 }}>{MODES[room.mode].win} Ao vivo: todos jogam ao mesmo tempo; se a ligação cair, voltas ao mesmo lugar.</p>
          <div className="invite"><span className="lnk">{link.replace(/^https?:\/\//, '')}</span><button className="btn sm" onClick={copy}>{copied ? 'Copiado' : 'Copiar convite'}</button></div>
        </div>
        {teams.map(t => (
          <div key={t} className="field">
            {label(t) && <div className="lbl" style={{ color: teamColor(room, t) }}>{label(t)}</div>}
            <div className="opts">{room.seats.map((s, i) => s.team !== t ? null : (
              <div key={i} className={`seat ${i === room.you ? 'me' : ''}`}>
                <span className="dot" style={{ background: teamColor(room, t) }} />
                <span className="tx"><b>{s.bot ? 'Bot' : s.taken ? s.name : 'Lugar livre'}{i === room.you ? ' (tu)' : ''}{i === room.host ? ' · anfitrião' : ''}</b>
                  <span>{s.bot ? 'Joga sozinho' : !s.taken ? 'À espera de alguém com o convite' : !s.online ? 'Sem ligação' : s.ready ? 'Pronto' : 'Ainda não está pronto'}</span></span>
                {!s.taken && host && <button className="chip" style={{ border: 0, cursor: 'pointer' }} onClick={() => send({ t: 'bot', seat: i, on: !s.bot })}>{s.bot ? 'Abrir lugar' : 'Pôr bot'}</button>}
                {!s.taken && !s.bot && i !== room.you && <button className="chip" style={{ border: 0, cursor: 'pointer' }} onClick={() => send({ t: 'seat', seat: i })}>Sentar aqui</button>}
                {s.taken && !s.bot && <span className={`rd ${s.ready ? 'on' : ''}`} aria-label={s.ready ? 'Pronto' : 'Por confirmar'} />}
              </div>))}</div>
          </div>
        ))}
        {err && <div className="note" role="alert" style={{ borderLeftColor: '#ffb4a0' }}>{err}</div>}
        {online !== 'on' && <div className="note">Sem ligação. A tentar voltar…</div>}
      </div>
      <p className="hint" style={{ textAlign: 'center' }}>{missing.length ? `Falta: ${missing.map(s => s.taken ? s.name : 'lugar livre').join(', ')}` : host ? 'Estão todos prontos.' : 'À espera do anfitrião.'}</p>
      {!me?.ready ? <div className="actions one"><button className="btn" onClick={() => send({ t: 'ready', on: true })}>Estou pronto</button></div>
        : <div className="actions">
          <button className="btn sec" onClick={() => send({ t: 'ready', on: false })}>Não estou</button>
          {host ? <button className="btn" disabled={missing.length > 0} onClick={() => send({ t: 'start' })}>{missing.length ? `Faltam ${missing.length}` : 'Começar partida'}</button> : <div className="waiting">À espera do anfitrião</div>}
        </div>}
      {setup && <SetupSheet room={room} onClose={() => setSetup(false)} send={send} />}
    </section>
  );
}
function SetupSheet({ room, onClose, send }: { room: PubRoom; onClose: () => void; send: (m: object) => void }) {
  const [mode, setMode] = useState<Mode>(room.mode); const [layout, setLayout] = useState(room.layout);
  const L = MODES[mode].layouts.find(l => l.id === layout) ?? MODES[mode].layouts[0];
  return (
    <Sheet title="Modo e lugares" onClose={onClose} foot={<><button className="btn sec" onClick={onClose}>Cancelar</button><button className="btn" onClick={() => { send({ t: 'setup', mode, layout: L.id }); onClose(); }}>Aplicar</button></>} two>
      <div className="opts">{(Object.keys(MODES) as Mode[]).map(m => <button key={m} className="opt" aria-pressed={mode === m} onClick={() => { setMode(m); setLayout(MODES[m].layouts[0].id); }}><ModeIcon m={m} /><span className="tx"><b>{MODES[m].name}</b><span>{MODES[m].line}</span></span></button>)}</div>
      <div className="seg wrap">{MODES[mode].layouts.map(l => <button key={l.id} aria-pressed={L.id === l.id} onClick={() => setLayout(l.id)}>{l.label}</button>)}</div>
      <p className="note">{MODES[mode].win} As pessoas na sala são redistribuídas pelos {L.teams.length} lugares; os que sobrarem ficam com bots.</p>
    </Sheet>
  );
}

// ================= Partidas =================
function SoloGame({ solo, settings, setSettings, onChange, onExit, onRematch }: { solo: Solo; settings: Settings; setSettings: (s: Settings) => void; onChange: (m: Match) => void; onExit: () => void; onRematch: () => void }) {
  const [m, setM] = useState(solo.match); const [paused, setPaused] = useState(false); const [err, setErr] = useState<string | null>(null);
  const sv = useMemo(() => viewMatch(m, solo.seat), [m]);
  const act = (a: MatchAction) => { try { const n = applyMatch(m, solo.seat, { ...a, id: `${a.type}-${Math.random().toString(36).slice(2, 9)}` } as MatchAction); setM(n); onChange(n); setErr(null); } catch (e) { setErr((e as Error).message); } };
  useEffect(() => {
    if (paused || winnerOf(m)) return; const st = botStep(m); if (!st) return;
    const t = setTimeout(() => { const n = applyMatch(m, st.seat, st.action); setM(n); onChange(n); }, settings.brief ? 200 : 650);
    return () => clearTimeout(t);
  }, [m, paused]);
  return <GameFrame sv={sv} act={act} settings={settings} setSettings={setSettings} onExit={onExit} onRematch={onRematch} onBlock={setPaused} err={err} />;
}

function OnlineGame({ room, sv, net, settings, setSettings, onExit }: { room: PubRoom; sv: ReturnType<typeof viewMatch>; net: ReturnType<typeof useNet>; settings: Settings; setSettings: (s: Settings) => void; onExit: () => void }) {
  const act = (a: MatchAction) => net.send({ t: 'act', id: `${a.type}-${Math.random().toString(36).slice(2, 10)}`, action: a });
  const key = `farol-seen-${room.code}-${room.games}`;
  const log = sv.v.log as { seq: number; text: string; round: number }[];
  const last = log.length ? log[log.length - 1].seq : 0;
  const [missed] = useState(() => { try { const s = localStorage.getItem(key); const n = s === null ? last : Number(s); return log.filter(e => e.seq > n); } catch { return []; } });
  const [showMissed, setShowMissed] = useState(missed.length > 0);
  useEffect(() => { try { localStorage.setItem(key, String(last)); } catch { /* */ } }, [last]);
  return <>
    {net.online !== 'on' && <div className="offline" role="status">Sem ligação · a tentar voltar ao teu lugar</div>}
    <GameFrame sv={sv} act={act} settings={settings} setSettings={setSettings} onExit={onExit} onRematch={() => net.send({ t: 'rematch' })} err={net.err} />
    {showMissed && <Sheet title="Enquanto estiveste fora" onClose={() => setShowMissed(false)} foot={<button className="btn wide" onClick={() => setShowMissed(false)}>Voltar ao jogo</button>}>
      <div className="list">{missed.map(e => <div key={e.seq} className="it"><span className="k">Ronda {e.round}</span><span>{e.text}</span></div>)}</div>
    </Sheet>}
  </>;
}

function GameFrame({ sv, act, settings, setSettings, onExit, onRematch, onBlock, err }: { sv: ReturnType<typeof viewMatch>; act: (a: MatchAction) => void; settings: Settings; setSettings: (s: Settings) => void; onExit: () => void; onRematch: () => void; onBlock?: (b: boolean) => void; err: string | null }) {
  const [pause, setPause] = useState(false);
  useEffect(() => { document.body.className = sv.team === 'heg' ? 'f-heg' : 'f-liga'; }, [sv.team]);
  return <>
    {sv.mode === 'equipas'
      ? <FarolGame sv={sv} act={a => act(a as Action)} settings={settings} setSettings={setSettings} onExit={onExit} onRematch={onRematch} onBlock={onBlock} />
      : <RotasGame sv={sv} act={act} onPause={() => { setPause(true); onBlock?.(true); }} onRematch={onRematch} onExit={onExit} />}
    {err && <div className="toast-err" role="alert">{err}</div>}
    {pause && <Sheet title="Pausa" onClose={() => { setPause(false); onBlock?.(false); }} foot={<><button className="btn sec" onClick={onExit}>Sair</button><button className="btn" onClick={() => { setPause(false); onBlock?.(false); }}>Continuar</button></>} two>
      <Toggle label="Som" hint="Efeitos e ambiente" on={settings.sound} onChange={v => setSettings({ ...settings, sound: v })} />
      <Toggle label="Modo breve" hint="Menos animação" on={settings.brief} onChange={v => setSettings({ ...settings, brief: v })} />
    </Sheet>}
  </>;
}
