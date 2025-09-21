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
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    'https://lottery-app-91c88-default-rtdb.firebaseio.com',
};

// ---- un-register service worker ----
// navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister()))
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

export const database = getDatabase(app);
export const storage = getStorage(app);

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

// ---- un-register service worker ----
if (typeof window !== 'undefined') {
  navigator.serviceWorker
    ?.getRegistrations()
    .then(regs => regs.forEach(r => r.unregister()));
}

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

// ----TODO: Messaging Disabled (optional for PWA) ----
export const getMessagingInstance = async () => {
  console.warn('Firebase Messaging is temporarily disabled');
  return null;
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
