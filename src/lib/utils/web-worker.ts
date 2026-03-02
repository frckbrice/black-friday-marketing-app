/**
 * Web Worker Utility
 * Helper functions for using Web Workers in client components
 */

export class GamificationListWorker {
  private worker: Worker | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'Worker' in window) {
      try {
        this.worker = new Worker('/workers/gamification-list-worker.js');
      } catch (error) {
        console.warn(
          'Web Worker not available, falling back to main thread:',
          error
        );
      }
    }
  }

  /**
   * Sort notifications in worker thread
   */
  async sortNotifications(
    notifications: any[],
    sortBy: string = 'createdAt',
    order: 'asc' | 'desc' = 'desc'
  ): Promise<any[]> {
    if (!this.worker || notifications.length < 100) {
      // Fallback to main thread for small lists
      return this.sortNotificationsMainThread(notifications, sortBy, order);
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Worker timeout'));
      }, 5000);

      const handler = (e: MessageEvent) => {
        if (e.data.type === 'SORT_NOTIFICATIONS') {
          clearTimeout(timeout);
          this.worker?.removeEventListener('message', handler);
          if (e.data.success) {
            resolve(e.data.result);
          } else {
            reject(new Error(e.data.error));
          }
        }
      };

      this.worker?.addEventListener('message', handler);
      this.worker?.postMessage({
        type: 'SORT_NOTIFICATIONS',
        data: { notifications, sortBy, order },
      });
    });
  }

  /**
   * Filter notifications in worker thread
   */
  async filterNotifications(
    notifications: any[],
    filters: {
      type?: string;
      isRead?: boolean;
      search?: string;
    }
  ): Promise<any[]> {
    if (!this.worker || notifications.length < 100) {
      return this.filterNotificationsMainThread(notifications, filters);
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Worker timeout'));
      }, 5000);

      const handler = (e: MessageEvent) => {
        if (e.data.type === 'FILTER_NOTIFICATIONS') {
          clearTimeout(timeout);
          this.worker?.removeEventListener('message', handler);
          if (e.data.success) {
            resolve(e.data.result);
          } else {
            reject(new Error(e.data.error));
          }
        }
      };

      this.worker?.addEventListener('message', handler);
      this.worker?.postMessage({
        type: 'FILTER_NOTIFICATIONS',
        data: { notifications, filters },
      });
    });
  }

  /**
   * Calculate statistics in worker thread
   */
  async calculateStats(items: any[]): Promise<{
    total: number;
    count: number;
    average: number;
    min: number;
    max: number;
  }> {
    if (!this.worker || items.length < 500) {
      return this.calculateStatsMainThread(items);
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Worker timeout'));
      }, 5000);

      const handler = (e: MessageEvent) => {
        if (e.data.type === 'CALCULATE_STATS') {
          clearTimeout(timeout);
          this.worker?.removeEventListener('message', handler);
          if (e.data.success) {
            resolve(e.data.result);
          } else {
            reject(new Error(e.data.error));
          }
        }
      };

      this.worker?.addEventListener('message', handler);
      this.worker?.postMessage({
        type: 'CALCULATE_STATS',
        data: { items },
      });
    });
  }

  // Fallback methods (main thread)
  private sortNotificationsMainThread(
    notifications: any[],
    sortBy: string,
    order: 'asc' | 'desc'
  ): any[] {
    return [...notifications].sort((a, b) => {
      const aVal = a[sortBy] || 0;
      const bVal = b[sortBy] || 0;
      return order === 'asc' ? (aVal > bVal ? 1 : -1) : aVal < bVal ? 1 : -1;
    });
  }

  private filterNotificationsMainThread(
    notifications: any[],
    filters: any
  ): any[] {
    return notifications.filter(n => {
      if (filters.type && n.type !== filters.type) return false;
      if (filters.isRead !== undefined && n.isRead !== filters.isRead)
        return false;
      if (filters.search) {
        const search = filters.search.toLowerCase();
        return (
          (n.title || '').toLowerCase().includes(search) ||
          (n.message || '').toLowerCase().includes(search)
        );
      }
      return true;
    });
  }

  private calculateStatsMainThread(items: any[]): {
    total: number;
    count: number;
    average: number;
    min: number;
    max: number;
  } {
    const values = items.map(i => i.points || 0).filter(v => v !== 0);
    if (values.length === 0) {
      return { total: 0, count: 0, average: 0, min: 0, max: 0 };
    }
    const total = values.reduce((sum, v) => sum + v, 0);
    return {
      total,
      count: values.length,
      average: total / values.length,
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }

  /**
   * Terminate worker
   */
  terminate() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
