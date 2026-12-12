// Navegação: abertura (ponte de comando) → modo → sala → partida, a solo ou com amigos.
import React, { useEffect, useMemo, useState } from 'react';
import { createMatch, applyMatch, viewMatch, botStep, winnerOf, awaitingView, Match, Mode, MODES, MatchAction, Seat } from '../engine/modes';
import { TEAMS } from '../engine/contratos';
import { Action } from '../engine/game';
import { FarolGame, Settings } from './FarolGame';
import { RotasGame, teamColor } from './RotasGame';
import { Lume, Icon, Emblem } from './art';
import { Sheet, Toggle, Info } from './kit';
import { useNet, PubRoom, savedRoom, savedName, rememberName, notifyTurn, notifyState, setNotify, MyRoom, forgetRoom } from './net';
import { sound } from './sound';
import { Home, Tab, Story, NavBar } from './Home';
import { ModeArt } from './scenes';
import { MapThumb } from './MapThumb';
import { MapKind, MAP_KINDS, parseGalaxyCode, galaxyCode, formatCode, generateMap } from '../data/mapas';
import { savedGalaxies } from './galaxias';
import { recordGame } from './perfil';
import { resetTutorial } from './Tutorial';
import { ORIGIN } from './origin';
import { I } from './icons';
import { CosmosSky, ThemeId, THEMES } from './cosmos';
import { Campanha, CampEnd } from './Campanha';
import { Fuga } from './fuga/Fuga';
import { CAMPAIGN, Scenario, goalsMet, saveStars, unlocked } from '../data/campanha';
import { PERSONAS, PersonaId } from '../engine/bot';

type Screen = { k: 'menu' } | { k: 'friends' } | { k: 'mode'; friends: boolean; galaxy?: number | null } | { k: 'join'; code?: string } | { k: 'solo' } | { k: 'room' } | { k: 'camp' } | { k: 'fuga' };
interface Solo { match: Match; seat: number; settings: Settings; coach?: boolean; camp?: string }
const SK = 'farol-solo-v2';
const loadSolo = (): Solo | null => { try { const s = localStorage.getItem(SK); return s ? JSON.parse(s) : null; } catch { return null; } };
const saveSolo = (s: Solo | null) => { try { s ? localStorage.setItem(SK, JSON.stringify(s)) : localStorage.removeItem(SK); } catch { /* */ } };
const inviteCode = () => { const m = location.pathname.match(/\/s\/([A-Z0-9]{4,6})/i); return m ? m[1].toUpperCase() : null; };
const hosted = !/claude/.test(location.hostname);

