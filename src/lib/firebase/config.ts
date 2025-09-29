// // firebase.ts
import { logger } from '@/lib/utils/logger';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  connectAuthEmulator,
  getAuth,
  setPersistence,
} from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import {
  connectFirestoreEmulator,
  enableIndexedDbPersistence,
  initializeFirestore,
  persistentLocalCache,
} from 'firebase/firestore';
import { getMessaging, isSupported } from 'firebase/messaging';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

// ---- Firebase Config ----
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'demo-api-key',
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'demo-project.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'demo-project',
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'demo-project.appspot.com',
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '123456789',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || 'demo-app-id',
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL!,
};

// ---- Clear old service workers on app start (only non-Firebase ones) ----
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  // Only clear non-Firebase service workers
  navigator.serviceWorker.getRegistrations().then(regs => {
    regs.forEach(reg => {
      // Only unregister non-Firebase service workers
      if (
        reg.scope !== `${window.location.origin}/` ||
        !reg.active?.scriptURL?.includes('firebase-messaging-sw.js')
      ) {
        reg.unregister();
      }
    });
  });

  // Clear payment-related cache if there are persistent errors
  import('@/lib/utils/cache-cleaner')
    .then(({ clearPaymentCache }) => {
      // Check for polling service errors in console
      const hasPollingErrors = localStorage.getItem('payment-polling-errors');
      if (hasPollingErrors) {
        console.log('🧹 Detected payment polling errors, clearing cache...');
        clearPaymentCache();
        localStorage.removeItem('payment-polling-errors');
      }
    })
    .catch(() => {
      // Silently handle import errors
    });
}

// ---- Simple cache clear function ----
export const clearServiceWorkerCache = async () => {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map(reg => reg.unregister()));
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map(name => caches.delete(name)));
    }
    window.location.reload();
  }
};
logger.debug('Firebase config loaded:', firebaseConfig);
// ---- Initialize Firebase ----
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// ---- Services ----
export const auth = getAuth(app);

// Firestore with local cache for PWA offline support
export const db = initializeFirestore(app, {
  // cacheSizeBytes: 40 * 1024 * 1024, // 40MB
  localCache: persistentLocalCache(),
});

// Initialize database only if databaseURL is properly set
let database: ReturnType<typeof getDatabase> | null = null;
try {
  if (
    firebaseConfig.databaseURL &&
    firebaseConfig.databaseURL !== 'undefined' &&
    firebaseConfig.databaseURL.startsWith('https://')
  ) {
    database = getDatabase(app);
  }
} catch (error) {
  console.warn('⚠️ Firebase Realtime Database not available:', error);
}

export { database };
export const storage = getStorage(app);

// Initialize Firebase Messaging (only in browser environment)
let messaging: ReturnType<typeof getMessaging> | null = null;
let messagingInitialized = false;

const initializeMessaging = async () => {
  if (typeof window === 'undefined' || messagingInitialized) return;

  try {
    // Check if we have valid Firebase configuration
    if (
      firebaseConfig.projectId === 'demo-project' ||
      firebaseConfig.apiKey === 'demo-api-key' ||
      firebaseConfig.messagingSenderId === '123456789'
    ) {
      console.warn(
        '⚠️ Firebase Messaging disabled: Using demo configuration. Please set up real Firebase project.'
      );
      return;
    }

    const supported = await isSupported();
    if (!supported) {
      console.warn('⚠️ Firebase Messaging not supported in this browser');
      return;
    }

    // Simple service worker registration
    logger.database('🔄 Registering Firebase messaging service worker...');
    const registration = await navigator.serviceWorker.register(
      '/firebase-messaging-sw.js',
      {
        scope: '/',
        updateViaCache: 'none',
      }
    );
    logger.database('✅ Firebase messaging service worker registered');
    // Send config to service worker
    if (registration.active) {
      registration.active.postMessage({
        type: 'FIREBASE_CONFIG',
        config: firebaseConfig,
      });
    }

    // Initialize messaging
    messaging = getMessaging(app);
    messagingInitialized = true;
    logger.database('✅ Firebase Messaging initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing Firebase Messaging:', error);
  }
};

// Initialize messaging when the window loads
if (typeof window !== 'undefined') {
  const initWhenReady = () => {
    if (document.readyState === 'complete') {
      setTimeout(initializeMessaging, 500);
    } else {
      window.addEventListener('load', () => {
        setTimeout(initializeMessaging, 500);
      });
    }
  };

  initWhenReady();
}

// ---- Auth Persistence ----
setPersistence(auth, browserLocalPersistence).catch(error => {
  console.error('Error setting auth persistence:', error);
});

// ---- TODO: Analytics Disabled (optional for PWA) ----
export const analytics = null;

// ---- Check if running locally ----
const isLocalEnv =
  typeof window !== 'undefined' &&
  process.env.NODE_ENV === 'development' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1');

