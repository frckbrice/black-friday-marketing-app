// Firebase Cloud Messaging Service Worker
// This file must be in the public directory to be accessible at root level

// Import Firebase scripts
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

console.log('🔥 Firebase Messaging Service Worker v2.0 starting...');

// Default Firebase configuration - will be updated by the main app
let firebaseConfig = {
  apiKey: "demo-api-key",
  authDomain: "demo-project.firebaseapp.com", 
  projectId: "demo-project",
  storageBucket: "demo-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "demo-app-id",
};

let firebaseApp = null;
let messaging = null;
let isInitialized = false;

// Initialize Firebase function
function initializeFirebase(config) {
  try {
    // Only initialize if not already initialized or if config has changed
    if (!isInitialized || (firebaseApp && firebaseConfig.apiKey !== config.apiKey)) {
      if (firebaseApp) {
        try {
          firebaseApp.delete();
        } catch (deleteError) {
          console.warn('App already deleted or error deleting:', deleteError.message);
        }
      }
      
      firebaseApp = firebase.initializeApp(config, 'messaging-sw');
      messaging = firebase.messaging();
      isInitialized = true;
      
      console.log('✅ Firebase initialized in service worker:', config.projectId);
      
      // Setup background message handler after initialization
      setTimeout(setupBackgroundMessageHandler, 100);
    }
    return true;
  } catch (error) {
    console.error('❌ Error initializing Firebase in service worker:', error);
    return false;
  }
}

// Listen for configuration from the main app
self.addEventListener('message', (event) => {
  console.log('📨 Service worker received message:', event.data);
  
  if (event.data && event.data.type === 'FIREBASE_CONFIG') {
    const newConfig = event.data.config;
    
    // Only reinitialize if config is different and valid
    if (newConfig.apiKey !== 'demo-api-key' && 
        (!isInitialized || firebaseConfig.apiKey !== newConfig.apiKey)) {
      firebaseConfig = newConfig;
      console.log('✅ Firebase config updated in service worker');
      initializeFirebase(firebaseConfig);
    }
  }
});

// Initialize Firebase with default config initially
initializeFirebase(firebaseConfig);

// Handle background messages - Setup function for better initialization timing
let backgroundHandlerSetup = false;
function setupBackgroundMessageHandler() {
  if (messaging && !backgroundHandlerSetup) {
    messaging.onBackgroundMessage(payload => {
      console.log('📱 Received background message:', payload);

      const notificationTitle = payload.notification?.title || 'New Notification';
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
  } else if (!messaging) {
    console.warn('⚠️ Messaging not available in service worker');
  }
}

// Handle notification click events
self.addEventListener('notificationclick', event => {
  console.log('👆 Notification clicked:', event);
  
  event.notification.close();
  
  if (event.action === 'open' || !event.action) {
    // Open the app
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// Handle notification close events
self.addEventListener('notificationclose', event => {
  console.log('❌ Notification closed:', event);
});

// Handle push events (fallback for older browsers)
self.addEventListener('push', event => {
  console.log('📨 Push event received:', event);

  if (event.data) {
    try {
      const payload = event.data.json();
      const notificationTitle = payload.notification?.title || 'New Notification';
      const notificationOptions = {
        body: payload.notification?.body || 'You have a new notification',
        icon: '/en/icons/lottery_logo-192.png',
        badge: '/en/icons/lottery_logo-96.png',
        data: payload.data || {},
        tag: payload.data?.tag || 'default',
        requireInteraction: true,
      };

      event.waitUntil(
        self.registration.showNotification(
          notificationTitle,
          notificationOptions
        )
      );
    } catch (error) {
      console.error('❌ Error parsing push data:', error);
    }
  }
});

console.log('✅ Firebase Messaging Service Worker loaded successfully');