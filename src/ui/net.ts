import { ORIGIN } from './origin';
// Ligação ao servidor de salas com retoma automática do lugar.
import { useEffect, useRef, useState } from 'react';
import type { SeatView } from '../engine/modes';

export interface PubSeat { name: string | null; bot: boolean; team: string; taken: boolean; ready: boolean; online: boolean }
export interface PubRoom { code: string; mode: 'equipas' | 'guerra' | 'livre'; layout: string; exp?: boolean; map?: 'aleatorio' | 'nebulosa' | 'classico'; mapSeed?: number | null; diff: 'cadete' | 'veterano'; status: 'lobby' | 'playing'; version: string; app: string; games: number; host: number; you: number; seats: PubSeat[] }
export interface MyRoom { code: string; mode: PubRoom['mode']; layout: string; status: 'lobby' | 'playing' | 'ended'; updated: number; yourTurn: boolean; round: number; team: string; won: boolean; others: string[] }
const TK = 'farol-token', RK = 'farol-room', NK = 'farol-name', MK = 'farol-salas';
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* */ } };
export const savedRoom = () => get(RK);
export const savedName = () => get(NK) ?? '';
export const rememberName = (n: string) => set(NK, n);
const myCodes = (): string[] => { try { return JSON.parse(get(MK) ?? '[]'); } catch { return []; } };
const addCode = (c: string) => { const l = myCodes().filter(x => x !== c); set(MK, JSON.stringify([c, ...l].slice(0, 20))); };
const dropCodes = (gone: string[]) => set(MK, JSON.stringify(myCodes().filter(x => !gone.includes(x))));
export const forgetRoom = (c: string) => dropCodes([c]);

// ---------- avisos de vez ----------
export const notifyState = (): 'on' | 'off' | 'blocked' | 'unsupported' => {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && get('farol-avisos') !== '0' ? 'on' : 'off';
};
export async function setNotify(on: boolean): Promise<ReturnType<typeof notifyState>> {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (on && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch { /* */ } }
  set('farol-avisos', on ? '1' : '0');
  return notifyState();
}
export function notifyTurn(code: string, body: string) {
  if (notifyState() !== 'on' || (typeof document !== 'undefined' && !document.hidden)) return;
  try { const n = new Notification('Farol Oculto · é a tua vez', { body, icon: '/icon-192.png', tag: `vez-${code}` }); n.onclick = () => { window.focus(); n.close(); }; } catch { /* alguns telemóveis só aceitam avisos via service worker */ }
  try { navigator.vibrate?.([40, 60, 40]); } catch { /* */ }
}

export function useNet(enabled: boolean) {
  const ws = useRef<WebSocket | null>(null);
  const [online, setOnline] = useState<'off' | 'connecting' | 'on' | 'unavailable'>('off');
  const [room, setRoom] = useState<PubRoom | null>(null);
  const [sv, setSv] = useState<SeatView | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const [mine, setMine] = useState<MyRoom[] | null>(null);
  const queue = useRef<object[]>([]);
  const tries = useRef(0);
  useEffect(() => {
    if (!enabled) return;
    let stop = false; let timer: ReturnType<typeof setTimeout>;
    const connect = () => {
      if (stop) return; setOnline('connecting');
      let s: WebSocket;
      try { s = new WebSocket(ORIGIN.replace(/^http/, 'ws') + '/ws'); } catch { setOnline('unavailable'); return; }
      ws.current = s;
      s.onopen = () => { tries.current = 0; setOnline('on'); s.send(JSON.stringify({ t: 'hello', token: get(TK), code: get(RK) })); for (const m of queue.current.splice(0)) s.send(JSON.stringify(m)); s.send(JSON.stringify({ t: 'mine', codes: myCodes() })); };
      s.onmessage = e => {
        const m = JSON.parse(e.data);
        if (m.t === 'welcome') set(TK, m.token);
        if (m.t === 'mine') { setMine(m.rooms); if (m.gone?.length) dropCodes(m.gone); }
        if (m.t === 'turn') { const r: MyRoom = m.room; setMine(l => [r, ...(l ?? []).filter(x => x.code !== r.code)]); notifyTurn(r.code, `Sala ${r.code} · ronda ${r.round}. Os outros estão à tua espera.`); }
        if (m.t === 'room') { setRoom(m.room); set(RK, m.room.code); if (m.room.you >= 0) addCode(m.room.code); setGone(false); if (m.room.status === 'lobby') setSv(null); }
        if (m.t === 'view') setSv(m.sv);
        if (m.t === 'err') setErr(m.msg);
        if (m.t === 'gone') { set(RK, null); setGone(true); setRoom(null); }
      };
      s.onclose = () => { if (stop) return; tries.current++; setOnline(tries.current > 3 && !room ? 'unavailable' : 'connecting'); timer = setTimeout(connect, Math.min(8000, 500 * 2 ** tries.current)); };
    };
    connect();
    return () => { stop = true; clearTimeout(timer); ws.current?.close(); };
  }, [enabled]);
  const send = (m: object) => { setErr(null); const s = ws.current; if (s && s.readyState === WebSocket.OPEN) s.send(JSON.stringify(m)); else queue.current.push(m); };
  const leave = () => { send({ t: 'leave' }); set(RK, null); setRoom(null); setSv(null); };
  const refreshMine = () => send({ t: 'mine', codes: myCodes() });
  return { online, room, sv, err, gone, send, leave, clearErr: () => setErr(null), mine, refreshMine };
}
