/**
 * Firebase Admin SDK Configuration (Server-Side Only)
 *
 * This file provides server-side Firebase Admin SDK access for API routes.
 * DO NOT import this in client-side code - use ./config.ts instead.
 *
 * Performance optimizations:
 * - Eager initialization when credentials are valid (no Proxy overhead)
 * - Cached service account parsing
 * - Optimized placeholder detection with early returns
 */

import { logger } from '@/lib/utils/logger';
import {
  cert,
  getApp,
  getApps,
  initializeApp,
  ServiceAccount,
} from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getDatabase } from 'firebase-admin/database';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

// Type guard to check if we're in server environment
const isServer = typeof window === 'undefined';

if (!isServer) {
  throw new Error(
    'Firebase Admin SDK can only be used server-side. Use @/lib/firebase/config for client-side operations.'
  );
}

// Cache for service account (parsed once)
let cachedServiceAccount: ServiceAccount | undefined | null = null;

// Optimized placeholder patterns (compiled regex for performance)
const PLACEHOLDER_PATTERNS = [
  /^your[_-]?/i,
  /^place[_-]?holder/i,
  /^example/i,
  /^replace[_-]?me/i,
  /^<.*>$/,
  /^\[.*\]$/,
] as const;

// Fast placeholder check with early return
const isPlaceholder = (value: string | undefined): boolean => {
  if (!value || value.length === 0) return true;
  // Early return for common placeholder prefixes
  const lower = value.toLowerCase();
  if (
    lower.startsWith('your') ||
    lower.startsWith('placeholder') ||
    lower.startsWith('example') ||
    lower.startsWith('replace')
  ) {
    return true;
  }
  // Check regex patterns only if needed
  return PLACEHOLDER_PATTERNS.some(pattern => pattern.test(value));
};

// Parse service account from environment variable or use individual fields (cached)
const getServiceAccount = (): ServiceAccount | undefined => {
  // Return cached result if already computed
  if (cachedServiceAccount !== null) {
    return cachedServiceAccount;
  }

  // Option 1: Use FIREBASE_SERVICE_ACCOUNT_KEY (JSON string)
  if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    try {
      const parsed = JSON.parse(
        process.env.FIREBASE_SERVICE_ACCOUNT_KEY
      ) as any;
      const projectId = parsed.projectId || parsed.project_id;
      const clientEmail = parsed.clientEmail || parsed.client_email;
      const privateKey = parsed.privateKey || parsed.private_key;

      if (
        projectId &&
        clientEmail &&
        privateKey &&
        !isPlaceholder(projectId) &&
        !isPlaceholder(clientEmail) &&
        !isPlaceholder(privateKey)
      ) {
        cachedServiceAccount = {
          projectId,
          clientEmail,
          privateKey: privateKey.replace(/\\n/g, '\n'),
        };
        return cachedServiceAccount;
      }
      logger.warn('FIREBASE_SERVICE_ACCOUNT_KEY contains placeholder values');
    } catch (error) {
      logger.error('Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:', error);
    }
  }

  // Option 2: Use individual environment variables
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (projectId && clientEmail && privateKey) {
    // Fast validation - check placeholders first
    if (
      !isPlaceholder(projectId) &&
      !isPlaceholder(clientEmail) &&
      !isPlaceholder(privateKey)
    ) {
      cachedServiceAccount = {
        projectId,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, '\n'),
      };
      return cachedServiceAccount;
    }
    logger.warn(
      'Firebase Admin environment variables contain placeholder values. Admin SDK will not be available.'
    );
  }

  // Cache undefined to avoid re-parsing
  cachedServiceAccount = undefined;
  return undefined;
};

// Initialize Firebase Admin App (optimized - eager when credentials available)
let adminApp: ReturnType<typeof getApp> | null = null;
let initializationAttempted = false;