export default function App() {
  const invite = inviteCode();
  const sharedGalaxy = useMemo(() => { const q = new URLSearchParams(location.search).get('galaxia'); return q ? parseGalaxyCode(q) : null; }, []);
  const [screen, setScreen] = useState<Screen>(invite ? { k: 'join', code: invite } : sharedGalaxy !== null ? { k: 'mode', friends: false, galaxy: sharedGalaxy } : { k: 'menu' });
  const [solo, setSolo] = useState<Solo | null>(() => loadSolo());
  const [settings, setSettings] = useState<Settings>(() => loadSolo()?.settings ?? { diff: 'veterano', brief: false, sound: true });
  const net = useNet(hosted);
  const [tab, setTab] = useState<Tab>('inicio');
  const [theme, setThemeS] = useState<ThemeId>(() => { const q = new URLSearchParams(location.search).get('tema'); if (q && THEMES.some(t => t.id === q)) return q as ThemeId; try { const v = localStorage.getItem('farol-theme-v3') as ThemeId | null; return v && THEMES.some(t => t.id === v) ? v : 'ferrugem'; } catch { return 'ferrugem'; } });
  const setTheme = (t: ThemeId) => { setThemeS(t); try { localStorage.setItem('farol-theme-v3', t); } catch { /* */ } };
  const [tutorialDone, setTutorialDone] = useState(() => { try { return localStorage.getItem('farol-tutorial') === '1'; } catch { return false; } });
  const [storySeen, setStorySeen] = useState(() => { try { return localStorage.getItem('farol-story') === '1'; } catch { return true; } });
  const closeStory = () => { setStorySeen(true); try { localStorage.setItem('farol-story', '1'); } catch { /* */ } };
  const finishTutorial = () => { setTutorialDone(true); try { localStorage.setItem('farol-tutorial', '1'); } catch { /* */ } };
  useEffect(() => { sound.setOn(settings.sound); }, [settings.sound]);
  useEffect(() => { if (net.room && screen.k === 'join') setScreen({ k: 'room' }); }, [net.room]);
  useEffect(() => { if (net.gone && (screen.k === 'room' || screen.k === 'join')) { setScreen({ k: 'join' }); } }, [net.gone]);
  useEffect(() => { document.body.className = 'f-liga'; }, [screen.k]);
  const go = (s: Screen) => { sound.unlock(); setScreen(s); if (location.search.includes('galaxia=')) history.replaceState(null, '', location.pathname); if (s.k === 'menu' && hosted && location.pathname !== '/') history.replaceState(null, '', '/'); };
  useEffect(() => { if (screen.k === 'room' && net.room && hosted && location.pathname !== `/s/${net.room.code}`) history.replaceState(null, '', `/s/${net.room.code}`); }, [screen.k, net.room?.code]);

  const startSolo = (mode: Mode, layout: string, mySeat: number, s: Settings, coach = false, exp = false, map: MapKind = 'aleatorio', galaxy: number | null = null) => {
    const L = MODES[mode].layouts.find(l => l.id === layout)!;
    const seats: Seat[] = L.teams.map((team, i) => ({ name: i === mySeat ? 'Tu' : `Bot ${i + 1}`, bot: i !== mySeat, team }));
    const sv: Solo = { match: createMatch(mode, seats, coach ? 4242 : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, coach ? 'cadete' : s.diff, { exp: exp && !coach, map: coach ? 'classico' : map, mapSeed: galaxy, persona: coach ? undefined : s.persona }), seat: mySeat, settings: s, coach };
    setSolo(sv); saveSolo(sv); setSettings(s); go({ k: 'solo' });
  };
  const startCampaign = (sc: Scenario) => {
    const seats: Seat[] = (['liga', 'heg'] as const).map(team => ({ name: team === sc.side ? 'Tu' : PERSONAS[sc.persona].name, bot: team !== sc.side, team }));
    const sv: Solo = { match: createMatch('equipas', seats, sc.seed, sc.diff, { exp: sc.exp, map: sc.map, mapSeed: sc.mapSeed ?? null, persona: sc.persona }), seat: sc.side === 'liga' ? 0 : 1, settings, camp: sc.id };
    setSolo(sv); saveSolo(sv); go({ k: 'solo' });
  };

  let body: React.ReactNode;
  const soloLive = solo && !winnerOf(solo.match) ? solo : null;
  const resume = net.room && savedRoom() ? { label: `Sala ${net.room.code}`, detail: net.room.status === 'playing' ? `${MODES[net.room.mode].name} · partida a decorrer` : `${MODES[net.room.mode].name} · à espera de jogadores`, go: () => go({ k: 'room' }) }
    : soloLive ? { label: soloLive.coach ? 'Partida de treino' : soloLive.camp ? `Campanha · ${CAMPAIGN.find(c => c.id === soloLive.camp)?.title}` : `${MODES[soloLive.match.mode].name} contra bots`, detail: `Ronda ${soloLive.match.mode === 'equipas' ? soloLive.match.farol!.round : soloLive.match.rotas!.round} de 6`, go: () => go({ k: 'solo' }) } : null;
  if (screen.k === 'menu' && !storySeen && !invite && sharedGalaxy === null) body = <Story onDone={closeStory} onTrain={() => { closeStory(); resetTutorial(); startSolo('equipas', '1x1', 0, settings, true); }} />;
  else if (screen.k === 'menu') body = <Home tab={tab} setTab={setTab} resume={resume} online={hosted && net.online !== 'unavailable'} tutorialDone={tutorialDone}
    settings={settings} setSettings={s => { setSettings(s); if (solo) { const n = { ...solo, settings: s }; setSolo(n); saveSolo(n); } }}
    theme={theme} setTheme={setTheme}
    onFriends={() => go({ k: 'friends' })} onSolo={() => go({ k: 'mode', friends: false })} onCode={() => go({ k: 'join' })} onWeekly={seed => go({ k: 'mode', friends: false, galaxy: seed })} onCampaign={() => go({ k: 'camp' })} onFuga={() => go({ k: 'fuga' })} turns={net.mine?.filter(r => r.yourTurn).length ?? 0}
    onTraining={() => { resetTutorial(); startSolo('equipas', '1x1', 0, settings, true); }}
    onResetTutorial={() => { resetTutorial(); try { localStorage.removeItem('farol-tutorial'); } catch { /* */ } setTutorialDone(false); }}
    version={(import.meta as any).env?.VITE_APP_VERSION ?? 'web'} />;
  else if (screen.k === 'fuga') body = <Fuga onExit={() => go({ k: 'menu' })} renderBattle={(m, onChange, onDone, onExit) => <FugaBattle key={m.seed} match={m} settings={settings} setSettings={setSettings} onChange={onChange} onDone={onDone} onExit={onExit} />} />;
  else if (screen.k === 'camp') body = <Campanha onBack={() => go({ k: 'menu' })} onPlay={startCampaign} />;
  else if (screen.k === 'friends') body = <FriendsHub mine={net.mine} refresh={net.refreshMine} onOpen={code => { net.send({ t: 'join', code, name: savedName() || 'Comandante' }); go({ k: 'room' }); }} onBack={() => go({ k: 'menu' })} onCreate={() => go({ k: 'mode', friends: true })} err={net.err} online={net.online}
    onJoin={(code, name) => { rememberName(name); net.send({ t: 'join', code, name }); setScreen({ k: 'join', code }); }} />;
  else if (screen.k === 'mode') body = <ModeScreen key={`${screen.friends}-${screen.galaxy ?? ''}`} initialGalaxy={screen.galaxy} friends={screen.friends} settings={settings} onBack={() => go({ k: 'menu' })}
    onSolo={startSolo} onCreate={(mode, layout, diff, name, exp, map, galaxy) => { rememberName(name); net.send({ t: 'create', mode, layout, diff, name, exp, map, mapSeed: galaxy }); go({ k: 'room' }); }} />;
  else if (screen.k === 'join') body = <JoinScreen code={screen.code} err={net.gone ? 'Essa sala já não existe. Pede um convite novo.' : net.err} online={net.online} onBack={() => go({ k: 'menu' })}
    onJoin={(code, name) => { rememberName(name); net.send({ t: 'join', code, name }); }} />;
  else if (screen.k === 'solo' && solo) body = <SoloGame key={solo.match.seed} solo={solo} settings={settings} onCoachDone={finishTutorial}
    setSettings={s => { setSettings(s); const n = { ...solo, settings: s }; setSolo(n); saveSolo(n); }}
    onChange={m => { const n = { ...solo, match: m }; setSolo(n); saveSolo(winnerOf(m) ? null : n); }}
    onExit={() => go({ k: solo.camp ? 'camp' : 'menu' })} onRematch={() => { const sc = CAMPAIGN.find(c => c.id === solo.camp); if (sc) startCampaign(sc); else go({ k: 'mode', friends: false }); }}
    onNextCamp={startCampaign} />;
  else if (screen.k === 'room') {
    if (!net.room) body = <Waiting text={net.online === 'on' ? 'A abrir a sala…' : 'A ligar ao servidor…'} onBack={() => { net.leave(); go({ k: 'menu' }); }} />;
    else if (net.room.status === 'playing' && net.sv) body = <OnlineGame room={net.room} sv={net.sv} net={net} settings={settings} setSettings={setSettings} onExit={() => go({ k: 'menu' })} />;
    else body = <RoomScreen room={net.room} err={net.err} online={net.online} send={net.send} onLeave={() => { net.leave(); go({ k: 'menu' }); }} />;
  } else body = <Waiting text="A carregar…" onBack={() => go({ k: 'menu' })} />;
  const menuish = screen.k !== 'solo' && !(screen.k === 'room' && net.room?.status === 'playing');
  const turns = net.mine?.filter(r => r.yourTurn).length ?? 0;
  return <div id="app" data-theme={theme} className={menuish ? 'menuish' : 'ingame'}>
    <div className="stage">{menuish && <CosmosSky />}{body}</div>
    <NavBar tab={screen.k === 'menu' ? tab : null} compact={!menuish} turns={turns} onTab={t => { setTab(t); if (screen.k !== 'menu') go({ k: 'menu' }); }} />
  </div>;
}

