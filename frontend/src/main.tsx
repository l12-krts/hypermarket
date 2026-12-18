import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'krts.ui';
import { registerSW } from 'virtual:pwa-register';
import { I18nProvider } from './lib/i18n';
import { App } from './App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, refetchOnWindowFocus: true, retry: (n, e) => (e as { status?: number }).status !== 401 && n < 2 },
  },
});

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <BrowserRouter>
          {/* reducedMotion="user": springs and slides become fades for people who ask for less motion */}
          <MotionConfig reducedMotion="user">
            <App />
            <Toaster position="top-center" />
          </MotionConfig>
        </BrowserRouter>
      </I18nProvider>
    </QueryClientProvider>
  </StrictMode>,
);
