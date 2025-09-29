/**
 * React hook for connection status monitoring
 * Provides real-time connection state with performance optimization
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { connectionManager, ConnectionState } from '@/lib/services/connectionManager';

export interface UseConnectionStatusOptions {
  immediate?: boolean;
  throttle?: number;
  enablePerformanceMode?: boolean;
}

export interface UseConnectionStatusReturn {
  isOnline: boolean;
  connectionState: ConnectionState;
  isSlowConnection: boolean;
  connectionQuality: number;
  performanceRecommendations: {
    enableImageOptimization: boolean;
    enableLazyLoading: boolean;
    reduceAnimations: boolean;
    limitConcurrentRequests: boolean;
    enableDataCompression: boolean;
  };
  reconnect: () => void;
}

export function useConnectionStatus(
  options: UseConnectionStatusOptions = {}
): UseConnectionStatusReturn {
  const {
    immediate = true,
    throttle = 1000,
    enablePerformanceMode = true,
  } = options;

  const [connectionState, setConnectionState] = useState<ConnectionState>(() =>
    connectionManager.getCurrentState()
  );

  const unsubscribeRef = useRef<(() => void) | null>(null);
  const lastUpdateRef = useRef<number>(0);

  const handleConnectionChange = useCallback(
    (newState: ConnectionState) => {
      const now = Date.now();
      
      // Throttle updates to prevent excessive re-renders
      if (enablePerformanceMode && now - lastUpdateRef.current < throttle) {
        return;
      }
      
      lastUpdateRef.current = now;
      setConnectionState(newState);
    },
    [throttle, enablePerformanceMode]
  );

  useEffect(() => {
    // Subscribe to connection changes
    unsubscribeRef.current = connectionManager.addListener(
      'useConnectionStatus',
      handleConnectionChange,
      { immediate, throttle }
    );

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [handleConnectionChange, immediate, throttle]);

  const reconnect = useCallback(() => {
    // Force a connection state update
    connectionManager.forceUpdate();
  }, []);

  const isOnline = connectionState.isOnline;
  const isSlowConnection = connectionManager.isSlowConnection();
  const connectionQuality = connectionManager.getConnectionQuality();
  const performanceRecommendations = connectionManager.getPerformanceRecommendations();

  return {
    isOnline,
    connectionState,
    isSlowConnection,
    connectionQuality,
    performanceRecommendations,
    reconnect,
  };
}

// Export utility hook for simple online/offline status
export function useOnlineStatus(): boolean {
  const { isOnline } = useConnectionStatus({ 
    immediate: true, 
    throttle: 500,
    enablePerformanceMode: true 
  });
  return isOnline;
}

// Export utility hook for connection quality
export function useConnectionQuality(): number {
  const { connectionQuality } = useConnectionStatus({ 
    immediate: true, 
    throttle: 2000,
    enablePerformanceMode: true 
  });
  return connectionQuality;
}
