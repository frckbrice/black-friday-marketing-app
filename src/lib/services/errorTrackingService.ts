'use client';

import { logger } from '@/lib/utils/logger';

interface ErrorContext {
  userId?: string;
  sessionId?: string;
  userAgent?: string;
  url?: string;
  timestamp: number;
  environment: string;
  buildVersion?: string;
  component?: string;
  action?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

interface ErrorData {
  error: Error;
  context: ErrorContext;
  stackTrace?: string;
  errorId: string;
}

class ErrorTrackingService {
  private sessionId: string;
  private userId?: string;
  private isProduction: boolean;

  constructor() {
    this.sessionId = this.generateSessionId();
    this.isProduction = process.env.NODE_ENV === 'production';
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  setUserId(userId: string) {
    this.userId = userId;
  }

  captureError(
    error: Error,
    context: Partial<ErrorContext> = {},
    severity: ErrorContext['severity'] = 'medium'
  ) {
    const errorId = `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const errorData: ErrorData = {
      error,
      errorId,
      stackTrace: error.stack,
      context: {
        userId: this.userId,
        sessionId: this.sessionId,
        userAgent:
          typeof window !== 'undefined'
            ? window.navigator.userAgent
            : undefined,
        url: typeof window !== 'undefined' ? window.location.href : undefined,
        timestamp: Date.now(),
        environment: process.env.NODE_ENV || 'development',
        buildVersion: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
        severity,
        ...context,
      },
    };

    this.logError(errorData);

    if (this.isProduction) {
      this.sendToErrorTrackingService(errorData);
    }

    return errorId;
  }

  private logError(errorData: ErrorData) {
    if (this.isProduction) {
      // In production, use structured logging
      logger.error('ERROR_CAPTURED:', {
        errorId: errorData.errorId,
        message: errorData.error.message,
        severity: errorData.context.severity,
        userId: errorData.context.userId,
        component: errorData.context.component,
        timestamp: new Date(errorData.context.timestamp).toISOString(),
      });
    } else {
      // In development, use detailed console logging
      console.group(`🚨 Error Captured (${errorData.errorId})`);
      logger.error('Error:', errorData.error);
      // logger.log('Context:', errorData.context);
      // logger.log('Stack:', errorData.stackTrace);
      console.groupEnd();
    }
  }

  private async sendToErrorTrackingService(errorData: ErrorData) {
    try {
      // In production, you would send to services like:
      // - Sentry: Sentry.captureException(errorData.error, { contexts: errorData.context })
      // - LogRocket: LogRocket.captureException(errorData.error)
      // - Bugsnag: Bugsnag.notify(errorData.error, { metaData: errorData.context })

      // For now, send to our own error tracking endpoint
      if (typeof window !== 'undefined') {
        fetch('/api/errors/track', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            errorId: errorData.errorId,
            message: errorData.error.message,
            stack: errorData.stackTrace,
            context: errorData.context,
          }),
        }).catch(err => {
          // Don't let error tracking errors break the app
          logger.warn('Failed to send error to tracking service:', err);
        });
      }
    } catch (err) {
      logger.warn('Error tracking service failed:', err);
    }
  }

  // Helper method for React Error Boundaries
  captureReactError(
    error: Error,
    errorInfo: { componentStack: string },
    component?: string
  ) {
    return this.captureError(error, {
      component,
      action: 'render',
      severity: 'high',
    });
  }

  // Helper method for API errors
  captureApiError(
    error: Error,
    endpoint: string,
    method: string = 'GET',
    statusCode?: number
  ) {
    return this.captureError(error, {
      component: 'API',
      action: `${method} ${endpoint}`,
      severity: statusCode && statusCode >= 500 ? 'high' : 'medium',
    });
  }

  // Helper method for payment errors
  capturePaymentError(
    error: Error,
    paymentMethod: string,
    amount?: number,
    transactionId?: string
  ) {
    return this.captureError(error, {
      component: 'Payment',
      action: `payment_${paymentMethod}`,
      severity: 'critical',
    });
  }

  // Performance monitoring
  capturePerformanceIssue(
    name: string,
    duration: number,
    threshold: number = 3000
  ) {
    if (duration > threshold) {
      const error = new Error(`Performance issue: ${name} took ${duration}ms`);
      this.captureError(error, {
        component: 'Performance',
        action: name,
        severity: duration > threshold * 2 ? 'high' : 'medium',
      });
    }
  }
}

// Singleton instance
export const errorTracker = new ErrorTrackingService();

// Global error handler for unhandled promises and errors
if (typeof window !== 'undefined') {
  window.addEventListener('error', event => {
    errorTracker.captureError(new Error(event.message), {
      component: 'Global',
      action: 'unhandled_error',
      severity: 'high',
    });
  });

  window.addEventListener('unhandledrejection', event => {
    errorTracker.captureError(
      new Error(event.reason?.message || 'Unhandled Promise Rejection'),
      {
        component: 'Global',
        action: 'unhandled_promise',
        severity: 'high',
      }
    );
  });
}

export default ErrorTrackingService;
