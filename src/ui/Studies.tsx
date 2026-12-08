// Três estudos visuais sobre a mesma decisão de mapa: a Hegemonia escolhe para onde enviar a primeira frota.
import React from 'react';
import { newGame, apply, viewFor } from '../engine/game';
import { belief } from '../engine/bot';
import { GalaxyMap, MapStyle } from './Map';
export default function Studies() {
  const g = apply(newGame(5), { type: 'placeFarol', system: 'rocha' });
  const v = viewFor(g, 'heg'); const heat = belief(v);
  const marks = new Set(['nadir', 'cinza', 'mares', 'vau', 'pedra']);
  const notes: Record<MapStyle, string> = {
    A: 'A · Equilíbrio: planetas médios, peças junto ao planeta, mapa inteiro visível.',
    B: 'B · Planetas grandes: leitura imediata, mas a Orla aperta-se em ecrãs baixos.',
    C: 'C · Peças em órbita: unidades separadas do planeta, mais ar entre sistemas.',
  };
  return (
    <div style={{ display: 'flex', gap: 16, padding: 16, background: '#0c1218', overflow: 'auto', height: '100%' }}>
      {(['A', 'B', 'C'] as MapStyle[]).map(st => (
        <div key={st} style={{ width: 360, flex: 'none' }}>
          <div style={{ height: 560 }}><GalaxyMap view={v} selected="cinza" onSelect={() => {}} marks={marks} sources={new Set(['ferrum', 'coroa'])} heat={heat} signalRegion="orla" style={st} interactive={false} /></div>
          <p style={{ color: '#eef1ee', font: '700 14px "Saira Semi Condensed"' }}>{notes[st]}</p>
        </div>
      ))}
    </div>
  );
}
