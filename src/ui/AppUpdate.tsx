// Aviso dentro da app Android quando há uma casca nova para instalar. O jogo em si atualiza-se sozinho.
import React, { useEffect, useState } from 'react';
import { APP_SHELL, NATIVE, ORIGIN, APK_URL } from './origin';

export function AppUpdate() {
  const [v, setV] = useState<string | null>(null);
  useEffect(() => {
    if (!NATIVE) return;
    fetch(`${ORIGIN}/apk.json`, { cache: 'no-store' }).then(r => r.json()).then((j: { version: string; shell?: number }) => {
      const latest = j.shell ?? Number(String(j.version).split('.')[1] ?? 0);
      if (latest > (APP_SHELL ?? 0)) setV(j.version);
    }).catch(() => { /* sem rede */ });
  }, []);
  if (!v) return null;
  return (
    <a className="app-update" href={APK_URL} target="_blank" rel="noopener">
      <span className="led c" /><span className="tx"><b>Versão {v} da app</b><span>Instala uma vez; depois o jogo atualiza-se sozinho.</span></span><span className="go">Atualizar</span>
    </a>
  );
}
