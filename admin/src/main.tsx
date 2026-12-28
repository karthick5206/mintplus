import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
// seller.mintplus.co.in serves this same build; on that address only the seller portal exists.
if (window.location.hostname.startsWith('seller.') && !window.location.pathname.startsWith('/seller')) {
  window.location.replace('/seller');
}

// Imported early so the install prompt is captured even before the layout mounts.
import './components/InstallApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Registers the (non-caching) service worker that makes the admin installable as "Mint+ Admin".
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
