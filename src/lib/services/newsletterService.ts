import { db } from '@/lib/firebase/config';
import { logger } from '@/lib/utils/logger';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';

export interface NewsletterSubscription {
  email: string;
  subscribedAt: string;
  isActive: boolean;
  source: string;
  preferences: {
    jackpotUpdates: boolean;
    exclusiveOffers: boolean;
    gameNotifications: boolean;
  };
  metadata?: {
    userAgent?: string;
    ipAddress?: string;
    referer?: string;
  };
}

export class NewsletterService {
  private static instance: NewsletterService;

  public static getInstance(): NewsletterService {
    if (!NewsletterService.instance) {
      NewsletterService.instance = new NewsletterService();
    }
    return NewsletterService.instance;
  }

  async addNewsletterSubscription(
    subscriptionData: NewsletterSubscription
  ): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'newsletter_subscriptions'), {
        ...subscriptionData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      logger.error('Error adding newsletter subscription:', error);
      throw error;
    }
  }

  async getNewsletterSubscription(email: string): Promise<any | null> {
    try {
      const q = query(
        collection(db, 'newsletter_subscriptions'),
        where('email', '==', email),
        where('isActive', '==', true)
      );
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        return null;
      }

      const doc = querySnapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data(),
      };
    } catch (error) {
      logger.error('Error getting newsletter subscription:', error);
      throw error;
    }
  }

  async updateNewsletterSubscription(
    email: string,
    updates: Record<string, unknown>
  ): Promise<void> {
    try {
      const subscription = await this.getNewsletterSubscription(email);
      if (!subscription) {
        throw new Error('Subscription not found');
      }

      await updateDoc(doc(db, 'newsletter_subscriptions', subscription.id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      logger.error('Error updating newsletter subscription:', error);
      throw error;
    }
  }

  async unsubscribeFromNewsletter(email: string): Promise<void> {
    try {
      await this.updateNewsletterSubscription(email, { isActive: false });
    } catch (error) {
      logger.error('Error unsubscribing from newsletter:', error);
      throw error;
    }
  }

  async getAllSubscriptions(): Promise<any[]> {
    try {
      const querySnapshot = await getDocs(
        collection(db, 'newsletter_subscriptions')
      );
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (error) {
      logger.error('Error getting all subscriptions:', error);
      throw error;
    }
  }

  async getActiveSubscriptions(): Promise<any[]> {
    try {
      const q = query(
        collection(db, 'newsletter_subscriptions'),
        where('isActive', '==', true)
      );
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (error) {
      logger.error('Error getting active subscriptions:', error);
      throw error;
    }
  }
}

export const newsletterService = NewsletterService.getInstance();