function Waiting({ text, onBack }: { text: string; onBack: () => void }) {
  return <section className="scr"><div className="end-top"><Lume size={90} className="lume-hero" /><p className="sub">{text}</p></div><button className="btn sec wide" onClick={onBack}>Voltar ao início</button></section>;
}

// ================= Com amigos: criar ou entrar =================
function FriendsHub({ onBack, onCreate, onJoin, err, online, mine, refresh, onOpen }: { mine: MyRoom[] | null; refresh: () => void; onOpen: (code: string) => void; onBack: () => void; onCreate: () => void; onJoin: (c: string, n: string) => void; err: string | null; online: string }) {
  const [code, setCode] = useState(''); const [name, setName] = useState(savedName());
  useEffect(() => { if (online === 'on') refresh(); }, [online]);
  return (
    <section className="scr">
      <div className="bar"><button className="icon-btn" onClick={onBack} aria-label="Voltar">{Icon.back}</button><h2>Com amigos</h2><span /></div>
      <div className="form hub">
        <MyRooms mine={mine} onOpen={onOpen} />
        <button className="hub-card criar" onClick={onCreate}><span className="big" style={{ color: 'var(--acc)' }}>{I.ship}</span><span style={{ display: 'grid' }}>Criar sala<span className="lbl" style={{ fontSize: 10 }}>Convida por link ou código</span></span></button>
        <div className="console">
          <div className="c-head"><h3>Entrar com código</h3></div>
          <input className="inp code" value={code} maxLength={6} autoCapitalize="characters" autoComplete="off" aria-label="Código da sala" onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="ABCDE" />
          <input className="inp" value={name} maxLength={24} aria-label="O teu nome" onChange={e => setName(e.target.value)} placeholder="O teu nome" />
          {err && <div className="note" role="alert">{err}</div>}
          <button className="btn wide" disabled={code.length < 4 || !name.trim() || online !== 'on'} onClick={() => onJoin(code, name.trim())}>Entrar</button>
        </div>
      </div>
    </section>
  );
}

