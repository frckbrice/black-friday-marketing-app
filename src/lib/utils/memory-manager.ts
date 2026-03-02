/**
 * Memory Manager Utility
 * Provides memory monitoring, cleanup, and optimization for production
 */

import { logger } from './logger';

interface MemoryStats {
  rss: number;
  heapUsed: number;
  heapTotal: number;
  external: number;
  arrayBuffers: number;
}

interface MemoryTrend {
  current: number;
  average: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  consecutiveIncreases: number;
}

export class MemoryManager {
  private static cleanupInterval: NodeJS.Timeout | null = null;
  private static memoryHistory: number[] = [];
  private static lastMemoryUsage: NodeJS.MemoryUsage | null = null;
  private static consecutiveIncreases = 0;
  private static isMonitoring = false;

  /**
   * Start memory monitoring
   */
  static startMonitoring(intervalMs: number = 60000): void {
    if (this.isMonitoring) {
      logger.warn('Memory monitoring is already active');
      return;
    }

    if (process.env.NODE_ENV !== 'production') {
      logger.info('Memory monitoring disabled in development mode');
      return;
    }

    this.isMonitoring = true;
    this.cleanupInterval = setInterval(() => {
      this.performMemoryCheck();
    }, intervalMs);

    logger.info(`Memory monitoring started (interval: ${intervalMs}ms)`);
  }

  /**
   * Stop memory monitoring
   */
  static stopMonitoring(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.isMonitoring = false;
    logger.info('Memory monitoring stopped');
  }

  /**
   * Get current memory statistics
   */
  static getMemoryStats(): MemoryStats {
    const memUsage = process.memoryUsage();
    const stats = {
      rss: Math.round(memUsage.rss / 1024 / 1024), // MB
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
      external: Math.round(memUsage.external / 1024 / 1024), // MB
      arrayBuffers: Math.round(memUsage.arrayBuffers / 1024 / 1024), // MB
    };

    // Log memory stats in development for debugging
    if (process.env.NODE_ENV === 'development') {
      logger.debug('Memory stats retrieved', stats);
    }

    return stats;
  }

  /**
   * Get memory trend analysis
   */
  static getMemoryTrend(): MemoryTrend {
    const current = this.getMemoryStats();
    const currentPercentage = (current.heapUsed / current.heapTotal) * 100;

    // Add current reading to history
    this.memoryHistory.push(currentPercentage);

    // Keep only last 100 readings
    if (this.memoryHistory.length > 100) {
      this.memoryHistory.shift();
    }

    const average =
      this.memoryHistory.length > 0
        ? this.memoryHistory.reduce((a, b) => a + b, 0) /
          this.memoryHistory.length
        : currentPercentage;

    const trend = this.analyzeTrend();

    return {
      current: Math.round(currentPercentage),
      average: Math.round(average),
      trend,
      consecutiveIncreases: this.consecutiveIncreases,
    };
  }

  /**
   * Perform memory cleanup
   */
  static performCleanup(): void {
    logger.info('Performing memory cleanup...');

    // Force garbage collection if available
    if (global.gc) {
      global.gc();
      logger.info('Garbage collection triggered');
    } else {
      logger.warn('Garbage collection not available (use --expose-gc flag)');
    }

    // Clear memory history if it's getting too large
    if (this.memoryHistory.length > 200) {
      this.memoryHistory = this.memoryHistory.slice(-50);
    }

    // Reset consecutive increases counter
    this.consecutiveIncreases = 0;

    logger.info('Memory cleanup completed');
  }

  /**
   * Check if memory usage is healthy
   */
  static isMemoryHealthy(): { healthy: boolean; reason?: string } {
    const stats = this.getMemoryStats();
    const percentage = (stats.heapUsed / stats.heapTotal) * 100;
    const isDevelopment = process.env.NODE_ENV === 'development';

    // More lenient thresholds for development
    const criticalThreshold = isDevelopment ? 98 : 95;
    const highThreshold = isDevelopment ? 95 : 85;

    if (percentage > criticalThreshold) {
      logger.error('Critical memory usage detected', { percentage, stats });
      return {
        healthy: false,
        reason: `Critical memory usage: ${Math.round(percentage)}%`,
      };
    }

    if (percentage > highThreshold) {
      logger.warn('High memory usage detected', { percentage, stats });
      return {
        healthy: false,
        reason: `High memory usage: ${Math.round(percentage)}%`,
      };
    }

    if (this.consecutiveIncreases >= 5) {
      logger.error('Potential memory leak detected', {
        consecutiveIncreases: this.consecutiveIncreases,
      });
      return { healthy: false, reason: 'Potential memory leak detected' };
    }

    return { healthy: true };
  }

