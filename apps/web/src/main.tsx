/// <reference types="vite/client" />
import { createRoot } from 'react-dom/client';
import { preload } from 'react-dom';
import plex from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2?url';
import { Providers } from './app/providers.js';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import './styles.css';
import { App } from './app/App.js';

preload(plex, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });

createRoot(document.getElementById('root')!).render(
  <Providers>
    <App />
  </Providers>,
);
