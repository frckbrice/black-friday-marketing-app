import { firestoreService } from '@/lib/firebase/client-services';
import { logger } from '@/lib/utils/logger';
import { notificationService } from './notificationService';
import { withRetry, isNetworkError } from '@/lib/utils/firestore-retry';

export interface PaymentNotification {
  userId: string;
  type:
    | 'payment_success'
    | 'payment_failed'
    | 'payment_timeout'
    | 'payment_cancelled';
  transactionId?: string;
  gameId?: string;
  amount?: number;
  currency?: string;
  gameTitle?: string;
  ticketId?: string;
  message?: string;
  timestamp?: number;
  priority?: 'low' | 'normal' | 'high';
}

interface NotificationTemplate {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  data?: Record<string, unknown>;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// Rate limiting for notifications (per user)
const rateLimitMap = new Map<string, RateLimitEntry>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MAX_NOTIFICATIONS_PER_WINDOW = 5;

class PaymentNotificationService {
  private readonly notificationQueue: PaymentNotification[] = [];
  private isProcessing = false;
  private readonly maxRetries = 3;
  private readonly retryDelay = 1000; // 1 second
  private readonly userCache = new Map<
    string,
    {
      data: { id: string; email?: string; fcmToken?: string } | null;
      timestamp: number;
    }
  >();
  private readonly USER_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Send payment notification with rate limiting and security checks
   */
  async sendPaymentNotification(
    notification: PaymentNotification
  ): Promise<void> {
    try {
      // Validate notification data
      this.validateNotification(notification);

      // Check rate limiting
      if (this.isRateLimited(notification.userId)) {
        logger.warn(`Rate limit exceeded for user ${notification.userId}`);
        return;
      }

      // Add timestamp if not provided
      const enrichedNotification: PaymentNotification = {
        ...notification,
        timestamp: notification.timestamp || Date.now(),
        priority: notification.priority || 'normal',
      };

      // Add to queue for batch processing
      this.notificationQueue.push(enrichedNotification);

      // Process queue asynchronously
      this.processNotificationQueue();

      logger.info(
        `Payment notification queued for user ${notification.userId}`,
        {
          type: notification.type,
          transactionId: notification.transactionId,
        }
      );
    } catch (error) {
      logger.error('Failed to queue payment notification:', error);
      // Don't throw error to avoid breaking the payment flow
    }
  }

