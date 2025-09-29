/**
 * Custom logger utility for development and production environments
 * Automatically handles console.log removal in production builds via next.config.js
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
    // Always log errors, even in production
    console.error(...this.formatMessage('error', message, ...args));
  }

  debug(message: string, ...args: any[]): void {
    if (this.isDevelopment) {
      console.debug(...this.formatMessage('debug', message, ...args));
    }
  }

  // Special methods for common use cases
  api(message: string, ...args: any[]): void {
    this.log(`🌐 API: ${message}`, ...args);
  }

  auth(message: string, ...args: any[]): void {
    this.log(`🔐 AUTH: ${message}`, ...args);
  }

  payment(message: string, ...args: any[]): void {
    this.log(`💳 PAYMENT: ${message}`, ...args);
  }

  notification(message: string, ...args: any[]): void {
    this.log(`🔔 NOTIFICATION: ${message}`, ...args);
  }

  performance(message: string, ...args: any[]): void {
    this.log(`⚡ PERFORMANCE: ${message}`, ...args);
  }

  database(message: string, ...args: any[]): void {
    this.log(`🗄️ DATABASE: ${message}`, ...args);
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
