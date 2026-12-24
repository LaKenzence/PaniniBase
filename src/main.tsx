import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { registerServiceWorker } from './registerSW';
import { startProgressTracking } from './store/progressHistory';
import { loadLang, useLangStore } from './i18n';

// PWA : cache hors ligne de l'app (prod uniquement)
registerServiceWorker();
startProgressTracking();

// En anglais ou en espagnol, on attend le dictionnaire pour ne pas afficher le français une fraction de seconde
const render = () => ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary fullScreen>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
void loadLang(useLangStore.getState().lang).finally(render);
