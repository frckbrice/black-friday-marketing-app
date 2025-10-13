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

// ---- Clear old service workers on app start (only conflicting ones) ----
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  // Clear any potentially conflicting service workers but keep Firebase messaging
  navigator.serviceWorker.getRegistrations().then(regs => {
    regs.forEach(reg => {
      const scriptURL = reg.active?.scriptURL || '';

      // Unregister old/conflicting service workers but keep the main Firebase one
      if (
        scriptURL.includes('/en/firebase-messaging-sw.js') ||
        scriptURL.includes('/fr/firebase-messaging-sw.js') ||
        (scriptURL.includes('sw.js') &&
          !scriptURL.includes('firebase-messaging-sw.js'))
      ) {
        console.log('🧹 Unregistering conflicting service worker:', scriptURL);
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

// Firestore with enhanced cache configuration
export const db = (() => {
  try {
    // Only use persistent cache in browser environment with IndexedDB support
    if (typeof window !== 'undefined' && 'indexedDB' in window) {
      return initializeFirestore(app, {
        localCache: persistentLocalCache(),
      });
    }
    // Server-side or no IndexedDB: use basic Firestore (memory cache)
    return initializeFirestore(app, {});
  } catch (error) {
    console.warn(
      '⚠️ Persistent cache unavailable, falling back to memory cache:',
      error
    );
    // Fallback to basic Firestore without cache configuration
    return initializeFirestore(app, {});
  }
})();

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

    // Initialize messaging first, then handle service worker separately
    messaging = getMessaging(app);
    messagingInitialized = true;
    logger.database('✅ Firebase Messaging initialized (basic mode)');

    // Handle service worker registration asynchronously without blocking
    handleServiceWorkerRegistration().catch(error => {
      logger.database(
        'ℹ️ Service worker registration failed, using basic messaging:',
        error.message
      );
    });
  } catch (error) {
    console.error('❌ Error initializing Firebase Messaging:', error);
    // Don't throw, just log the error to prevent app crashes
  }
};

// Separate function for service worker handling
const handleServiceWorkerRegistration = async () => {
  try {
    // Check if firebase-messaging-sw.js is already registered
    const registrations = await navigator.serviceWorker.getRegistrations();
    let swRegistration = registrations.find(
      reg =>
        reg.scope === window.location.origin + '/' &&
        reg.active?.scriptURL?.includes('firebase-messaging-sw.js')
    );

    if (!swRegistration) {
      // Register Firebase messaging service worker with timeout
      logger.database('🔄 Registering Firebase messaging service worker...');
      swRegistration = (await Promise.race([
        navigator.serviceWorker.register('/firebase-messaging-sw.js', {
          scope: '/',
          updateViaCache: 'none',
        }),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error('Service worker registration timeout')),
            3000
          )
        ),
      ])) as ServiceWorkerRegistration;

      logger.database('✅ Firebase messaging service worker registered');
    } else {
      logger.database(
        '✅ Firebase messaging service worker already registered'
      );
    }

    // Send config to service worker with timeout
    const sendConfigToSW = () => {
      if (swRegistration?.active) {
        swRegistration.active.postMessage({
          type: 'FIREBASE_CONFIG',
          config: firebaseConfig,
        });
        logger.database('✅ Firebase config sent to service worker');
      }
    };

    if (swRegistration.active) {
      sendConfigToSW();
    } else {
      // Wait for service worker to activate with timeout
      const activationPromise = new Promise<void>(resolve => {
        const handleStateChange = (event: Event) => {
          const target = event.target as ServiceWorker;
          if (target && target.state === 'activated') {
            swRegistration?.removeEventListener(
              'statechange',
              handleStateChange
            );
            sendConfigToSW();
            resolve();
          }
        };
        swRegistration?.addEventListener('statechange', handleStateChange);
      });

      await Promise.race([
        activationPromise,
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error('Service worker activation timeout')),
            2000
          )
        ),
      ]);
    }
  } catch (error: any) {
    throw new Error(`Service worker setup failed: ${error.message}`);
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
  // Enhanced platform and IndexedDB detection
  const isIndexedDBSupported = await checkIndexedDBSupport();

  if (!isIndexedDBSupported) {
    logger.database(
      'ℹ️ IndexedDB not fully supported, using memory cache only'
    );
    return;
  }

  // Check if this tab should be the primary tab for persistence
  const shouldEnablePersistence = await checkIfPrimaryTab();

  if (shouldEnablePersistence) {
    try {
      // Enable Firestore offline persistence with force ownership for primary tab
      await enableIndexedDbPersistence(db, {
        forceOwnership: true,
      });
      logger.database('✅ Firestore offline persistence enabled (primary tab)');

      // Mark this tab as the primary persistence tab
      localStorage.setItem('firebase-persistence-tab', window.location.href);
      localStorage.setItem(
        'firebase-persistence-tab-timestamp',
        Date.now().toString()
      );

      // Update timestamp periodically to indicate this tab is still active
      const timestampInterval = setInterval(() => {
        const currentPrimaryTab = localStorage.getItem(
          'firebase-persistence-tab'
        );
        if (currentPrimaryTab === window.location.href) {
          localStorage.setItem(
            'firebase-persistence-tab-timestamp',
            Date.now().toString()
          );
        } else {
          clearInterval(timestampInterval);
        }
      }, 2000); // Update every 2 seconds

      // Listen for tab close to clear primary status
      window.addEventListener('beforeunload', () => {
        const currentPrimaryTab = localStorage.getItem(
          'firebase-persistence-tab'
        );
        if (currentPrimaryTab === window.location.href) {
          localStorage.removeItem('firebase-persistence-tab');
          localStorage.removeItem('firebase-persistence-tab-timestamp');
        }
        clearInterval(timestampInterval);
      });
    } catch (error: any) {
      if (error.code === 'failed-precondition') {
        // Another tab already has persistence enabled, this is expected
        logger.database(
          'ℹ️ Persistence already enabled in another tab, using memory cache'
        );
      } else if (error.code === 'unimplemented') {
        logger.database('ℹ️ Platform IndexedDB incomplete, using memory cache');
      } else {
        logger.database(
          'ℹ️ Persistence unavailable, using memory cache:',
          error.message
        );
      }
    }
  } else {
    logger.database('ℹ️ Secondary tab detected, using memory cache only');
  }

  // Set auth persistence (this works across tabs)
  try {
    await setPersistence(auth, browserLocalPersistence);
    logger.auth('✅ Auth persistence enabled');
  } catch (error) {
    logger.auth('ℹ️ Auth persistence unavailable, using session persistence');
  }
};

