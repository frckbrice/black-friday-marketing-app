/**
 * Background Job Processor: Points Expiration Cleanup
 * Processes points expiration cleanup in background using worker threads
 */

import { Job } from 'bullmq';
import { logger } from '@/lib/utils/logger';
import { workerPool } from '../worker-pool';
import { gamificationService } from '@/lib/services/gamificationService';

interface PointsCleanupJobData {
  batchSize?: number;
  userId?: string;
  force?: boolean;
}

/**
 * Process points cleanup job
 */
export async function processPointsCleanupJob(job: Job<PointsCleanupJobData>) {
  const { batchSize = 100, userId, force = false } = job.data;

  logger.info(`Processing points cleanup job ${job.id}`, {
    batchSize,
    userId,
    force,
  });

  try {
    // Use worker thread for CPU-intensive cleanup
    const result = await workerPool.execute<
      PointsCleanupJobData,
      {
        success: boolean;
        expired: number;
        errors: number;
        processed: number;
      }
    >({
      workerPath: 'src/lib/jobs/workers/points-cleanup-worker.ts',
      data: { batchSize, userId },
      timeout: 60000, // 60 second timeout
    });

    logger.info(`Points cleanup completed for job ${job.id}`, result);

    return result;
  } catch (error) {
    logger.error(`Error processing points cleanup job ${job.id}:`, error);

    // Fallback to service method if worker fails
    if (force) {
      logger.warn('Falling back to service method for points cleanup');
      const serviceResult = await gamificationService.cleanupExpiredPoints();
      return {
        success: true,
        expired: serviceResult.expired,
        errors: serviceResult.errors,
        processed: serviceResult.expired,
      };
    }

    throw error;
  }
}
