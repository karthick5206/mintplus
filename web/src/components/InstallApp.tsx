import { useRef, useState } from 'react';
import { promptInstall, useInstallMode } from '../pwa/install';

const DISMISS_KEY = 'mp-install-bar-dismissed-until';

function DownloadIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="inline h-5 w-5 align-text-bottom" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15V3M8 7l4-4 4 4M5 11v9h14v-9" />
    </svg>
  );
}

/** Opens the native install prompt, or on iPhone/iPad a sheet explaining Add to Home Screen. */
function useInstallAction() {
  const mode = useInstallMode();
  const dialogRef = useRef<HTMLDialogElement>(null);

  async function install() {
    if (mode === 'prompt') await promptInstall();
    else if (mode === 'ios') dialogRef.current?.showModal();
  }

  const iosDialog = (
    <dialog
      ref={dialogRef}
      aria-labelledby="ios-install-title"
      className="m-auto w-[min(92vw,380px)] rounded-2xl p-0 text-slate-800 backdrop:bg-black/40"
      onClick={(e) => e.target === dialogRef.current && dialogRef.current?.close()}
    >
      <div className="space-y-4 p-6">
        <div className="flex items-center gap-3">
          <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-xl" />
          <h2 id="ios-install-title" className="text-lg font-bold">
            Add MintPlus to your Home Screen
          </h2>
        </div>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>
            Tap the <b>Share</b> button <ShareIcon /> in Safari's toolbar.
          </li>
          <li>
            Scroll down and tap <b>Add to Home Screen</b>.
          </li>
          <li>
            Tap <b>Add</b>. MintPlus will open like an app from your Home Screen.
          </li>
        </ol>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="w-full rounded-full bg-brand-500 py-2.5 font-semibold text-white hover:bg-brand-600"
        >
          Got it
        </button>
      </div>
    </dialog>
  );

  return { mode, install, iosDialog };
}

/** Compact header button; icon-only on small screens. */
export function InstallAppButton() {
  const { mode, install, iosDialog } = useInstallAction();
  if (mode === 'none') return null;
  return (
    <>
      <button
        type="button"
        onClick={install}
        aria-label="Install the MintPlus app"
        title="Install the MintPlus app"
        className="flex items-center gap-1.5 rounded-full border border-accent-500 px-2 py-1.5 text-accent-600 hover:bg-accent-500 hover:text-white sm:px-3"
      >
        <DownloadIcon />
        <span className="hidden lg:inline">Install app</span>
      </button>
      {iosDialog}
    </>
  );
}

/** Dismissible bar at the bottom of the screen on phones, so the option is hard to miss. */
export function InstallAppBar() {
  const { mode, install, iosDialog } = useInstallAction();
  const [hidden, setHidden] = useState(() => Number(localStorage.getItem(DISMISS_KEY) ?? 0) > Date.now());
  if (mode === 'none' || hidden) return null;

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + 14 * 24 * 60 * 60 * 1000));
    setHidden(true);
  }

  return (
    <>
      <div className="fixed inset-x-3 bottom-3 z-50 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-lg ring-1 ring-slate-200 sm:hidden">
        <img src="/icons/icon-192.png" alt="" className="h-10 w-10 flex-none rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">Get the MintPlus app</p>
          <p className="truncate text-xs text-slate-500">Faster shopping, right from your home screen</p>
        </div>
        <button
          type="button"
          onClick={install}
          className="flex-none rounded-full bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-[#015a88]"
        >
          Install
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      {iosDialog}
    </>
  );
}