  /**
   * Process notification queue with batching and retry logic
   */
  private async processNotificationQueue(): Promise<void> {
    if (this.isProcessing || this.notificationQueue.length === 0) {
      return;
    }

    this.isProcessing = true;

    try {
      // Process notifications in batches for better performance
      const batchSize = 10;
      const notifications = this.notificationQueue.splice(0, batchSize);

      // Group notifications by user for efficient processing
      const userNotifications = this.groupNotificationsByUser(notifications);

      // Prefetch user data for all users in batch
      const userIds = Object.keys(userNotifications);
      const userDataPromises = userIds.map(userId => this.getUserData(userId));
      const userData = await Promise.allSettled(userDataPromises);

      // Process each user's notifications with prefetched data
      const promises = Object.entries(userNotifications).map(
        ([userId, userNotifs], index) => {
          const userResult = userData[index];
          const user =
            userResult.status === 'fulfilled' ? userResult.value : null;
          return this.processUserNotificationsWithData(
            userId,
            userNotifs,
            user
          );
        }
      );

      await Promise.allSettled(promises);

      // Continue processing if there are more notifications
      if (this.notificationQueue.length > 0) {
        setTimeout(() => this.processNotificationQueue(), 100);
      }
    } catch (error) {
      logger.error('Error processing notification queue:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process notifications for a specific user with prefetched data
   */
  private async processUserNotificationsWithData(
    userId: string,
    notifications: PaymentNotification[],
    user: { id: string; email?: string; fcmToken?: string } | null
  ): Promise<void> {
    try {
      if (!user) {
        logger.warn(`User ${userId} not found, skipping notifications`);
        return;
      }

      // Process each notification
      for (const notification of notifications) {
        await this.sendNotificationToUser(user, notification);
      }
    } catch (error) {
      logger.error(`Error processing notifications for user ${userId}:`, error);
    }
  }

  /**
   * Send notification to user via multiple channels
   */
  private async sendNotificationToUser(
    user: { id: string; email?: string; fcmToken?: string },
    notification: PaymentNotification
  ): Promise<void> {
    const template = this.getNotificationTemplate(notification);

    // Send via multiple channels in parallel
    const promises: Promise<void>[] = [];

    // 1. In-app notification (always sent)
    promises.push(this.sendInAppNotification(user.id, template, notification));

    // 2. Push notification (if FCM token available)
    if (user.fcmToken) {
      promises.push(
        this.sendPushNotification(user.fcmToken, template, notification)
      );
    }

    // 3. Email notification (for critical events)
    if (this.shouldSendEmail(notification) && user.email) {
      promises.push(
        this.sendEmailNotification(user.email, template, notification)
      );
    }

    // Execute all notification channels in parallel
    await Promise.allSettled(promises);
  }

  /**
   * Send in-app notification with retry logic
   */
  private async sendInAppNotification(
    userId: string,
    template: NotificationTemplate,
    notification: PaymentNotification
  ): Promise<void> {
    try {
      // Store notification in Firestore for in-app display with retry
      await withRetry(
        () =>
          firestoreService.createNotification({
            userId,
            title: template.title,
            message: template.body,
            type: this.mapNotificationType(notification.type),
            data: {
              ...template.data,
              paymentNotification: true,
              transactionId: notification.transactionId,
              gameId: notification.gameId,
              ticketId: notification.ticketId,
            },
            priority: notification.priority || 'normal',
          }),
        { maxAttempts: 3, baseDelay: 1000, maxDelay: 5000 }
      );
    } catch (error) {
      logger.error('Failed to send in-app notification after retries:', error);
      // Don't rethrow to avoid breaking the entire notification flow
    }
  }

  /**
   * Send push notification via FCM with retry logic
   */
  private async sendPushNotification(
    fcmToken: string,
    template: NotificationTemplate,
    notification: PaymentNotification
  ): Promise<void> {
    try {
      await withRetry(
        () =>
          notificationService.sendPushNotification({
            userId: notification.userId,
            title: template.title,
            message: template.body,
            type: this.mapNotificationType(notification.type),
            data: {
              ...template.data,
              click_action: this.getClickAction(notification),
            },
            timestamp: Date.now(),
            fcmToken,
          }),
        { maxAttempts: 2, baseDelay: 1000, maxDelay: 3000 }
      );
    } catch (error) {
      if (isNetworkError(error)) {
        logger.warn(
          'Network error sending push notification, will retry later:',
          error
        );
        // Could implement a retry queue here
      } else {
        logger.error('Failed to send push notification:', error);
      }
    }
  }

  /**
   * Send email notification with retry logic
   */
  private async sendEmailNotification(
    email: string,
    template: NotificationTemplate,
    notification: PaymentNotification
  ): Promise<void> {
    try {
      // This would integrate with your email service
      // For now, we'll store it for batch email processing with retry
      await withRetry(
        () =>
          firestoreService.createNotification({
            userId: notification.userId,
            type: 'email',
            title: template.title,
            message: template.body,
            data: {
              email,
              template: 'payment_notification',
              notificationType: notification.type,
            },
            priority: notification.priority || 'normal',
          }),
        { maxAttempts: 3, baseDelay: 1000, maxDelay: 5000 }
      );
    } catch (error) {
      logger.error('Failed to send email notification after retries:', error);
    }
  }

  /**
   * Get notification template based on type
   */
  private getNotificationTemplate(
    notification: PaymentNotification
  ): NotificationTemplate {
    const baseData = {
      transactionId: notification.transactionId,
      gameId: notification.gameId,
      ticketId: notification.ticketId,
      amount: notification.amount,
      currency: notification.currency,
    };

    switch (notification.type) {
      case 'payment_success':
        return {
          title: 'Payment Successful! 🎉',
          body:
            notification.message ||
            `Your payment of ${notification.amount} ${notification.currency} for ${notification.gameTitle || 'lottery ticket'} was successful.`,
          icon: '/icons/success.png',
          badge: '/icons/badge.png',
          data: { ...baseData, status: 'success' },
        };

      case 'payment_failed':
        return {
          title: 'Payment Failed ❌',
          body:
            notification.message ||
            `Your payment of ${notification.amount} ${notification.currency} failed. Please try again.`,
          icon: '/icons/error.png',
          badge: '/icons/badge.png',
          data: { ...baseData, status: 'failed' },
        };

      case 'payment_timeout':
        return {
          title: 'Payment Timeout ⏰',
          body:
            notification.message ||
            'Your payment request timed out. Please try again if the payment was not processed.',
          icon: '/icons/warning.png',
          badge: '/icons/badge.png',
          data: { ...baseData, status: 'timeout' },
        };

      case 'payment_cancelled':
        return {
          title: 'Payment Cancelled 🚫',
          body:
            notification.message ||
            'Your payment was cancelled. No charges were made.',
          icon: '/icons/cancel.png',
          badge: '/icons/badge.png',
          data: { ...baseData, status: 'cancelled' },
        };

      default:
        return {
          title: 'Payment Update',
          body: notification.message || 'Your payment status has been updated.',
          icon: '/icons/info.png',
          badge: '/icons/badge.png',
          data: baseData,
        };
    }
  }

  /**
   * Map notification type to internal type
   */
  private mapNotificationType(
    type: PaymentNotification['type']
  ): 'success' | 'info' | 'warning' | 'error' {
    switch (type) {
      case 'payment_success':
        return 'success';
      case 'payment_failed':
      case 'payment_cancelled':
        return 'error';
      case 'payment_timeout':
        return 'warning';
      default:
        return 'info';
    }
  }

  /**
   * Get click action for push notifications
   */
  private getClickAction(notification: PaymentNotification): string {
    if (notification.gameId) {
      return `/games/${notification.gameId}`;
    }
    if (notification.ticketId) {
      return `/profile/tickets`;
    }
    return '/profile/orders';
  }

  /**
   * Check if email should be sent for this notification type
   */
  private shouldSendEmail(notification: PaymentNotification): boolean {
    // Send email for critical events
    return ['payment_failed', 'payment_timeout'].includes(notification.type);
  }

  /**
   * Get user data with caching and retry logic
   */
  private async getUserData(
    userId: string
  ): Promise<{ id: string; email?: string; fcmToken?: string } | null> {
    try {
      // Check cache first
      const cached = this.userCache.get(userId);
      if (cached && Date.now() - cached.timestamp < this.USER_CACHE_TTL) {
        return cached.data;
      }

      const user = await withRetry(() => firestoreService.getUser(userId), {
        maxAttempts: 3,
        baseDelay: 500,
        maxDelay: 2000,
      });

      if (!user) {
        // Cache null result to avoid repeated failed lookups
        this.userCache.set(userId, { data: null, timestamp: Date.now() });
        return null;
      }

      const userData = {
        id: user.id,
        email: user.email,
        fcmToken: user.fcmToken,
      };

      // Cache the result
      this.userCache.set(userId, { data: userData, timestamp: Date.now() });
      return userData;
    } catch (error) {
      logger.error(
        `Failed to get user data for ${userId} after retries:`,
        error
      );
      return null;
    }
  }

  /**
   * Group notifications by user for efficient processing
   */
  private groupNotificationsByUser(
    notifications: PaymentNotification[]
  ): Record<string, PaymentNotification[]> {
    return notifications.reduce(
      (groups, notification) => {
        const userId = notification.userId;
        if (!groups[userId]) {
          groups[userId] = [];
        }
        groups[userId].push(notification);
        return groups;
      },
      {} as Record<string, PaymentNotification[]>
    );
  }

  /**
   * Check rate limiting for user
   */
  private isRateLimited(userId: string): boolean {
    const now = Date.now();
    const entry = rateLimitMap.get(userId);

    if (!entry || now > entry.resetTime) {
      // Reset or create new entry
      rateLimitMap.set(userId, {
        count: 1,
        resetTime: now + RATE_LIMIT_WINDOW,
      });
      return false;
    }

    if (entry.count >= MAX_NOTIFICATIONS_PER_WINDOW) {
      return true;
    }

    // Increment count
    entry.count++;
    return false;
  }

  /**
   * Validate notification data
   */
  private validateNotification(notification: PaymentNotification): void {
    if (!notification.userId) {
      throw new Error('User ID is required');
    }

    if (!notification.type) {
      throw new Error('Notification type is required');
    }

    // Validate amount if provided
    if (notification.amount !== undefined && notification.amount < 0) {
      throw new Error('Amount cannot be negative');
    }

    // Validate currency if provided
    if (notification.currency && !/^[A-Z]{3}$/.test(notification.currency)) {
      throw new Error('Invalid currency format');
    }
  }

  /**
   * Clean up rate limiting data and user cache (call periodically)
   */
  cleanup(): void {
    const now = Date.now();

    // Clean up rate limiting data
    for (const [userId, entry] of rateLimitMap.entries()) {
      if (now > entry.resetTime) {
        rateLimitMap.delete(userId);
      }
    }

    // Clean up user cache
    for (const [userId, cached] of this.userCache.entries()) {
      if (now - cached.timestamp > this.USER_CACHE_TTL) {
        this.userCache.delete(userId);
      }
    }
  }

  /**
   * Get queue status for monitoring
   */
  getQueueStatus(): { queueLength: number; isProcessing: boolean } {
    return {
      queueLength: this.notificationQueue.length,
      isProcessing: this.isProcessing,
    };
  }
}

export const paymentNotificationService = new PaymentNotificationService();

// Periodic cleanup of cache and rate limiting data
if (typeof window !== 'undefined') {
  setInterval(
    () => {
      paymentNotificationService.cleanup();
    },
    5 * 60 * 1000
  ); // Clean every 5 minutes
}
