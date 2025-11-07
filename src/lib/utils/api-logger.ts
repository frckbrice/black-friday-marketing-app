/**
 * API Logger utility for server-side logging
 * Replaces console statements with proper logging
 */

import { logger } from '@/lib/utils/logger';

interface LogLevel {
  ERROR: 'error';
  WARN: 'warn';
  INFO: 'info';
  DEBUG: 'debug';
}

const LOG_LEVELS: LogLevel = {
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  DEBUG: 'debug',
};

class ApiLogger {
  private isDevelopment = process.env.NODE_ENV === 'development';
  private isProduction = process.env.NODE_ENV === 'production';

  error(message: string, error?: unknown): void {
    if (this.isDevelopment) {
      logger.error(`[API ERROR] ${message}`, error);
    }
    // In production, you might want to send to external logging service
    if (this.isProduction && error) {
      // TODO: Send to external logging service (e.g., Sentry, LogRocket)
    }
  }

  warn(message: string, data?: unknown): void {
    if (this.isDevelopment) {
      logger.warn(`[API WARN] ${message}`, data);
    }
  }

  info(message: string, data?: unknown): void {
    if (this.isDevelopment) {
      logger.info(`[API INFO] ${message}`, data);
    }
  }

  debug(message: string, data?: unknown): void {
    if (this.isDevelopment) {
      // eslint-disable-next-line no-console
      console.debug(`[API DEBUG] ${message}`, data);
    }
  }
}

export const apiLogger = new ApiLogger();
export default apiLogger;
