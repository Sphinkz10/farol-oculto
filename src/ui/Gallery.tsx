import React from 'react';
import { PortraitArt, TeamEmblem } from './portraits';
import { Lume } from './art';
export default function Gallery() {
  return <div style={{ padding: 16, background: '#07090c', display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        {['ilda', 'bento', 'mira', 'nadia', 'saul', 'oren', 'vexa', 'ines', 'tobias', 'rhea'].map(id => <div key={id} style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}><PortraitArt id={id} size={160} /><PortraitArt id={id} size={48} /></div>)}
    <Lume size={140} />{['liga', 'heg', 'cor', 'mer'].map(t => <TeamEmblem key={t} team={t} size={48} />)}
  </div>;
}