const initializeFirebaseAdmin = (): ReturnType<typeof getApp> => {
  // Return cached app if already initialized
  if (adminApp) {
    return adminApp;
  }

  // Check if already initialized by another module
  if (getApps().length > 0) {
    adminApp = getApp();
    return adminApp;
  }

  try {
    const serviceAccount = getServiceAccount();
    const databaseURL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;

    // Get project ID - prefer from service account, fallback to env var
    // Strip quotes if present (common in .env files)
    const getProjectId = (): string | undefined => {
      const id =
        serviceAccount?.projectId ||
        process.env.FIREBASE_PROJECT_ID ||
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
      // Remove surrounding quotes if present
      return id?.replace(/^["']|["']$/g, '').trim();
    };

    const projectId = getProjectId();

    // Log for debugging if project ID is missing
    if (!projectId) {
      logger.error('❌ Project ID not found in environment variables');
      logger.error('Available env vars:', {
        FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID
          ? 'SET'
          : 'NOT SET',
        NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env
          .NEXT_PUBLIC_FIREBASE_PROJECT_ID
          ? 'SET'
          : 'NOT SET',
        hasServiceAccount: !!serviceAccount,
      });
    }

    // Initialize with service account if available
    if (serviceAccount) {
      if (!initializationAttempted) {
        logger.database(
          'Initializing Firebase Admin with service account credentials'
        );
      }

      // Ensure projectId is set - prefer explicit, then service account, then env var
      const finalProjectId = projectId || serviceAccount.projectId;
      if (!finalProjectId) {
        throw new Error(
          'Project ID is required but not found in service account or environment variables'
        );
      }

      adminApp = initializeApp({
        credential: cert(serviceAccount),
        projectId: finalProjectId, // Explicitly set projectId
        databaseURL,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      });

      // Verify the app has project ID
      if (adminApp.options.projectId) {
        logger.database(
          `✅ Firebase Admin initialized with project: ${adminApp.options.projectId}`
        );
      } else {
        logger.error(
          '⚠️ Warning: Firebase Admin app initialized but projectId is not set'
        );
      }

      if (!initializationAttempted) {
        logger.database('✅ Firebase Admin SDK initialized');
      }
      initializationAttempted = true;
      return adminApp;
    }

    // Fallback: Initialize with default credentials (works in GCP environments)
    // But we still need projectId explicitly set
    if (!projectId) {
      throw new Error(
        'Project ID is required. Set FIREBASE_PROJECT_ID or NEXT_PUBLIC_FIREBASE_PROJECT_ID in your environment variables.'
      );
    }

    if (!initializationAttempted) {
      logger.warn(
        '⚠️ Firebase service account not configured. Attempting to use default credentials (works in GCP only).'
      );
    }

    adminApp = initializeApp({
      projectId, // Explicitly set projectId for default credentials
      databaseURL,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    });

    // Verify the app has project ID
    if (adminApp.options.projectId) {
      if (!initializationAttempted) {
        logger.database(
          `✅ Firebase Admin SDK initialized (using default credentials) with project: ${adminApp.options.projectId}`
        );
      }
    } else {
      logger.error(
        '⚠️ Warning: Firebase Admin app initialized but projectId is not set'
      );
    }
    initializationAttempted = true;
    return adminApp;
  } catch (error) {
    initializationAttempted = true;
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    logger.error('❌ Failed to initialize Firebase Admin:', error);
    throw new Error(
      `Firebase Admin SDK initialization failed: ${errorMessage}. Please check your configuration in .env`
    );
  }
};

// Check if credentials are available (for optimization decision)
const hasValidCredentials = (): boolean => {
  return getServiceAccount() !== undefined || getApps().length > 0;
};

// Initialize early if credentials are available (performance optimization)
let adminAuthInstance: ReturnType<typeof getAuth> | null = null;
let adminFirestoreInstance: ReturnType<typeof getFirestore> | null = null;
let adminStorageInstance: ReturnType<typeof getStorage> | null = null;
let adminRealtimeDb: ReturnType<typeof getDatabase> | null = null;

// Eager initialization when credentials are present (no Proxy overhead)
if (hasValidCredentials()) {
  try {
    const app = initializeFirebaseAdmin();
    adminAuthInstance = getAuth(app);
    adminFirestoreInstance = getFirestore(app);
    adminStorageInstance = getStorage(app);

    // Configure Firestore settings (only once)
    try {
      adminFirestoreInstance.settings({
        ignoreUndefinedProperties: true,
      });
    } catch (error: any) {
      // Settings already configured (expected in HMR scenarios)
      if (
        !error?.message?.includes('already been initialized') &&
        !error?.message?.includes('settings() once')
      ) {
        throw error;
      }
    }

    // Initialize Realtime Database if URL is configured
    const databaseURL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
    if (
      databaseURL &&
      databaseURL !== 'undefined' &&
      databaseURL.startsWith('https://')
    ) {
      adminRealtimeDb = getDatabase(app);
      logger.database('✅ Firebase Admin Realtime Database initialized');
    }

    logger.database(
      '✅ Firebase Admin services initialized eagerly (optimized)'
    );
  } catch (error) {
    // Fall back to lazy initialization if eager init fails
    logger.warn(
      'Eager initialization failed, falling back to lazy init:',
      error
    );
  }
}

// Export Admin services - direct exports when eagerly initialized, lazy getters as fallback
// Performance: Direct property access when initialized, minimal overhead when lazy
const getAdminAuth = (): ReturnType<typeof getAuth> => {
  if (adminAuthInstance) return adminAuthInstance;

  try {
    const app = initializeFirebaseAdmin();
    adminAuthInstance = getAuth(app);
    return adminAuthInstance;
  } catch (error: any) {
    logger.warn(
      'Firebase Admin Auth initialization failed:',
      error?.message || error
    );
    // Return a mock object that throws helpful errors instead of crashing
    throw new Error(
      'Firebase Admin SDK not properly configured. ' +
        'Please set FIREBASE_SERVICE_ACCOUNT_KEY or FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, and FIREBASE_PROJECT_ID in your .env file.'
    );
  }
};

const getAdminFirestore = (): ReturnType<typeof getFirestore> => {
  if (adminFirestoreInstance) return adminFirestoreInstance;
  const app = initializeFirebaseAdmin();
  adminFirestoreInstance = getFirestore(app);
  try {
    adminFirestoreInstance.settings({
      ignoreUndefinedProperties: true,
    });
  } catch (error: any) {
    // Settings already configured - ignore
    if (
      !error?.message?.includes('already been initialized') &&
      !error?.message?.includes('settings() once')
    ) {
      throw error;
    }
  }
  return adminFirestoreInstance;
};

const getAdminStorage = (): ReturnType<typeof getStorage> => {
  if (adminStorageInstance) return adminStorageInstance;
  const app = initializeFirebaseAdmin();
  adminStorageInstance = getStorage(app);
  return adminStorageInstance;
};

// Export as Proxy only if not eagerly initialized (performance optimization)
// When eagerly initialized, Proxy overhead is avoided
export const adminAuth = adminAuthInstance
  ? adminAuthInstance
  : new Proxy({} as ReturnType<typeof getAuth>, {
      get(_target, prop) {
        try {
          const auth = getAdminAuth();
          const value = auth[prop as keyof ReturnType<typeof getAuth>];
          // Bind functions to maintain correct 'this' context
          if (typeof value === 'function') {
            return value.bind(auth);
          }
          return value;
        } catch (error: any) {
          // Handle initialization errors gracefully
          if (prop === 'verifyIdToken') {
            // Return a function that rejects with a helpful error
            return async () => {
              throw new Error(
                'Firebase Admin SDK not properly configured. ' +
                  'Authentication verification is disabled. ' +
                  'Please configure Admin SDK credentials in your .env file.'
              );
            };
          }
          // For other properties, throw the error
          throw error;
        }
      },
    });

export const adminFirestore = adminFirestoreInstance
  ? adminFirestoreInstance
  : new Proxy({} as ReturnType<typeof getFirestore>, {
      get(_target, prop) {
        const firestore = getAdminFirestore();
        const value = firestore[prop as keyof ReturnType<typeof getFirestore>];
        // Bind functions to maintain correct 'this' context
        if (typeof value === 'function') {
          return value.bind(firestore);
        }
        return value;
      },
    });

export const adminStorage = adminStorageInstance
  ? adminStorageInstance
  : new Proxy({} as ReturnType<typeof getStorage>, {
      get(_target, prop) {
        const storage = getAdminStorage();
        const value = storage[prop as keyof ReturnType<typeof getStorage>];
        // Bind functions to maintain correct 'this' context
        if (typeof value === 'function') {
          return value.bind(storage);
        }
        return value;
      },
    });

// Realtime Database - lazy initialization
const getAdminDatabase = (): ReturnType<typeof getDatabase> | null => {
  if (adminRealtimeDb) {
    return adminRealtimeDb;
  }

  try {
    const databaseURL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
    if (
      databaseURL &&
      databaseURL !== 'undefined' &&
      databaseURL.startsWith('https://')
    ) {
      const app = initializeFirebaseAdmin();
      adminRealtimeDb = getDatabase(app);
      logger.database('✅ Firebase Admin Realtime Database initialized');
      return adminRealtimeDb;
    }
    return null;
  } catch (error) {
    logger.warn('⚠️ Firebase Admin Realtime Database not available:', error);
    return null;
  }
};

// Export database - direct export when initialized, lazy getter as fallback
export const adminDatabase = adminRealtimeDb
  ? adminRealtimeDb
  : (new Proxy({} as ReturnType<typeof getDatabase>, {
      get(_target, prop) {
        const db = getAdminDatabase();
        if (!db) {
          throw new Error(
            'Firebase Admin Realtime Database is not configured. Please set NEXT_PUBLIC_FIREBASE_DATABASE_URL in your .env file.'
          );
        }
        return (db as any)[prop];
      },
    }) as ReturnType<typeof getDatabase>);

/**
 * Helper function to verify Firebase ID token
 * Use this in API routes to authenticate requests
 */
export const verifyIdToken = async (idToken: string) => {
  try {
    const auth = getAdminAuth();
    const decodedToken = await auth.verifyIdToken(idToken);
    return decodedToken;
  } catch (error) {
    logger.error('Failed to verify ID token:', error);
    throw new Error('Invalid authentication token');
  }
};

/**
 * Helper function to get user by UID
 */
export const getUserByUid = async (uid: string) => {
  try {
    const auth = getAdminAuth();
    const userRecord = await auth.getUser(uid);
    return userRecord;
  } catch (error) {
    logger.error('Failed to get user by UID:', error);
    throw new Error('User not found');
  }
};

/**
 * Server-side timestamp helper (using Firestore FieldValue)
 */
export const serverTimestamp = () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { FieldValue } = require('firebase-admin/firestore');
  return FieldValue.serverTimestamp();
};

/**
 * Helper to check if Firebase Admin is properly configured
 */
export const isAdminConfigured = (): boolean => {
  return getServiceAccount() !== undefined;
};

// Log configuration status (only once)
if (!initializationAttempted) {
  if (isAdminConfigured()) {
    logger.database(
      '✅ Firebase Admin properly configured with service account'
    );
  } else {
    logger.warn(
      '⚠️ Firebase Admin using default credentials. Set FIREBASE_SERVICE_ACCOUNT_KEY or individual env vars for production.'
    );
  }
}

// Export the app getter function
export default initializeFirebaseAdmin;
