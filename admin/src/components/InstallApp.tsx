import { useEffect, useState } from 'react';
import Modal from './Modal';

/**
 * "Install Mint+ Admin" button. Android/desktop Chrome & Edge: uses the browser's own install
 * prompt (beforeinstallprompt). iPhone/iPad: Safari has no prompt API, so we show the
 * Share -> "Add to Home Screen" steps. Hidden when already running as the installed app.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

// Registered at import time (main.tsx imports this module) because Chrome can fire the event
// before any React component has mounted.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

export default function InstallAppButton({ className = '' }: { className?: string }) {
  const [, force] = useState(0);
  const [help, setHelp] = useState<null | 'ios' | 'other'>(null);
  const [installed, setInstalled] = useState(() => isStandalone());

  useEffect(() => {
    const l = () => {
      force((n) => n + 1);
      if (isStandalone()) setInstalled(true);
    };
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  if (installed) return null;

  async function install() {
    if (deferredPrompt) {
      const p = deferredPrompt;
      await p.prompt();
      const { outcome } = await p.userChoice;
      if (outcome === 'accepted') deferredPrompt = null;
      force((n) => n + 1);
      return;
    }
    setHelp(isIos() ? 'ios' : 'other');
  }

  return (
    <>
      <button
        type="button"
        onClick={install}
        className={`flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b2f4e] whitespace-nowrap px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#071f36] ${className}`}
      >
        <img src="/icons/icon-192.png" alt="" className="h-5 w-5 rounded" />
        Install Mint+ Admin
      </button>

      {help && (
        <Modal title="Install Mint+ Admin" onClose={() => setHelp(null)}>
          <div className="space-y-4 text-sm text-slate-700">
            <div className="flex items-center gap-3">
              <img src="/icons/icon-192.png" alt="" className="h-14 w-14 rounded-xl" />
              <p>Add the admin console to your home screen. It opens full-screen like an app, with its own icon.</p>
            </div>
            {help === 'ios' ? (
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  Open this page in <b>Safari</b> (admin.mintplus.co.in).
                </li>
                <li>
                  Tap the <b>Share</b> button{' '}
                  <span aria-hidden="true" className="inline-block rounded border border-slate-300 px-1">
                    ⬆
                  </span>{' '}
                  at the bottom (top on iPad).
                </li>
                <li>
                  Scroll and tap <b>Add to Home Screen</b>.
                </li>
                <li>
                  Keep the name <b>Mint+ Admin</b> and tap <b>Add</b>.
                </li>
              </ol>
            ) : (
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  Open this page in <b>Chrome</b> (admin.mintplus.co.in).
                </li>
                <li>
                  Tap the <b>⋮</b> menu at the top right.
                </li>
                <li>
                  Tap <b>Install app</b> (or <b>Add to Home screen</b>) and confirm.
                </li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setHelp(null)}
              className="w-full rounded-lg bg-red-600 px-4 py-2.5 font-medium text-white hover:bg-red-700"
            >
              Got it
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
