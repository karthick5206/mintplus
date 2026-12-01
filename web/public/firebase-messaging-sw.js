// Registered by src/push/pushClient.ts with its Firebase config appended as query params, since
// this static file (served as-is from public/) can't read Vite's build-time env vars itself.
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

const params = new URLSearchParams(self.location.search);
firebase.initializeApp({
  apiKey: params.get('apiKey'),
  authDomain: params.get('authDomain'),
  projectId: params.get('projectId'),
  storageBucket: params.get('storageBucket'),
  messagingSenderId: params.get('messagingSenderId'),
  appId: params.get('appId'),
});

const messaging = firebase.messaging();

// Only fires while the site isn't the focused tab -- foreground messages are handled in-app
// instead (see pushClient.ts), matching how most sites avoid double-notifying an active tab.
messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title;
  if (!title) return;
  self.registration.showNotification(title, {
    body: payload.notification?.body,
    icon: '/favicon.ico',
  });
});
