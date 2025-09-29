/**
 * Unified Offline Service for Firebase operations
 * Provides consistent offline handling with performance optimization
 */

import { logger } from '@/lib/utils/logger';
import { FirebaseError } from 'firebase/app';

// Types
export interface OfflineOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  collection: string;
  docId?: string;
  data: Record<string, unknown>;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

export interface OfflineServiceOptions {
  enableWriteQueue?: boolean;
  maxQueueSize?: number;
  retryDelay?: number;
  maxRetries?: number;
  enablePerformanceMode?: boolean;
}

export class OfflineError extends Error {
  constructor(
    message: string,
    public operation?: OfflineOperation
  ) {
    super(message);
    this.name = 'OfflineError';
  }
}

export class OfflineService {
  private static instance: OfflineService;
  private writeQueue: OfflineOperation[] = [];
  private isOnline = typeof window !== 'undefined' ? navigator.onLine : true;
  private listeners: ((online: boolean) => void)[] = [];
  private options: Required<OfflineServiceOptions>;
  private processingQueue = false;

  constructor(options: OfflineServiceOptions = {}) {
    this.options = {
      enableWriteQueue: true,
      maxQueueSize: 100,
      retryDelay: 1000,
      maxRetries: 3,
      enablePerformanceMode: true,
      ...options,
    };

    this.initializeNetworkListeners();
    this.loadQueueFromStorage();
  }

  static getInstance(options?: OfflineServiceOptions): OfflineService {
    if (!OfflineService.instance) {
      OfflineService.instance = new OfflineService(options);
    }
    return OfflineService.instance;
  }

