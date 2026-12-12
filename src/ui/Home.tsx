// Ecrãs de topo com barra de navegação: Início, Academia, Elenco, Opções.
import { CAMPAIGN, totalStars } from '../data/campanha';
import { BIOS, STAT_HELP, FACTION_HELP } from '../data/elenco';
import { Ficha, Pips } from './Ficha';
import { AppUpdate } from './AppUpdate';
import { PERSONAS } from '../engine/bot';
import { MapThumb } from './MapThumb';
import { I, Ico, IconId } from './icons';
import { INSTALLED, NATIVE } from './origin';
import { Hangar } from './hangar';
import { Feitos } from './Feitos';
import { loadProfile, levelOf, toClaim } from './perfil';
import { galaxyCode, formatCode } from '../data/mapas';
import { TraitGlyph } from './Ajudas';
import { RULES, TRAITS, TraitId } from '../data/regras';
import { MAP_KINDS } from '../data/mapas';
import React, { useState } from 'react';
import { MODES, Mode } from '../engine/modes';
import { TEAMS } from '../engine/contratos';
import { LEADERS } from '../data/regras';
import { PortraitArt, TeamEmblem } from './portraits';
import { Lume } from './art';
import { Hero } from './hero';
import { StoryArt } from './scenes';
import { CosmosHero, CosmosTile, THEMES, ThemeId } from './cosmos';
import { Sheet, Toggle, Info } from './kit';
import { Settings } from './FarolGame';
import { savedName, rememberName } from './net';
import { sound } from './sound';

export type Tab = 'inicio' | 'academia' | 'elenco' | 'feitos' | 'opcoes';
export interface Resume { label: string; detail: string; go: () => void }

const TabIcon: Record<Tab, React.ReactNode> = { inicio: I.home, academia: I.book, elenco: I.crew, feitos: I.medal, opcoes: I.cog };
const TABS: [Tab, string][] = [['inicio', 'Início'], ['academia', 'Academia'], ['elenco', 'Elenco'], ['feitos', 'Feitos'], ['opcoes', 'Opções']];

export function Home({ tab, setTab, resume, online, tutorialDone, settings, setSettings, onFriends, onSolo, onCode, onTraining, onResetTutorial, version, theme, setTheme, onWeekly, onCampaign, onFuga, turns = 0 }: { onFuga: () => void; turns?: number; onCampaign: () => void;
  tab: Tab; setTab: (t: Tab) => void; resume: Resume | null; online: boolean; tutorialDone: boolean; settings: Settings; setSettings: (s: Settings) => void;
  onFriends: () => void; onSolo: () => void; onCode: () => void; onTraining: () => void; onResetTutorial: () => void; version: string; theme: ThemeId; setTheme: (t: ThemeId) => void; onWeekly: (seed: number) => void;
}) {
  return (
    <section className="scr home">
      <div className="home-body">
        {tab === 'inicio' && <Inicio resume={resume} online={online} tutorialDone={tutorialDone} onFriends={onFriends} onSolo={onSolo} onCode={onCode} onTraining={onTraining} onWeekly={onWeekly} onCampaign={onCampaign} onFuga={onFuga} turns={turns} onProfile={() => setTab('feitos')} onOptions={() => setTab('opcoes')} />}
        {tab === 'feitos' && <Feitos />}
        {tab === 'academia' && <Academia tutorialDone={tutorialDone} onTraining={onTraining} />}
        {tab === 'elenco' && <Elenco />}
        {tab === 'opcoes' && <Opcoes settings={settings} setSettings={setSettings} onResetTutorial={onResetTutorial} version={version} theme={theme} setTheme={setTheme} />}
      </div>
    </section>
  );
}

