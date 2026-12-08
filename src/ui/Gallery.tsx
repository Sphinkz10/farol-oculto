import React from 'react';
import { PortraitArt, TeamEmblem } from './portraits';
import { Lume } from './art';
import { Hero } from './hero';
export default function Gallery() {
  return <div style={{ padding: 16, background: '#0e141b', display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
    <div style={{ width: 360 }}><Hero /></div>
    {['ilda', 'bento', 'mira', 'oren', 'vexa', 'ines'].map(id => <div key={id} style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}><PortraitArt id={id} size={160} /><PortraitArt id={id} size={48} /></div>)}
    <Lume size={140} />{['liga', 'heg', 'cor', 'mer'].map(t => <TeamEmblem key={t} team={t} size={48} />)}
  </div>;
}