// Remove this section as it conflicts with Firebase messaging service worker

logger.database('Firebase Config:', {
  ...firebaseConfig,
  apiKey: firebaseConfig.apiKey === 'demo-api-key' ? 'demo-api-key' : '***',
  isLocal: isLocalEnv,
});
// ---- Configure Emulators if running locally ----
if (isLocalEnv && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === 'true') {
  try {
    connectAuthEmulator(auth, 'http://localhost:9099');
    connectFirestoreEmulator(db, 'localhost', 8080);
    connectStorageEmulator(storage, 'localhost', 9199);
    logger.database('✅ Firebase emulators connected');
  } catch (error) {
    console.warn('⚠️ Could not connect to emulators:', error);
  }
}

// ---- Enhanced Offline Persistence Setup ----
export const setupOfflinePersistence = async () => {
  // Check if IndexedDB is available before trying to enable persistence
  const isIndexedDBAvailable =
    typeof window !== 'undefined' &&
    'indexedDB' in window &&
    window.indexedDB !== null;

  if (!isIndexedDBAvailable) {
    console.warn('⚠️ IndexedDB not available, using memory cache only');
    return;
  }

  try {
    // Enable Firestore offline persistence
    await enableIndexedDbPersistence(db, {
      forceOwnership: false, // Allow multiple tabs to share persistence
    });
    logger.database('✅ Firestore offline persistence enabled');
  } catch (error: any) {
    if (error.code === 'failed-precondition') {
      console.warn(
        '⚠️ Multiple tabs open, persistence can only be enabled in one tab at a time.'
      );
    } else if (error.code === 'unimplemented') {
      console.warn(
        "⚠️ Current browser doesn't support persistence, using memory cache"
      );
    } else {
      console.error('❌ Error enabling persistence:', error);
    }
  }

  // Set auth persistence
  try {
    await setPersistence(auth, browserLocalPersistence);
    logger.auth('✅ Auth persistence enabled');
  } catch (error) {
    console.error('❌ Error setting auth persistence:', error);
  }
};

// Initialize offline persistence on client side
if (typeof window !== 'undefined') {
  setupOfflinePersistence().catch(console.error);
}

// ---- Network Status Monitoring ----
export const initNetworkStatusMonitor = () => {
  if (typeof window !== 'undefined') {
    const handleOnline = () => {
      logger.database('✅ Online - syncing data...');
      // Trigger offline service queue processing
      import('@/lib/services/offlineService')
        .then(({ offlineService }) => {
          // Process any queued operations
          offlineService['processWriteQueue']();
        })
        .catch(() => {
          // Silently handle import errors
        });
    };

    const handleOffline = () => {
      logger.database('⚠️ Offline - using cached data');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }
};

// ---- Enhanced Error Handling Utilities ----
export const isOfflineError = (
  error: Error | { code?: string; message?: string }
): boolean => {
  return (
    (error as any)?.code === 'unavailable' ||
    (error as any)?.code === 'failed-precondition' ||
    (error as any)?.code === 'cancelled' ||
    (error as any)?.code === 'deadline-exceeded' ||
    (error?.message?.includes('offline') ?? false) ||
    (error?.message?.includes('network') ?? false) ||
    (error?.message?.includes('connection') ?? false)
  );
};

export const safeWindowClosedCheck = (windowRef: Window | null): boolean => {
  try {
    // Try to check if window is closed, but handle COOP restrictions
    return windowRef?.closed || false;
  } catch (error) {
    // If COOP policy blocks access, assume the window is closed
    console.warn(
      'COOP policy blocked window.closed access, assuming window is closed'
    );
    return true;
  }
};

// ---- Analytics Disabled (optional for PWA) ----
// export const analytics = null;

// ---- Firebase Messaging Instance ----
export const getMessagingInstance = async (): Promise<ReturnType<
  typeof getMessaging
> | null> => {
  if (typeof window === 'undefined') {
    return null;
  }

  const supported = await isSupported();
  if (!supported) {
    console.warn('Firebase Messaging not supported in this browser');
    return null;
  }

  // Ensure messaging is initialized first
  if (!messagingInitialized) {
    await initializeMessaging();
  }

  return messaging;
};

// ---- Debugging ----
if (typeof window !== 'undefined') {
  if (firebaseConfig.apiKey !== 'demo-api-key') {
    logger.database('✅ Firebase configured with real credentials');
    // Monitor Firestore connection state - removed top-level await
    import('firebase/firestore')
      .then(({ onSnapshotsInSync }) => {
        onSnapshotsInSync(db, () => {
          logger.database('🔄 All listeners are in-sync');
        });
      })
      .catch(console.error);
  } else {
    console.warn(
      '⚠️ Firebase is using demo credentials. Please set up env vars for production.'
    );
  }

  // Initialize network monitoring
  initNetworkStatusMonitor();
}

export default app;
