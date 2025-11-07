// Client-side payment polling service

import { db } from '@/lib/firebase/config';
import type { NokashPaymentData } from '@/types';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { PaymentStatus } from './securePaymentService';
import { withRetry, isNetworkError } from '@/lib/utils/firestore-retry';
import { paymentLogger } from '@/lib/utils/logger';

interface PollingConfig {
  maxAttempts?: number;
  intervalMs?: number;
  timeoutMs?: number;
}

interface PaymentStatusUpdate {
  status: PaymentStatus;
  updatedAt: Date;
  nokashData?: NokashPaymentData;
}

class PaymentPollingService {
  private activePolls: Map<string, NodeJS.Timeout> = new Map();
  private statusCache: Map<string, { status: string; timestamp: number }> =
    new Map();
  private readonly CACHE_TTL = 5000; // 5 seconds cache

  /**
   * Start polling for payment status updates
   */
  async startPolling(
    paymentId: string,
    config: PollingConfig = {}
  ): Promise<void> {
    const {
      maxAttempts = 60, // 10 minutes with 10s intervals
      intervalMs = 10000, // 10 seconds
      timeoutMs = 600000, // 10 minutes total timeout
    } = config;

    // Clear any existing polling for this payment
    this.stopPolling(paymentId);

    let attempts = 0;
    const startTime = Date.now();

    const poll = async () => {
      try {
        attempts++;

        // Check if we've exceeded max attempts or timeout
        if (attempts > maxAttempts || Date.now() - startTime > timeoutMs) {
          paymentLogger.log(
            `Polling timeout for payment ${paymentId} after ${attempts} attempts`
          );
          this.stopPolling(paymentId);

          // Mark payment as expired
          await this.updatePaymentStatus(paymentId, {
            status: 'EXPIRED',
            updatedAt: new Date(),
          });
          return;
        }

        // Check current payment status with caching
        const cachedStatus = this.getCachedStatus(paymentId);
        if (cachedStatus) {
          const currentStatus = cachedStatus.status;
          // Stop polling if payment is in final state
          if (
            ['SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(
              currentStatus
            )
          ) {
            paymentLogger.log(
              `Payment ${paymentId} reached final status: ${currentStatus}`
            );
            this.stopPolling(paymentId);
            return;
          }
        }

        // Use retry logic for Firestore operations
        const paymentDoc = await withRetry(
          () => getDoc(doc(db, 'payments', paymentId)),
          { maxAttempts: 3, baseDelay: 1000 }
        );

        if (!paymentDoc.exists()) {
          paymentLogger.warn(`Payment ${paymentId} not found during polling`);
          this.stopPolling(paymentId);
          return;
        }

        const paymentData = paymentDoc.data();
        const currentStatus = paymentData.status;

        // Update cache
        this.setCachedStatus(paymentId, currentStatus);

        // Stop polling if payment is in final state
        if (
          ['SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(currentStatus)
        ) {
          paymentLogger.log(
            `Payment ${paymentId} reached final status: ${currentStatus}`
          );
          this.stopPolling(paymentId);
          return;
        }

        // Check with NOKASH API if we have a transaction ID
        if (paymentData.nokashTransactionId) {
          try {
            const statusCheck = await this.checkNokashStatus(
              paymentData.nokashTransactionId
            );

            if (statusCheck.success && statusCheck.status !== currentStatus) {
              await this.updatePaymentStatus(paymentId, {
                status: statusCheck.status as
                  | 'SUCCESS'
                  | 'FAILED'
                  | 'CANCELED'
                  | 'TIMEOUT'
                  | 'PENDING',
                updatedAt: new Date(),
                nokashData: statusCheck.data,
              });

              // Stop polling if reached final state
              if (
                ['SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(
                  statusCheck.status
                )
              ) {
                this.stopPolling(paymentId);
                return;
              }
            }
          } catch (nokashError) {
            paymentLogger.error(
              `NOKASH API error for ${paymentId}:`,
              nokashError
            );
            // Continue polling on NOKASH API errors
          }
        }

        // Schedule next poll
        const timeoutId = setTimeout(poll, intervalMs);
        this.activePolls.set(paymentId, timeoutId);
      } catch (error) {
        paymentLogger.error(
          `Error during payment polling for ${paymentId}:`,
          error
        );

        // Handle network errors with exponential backoff
        if (isNetworkError(error)) {
          const backoffDelay = Math.min(
            intervalMs * Math.pow(2, attempts - 1),
            60000
          );
          paymentLogger.log(`Network error, backing off for ${backoffDelay}ms`);
          const timeoutId = setTimeout(poll, backoffDelay);
          this.activePolls.set(paymentId, timeoutId);
        } else {
          // For other errors, continue with normal interval
          const timeoutId = setTimeout(poll, intervalMs);
          this.activePolls.set(paymentId, timeoutId);
        }
      }
    };

    // Start initial poll
    poll();
  }

  /**
   * Stop polling for a specific payment
   */
  stopPolling(paymentId: string): void {
    const timeoutId = this.activePolls.get(paymentId);
    if (timeoutId) {
      clearTimeout(timeoutId);
      this.activePolls.delete(paymentId);
      this.clearCache(paymentId);
      // paymentLogger.log(`Stopped polling for payment ${paymentId}`);
    }
  }

  /**
   * Stop all active polling
   */
  stopAllPolling(): void {
    for (const [, timeoutId] of this.activePolls) {
      clearTimeout(timeoutId);
    }
    this.activePolls.clear();
    this.statusCache.clear();
  }

  /**
   * Get active polling count
   */
  getActiveCount(): number {
    return this.activePolls.size;
  }

  /**
   * Check if payment is being polled
   */
  isPolling(paymentId: string): boolean {
    return this.activePolls.has(paymentId);
  }

  /**
   * Get cached status if available and not expired
   */
  private getCachedStatus(
    paymentId: string
  ): { status: string; timestamp: number } | null {
    const cached = this.statusCache.get(paymentId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached;
    }
    return null;
  }

  /**
   * Set cached status
   */
  private setCachedStatus(paymentId: string, status: string): void {
    this.statusCache.set(paymentId, {
      status,
      timestamp: Date.now(),
    });
  }

  /**
   * Clear cache for a specific payment
   */
  private clearCache(paymentId: string): void {
    this.statusCache.delete(paymentId);
  }

  /**
   * Clean up expired cache entries
   */
  private cleanupCache(): void {
    const now = Date.now();
    for (const [paymentId, cached] of this.statusCache.entries()) {
      if (now - cached.timestamp > this.CACHE_TTL) {
        this.statusCache.delete(paymentId);
      }
    }
  }

  /**
   * Check payment status with NOKASH API
   */
  private async checkNokashStatus(nokashTransactionId: string): Promise<{
    success: boolean;
    status: string;
    data?: NokashPaymentData;
  }> {
    try {
      // This would typically call the NOKASH status API
      // For now, we'll use a simplified version
      const response = await fetch(
        `/api/payment/status/check?nokashId=${nokashTransactionId}`
      );

      if (response.ok) {
        const data = await response.json();
        return {
          success: true,
          status: data.status,
          data: data,
        };
      }

      return { success: false, status: 'PENDING' };
    } catch (error) {
      paymentLogger.error('Error checking NOKASH status:', error);
      return { success: false, status: 'PENDING' };
    }
  }

  /**
   * Update payment status in database with retry logic
   */
  private async updatePaymentStatus(
    paymentId: string,
    update: PaymentStatusUpdate
  ): Promise<void> {
    try {
      await withRetry(
        () =>
          updateDoc(doc(db, 'payments', paymentId), {
            status: update.status,
            updatedAt: update.updatedAt,
            lastPollingUpdate: new Date(),
            ...(update.nokashData &&
            typeof update.nokashData === 'object' &&
            update.nokashData !== null
              ? { nokashData: update.nokashData }
              : {}),
          }),
        { maxAttempts: 3, baseDelay: 1000, maxDelay: 5000 }
      );

      // Update cache with new status
      this.setCachedStatus(paymentId, update.status);
      // paymentLogger.log(`Updated payment ${paymentId} status to ${update.status}`);
    } catch (error) {
      paymentLogger.error(`Error updating payment ${paymentId} status:`, error);
      throw error;
    }
  }
}

// Export singleton instance
export const paymentPollingService = new PaymentPollingService();

// Cleanup cache periodically
if (typeof window !== 'undefined') {
  setInterval(() => {
    paymentPollingService['cleanupCache']();
  }, 30000); // Clean every 30 seconds
}

// Cleanup on process exit
if (typeof process !== 'undefined') {
  process.on('beforeExit', () => {
    paymentPollingService.stopAllPolling();
  });

  process.on('SIGTERM', () => {
    paymentPollingService.stopAllPolling();
    process.exit(0);
  });

  process.on('SIGINT', () => {
    paymentPollingService.stopAllPolling();
    process.exit(0);
  });
}
