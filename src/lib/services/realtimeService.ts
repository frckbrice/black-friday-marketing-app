import {
  GameCounter,
  LiveNotification,
  SystemStatus,
  UserPresence,
  WinnerAnnouncement,
} from '@/components/features/realtime/api/types';
import { database } from '@/lib/firebase/config';
import { logger } from '@/lib/utils/logger';
import { ChatMessage } from '@/types';
import { get, off, onValue, push, ref, set } from 'firebase/database';

export interface PaymentStatusUpdate {
  status: string;
  nokashStatus: string;
  amount: string;
  phone: string;
  confirmed_at?: string;
  payment_method?: string;
  updatedAt: number;
  timestamp: string;
  confirmed: boolean;
  fees: number;
}

// Ensure database is available
const db = database;

class RealtimeService {
  private listeners: Map<string, any> = new Map();

  // Game Counter Management
  async getGameCounter(gameId: string): Promise<GameCounter | null> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return null;
    }
    try {
      const counterRef = ref(db, `gameCounters/${gameId}`);
      const snapshot = await get(counterRef);
      return snapshot.exists() ? snapshot.val() : null;
    } catch (error) {
      logger.error('Error getting game counter:', error);
      return null;
    }
  }

  async updateGameCounter(
    gameId: string,
    updates: Partial<GameCounter>
  ): Promise<void> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return;
    }
    try {
      const counterRef = ref(db, `gameCounters/${gameId}`);
      const currentData = await this.getGameCounter(gameId);

      await set(counterRef, {
        gameId,
        participants: 0,
        maxParticipants: 1000,
        status: 'active',
        ...currentData,
        ...updates,
        lastUpdate: Date.now(),
      });
    } catch (error) {
      logger.error('Error updating game counter:', error);
      throw error;
    }
  }

  subscribeToGameCounter(
    gameId: string,
    callback: (counter: GameCounter | null) => void
  ): () => void {
    if (!db) {
      logger.warn('Realtime Database not available');
      return () => {};
    }
    const counterRef = ref(db, `gameCounters/${gameId}`);
    const listenerKey = `gameCounter_${gameId}`;

    const unsubscribe = onValue(counterRef, snapshot => {
      const data = snapshot.exists() ? snapshot.val() : null;
      callback(data);
    });

    this.listeners.set(listenerKey, unsubscribe);

    return () => {
      this.listeners.delete(listenerKey);
      off(counterRef);
    };
  }

  async incrementGameParticipants(gameId: string): Promise<void> {
    try {
      const counter = await this.getGameCounter(gameId);
      if (counter) {
        await this.updateGameCounter(gameId, {
          participants: counter.participants + 1,
        });
      }
    } catch (error) {
      logger.error('Error incrementing game participants:', error);
      throw error;
    }
  }

  // User Presence Management
  async setUserPresence(
    userId: string,
    presence: Partial<UserPresence>
  ): Promise<void> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return;
    }
    try {
      const presenceRef = ref(db, `presence/${userId}`);
      const currentData = await this.getUserPresence(userId);

      await set(presenceRef, {
        userId,
        status: 'online',
        lastSeen: Date.now(),
        device: 'web',
        ...currentData,
        ...presence,
      });
    } catch (error) {
      logger.error('Error setting user presence:', error);
      throw error;
    }
  }

  async getUserPresence(userId: string): Promise<UserPresence | null> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return null;
    }
    try {
      const presenceRef = ref(db, `presence/${userId}`);
      const snapshot = await get(presenceRef);
      return snapshot.exists() ? snapshot.val() : null;
    } catch (error) {
      logger.error('Error getting user presence:', error);
      return null;
    }
  }

  subscribeToUserPresence(
    userId: string,
    callback: (presence: UserPresence | null) => void
  ): () => void {
    if (!db) {
      logger.warn('Realtime Database not available');
      return () => {};
    }
    const presenceRef = ref(db, `presence/${userId}`);
    const listenerKey = `presence_${userId}`;

    const unsubscribe = onValue(presenceRef, snapshot => {
      const data = snapshot.exists() ? snapshot.val() : null;
      callback(data);
    });

    this.listeners.set(listenerKey, unsubscribe);

    return () => {
      this.listeners.delete(listenerKey);
      off(presenceRef);
    };
  }

  async setUserOffline(userId: string): Promise<void> {
    await this.setUserPresence(userId, {
      status: 'offline',
      lastSeen: Date.now(),
    });
  }

  // Chat System
  async sendMessage(
    message: Omit<ChatMessage, 'id' | 'timestamp'>
  ): Promise<string> {
    if (!db) {
      logger.warn('Realtime Database not available');
      throw new Error('Realtime Database not available');
    }
    try {
      const chatRef = ref(db, 'chats');
      const newMessageRef = push(chatRef);

      const messageData: ChatMessage = {
        ...message,
        id: newMessageRef.key!,
        timestamp: Date.now(),
        read: false,
      };

      await set(newMessageRef, messageData);

      // Create notification for receiver
      await this.createLiveNotification({
        userId: message.receiverId,
        type: 'new_message',
        title: 'New Message',
        message: `You have a new message`,
        priority: 'medium',
        data: { senderId: message.senderId, shopId: message.shopId },
      });

      return newMessageRef.key!;
    } catch (error) {
      logger.error('Error sending message:', error);
      throw error;
    }
  }

  subscribeToUserMessages(
    userId: string,
    callback: (messages: ChatMessage[]) => void
  ): () => void {
    if (!db) {
      logger.warn('Realtime Database not available');
      return () => {};
    }
    const messagesRef = ref(db, 'chats');
    const listenerKey = `messages_${userId}`;

    const unsubscribe = onValue(messagesRef, snapshot => {
      if (snapshot.exists()) {
        const allMessages = Object.values(snapshot.val()) as ChatMessage[];
        const userMessages = allMessages.filter(
          msg => msg.senderId === userId || msg.receiverId === userId
        );
        callback(userMessages.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        callback([]);
      }
    });

    this.listeners.set(listenerKey, unsubscribe);

    return () => {
      this.listeners.delete(listenerKey);
      off(messagesRef);
    };
  }

  async markMessageAsRead(messageId: string): Promise<void> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return;
    }
    try {
      const messageRef = ref(db, `chats/${messageId}`);
      const snapshot = await get(messageRef);

      if (snapshot.exists()) {
        await set(messageRef, {
          ...snapshot.val(),
          read: true,
        });
      }
    } catch (error) {
      logger.error('Error marking message as read:', error);
      throw error;
    }
  }

  // Live Notifications
  async createLiveNotification(
    notification: Omit<LiveNotification, 'id' | 'timestamp' | 'read'>
  ): Promise<string> {
    if (!db) {
      logger.warn('Realtime Database not available');
      throw new Error('Realtime Database not available');
    }
    try {
      const notificationRef = ref(db, 'liveNotifications');
      const newNotificationRef = push(notificationRef);

      const notificationData: LiveNotification = {
        ...notification,
        id: newNotificationRef.key!,
        timestamp: Date.now(),
        read: false,
      };

      await set(newNotificationRef, notificationData);
      return newNotificationRef.key!;
    } catch (error) {
      logger.error('Error creating live notification:', error);
      throw error;
    }
  }

  subscribeToUserNotifications(
    userId: string,
    callback: (notifications: LiveNotification[]) => void
  ): () => void {
    if (!db) {
      logger.warn('Realtime Database not available');
      return () => {};
    }
    const notificationsRef = ref(db, 'liveNotifications');
    const listenerKey = `notifications_${userId}`;

    const unsubscribe = onValue(notificationsRef, snapshot => {
      if (snapshot.exists()) {
        const allNotifications = Object.values(
          snapshot.val()
        ) as LiveNotification[];
        const userNotifications = allNotifications.filter(
          notif => notif.userId === userId
        );
        callback(userNotifications.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        callback([]);
      }
    });

    this.listeners.set(listenerKey, unsubscribe);

    return () => {
      this.listeners.delete(listenerKey);
      off(notificationsRef);
    };
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return;
    }
    try {
      const notificationRef = ref(db, `liveNotifications/${notificationId}`);
      const snapshot = await get(notificationRef);

      if (snapshot.exists()) {
        await set(notificationRef, {
          ...snapshot.val(),
          read: true,
        });
      }
    } catch (error) {
      logger.error('Error marking notification as read:', error);
      throw error;
    }
  }

  // Winner Announcements
  async announceWinner(
    gameId: string,
    winnerId: string,
    prize: string,
    prizeValue: number
  ): Promise<void> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return;
    }
    try {
      // Update game counter
      const counter = await this.getGameCounter(gameId);
      if (counter) {
        await this.updateGameCounter(gameId, {
          winners: [...(counter.winners || []), winnerId],
          prizesClaimed: (counter.prizesClaimed || 0) + 1,
          totalPrizeValue: (counter.totalPrizeValue || 0) + prizeValue,
        });
      }

      // Create live notification for winner
      await this.createLiveNotification({
        userId: winnerId,
        type: 'winner_announcement',
        title: '🎉 Congratulations! You Won!',
        message: `You won ${prize} worth ${prizeValue} XAF!`,
        priority: 'high',
        data: { gameId, prize, prizeValue },
      });

      // Broadcast to all participants (you might want to limit this)
      const winnerAnnouncementRef = ref(db, `winnerAnnouncements`);
      const newAnnouncementRef = push(winnerAnnouncementRef);

      await set(newAnnouncementRef, {
        id: newAnnouncementRef.key!,
        gameId,
        winnerId,
        prize,
        prizeValue,
        timestamp: Date.now(),
      });
    } catch (error) {
      logger.error('Error announcing winner:', error);
      throw error;
    }
  }

  subscribeToWinnerAnnouncements(
    callback: (announcements: WinnerAnnouncement[]) => void
  ): () => void {
    if (!db) {
      logger.warn('Realtime Database not available');
      return () => {};
    }
    const announcementsRef = ref(db, 'winnerAnnouncements');
    const listenerKey = 'winnerAnnouncements';

    const unsubscribe = onValue(announcementsRef, snapshot => {
      if (snapshot.exists()) {
        const announcements = Object.values(
          snapshot.val()
        ) as WinnerAnnouncement[];
        callback(announcements.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        callback([]);
      }
    });

    this.listeners.set(listenerKey, unsubscribe);

    return () => {
      this.listeners.delete(listenerKey);
      off(announcementsRef);
    };
  }

  // System Status
  async getSystemStatus(): Promise<SystemStatus> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return {
        online: false,
        maintenanceMode: false,
        version: 'unknown',
        lastUpdate: Date.now(),
      };
    }
    try {
      const systemRef = ref(db, 'systemStatus');
      const snapshot = await get(systemRef);
      const data = snapshot.exists() ? snapshot.val() : null;

      return {
        online: data?.status === 'online' || false,
        maintenanceMode: data?.status === 'maintenance' || false,
        version: data?.version || '1.0.0',
        lastUpdate: data?.lastUpdate || Date.now(),
      };
    } catch (error) {
      logger.error('Error getting system status:', error);
      return {
        online: false,
        maintenanceMode: false,
        version: 'unknown',
        lastUpdate: Date.now(),
      };
    }
  }

  async updateSystemStatus(
    status: 'online' | 'maintenance',
    message?: string
  ): Promise<void> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return;
    }
    try {
      const systemRef = ref(db, 'systemStatus');
      await set(systemRef, {
        status,
        message: message || '',
        lastUpdate: Date.now(),
      });
    } catch (error) {
      logger.error('Error updating system status:', error);
      throw error;
    }
  }

  subscribeToSystemStatus(
    callback: (status: SystemStatus) => void
  ): () => void {
    if (!db) {
      logger.warn('Realtime Database not available');
      return () => {};
    }
    const systemRef = ref(db, 'systemStatus');
    const listenerKey = 'systemStatus';

    const unsubscribe = onValue(systemRef, snapshot => {
      const data = snapshot.exists()
        ? snapshot.val()
        : { status: 'online', message: '', lastUpdate: Date.now() };
      callback(data);
    });

    this.listeners.set(listenerKey, unsubscribe);

    return () => {
      this.listeners.delete(listenerKey);
      off(systemRef);
    };
  }

  // Active Users Count
  async getActiveUsersCount(): Promise<number> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return 0;
    }
    try {
      const presenceRef = ref(db, 'presence');
      const snapshot = await get(presenceRef);

      if (snapshot.exists()) {
        const presenceData = snapshot.val();
        const activeUsers = Object.values(presenceData).filter(
          (user: unknown): user is UserPresence =>
            typeof user === 'object' &&
            user !== null &&
            'status' in user &&
            (user as UserPresence).status === 'online'
        );
        return activeUsers.length;
      }
      return 0;
    } catch (error) {
      logger.error('Error getting active users count:', error);
      return 0;
    }
  }

  // Payment Status Management
  subscribeToPaymentStatus(
    paymentId: string,
    callback: (update: PaymentStatusUpdate) => void
  ): () => void {
    if (!db) {
      logger.warn('Realtime Database not available');
      return () => {};
    }

    const paymentRef = ref(db, `payments/${paymentId}/status`);
    const listenerKey = `payment_${paymentId}`;

    const unsubscribe = onValue(
      paymentRef,
      snapshot => {
        const data = snapshot.val();
        if (data) {
          logger.log('Real-time payment update received:', {
            paymentId,
            status: data.status,
            timestamp: data.timestamp,
          });

          callback(data as PaymentStatusUpdate);
        }
      },
      error => {
        logger.error('Error listening to payment status:', error);
      }
    );

    this.listeners.set(listenerKey, unsubscribe);

    return () => {
      this.listeners.delete(listenerKey);
      off(paymentRef);
    };
  }

  async updatePaymentStatus(
    paymentId: string,
    statusData: PaymentStatusUpdate
  ): Promise<void> {
    if (!db) {
      logger.warn('Realtime Database not available');
      return;
    }

    try {
      const paymentRef = ref(db, `payments/${paymentId}/status`);
      await set(paymentRef, statusData);
    } catch (error) {
      logger.error('Error updating payment status:', error);
      throw error;
    }
  }

  // Cleanup
  cleanup(): void {
    this.listeners.forEach((unsubscribe, key) => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    });
    this.listeners.clear();
  }
}

export const realtimeService = new RealtimeService();
