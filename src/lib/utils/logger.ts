/**
 * Custom logger utility - browser logging disabled for production optimization
 * All console methods have been removed to prevent browser logging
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

  log(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
  }

  info(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
  }

  warn(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
  }

  error(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
  }

  debug(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
  }

  // Special methods for common use cases
  api(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
  }

  auth(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
  }

  payment(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
  }

  notification(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
  }

  performance(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
  }

  database(_message: string, ..._args: any[]): void {
    // No browser logging - removed for production optimization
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
