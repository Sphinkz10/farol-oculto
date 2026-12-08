// Arte vetorial original: medalhões dos líderes, a mascote Lume e ícones.
import React from 'react';
import { LEAD } from '../engine/game';

const SKIN: Record<string, string> = { ilda: '#e9b48f', bento: '#a8714f', mira: '#d6a27c', oren: '#efc9a8', vexa: '#c48f6c', ines: '#8a5a3f' };

export function Portrait({ id, size = 48, title }: { id: string; size?: number; title?: string }) {
  const l = LEAD[id]; const liga = l.faction === 'liga';
  const bg1 = liga ? '#f0a477' : '#b35b69', bg2 = liga ? '#8f4719' : '#45161f';
  const skin = SKIN[id]; const gid = `pg-${id}`;
  const line = '#1d1410';
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={title ?? `${l.title} ${l.name}`}>
      <defs>
        <radialGradient id={gid} cx="50%" cy="35%" r="70%"><stop offset="0" stopColor={bg1} /><stop offset="1" stopColor={bg2} /></radialGradient>
        <clipPath id={`c-${id}`}><circle cx="32" cy="32" r="27" /></clipPath>
      </defs>
      {liga ? <circle cx="32" cy="32" r="31" fill="#cfd6d9" stroke="#5d686d" strokeWidth="2" />
        : <path d="M32 1 L60 16 L60 48 L32 63 L4 48 L4 16 Z" fill="#cfd6d9" stroke="#5d686d" strokeWidth="2" />}
      <circle cx="32" cy="32" r="27" fill={`url(#${gid})`} />
      <g clipPath={`url(#c-${id})`} stroke={line} strokeWidth="1.6" strokeLinejoin="round">
        {/* ombros e roupa */}
        <path d="M8 66 C8 50 18 44 32 44 C46 44 56 50 56 66 Z" fill={id === 'ilda' ? '#5b6b4a' : id === 'bento' ? '#6d4b33' : id === 'mira' ? '#2f5f6b' : id === 'oren' ? '#3a2228' : id === 'vexa' ? '#5d686d' : '#4a1c26'} />
        {id === 'vexa' && <path d="M14 50 L22 38 L32 44 L42 38 L50 50 L44 54 L32 48 L20 54 Z" fill="#a5afb3" />}
        {id === 'ines' && <><rect x="9" y="47" width="12" height="5" rx="2" fill="#e0b04a" /><rect x="43" y="47" width="12" height="5" rx="2" fill="#e0b04a" /></>}
        {id === 'oren' && <path d="M20 46 L26 36 L32 44 L38 36 L44 46 Z" fill="#793641" />}
        <rect x="27" y="36" width="10" height="10" fill={skin} />
        {/* cabeça */}
        <ellipse cx="32" cy="28" rx="11" ry="13" fill={skin} />
        {/* cabelo e adereços */}
        {id === 'ilda' && <><path d="M21 26 C21 14 43 13 43 25 C39 20 27 19 21 26 Z" fill="#8a3b1c" /><rect x="22" y="16" width="20" height="6" rx="3" fill="#5d686d" /><circle cx="27" cy="19" r="3" fill="#91e6dd" /><circle cx="37" cy="19" r="3" fill="#91e6dd" /><path d="M24 44 C18 48 14 54 12 62 L20 60 C22 54 26 49 30 46 Z" fill="#D7773F" /></>}
        {id === 'bento' && <><path d="M12 20 C20 15 44 15 52 20 C46 22 18 22 12 20 Z" fill="#3b2a1e" /><path d="M21 19 C22 8 42 8 43 19 Z" fill="#4e3727" /><rect x="21" y="16" width="22" height="3" fill="#D7773F" stroke="none" /><path d="M23 34 C26 40 38 40 41 34 C38 37 26 37 23 34 Z" fill="#3b2a1e" /></>}
        {id === 'mira' && <><path d="M20 28 C19 13 45 13 44 28 C41 20 23 20 20 28 Z" fill="#2a1d18" /><path d="M43 26 C48 34 47 44 42 50 L40 48 C43 42 43 34 41 28 Z" fill="#2a1d18" /><circle cx="27.5" cy="28" r="4" fill="rgba(232,202,153,.35)" stroke="#b58a3a" strokeWidth="2" /><circle cx="36.5" cy="28" r="4" fill="rgba(232,202,153,.35)" stroke="#b58a3a" strokeWidth="2" /><path d="M31.5 28 h1" stroke="#b58a3a" strokeWidth="2" /></>}
        {id === 'oren' && <><path d="M21 24 C21 12 43 12 43 24 C38 17 26 17 21 24 Z" fill="#1c1c22" /><circle cx="36.5" cy="28" r="4.2" fill="rgba(165,175,179,.35)" stroke="#d9e0e2" strokeWidth="2" /><path d="M40 31 C42 36 42 40 40 44" stroke="#d9e0e2" strokeWidth="1" fill="none" /><circle cx="27" cy="28" r="1.2" fill={line} /><path d="M27 35 h10" /></>}
        {id === 'vexa' && <><path d="M21 24 C22 14 42 14 43 24 C38 19 26 19 21 24 Z" fill="#9aa5aa" /><path d="M24 22 L29 34" stroke="#8c3a3a" strokeWidth="1.4" /><circle cx="27" cy="28" r="1.3" fill={line} /><circle cx="37" cy="28" r="1.3" fill={line} /><path d="M27 35.5 h10" /></>}
        {id === 'ines' && <><path d="M20 30 C18 14 46 14 44 30 L42 34 C42 24 22 24 22 34 Z" fill="#141414" /><path d="M20 18 h24 v-4 C38 10 26 10 20 14 Z" fill="#793641" /><rect x="20" y="17" width="24" height="3" fill="#e0b04a" stroke="none" /><circle cx="27" cy="28" r="1.3" fill={line} /><circle cx="37" cy="28" r="1.3" fill={line} /><path d="M28 35 q4 2 8 0" fill="none" /></>}
        {(id === 'ilda' || id === 'bento') && <><circle cx="27" cy="28" r="1.3" fill={line} /><circle cx="37" cy="28" r="1.3" fill={line} /><path d="M28 34 q4 3 8 0" fill="none" /></>}
        {id === 'mira' && <path d="M29 35 q3 2 6 0" fill="none" />}
      </g>
    </svg>
  );
}

