/**
 * Connection Manager for real-time network status monitoring
 * Provides centralized connection state management with performance optimization
 */

import { logger } from '@/lib/utils/logger';

// NetworkInformation interface for TypeScript compatibility
interface NetworkInformation {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  type?: string;
  addEventListener?: (event: string, callback: () => void) => void;
}

export interface ConnectionState {
  isOnline: boolean;
  connectionType?: string;
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  lastChanged: number;
}

export interface ConnectionListener {
  id: string;
  callback: (state: ConnectionState) => void;
  options?: {
    immediate?: boolean;
    throttle?: number;
  };
}

export class ConnectionManager {
  private static instance: ConnectionManager;
  private listeners: Map<string, ConnectionListener> = new Map();
  private currentState: ConnectionState;
  private lastThrottleTime = 0;
  private throttleDelay = 1000; // 1 second throttle
  private connection: NetworkInformation | null = null;

  constructor() {
    this.currentState = {
      isOnline: typeof window !== 'undefined' ? navigator.onLine : true,
      lastChanged: Date.now(),
    };

    this.initializeConnectionMonitoring();
    this.setupNetworkListeners();
  }

  static getInstance(): ConnectionManager {
    if (!ConnectionManager.instance) {
      ConnectionManager.instance = new ConnectionManager();
    }
    return ConnectionManager.instance;
  }

  private initializeConnectionMonitoring(): void {
    if (typeof window === 'undefined') return;

    // Get connection information if available
    this.connection = (navigator as any).connection || 
                     (navigator as any).mozConnection || 
                     (navigator as any).webkitConnection;

    if (this.connection) {
      this.updateConnectionInfo();
      
      // Listen for connection changes
      if (this.connection.addEventListener) {
        this.connection.addEventListener('change', () => {
          this.updateConnectionInfo();
        });
      }
    }
  }

  private updateConnectionInfo(): void {
    if (!this.connection) return;

    const newState: ConnectionState = {
      isOnline: navigator.onLine,
      connectionType: this.connection.type || 'unknown',
      effectiveType: this.connection.effectiveType,
      downlink: this.connection.downlink,
      rtt: this.connection.rtt,
      saveData: this.connection.saveData,
      lastChanged: Date.now(),
    };

    // Only update if state actually changed
    if (this.hasStateChanged(newState)) {
      this.currentState = newState;
      this.notifyListeners();
      logger.database('📡 Connection state updated:', newState);
    }
  }

  private hasStateChanged(newState: ConnectionState): boolean {
    return (
      this.currentState.isOnline !== newState.isOnline ||
      this.currentState.connectionType !== newState.connectionType ||
      this.currentState.effectiveType !== newState.effectiveType ||
      this.currentState.downlink !== newState.downlink ||
      this.currentState.rtt !== newState.rtt ||
      this.currentState.saveData !== newState.saveData
    );
  }

