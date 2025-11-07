'use client';

import { useEffect, useRef } from 'react';
import { logger } from '@/lib/utils/logger';

interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
}

const PerformanceMonitor = () => {
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || hasInitialized.current) return;

    const getRating = (
      value: number,
      thresholds: [number, number]
    ): 'good' | 'needs-improvement' | 'poor' => {
      return value <= thresholds[0]
        ? 'good'
        : value <= thresholds[1]
          ? 'needs-improvement'
          : 'poor';
    };

    const sendToAnalytics = (metric: PerformanceMetric) => {
      //Todo: Send to Google Analytics if available
      if (typeof (window as any).gtag !== 'undefined') {
        (window as any).gtag('event', 'web_vital', {
          event_category: 'Performance',
          event_label: metric.name,
          value: Math.round(metric.value),
          custom_map: { metric_rating: metric.rating },
        });
      }

      // Log in development
      if (process.env.NODE_ENV === 'development') {
        const emoji =
          metric.rating === 'good'
            ? '🟢'
            : metric.rating === 'needs-improvement'
              ? '🟡'
              : '🔴';
        // logger.log(
        //   `${emoji} ${metric.name}: ${metric.value.toFixed(2)}ms (${metric.rating})`
        // );
      }
    };

    // Basic performance metrics without web-vitals dependency
    const measureBasicMetrics = () => {
      if (performance.timing) {
        const timing = performance.timing;

        // Load Time
        const loadTime = timing.loadEventEnd - timing.navigationStart;
        if (loadTime > 0) {
          sendToAnalytics({
            name: 'Load Time',
            value: loadTime,
            rating: getRating(loadTime, [2500, 4000]),
          });
        }

        // DOM Ready
        const domReady =
          timing.domContentLoadedEventEnd - timing.navigationStart;
        if (domReady > 0) {
          sendToAnalytics({
            name: 'DOM Ready',
            value: domReady,
            rating: getRating(domReady, [1500, 2500]),
          });
        }

        // Time to First Byte
        const ttfb = timing.responseStart - timing.navigationStart;
        if (ttfb > 0) {
          sendToAnalytics({
            name: 'TTFB',
            value: ttfb,
            rating: getRating(ttfb, [600, 1500]),
          });
        }
      }

      // Mobile-specific metrics
      if ('connection' in navigator) {
        const connection = (navigator as any).connection;
        if (connection && process.env.NODE_ENV === 'development') {
          // logger.log('📱 Connection:', {
          //   effectiveType: connection.effectiveType,
          //   downlink: connection.downlink + 'Mbps',
          //   rtt: connection.rtt + 'ms',
          //   saveData: connection.saveData ? 'enabled' : 'disabled',
          // });
        }
      }

      hasInitialized.current = true;
    };

    // Wait for page load to measure
    if (document.readyState === 'complete') {
      measureBasicMetrics();
    } else {
      window.addEventListener('load', measureBasicMetrics, { once: true });
    }

    return () => {
      window.removeEventListener('load', measureBasicMetrics);
    };
  }, []);

  // Monitor memory usage for mobile optimization
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && 'memory' in performance) {
      const logMemoryUsage = () => {
        const memoryInfo = (performance as any).memory;
        if (memoryInfo) {
          const used = (memoryInfo.usedJSHeapSize / 1024 / 1024).toFixed(2);
          const total = (memoryInfo.totalJSHeapSize / 1024 / 1024).toFixed(2);
          const limit = (memoryInfo.jsHeapSizeLimit / 1024 / 1024).toFixed(2);
          const usagePercent = (
            (memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit) *
            100
          ).toFixed(1);

          // logger.log(
          //   `💾 Memory: ${used}MB / ${total}MB (Limit: ${limit}MB, Usage: ${usagePercent}%)`
          // );

          // Enhanced memory warnings with different thresholds
          if (memoryInfo.usedJSHeapSize > 100 * 1024 * 1024) {
            // 100MB - Critical
            logger.error(
              '🔴 Critical memory usage - immediate optimization needed'
            );
          } else if (memoryInfo.usedJSHeapSize > 75 * 1024 * 1024) {
            // 75MB - High
            logger.warn(
              '🟡 High memory usage - consider lazy loading and code splitting'
            );
          } else if (memoryInfo.usedJSHeapSize > 50 * 1024 * 1024) {
            // 50MB - Moderate
            logger.warn(
              '⚠️ Moderate memory usage - optimize for mobile devices'
            );
          }

          // Check for memory usage percentage
          const usagePercentNumber =
            (memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit) * 100;
          if (usagePercentNumber > 70) {
            logger.warn(`🚨 Memory usage at ${usagePercent}% of heap limit`);
          }

          // Log admin component-specific guidance
          if (window.location.pathname.includes('/admin')) {
            if (memoryInfo.usedJSHeapSize > 60 * 1024 * 1024) {
              // logger.info(
              //   '🔧 Admin pages detected - consider implementing more aggressive lazy loading'
              // );
            }
          }
        }
      };

      // Check if we're in an admin route for initial assessment
      const checkInitialPageType = () => {
        const isAdminPage = window.location.pathname.includes('/admin');
        const isCreateGame = window.location.pathname.includes('/create-game');

        if (isAdminPage) {
          logger.info(
            '🏗️ Admin dashboard detected - monitoring for heavy component optimization'
          );
        }
        if (isCreateGame) {
          logger.info(
            '📝 Create game form detected - monitoring for form optimization'
          );
        }
      };

      // Initial checks
      setTimeout(checkInitialPageType, 1000);
      setTimeout(logMemoryUsage, 3000);

      // Periodic checks - optimized intervals based on memory pressure
      const isAdminPage = window.location.pathname.includes('/admin');
      const baseInterval = isAdminPage ? 20000 : 45000; // 20s for admin, 45s for regular pages

      // Adaptive interval based on memory usage
      let adaptiveInterval = baseInterval;
      const checkMemoryAndAdjustInterval = () => {
        const memoryInfo = (performance as any).memory;
        if (memoryInfo) {
          const usedMB = memoryInfo.usedJSHeapSize / (1024 * 1024);
          // Increase monitoring frequency if memory usage is high
          if (usedMB > 80) {
            adaptiveInterval = Math.max(baseInterval / 2, 10000); // Minimum 10s
          } else if (usedMB < 30) {
            adaptiveInterval = baseInterval * 1.5; // Reduce frequency for low usage
          }
        }
      };

      checkMemoryAndAdjustInterval();
      const memoryInterval = setInterval(() => {
        logMemoryUsage();
        checkMemoryAndAdjustInterval();
      }, adaptiveInterval);

      return () => clearInterval(memoryInterval);
    }
  }, []);

  return null;
};

export default PerformanceMonitor;