// Enhanced IndexedDB support detection
const checkIndexedDBSupport = async (): Promise<boolean> => {
  if (typeof window === 'undefined') return false;

  // Basic IndexedDB availability check
  if (!('indexedDB' in window) || window.indexedDB === null) {
    return false;
  }

  // Check for known problematic environments
  const userAgent = navigator.userAgent.toLowerCase();
  const isIncognito = await checkIncognitoMode();

  // Skip IndexedDB test in known problematic environments
  if (
    isIncognito ||
    userAgent.includes('googlebot') ||
    userAgent.includes('bingbot')
  ) {
    return false;
  }

  // Test IndexedDB functionality
  try {
    return await new Promise(resolve => {
      // Quick test to see if IndexedDB works
      const testDBName = 'firebase-idb-test-' + Date.now();
      const request = indexedDB.open(testDBName, 1);

      request.onerror = () => resolve(false);
      request.onsuccess = () => {
        const db = request.result;
        db.close();
        // Clean up test database
        indexedDB.deleteDatabase(testDBName);
        resolve(true);
      };
      request.onupgradeneeded = () => {
        // Database creation succeeded
      };

      // Timeout after 500ms for faster detection
      setTimeout(() => resolve(false), 500);
    });
  } catch (error) {
    return false;
  }
};

// Check if running in incognito/private mode
const checkIncognitoMode = async (): Promise<boolean> => {
  try {
    // Test quota estimation to detect incognito mode
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      // In incognito mode, quota is usually very small
      return estimate.quota !== undefined && estimate.quota < 120000000; // Less than ~120MB
    }
    return false;
  } catch {
    return false;
  }
};

// Helper function to determine if this tab should enable persistence
const checkIfPrimaryTab = async (): Promise<boolean> => {
  return new Promise(resolve => {
    // Check if another tab already has persistence enabled
    const existingPrimaryTab = localStorage.getItem('firebase-persistence-tab');

    if (!existingPrimaryTab) {
      // No primary tab, this can be the primary
      resolve(true);
      return;
    }

    // Check if BroadcastChannel is supported
    if (!('BroadcastChannel' in window)) {
      // Fallback: check timestamp-based approach
      const lastUpdateKey = 'firebase-persistence-tab-timestamp';
      const lastUpdate = localStorage.getItem(lastUpdateKey);
      const now = Date.now();

      if (!lastUpdate || now - parseInt(lastUpdate) > 5000) {
        // Primary tab hasn't updated in 5 seconds, take over
        localStorage.removeItem('firebase-persistence-tab');
        resolve(true);
      } else {
        resolve(false);
      }
      return;
    }

    // Check if the existing primary tab is still active using BroadcastChannel
    const channel = new BroadcastChannel('firebase-persistence-check');
    let responseReceived = false;

    // Listen for response from existing primary tab
    channel.addEventListener('message', event => {
      if (event.data.type === 'ping-response') {
        responseReceived = true;
        resolve(false); // Primary tab is still active
        channel.close();
      }
    });

    // Send ping to check if primary tab is still active
    channel.postMessage({ type: 'ping' });

    // If no response within 1 second, assume primary tab is closed
    setTimeout(() => {
      if (!responseReceived) {
        localStorage.removeItem('firebase-persistence-tab');
        resolve(true); // Become the new primary tab
      }
      channel.close();
    }, 1000);
  });
};

// Listen for primary tab check messages
if (typeof window !== 'undefined') {
  // Check if BroadcastChannel is supported
  if ('BroadcastChannel' in window) {
    const channel = new BroadcastChannel('firebase-persistence-check');

    channel.addEventListener('message', event => {
      if (event.data.type === 'ping') {
        const currentPrimaryTab = localStorage.getItem(
          'firebase-persistence-tab'
        );
        if (currentPrimaryTab === window.location.href) {
          // This is the primary tab, respond to ping
          channel.postMessage({ type: 'ping-response' });
        }
      }
    });

    // Clean up on page unload
    window.addEventListener('beforeunload', () => {
      channel.close();
    });
  }
}

// Initialize offline persistence on client side
if (typeof window !== 'undefined') {
  setupOfflinePersistence().catch(() => {
    // Silently ignore persistence setup errors
    logger.database('ℹ️ Offline persistence setup completed with fallbacks');
  });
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
    logger.database(
      'Firebase is using demo credentials. Please set up env vars for production.'
    );
  }

  // Initialize network monitoring
  initNetworkStatusMonitor();
}

export default app;
