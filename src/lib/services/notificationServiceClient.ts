import { getMessagingInstance } from '@/lib/firebase/config';
import { getToken, onMessage } from 'firebase/messaging';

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

      // console.log('🔄 Initializing FCM...');
      // Wait a bit for service worker to be ready
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Get Firebase Messaging instance
      // console.log('🔄 Getting Firebase Messaging instance...');
      const messaging = await getMessagingInstance();
      if (!messaging) {
        console.warn(
          '⚠️ Firebase Messaging not available - using demo configuration or not supported'
        );
        throw new Error('Firebase Messaging not supported or not initialized');
      }
      // console.log('✅ Firebase Messaging instance obtained');
      // Request permission
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        console.warn('Notification permission denied:', permission);
        throw new Error(`Notification permission ${permission}`);
      }
      // console.log('✅ Notification permission granted');
      // Verify VAPID key exists
      const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
      if (!vapidKey) {
        throw new Error('VAPID key not configured');
      }

      // Get FCM token with retry logic and service worker registration
      let token = null;
      let attempts = 0;
      const maxAttempts = 3;

      while (!token && attempts < maxAttempts) {
        try {
          // Check if we have an active service worker registration
          const registration = await navigator.serviceWorker.ready;

          if (
            registration &&
            registration.active &&
            registration.active.scriptURL.includes('firebase-messaging-sw.js')
          ) {
            // Use the existing registration
            token = await getToken(messaging, {
              vapidKey,
              serviceWorkerRegistration: registration,
            });
          } else {
            // Fallback to default Firebase registration
            token = await getToken(messaging, { vapidKey });
          }

          if (token) break;
        } catch (tokenError) {
          console.warn(`Token attempt ${attempts + 1} failed:`, tokenError);
          attempts++;
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      }

      if (token) {
        this.fcmToken = token;
        this.isInitialized = true;
        // console.log('✅ FCM Token obtained successfully');
        return token;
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
}

// Export singleton instance
export const notificationServiceClient =
  NotificationServiceClient.getInstance();
