import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

(window as unknown as { __TAILOR_APP_MOUNTED__?: boolean }).__TAILOR_APP_MOUNTED__ = true;

try {
  registerSW({ immediate: true });
} catch {
  // Ignore service worker registration errors in restricted contexts
}
