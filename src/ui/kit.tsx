import React, { useEffect, useState } from 'react';
import { Icon } from './art';

export function Sheet({ title, onClose, children, foot, two, closable = true, info }: { title: string; onClose: () => void; children: React.ReactNode; foot?: React.ReactNode; two?: boolean; closable?: boolean; info?: React.ReactNode }) {
  const [showInfo, setShowInfo] = useState(false);
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && closable) onClose(); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);
  return (
    <div className="scrim" onClick={e => { if (e.target === e.currentTarget && closable) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="grab" />
        <div className="sh-head">{info ? <button className="info-btn" aria-label="Mais informação" aria-expanded={showInfo} onClick={() => setShowInfo(!showInfo)}>i</button> : <span />}<h2>{title}</h2>{closable ? <button className="icon-btn" aria-label="Fechar" onClick={onClose}>{Icon.close}</button> : <span />}</div>
        <div className="sh-body">{showInfo && <div className="note">{info}</div>}{children}</div>
        {foot && <div className={`sh-foot ${two ? 'two' : ''}`}>{foot}</div>}
      </div>
    </div>
  );
}


export function Toggle({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return <div className="toggle-row"><span>{label}</span><button className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} /></div>;
}

/** Botão «i»: esconde explicações até serem pedidas. */
export function Info({ title, children }: { title: string; children: React.ReactNode }) {
  const [o, setO] = useState(false);
  return <>
    <button className="info-btn" aria-label={`Mais sobre ${title}`} onClick={e => { e.stopPropagation(); setO(true); }}>i</button>
    {o && <Sheet title={title} onClose={() => setO(false)}><div className="info-body">{children}</div></Sheet>}
  </>;
}