  private initializeNetworkListeners(): void {
    if (typeof window === 'undefined') return;

    const handleOnline = () => {
      this.isOnline = true;
      logger.database('✅ Network online - processing queued operations');
      this.notifyListeners(true);
      this.processWriteQueue();
    };

    const handleOffline = () => {
      this.isOnline = false;
      logger.database('⚠️ Network offline - queuing operations');
      this.notifyListeners(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  }

  /**
   * Execute Firebase operation with offline support
   */
  async executeWithOfflineSupport<T>(
    operation: () => Promise<T>,
    fallback?: () => T | Promise<T>,
    operationData?: Partial<OfflineOperation>
  ): Promise<T> {
    try {
      // Try to execute the operation
      return await operation();
    } catch (error) {
      if (this.isOfflineError(error)) {
        // If we have a fallback, use it
        if (fallback) {
          logger.database('📱 Using offline fallback');
          return await fallback();
        }

        // If we can queue the operation, do so
        if (this.options.enableWriteQueue && operationData) {
          await this.queueOperation({
            id: this.generateOperationId(),
            type: 'create',
            collection: 'unknown',
            data: {},
            timestamp: Date.now(),
            retryCount: 0,
            maxRetries: this.options.maxRetries,
            ...operationData,
          });
          throw new OfflineError('Operation queued for when online');
        }

        throw new OfflineError(
          'Operation failed - offline and no fallback available'
        );
      }
      throw error;
    }
  }

  /**
   * Check if error is offline-related
   */
  private isOfflineError(error: unknown): boolean {
    if (error instanceof FirebaseError) {
      return (
        error.code === 'unavailable' ||
        error.code === 'cancelled' ||
        error.code === 'deadline-exceeded' ||
        error.code === 'failed-precondition'
      );
    }

    if (error instanceof Error) {
      return (
        error.message.includes('offline') ||
        error.message.includes('network') ||
        error.message.includes('connection')
      );
    }

    return false;
  }

  /**
   * Queue operation for later execution
   */
  async queueOperation(operation: OfflineOperation): Promise<void> {
    if (!this.options.enableWriteQueue) return;

    // Check queue size limit
    if (this.writeQueue.length >= this.options.maxQueueSize) {
      logger.database('⚠️ Write queue full, removing oldest operation');
      this.writeQueue.shift();
    }

    this.writeQueue.push(operation);
    await this.persistQueueToStorage();
    logger.database(
      `📝 Queued operation: ${operation.type} on ${operation.collection}`
    );
  }

  /**
   * Process queued operations when online
   */
  private async processWriteQueue(): Promise<void> {
    if (
      this.processingQueue ||
      !this.isOnline ||
      this.writeQueue.length === 0
    ) {
      return;
    }

    this.processingQueue = true;
    logger.database(
      `🔄 Processing ${this.writeQueue.length} queued operations`
    );

    const operationsToProcess = [...this.writeQueue];
    this.writeQueue = [];

    for (const operation of operationsToProcess) {
      try {
        await this.executeQueuedOperation(operation);
        logger.database(`✅ Processed queued operation: ${operation.id}`);
      } catch (error) {
        logger.database(
          `❌ Failed to process queued operation: ${operation.id}`,
          error
        );

        // Retry if we haven't exceeded max retries
        if (operation.retryCount < operation.maxRetries) {
          operation.retryCount++;
          this.writeQueue.push(operation);
        } else {
          logger.database(
            `🚫 Max retries exceeded for operation: ${operation.id}`
          );
        }
      }

      // Add delay between operations to prevent overwhelming the server
      if (this.options.enablePerformanceMode) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    await this.persistQueueToStorage();
    this.processingQueue = false;
  }

  /**
   * Execute a queued operation (placeholder - to be implemented by specific services)
   */
  private async executeQueuedOperation(
    operation: OfflineOperation
  ): Promise<void> {
    // This is a placeholder - specific services should override this
    // or provide their own implementation
    logger.database(
      `🔄 Executing queued operation: ${operation.type} on ${operation.collection}`
    );

    // Simulate operation execution
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  /**
   * Add connection state listener
   */
  addConnectionListener(callback: (online: boolean) => void): () => void {
    this.listeners.push(callback);

    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(callback);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Notify all listeners of connection state change
   */
  private notifyListeners(online: boolean): void {
    this.listeners.forEach(callback => {
      try {
        callback(online);
      } catch (error) {
        logger.database('❌ Error in connection listener:', error);
      }
    });
  }

  /**
   * Check if currently online
   */
  isCurrentlyOnline(): boolean {
    return this.isOnline;
  }

  /**
   * Get current queue status
   */
  getQueueStatus(): { count: number; operations: OfflineOperation[] } {
    return {
      count: this.writeQueue.length,
      operations: [...this.writeQueue],
    };
  }

  /**
   * Clear the write queue
   */
  async clearQueue(): Promise<void> {
    this.writeQueue = [];
    await this.persistQueueToStorage();
    logger.database('🗑️ Write queue cleared');
  }

  /**
   * Generate unique operation ID
   */
  private generateOperationId(): string {
    return `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Persist queue to localStorage
   */
  private async persistQueueToStorage(): Promise<void> {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(
        'offline-write-queue',
        JSON.stringify(this.writeQueue)
      );
    } catch (error) {
      logger.database('❌ Failed to persist write queue:', error);
    }
  }

  /**
   * Load queue from localStorage
   */
  private loadQueueFromStorage(): void {
    if (typeof window === 'undefined') return;

    try {
      const stored = localStorage.getItem('offline-write-queue');
      if (stored) {
        this.writeQueue = JSON.parse(stored);
        logger.database(
          `📥 Loaded ${this.writeQueue.length} queued operations from storage`
        );
      }
    } catch (error) {
      logger.database('❌ Failed to load write queue from storage:', error);
      this.writeQueue = [];
    }
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics(): {
    queueSize: number;
    isOnline: boolean;
    processingQueue: boolean;
    listenersCount: number;
  } {
    return {
      queueSize: this.writeQueue.length,
      isOnline: this.isOnline,
      processingQueue: this.processingQueue,
      listenersCount: this.listeners.length,
    };
  }
}

// Export singleton instance
export const offlineService = OfflineService.getInstance();

// Export utility functions
export const isOfflineError = (error: unknown): boolean => {
  return offlineService['isOfflineError'](error);
};

export const executeWithOfflineSupport = async <T>(
  operation: () => Promise<T>,
  fallback?: () => T | Promise<T>,
  operationData?: Partial<OfflineOperation>
): Promise<T> => {
  return offlineService.executeWithOfflineSupport(
    operation,
    fallback,
    operationData
  );
};
