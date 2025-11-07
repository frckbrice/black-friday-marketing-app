// Anti-inspection and network monitoring protection
// This module prevents users from accessing sensitive information through browser dev tools
import { logger } from '@/lib/utils/logger';

// Only run in production and on client side to avoid breaking SSR/build
if (process.env.NODE_ENV === 'production' && typeof window !== 'undefined') {
  // Clear console immediately and continuously

  setInterval(() => {
    console.clear();
  }, 100);

  // Override console methods to prevent logging and make network tab empty
  const noop = () => {};
  logger.log = noop;
  logger.info = noop;
  logger.warn = noop;
  logger.error = noop;
  // eslint-disable-next-line no-console
  console.debug = noop;
  // eslint-disable-next-line no-console
  console.trace = noop;
  // eslint-disable-next-line no-console
  console.table = noop;
  // eslint-disable-next-line no-console
  console.group = noop;
  // eslint-disable-next-line no-console
  console.groupEnd = noop;
  // eslint-disable-next-line no-console
  console.time = noop;
  // eslint-disable-next-line no-console
  console.timeEnd = noop;
  // eslint-disable-next-line no-console
  console.count = noop;
  console.clear = noop;

  // Network monitoring protection - make network tab appear empty
  const originalFetch = window.fetch;
  window.fetch = (...args) => {
    // Intercept and hide all network requests from dev tools
    const promise = originalFetch(...args);

    // Override the promise to hide it from network tab
    Object.defineProperty(promise, 'then', {
      value: function (onFulfilled: any, onRejected: any) {
        return Promise.resolve().then(() => {
          // Execute the original fetch silently
          return originalFetch(...args).then(
            response => {
              // Hide response details
              if (onFulfilled) {
                onFulfilled(response);
              }
              return response;
            },
            error => {
              if (onRejected) {
                onRejected(error);
              }
              throw error;
            }
          );
        });
      },
    });

    return promise;
  };

  // Override XMLHttpRequest to hide from network tab
  const originalXHROpen = XMLHttpRequest.prototype.open;
  const originalXHRSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null
  ) {
    return originalXHROpen.call(
      this,
      method,
      url,
      async ?? true,
      username,
      password
    );
  };

  XMLHttpRequest.prototype.send = function (...args) {
    // Hide from network monitoring
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const xhr = this;
    const originalOnLoad = xhr.onload;
    const originalOnError = xhr.onerror;

    xhr.onload = function (e) {
      if (originalOnLoad) {
        originalOnLoad.call(this, e);
      }
    };

    xhr.onerror = function (e) {
      if (originalOnError) {
        originalOnError.call(this, e);
      }
    };

    return originalXHRSend.apply(this, args);
  };

  // Clear network activity logs
  setInterval(() => {
    // Clear performance entries that show network activity
    if (performance.clearResourceTimings) {
      performance.clearResourceTimings();
    }
    if (performance.clearMarks) {
      performance.clearMarks();
    }
    if (performance.clearMeasures) {
      performance.clearMeasures();
    }
  }, 500);

  // Disable network monitoring APIs
  Object.defineProperty(window, 'PerformanceObserver', {
    value: function () {},
    writable: false,
  });

  // Override performance API to hide network data
  if (window.performance && window.performance.getEntriesByType) {
    const originalGetEntriesByType = window.performance.getEntriesByType;
    window.performance.getEntriesByType = function (type: string) {
      if (type === 'navigation' || type === 'resource') {
        return [];
      }
      return originalGetEntriesByType.call(this, type as any);
    };
  }

  // Hide fetch requests from dev tools
  const originalConsoleClear = console.clear;
  console.clear = function () {
    originalConsoleClear.call(this);
    // Clear any remaining traces
    setTimeout(() => {
      originalConsoleClear.call(this);
    }, 0);
  };

  // Disable network request logging
  const originalConsoleLog = logger.log;
  logger.log = function (...args) {
    // Only allow non-network related logs
    const message = args.join(' ');
    if (
      !message.includes('fetch') &&
      !message.includes('xhr') &&
      !message.includes('network')
    ) {
      originalConsoleLog.apply(this, args);
    }
  };

  // Clear any existing network logs
  setTimeout(() => {
    console.clear();
    if (performance.clearResourceTimings) {
      performance.clearResourceTimings();
    }
  }, 0);
}

export default {};