function MyRooms({ mine, onOpen }: { mine: MyRoom[] | null; onOpen: (code: string) => void }) {
  const [, force] = useState(0); const [hidden, setHidden] = useState<string[]>([]);
  const ns = notifyState();
  const list = (mine ?? []).filter(r => !hidden.includes(r.code)).sort((a, b) => Number(b.yourTurn) - Number(a.yourTurn) || b.updated - a.updated);
  if (!list.length) return null;
  const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 2 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} d`; };
  return (
    <div className="console my-rooms">
      <div className="c-head"><h3>As tuas partidas</h3></div>
      {list.map(r => (
        <div key={r.code} className={`myroom ${r.yourTurn ? 'turn' : ''}`}>
          <button className="mr-main" onClick={() => onOpen(r.code)}>
            <span className="tx"><b>Sala {r.code}</b><span>{MODES[r.mode].name}{r.others.length ? ` · com ${r.others.slice(0, 3).join(', ')}` : ''}</span></span>
            <span className={`st ${r.yourTurn ? 'go' : ''}`}>{r.status === 'ended' ? (r.won ? 'Ganhaste' : 'Terminada') : r.status === 'lobby' ? 'Na sala' : r.yourTurn ? 'A tua vez' : `Ronda ${r.round} · ${ago(r.updated)}`}</span>
          </button>
          {r.status === 'ended' && <button className="icon-btn sm" aria-label={`Esquecer a sala ${r.code}`} onClick={() => { forgetRoom(r.code); setHidden([...hidden, r.code]); }}>{Icon.close}</button>}
        </div>
      ))}
      {ns !== 'unsupported' && <Toggle label="Avisar quando for a minha vez" hint={ns === 'blocked' ? 'Os avisos estão bloqueados nas definições do navegador' : 'Com a app aberta em segundo plano'} on={ns === 'on'} onChange={async v => { await setNotify(v); force(x => x + 1); }} />}
    </div>
  );
}

// ================= Escolha de modo =================
function ModeScreen({ friends, settings, onBack, onSolo, onCreate, initialGalaxy }: { friends: boolean; settings: Settings; onBack: () => void; onSolo: (m: Mode, l: string, seat: number, s: Settings, coach?: boolean, exp?: boolean, map?: MapKind, galaxy?: number | null) => void; onCreate: (m: Mode, l: string, d: Settings['diff'], name: string, exp: boolean, map: MapKind, galaxy: number | null) => void; initialGalaxy?: number | null }) {
  const [exp, setExp] = useState(false);
  const [map, setMapKind] = useState<MapKind>(() => { if (initialGalaxy != null) return 'aleatorio'; try { return (localStorage.getItem('farol-mapa') as MapKind) || 'aleatorio'; } catch { return 'aleatorio'; } });
  const [galaxy, setGalaxy] = useState<number | null>(initialGalaxy ?? null);
  const pickMap = (k: MapKind, g: number | null) => { setMapKind(k); setGalaxy(g); sound.select(); try { localStorage.setItem('farol-mapa', k); } catch { /* */ } };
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
            <button key={m} className="opt mode-card" aria-pressed={mode === m} onClick={() => { setMode(m); sound.select(); }}>
              <span className="mart"><ModeArt mode={m} /></span><span className="tx"><b>{MODES[m].name}</b></span><Info title={MODES[m].name}><p>{MODES[m].line}</p><p className="lead-in">{MODES[m].win}</p></Info>
            </button>))}</div>
        </div>
        <div className="field"><div className="lbl">Lugares</div>
          <div className="seg wrap" role="group">{MODES[mode].layouts.map(l => <button key={l.id} aria-pressed={layout[mode] === l.id} onClick={() => setLayout({ ...layout, [mode]: l.id })}>{l.label}</button>)}</div>
        </div>
        {!friends && mode !== 'livre' && <div className="field"><div className="lbl">O teu lado</div>
          <div className="seg wrap" role="group">{myTeams.map(t => <button key={t} aria-pressed={L.teams[seat] === t} onClick={() => setSeat(L.teams.indexOf(t))}>{mode === 'guerra' ? TEAMS[t].name : t === 'liga' ? 'Liga Livre' : 'Hegemonia'}</button>)}</div>
        </div>}
        <MapPicker value={map} galaxy={galaxy} onChange={pickMap} />
        {!friends && mode === 'equipas' && <div className="field"><div className="lbl">Comandante rival</div>
          <div className="rivals" role="group" aria-label="Comandante rival">{(Object.keys(PERSONAS) as PersonaId[]).map(id => <button key={id} className="rival" aria-pressed={(s.persona ?? 'estratega') === id} onClick={() => { setS({ ...s, persona: id }); sound.select(); }}><b>{PERSONAS[id].name}</b><span>{PERSONAS[id].line}</span></button>)}</div>
        </div>}
        {mode === 'equipas' && <div className="exp-toggle"><Toggle label="Expansão Sangue Novo" hint="" on={exp} onChange={setExp} /></div>}
        <button className="linkish" onClick={() => setMore(!more)} aria-expanded={more}>{more ? 'Menos opções' : 'Mais opções: bots, som e animações'}</button>
        {more && <div className="field" style={{ display: 'grid', gap: 8 }}>
          <div className="seg" role="group" aria-label="Dificuldade dos bots"><button aria-pressed={s.diff === 'cadete'} onClick={() => setS({ ...s, diff: 'cadete' })}>Bots cadetes</button><button aria-pressed={s.diff === 'veterano'} onClick={() => setS({ ...s, diff: 'veterano' })}>Bots veteranos</button></div>
          <Toggle label="Modo breve" hint="Combates sem animação" on={s.brief} onChange={v => setS({ ...s, brief: v })} />
          <Toggle label="Som" hint="Efeitos e ambiente da ponte" on={s.sound} onChange={v => setS({ ...s, sound: v })} />
        </div>}
      </div>
      {friends ? <button className="btn wide" disabled={!name.trim()} onClick={() => onCreate(mode, layout[mode], s.diff, name.trim(), exp && mode === 'equipas', map, galaxy)}>{name.trim() ? 'Criar sala' : 'Escreve o teu nome'}</button>
        : <button className="btn wide" onClick={() => onSolo(mode, layout[mode], seat, s, false, exp && mode === 'equipas', map, galaxy)}>Começar · {L.label}</button>}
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
      <div className="bar"><button className="icon-btn" onClick={onBack} aria-label="Voltar">{Icon.back}</button><h2>{initial ? `Sala ${initial}` : 'Entrar numa sala'}</h2><span /></div>
      <div className="form">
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
  const link = `${ORIGIN}/s/${room.code}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } };
  const label = (t: string) => room.mode === 'livre' ? null : room.mode === 'guerra' ? TEAMS[t].name : t === 'liga' ? 'Liga Livre' : 'Hegemonia';
  return (
    <section className="scr">
      <div className="bar"><button className="icon-btn" onClick={onLeave} aria-label="Sair da sala">{Icon.back}</button><h2>Sala {room.code}</h2><span /></div>
      <div className="form">
        <div className="console">
          <div className="c-head"><h3>{MODES[room.mode].name} · {L.label}</h3>{room.exp && room.mode === 'equipas' && <span className="chip liga">Sangue Novo</span>}<span className="chip">{room.map === 'aleatorio' || !room.map ? (room.mapSeed != null ? formatCode(galaxyCode(room.mapSeed)) : 'Galáxia nova') : MAP_KINDS.find(k => k.id === room.map)!.name}</span><div className="meta">{host && <button className="chip" style={{ border: 0, cursor: 'pointer' }} onClick={() => setSetup(true)}>Mudar</button>}<Info title={MODES[room.mode].name}><p>{MODES[room.mode].win}</p><p className="lead-in">Ao vivo: todos jogam ao mesmo tempo. Se a ligação cair, voltas ao mesmo lugar.</p></Info></div></div>
          <div className="invite"><span className="lnk">{link.replace(/^https?:\/\//, '')}</span><button className="btn sm" onClick={copy}>{copied ? 'Copiado' : 'Copiar convite'}</button></div>
        </div>
        {teams.map(t => (
          <div key={t} className="field">
            {label(t) && <div className="lbl" style={{ color: teamColor(room, t) }}>{label(t)}</div>}
            <div className="opts">{room.seats.map((s, i) => s.team !== t ? null : (
              <div key={i} className={`seat ${i === room.you ? 'me' : ''}`}>
                <span className="dot" style={{ background: teamColor(room, t) }} />
                <span className="tx"><b>{s.bot ? 'Bot' : s.taken ? s.name : 'Lugar livre'}{i === room.you ? ' (tu)' : ''}{i === room.host ? ' · anfitrião' : ''}</b>
                  <span>{s.bot ? '' : !s.taken ? 'Livre' : !s.online ? 'Sem ligação' : s.ready ? 'Pronto' : ''}</span></span>
                {!s.taken && host && <button className="chip" style={{ border: 0, cursor: 'pointer' }} onClick={() => send({ t: 'bot', seat: i, on: !s.bot })}>{s.bot ? 'Abrir lugar' : 'Pôr bot'}</button>}
                {!s.taken && !s.bot && i !== room.you && <button className="chip" style={{ border: 0, cursor: 'pointer' }} onClick={() => send({ t: 'seat', seat: i })}>Sentar aqui</button>}
                {s.taken && !s.bot && <span className={`rd ${s.ready ? 'on' : ''}`} aria-label={s.ready ? 'Pronto' : 'Por confirmar'} />}
              </div>))}</div>
          </div>
        ))}
        {err && <div className="note" role="alert" style={{ borderLeftColor: '#ffb4a0' }}>{err}</div>}
        {online !== 'on' && <div className="note">Sem ligação. A tentar voltar…</div>}
      </div>
      <p className="hint" style={{ textAlign: 'center' }}>{missing.length ? `Faltam ${missing.length}` : host ? 'Todos prontos' : 'À espera do anfitrião'}</p>
      {!me?.ready ? <div className="actions one"><button className="btn" onClick={() => send({ t: 'ready', on: true })}>Estou pronto</button></div>
        : <div className="actions">
          <button className="btn sec" onClick={() => send({ t: 'ready', on: false })}>Não estou</button>
          {host ? <button className="btn" disabled={missing.length > 0} onClick={() => send({ t: 'start' })}>{missing.length ? `Faltam ${missing.length}` : 'Começar partida'}</button> : <div className="waiting">À espera do anfitrião</div>}
        </div>}
      {setup && <SetupSheet room={room} onClose={() => setSetup(false)} send={send} />}
    </section>
  );
}
function MapPicker({ value, galaxy, onChange }: { value: MapKind; galaxy: number | null; onChange: (k: MapKind, galaxy: number | null) => void }) {
  const cur = MAP_KINDS.find(k => k.id === value)!;
  const [saved] = useState(savedGalaxies);
  const [typing, setTyping] = useState(false); const [raw, setRaw] = useState('');
  const parsed = parseGalaxyCode(raw);
  const chosen = useMemo(() => (galaxy !== null ? generateMap(galaxy) : null), [galaxy]);
  const choices = [...new Set([...(galaxy !== null ? [galaxy] : []), ...saved.map(g => g.seed)])];
  return (
    <div className="field"><div className="lbl">Mapa</div>
      <div className="map-pick" role="group" aria-label="Mapa">{MAP_KINDS.map(k => (
        <button key={k.id} className="map-card" aria-pressed={value === k.id} onClick={() => onChange(k.id, k.id === 'aleatorio' ? galaxy : null)}>
          <MapThumb kind={k.id} map={k.id === 'aleatorio' && chosen ? chosen : undefined} /><b>{k.id === 'aleatorio' && chosen ? formatCode(galaxyCode(galaxy!)) : k.name}</b>
        </button>))}</div>
      {value === 'aleatorio' ? <>
        <div className="gal-row" role="group" aria-label="Que galáxia">
          <button className="gal-chip" aria-pressed={galaxy === null} onClick={() => onChange('aleatorio', null)}>Surpresa</button>
          {choices.map(seed => <button key={seed} className="gal-chip" aria-pressed={galaxy === seed} onClick={() => onChange('aleatorio', seed)}>{formatCode(galaxyCode(seed))}</button>)}
          <button className="gal-chip ghost" aria-expanded={typing} onClick={() => setTyping(!typing)}>Tenho um código</button>
        </div>
        {typing && <div className="gal-code">
          <input className="inp" value={raw} maxLength={9} autoCapitalize="characters" spellCheck={false} placeholder="Ex.: K7Q-2M4P" aria-label="Código da galáxia" onChange={e => setRaw(e.target.value)} />
          <button className="btn sm" disabled={parsed === null} onClick={() => { onChange('aleatorio', parsed); setTyping(false); setRaw(''); }}>Usar</button>
        </div>}
        <p className="map-line">{galaxy === null ? cur.line : 'Esta galáxia volta sempre igual. No fim da partida podes partilhá-la.'}</p>
      </> : <p className="map-line">{cur.line}</p>}
    </div>
  );
}
function SetupSheet({ room, onClose, send }: { room: PubRoom; onClose: () => void; send: (m: object) => void }) {
  const [mode, setMode] = useState<Mode>(room.mode); const [layout, setLayout] = useState(room.layout); const [exp, setExp] = useState(!!room.exp); const [map, setMapKind] = useState<MapKind>(room.map ?? 'aleatorio'); const [galaxy, setGalaxy] = useState<number | null>(room.mapSeed ?? null);
  const L = MODES[mode].layouts.find(l => l.id === layout) ?? MODES[mode].layouts[0];
  return (
    <Sheet title="Modo e lugares" onClose={onClose} foot={<><button className="btn sec" onClick={onClose}>Cancelar</button><button className="btn" onClick={() => { send({ t: 'setup', mode, layout: L.id, exp: exp && mode === 'equipas', map, mapSeed: map === 'aleatorio' ? galaxy : null }); onClose(); }}>Aplicar</button></>} two>
      <div className="opts">{(Object.keys(MODES) as Mode[]).map(m => <button key={m} className="opt" aria-pressed={mode === m} onClick={() => { setMode(m); setLayout(MODES[m].layouts[0].id); }}><ModeIcon m={m} /><span className="tx"><b>{MODES[m].name}</b></span></button>)}</div>
      <div className="seg wrap">{MODES[mode].layouts.map(l => <button key={l.id} aria-pressed={L.id === l.id} onClick={() => setLayout(l.id)}>{l.label}</button>)}</div>
      <MapPicker value={map} galaxy={galaxy} onChange={(k, g) => { setMapKind(k); setGalaxy(g); }} />
      {mode === 'equipas' && <Toggle label="Expansão Sangue Novo" hint="" on={exp} onChange={setExp} />}
    </Sheet>
  );
}

// ================= Partidas =================
function SoloGame({ solo, settings, setSettings, onChange, onExit, onRematch, onCoachDone, onNextCamp }: { onNextCamp: (sc: Scenario) => void; solo: Solo; settings: Settings; setSettings: (s: Settings) => void; onChange: (m: Match) => void; onExit: () => void; onRematch: () => void; onCoachDone: () => void }) {
  const [m, setM] = useState(solo.match); const [paused, setPaused] = useState(false); const [err, setErr] = useState<string | null>(null);
  const [prev, setPrev] = useState<Match | null>(null); // última jogada minha que ainda se pode desfazer
  const sv = useMemo(() => viewMatch(m, solo.seat), [m]);
  const logLen = (x: Match) => x.mode === 'equipas' ? x.farol!.log.length : x.rotas!.log.length;
  const act = (a: MatchAction) => {
    try {
      const n = applyMatch(m, solo.seat, { ...a, id: `${a.type}-${Math.random().toString(36).slice(2, 9)}` } as MatchAction);
      // só se desfaz o que não lançou dados nem revelou nada escondido
      const fresh = n.mode === 'equipas' ? n.farol!.log.slice(logLen(m)) : [];
      const luck = fresh.some(e => ['tentativa', 'combate', 'sonda', 'sinal', 'revelar-farol', 'renovacao', 'fim'].includes(e.kind)) || a.type === 'reveal' || a.type === 'oppose' || a.type === 'placeFarol' || a.type === 'draft';
      setPrev(n.mode === 'equipas' && !solo.coach && !luck ? m : null);
      setM(n); onChange(n); setErr(null);
    } catch (e) { setErr((e as Error).message); }
  };
  useEffect(() => {
    if (paused || winnerOf(m)) return; const st = botStep(m); if (!st) return;
    const quick = (st.action as { type: string }).type === 'pass' || (st.action as { type: string }).type === 'assign';
    const t = setTimeout(() => { const n = applyMatch(m, st.seat, st.action); setPrev(null); setM(n); onChange(n); }, prev ? 2200 : settings.brief ? 200 : quick ? 300 : 700);
    return () => clearTimeout(t);
  }, [m, paused]);
  return <>
    <GameFrame recKey={`solo-${m.seed}-${solo.seat}`} sv={sv} act={act} settings={settings} setSettings={setSettings} onExit={onExit} onRematch={onRematch} onBlock={setPaused} err={err} coach={solo.coach} onCoachDone={onCoachDone} camp={CAMPAIGN.find(c => c.id === solo.camp)} onNextCamp={onNextCamp}
      onUndo={prev && !winnerOf(m) ? () => { setM(prev); onChange(prev); setPrev(null); sound.select(); } : undefined} />
  </>;
}

/** Uma partida dentro da Fuga: igual à partida a solo, mas o fim volta ao mapa de setores. */
function FugaBattle({ match, settings, setSettings, onChange, onDone, onExit }: { match: Match; settings: Settings; setSettings: (s: Settings) => void; onChange: (m: Match) => void; onDone: (m: Match) => void; onExit: () => void }) {
  const [m, setM] = useState(match); const [paused, setPaused] = useState(false); const [err, setErr] = useState<string | null>(null);
  const sv = useMemo(() => viewMatch(m, 0), [m]);
  const act = (a: MatchAction) => { try { const n = applyMatch(m, 0, { ...a, id: `${a.type}-${Math.random().toString(36).slice(2, 9)}` } as MatchAction); setM(n); onChange(n); setErr(null); } catch (e) { setErr((e as Error).message); } };
  useEffect(() => {
    if (paused || winnerOf(m)) return; const st = botStep(m); if (!st) return;
    const quick = (st.action as { type: string }).type === 'pass' || (st.action as { type: string }).type === 'assign';
    const t = setTimeout(() => { const n = applyMatch(m, st.seat, st.action); setM(n); onChange(n); }, settings.brief ? 200 : quick ? 300 : 700);
    return () => clearTimeout(t);
  }, [m, paused]);
  return <GameFrame sv={sv} act={act} settings={settings} setSettings={setSettings} onExit={onExit} onRematch={() => onDone(m)} onBlock={setPaused} err={err} fugaEnd />;
}

function OnlineGame({ room, sv, net, settings, setSettings, onExit }: { room: PubRoom; sv: ReturnType<typeof viewMatch>; net: ReturnType<typeof useNet>; settings: Settings; setSettings: (s: Settings) => void; onExit: () => void }) {
  const act = (a: MatchAction) => net.send({ t: 'act', id: `${a.type}-${Math.random().toString(36).slice(2, 10)}`, action: a });
  const key = `farol-seen-${room.code}-${room.games}`;
  const log = sv.v.log as { seq: number; text: string; round: number }[];
  const last = log.length ? log[log.length - 1].seq : 0;
  const [missed] = useState(() => { try { const s = localStorage.getItem(key); const n = s === null ? last : Number(s); return log.filter(e => e.seq > n); } catch { return []; } });
  const [showMissed, setShowMissed] = useState(missed.length > 0);
  useEffect(() => { try { localStorage.setItem(key, String(last)); } catch { /* */ } }, [last]);
  const myTurn = awaitingView(sv);
  useEffect(() => { if (myTurn) notifyTurn(room.code, `Sala ${room.code}. Os outros estão à tua espera.`); }, [myTurn, last]);
  return <>
    {net.online !== 'on' && <div className="offline" role="status">Sem ligação · a tentar voltar ao teu lugar</div>}
    <GameFrame recKey={`online-${room.code}-${room.games}`} online sv={sv} act={act} settings={settings} setSettings={setSettings} onExit={onExit} onRematch={() => net.send({ t: 'rematch' })} err={net.err} />
    {showMissed && <Sheet title="Enquanto estiveste fora" onClose={() => setShowMissed(false)} foot={<button className="btn wide" onClick={() => setShowMissed(false)}>Voltar ao jogo</button>}>
      <div className="list">{missed.map(e => <div key={e.seq} className="it"><span className="k">Ronda {e.round}</span><span>{e.text}</span></div>)}</div>
    </Sheet>}
  </>;
}

function GameFrame({ sv, act, settings, setSettings, onExit, onRematch, onBlock, err, coach, onCoachDone, recKey, online, camp, onNextCamp, onUndo, fugaEnd }: { fugaEnd?: boolean; onUndo?: () => void; camp?: Scenario; onNextCamp?: (sc: Scenario) => void; recKey?: string; online?: boolean; sv: ReturnType<typeof viewMatch>; act: (a: MatchAction) => void; settings: Settings; setSettings: (s: Settings) => void; onExit: () => void; onRematch: () => void; onBlock?: (b: boolean) => void; err: string | null; coach?: boolean; onCoachDone?: () => void }) {
  const [pause, setPause] = useState(false);
  const [toast, setToast] = useState<{ xp: number; feats: string[] } | null>(null);
  useEffect(() => { document.body.className = sv.team === 'heg' ? 'f-heg' : 'f-liga'; }, [sv.team]);
  const ended = !!sv.v.winner;
  const met = useMemo(() => camp && ended && sv.mode === 'equipas' ? goalsMet(camp, sv.v) : null, [ended]);
  useEffect(() => { if (camp && met) saveStars(camp.id, met); }, [met]);
  const ci = camp ? CAMPAIGN.indexOf(camp) : -1; const next = ci >= 0 && met?.[0] && CAMPAIGN[ci + 1] && unlocked(ci + 1) ? CAMPAIGN[ci + 1] : null;
  const endExtra = camp && met ? <CampEnd sc={camp} met={met} onNext={next && onNextCamp ? () => onNextCamp(next) : undefined} /> : undefined;
  useEffect(() => { if (!ended || !recKey) return; const r = recordGame(sv, recKey, { online, coach }); if (r) { setToast({ xp: r.xp, feats: r.feats.map(f => f.name) }); const t = setTimeout(() => setToast(null), 4200); return () => clearTimeout(t); } }, [ended]);
  return <>
    {sv.mode === 'equipas'
      ? <FarolGame sv={sv} act={a => act(a as Action)} settings={settings} setSettings={setSettings} onExit={onExit} onRematch={onRematch} onBlock={onBlock} coach={coach} onCoachDone={onCoachDone} endExtra={endExtra} rematchLabel={fugaEnd ? 'Continuar a fuga' : camp ? 'Repetir' : undefined} onUndo={onUndo} />
      : <RotasGame sv={sv} act={act} onPause={() => { setPause(true); onBlock?.(true); }} onRematch={onRematch} onExit={onExit} />}
    {err && !/vez|fase/i.test(err) && <div className="toast-err" role="alert">{err}</div>}
    {toast && <div className="toast" role="status"><span className="led" /><span><b>+{toast.xp} de experiência</b><br /><span>{toast.feats.length ? `Feito pronto: ${toast.feats.join(', ')}` : 'Vê a tua patente em Feitos'}</span></span></div>}
    {pause && <Sheet title="Pausa" onClose={() => { setPause(false); onBlock?.(false); }} foot={<><button className="btn sec" onClick={onExit}>Sair</button><button className="btn" onClick={() => { setPause(false); onBlock?.(false); }}>Continuar</button></>} two>
      <Toggle label="Som" hint="Efeitos e ambiente" on={settings.sound} onChange={v => setSettings({ ...settings, sound: v })} />
      <Toggle label="Modo breve" hint="Menos animação" on={settings.brief} onChange={v => setSettings({ ...settings, brief: v })} />
    </Sheet>}
  </>;
}
