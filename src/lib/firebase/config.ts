// // firebase.ts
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
  databaseURL:
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL!,
};

// ---- Clear old service workers on app start (only non-Firebase ones) ----
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  // Only clear non-Firebase service workers
  navigator.serviceWorker.getRegistrations().then(regs => {
    regs.forEach(reg => {
      // Only unregister non-Firebase service workers
      if (reg.scope !== `${window.location.origin}/` || 
          !reg.active?.scriptURL?.includes('firebase-messaging-sw.js')) {
        reg.unregister();
      }
    });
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
console.log(firebaseConfig);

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
let database: any = null;
try {
  if (firebaseConfig.databaseURL && 
      firebaseConfig.databaseURL !== 'undefined' && 
      firebaseConfig.databaseURL.startsWith('https://')) {
    database = getDatabase(app);
  }
} catch (error) {
  console.warn('⚠️ Firebase Realtime Database not available:', error);
}

export { database };
export const storage = getStorage(app);

// Initialize Firebase Messaging (only in browser environment)
let messaging: any = null;
let messagingInitialized = false;

const initializeMessaging = async () => {
  if (typeof window === 'undefined' || messagingInitialized) return;
  
  try {
    const supported = await isSupported();
    if (!supported) {
      console.warn('⚠️ Firebase Messaging not supported in this browser');
      return;
    }

    // Wait for any existing service workers to stabilize
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Check for existing Firebase service worker
    const existingRegistrations = await navigator.serviceWorker.getRegistrations();
    let firebaseRegistration = existingRegistrations.find(reg => 
      reg.active?.scriptURL?.includes('firebase-messaging-sw.js')
    );

    if (!firebaseRegistration) {
      console.log('🔄 Registering Firebase messaging service worker...');
      try {
        // Get current locale from URL and try both root and locale paths
        const currentLocale = window.location.pathname.split('/')[1];
        const isValidLocale = ['en', 'fr'].includes(currentLocale);
        
        const swPaths: string[] = [
          '/firebase-messaging-sw.js', // Standard path (should work with rewrite)
          ...(isValidLocale ? [`/${currentLocale}/firebase-messaging-sw.js`] : []), // Locale-specific path
        ];

        let registrationError;
        for (const swPath of swPaths) {
          try {
            console.log(`Trying service worker path: ${swPath}`);
            
            // Use root scope for Firebase messaging (allowed by Service-Worker-Allowed header)
            firebaseRegistration = await navigator.serviceWorker.register(swPath, {
              updateViaCache: 'none',
              scope: '/' // Root scope for Firebase messaging
            });
            console.log('✅ Firebase messaging service worker registered:', firebaseRegistration, 'with scope: /');
            break; // Success, exit loop
          } catch (pathError) {
            console.warn(`Failed to register service worker at ${swPath}:`, pathError instanceof Error ? pathError.message : String(pathError));
            registrationError = pathError;
          }
        }

        if (!firebaseRegistration) {
          throw registrationError || new Error('Failed to register service worker at any path');
        }
      } catch (error) {
        console.error('❌ Firebase service worker registration failed:', error);
        return;
      }
    }

    // Wait for the service worker to be ready
    if (firebaseRegistration) {
      await firebaseRegistration.update(); // Force update check
      
      // Send config to service worker
      const activeWorker = firebaseRegistration.active || firebaseRegistration.installing || firebaseRegistration.waiting;
      if (activeWorker) {
        activeWorker.postMessage({
          type: 'FIREBASE_CONFIG',
          config: firebaseConfig
        });
        console.log('✅ Firebase config sent to service worker');
      }
    }

    // Initialize messaging with the registered service worker
    try {
      messaging = getMessaging(app);
      messagingInitialized = true;
      console.log('✅ Firebase Messaging initialized successfully');
    } catch (messagingError) {
      console.error('❌ Firebase Messaging initialization failed:', messagingError);
      // Don't throw here, let the app continue
    }

  } catch (error) {
    console.error('❌ Error initializing Firebase Messaging:', error);
  }
};

// Initialize messaging when the window loads
if (typeof window !== 'undefined') {
  // Use a more reliable initialization approach
  const initWhenReady = () => {
    if (document.readyState === 'complete') {
      setTimeout(initializeMessaging, 500); // Small delay to ensure PWA SW is ready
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

console.log('Firebase Config:', {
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
    console.log('✅ Firebase emulators connected');
  } catch (error) {
    console.warn('⚠️ Could not connect to emulators:', error);
  }
}

// ---- Enhanced Offline Persistence Setup ----
export const setupOfflinePersistence = async () => {
  try {
    // Enable Firestore offline persistence
    await enableIndexedDbPersistence(db, {
      forceOwnership: false, // Allow multiple tabs to share persistence
    });
    console.log('✅ Firestore offline persistence enabled');
  } catch (error: any) {
    if (error.code === 'failed-precondition') {
      console.warn(
        '⚠️ Multiple tabs open, persistence can only be enabled in one tab at a time.'
      );
    } else if (error.code === 'unimplemented') {
      console.warn("⚠️ Current browser doesn't support persistence");
    } else {
      console.error('❌ Error enabling persistence:', error);
    }
  }

  // Set auth persistence
  try {
    await setPersistence(auth, browserLocalPersistence);
    console.log('✅ Auth persistence enabled');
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
      console.log('✅ Online - syncing data...');
      //TODO: We can add automatic sync logic here for background sync
    };

    const handleOffline = () => {
      console.warn('⚠️ Offline - using cached data');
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
export const isOfflineError = (error: any): boolean => {
  return (
    error?.code === 'unavailable' ||
    error?.code === 'failed-precondition' ||
    error?.message?.includes('offline') ||
    error?.message?.includes('network')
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
export const getMessagingInstance = async () => {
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
    console.log('✅ Firebase configured with real credentials');

    // Monitor Firestore connection state - removed top-level await
    import('firebase/firestore')
      .then(({ onSnapshotsInSync }) => {
        onSnapshotsInSync(db, () => {
          console.log('🔄 All listeners are in-sync');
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
