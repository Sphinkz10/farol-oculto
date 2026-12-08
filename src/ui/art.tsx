// Arte vetorial original: medalhões dos líderes, a mascote Lume e ícones.
import React from 'react';
import { PortraitArt, TeamEmblem } from './portraits';


export function Portrait({ id, size = 48, title }: { id: string; size?: number; title?: string }) {
  return <PortraitArt id={id} size={size} title={title} />;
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

export function Emblem({ f, size = 24 }: { f: 'liga' | 'heg'; size?: number }) { return <TeamEmblem team={f} size={size} />; }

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
