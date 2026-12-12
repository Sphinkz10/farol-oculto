// Arte provisória da Fuga (vetorial). As ilustrações pintadas substituem estas peças quando estiverem aprovadas.
import React from 'react';
import type { NodeKind } from '../../fuga/run';

/** Ícone de cada tipo de nó no mapa de setores. */
export function NodeGlyph({ kind, size = 22 }: { kind: NodeKind; size?: number }) {
  const p: Record<NodeKind, React.ReactNode> = {
    patrulha: <path d="M4 15 L12 5 L20 15 L12 12 Z" fill="currentColor" />,
    elite: <><path d="M3 16 L12 4 L21 16 L12 12.5 Z" fill="currentColor" /><path d="M7 19 h10" stroke="currentColor" strokeWidth="2" /></>,
    encontro: <><circle cx="12" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 7.5 v4.5 M12 14.5 v.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></>,
    estaleiro: <path d="M5 19 V9 L9 6 V19 M9 10 H19 M15 10 V16 M13 16 h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
    mercado: <><path d="M5 9 H19 L17.5 18 H6.5 Z" fill="currentColor" /><path d="M9 9 V7 a3 3 0 0 1 6 0 V9" fill="none" stroke="currentColor" strokeWidth="2" /></>,
    tempestade: <path d="M6 12 a5 5 0 0 1 9.5 -2 a3.6 3.6 0 0 1 1.5 7 H7.5 a3 3 0 0 1 -1.5 -5 Z M11 15 l-2 5 l4 -3 l-1 4" fill="currentColor" />,
    bloqueio: <><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M12 3.5 V20.5 M3.5 12 H20.5" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="3" fill="currentColor" /></>,
  };
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{p[kind]}</svg>;
}

/** Retrato provisório do Caçador: busto de perfil, gola alta e um visor âmbar. */
export function HunterArt({ size = 96 }: { size?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label="Retrato do Caçador" className="hunter-art">
      <defs>
        <linearGradient id="hbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a1016" /><stop offset="1" stopColor="#0c0709" /></linearGradient>
        <linearGradient id="hcoat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5b1a22" /><stop offset="1" stopColor="#1a0a0d" /></linearGradient>
        <radialGradient id="hvis" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffd28a" /><stop offset="1" stopColor="#ff8a2a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="120" height="120" fill="url(#hbg)" />
      <path d="M0 120 C10 92 28 82 46 80 L74 80 C92 82 110 92 120 120 Z" fill="url(#hcoat)" />
      <path d="M40 84 L60 104 L80 84 L74 78 L60 92 L46 78 Z" fill="#8a2a33" />
      <path d="M44 78 C42 60 46 36 60 32 C76 30 82 46 80 62 C79 72 74 78 66 80 L54 80 Z" fill="#2a1a1a" />
      <path d="M50 40 C56 28 78 30 80 48 C74 42 62 40 50 46 Z" fill="#120a0b" />
      <rect x="52" y="52" width="30" height="7" rx="3.5" fill="#ffb547" />
      <ellipse cx="70" cy="55.5" rx="22" ry="10" fill="url(#hvis)" opacity=".55" />
      <path d="M58 66 L74 66" stroke="#4a2a2a" strokeWidth="2" />
      <circle cx="40" cy="96" r="3" fill="#ffb547" /><circle cx="40" cy="104" r="3" fill="#ffb547" opacity=".6" />
    </svg>
  );
}

/** Cena provisória de um encontro: céu, uma estrela e uma silhueta conforme o encontro. */
export function SceneArt({ scene }: { scene: string }) {
  const hue: Record<string, [string, string]> = { refugiados: ['#2a3a5c', '#d7773f'], informador: ['#2b1a2e', '#c66b7a'], destrocos: ['#14303a', '#7fd8ff'], estacao: ['#2a2418', '#ffb547'], mensagem: ['#3a1016', '#ff4d5e'], deriva: ['#101c30', '#9fd3ff'], salto: ['#0c1424', '#7fd8ff'], fim: ['#1a1008', '#ffb547'] };
  const [a, b] = hue[scene] ?? ['#141a24', '#ffb547'];
  const sil: Record<string, React.ReactNode> = {
    refugiados: <path d="M90 120 L170 104 L250 112 L230 126 L120 132 Z M150 104 L160 92 L175 104" fill="#0a0c10" />,
    informador: <path d="M150 170 C150 120 170 96 190 96 C210 96 230 120 230 170 Z M176 96 C176 80 204 80 204 96 Z" fill="#0a0c10" />,
    destrocos: <><path d="M80 110 L130 96 L150 120 L100 132 Z" fill="#0a0c10" /><path d="M200 80 L240 70 L236 92 Z M180 130 L214 126 L206 146 Z" fill="#0a0c10" /></>,
    estacao: <><rect x="150" y="70" width="40" height="80" fill="#0a0c10" /><rect x="90" y="100" width="160" height="16" fill="#0a0c10" /><circle cx="170" cy="62" r="10" fill="#0a0c10" /></>,
    mensagem: <><rect x="120" y="70" width="120" height="74" rx="6" fill="#0a0c10" /><path d="M140 104 h80 M140 116 h56" stroke={b} strokeWidth="3" opacity=".8" /></>,
    deriva: <ellipse cx="180" cy="110" rx="26" ry="16" fill="#0a0c10" />,
    salto: <path d="M40 110 H320" stroke={b} strokeWidth="2" opacity=".6" />,
    fim: <circle cx="180" cy="110" r="34" fill="none" stroke={b} strokeWidth="4" />,
  };
  return (
    <svg viewBox="0 0 360 180" className="scene-art" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs><radialGradient id={`sg-${scene}`} cx=".72" cy=".3" r=".9"><stop offset="0" stopColor={b} stopOpacity=".55" /><stop offset=".4" stopColor={a} /><stop offset="1" stopColor="#05070a" /></radialGradient></defs>
      <rect width="360" height="180" fill={`url(#sg-${scene})`} />
      {Array.from({ length: 36 }, (_, i) => <circle key={i} cx={(i * 97) % 360} cy={(i * 53) % 180} r={i % 7 === 0 ? 1.4 : 0.7} fill="#fff" opacity={0.25 + (i % 5) * 0.12} />)}
      <circle cx="262" cy="52" r="18" fill={b} opacity=".85" />
      {sil[scene]}
      <rect width="360" height="180" fill="url(#vig-scene)" opacity="0" />
    </svg>
  );
}
