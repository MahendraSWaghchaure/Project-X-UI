import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import App from './App';
import './index.css';
import '@/lib/i18n';
import { hideSplash, initNativeShell } from '@/lib/nativeShell';
import { initMonitoring } from '@/lib/monitoring';
import { AppErrorBoundary } from '@/components/layout/AppErrorBoundary';

initMonitoring();
void initNativeShell();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <AppProviders>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AppProviders>
    </AppErrorBoundary>
  </StrictMode>,
);

// Hand over from the native splash once the first frame is on screen.
requestAnimationFrame(() => hideSplash());
