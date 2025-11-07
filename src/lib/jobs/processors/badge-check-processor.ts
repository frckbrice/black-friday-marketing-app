/**
 * Background Job Processor: Badge Checking
 * Processes batch badge checking in background using worker threads
 */

import { Job } from 'bullmq';
import { logger } from '@/lib/utils/logger';
import { workerPool } from '../worker-pool';
import { adminFirestore } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

interface BadgeCheckJobData {
  userIds?: string[];
  batchSize?: number;
  checkAll?: boolean;
}

/**
 * Process badge check job
 */
export async function processBadgeCheckJob(job: Job<BadgeCheckJobData>) {
  const { userIds, batchSize = 50, checkAll = false } = job.data;

  logger.info(`Processing badge check job ${job.id}`, {
    userIdCount: userIds?.length || 0,
    batchSize,
    checkAll,
  });

  try {
    let targetUserIds = userIds;

    // If checkAll, get all active users
    if (checkAll && !userIds) {
      const usersSnapshot = await adminFirestore
        .collection('users')
        .where('status', '==', 'ACTIVE')
        .limit(1000) // Limit to avoid memory issues
        .get();

      targetUserIds = usersSnapshot.docs.map(doc => doc.id);
    }

    if (!targetUserIds || targetUserIds.length === 0) {
      logger.warn(`No users to check for job ${job.id}`);
      return {
        success: true,
        processed: 0,
        totalNewBadges: 0,
        results: [],
      };
    }

    // Process in worker thread for CPU-intensive badge checking
    const result = await workerPool.execute<
      BadgeCheckJobData,
      {
        success: boolean;
        processed: number;
        totalNewBadges: number;
        results: Array<{
          userId: string;
          newBadges: string[];
          error?: string;
        }>;
      }
    >({
      workerPath: 'src/lib/jobs/workers/badge-check-worker.ts',
      data: { userIds: targetUserIds, batchSize },
      timeout: 120000, // 2 minute timeout for badge checking
    });

    // Award badges found by worker (worker only checks, doesn't award)
    if (result.success && result.results) {
      const batch = adminFirestore.batch();
      let badgesAwarded = 0;

      for (const userResult of result.results) {
        if (userResult.newBadges.length > 0 && !userResult.error) {
          // Get badge details and award
          for (const badgeId of userResult.newBadges) {
            try {
              const badgeDoc = await adminFirestore
                .collection('badges')
                .doc(badgeId)
                .get();

              if (badgeDoc.exists) {
                const badge = badgeDoc.data();

                // Award badge
                const userBadgeRef = adminFirestore
                  .collection('userBadges')
                  .doc();
                batch.set(userBadgeRef, {
                  userId: userResult.userId,
                  badgeId,
                  earnedAt: Date.now(),
                });

                // Award points
                const userProfileRef = adminFirestore
                  .collection('userLoyaltyProfiles')
                  .doc(userResult.userId);
                batch.update(userProfileRef, {
                  currentBalance: FieldValue.increment(
                    badge?.rewardPoints || 0
                  ),
                  totalPointsEarned: FieldValue.increment(
                    badge?.rewardPoints || 0
                  ),
                  updatedAt: Date.now(),
                });

                // Create notification
                const notificationRef = adminFirestore
                  .collection('gamificationNotifications')
                  .doc();
                batch.set(notificationRef, {
                  userId: userResult.userId,
                  type: 'BADGE_EARNED',
                  title: `Badge Earned: ${badge?.name}!`,
                  message: badge?.description || '',
                  badgeId,
                  points: badge?.rewardPoints || 0,
                  isRead: false,
                  createdAt: Date.now(),
                });

                badgesAwarded++;
              }
            } catch (error) {
              logger.error(
                `Error awarding badge ${badgeId} to user ${userResult.userId}:`,
                error
              );
            }
          }
        }
      }

      if (badgesAwarded > 0) {
        await batch.commit();
        logger.info(`Awarded ${badgesAwarded} badges from job ${job.id}`);
      }
    }

    logger.info(`Badge check completed for job ${job.id}`, {
      processed: result.processed,
      totalNewBadges: result.totalNewBadges,
    });

    return result;
  } catch (error) {
    logger.error(`Error processing badge check job ${job.id}:`, error);
    throw error;
  }
}
