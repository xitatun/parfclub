import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {isTauriRuntime} from './utils/runtime';

const isElectronRuntime =
  typeof navigator !== 'undefined' && navigator.userAgent.includes('Electron');

if (import.meta.env.PROD && !isElectronRuntime && !isTauriRuntime()) {
  const updateSW = registerSW({
    immediate: true,
    onOfflineReady() {
      window.dispatchEvent(new CustomEvent('atelier:pwa-offline-ready'));
    },
    onNeedRefresh() {
      window.dispatchEvent(new CustomEvent('atelier:pwa-need-refresh'));
    },
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        window.dispatchEvent(
          new CustomEvent('atelier:pwa-registered', { detail: { registration } })
        );
      }
    },
  });

  (window as unknown as { __atelierUpdateSW?: (reloadPage?: boolean) => Promise<void> }).__atelierUpdateSW =
    updateSW;
}

if (isTauriRuntime()) {
  // Внешние ссылки в настольном приложении открываем в системном браузере.
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.href;
      if (!/^https?:/i.test(href)) return;
      if (href.startsWith(window.location.origin)) return;
      event.preventDefault();
      void import('@tauri-apps/plugin-opener').then(({openUrl}) => openUrl(href));
    },
    true
  );
}

createRoot(document.getElementById('root')!).render(<App />);
