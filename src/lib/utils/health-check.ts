/**
 * Health Check Utility
 * Provides helper functions for health monitoring and service status checks
 */

import { logger } from '@/lib/utils/logger';

export interface HealthStatus {
  isHealthy: boolean;
  isDegraded: boolean;
  isUnhealthy: boolean;
  status: 'healthy' | 'degraded' | 'unhealthy';
}

export interface ServiceHealth {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime?: number;
  error?: string;
  details?: Record<string, any>;
}

/**
 * Parse health check response and determine overall status
 */
export function parseHealthStatus(healthResponse: any): HealthStatus {
  const { status, checks } = healthResponse;

  const unhealthyCount = checks.filter(
    (c: ServiceHealth) => c.status === 'unhealthy'
  ).length;
  const degradedCount = checks.filter(
    (c: ServiceHealth) => c.status === 'degraded'
  ).length;

  return {
    isHealthy: status === 'healthy',
    isDegraded: status === 'degraded',
    isUnhealthy: status === 'unhealthy',
    status,
  };
}

/**
 * Get critical services that must be healthy for the app to function
 */
export function getCriticalServices(): string[] {
  return ['Firestore', 'Environment', 'System'];
}

/**
 * Get optional services that can be degraded without affecting core functionality
 */
export function getOptionalServices(): string[] {
  return [
    'Realtime Database',
    'Storage',
    'Cloudinary',
    'Notifications',
    'Payments',
  ];
}

/**
 * Check if a service is critical for app functionality
 */
export function isCriticalService(serviceName: string): boolean {
  return getCriticalServices().includes(serviceName);
}

/**
 * Format health check response for display
 */
export function formatHealthResponse(healthResponse: any): string {
  const { status, timestamp, uptime, checks } = healthResponse;

  const statusEmoji: Record<string, string> = {
    healthy: '✅',
    degraded: '⚠️',
    unhealthy: '❌',
  };

  const criticalServices = checks.filter((c: ServiceHealth) =>
    isCriticalService(c.service)
  );
  const optionalServices = checks.filter(
    (c: ServiceHealth) => !isCriticalService(c.service)
  );

  let output = `${statusEmoji[status] || '❓'} Health Status: ${status.toUpperCase()}\n`;
  output += `📅 Timestamp: ${timestamp}\n`;
  output += `⏱️ Uptime: ${Math.floor(uptime / 60)} minutes\n\n`;

  if (criticalServices.length > 0) {
    output += '🔴 Critical Services:\n';
    criticalServices.forEach((service: ServiceHealth) => {
      const emoji = statusEmoji[service.status] || '❓';
      const responseTime = service.responseTime
        ? ` (${service.responseTime}ms)`
        : '';
      output += `  ${emoji} ${service.service}${responseTime}\n`;
      if (service.error) {
        output += `    Error: ${service.error}\n`;
      }
    });
    output += '\n';
  }

  if (optionalServices.length > 0) {
    output += '🟡 Optional Services:\n';
    optionalServices.forEach((service: ServiceHealth) => {
      const emoji = statusEmoji[service.status] || '❓';
      const responseTime = service.responseTime
        ? ` (${service.responseTime}ms)`
        : '';
      output += `  ${emoji} ${service.service}${responseTime}\n`;
      if (service.error) {
        output += `    Error: ${service.error}\n`;
      }
    });
  }

  return output;
}

/**
 * Perform a quick health check (only critical services)
 */
export async function quickHealthCheck(): Promise<HealthStatus> {
  try {
    const response = await fetch('/api/health?quick=true');
    const healthData = await response.json();
    return parseHealthStatus(healthData);
  } catch (error) {
    return {
      isHealthy: false,
      isDegraded: false,
      isUnhealthy: true,
      status: 'unhealthy',
    };
  }
}

/**
 * Perform a detailed health check (all services)
 */
export async function detailedHealthCheck(): Promise<HealthStatus> {
  try {
    const response = await fetch('/api/health?detailed=true');
    const healthData = await response.json();
    return parseHealthStatus(healthData);
  } catch (error) {
    return {
      isHealthy: false,
      isDegraded: false,
      isUnhealthy: true,
      status: 'unhealthy',
    };
  }
}

/**
 * Monitor health status with periodic checks
 */
export class HealthMonitor {
  private intervalId: NodeJS.Timeout | null = null;
  private callbacks: Array<(status: HealthStatus) => void> = [];

  /**
   * Start monitoring health status
   */
  start(intervalMs: number = 30000): void {
    if (this.intervalId) {
      this.stop();
    }

    this.intervalId = setInterval(async () => {
      try {
        const status = await quickHealthCheck();
        this.callbacks.forEach(callback => callback(status));
      } catch (error) {
        logger.error('Health monitoring error:', error);
      }
    }, intervalMs);
  }

  /**
   * Stop monitoring
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * Add callback for health status changes
   */
  onStatusChange(callback: (status: HealthStatus) => void): void {
    this.callbacks.push(callback);
  }

  /**
   * Remove callback
   */
  removeCallback(callback: (status: HealthStatus) => void): void {
    this.callbacks = this.callbacks.filter(cb => cb !== callback);
  }
}

/**
 * Create a health monitor instance
 */
export function createHealthMonitor(): HealthMonitor {
  return new HealthMonitor();
}
