// Firebase Cloud Messaging Service Worker
// This file must be in the public directory to be accessible at root level

// Import Firebase scripts
importScripts(
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js'
);
importScripts(
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js'
);

console.log('🔥 Firebase Messaging Service Worker v3.0 starting...');

// Force immediate activation
self.addEventListener('install', () => {
  console.log('🚀 SW v3.0 installing, skipping waiting...');
  self.skipWaiting();
});

self.addEventListener('activate', () => {
  console.log('✅ SW v3.0 activated, claiming clients...');
  self.clients.claim();
});

// Default Firebase configuration - will be updated by the main app
let firebaseConfig = {
  apiKey: 'demo-api-key',
  authDomain: 'demo-project.firebaseapp.com',
  projectId: 'demo-project',
  storageBucket: 'demo-project.appspot.com',
  messagingSenderId: '123456789',
  appId: 'demo-app-id',
};

let firebaseApp = null;
let messaging = null;
let isInitialized = false;

// Simple Firebase initialization
function initializeFirebase(config) {
  try {
    if (!isInitialized) {
      firebaseApp = firebase.initializeApp(config);
      messaging = firebase.messaging();
      isInitialized = true;
      console.log(
        '✅ Firebase initialized in service worker:',
        config.projectId
      );
      setupBackgroundMessageHandler();
    }
    return true;
  } catch (error) {
    console.error('❌ Error initializing Firebase in service worker:', error);
    return false;
  }
}

// Listen for configuration from the main app
self.addEventListener('message', event => {
  console.log('📨 Service worker received message:', event.data);

  if (event.data && event.data.type === 'FIREBASE_CONFIG') {
    const newConfig = event.data.config;

    if (newConfig.apiKey !== 'demo-api-key' && !isInitialized) {
      firebaseConfig = newConfig;
      console.log('✅ Firebase config updated in service worker');
      initializeFirebase(firebaseConfig);
    }
  }
});

// Initialize Firebase with default config initially (only if config is not demo)
if (firebaseConfig.apiKey !== 'demo-api-key') {
  initializeFirebase(firebaseConfig);
} else {
  console.log('⏳ Waiting for real Firebase config from main app...');
}

// Handle background messages - Simple setup
let backgroundHandlerSetup = false;
function setupBackgroundMessageHandler() {
  if (messaging && !backgroundHandlerSetup) {
    messaging.onBackgroundMessage(payload => {
      console.log('📱 Received background message:', payload);

      const notificationTitle =
        payload.notification?.title || 'New Notification';
      const notificationOptions = {
        body: payload.notification?.body || 'You have a new notification',
        icon: '/en/icons/lottery_logo-192.png',
        badge: '/en/icons/lottery_logo-96.png',
        data: payload.data || {},
        tag: payload.data?.tag || 'default',
        requireInteraction: true,
        actions: [
          {
            action: 'open',
            title: 'Open App',
          },
          {
            action: 'close',
            title: 'Close',
          },
        ],
      };

      return self.registration.showNotification(
        notificationTitle,
        notificationOptions
      );
    });
    backgroundHandlerSetup = true;
    console.log('✅ Background message handler setup complete');
  }
}

// Handle notification click events
self.addEventListener('notificationclick', event => {
  console.log('👆 Notification clicked:', event);

  event.notification.close();

  if (event.action === 'open' || !event.action) {
    // Open the app
    event.waitUntil(clients.openWindow('/'));
  }
});

// Handle notification close events
self.addEventListener('notificationclose', event => {
  console.log('❌ Notification closed:', event);
});

console.log('✅ Firebase Messaging Service Worker loaded successfully');
