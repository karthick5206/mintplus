import { getApps, initializeApp } from 'firebase/app';
import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import { api } from '../api/client';
import { firebaseConfig, isFirebaseConfigured, vapidKey } from './firebaseConfig';

const TOKEN_STORAGE_KEY = 'mintplus_push_token';

function getFirebaseApp() {
  return getApps()[0] ?? initializeApp(firebaseConfig);
}

/** Requests notification permission, registers the FCM service worker, and sends the resulting
 * token to the backend. Quietly returns false (no error thrown) if Firebase isn't configured yet
 * (see firebaseConfig.ts), the browser doesn't support push, or the customer declines the
 * permission prompt -- callers should treat this as "not enabled" rather than a failure. */
export async function enablePushNotifications(): Promise<boolean> {
  if (!isFirebaseConfigured()) {
    console.warn('Firebase web push is not configured (VITE_FIREBASE_* env vars) -- skipping');
    return false;
  }
  if (!(await isSupported().catch(() => false))) return false;

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return false;

  // The service worker file is static (in public/) so it can't read Vite env vars directly --
  // its own config is passed through the registration URL's query string instead.
  const params = new URLSearchParams(firebaseConfig as Record<string, string>);
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params.toString()}`);

  const messaging = getMessaging(getFirebaseApp());
  const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
  if (!token) return false;

  await api.post('push/register', { token, platform: 'WEB' });
  localStorage.setItem(TOKEN_STORAGE_KEY, token);

  // The service worker's onBackgroundMessage only fires while this tab isn't focused -- this
  // covers the tab-open case so a push isn't silently dropped just because the site is active.
  onMessage(messaging, (payload) => {
    const title = payload.notification?.title;
    if (!title || Notification.permission !== 'granted') return;
    new Notification(title, { body: payload.notification?.body, icon: '/favicon.ico' });
  });

  return true;
}

export async function disablePushNotifications(): Promise<void> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!token) return;
  await api.delete(`push/unregister/${encodeURIComponent(token)}`).catch(() => {});
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function isPushEnabled(): boolean {
  return localStorage.getItem(TOKEN_STORAGE_KEY) !== null;
}
