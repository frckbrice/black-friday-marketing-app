/**
 * Browser Cache and Service Worker Cleaner
 *
 * Utilities to clear outdated cache, service workers, and localStorage
 * to fix issues with old polling service code or other cached bugs
 */

import { logger } from '@/lib/utils/logger';

export interface ClearCacheOptions {
  clearServiceWorkers?: boolean;
  clearLocalStorage?: boolean;
  clearSessionStorage?: boolean;
  clearIndexedDB?: boolean;
  clearCaches?: boolean;
  reloadAfterClear?: boolean;
}

/**
 * Comprehensive cache clearing function
 */
export async function clearBrowserCache(
  options: ClearCacheOptions = {}
): Promise<void> {
  const {
    clearServiceWorkers = true,
    clearLocalStorage = true,
    clearSessionStorage = true,
    clearIndexedDB = true,
    clearCaches = true,
    reloadAfterClear = true,
  } = options;

  logger.log('🧹 Starting browser cache cleanup...');

  try {
    // 1. Clear Service Workers (except Firebase Messaging)
    if (clearServiceWorkers && 'serviceWorker' in navigator) {
      logger.log('🔄 Clearing service workers...');
      const registrations = await navigator.serviceWorker.getRegistrations();

      for (const registration of registrations) {
        // Keep Firebase Messaging service worker
        if (
          registration.active?.scriptURL?.includes('firebase-messaging-sw.js')
        ) {
          logger.log('✅ Keeping Firebase Messaging service worker');
          continue;
        }

        await registration.unregister();
        logger.log('🗑️ Unregistered service worker:', registration.scope);
      }
    }

    // 2. Clear Cache Storage
    if (clearCaches && 'caches' in window) {
      logger.log('🔄 Clearing cache storage...');
      const cacheNames = await caches.keys();

      for (const cacheName of cacheNames) {
        // Keep important Firebase or Next.js caches if needed
        if (
          cacheName.includes('firebase-messaging') ||
          cacheName.includes('next-offline-workbox')
        ) {
          logger.log('✅ Keeping cache:', cacheName);
          continue;
        }

        await caches.delete(cacheName);
        logger.log('🗑️ Deleted cache:', cacheName);
      }
    }

    // 3. Clear Local Storage (except Firebase Auth)
    if (clearLocalStorage && typeof localStorage !== 'undefined') {
      logger.log('🔄 Clearing localStorage...');
      const keysToKeep = ['firebase:authUser:', 'firebase:host:'];

      const keys = Object.keys(localStorage);
      for (const key of keys) {
        // Keep Firebase auth tokens
        if (keysToKeep.some(keepKey => key.includes(keepKey))) {
          logger.log('✅ Keeping localStorage key:', key);
          continue;
        }

        localStorage.removeItem(key);
        logger.log('🗑️ Removed localStorage key:', key);
      }
    }

    // 4. Clear Session Storage
    if (clearSessionStorage && typeof sessionStorage !== 'undefined') {
      logger.log('🔄 Clearing sessionStorage...');
      sessionStorage.clear();
    }

    // 5. Clear IndexedDB (except Firebase)
    if (clearIndexedDB && 'indexedDB' in window) {
      logger.log('🔄 Clearing IndexedDB...');
      try {
        const databases = await indexedDB.databases();

        for (const db of databases) {
          if (
            db.name?.includes('firebase') ||
            db.name?.includes('firebaseLocalStorage')
          ) {
            logger.log('✅ Keeping Firebase database:', db.name);
            continue;
          }

          if (db.name) {
            const deleteReq = indexedDB.deleteDatabase(db.name);
            await new Promise((resolve, reject) => {
              deleteReq.onsuccess = () => resolve(void 0);
              deleteReq.onerror = () => reject(deleteReq.error);
            });
            logger.log('🗑️ Deleted IndexedDB:', db.name);
          }
        }
      } catch (error) {
        logger.warn('⚠️ Could not clear IndexedDB:', error);
      }
    }

    logger.log('✅ Cache cleanup completed successfully');

    // 6. Reload page if requested
    if (reloadAfterClear) {
      logger.log('🔄 Reloading page...');
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }
  } catch (error) {
    logger.error('❌ Error during cache cleanup:', error);
    throw error;
  }
}

/**
 * Quick cache clear for development
 */
export async function quickDevClear(): Promise<void> {
  await clearBrowserCache({
    clearServiceWorkers: true,
    clearLocalStorage: false, // Keep auth
    clearSessionStorage: true,
    clearIndexedDB: false, // Keep Firebase data
    clearCaches: true,
    reloadAfterClear: true,
  });
}

/**
 * Full cache clear for production issues
 */
export async function fullCacheClear(): Promise<void> {
  const confirmed = confirm(
    '⚠️ This will clear all browser data except Firebase authentication. Continue?'
  );

  if (confirmed) {
    await clearBrowserCache({
      clearServiceWorkers: true,
      clearLocalStorage: true,
      clearSessionStorage: true,
      clearIndexedDB: true,
      clearCaches: true,
      reloadAfterClear: true,
    });
  }
}

/**
 * Clear only payment-related cache (conservative)
 */
export async function clearPaymentCache(): Promise<void> {
  logger.log('🧹 Clearing payment-related cache...');

  try {
    // Clear payment-related localStorage keys
    if (typeof localStorage !== 'undefined') {
      const paymentKeys = Object.keys(localStorage).filter(
        key =>
          key.includes('payment') ||
          key.includes('transaction') ||
          key.includes('polling')
      );

      paymentKeys.forEach(key => {
        localStorage.removeItem(key);
        logger.log('🗑️ Removed payment key:', key);
      });
    }

    // Clear payment-related session storage
    if (typeof sessionStorage !== 'undefined') {
      const paymentKeys = Object.keys(sessionStorage).filter(
        key =>
          key.includes('payment') ||
          key.includes('transaction') ||
          key.includes('polling')
      );

      paymentKeys.forEach(key => {
        sessionStorage.removeItem(key);
        logger.log('🗑️ Removed payment session key:', key);
      });
    }

    // Clear payment-related caches
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      const paymentCaches = cacheNames.filter(
        name => name.includes('payment') || name.includes('api/payment')
      );

      for (const cacheName of paymentCaches) {
        await caches.delete(cacheName);
        logger.log('🗑️ Deleted payment cache:', cacheName);
      }
    }

    logger.log('✅ Payment cache cleared successfully');
  } catch (error) {
    logger.error('❌ Error clearing payment cache:', error);
  }
}

/**
 * Add cache cleaner to window for debugging
 */
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).clearCache = {
    quick: quickDevClear,
    full: fullCacheClear,
    payment: clearPaymentCache,
    custom: clearBrowserCache,
  };

  logger.log('🛠️ Cache cleaner available: window.clearCache');
}
