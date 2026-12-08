// Servidor de salas do Farol Oculto: cliente compilado, prontidão e WebSocket na mesma origem.
// O motor corre aqui; cada ligação só recebe a vista do seu lugar.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createMatch, applyMatch, viewMatch, botStep, winnerOf, awaiting, Match, Mode, MODES, MatchAction, RULES_VERSION } from '../src/engine/modes';
import { store } from './store';
import { MapKind } from '../src/data/mapas';
const mapSeedOf = (x: unknown): number | null => (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= 0xffffffff ? x : null);
const mapKind = (x: unknown): MapKind => (x === 'classico' || x === 'nebulosa' ? x : 'aleatorio');

const PORT = Number(process.env.PORT ?? 8080);
const DIST = path.resolve(process.env.DIST_DIR ?? 'dist');
const APP_VERSION = process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) ?? process.env.APP_VERSION ?? 'local';

interface SeatSlot { name: string | null; token: string | null; bot: boolean; team: string; ready: boolean }
interface Room { code: string; mode: Mode; layout: string; exp?: boolean; map?: MapKind; mapSeed?: number | null; diff: 'cadete' | 'veterano'; seats: SeatSlot[]; host: string; status: 'lobby' | 'playing'; match: Match | null; updated: number; games: number }

const rooms = new Map<string, Room>();
const conns = new Map<WebSocket, { token: string; code: string | null }>();
const lastSeen = new Map<string, number>();

const code = (): string => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 5; i++) c += a[crypto.randomInt(a.length)]; return rooms.has(c) ? code() : c; };
const layoutOf = (mode: Mode, id: string) => MODES[mode].layouts.find(l => l.id === id) ?? MODES[mode].layouts[0];

function setLayout(r: Room, mode: Mode, layout: string) {
  const people = r.seats.filter(s => s.token).map(s => ({ name: s.name, token: s.token }));
  const L = layoutOf(mode, layout);
  r.mode = mode; r.layout = L.id;
  r.seats = L.teams.map(team => ({ name: null, token: null, bot: false, team, ready: false }));
  // reparte as pessoas pelas equipas, alternando, para a desforra conservar o grupo
  const order = r.seats.map((_, i) => i).sort((a, b) => (r.seats[a].team === r.seats[b].team ? a - b : L.teams.indexOf(r.seats[a].team) - L.teams.indexOf(r.seats[b].team)));
  const byTeam = [...new Set(L.teams)].map(t => order.filter(i => r.seats[i].team === t));
  let k = 0; const slots: number[] = [];
  for (let round = 0; slots.length < r.seats.length; round++) for (const t of byTeam) if (t[round] !== undefined) slots.push(t[round]);
  for (const p of people) { if (k >= slots.length) break; const s = r.seats[slots[k++]]; s.name = p.name; s.token = p.token; }
  // lugares vazios ficam abertos para convidados; o anfitrião pode pôr bots
}

function publicRoom(r: Room, token: string) {
  const mine = r.seats.findIndex(s => s.token === token);
  return {
    code: r.code, mode: r.mode, layout: r.layout, exp: !!r.exp, map: r.map ?? 'aleatorio', mapSeed: r.mapSeed ?? null, diff: r.diff, status: r.status, version: RULES_VERSION, app: APP_VERSION, games: r.games,
    host: r.seats.findIndex(s => s.token === r.host), you: mine,
    seats: r.seats.map((s, i) => ({ name: s.bot ? `Bot ${i + 1}` : s.name, bot: s.bot, team: s.team, taken: !!s.token, ready: s.bot || s.ready, online: !!s.token && isOnline(s.token) })),
  };
}
const isOnline = (token: string) => [...conns.values()].some(c => c.token === token);
const send = (ws: WebSocket, msg: unknown) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg)); };

function broadcast(r: Room) {
  r.updated = Date.now(); store.save(r.code, r).catch(e => console.error('save', e));
  for (const [ws, c] of conns) {
    if (c.code !== r.code) continue;
    send(ws, { t: 'room', room: publicRoom(r, c.token) });
    const seat = r.seats.findIndex(s => s.token === c.token);
    if (r.match && seat >= 0) send(ws, { t: 'view', sv: viewMatch(r.match, seat), games: r.games });
  }
  pushTurns(r);
}

