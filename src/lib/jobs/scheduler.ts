/**
 * Job Scheduler
 * Sets up cron jobs for scheduled background tasks
 * For VPS deployment - can use node-cron or similar
 */

import { addJob, QUEUE_NAMES } from './queue';
import { logger } from '@/lib/utils/logger';

/**
 * Schedule daily points expiration cleanup
 * Runs daily at 2 AM
 */
export function scheduleDailyPointsCleanup() {
  // For VPS, you can use node-cron:
  // cron.schedule('0 2 * * *', async () => {
  //   logger.info('Scheduling daily points cleanup');
  //   await addJob(QUEUE_NAMES.POINTS_CLEANUP, {
  //     batchSize: 500,
  //   });
  // });

  // For now, use a simple interval (for testing)
  // In production, use proper cron library like node-cron
  logger.info('Points cleanup scheduler initialized (manual trigger required)');
}

/**
 * Schedule monthly badge check
 * Runs on the 1st of each month at 3 AM
 */
export function scheduleMonthlyBadgeCheck() {
  // cron.schedule('0 3 1 * *', async () => {
  //   logger.info('Scheduling monthly badge check');
  //   await addJob(QUEUE_NAMES.BADGE_CHECK, {
  //     checkAll: true,
  //     batchSize: 100,
  //   });
  // });

  logger.info('Badge check scheduler initialized (manual trigger required)');
}

/**
 * Schedule monthly referral analytics
 * Runs on the 1st of each month at 4 AM
 */
export function scheduleMonthlyReferralAnalytics() {
  // cron.schedule('0 4 1 * *', async () => {
  //   logger.info('Scheduling monthly referral analytics');
  //   await addJob(QUEUE_NAMES.REFERRAL_ANALYTICS, {
  //     month: new Date().getMonth(),
  //     year: new Date().getFullYear(),
  //   });
  // });

  logger.info(
    'Referral analytics scheduler initialized (manual trigger required)'
  );
}

/**
 * Initialize all schedulers
 */
export function initializeSchedulers() {
  scheduleDailyPointsCleanup();
  scheduleMonthlyBadgeCheck();
  scheduleMonthlyReferralAnalytics();
  logger.info('All background job schedulers initialized');
}