/** Lume, a coruja-cartógrafa de latão com uma lanterna no peito. */
export function Lume({ size = 54, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <defs>
        <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3d18a" /><stop offset="1" stopColor="#a86f2a" /></linearGradient>
        <radialGradient id="lamp"><stop offset="0" stopColor="#fff6d8" /><stop offset=".5" stopColor="#ffc66b" /><stop offset="1" stopColor="#d7773f" /></radialGradient>
      </defs>
      <ellipse cx="32" cy="61" rx="16" ry="2.4" fill="#000" opacity=".3" />
      <g stroke="#3a2610" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M14 14 L20 22 L26 16 Z M50 14 L44 22 L38 16 Z" fill="#a86f2a" />
        <path d="M12 34 C12 18 52 18 52 34 C52 50 44 58 32 58 C20 58 12 50 12 34 Z" fill="url(#brass)" />
        <path d="M12 36 C6 40 6 50 12 54 C14 48 15 42 14 36 Z M52 36 C58 40 58 50 52 54 C50 48 49 42 50 36 Z" fill="#c48a3d" />
        <circle cx="23" cy="29" r="8" fill="#2a3946" /><circle cx="41" cy="29" r="8" fill="#2a3946" />
        <circle cx="23" cy="29" r="5" fill="#91E6DD" /><circle cx="41" cy="29" r="5" fill="#91E6DD" />
        <path d="M30 34 L32 38 L34 34 Z" fill="#D7773F" />
        <rect x="25" y="41" width="14" height="13" rx="3" fill="url(#lamp)" />
        <path d="M25 45 h14 M25 50 h14" strokeWidth="1.2" />
      </g>
      <circle cx="21" cy="27" r="1.8" fill="#fff" /><circle cx="39" cy="27" r="1.8" fill="#fff" />
      <circle cx="32" cy="47" r="9" fill="#ffc66b" opacity=".25" />
    </svg>
  );
}

export function Emblem({ f, size = 24 }: { f: 'liga' | 'heg'; size?: number }) {
  return f === 'liga'
    ? <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#D7773F" stroke="#E8CA99" strokeWidth="1.5" /><path d="M9.5 18 L10.5 9 L13.5 9 L14.5 18 Z" fill="#E8CA99" /><rect x="10" y="5.5" width="4" height="3.5" rx=".8" fill="#fff6d8" /></svg>
    : <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d="M12 1.5 L22.5 12 L12 22.5 L1.5 12 Z" fill="#9a4453" stroke="#A5AFB3" strokeWidth="1.5" /><path d="M7.5 14.5 L12 7 L16.5 14.5 L12 12.5 Z" fill="#A5AFB3" /></svg>;
}

export const Icon = {
  back: <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  log: <svg viewBox="0 0 24 24"><path d="M6 5h12M6 10h12M6 15h12M6 20h7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>,
  menu: <svg viewBox="0 0 24 24"><g fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.5" /><rect x="14" y="5" width="4" height="14" rx="1.5" /></g></svg>,
  close: <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>,
  center: <svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></g></svg>,
};

export function FarolGlyph({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} aria-hidden="true">
      <circle r="14" fill="#ffc66b" opacity=".28" />
      <path d="M-4 8 L-2.5 -6 L2.5 -6 L4 8 Z" fill="#E8CA99" stroke="#3a2610" strokeWidth="1.2" />
      <rect x="-3.5" y="-10" width="7" height="4.5" rx="1" fill="#ffc66b" stroke="#3a2610" strokeWidth="1.2" />
      <path d="M-3 -1 h6 M-3.4 3 h6.8" stroke="#D7773F" strokeWidth="1.6" />
    </g>
  );
}
