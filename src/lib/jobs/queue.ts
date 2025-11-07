/**
 * Background Job Queue System
 * Uses BullMQ for job management (can use in-memory for small scale)
 * For VPS deployment with Redis or in-memory queue
 *
 * Note: This system gracefully degrades when Redis is not available.
 * Jobs will be skipped silently if Redis is not configured.
 */

import { logger } from '@/lib/utils/logger';

// Check if Redis is configured - ONLY check for REDIS_HOST environment variable
// This ensures Redis is completely optional and non-blocking
// If REDIS_HOST is not set, BullMQ will never be loaded and no connections will be attempted
const isRedisConfigured = !!(
  process.env.REDIS_HOST &&
  typeof window === 'undefined' // Server-side only
);

// Queue configuration - only create if Redis is available
let Queue: any;
let Worker: any;
let QueueEvents: any;

// Lazy load BullMQ ONLY if Redis is explicitly configured via REDIS_HOST
// This prevents any connection attempts when Redis is not configured
if (isRedisConfigured) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const bullmq = require('bullmq');
    Queue = bullmq.Queue;
    Worker = bullmq.Worker;
    QueueEvents = bullmq.QueueEvents;
  } catch (error) {
    // Silently fail - BullMQ is optional, don't block the app
    // Only log in development to help with debugging
    if (process.env.NODE_ENV === 'development') {
      logger.warn(
        '⚠️ BullMQ not installed. Background job queues will be disabled.'
      );
    }
  }
}

// Connection configuration - only created if REDIS_HOST is set
// This config will only be used if queues are actually created
const connectionConfig = isRedisConfigured
  ? {
      host: process.env.REDIS_HOST!,
      port: parseInt(process.env.REDIS_PORT || '6379'),
      ...(process.env.REDIS_PASSWORD && {
        password: process.env.REDIS_PASSWORD,
      }),
      maxRetriesPerRequest: null, // BullMQ requires this to be null
    }
  : {
      host: 'localhost',
      port: 6379,
      maxRetriesPerRequest: null,
    };

// Type-safe connection object
export const connection = connectionConfig as {
  host: string;
  port: number;
  password?: string;
  maxRetriesPerRequest: number | null;
};

// Note: BullMQ requires Redis. Install Redis for production:
// Ubuntu/Debian: sudo apt-get install redis-server
// Or use Redis Cloud/DigitalOcean for managed Redis

// Job queue names
export const QUEUE_NAMES = {
  POINTS_CLEANUP: 'points-cleanup',
  BADGE_CHECK: 'badge-check',
  REFERRAL_ANALYTICS: 'referral-analytics',
  MONTHLY_SUMMARY: 'monthly-summary',
  NOTIFICATION_CLEANUP: 'notification-cleanup',
} as const;

// Create queues only if Redis is explicitly configured and BullMQ is available
// This function will return null if Redis is not configured, making it completely non-blocking
const createQueueIfAvailable = (name: string, options: any) => {
  // Early return - no Redis configured, no BullMQ loaded, or client-side
  if (!isRedisConfigured || !Queue || typeof window !== 'undefined') {
    return null;
  }

  try {
    // Only create queue if Redis is actually configured
    // This prevents any connection attempts when Redis is not available
    return new Queue(name, { connection, ...options });
  } catch (error) {
    // Silently fail - don't block the app if queue creation fails
    // Only log in development
    if (process.env.NODE_ENV === 'development') {
      logger.warn(`⚠️ Failed to create queue ${name} (non-critical):`, error);
    }
    return null;
  }
};

// Create queues (will be null if Redis not available)
export const pointsCleanupQueue = createQueueIfAvailable(
  QUEUE_NAMES.POINTS_CLEANUP,
  {
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: { age: 24 * 3600, count: 1000 },
      removeOnFail: { age: 7 * 24 * 3600 },
    },
  }
);

export const badgeCheckQueue = createQueueIfAvailable(QUEUE_NAMES.BADGE_CHECK, {
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: 'fixed', delay: 5000 },
    removeOnComplete: { age: 12 * 3600, count: 500 },
  },
});

export const referralAnalyticsQueue = createQueueIfAvailable(
  QUEUE_NAMES.REFERRAL_ANALYTICS,
  {
    defaultJobOptions: {
      attempts: 2,
      removeOnComplete: { age: 24 * 3600, count: 100 },
    },
  }
);