/** Barra de navegação de todos os ecrãs. Em jogo fica compacta; tocar leva ao separador (a partida fica guardada). */
export function NavBar({ tab, onTab, compact, turns = 0 }: { tab: Tab | null; onTab: (t: Tab) => void; compact?: boolean; turns?: number }) {
  const claimable = toClaim(loadProfile()).length;
  return (
    <nav className={`tabbar ${compact ? 'compact' : ''}`} aria-label="Navegação principal">
      {TABS.map(([t, label]) => (
        <button key={t} className={tab === t ? 'on' : ''} aria-current={tab === t ? 'page' : undefined} onClick={() => { onTab(t); sound.select(); }}>
          <span className="ti">{TabIcon[t]}</span>{t === 'feitos' && claimable > 0 && <span className="bdg">{claimable}</span>}{t === 'inicio' && turns > 0 && <span className="bdg">{turns}</span>}<span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

/** Semente da Galáxia da semana: igual para todos durante a semana (de segunda a domingo). */
export function weekly(now = new Date()) {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day);
  const key = d.toISOString().slice(0, 10); let h = 2166136261;
  for (const c of key) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return { seed: h >>> 0, daysLeft: 7 - day };
}

function Inicio({ resume, online, tutorialDone, onFriends, onSolo, onCode, onTraining, onWeekly, onProfile, onOptions, onCampaign, onFuga, turns }: { onFuga: () => void; turns: number; onCampaign: () => void; resume: Resume | null; online: boolean; tutorialDone: boolean; onFriends: () => void; onSolo: () => void; onCode: () => void; onTraining: () => void; onWeekly: (seed: number) => void; onProfile: () => void; onOptions: () => void }) {
  const p = loadProfile(); const L = levelOf(p.xp); const w = weekly();
  return (
    <>
      <Hangar />
      <div className="home-top">
        <button className="rank-pill" onClick={onProfile}><span className="led" />{p.title ?? L.rank} · nível {L.level}</button>
        <span style={{ display: 'flex', gap: 8 }}>{!INSTALLED && <a className="rank-pill" href="/instalar" style={{ textDecoration: 'none' }}><span className="led c" />Instalar</a>}<button className="icon-btn" aria-label="Opções" onClick={onOptions}>{I.cog}</button></span>
      </div>
      <div className="title-block"><h1>Farol<br />Oculto</h1><div className="sub"><i />Estratégia nas estrelas<i /></div></div>
      <div className="home-stack">
        <AppUpdate />
        {resume && <button className="resume" onClick={resume.go}><span className="tx"><b>{resume.label}</b><span>{resume.detail}</span></span><span className="go">Retomar</span></button>}
        <button className="week" onClick={() => onWeekly(w.seed)}><span className="led c" /><span><b>Galáxia da semana</b><span>Todos jogam o mesmo mapa · {w.daysLeft === 1 ? 'último dia' : `${w.daysLeft} dias`}</span></span><span className="code">{formatCode(galaxyCode(w.seed))}</span></button>
        <button className="fuga-tile" onClick={onFuga}><span className="ft-new">Novo</span><b>A Fuga do Farol</b><span>Leva o Farol pela galáxia, com cartas, encontros e um Caçador que aprende contigo.</span></button>
        <div className="tiles">
          <button className="tile campanha" onClick={onCampaign}><span className="ti">{I.star}</span><span className="k">{totalStars() ? `${totalStars()} de ${CAMPAIGN.length * 3} estrelas` : `${CAMPAIGN.length} missões contra rivais com estilo`}</span><span className="cap">Campanha</span></button>
          <button className="tile amigos" onClick={onFriends} disabled={!online}><span className="ti">{I.crew}</span><span className="k">{!online ? 'Sem ligação' : turns ? (turns === 1 ? 'É a tua vez numa sala' : `A tua vez em ${turns} salas`) : 'Salas online'}</span>{turns > 0 && <span className="badge-n">{turns}</span>}<span className="cap">Com amigos</span></button>
          <button className="tile treino" onClick={onTraining}><span className="ti">{I.book}</span><span className="k">{tutorialDone ? 'Guiado' : 'Começa aqui'}</span><span className="cap">Treino</span></button>
        </div>
        <button className="btn wide play-big" onClick={onSolo}>Jogar<small>contra bots</small></button>
      </div>
    </>
  );
}

const LESSONS: { id: string; title: string; line: string; mode?: Mode; body: React.ReactNode }[] = [
  { id: 'farol', title: 'Equipas: esconder e caçar', line: 'A Liga esconde o Farol; a Hegemonia caça-o.', mode: 'equipas', body: <>
    <p>Cada ronda tem três passos.</p>
    <div className="list">
      <div className="it"><span className="k">1 · Planear</span><span>Em segredo, pões líderes em missões. Os outros ficam de reserva.</span></div>
      <div className="it"><span className="k">2 · Agir</span><span>À vez: revela uma missão, move naves com um líder de reserva, ou passa. Líderes de reserva também travam as missões do rival.</span></div>
      <div className="it"><span className="k">3 · Balanço</span><span>Contam-se os planos, os Estaleiros dão naves, chegam reforços. A Hegemonia lança 2 sondas e recebe um sinal que só é verdadeiro 2 vezes em 3.</span></div>
    </div>
    <p className="note">A Liga ganha com {RULES.hopeToWin + RULES.v2HopeBonus} de Esperança ou se o Farol aguentar 6 rondas. A Hegemonia ganha se tomar o Farol.</p>
  </> },
  { id: 'rotas', title: 'Rotas de Contrato', line: 'Guerra de Fações e Cada um por si.', mode: 'guerra', body: <>
    <p>Todas as frotas dão ordens ao mesmo tempo e em segredo: um destino a até 2 saltos e uma postura.</p>
    <div className="list">
      <div className="it"><span className="k">Comércio</span><span>Carrega contratos (as caixas com números) e entrega-os no destino. Cada entrega dá os pontos do contrato.</span></div>
      <div className="it"><span className="k">Ataque</span><span>Luta com a frota inimiga mais forte no destino. Afundar um cargueiro deixa a carga à deriva.</span></div>
      <div className="it"><span className="k">Tréguas</span><span>Na Guerra de Fações, duas fações podem não se atacar durante 2 rondas.</span></div>
    </div>
    <div className="list">{Object.entries(TEAMS).map(([k, t]) => <div key={k} className="it"><TeamEmblem team={k} size={24} /><span><b>{t.name}</b> · {t.trait}</span></div>)}</div>
  </> },
  { id: 'sangue', title: 'Expansão Sangue Novo', line: 'Escolhe 3 de 5 líderes.', mode: 'equipas', body: <>
    <p>Antes de começar, cada fação escolhe 3 dos seus 5 líderes. Há 4 líderes novos e 6 missões novas.</p>
    <div className="cast">{LEADERS.filter(l => l.exp).map(l => <div key={l.id} className="cast-card"><PortraitArt id={l.id} size={64} /><b>{l.name.split(' ')[0]}</b><span>{l.ability}</span></div>)}</div>
    <p className="note">Com a expansão a Liga precisa de mais 1 de Esperança, a Hegemonia começa com mais 2 naves e lança 3 sondas por ronda.</p>
  </> },
  { id: 'planos', title: 'Planos e poderes', line: 'O que te dá vantagem no mapa.', mode: 'equipas', body: <>
    <p>Cada lado tem 2 <b>planos secretos</b>. No fim da ronda cumpre no máximo um: a Liga ganha +1 Esperança, a Hegemonia tira 1 Esperança e lança uma sonda. A faixa por baixo do marcador mostra-os sempre.</p>
    <p><b>Controlas</b> um sistema quando tens lá naves e o rival não, ou quando ele te é leal e o rival não tem lá naves.</p>
    <div className="list">{(Object.keys(TRAITS) as TraitId[]).map(t => <div key={t} className="it"><span className="k trait-k"><TraitGlyph t={t} size={14} />{TRAITS[t].name}</span><span>{TRAITS[t].text}</span></div>)}</div>
    <p className="note">O Farol escondido não ativa poderes: isso denunciava-o. As Grutas são a exceção, porque só o escondem melhor.</p>
  </> },
  { id: 'mapas', title: 'Mapas', line: 'Galáxia nova, Nebulosa ou Clássico.', body: <>
    <div className="cast">{MAP_KINDS.map(k => <div key={k.id} className="cast-card"><MapThumb kind={k.id} /><b>{k.name}</b><span>{k.line}</span></div>)}</div>
    <p>A capital, as bases e as partidas da Liga têm sempre o mesmo papel. Mudam as posições, as rotas e os nomes, e cada Galáxia nova é feita para ser tão justa como o Clássico.</p>
    <p className="note">Na Nebulosa Partida as rotas a tracejado roxo atravessam a nebulosa. No início de cada ronda a tempestade fecha algumas (ficam vermelhas, com um raio) e abre outras.</p>
  </> },
  { id: 'dados', title: 'Dados e combate', line: 'Como se lê cada lançamento.', body: <>
    <div className="list">
      <div className="it"><span className="k">Missões</span><span>Lanças tantos dados quanto a Intriga do líder. Cada 4, 5 ou 6 é um sucesso. Se o rival se opuser, precisas de mais sucessos do que ele.</span></div>
      <div className="it"><span className="k">Combate</span><span>Um dado por nave (até 6), mais o Comando do líder. Cada 5 ou 6 destrói uma nave inimiga. Até 3 rondas; se ninguém ceder, o atacante recua.</span></div>
      <div className="it"><span className="k">Farol</span><span>Quando é atacado, a Liga junta 1 dado de escudo.</span></div>
    </div>
  </> },
];

function Academia({ tutorialDone, onTraining }: { tutorialDone: boolean; onTraining: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [story, setStory] = useState(false);
  const L = LESSONS.find(l => l.id === open);
  return (
    <div className="page">
      <h2 className="page-t">Academia</h2>
      <button className="lesson main" onClick={onTraining}>
        <Lume size={56} />
        <span className="tx"><b>Partida de treino</b></span>
        <span className={`badge ${tutorialDone ? 'done' : ''}`}>{tutorialDone ? 'Feito' : '5 min'}</span>
      </button>
      <button className="lesson" onClick={() => setStory(true)}><span className="ic"><Lume size={36} /></span><span className="tx"><b>Como se joga, em 3 imagens</b></span></button>
      <p className="sec-t">Regras ilustradas</p>
      {LESSONS.map(l => (
        <button key={l.id} className="lesson" onClick={() => setOpen(l.id)}>
          <span className="ic">{l.id === 'sangue' ? <PortraitArt id="nadia" size={36} /> : l.id === 'farol' ? <><TeamEmblem team="liga" size={22} /><TeamEmblem team="heg" size={22} /></> : l.id === 'rotas' ? <><TeamEmblem team="cor" size={22} /><TeamEmblem team="mer" size={22} /></> : <Ico id={({ planos: 'key', mapas: 'star', dados: 'dice' } as Record<string, IconId>)[l.id] ?? 'book'} size={30} style={{ color: 'var(--amber)' }} />}</span>
          <span className="tx"><b>{l.title}</b></span>
        </button>
      ))}
      {story && <div className="story-over"><Story onDone={() => setStory(false)} onTrain={() => { setStory(false); onTraining(); }} /></div>}
      {L && <Sheet title={L.title} onClose={() => setOpen(null)} foot={<button className="btn wide" onClick={() => setOpen(null)}>Percebi</button>}>{L.body}</Sheet>}
    </div>
  );
}

function Elenco() {
  const [sel, setSel] = useState<string | null>(null);
  const [f, setF] = useState<'liga' | 'heg'>('liga');
  const S = LEADERS.find(l => l.id === sel);
  const list = LEADERS.filter(l => l.faction === f);
  return (
    <div className="page">
      <h2 className="page-t">Elenco</h2>
      <div className="seg" role="group" aria-label="Fação">
        <button aria-pressed={f === 'liga'} onClick={() => setF('liga')}>Liga Livre</button>
        <button aria-pressed={f === 'heg'} onClick={() => setF('heg')}>Hegemonia</button>
      </div>
      <p className="fac-line">{FACTION_HELP[f]}</p>
      <div className="roster">{list.map(l => (
        <button key={l.id} className={`roster-row ${l.faction}`} onClick={() => { setSel(l.id); sound.select(); }}>
          <PortraitArt id={l.id} size={64} />
          <span className="tx"><b>{l.name}</b><span>{l.title} · {BIOS[l.id]?.role}{l.exp ? ' · Sangue Novo' : ''}</span>
            <span className="mini-stats"><span>Comando</span><Pips n={l.comando} c="var(--liga)" /><span>Intriga</span><Pips n={l.intriga} c="var(--holo)" /></span>
          </span>
        </button>))}</div>
      <p className="sec-t">O que querem dizer os valores</p>
      <div className="list"><div className="it"><span>{STAT_HELP.comando}</span></div><div className="it"><span>{STAT_HELP.intriga}</span></div></div>
      <p className="sec-t">Comandantes rivais (contra bots)</p>
      <div className="list">{Object.values(PERSONAS).map(p => <div key={p.id} className="it"><span style={{ flex: 1 }}><b>{p.name}</b><br /><span className="lead-in">{p.line}</span></span></div>)}</div>
      <p className="sec-t">Conselheira</p>
      <div className="lesson static"><Lume size={56} /><span className="tx"><b>Lume</b><span>Sonda-conselheira da Liga. É ela que te guia no treino.</span></span></div>
      <p className="sec-t">Fações das Rotas de Contrato</p>
      <div className="list">{Object.entries(TEAMS).map(([k, t]) => <div key={k} className="it"><TeamEmblem team={k} size={28} /><span style={{ flex: 1 }}><b>{t.name}</b><br /><span className="lead-in">{t.trait}</span></span></div>)}</div>
      {S && <Sheet title={S.name} onClose={() => setSel(null)} foot={<button className="btn wide" onClick={() => setSel(null)}>Fechar</button>}><Ficha id={S.id} /></Sheet>}
    </div>
  );
}

function Opcoes({ settings, setSettings, onResetTutorial, version, theme, setTheme }: { settings: Settings; setSettings: (s: Settings) => void; onResetTutorial: () => void; version: string; theme: ThemeId; setTheme: (t: ThemeId) => void }) {
  const [name, setName] = useState(savedName());
  return (
    <div className="page">
      <h2 className="page-t">Opções</h2>
      <div className="field"><div className="lbl">O teu nome nas salas</div><input className="inp" value={name} maxLength={24} onChange={e => { setName(e.target.value); rememberName(e.target.value); }} placeholder="Comandante" /></div>
      <div className="field"><div className="lbl">Paleta</div>
        <div className="themes">{THEMES.map(t => <button key={t.id} className="theme-sw" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)} data-theme={t.id}><i style={{ background: `linear-gradient(135deg, #15171b 30%, ${({ ferrugem: '#e3742b', ambar: '#f0a032', gelo: '#3fb3d9', eclipse: '#a46cf0' } as Record<string, string>)[t.id]})` }} /><span>{t.name}</span></button>)}</div>
      </div>
      <div className="field" style={{ display: 'grid', gap: 8 }}>
        <div className="lbl">Jogo</div>
        <Toggle label="Som" hint="Efeitos e ambiente da ponte" on={settings.sound} onChange={v => setSettings({ ...settings, sound: v })} />
        <Toggle label="Modo breve" hint="Combates sem animação" on={settings.brief} onChange={v => setSettings({ ...settings, brief: v })} />
        <div className="seg" role="group" aria-label="Dificuldade dos bots"><button aria-pressed={settings.diff === 'cadete'} onClick={() => setSettings({ ...settings, diff: 'cadete' })}>Bots cadetes</button><button aria-pressed={settings.diff === 'veterano'} onClick={() => setSettings({ ...settings, diff: 'veterano' })}>Bots veteranos</button></div>
      </div>
      <button className="btn sec wide" onClick={onResetTutorial}>Repetir as dicas da Lume</button>
      {!NATIVE && <a className="btn wide" href="/instalar" style={{ textDecoration: 'none' }}>Instalar no telemóvel</a>}
      <p className="foot-note">Farol Oculto · versão {version}<br />Arte vetorial original · Saira Condensed e Saira Semi Condensed (SIL Open Font License)</p>
    </div>
  );
}

const STORY: { t: string; s: string; art?: number; cast?: string[]; steps?: boolean }[] = [
  { t: 'A Orla está a apagar-se', s: 'A Hegemonia Carmesim governa o Anel Interior e cobra tudo aos mundos da Orla. Só uma luz resiste: o Farol.', art: 0 },
  { t: 'A Liga Livre', s: 'Pilotas, contrabandistas e cartógrafas escondem o Farol, a base que reúne a resistência, e acendem a Esperança sistema a sistema.', cast: ['ilda', 'bento', 'mira'] },
  { t: 'A Hegemonia Carmesim', s: 'Prefeitos, almirantes e comissárias caçam o Farol com sondas, sinais imperfeitos e frotas.', cast: ['oren', 'vexa', 'ines'] },
  { t: 'Cada ronda, três passos', s: 'Planeias em segredo, ages à vez com o rival e, no balanço, contam-se planos, reforços e sondas.', steps: true },
  { t: 'Como se ganha', s: 'A Liga ganha com 10 de Esperança ou se o Farol aguentar 6 rondas. A Hegemonia ganha se o encontrar e tomar.', art: 2 },
  { t: 'Escolhe o teu lado', s: 'O treino guiado mostra-te tudo numa partida a sério, passo a passo. Demora 5 minutos.', art: 1 },
];
export function Story({ onDone, onTrain }: { onDone: () => void; onTrain: () => void }) {
  const [i, setI] = useState(0);
  const st = STORY[i]; const last = i === STORY.length - 1;
  return (
    <section className="scr story">
      <div className="story-top"><span className="lbl">{i + 1} / {STORY.length}</span><button className="linkish" onClick={onDone}>Saltar</button></div>
      <div className="story-main" key={i}>
        {st.art !== undefined && <StoryArt step={st.art} />}
        {st.cast && <div className="story-cast">{st.cast.map(id => <div key={id} className="plate"><PortraitArt id={id} size={104} /><b>{LEADERS.find(l => l.id === id)!.name.split(' ')[0]}</b><span>{LEADERS.find(l => l.id === id)!.title}</span></div>)}</div>}
        {st.steps && <div className="story-steps">{([['1', 'Planear', 'Em segredo: missões ou reserva', I.key], ['2', 'Agir', 'À vez: revelar, mover, travar', I.ship], ['3', 'Balanço', 'Planos, naves, sondas e sinal', I.radar]] as const).map(([n, t, d, ic]) => <div key={n} className="plate"><span className="n">{n}</span><span className="ic">{ic}</span><span><b>{t}</b><br /><span>{d}</span></span></div>)}</div>}
        <h2>{st.t}</h2>
        <p>{st.s}</p>
      </div>
      <div className="dots">{STORY.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
      <div className="actions">
        <button className="btn sec" onClick={() => (last ? onDone() : i ? setI(i - 1) : onDone())}>{last ? 'Menu' : i ? 'Voltar' : 'Depois'}</button>
        <button className="btn" onClick={() => (last ? onTrain() : setI(i + 1))}>{last ? 'Treino guiado' : 'Seguinte'}</button>
      </div>
    </section>
  );
}