/** Resumo de uma sala para a lista «As tuas partidas». */
function summary(r: Room, token: string) {
  const seat = r.seats.findIndex(s => s.token === token);
  const m = r.match; const w = m ? winnerOf(m) : null;
  return {
    code: r.code, mode: r.mode, layout: r.layout, status: w ? 'ended' : r.status, updated: r.updated,
    yourTurn: !!m && seat >= 0 && r.status === 'playing' && awaiting(m, seat),
    round: m ? (m.mode === 'equipas' ? m.farol!.round : m.rotas!.round) : 0,
    team: seat >= 0 ? r.seats[seat].team : '', won: !!w && seat >= 0 && w === r.seats[seat].team,
    others: r.seats.filter((s, i) => i !== seat && (s.token || s.bot)).map((s, i) => s.bot ? `Bot` : s.name ?? '?'),
  };
}
/** Avisa quem está noutra sala (ou fora do jogo, mas ligado) que chegou a sua vez aqui. Uma vez por jogada. */
const notified = new Map<string, number>();
function pushTurns(r: Room) {
  if (!r.match || r.status !== 'playing') return;
  const seqOf = (m: Match) => m.mode === 'equipas' ? m.farol!.seq : m.rotas!.log.length;
  r.seats.forEach((s, i) => {
    if (!s.token) return;
    const k = `${r.code}:${i}`;
    if (!awaiting(r.match!, i)) { notified.delete(k); return; }
    const seq = seqOf(r.match!); if (notified.get(k) === seq) return; notified.set(k, seq);
    for (const [ws, c] of conns) if (c.token === s.token && c.code !== r.code) send(ws, { t: 'turn', room: summary(r, s.token) });
  });
}

const botTimers = new Map<string, NodeJS.Timeout>();
function scheduleBots(r: Room) {
  if (botTimers.has(r.code) || !r.match || winnerOf(r.match)) return;
  const st = botStep(r.match); if (!st) return;
  botTimers.set(r.code, setTimeout(() => {
    botTimers.delete(r.code);
    try { r.match = applyMatch(r.match!, st.seat, st.action); } catch (e) { console.error('bot', r.code, (e as Error).message); return; }
    broadcast(r); scheduleBots(r);
  }, 650));
}

