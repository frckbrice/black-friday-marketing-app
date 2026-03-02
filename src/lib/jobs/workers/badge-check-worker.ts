/**
 * Worker Thread for Badge Checking
 * Batch badge checking moved to worker thread
 */

import { adminFirestore } from '@/lib/firebase/admin';
import { parentPort, workerData } from 'worker_threads';

interface BadgeCheckJobData {
  userIds: string[];
  batchSize?: number;
}

interface UserStats {
  userId: string;
  loyaltyProfile?: {
    lifetimeGamesPlayed: number;
    totalPointsEarned: number;
  };
  referralProfile?: {
    successfulReferrals: number;
  };
  streak?: {
    longestStreak: number;
  };
}

interface Badge {
  id: string;
  isActive?: boolean;
  requirements?: {
    gamesPlayed?: number;
    totalSpent?: number;
    referrals?: number;
    consecutiveDays?: number;
  };
}

/**
 * Fetch user stats for badge checking
 */
async function fetchUserStats(userId: string): Promise<UserStats> {
  const [loyaltyDoc, referralDoc, streakDoc] = await Promise.all([
    adminFirestore.collection('userLoyaltyProfiles').doc(userId).get(),
    adminFirestore.collection('userReferralProfiles').doc(userId).get(),
    adminFirestore.collection('dailyStreaks').doc(userId).get(),
  ]);

  return {
    userId,
    loyaltyProfile: loyaltyDoc.exists ? (loyaltyDoc.data() as any) : undefined,
    referralProfile: referralDoc.exists
      ? (referralDoc.data() as any)
      : undefined,
    streak: streakDoc.exists ? (streakDoc.data() as any) : undefined,
  };
}

/**
 * Check and award badges for a user
 */
async function checkUserBadges(userStats: UserStats) {
  try {
    // Get all badges
    const badgesSnapshot = await adminFirestore
      .collection('badges')
      .where('isActive', '==', true)
      .get();

    const badges: Badge[] = badgesSnapshot.docs.map(
      doc =>
        ({
          id: doc.id,
          ...doc.data(),
        }) as Badge
    );

    // Get user's earned badges
    const userBadgesSnapshot = await adminFirestore
      .collection('userBadges')
      .where('userId', '==', userStats.userId)
      .get();

    const earnedBadgeIds = new Set(
      userBadgesSnapshot.docs.map(doc => doc.data().badgeId)
    );

    const newBadges: string[] = [];

    for (const badge of badges) {
      if (earnedBadgeIds.has(badge.id)) continue;

      let qualified = false;

      // Check requirements
      if (
        badge.requirements?.gamesPlayed &&
        (userStats.loyaltyProfile?.lifetimeGamesPlayed || 0) >=
          badge.requirements.gamesPlayed
      ) {
        qualified = true;
      }

      if (
        badge.requirements?.totalSpent &&
        (userStats.loyaltyProfile?.totalPointsEarned || 0) >=
          badge.requirements.totalSpent
      ) {
        qualified = true;
      }

      if (
        badge.requirements?.referrals &&
        (userStats.referralProfile?.successfulReferrals || 0) >=
          badge.requirements.referrals
      ) {
        qualified = true;
      }

      if (
        badge.requirements?.consecutiveDays &&
        (userStats.streak?.longestStreak || 0) >=
          badge.requirements.consecutiveDays
      ) {
        qualified = true;
      }

      if (qualified) {
        // Award badge (will be committed in batch)
        newBadges.push(badge.id);
      }
    }

    return newBadges;
  } catch (error) {
    console.error(`Error checking badges for user ${userStats.userId}:`, error);
    return [];
  }
}

/**
 * Process badge checking in worker thread
 */
async function processBadgeCheck(data: BadgeCheckJobData) {
  const { userIds, batchSize = 50 } = data;

  try {
    const results: {
      userId: string;
      newBadges: string[];
      error?: string;
    }[] = [];

    // Process in batches to avoid memory issues
    for (let i = 0; i < userIds.length; i += batchSize) {
      const batch = userIds.slice(i, i + batchSize);

      const batchResults = await Promise.all(
        batch.map(async userId => {
          try {
            const userStats = await fetchUserStats(userId);
            const newBadges = await checkUserBadges(userStats);
            return {
              userId,
              newBadges,
            };
          } catch (error) {
            return {
              userId,
              newBadges: [],
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }
        })
      );

      results.push(...batchResults);
    }

    return {
      success: true,
      processed: results.length,
      totalNewBadges: results.reduce((sum, r) => sum + r.newBadges.length, 0),
      results,
    };
  } catch (error) {
    console.error('Error in badge check worker:', error);
    return {
      success: false,
      processed: 0,
      totalNewBadges: 0,
      results: [],
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Handle worker messages
if (parentPort) {
  parentPort.on('message', async (data: BadgeCheckJobData) => {
    try {
      const result = await processBadgeCheck(data);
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
    processBadgeCheck(workerData as BadgeCheckJobData)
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