export const monthlySummaryQueue = createQueueIfAvailable(
  QUEUE_NAMES.MONTHLY_SUMMARY,
  {
    defaultJobOptions: {
      attempts: 2,
      removeOnComplete: { age: 30 * 24 * 3600, count: 100 },
    },
  }
);

// Queue events for monitoring (only if queue and QueueEvents are available)
// Returns null if Redis is not configured - completely non-blocking
export const queueEvents =
  isRedisConfigured && pointsCleanupQueue && QueueEvents
    ? (() => {
        try {
          return new QueueEvents(QUEUE_NAMES.POINTS_CLEANUP, { connection });
        } catch (error) {
          // Silently fail - don't block the app
          if (process.env.NODE_ENV === 'development') {
            logger.warn(
              '⚠️ Failed to create queue events (non-critical):',
              error
            );
          }
          return null;
        }
      })()
    : null;

// Monitor queue health (only if events are available)
if (queueEvents) {
  queueEvents.on('completed', ({ jobId }: { jobId: string }) => {
    logger.info(`Job ${jobId} completed successfully`);
  });

  queueEvents.on(
    'failed',
    ({ jobId, failedReason }: { jobId: string; failedReason: string }) => {
      logger.error(`Job ${jobId} failed:`, failedReason);
    }
  );
}

/**
 * Add job to queue (gracefully handles when Redis is not available)
 */
export async function addJob<T>(
  queueName: string,
  jobData: T,
  options?: { delay?: number; priority?: number }
) {
  try {
    // Early return for performance - avoid work if queues not available
    if (!Queue || typeof window !== 'undefined') {
      return null; // Skip silently for performance - no logging needed
    }

    let queue = null;
    switch (queueName) {
      case QUEUE_NAMES.POINTS_CLEANUP:
        queue = pointsCleanupQueue;
        break;
      case QUEUE_NAMES.BADGE_CHECK:
        queue = badgeCheckQueue;
        break;
      case QUEUE_NAMES.REFERRAL_ANALYTICS:
        queue = referralAnalyticsQueue;
        break;
      case QUEUE_NAMES.MONTHLY_SUMMARY:
        queue = monthlySummaryQueue;
        break;
      default:
        logger.warn(`Unknown queue: ${queueName}`);
        return null;
    }

    if (!queue) {
      return null; // Queue not available - skip silently
    }

    const job = await queue.add(queueName, jobData, {
      delay: options?.delay,
      priority: options?.priority,
    });

    logger.info(`Job ${job.id} added to queue ${queueName}`);
    return job;
  } catch (error) {
    // Log error but don't throw - allow app to continue
    logger.warn(
      `Error adding job to queue ${queueName} (non-critical):`,
      error
    );
    return null;
  }
}

/**
 * Get queue status (returns null if queues are not available)
 */
export async function getQueueStatus(
  queueName: (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES]
) {
  try {
    // Early return for performance - avoid work if queues not available
    if (!Queue || typeof window !== 'undefined') {
      return null;
    }

    let queue = null;
    switch (queueName) {
      case QUEUE_NAMES.POINTS_CLEANUP:
        queue = pointsCleanupQueue;
        break;
      case QUEUE_NAMES.BADGE_CHECK:
        queue = badgeCheckQueue;
        break;
      case QUEUE_NAMES.REFERRAL_ANALYTICS:
        queue = referralAnalyticsQueue;
        break;
      case QUEUE_NAMES.MONTHLY_SUMMARY:
        queue = monthlySummaryQueue;
        break;
      default:
        return null;
    }

    if (!queue) {
      return null;
    }

    const [waiting, active, completed, failed] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
    ]);

    return {
      waiting,
      active,
      completed,
      failed,
      total: waiting + active + completed + failed,
    };
  } catch (error) {
    logger.warn(
      `Error getting queue status for ${queueName} (non-critical):`,
      error
    );
    return null;
  }
}

/**
 * Check if queue system is available (performance-optimized single check)
 */
export function isQueueSystemAvailable(): boolean {
  return typeof window === 'undefined' && !!Queue && !!pointsCleanupQueue;
}
