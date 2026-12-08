import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import './styles.css';
import App from './ui/App';
import Studies from './ui/Studies';
const study = new URLSearchParams(location.search).has('estudos');
createRoot(document.getElementById('root')!).render(study ? <Studies /> : <App />);
if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.includes('claude')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
