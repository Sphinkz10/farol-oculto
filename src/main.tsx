import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/saira-condensed/latin-700.css';
import '@fontsource/saira-condensed/latin-800.css';
import '@fontsource/saira-condensed/latin-900.css';
import '@fontsource/saira-semi-condensed/latin-500.css';
import '@fontsource/saira-semi-condensed/latin-600.css';
import '@fontsource/saira-semi-condensed/latin-700.css';
import './styles.css';
import App from './ui/App';
import Studies from './ui/Studies';
import Gallery from './ui/Gallery';
const study = new URLSearchParams(location.search).has('estudos');
const gal = new URLSearchParams(location.search).has('galeria');
createRoot(document.getElementById('root')!).render(gal ? <Gallery /> : study ? <Studies /> : <App />);
if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.includes('claude')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
