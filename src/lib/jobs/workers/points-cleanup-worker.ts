/**
 * Worker Thread for Points Expiration Cleanup
 * CPU-intensive task moved to worker thread
 */

import { parentPort, workerData } from 'worker_threads';
import { adminFirestore } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

interface CleanupJobData {
  batchSize: number;
  userId?: string; // Optional: process specific user
}

/**
 * Process expired points cleanup in worker thread
 */
async function processPointsCleanup(data: CleanupJobData) {
  const { batchSize = 100, userId } = data;
  const now = Date.now();
  const oneYearAgo = now - 365 * 24 * 60 * 60 * 1000;

  try {
    let query = adminFirestore
      .collection('loyaltyPointTransactions')
      .where('points', '>', 0)
      .where('expiresAt', '<', now)
      .where('expiresAt', '>=', oneYearAgo)
      .limit(batchSize);

    if (userId) {
      query = query.where('userId', '==', userId) as any;
    }

    const expiredTransactions = await query.get();

    if (expiredTransactions.empty) {
      return {
        success: true,
        expired: 0,
        errors: 0,
        processed: 0,
      };
    }

    const batch = adminFirestore.batch();
    let expiredPoints = 0;
    let errors = 0;

    for (const doc of expiredTransactions.docs) {
      try {
        const transaction = doc.data();
        const pointsToExpire = transaction.points || 0;

        // Deduct expired points from user's balance
        const userProfileRef = adminFirestore
          .collection('userLoyaltyProfiles')
          .doc(transaction.userId);

        batch.update(userProfileRef, {
          currentBalance: FieldValue.increment(-pointsToExpire),
          totalPointsExpired: FieldValue.increment(pointsToExpire),
          updatedAt: Date.now(),
        });

        // Mark transaction as expired
        batch.update(doc.ref, {
          expired: true,
          expiredAt: Date.now(),
          updatedAt: Date.now(),
        });

        // Create notification
        const notificationRef = adminFirestore
          .collection('gamificationNotifications')
          .doc();
        batch.set(notificationRef, {
          userId: transaction.userId,
          type: 'POINTS_EXPIRED',
          title: 'Points Expired',
          message: `${pointsToExpire} points have expired.`,
          points: -pointsToExpire,
          isRead: false,
          createdAt: Date.now(),
        });

        expiredPoints += pointsToExpire;
      } catch (error) {
        errors++;
        console.error(`Error processing transaction ${doc.id}:`, error);
      }
    }

    await batch.commit();

    return {
      success: true,
      expired: expiredPoints,
      errors,
      processed: expiredTransactions.size,
    };
  } catch (error) {
    console.error('Error in points cleanup worker:', error);
    return {
      success: false,
      expired: 0,
      errors: 1,
      processed: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Handle worker messages
if (parentPort) {
  parentPort.on('message', async (data: CleanupJobData) => {
    try {
      const result = await processPointsCleanup(data);
      parentPort?.postMessage({ success: true, result });
    } catch (error) {
      parentPort?.postMessage({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // Process if data provided at startup
  if (workerData) {
    processPointsCleanup(workerData as CleanupJobData)
      .then(result => {
        parentPort?.postMessage({ success: true, result });
      })
      .catch(error => {
        parentPort?.postMessage({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      });
  }
}