  private setupNetworkListeners(): void {
    if (typeof window === 'undefined') return;

    const handleOnline = () => {
      this.currentState = {
        ...this.currentState,
        isOnline: true,
        lastChanged: Date.now(),
      };
      this.notifyListeners();
      logger.database('✅ Network online');
    };

    const handleOffline = () => {
      this.currentState = {
        ...this.currentState,
        isOnline: false,
        lastChanged: Date.now(),
      };
      this.notifyListeners();
      logger.database('⚠️ Network offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  }

  /**
   * Add connection state listener
   */
  addListener(
    id: string,
    callback: (state: ConnectionState) => void,
    options: { immediate?: boolean; throttle?: number } = {}
  ): () => void {
    const listener: ConnectionListener = {
      id,
      callback,
      options: {
        immediate: true,
        throttle: 1000,
        ...options,
      },
    };

    this.listeners.set(id, listener);

    // Call immediately if requested
    if (listener.options?.immediate) {
      try {
        callback(this.currentState);
      } catch (error) {
        logger.database('❌ Error in immediate connection listener:', error);
      }
    }

    // Return unsubscribe function
    return () => {
      this.listeners.delete(id);
    };
  }

  /**
   * Remove connection state listener
   */
  removeListener(id: string): void {
    this.listeners.delete(id);
  }

  /**
   * Notify all listeners of state changes
   */
  private notifyListeners(): void {
    const now = Date.now();
    
    // Throttle notifications to prevent excessive calls
    if (now - this.lastThrottleTime < this.throttleDelay) {
      return;
    }
    
    this.lastThrottleTime = now;

    this.listeners.forEach((listener) => {
      try {
        // Apply listener-specific throttling
        if (listener.options?.throttle) {
          const listenerThrottleDelay = listener.options.throttle;
          if (now - this.lastThrottleTime < listenerThrottleDelay) {
            return;
          }
        }

        listener.callback(this.currentState);
      } catch (error) {
        logger.database('❌ Error in connection listener:', error);
      }
    });
  }

  /**
   * Get current connection state
   */
  getCurrentState(): ConnectionState {
    return { ...this.currentState };
  }

  /**
   * Check if currently online
   */
  isOnline(): boolean {
    return this.currentState.isOnline;
  }

  /**
   * Check if connection is slow
   */
  isSlowConnection(): boolean {
    return (
      this.currentState.effectiveType === 'slow-2g' ||
      this.currentState.effectiveType === '2g' ||
      (this.currentState.downlink !== undefined && this.currentState.downlink < 1)
    );
  }

  /**
   * Check if data saver is enabled
   */
  isDataSaverEnabled(): boolean {
    return this.currentState.saveData === true;
  }

  /**
   * Get connection quality score (0-100)
   */
  getConnectionQuality(): number {
    if (!this.currentState.isOnline) return 0;

    let score = 100;

    // Reduce score based on connection type
    switch (this.currentState.effectiveType) {
      case 'slow-2g':
        score = 20;
        break;
      case '2g':
        score = 40;
        break;
      case '3g':
        score = 60;
        break;
      case '4g':
        score = 80;
        break;
      default:
        score = 100;
    }

    // Reduce score based on downlink speed
    if (this.currentState.downlink) {
      if (this.currentState.downlink < 1) score = Math.min(score, 30);
      else if (this.currentState.downlink < 2) score = Math.min(score, 50);
      else if (this.currentState.downlink < 5) score = Math.min(score, 70);
    }

    // Reduce score based on RTT
    if (this.currentState.rtt) {
      if (this.currentState.rtt > 1000) score = Math.min(score, 40);
      else if (this.currentState.rtt > 500) score = Math.min(score, 60);
      else if (this.currentState.rtt > 200) score = Math.min(score, 80);
    }

    // Reduce score if data saver is enabled
    if (this.currentState.saveData) {
      score = Math.min(score, 50);
    }

    return Math.max(0, score);
  }

  /**
   * Get performance recommendations based on connection
   */
  getPerformanceRecommendations(): {
    enableImageOptimization: boolean;
    enableLazyLoading: boolean;
    reduceAnimations: boolean;
    limitConcurrentRequests: boolean;
    enableDataCompression: boolean;
  } {
    const quality = this.getConnectionQuality();
    const isSlow = this.isSlowConnection();
    const isDataSaver = this.isDataSaverEnabled();

    return {
      enableImageOptimization: quality < 80 || isDataSaver,
      enableLazyLoading: quality < 60 || isSlow,
      reduceAnimations: quality < 40 || isDataSaver,
      limitConcurrentRequests: quality < 60 || isSlow,
      enableDataCompression: quality < 80 || isDataSaver,
    };
  }

  /**
   * Get listener count for debugging
   */
  getListenerCount(): number {
    return this.listeners.size;
  }

  /**
   * Clear all listeners
   */
  clearAllListeners(): void {
    this.listeners.clear();
    logger.database('🗑️ All connection listeners cleared');
  }

  /**
   * Force state update (for testing)
   */
  forceUpdate(): void {
    this.updateConnectionInfo();
  }
}

// Export singleton instance
export const connectionManager = ConnectionManager.getInstance();

// Export utility functions
export const getConnectionState = (): ConnectionState => {
  return connectionManager.getCurrentState();
};

export const isOnline = (): boolean => {
  return connectionManager.isOnline();
};

export const isSlowConnection = (): boolean => {
  return connectionManager.isSlowConnection();
};

export const getConnectionQuality = (): number => {
  return connectionManager.getConnectionQuality();
};
