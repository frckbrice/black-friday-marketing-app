/**
 * Custom logger utility - development-only logging
 * All logging is automatically disabled in production (NODE_ENV !== 'development')
 * Provides formatted, timestamped logs with contextual prefixes
 *
 * Usage:
 * - logger.log('message') - General logging
 * - logger.error('error message') - Error logging
 * - logger.api('API call') - API-specific logs
 * - logger.child('Module').info('message') - Module-scoped logging
 */

type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

interface LoggerOptions {
  level?: LogLevel;
  prefix?: string;
  timestamp?: boolean;
}

class Logger {
  private isDevelopment: boolean;
  private prefix: string;
  private timestamp: boolean;

  constructor(options: LoggerOptions = {}) {
    this.isDevelopment = process.env.NODE_ENV === 'development';
    this.prefix = options.prefix || '';
    this.timestamp = options.timestamp ?? true;
  }

  private formatMessage(
    level: LogLevel,
    message: string,
    ...args: any[]
  ): [string, ...any[]] {
    const timestamp = this.timestamp ? `[${new Date().toISOString()}]` : '';
    const prefix = this.prefix ? `[${this.prefix}]` : '';
    const levelPrefix = `[${level.toUpperCase()}]`;

    const formattedMessage = `${timestamp}${prefix}${levelPrefix} ${message}`;
    return [formattedMessage, ...args];
  }

  log(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.log(...this.formatMessage('log', message, ...args));
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.info(...this.formatMessage('info', message, ...args));
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.warn(...this.formatMessage('warn', message, ...args));
    }
  }

  error(message: string, ...args: any[]): void {
    // Always log errors, even in production (for critical debugging)
    // In production, consider sending to error tracking service
    if (this.isDevelopment) {
      console.error(...this.formatMessage('error', message, ...args));
    } else {
      // In production, still log errors to console for monitoring
      console.error(`[ERROR] ${message}`, ...args);
    }
  }

  debug(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.debug(...this.formatMessage('debug', message, ...args));
    }
  }

  // Special methods for common use cases
  api(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.log(...this.formatMessage('info', `[API] ${message}`, ...args));
    }
  }

  auth(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.log(...this.formatMessage('info', `[AUTH] ${message}`, ...args));
    }
  }

  payment(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.log(
        ...this.formatMessage('info', `[PAYMENT] ${message}`, ...args)
      );
    }
  }

  notification(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.log(
        ...this.formatMessage('info', `[NOTIFICATION] ${message}`, ...args)
      );
    }
  }

  performance(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.log(
        ...this.formatMessage('info', `[PERFORMANCE] ${message}`, ...args)
      );
    }
  }

  database(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.log(
        ...this.formatMessage('info', `[DATABASE] ${message}`, ...args)
      );
    }
  }

  // Create a child logger with a specific prefix
  child(prefix: string): Logger {
    return new Logger({
      prefix: `${this.prefix ? `${this.prefix}:` : ''}${prefix}`,
      timestamp: this.timestamp,
    });
  }
}

// Default logger instance
export const logger = new Logger();

// Pre-configured loggers for common modules
export const apiLogger = logger.child('API');
export const authLogger = logger.child('AUTH');
export const paymentLogger = logger.child('PAYMENT');
export const notificationLogger = logger.child('NOTIFICATION');
export const performanceLogger = logger.child('PERFORMANCE');
export const databaseLogger = logger.child('DATABASE');

// Export the Logger class for custom instances
export { Logger };
export default logger;
