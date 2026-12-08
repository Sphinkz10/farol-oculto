// Arte vetorial original: medalhões dos líderes, a mascote Lume e ícones.
import React from 'react';
import { PortraitArt, TeamEmblem } from './portraits';


export function Portrait({ id, size = 48, title }: { id: string; size?: number; title?: string }) {
  return <PortraitArt id={id} size={size} title={title} />;
}

/** Lume: a sonda-conselheira da Liga (antes coruja). Esfera de metal com uma lente de âmbar. */
export function Lume({ size = 54, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <defs>
        <radialGradient id="lumeB" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#8a8f98" /><stop offset=".55" stopColor="#3a3e45" /><stop offset="1" stopColor="#121418" /></radialGradient>
        <radialGradient id="lumeL" cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#fff3d6" /><stop offset=".35" stopColor="#ffb547" /><stop offset="1" stopColor="#7a3a08" /></radialGradient>
      </defs>
      <ellipse cx="32" cy="60" rx="14" ry="2.4" fill="#000" opacity=".4" />
      <path d="M32 6 V13" stroke="#9aa1a8" strokeWidth="2" /><circle cx="32" cy="5" r="2.4" fill="#5ad2ff" />
      <path d="M8 30 L16 26 V38 L8 34 Z M56 30 L48 26 V38 L56 34 Z" fill="#2b2e34" stroke="#0b0c0f" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="19" fill="url(#lumeB)" stroke="#0b0c0f" strokeWidth="1.5" />
      <path d="M15 34 H49" stroke="#0b0c0f" strokeWidth="1.2" opacity=".6" /><path d="M20 22 A16 16 0 0 1 32 15" stroke="#e3742b" strokeWidth="2.5" fill="none" />
      <circle cx="32" cy="30" r="8.5" fill="#0b0c0f" /><circle cx="32" cy="30" r="6.5" fill="url(#lumeL)" /><circle cx="29.5" cy="27.5" r="1.6" fill="#fff" />
      <circle cx="32" cy="30" r="12" fill="#ffb547" opacity=".12" />
      <path d="M26 50 L32 54 L38 50" stroke="#5ad2ff" strokeWidth="1.5" fill="none" opacity=".7" />
    </svg>
  );
}

export function Emblem({ f, size = 24 }: { f: 'liga' | 'heg'; size?: number }) { return <TeamEmblem team={f} size={size} />; }

import { I } from './icons';
export const Icon = {
  ...{},
  back: I.back, log: I.log, menu: I.pause, close: I.close,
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
