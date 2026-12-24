import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import App from './App';
import './index.css';
import '@/lib/i18n';
import { hideSplash, initNativeShell } from '@/lib/nativeShell';

void initNativeShell();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppProviders>
  </StrictMode>,
);

// Hand over from the native splash once the first frame is on screen.
requestAnimationFrame(() => hideSplash());
