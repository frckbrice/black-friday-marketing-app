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
  private isLogging: boolean = false; // Guard flag to prevent recursion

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
    // Prevent infinite recursion
    if (this.isLogging) {
      return [message, ...args];
    }

    try {
      const timestamp = this.timestamp ? `[${new Date().toISOString()}]` : '';
      const prefix = this.prefix ? `[${this.prefix}]` : '';
      const levelPrefix = `[${level.toUpperCase()}]`;

      const formattedMessage = `${timestamp}${prefix}${levelPrefix} ${message}`;
      return [formattedMessage, ...args];
    } catch (error) {
      // If formatting fails, return original message
      return [message, ...args];
    }
  }

  log(message: string, ...args: any[]): void {
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleLog = console.log.bind(console);
        nativeConsoleLog(...this.formatMessage('log', message, ...args));
      } finally {
        this.isLogging = false;
      }
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleInfo = console.info.bind(console);
        nativeConsoleInfo(...this.formatMessage('info', message, ...args));
      } finally {
        this.isLogging = false;
      }
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleWarn = console.warn.bind(console);
        nativeConsoleWarn(...this.formatMessage('warn', message, ...args));
      } finally {
        this.isLogging = false;
      }
    }
  }

  error(message: string, ...args: any[]): void {
    // Only log errors in development
    // In production, errors should be sent to error tracking service (Sentry, etc.)
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleError = console.error.bind(console);
        nativeConsoleError(...this.formatMessage('error', message, ...args));
      } finally {
        this.isLogging = false;
      }
    }
    // No logging in production - errors should be handled by error tracking services
  }

  debug(message: string, ...args: any[]): void {
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleDebug = console.debug.bind(console);
        nativeConsoleDebug(...this.formatMessage('debug', message, ...args));
      } finally {
        this.isLogging = false;
      }
    }
  }

  // Special methods for common use cases
  api(message: string, ...args: any[]): void {
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleLog = console.log.bind(console);
        nativeConsoleLog(
          ...this.formatMessage('info', `[API] ${message}`, ...args)
        );
      } finally {
        this.isLogging = false;
      }
    }
  }

  auth(message: string, ...args: any[]): void {
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleLog = console.log.bind(console);
        nativeConsoleLog(
          ...this.formatMessage('info', `[AUTH] ${message}`, ...args)
        );
      } finally {
        this.isLogging = false;
      }
    }
  }

  payment(message: string, ...args: any[]): void {
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleLog = console.log.bind(console);
        nativeConsoleLog(
          ...this.formatMessage('info', `[PAYMENT] ${message}`, ...args)
        );
      } finally {
        this.isLogging = false;
      }
    }
  }

  notification(message: string, ...args: any[]): void {
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleLog = console.log.bind(console);
        nativeConsoleLog(
          ...this.formatMessage('info', `[NOTIFICATION] ${message}`, ...args)
        );
      } finally {
        this.isLogging = false;
      }
    }
  }

  performance(message: string, ...args: any[]): void {
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleLog = console.log.bind(console);
        nativeConsoleLog(
          ...this.formatMessage('info', `[PERFORMANCE] ${message}`, ...args)
        );
      } finally {
        this.isLogging = false;
      }
    }
  }

  database(message: string, ...args: any[]): void {
    if (this.isDevelopment && !this.isLogging) {
      this.isLogging = true;
      try {
        const nativeConsoleLog = console.log.bind(console);
        nativeConsoleLog(
          ...this.formatMessage('info', `[DATABASE] ${message}`, ...args)
        );
      } finally {
        this.isLogging = false;
      }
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
