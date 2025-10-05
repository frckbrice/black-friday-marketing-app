import { getMessagingInstance } from '@/lib/firebase/config';
import { getToken, Messaging, onMessage } from 'firebase/messaging';

export interface NotificationData {
  userId: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  data?: unknown;
  timestamp: number;
  userEmail?: string;
  fcmToken?: string;
}

export class NotificationServiceClient {
  private static instance: NotificationServiceClient;
  private fcmToken: string | null = null;
  private isInitialized = false;

  private constructor() {}

  // Helper method to get current locale from URL
  private getCurrentLocale(): string | null {
    if (typeof window === 'undefined') return null;

    const pathname = window.location.pathname;
    const localeMatch = pathname.match(/^\/([a-z]{2})(?:\/|$)/);
    const locale = localeMatch ? localeMatch[1] : null;

    // Validate that it's a supported locale
    if (locale && ['en', 'fr'].includes(locale)) {
      return locale;
    }

    // Default to English if no valid locale found
    return 'en';
  }

  // Send Firebase configuration to service worker
  private async sendFirebaseConfigToSW(
    registration: ServiceWorkerRegistration
  ): Promise<void> {
    try {
      // Get Firebase config from environment variables
      const firebaseConfig = {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
      };

      // Only send if we have a valid config
      if (firebaseConfig.apiKey && firebaseConfig.apiKey !== 'demo-api-key') {
        if (registration.active) {
          registration.active.postMessage({
            type: 'FIREBASE_CONFIG',
            config: firebaseConfig,
          });
          console.log('📤 Firebase config sent to service worker');
        }
      } else {
        console.warn('⚠️ Firebase config not available for service worker');
      }
    } catch (error) {
      console.warn('Failed to send Firebase config to service worker:', error);
    }
  }

  public static getInstance(): NotificationServiceClient {
    if (!NotificationServiceClient.instance) {
      NotificationServiceClient.instance = new NotificationServiceClient();
    }
    return NotificationServiceClient.instance;
  }

  // Initialize FCM for client-side use
  async initializeFCM(): Promise<string | null> {
    if (this.isInitialized && this.fcmToken) {
      return this.fcmToken;
    }

    try {
      // Check if we're in a browser environment
      if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
        throw new Error('Service workers not supported');
      }

      // Get Firebase Messaging instance with shorter timeout
      let messaging: Messaging | null;
      try {
        messaging = await Promise.race([
          getMessagingInstance(),
          new Promise<null>((_, reject) =>
            setTimeout(
              () =>
                reject(new Error('Firebase Messaging initialization timeout')),
              3000
            )
          ),
        ]);
      } catch (timeoutError) {
        console.warn('⚠️ Firebase Messaging initialization timeout');
        throw new Error('Firebase Messaging initialization timeout');
      }

      if (!messaging) {
        console.warn(
          '⚠️ Firebase Messaging not available - using demo configuration or not supported'
        );
        throw new Error('Firebase Messaging not supported or not initialized');
      }

      // Request permission first
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        console.warn('Notification permission denied:', permission);
        throw new Error(`Notification permission ${permission}`);
      }

      // Verify VAPID key exists
      const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
      if (!vapidKey) {
        throw new Error('VAPID key not configured');
      }

      // Get current locale from URL for service worker path
      const currentLocale = this.getCurrentLocale();

      // Try to get FCM token with locale-aware service worker registration
      let token: string | null = null;
      let attempts = 0;
      const maxAttempts = 3;

