
importScripts(
  'https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js'
);
importScripts(
  'https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js'
);

firebase.initializeApp({
  apiKey: 'AIzaSyAkv5nyLc0D_FNUhzTtlfj2Zf25ixZNF0Q',
  authDomain: 'taches-6e82a.firebaseapp.com',
  projectId: 'aches-6e82a',
  storageBucket: 'taches-6e82a.firebasestorage.app',
  messagingSenderId: '37837141752',
  appId: '1:37837141752:web:aefb9672e5919f7b252d0d',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Notification reçue :', payload);

  const titre = payload.notification?.title || 'Gargote Mobile';
  const options = {
    body: payload.notification?.body || 'Vous avez une nouvelle notification.',
    icon: '/favicon.ico',
  };

  self.registration.showNotification(titre, options);
});
