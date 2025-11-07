'use client';

/**
 * Connection Status Component
 * Displays real-time connection status with performance optimization
 */

import React, { useState, useEffect } from 'react';
import { useConnectionStatus } from '@/hooks/useConnectionStatus';
import { Wifi, WifiOff, AlertTriangle, Zap, ZapOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

export interface ConnectionStatusProps {
  showDetails?: boolean;
  position?:
    | 'top-right'
    | 'top-left'
    | 'bottom-right'
    | 'bottom-left'
    | 'inline';
  className?: string;
  showQuality?: boolean;
  showRecommendations?: boolean;
}

export function ConnectionStatus({
  showDetails = false,
  position = 'top-right',
  className,
  showQuality = false,
  showRecommendations = false,
}: ConnectionStatusProps) {
  const { t } = useTranslation();
  const { isOnline, connectionQuality, performanceRecommendations } =
    useConnectionStatus({
      immediate: true,
      throttle: 1000,
      enablePerformanceMode: true,
    });

  const [isVisible, setIsVisible] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  // Show component when connection status changes
  useEffect(() => {
    if (!isOnline) {
      setIsVisible(true);
      const timer = setTimeout(() => setIsVisible(false), 5000);
      return () => clearTimeout(timer);
    } else {
      setIsVisible(true);
      const timer = setTimeout(() => setIsVisible(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOnline]);

  const getStatusIcon = () => {
    if (!isOnline) {
      return <WifiOff className='w-4 h-4' />;
    }

    if (connectionQuality < 30) {
      return <AlertTriangle className='w-4 h-4' />;
    }

    if (connectionQuality < 60) {
      return <ZapOff className='w-4 h-4' />;
    }

    return <Wifi className='w-4 h-4' />;
  };

  const getStatusColor = () => {
    if (!isOnline) return 'text-red-500 bg-red-50 dark:bg-red-900/20';
    if (connectionQuality < 30)
      return 'text-orange-500 bg-orange-50 dark:bg-orange-900/20';
    if (connectionQuality < 60)
      return 'text-yellow-500 bg-yellow-50 dark:bg-yellow-900/20';
    return 'text-green-500 bg-green-50 dark:bg-green-900/20';
  };

  const getStatusText = () => {
    if (!isOnline) return t('connectionStatus.offline');
    if (connectionQuality < 30) return t('connectionStatus.poorConnection');
    if (connectionQuality < 60) return t('connectionStatus.slowConnection');
    return t('connectionStatus.online');
  };

  const getQualityText = () => {
    if (connectionQuality >= 80) return t('connectionStatus.excellent');
    if (connectionQuality >= 60) return t('connectionStatus.good');
    if (connectionQuality >= 40) return t('connectionStatus.fair');
    if (connectionQuality >= 20) return t('connectionStatus.poor');
    return t('connectionStatus.veryPoor');
  };

  const getPositionClasses = () => {
    switch (position) {
      case 'top-right':
        return 'fixed top-4 right-4 z-50';
      case 'top-left':
        return 'fixed top-4 left-4 z-50';
      case 'bottom-right':
        return 'fixed bottom-4 right-4 z-50';
      case 'bottom-left':
        return 'fixed bottom-4 left-4 z-50';
      case 'inline':
        return 'relative';
      default:
        return 'fixed top-4 right-4 z-50';
    }
  };

  if (!isVisible && !showDetails) {
    return null;
  }

  return (
    <div
      className={cn(
        'transition-all duration-300 ease-in-out',
        getPositionClasses(),
        className
      )}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg border backdrop-blur-sm',
          getStatusColor(),
          'hover:shadow-xl transition-shadow duration-200'
        )}
      >
        {getStatusIcon()}
        <span className='text-sm font-medium'>{getStatusText()}</span>

        {showQuality && isOnline && (
          <span className='text-xs opacity-75'>({getQualityText()})</span>
        )}
      </div>

      {/* Tooltip with additional details */}
      {showTooltip && (showDetails || showRecommendations) && (
        <div className='absolute top-full mt-2 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-xl border p-4 min-w-64 z-60'>
          <div className='space-y-2'>
            <div className='font-semibold text-sm'>
              {t('connectionStatus.connectionDetails')}
            </div>

            <div className='text-xs space-y-1'>
              <div>
                {t('connectionStatus.status')}: {getStatusText()}
              </div>
              {isOnline && (
                <>
                  <div>
                    {t('connectionStatus.quality')}: {getQualityText()} (
                    {connectionQuality}%)
                  </div>
                  {showRecommendations && (
                    <div className='mt-2 pt-2 border-t'>
                      <div className='font-medium mb-1'>
                        {t('connectionStatus.performanceMode')}:
                      </div>
                      <div className='space-y-1'>
                        {performanceRecommendations.enableImageOptimization && (
                          <div>
                            • {t('connectionStatus.imageOptimizationEnabled')}
                          </div>
                        )}
                        {performanceRecommendations.enableLazyLoading && (
                          <div>
                            • {t('connectionStatus.lazyLoadingEnabled')}
                          </div>
                        )}
                        {performanceRecommendations.reduceAnimations && (
                          <div>• {t('connectionStatus.reducedAnimations')}</div>
                        )}
                        {performanceRecommendations.limitConcurrentRequests && (
                          <div>
                            • {t('connectionStatus.limitedConcurrentRequests')}
                          </div>
                        )}
                        {performanceRecommendations.enableDataCompression && (
                          <div>
                            • {t('connectionStatus.dataCompressionEnabled')}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Export a simple online/offline indicator
export function SimpleConnectionStatus({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { isOnline } = useConnectionStatus({
    immediate: true,
    throttle: 1000,
    enablePerformanceMode: true,
  });

  return (
    <div
      className={cn(
        'flex items-center gap-1 text-xs',
        isOnline ? 'text-green-500' : 'text-red-500',
        className
      )}
    >
      {isOnline ? (
        <Wifi className='w-3 h-3' />
      ) : (
        <WifiOff className='w-3 h-3' />
      )}
      <span>
        {isOnline
          ? t('connectionStatus.online')
          : t('connectionStatus.offline')}
      </span>
    </div>
  );
}

// Export a connection quality indicator
export function ConnectionQualityIndicator({
  className,
}: {
  className?: string;
}) {
  const { t } = useTranslation();
  const { connectionQuality, isOnline } = useConnectionStatus({
    immediate: true,
    throttle: 2000,
    enablePerformanceMode: true,
  });

  if (!isOnline) {
    return (
      <div
        className={cn(
          'flex items-center gap-1 text-xs text-red-500',
          className
        )}
      >
        <WifiOff className='w-3 h-3' />
        <span>{t('connectionStatus.offline')}</span>
      </div>
    );
  }

  const getQualityColor = () => {
    if (connectionQuality >= 80) return 'text-green-500';
    if (connectionQuality >= 60) return 'text-yellow-500';
    if (connectionQuality >= 40) return 'text-orange-500';
    return 'text-red-500';
  };

  const getQualityBars = () => {
    const bars = Math.ceil(connectionQuality / 20);
    return Array.from({ length: 5 }, (_, i) => (
      <div
        key={i}
        className={cn(
          'w-1 h-3 rounded-full',
          i < bars ? getQualityColor() : 'bg-gray-300 dark:bg-gray-600'
        )}
      />
    ));
  };

  return (
    <div className={cn('flex items-center gap-1 text-xs', className)}>
      <div className='flex gap-0.5'>{getQualityBars()}</div>
      <span className={getQualityColor()}>{connectionQuality}%</span>
    </div>
  );
}
