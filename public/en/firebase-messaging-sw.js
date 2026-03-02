// Firebase Cloud Messaging Service Worker
// This file must be in the public directory to be accessible at root level

// Import Firebase scripts
importScripts(
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js'
);
importScripts(
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js'
);

// Basic environment detection to avoid noisy logs in production
const isProductionEnv =
  typeof self !== 'undefined' &&
  self.location &&
  self.location.hostname &&
  self.location.hostname !== 'localhost' &&
  !self.location.hostname.startsWith('127.') &&
  !self.location.hostname.startsWith('192.168.') &&
  !self.location.hostname.endsWith('.local');

function devLog(...args) {
  if (!isProductionEnv) {
    // eslint-disable-next-line no-console
    console.log(...args);
  }
}

function devError(...args) {
  if (!isProductionEnv) {
    // eslint-disable-next-line no-console
    console.error(...args);
  }
}

devLog('🔥 Firebase Messaging Service Worker v4.0 starting...');

// Force immediate activation
self.addEventListener('install', event => {
  devLog('🚀 SW v4.0 installing, skipping waiting...');
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  devLog('✅ SW v4.0 activated, claiming clients...');
  event.waitUntil(self.clients.claim());
});

// Firebase configuration will be received from the main app
let firebaseConfig = null;
let firebaseApp = null;
let messaging = null;
let isInitialized = false;

// Initialize Firebase with provided config
function initializeFirebase(config) {
  try {
    if (!isInitialized && config && config.apiKey) {
      devLog('🔄 Initializing Firebase in service worker...');
      firebaseConfig = config;
      firebaseApp = firebase.initializeApp(config);
      messaging = firebase.messaging();
      isInitialized = true;
      devLog('✅ Firebase initialized in service worker:', config.projectId);
      setupBackgroundMessageHandler();
      return true;
    }
    return false;
  } catch (error) {
    devError('❌ Error initializing Firebase in service worker:', error);
    return false;
  }
}

// Listen for configuration from the main app
self.addEventListener('message', event => {
  devLog('📨 Service worker received message:', event.data);

  if (event.data && event.data.type === 'FIREBASE_CONFIG') {
    const newConfig = event.data.config;

    if (
      newConfig &&
      newConfig.apiKey &&
      newConfig.apiKey !== 'demo-api-key' &&
      !isInitialized
    ) {
      devLog('✅ Received Firebase config in service worker');
      initializeFirebase(newConfig);
    }
  }
});

// Handle background messages
function setupBackgroundMessageHandler() {
  if (messaging) {
    messaging.onBackgroundMessage(payload => {
      devLog('📱 Received background message:', payload);

      const notificationTitle =
        payload.notification?.title ||
        payload.data?.title ||
        'New Notification';
      const notificationOptions = {
        body:
          payload.notification?.body ||
          payload.data?.body ||
          'You have a new notification',
        icon: '/icons/lottery_logo.jpeg',
        badge: '/icons/lottery_logo.jpeg',
        data: payload.data || {},
        tag: payload.data?.tag || 'game-notification',
        requireInteraction: true,
        actions: [
          {
            action: 'open',
            title: 'Open App',
          },
          {
            action: 'close',
            title: 'Dismiss',
          },
        ],
      };

      return self.registration.showNotification(
        notificationTitle,
        notificationOptions
      );
    });
    devLog('✅ Background message handler setup complete');
  }
}

// Handle notification click events
self.addEventListener('notificationclick', event => {
  devLog('👆 Notification clicked:', event);

  event.notification.close();

  if (event.action === 'open' || !event.action) {
    // Open the app in the appropriate locale (detect from current context or default to English)
    event.waitUntil(
      clients.matchAll().then(clientList => {
        // Check if app is already open in any locale
        for (const client of clientList) {
          if (
            (client.url.includes('/en/') ||
              client.url.includes('/fr/') ||
              client.url === '/en' ||
              client.url === '/fr') &&
            'focus' in client
          ) {
            return client.focus();
          }
        }
        // Otherwise open a new window (default to English locale)
        if (clients.openWindow) {
          return clients.openWindow('/en/');
        }
      })
    );
  }
});

// Handle notification close events
self.addEventListener('notificationclose', event => {
  devLog('❌ Notification closed:', event);
  // Optional: Track notification dismissal analytics
});

devLog('✅ Firebase Messaging Service Worker loaded successfully');