      while (!token && attempts < maxAttempts) {
        try {
          attempts++;

          // Method 1: Try with locale-specific service worker first
          if (attempts === 1) {
            const swPath = `/${currentLocale}/firebase-messaging-sw.js`;
            try {
              const registration = await navigator.serviceWorker.register(
                swPath,
                {
                  scope: `/${currentLocale}/`,
                  updateViaCache: 'none',
                }
              );

              // Wait for the service worker to be ready
              await navigator.serviceWorker.ready;

              // Send Firebase config to service worker
              await this.sendFirebaseConfigToSW(registration);

              token = await getToken(messaging, {
                vapidKey,
                serviceWorkerRegistration: registration,
              });

              if (token) {
                console.log(
                  `✅ FCM token obtained with locale-specific SW: ${swPath}`
                );
                break;
              }
            } catch (swError) {
              console.warn(
                `Locale-specific SW registration failed for ${swPath}:`,
                swError
              );
            }
          }

          // Method 2: Try with alternative locale-specific service worker
          if (!token && attempts === 2) {
            try {
              // Try the other locale as a fallback
              const fallbackLocale = currentLocale === 'en' ? 'fr' : 'en';
              const swPath = `/${fallbackLocale}/firebase-messaging-sw.js`;
              const registration = await navigator.serviceWorker.register(
                swPath,
                {
                  scope: `/${currentLocale}/`,
                  updateViaCache: 'none',
                }
              );

              await navigator.serviceWorker.ready;

              // Send Firebase config to service worker
              await this.sendFirebaseConfigToSW(registration);

              token = await getToken(messaging, {
                vapidKey,
                serviceWorkerRegistration: registration,
              });

              if (token) {
                console.log(
                  `✅ FCM token obtained with fallback SW: ${swPath}`
                );
                break;
              }
            } catch (swError) {
              console.warn('Fallback locale SW registration failed:', swError);
            }
          }

          // Method 3: Force register with English locale if no locale detected
          if (!token && attempts === 3) {
            try {
              console.log(
                'Attempting final registration with default English locale'
              );
              const swPath = '/en/firebase-messaging-sw.js';
              const registration = await navigator.serviceWorker.register(
                swPath,
                {
                  scope: '/en/',
                  updateViaCache: 'none',
                }
              );

              await navigator.serviceWorker.ready;

              // Send Firebase config to service worker
              await this.sendFirebaseConfigToSW(registration);

              token = await getToken(messaging, {
                vapidKey,
                serviceWorkerRegistration: registration,
              });

              if (token) {
                console.log(
                  '✅ FCM token obtained with default English locale'
                );
                break;
              }
            } catch (finalError) {
              console.warn('Final registration attempt failed:', finalError);
              console.warn('FCM initialization failed after all attempts');
            }
          }
        } catch (tokenError) {
          console.warn(`FCM token attempt ${attempts} failed:`, tokenError);
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      }

      if (token) {
        this.fcmToken = token;
        this.isInitialized = true;
        console.log('✅ FCM Token obtained successfully');
        return token as string;
      } else {
        throw new Error('Failed to get FCM token after multiple attempts');
      }
    } catch (error) {
      console.error('FCM initialization error:', error);
      this.isInitialized = true; // Mark as initialized to prevent infinite retries
      throw error;
    }
  }

  // Send push notification (client-side only)
  async sendPushNotification(
    notificationData: NotificationData
  ): Promise<void> {
    try {
      if (!this.fcmToken) {
        await this.initializeFCM();
      }

      if (!this.fcmToken) {
        throw new Error('FCM token not available');
      }

      // Send notification via API
      const response = await fetch('/api/notifications/send-fcm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: this.fcmToken,
          notification: {
            title: notificationData.title,
            body: notificationData.message,
            data: notificationData.data || {},
          },
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to send notification');
      }

      // console.log('✅ Push notification sent successfully');
    } catch (error) {
      console.error('Error sending push notification:', error);
      throw error;
    }
  }

  // Show browser notification
  async showBrowserNotification(
    notificationData: NotificationData
  ): Promise<void> {
    try {
      if (Notification.permission !== 'granted') {
        throw new Error('Notification permission not granted');
      }

      const notification = new Notification(notificationData.title, {
        body: notificationData.message,
        icon: '/en/icons/lottery_logo-192.png',
        badge: '/en/icons/lottery_logo-96.png',
        data: notificationData.data || {},
        tag: (notificationData.data as { tag?: string })?.tag || 'default',
        requireInteraction: true,
      });

      // Handle notification click
      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      // Auto-close after 5 seconds
      setTimeout(() => {
        notification.close();
      }, 5000);

      // console.log('✅ Browser notification shown');
    } catch (error) {
      console.error('Error showing browser notification:', error);
      throw error;
    }
  }

  // Set up foreground message listener
  setupForegroundListener(): void {
    if (typeof window === 'undefined') return;

    getMessagingInstance().then(messaging => {
      if (messaging) {
        onMessage(messaging, payload => {
          // console.log('Message received in foreground:', payload);
          // Show notification
          if (payload.notification) {
            this.showBrowserNotification({
              userId: '',
              title: payload.notification.title || 'New Notification',
              message:
                payload.notification.body || 'You have a new notification',
              type: 'info',
              timestamp: Date.now(),
              data: payload.data,
            });
          }
        });
      }
    });
  }

  // Get current FCM token
  getFCMToken(): string | null {
    return this.fcmToken;
  }

  // Check if FCM is initialized
  isFCMInitialized(): boolean {
    return this.isInitialized;
  }

  // Request notification permission
  async requestPermission(): Promise<NotificationPermission> {
    try {
      const permission = await Notification.requestPermission();
      // console.log('Notification permission:', permission);
      return permission;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      throw error;
    }
  }

  // Check if notifications are supported
  isSupported(): boolean {
    return 'Notification' in window && 'serviceWorker' in navigator;
  }

  // Test FCM functionality
  async testFCM(): Promise<{
    success: boolean;
    message: string;
    token?: string;
  }> {
    try {
      if (!this.isSupported()) {
        return {
          success: false,
          message:
            'Notifications or Service Workers not supported in this browser',
        };
      }

      const permission = await this.requestPermission();
      if (permission !== 'granted') {
        return {
          success: false,
          message: `Notification permission ${permission}`,
        };
      }

      const token = await this.initializeFCM();
      if (token) {
        return {
          success: true,
          message: 'FCM initialized successfully',
          token,
        };
      } else {
        return {
          success: false,
          message: 'Failed to get FCM token',
        };
      }
    } catch (error) {
      return {
        success: false,
        message:
          error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }
}

// Export singleton instance
export const notificationServiceClient =
  NotificationServiceClient.getInstance();