function handle(ws: WebSocket, msg: any) {
  const c = conns.get(ws)!;
  const room = c.code ? rooms.get(c.code) : undefined;
  const fail = (m: string) => send(ws, { t: 'err', msg: m });
  const name = (n: unknown) => String(n ?? '').trim().slice(0, 24) || 'Comandante';
  switch (msg.t) {
    case 'hello': {
      if (typeof msg.token === 'string' && msg.token.length >= 16) c.token = msg.token;
      send(ws, { t: 'welcome', token: c.token });
      if (msg.code) {
        const r = rooms.get(String(msg.code).toUpperCase());
        if (!r) return send(ws, { t: 'gone', code: msg.code });
        c.code = r.code; broadcast(r);
      }
      return;
    }
    case 'create': {
      const mode: Mode = (['equipas', 'guerra', 'livre'] as Mode[]).includes(msg.mode) ? msg.mode : 'equipas';
      const r: Room = { code: code(), mode, layout: '', exp: !!msg.exp && mode === 'equipas', map: mapKind(msg.map), mapSeed: mapSeedOf(msg.mapSeed), diff: msg.diff === 'cadete' ? 'cadete' : 'veterano', seats: [], host: c.token, status: 'lobby', match: null, updated: Date.now(), games: 0 };
      r.seats = [{ name: name(msg.name), token: c.token, bot: false, team: '', ready: false }];
      setLayout(r, mode, msg.layout);
      rooms.set(r.code, r); c.code = r.code; broadcast(r); return;
    }
    case 'join': {
      const r = rooms.get(String(msg.code ?? '').toUpperCase().trim());
      if (!r) return fail('Não há nenhuma sala com esse código. Confirma as letras com quem te convidou.');
      c.code = r.code;
      if (r.seats.some(s => s.token === c.token)) return broadcast(r); // já estava sentado: regresso
      if (r.status === 'playing') return fail('A partida já começou e não tens lugar nela.');
      const want = Number.isInteger(msg.seat) ? r.seats[msg.seat] : undefined;
      const free = want && !want.token && !want.bot ? want : r.seats.find(s => !s.token && !s.bot) ?? (want && !want.token ? want : r.seats.find(s => !s.token));
      if (!free) return fail('A sala está cheia. Pede ao anfitrião para abrir um lugar.');
      free.token = c.token; free.name = name(msg.name); free.bot = false; free.ready = false;
      return broadcast(r);
    }
    case 'mine': {
      const codes: string[] = Array.isArray(msg.codes) ? msg.codes.slice(0, 30).map((x: unknown) => String(x).toUpperCase()) : [];
      const list = codes.map(k => rooms.get(k)).filter((r): r is Room => !!r && r.seats.some(s => s.token === c.token)).map(r => summary(r, c.token));
      return send(ws, { t: 'mine', rooms: list, gone: codes.filter(k => !rooms.has(k)) });
    }
    case 'leave': {
      if (room && room.status === 'lobby') { const s = room.seats.find(s => s.token === c.token); if (s) { s.token = null; s.name = null; s.ready = false; } if (room.host === c.token) room.host = room.seats.find(s => s.token)?.token ?? ''; broadcast(room); }
      c.code = null; return;
    }
  }
  if (!room) return fail('Entra numa sala primeiro.');
  const seatIdx = room.seats.findIndex(s => s.token === c.token);
  const isHost = room.host === c.token;
  switch (msg.t) {
    case 'seat': {
      if (room.status !== 'lobby' || seatIdx < 0) return;
      const to = room.seats[msg.seat]; if (!to || to.token) return fail('Esse lugar já está ocupado.');
      const from = room.seats[seatIdx]; to.token = from.token; to.name = from.name; to.bot = false; to.ready = false; from.token = null; from.name = null; from.bot = false; from.ready = false;
      return broadcast(room);
    }
    case 'setup': if (!isHost || room.status !== 'lobby') return fail('Só o anfitrião muda o modo.');
      setLayout(room, msg.mode, msg.layout); room.exp = !!msg.exp && room.mode === 'equipas'; if (msg.map) { room.map = mapKind(msg.map); room.mapSeed = mapSeedOf(msg.mapSeed); } if (msg.diff) room.diff = msg.diff === 'cadete' ? 'cadete' : 'veterano'; return broadcast(room);
    case 'bot': { if (!isHost || room.status !== 'lobby') return; const s = room.seats[msg.seat]; if (!s || s.token) return; s.bot = !!msg.on; return broadcast(room); }
    case 'ready': { if (seatIdx < 0) return; room.seats[seatIdx].ready = !!msg.on; return broadcast(room); }
    case 'start': {
      if (!isHost || room.status !== 'lobby') return fail('Só o anfitrião começa a partida.');
      const missing = room.seats.filter(s => !s.bot && (!s.token || !s.ready));
      if (missing.length) return fail('Ainda há lugares vazios ou por confirmar.');
      room.match = createMatch(room.mode, room.seats.map((s, i) => ({ name: s.bot ? `Bot ${i + 1}` : s.name!, bot: s.bot, team: s.team })), crypto.randomInt(2 ** 31), room.diff, { exp: !!room.exp, map: room.map ?? 'aleatorio', mapSeed: room.mapSeed ?? null });
      room.status = 'playing'; room.games++;
      broadcast(room); scheduleBots(room); return;
    }
    case 'act': {
      if (!room.match || seatIdx < 0) return fail('Não estás nesta partida.');
      try { room.match = applyMatch(room.match, seatIdx, { ...(msg.action as MatchAction), id: String(msg.id ?? '') || undefined }); }
      catch (e) { return fail((e as Error).message); }
      broadcast(room); scheduleBots(room); return;
    }
    case 'rematch': {
      if (!room.match || !winnerOf(room.match)) return;
      room.status = 'lobby'; room.match = null; for (const s of room.seats) s.ready = false;
      return broadcast(room);
    }
  }
}

// ---------- HTTP ----------
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.json': 'application/json', '.apk': 'application/vnd.android.package-archive', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ ok: true, version: APP_VERSION, rules: RULES_VERSION })); }
  const pathname = url.pathname === '/instalar' ? '/instalar.html' : url.pathname;
  let file = path.join(DIST, path.normalize(pathname).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
  const ext = path.extname(file);
  res.writeHead(200, { 'content-type': MIME[ext] ?? 'application/octet-stream', 'cache-control': file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache', ...(ext === '.apk' ? { 'content-disposition': 'attachment; filename="farol-oculto.apk"' } : {}) });
  fs.createReadStream(file).pipe(res);
});
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', ws => {
  conns.set(ws, { token: crypto.randomBytes(16).toString('hex'), code: null });
  ws.on('message', raw => { try { handle(ws, JSON.parse(String(raw))); } catch (e) { send(ws, { t: 'err', msg: 'Mensagem inválida.' }); } });
  ws.on('close', () => { const c = conns.get(ws); conns.delete(ws); if (c) { lastSeen.set(c.token, Date.now()); const r = c.code ? rooms.get(c.code) : undefined; if (r) broadcast(r); } });
});

(async () => {
  await store.init();
  for (const r of await store.loadAll()) { rooms.set(r.code, r as Room); }
  for (const r of rooms.values()) scheduleBots(r);
  server.listen(PORT, '0.0.0.0', () => console.log(`Farol Oculto a ouvir em 0.0.0.0:${PORT} (${store.kind}, ${rooms.size} salas)`));
})();
