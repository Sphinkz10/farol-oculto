// Ilustração da abertura: o Farol num asteroide, a Lume à frente, uma frota de cada lado.
import React from 'react';
export function Hero({ height = 260 }: { height?: number | string }) {
  const stars = Array.from({ length: 60 }, (_, i) => ({ x: (i * 97) % 360, y: (i * 53) % 220, r: (i % 5) * 0.25 + 0.4 }));
  return (
    <svg viewBox="0 0 360 260" width="100%" height={height} preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="hero">
      <defs>
        <radialGradient id="h-sky" cx=".5" cy=".35" r=".8"><stop offset="0" stopColor="#24384a" /><stop offset=".6" stopColor="#152230" /><stop offset="1" stopColor="#0e141b" /></radialGradient>
        <radialGradient id="h-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffd59a" stopOpacity=".9" /><stop offset="1" stopColor="#ffd59a" stopOpacity="0" /></radialGradient>
        <linearGradient id="h-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffe2b0" stopOpacity=".55" /><stop offset="1" stopColor="#ffe2b0" stopOpacity="0" /></linearGradient>
        <linearGradient id="h-beam2" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#91E6DD" stopOpacity=".35" /><stop offset="1" stopColor="#91E6DD" stopOpacity="0" /></linearGradient>
        <radialGradient id="h-pl" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#c9a3a9" /><stop offset=".55" stopColor="#793641" /><stop offset="1" stopColor="#2a0d14" /></radialGradient>
        <radialGradient id="h-rock" cx=".35" cy=".25" r=".9"><stop offset="0" stopColor="#6b7a86" /><stop offset="1" stopColor="#1e2a36" /></radialGradient>
        <linearGradient id="h-tower" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f3e2c0" /><stop offset=".6" stopColor="#E8CA99" /><stop offset="1" stopColor="#a8824e" /></linearGradient>
      </defs>
      <rect width="360" height="260" fill="url(#h-sky)" />
      {stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e6eef3" opacity={0.3 + (i % 4) * 0.15} />)}
      {/* planeta da Hegemonia ao fundo */}
      <circle cx="292" cy="62" r="44" fill="url(#h-pl)" />
      <ellipse cx="292" cy="62" rx="78" ry="13" fill="none" stroke="#c66b7a" strokeWidth="3" opacity=".55" transform="rotate(-16 292 62)" />
      <path d="M252 70 Q 292 78 334 56" stroke="#a5afb3" strokeWidth="1.5" fill="none" opacity=".4" />
      {/* feixes do Farol */}
      <path d="M180 104 L-20 40 L-20 150 Z" fill="url(#h-beam2)" />
      <path d="M180 104 L380 50 L380 160 Z" fill="url(#h-beam)" />
      <circle cx="180" cy="104" r="46" fill="url(#h-glow)" />
      {/* asteroide e farol */}
      <path d="M96 214 C100 176 136 160 180 162 C228 164 262 182 266 214 C240 236 124 238 96 214 Z" fill="url(#h-rock)" stroke="#0b1016" strokeWidth="2" />
      <path d="M118 196 C140 184 170 180 196 184" stroke="#8a9aa6" strokeWidth="2" fill="none" opacity=".5" />
      <circle cx="150" cy="206" r="6" fill="#141d26" /><circle cx="214" cy="200" r="4" fill="#141d26" />
      <path d="M166 172 L170 118 L190 118 L194 172 Z" fill="url(#h-tower)" stroke="#3a2610" strokeWidth="2" />
      <path d="M168 140 h24 M167 156 h26" stroke="#D7773F" strokeWidth="5" />
      <rect x="164" y="112" width="32" height="8" rx="2" fill="#5d686d" stroke="#3a2610" strokeWidth="1.5" />
      <rect x="168" y="92" width="24" height="20" rx="3" fill="#ffd59a" stroke="#3a2610" strokeWidth="2" />
      <path d="M172 92 L172 112 M180 92 L180 112 M188 92 L188 112" stroke="#d9a35a" strokeWidth="1.2" />
      <path d="M164 92 L180 78 L196 92 Z" fill="#793641" stroke="#3a2610" strokeWidth="2" />
      <circle cx="180" cy="76" r="2.5" fill="#E8CA99" />
      {/* frotas */}
      <g transform="translate(58 92) rotate(18)"><path d="M0 0 L18 6 L0 12 L4 6 Z" fill="#D7773F" stroke="#E8CA99" strokeWidth="1.4" /></g>
      <g transform="translate(36 120) rotate(14)"><path d="M0 0 L14 5 L0 10 L3 5 Z" fill="#D7773F" stroke="#E8CA99" strokeWidth="1.2" /></g>
      <g transform="translate(300 136) rotate(200)"><path d="M0 -8 L16 0 L0 8 L5 0 Z" fill="#9a4453" stroke="#A5AFB3" strokeWidth="1.4" /></g>
      <g transform="translate(326 112) rotate(196)"><path d="M0 -6 L12 0 L0 6 L4 0 Z" fill="#9a4453" stroke="#A5AFB3" strokeWidth="1.2" /></g>
      <rect y="230" width="360" height="30" fill="#0e141b" opacity=".0" />
      <path d="M0 240 C80 228 280 228 360 240 L360 260 L0 260 Z" fill="#0e141b" />
    </svg>
  );
}
