/**
 * Background Job Workers
 * Sets up BullMQ workers to process queued jobs
 *
 * Note: Workers are completely optional and non-blocking.
 * If REDIS_HOST is not set, workers will not be created and the app will function normally.
 */

import { logger } from '@/lib/utils/logger';
import {
  pointsCleanupQueue,
  badgeCheckQueue,
  referralAnalyticsQueue,
  monthlySummaryQueue,
  QUEUE_NAMES,
  connection,
} from './queue';
import { processPointsCleanupJob } from './processors/points-cleanup-processor';
import { processBadgeCheckJob } from './processors/badge-check-processor';

// Check if we should create workers - only if Redis is explicitly configured
// This ensures workers are completely optional and non-blocking
const shouldCreateWorkers = !!(
  process.env.REDIS_HOST &&
  typeof window === 'undefined' &&
  pointsCleanupQueue // Only create if queues are available
);

// Lazy load Worker class only if needed
let Worker: any;
if (shouldCreateWorkers) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const bullmq = require('bullmq');
    Worker = bullmq.Worker;
  } catch (error) {
    logger.warn('⚠️ BullMQ not available for workers');
  }
}

// Worker configuration
const workerOptions = shouldCreateWorkers
  ? {
      connection,
      concurrency: 2, // Process 2 jobs concurrently per worker
      limiter: {
        max: 10, // Max 10 jobs per interval
        duration: 60000, // Per minute
      },
    }
  : null;

/**
 * Create worker helper - only creates if conditions are met
 */
const createWorkerIfAvailable = (
  name: string,
  processor: (job: any) => Promise<any>
) => {
  if (!Worker || !shouldCreateWorkers || !workerOptions) {
    return null;
  }
  try {
    const worker = new Worker(name, processor, workerOptions);
    worker.on('completed', (job: any) => {
      logger.info(`${name} job ${job.id} completed`);
    });
    worker.on('failed', (job: any, err: Error) => {
      logger.error(`${name} job ${job?.id} failed:`, err);
    });
    return worker;
  } catch (error) {
    logger.warn(`⚠️ Failed to create worker ${name}:`, error);
    return null;
  }
};

/**
 * Points Cleanup Worker
 * Processes expired points cleanup jobs
 */
export const pointsCleanupWorker = createWorkerIfAvailable(
  QUEUE_NAMES.POINTS_CLEANUP,
  async job => {
    logger.info(`Processing points cleanup job ${job.id}`);
    return await processPointsCleanupJob(job);
  }
);

/**
 * Badge Check Worker
 * Processes badge checking jobs
 */
export const badgeCheckWorker = createWorkerIfAvailable(
  QUEUE_NAMES.BADGE_CHECK,
  async job => {
    logger.info(`Processing badge check job ${job.id}`);
    return await processBadgeCheckJob(job);
  }
);

/**
 * Referral Analytics Worker (placeholder for future implementation)
 */
export const referralAnalyticsWorker = createWorkerIfAvailable(
  QUEUE_NAMES.REFERRAL_ANALYTICS,
  async job => {
    logger.info(`Processing referral analytics job ${job.id}`);
    // TODO: Implement referral analytics processing
    return { success: true, processed: 0 };
  }
);

/**
 * Monthly Summary Worker (placeholder for future implementation)
 */
export const monthlySummaryWorker = createWorkerIfAvailable(
  QUEUE_NAMES.MONTHLY_SUMMARY,
  async job => {
    logger.info(`Processing monthly summary job ${job.id}`);
    // TODO: Implement monthly summary precomputation
    return { success: true, processed: 0 };
  }
);

/**
 * Graceful shutdown
 */
export async function shutdownWorkers() {
  if (!shouldCreateWorkers) {
    return;
  }

  logger.info('Shutting down background workers...');

  const workers = [
    pointsCleanupWorker,
    badgeCheckWorker,
    referralAnalyticsWorker,
    monthlySummaryWorker,
  ].filter(Boolean); // Remove null workers

  await Promise.all(workers.map(worker => worker?.close()));

  logger.info('All workers shut down');
}

// Handle graceful shutdown - only if workers are created
if (shouldCreateWorkers) {
  process.on('SIGTERM', async () => {
    await shutdownWorkers();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    await shutdownWorkers();
    process.exit(0);
  });
}