  /**
   * Get memory recommendations
   */
  static getRecommendations(): string[] {
    const stats = this.getMemoryStats();
    const percentage = (stats.heapUsed / stats.heapTotal) * 100;
    const recommendations: string[] = [];

    if (percentage > 90) {
      recommendations.push('Consider restarting the application');
      recommendations.push('Check for memory leaks in the code');
    }

    if (percentage > 80) {
      recommendations.push('Monitor memory usage closely');
      recommendations.push('Consider optimizing data structures');
    }

    if (this.consecutiveIncreases >= 3) {
      recommendations.push(
        'Memory usage is increasing - investigate potential leaks'
      );
    }

    if (stats.rss > 1000) {
      // 1GB
      recommendations.push(
        'Total memory usage is high - consider scaling resources'
      );
    }

    if (recommendations.length === 0) {
      recommendations.push('Memory usage is healthy');
    }

    return recommendations;
  }

  /**
   * Perform comprehensive memory check
   */
  private static performMemoryCheck(): void {
    const stats = this.getMemoryStats();
    const percentage = (stats.heapUsed / stats.heapTotal) * 100;

    // Check for memory leaks
    if (this.lastMemoryUsage) {
      const increase = stats.heapUsed - this.lastMemoryUsage.heapUsed;
      const increasePercentage =
        (increase / this.lastMemoryUsage.heapUsed) * 100;

      if (increasePercentage > 10) {
        // 10% increase
        this.consecutiveIncreases++;

        if (this.consecutiveIncreases >= 5) {
          logger.error('Potential memory leak detected!', {
            consecutiveIncreases: this.consecutiveIncreases,
            increasePercentage: Math.round(increasePercentage),
            currentStats: stats,
            previousStats: this.lastMemoryUsage,
          });
          this.performCleanup();
        }
      } else {
        this.consecutiveIncreases = 0;
      }
    }

    this.lastMemoryUsage = stats;

    // Log memory status
    const health = this.isMemoryHealthy();
    if (!health.healthy) {
      logger.warn('Memory health check failed:', health.reason);
      logger.warn('Memory stats:', stats);
    }

    // Log memory usage every 5 minutes
    if (Date.now() % (5 * 60 * 1000) < 60000) {
      logger.performance('Memory usage:', {
        ...stats,
        percentage: Math.round(percentage),
        trend: this.getMemoryTrend().trend,
      });
    }
  }

  /**
   * Analyze memory trend
   */
  private static analyzeTrend(): 'increasing' | 'decreasing' | 'stable' {
    if (this.memoryHistory.length < 10) return 'stable';

    const recent = this.memoryHistory.slice(-10);
    const older = this.memoryHistory.slice(-20, -10);

    if (older.length === 0) return 'stable';

    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;

    const diff = recentAvg - olderAvg;

    if (diff > 5) return 'increasing';
    if (diff < -5) return 'decreasing';
    return 'stable';
  }

  /**
   * Initialize memory manager
   */
  static initialize(): void {
    if (process.env.NODE_ENV === 'production') {
      this.startMonitoring();

      // Handle graceful shutdown
      process.on('SIGTERM', () => {
        logger.info('SIGTERM received, stopping memory monitoring');
        this.stopMonitoring();
      });

      process.on('SIGINT', () => {
        logger.info('SIGINT received, stopping memory monitoring');
        this.stopMonitoring();
      });
    }
  }
}

// Auto-initialize in production
if (process.env.NODE_ENV === 'production') {
  MemoryManager.initialize();
}

export default MemoryManager;
