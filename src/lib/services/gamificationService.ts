import { adminFirestore } from '@/lib/firebase/admin';
import { antiFraudService } from '@/lib/services/antiFraudService';
import { logger } from '@/lib/utils/logger';
import {
  Badge,
  DailyStreak,
  GamificationNotification,
  LoyaltyPointTransaction,
  LoyaltyPointTransactionType,
  Referral,
  UserBadge,
  UserLoyaltyProfile,
  UserReferralProfile,
} from '@/types';
import { FieldValue } from 'firebase-admin/firestore';

// Referral limits configuration
const REFERRAL_LIMITS = {
  MAX_SUCCESSFUL_REFERRALS_LIFETIME: 100, // Total successful referrals per referrer
  MAX_REFERRALS_PER_MONTH: 20, // Monthly referral limit per referrer
} as const;

class GamificationService {
  // Calculate points expiring in the next 30 days
  private async calculateExpiringPoints(userId: string): Promise<number> {
    try {
      const now = Date.now();
      const thirtyDaysFromNow = now + 30 * 24 * 60 * 60 * 1000;

      const expiringTransactions = await adminFirestore
        .collection('loyaltyPointTransactions')
        .where('userId', '==', userId)
        .where('points', '>', 0) // Only earned points can expire
        .where('expiresAt', '>=', now)
        .where('expiresAt', '<=', thirtyDaysFromNow)
        .get();

      let totalExpiring = 0;
      expiringTransactions.forEach(doc => {
        const transaction = doc.data();
        totalExpiring += transaction.points || 0;
      });

      return totalExpiring;
    } catch (error) {
      logger.error('Error calculating expiring points:', error);
      return 0;
    }
  }

  // Loyalty Points Management
  async getUserLoyaltyProfile(
    userId: string
  ): Promise<UserLoyaltyProfile | null> {
    try {
      const doc = await adminFirestore
        .collection('userLoyaltyProfiles')
        .doc(userId)
        .get();

      if (!doc.exists) {
        return await this.createDefaultLoyaltyProfile(userId);
      }

      const profile = {
        id: doc.id,
        ...doc.data(),
      } as unknown as UserLoyaltyProfile;

      // Calculate expiring points
      profile.pointsExpiring30Days = await this.calculateExpiringPoints(userId);

      return profile;
    } catch (error) {
      logger.error('Error fetching user loyalty profile:', error);
      return null;
    }
  }

  async createDefaultLoyaltyProfile(
    userId: string
  ): Promise<UserLoyaltyProfile> {
    const profile: Omit<UserLoyaltyProfile, 'id'> = {
      userId,
      totalPointsEarned: 0,
      totalPointsSpent: 0,
      currentBalance: 0,
      pointsExpiring30Days: 0,
      consecutiveDaysStreak: 0,
      longestStreak: 0,
      lastLoginDate: Date.now(),
      level: 1,
      levelName: 'Bronze',
      nextLevelThreshold: 1000,
      lifetimeGamesPlayed: 0,
      lifetimeReferrals: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await adminFirestore
      .collection('userLoyaltyProfiles')
      .doc(userId)
      .set(profile);

    return profile;
  }

  async awardPoints(
    userId: string,
    points: number,
    type: LoyaltyPointTransactionType,
    description: string,
    referenceId?: string,
    referenceType?: 'GAME' | 'ORDER' | 'REFERRAL' | 'DAILY_LOGIN' | 'STREAK'
  ): Promise<boolean> {
    try {
      const batch = adminFirestore.batch();

      // Create points transaction
      const transactionRef = adminFirestore
        .collection('loyaltyPointTransactions')
        .doc();
      const transaction: Omit<LoyaltyPointTransaction, 'id'> = {
        userId,
        type,
        points,
        description,
        referenceId,
        referenceType,
        createdAt: Date.now(),
      };

      // Set expiration for earned points (1 year)
      if (points > 0) {
        transaction.expiresAt = Date.now() + 365 * 24 * 60 * 60 * 1000;
      }

      batch.set(transactionRef, transaction);

      // Update user loyalty profile with atomic operations
      const profileRef = adminFirestore
        .collection('userLoyaltyProfiles')
        .doc(userId);

      // Use atomic operations to avoid race conditions
      batch.update(profileRef, {
        currentBalance: FieldValue.increment(points),
        totalPointsEarned:
          points > 0 ? FieldValue.increment(points) : FieldValue.increment(0),
        totalPointsSpent:
          points < 0
            ? FieldValue.increment(Math.abs(points))
            : FieldValue.increment(0),
        updatedAt: Date.now(),
      });

      // Create notification for points earned (only for significant amounts)
      if (points > 0 && points >= 25) {
        // Only notify for 25+ points
        const notificationRef = adminFirestore
          .collection('gamificationNotifications')
          .doc();
        const notification: Omit<GamificationNotification, 'id'> = {
          userId,
          type: 'POINTS_EARNED',
          title: `+${points} Points Earned!`,
          message: description,
          points,
          isRead: false,
          createdAt: Date.now(),
        };
        batch.set(notificationRef, notification);
      }

      await batch.commit();

      // Check for level up after batch commit (separate operation to avoid conflicts)
      if (points > 0) {
        this.checkLevelUpAsync(userId);
      }

      return true;
    } catch (error) {
      logger.error('Error awarding points:', error);
      return false;
    }
  }

  private async checkLevelUpAsync(userId: string): Promise<void> {
    try {
      const profile = await this.getUserLoyaltyProfile(userId);
      if (!profile) return;

      const newLevel = await this.calculateUserLevel(profile.totalPointsEarned);
      const leveledUp = newLevel.level > profile.level;

      if (leveledUp) {
        // Update level
        await adminFirestore
          .collection('userLoyaltyProfiles')
          .doc(userId)
          .update({
            level: newLevel.level,
            levelName: newLevel.name,
            nextLevelThreshold: newLevel.nextThreshold,
            updatedAt: Date.now(),
          });

        // Create level up notification
        const notificationRef = adminFirestore
          .collection('gamificationNotifications')
          .doc();
        const levelNotification: Omit<GamificationNotification, 'id'> = {
          userId,
          type: 'LEVEL_UP',
          title: `Level Up! You're now ${newLevel.name}!`,
          message: `Congratulations! You've reached level ${newLevel.level}.`,
          level: newLevel.level,
          isRead: false,
          createdAt: Date.now(),
        };
        await notificationRef.set(levelNotification);
      }
    } catch (error) {
      logger.error('Error checking level up:', error);
    }
  }

  async calculateUserLevel(totalPoints: number): Promise<{
    level: number;
    name: string;
    nextThreshold: number;
    benefits: string[];
  }> {
    const levels = [
      {
        level: 1,
        name: 'Bronze',
        minPoints: 0,
        nextThreshold: 1000,
        benefits: ['Basic rewards', 'Standard support'],
      },
      {
        level: 2,
        name: 'Silver',
        minPoints: 1000,
        nextThreshold: 2500,
        benefits: ['Enhanced rewards', 'Priority support'],
      },
      {
        level: 3,
        name: 'Gold',
        minPoints: 2500,
        nextThreshold: 5000,
        benefits: ['1 Free Game', 'Enhanced rewards', 'Priority support'],
      },
      {
        level: 4,
        name: 'Platinum',
        minPoints: 5000,
        nextThreshold: 10000,
        benefits: [
          '1 Free Game',
          'Premium features',
          'Enhanced rewards',
          'Priority support',
        ],
      },
      {
        level: 5,
        name: 'Diamond',
        minPoints: 10000,
        nextThreshold: 25000,
        benefits: [
          '2 Free Games',
          'VIP status',
          'Premium features',
          'Enhanced rewards',
          'Priority support',
        ],
      },
      {
        level: 6,
        name: 'Elite',
        minPoints: 25000,
        nextThreshold: 50000,
        benefits: [
          '2 Free Games',
          'VIP status',
          'Premium features',
          'Enhanced rewards',
          'Priority support',
        ],
      },
      {
        level: 7,
        name: 'Legend',
        minPoints: 50000,
        nextThreshold: Number.MAX_SAFE_INTEGER,
        benefits: [
          '2 Free Games',
          'VIP status',
          'Premium features',
          'Enhanced rewards',
          'Priority support',
          'Exclusive access',
        ],
      },
    ];

    for (let i = levels.length - 1; i >= 0; i--) {
      if (totalPoints >= levels[i].minPoints) {
        return levels[i];
      }
    }

    return levels[0]; // Default to Bronze
  }

  // Daily Streak Management
  async updateDailyStreak(
    userId: string
  ): Promise<{ streakUpdated: boolean; pointsAwarded: number }> {
    try {
      const streakRef = adminFirestore.collection('dailyStreaks').doc(userId);
      const streakDoc = await streakRef.get();

      const today = new Date().toDateString();
      const yesterday = new Date(
        Date.now() - 24 * 60 * 60 * 1000
      ).toDateString();

      let streak: DailyStreak;
      let pointsAwarded = 0;

      if (!streakDoc.exists) {
        // Create new streak
        streak = {
          id: userId,
          userId,
          currentStreak: 1,
          longestStreak: 1,
          lastLoginDate: Date.now(),
          streakBonuses: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        pointsAwarded = await this.awardStreakBonus(userId, 1);
      } else {
        streak = { id: streakDoc.id, ...streakDoc.data() } as DailyStreak;
        const lastLoginDay = new Date(streak.lastLoginDate).toDateString();

        if (lastLoginDay === today) {
          // Already logged in today
          return { streakUpdated: false, pointsAwarded: 0 };
        }

        if (lastLoginDay === yesterday) {
          // Consecutive day - increase streak
          streak.currentStreak += 1;
          streak.longestStreak = Math.max(
            streak.longestStreak,
            streak.currentStreak
          );
          pointsAwarded = await this.awardStreakBonus(
            userId,
            streak.currentStreak
          );
        } else {
          // Streak broken - reset
          streak.currentStreak = 1;
        }

        streak.lastLoginDate = Date.now();
        streak.updatedAt = Date.now();
      }

      await streakRef.set(streak);

      // Award daily login points
      if (pointsAwarded > 0) {
        await this.awardPoints(
          userId,
          pointsAwarded,
          'EARNED_DAILY_LOGIN',
          `Daily login streak: ${streak.currentStreak} days`,
          undefined,
          'DAILY_LOGIN'
        );
      }

      return { streakUpdated: true, pointsAwarded };
    } catch (error) {
      logger.error('Error updating daily streak:', error);
      return { streakUpdated: false, pointsAwarded: 0 };
    }
  }

  private async awardStreakBonus(
    userId: string,
    streakDays: number
  ): Promise<number> {
    // Bonus points for consecutive days (adjusted for XAF currency)
    const bonusPoints = Math.min(streakDays * 5, 50); // Cap at 50 points

    // Special milestones
    if (streakDays === 7) return 75; // Weekly bonus
    if (streakDays === 30) return 250; // Monthly bonus
    if (streakDays === 100) return 500; // 100-day milestone

    return bonusPoints;
  }

  // Referral System
  async generateReferralCode(userId: string): Promise<string> {
    // Check daily limit (10 codes per day)
    const today = new Date().toDateString();
    const dailyCodesRef = adminFirestore
      .collection('referralCodeGeneration')
      .doc(`${userId}_${today}`);

    const dailyCodesDoc = await dailyCodesRef.get();
    const dailyCount = dailyCodesDoc.exists
      ? dailyCodesDoc.data()?.count || 0
      : 0;

    if (dailyCount >= 10) {
      throw new Error('Daily referral code limit reached (10 codes per day)');
    }

    const code = `REF${userId.slice(-6).toUpperCase()}${Date.now().toString().slice(-4)}`;

    // Check if user already has a referral profile
    const profileRef = adminFirestore
      .collection('userReferralProfiles')
      .doc(userId);
    const profileDoc = await profileRef.get();

    if (!profileDoc.exists) {
      const profile: Omit<UserReferralProfile, 'id'> = {
        userId,
        personalReferralCode: code,
        totalReferrals: 0,
        successfulReferrals: 0,
        pendingReferrals: 0,
        totalRewardsEarned: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      await profileRef.set(profile);
    }

    // Update daily count
    await dailyCodesRef.set(
      {
        userId,
        date: today,
        count: dailyCount + 1,
        lastGenerated: Date.now(),
      },
      { merge: true }
    );

    return code;
  }

  async processReferral(
    referralCode: string,
    newUserId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. ANTI-FRAUD VALIDATION: Prevents abuse from same IP, duplicate devices, etc.
      if (ipAddress && userAgent) {
        const validation = await antiFraudService.validateReferralAttempt(
          newUserId,
          ipAddress,
          userAgent
        );

        if (!validation.allowed) {
          logger.warn('Referral attempt blocked by anti-fraud:', {
            userId: newUserId,
            reason: validation.reason,
            ipAddress,
          });

          // Track failed attempt
          await antiFraudService.trackReferralAttempt(
            newUserId,
            referralCode,
            ipAddress,
            userAgent,
            false
          );

          return {
            success: false,
            error:
              validation.reason ||
              'Referral attempt blocked by security system',
          };
        }
      }

      // Find the referrer by referral code
      const referralProfilesSnapshot = await adminFirestore
        .collection('userReferralProfiles')
        .where('personalReferralCode', '==', referralCode)
        .limit(1)
        .get();

      if (referralProfilesSnapshot.empty) {
        // Track failed attempt
        if (ipAddress && userAgent) {
          await antiFraudService.trackReferralAttempt(
            newUserId,
            referralCode,
            ipAddress,
            userAgent,
            false
          );
        }
        return { success: false, error: 'Invalid referral code' };
      }

      const referrerProfileDoc = referralProfilesSnapshot.docs[0];
      const referrerProfile = referrerProfileDoc.data() as UserReferralProfile;
      const referrerId = referrerProfile.userId;

      // 2. CHECK LIFETIME LIMIT: Maximum successful referrals per referrer
      if (
        referrerProfile.successfulReferrals >=
        REFERRAL_LIMITS.MAX_SUCCESSFUL_REFERRALS_LIFETIME
      ) {
        logger.warn('Referrer has reached maximum lifetime referrals', {
          referrerId,
          successfulReferrals: referrerProfile.successfulReferrals,
          limit: REFERRAL_LIMITS.MAX_SUCCESSFUL_REFERRALS_LIFETIME,
        });

        // Create notification for referrer about lifetime limit
        const lifetimeLimitNotificationRef = adminFirestore
          .collection('gamificationNotifications')
          .doc();
        const lifetimeLimitNotification: Omit<GamificationNotification, 'id'> =
          {
            userId: referrerId,
            type: 'REFERRAL_REWARD', // Using REFERRAL_REWARD as closest matching type
            title: 'Referral Limit Reached',
            message: `You've reached your maximum lifetime referral limit (${REFERRAL_LIMITS.MAX_SUCCESSFUL_REFERRALS_LIFETIME} successful referrals). Thank you for your amazing referrals!`,
            isRead: false,
            createdAt: Date.now(),
          };
        await lifetimeLimitNotificationRef.set(lifetimeLimitNotification);

        if (ipAddress && userAgent) {
          await antiFraudService.trackReferralAttempt(
            newUserId,
            referralCode,
            ipAddress,
            userAgent,
            false
          );
        }

        return {
          success: false,
          error: `Maximum referral limit reached (${REFERRAL_LIMITS.MAX_SUCCESSFUL_REFERRALS_LIFETIME} successful referrals). Thank you for your referrals!`,
        };
      }

      // 3. CHECK MONTHLY LIMIT: Maximum referrals per month per referrer
      // Use atomic counter instead of COUNT query for better performance
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const monthlyCount = await this.getMonthlyReferralCounter(
        referrerId,
        year,
        month
      );

      if (monthlyCount >= REFERRAL_LIMITS.MAX_REFERRALS_PER_MONTH) {
        logger.warn('Monthly referral limit reached', {
          referrerId,
          monthlyCount,
          limit: REFERRAL_LIMITS.MAX_REFERRALS_PER_MONTH,
        });

        // Create notification for referrer about monthly limit
        const monthlyLimitNotificationRef = adminFirestore
          .collection('gamificationNotifications')
          .doc();
        const monthlyLimitNotification: Omit<GamificationNotification, 'id'> = {
          userId: referrerId,
          type: 'REFERRAL_REWARD', // Using REFERRAL_REWARD as closest matching type
          title: 'Monthly Referral Limit Reached',
          message: `You've reached your monthly referral limit (${REFERRAL_LIMITS.MAX_REFERRALS_PER_MONTH} referrals this month). Your limits will reset on the 1st of next month. Keep sharing!`,
          isRead: false,
          createdAt: Date.now(),
        };
        await monthlyLimitNotificationRef.set(monthlyLimitNotification);

        if (ipAddress && userAgent) {
          await antiFraudService.trackReferralAttempt(
            newUserId,
            referralCode,
            ipAddress,
            userAgent,
            false
          );
        }

        return {
          success: false,
          error: `Monthly referral limit reached (${REFERRAL_LIMITS.MAX_REFERRALS_PER_MONTH} referrals per month). Limits reset next month.`,
        };
      }

      // Check if this user was already referred
      const existingReferralSnapshot = await adminFirestore
        .collection('referrals')
        .where('refereeId', '==', newUserId)
        .limit(1)
        .get();

      if (!existingReferralSnapshot.empty) {
        // Track failed attempt
        if (ipAddress && userAgent) {
          await antiFraudService.trackReferralAttempt(
            newUserId,
            referralCode,
            ipAddress,
            userAgent,
            false
          );
        }
        return {
          success: false,
          error: 'You have already used a referral code',
        };
      }

      // Validate referrer is active (has played games recently)
      const referrerLoyaltyProfile =
        await this.getUserLoyaltyProfile(referrerId);
      if (
        !referrerLoyaltyProfile ||
        referrerLoyaltyProfile.lifetimeGamesPlayed === 0
      ) {
        logger.warn('Referral attempt from inactive user:', {
          referrerId,
          referralCode,
        });

        // Track failed attempt
        if (ipAddress && userAgent) {
          await antiFraudService.trackReferralAttempt(
            newUserId,
            referralCode,
            ipAddress,
            userAgent,
            false
          );
        }

        return {
          success: false,
          error: 'Referrer must be an active user (has played games)',
        };
      }

      // Create referral record with 7-day expiration
      const referralRef = adminFirestore.collection('referrals').doc();
      const referral: Omit<Referral, 'id'> = {
        referrerId,
        refereeId: newUserId,
        referralCode,
        status: 'PENDING',
        rewardClaimed: false,
        refereeGamesPlayed: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days from now
      };

      await referralRef.set(referral);

      // Update referrer's profile
      await adminFirestore
        .collection('userReferralProfiles')
        .doc(referrerId)
        .update({
          totalReferrals: FieldValue.increment(1),
          pendingReferrals: FieldValue.increment(1),
          lastReferralAt: Date.now(),
          updatedAt: Date.now(),
        });

      // Increment monthly referral counter (atomic, much faster than COUNT query)
      await this.incrementMonthlyReferralCounter(referrerId);

      // Check if approaching limits and create proactive warning notifications
      const newMonthlyCount = monthlyCount + 1;
      const newLifetimeCount = referrerProfile.successfulReferrals + 1;

      // Warn if approaching monthly limit (80% threshold)
      if (
        newMonthlyCount >= REFERRAL_LIMITS.MAX_REFERRALS_PER_MONTH * 0.8 &&
        newMonthlyCount < REFERRAL_LIMITS.MAX_REFERRALS_PER_MONTH
      ) {
        const warningNotificationRef = adminFirestore
          .collection('gamificationNotifications')
          .doc();
        const warningNotification: Omit<GamificationNotification, 'id'> = {
          userId: referrerId,
          type: 'REFERRAL_REWARD',
          title: 'Approaching Monthly Referral Limit',
          message: `You're close to your monthly limit! You have ${REFERRAL_LIMITS.MAX_REFERRALS_PER_MONTH - newMonthlyCount} referrals remaining this month.`,
          isRead: false,
          createdAt: Date.now(),
        };
        await warningNotificationRef.set(warningNotification);
      }

      // Warn if approaching lifetime limit (80% threshold)
      if (
        newLifetimeCount >=
          REFERRAL_LIMITS.MAX_SUCCESSFUL_REFERRALS_LIFETIME * 0.8 &&
        newLifetimeCount < REFERRAL_LIMITS.MAX_SUCCESSFUL_REFERRALS_LIFETIME
      ) {
        const warningNotificationRef = adminFirestore
          .collection('gamificationNotifications')
          .doc();
        const warningNotification: Omit<GamificationNotification, 'id'> = {
          userId: referrerId,
          type: 'REFERRAL_REWARD',
          title: 'Approaching Lifetime Referral Limit',
          message: `You're close to your lifetime limit! You have ${REFERRAL_LIMITS.MAX_SUCCESSFUL_REFERRALS_LIFETIME - newLifetimeCount} successful referrals remaining.`,
          isRead: false,
          createdAt: Date.now(),
        };
        await warningNotificationRef.set(warningNotification);
      }

      // Award initial referral points to referrer (signup bonus)
      await this.awardPoints(
        referrerId,
        100,
        'EARNED_REFERRAL',
        'Friend signed up with your referral code',
        referralRef.id,
        'REFERRAL'
      );

      // Track successful attempt
      if (ipAddress && userAgent) {
        await antiFraudService.trackReferralAttempt(
          newUserId,
          referralCode,
          ipAddress,
          userAgent,
          true
        );
      }

      logger.info('Referral processed successfully', {
        referrerId,
        refereeId: newUserId,
        referralCode,
        referrerSuccessfulReferrals: referrerProfile.successfulReferrals + 1,
        monthlyReferrals: newMonthlyCount,
      });

      return { success: true };
    } catch (error) {
      logger.error('Error processing referral:', error);

      // Track failed attempt on error
      if (ipAddress && userAgent) {
        try {
          await antiFraudService.trackReferralAttempt(
            newUserId,
            referralCode,
            ipAddress,
            userAgent,
            false
          );
        } catch (trackError) {
          logger.error('Error tracking failed referral attempt:', trackError);
        }
      }

      return {
        success: false,
        error:
          'An error occurred while processing the referral. Please try again.',
      };
    }
  }

  async updateReferralProgress(userId: string): Promise<void> {
    try {
      // Get fresh loyalty profile to get accurate game count
      const loyaltyProfile = await this.getUserLoyaltyProfile(userId);
      if (!loyaltyProfile) return;

      const gamesPlayed = loyaltyProfile.lifetimeGamesPlayed;

      // Find referral record where this user is the referee
      const referralSnapshot = await adminFirestore
        .collection('referrals')
        .where('refereeId', '==', userId)
        .where('status', '==', 'PENDING')
        .limit(1)
        .get();

      if (referralSnapshot.empty) return;

      const referralDoc = referralSnapshot.docs[0];
      const referral = {
        id: referralDoc.id,
        ...referralDoc.data(),
      } as Referral;

      // Update games played using atomic increment to avoid race conditions
      const currentGamesPlayed = referral.refereeGamesPlayed || 0;
      if (gamesPlayed > currentGamesPlayed) {
        await referralDoc.ref.update({
          refereeGamesPlayed: gamesPlayed,
          updatedAt: Date.now(),
        });

        // Check if referral should be completed (referee played 3+ games)
        if (gamesPlayed >= 3 && referral.status === 'PENDING') {
          await this.completeReferral(referral.id);
        }
      }
    } catch (error) {
      logger.error('Error updating referral progress:', error);
    }
  }

  private async completeReferral(referralId: string): Promise<void> {
    try {
      const referralRef = adminFirestore
        .collection('referrals')
        .doc(referralId);
      const referralDoc = await referralRef.get();

      if (!referralDoc.exists) return;

      const referral = {
        id: referralDoc.id,
        ...referralDoc.data(),
      } as Referral;

      // Mark referral as completed
      await referralRef.update({
        status: 'COMPLETED',
        completedAt: Date.now(),
        updatedAt: Date.now(),
      });

      // Update referrer's profile
      await adminFirestore
        .collection('userReferralProfiles')
        .doc(referral.referrerId)
        .update({
          successfulReferrals: FieldValue.increment(1),
          pendingReferrals: FieldValue.increment(-1),
          totalRewardsEarned: FieldValue.increment(150),
          updatedAt: Date.now(),
        });

      // Award completion bonus to referrer
      await this.awardPoints(
        referral.referrerId,
        150,
        'EARNED_REFERRAL',
        'Referral completed! Your friend played 3+ games',
        referralId,
        'REFERRAL'
      );

      // Award bonus to referee as well
      await this.awardPoints(
        referral.refereeId,
        75,
        'EARNED_REFERRAL',
        'Welcome bonus for being referred!',
        referralId,
        'REFERRAL'
      );

      // Generate discount coupon for referrer (reward for successful referral)
      // Get the last game the referee played to determine the shop
      try {
        const { discountCouponService } = await import(
          '@/lib/services/discountCouponService'
        );

        // Get referee's last played game to determine shop
        const refereeTicketsSnapshot = await adminFirestore
          .collection('tickets')
          .where('userId', '==', referral.refereeId)
          .orderBy('createdAt', 'desc')
          .limit(1)
          .get();

        let shopId = 'default-shop';
        let shopName = 'Game Shop';
        let gameId = 'referral-reward';
        let gameTitle = 'Referral Reward';

        if (!refereeTicketsSnapshot.empty) {
          const lastTicket = refereeTicketsSnapshot.docs[0].data();
          if (lastTicket.gameId) {
            gameId = lastTicket.gameId;
            // Get game data to extract shop info
            const gameDoc = await adminFirestore
              .collection('games')
              .doc(lastTicket.gameId)
              .get();

            if (gameDoc.exists) {
              const gameData = gameDoc.data();
              shopId =
                gameData?.shop?.id || gameData?.createdBy || 'default-shop';
              shopName = gameData?.shop?.name || 'Game Shop';
              gameTitle = gameData?.title || 'Referral Reward';
            }
          }
        }

        // Generate coupon for referrer as reward for successful referral
        await discountCouponService.generateGameCoupon(
          referral.referrerId,
          gameId,
          shopId,
          shopName,
          `Referral Reward: ${gameTitle}`
        );

        logger.info('Referral completion coupon generated for referrer:', {
          referralId: referral.id,
          referrerId: referral.referrerId,
          refereeId: referral.refereeId,
          shopId,
          shopName,
        });
      } catch (couponError) {
        // Log but don't fail referral completion if coupon generation fails
        logger.error('Failed to generate referral completion coupon:', {
          referralId: referral.id,
          referrerId: referral.referrerId,
          error:
            couponError instanceof Error
              ? couponError.message
              : 'Unknown error',
        });
      }
    } catch (error) {
      logger.error('Error completing referral:', error);
    }
  }

  // Badge System
  async checkAndAwardBadges(userId: string): Promise<UserBadge[]> {
    try {
      const loyaltyProfile = await this.getUserLoyaltyProfile(userId);
      if (!loyaltyProfile) return [];

      // Get all active badges
      const badgesSnapshot = await adminFirestore
        .collection('badges')
        .where('isActive', '==', true)
        .get();

      const badges = badgesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Badge[];

      // Get user's current badges
      const userBadgesSnapshot = await adminFirestore
        .collection('userBadges')
        .where('userId', '==', userId)
        .get();

      const earnedBadgeIds = new Set(
        userBadgesSnapshot.docs.map(doc => doc.data().badgeId)
      );

      const newBadges: UserBadge[] = [];

      for (const badge of badges) {
        if (earnedBadgeIds.has(badge.id)) continue; // Already earned

        let qualified = false;

        // Check requirements
        if (
          badge.requirements.gamesPlayed &&
          loyaltyProfile.lifetimeGamesPlayed >= badge.requirements.gamesPlayed
        ) {
          qualified = true;
        }

        if (
          badge.requirements.totalSpent &&
          loyaltyProfile.totalPointsEarned >= badge.requirements.totalSpent
        ) {
          qualified = true;
        }

        if (badge.requirements.referrals) {
          const referralProfile = await this.getUserReferralProfile(userId);
          if (
            referralProfile &&
            referralProfile.successfulReferrals >= badge.requirements.referrals
          ) {
            qualified = true;
          }
        }

        if (badge.requirements.consecutiveDays) {
          const streak = await this.getUserDailyStreak(userId);
          if (
            streak &&
            streak.longestStreak >= badge.requirements.consecutiveDays
          ) {
            qualified = true;
          }
        }

        if (qualified) {
          // Award badge
          const userBadgeRef = adminFirestore.collection('userBadges').doc();
          const userBadge: Omit<UserBadge, 'id'> = {
            userId,
            badgeId: badge.id,
            earnedAt: Date.now(),
          };

          await userBadgeRef.set(userBadge);

          // Award points for earning badge
          await this.awardPoints(
            userId,
            badge.rewardPoints,
            'EARNED_PURCHASE', // Using existing type
            `Badge earned: ${badge.name}`,
            badge.id
          );

          // Create notification
          const notificationRef = adminFirestore
            .collection('gamificationNotifications')
            .doc();
          const notification: Omit<GamificationNotification, 'id'> = {
            userId,
            type: 'BADGE_EARNED',
            title: `Badge Earned: ${badge.name}!`,
            message: badge.description,
            badgeId: badge.id,
            points: badge.rewardPoints,
            isRead: false,
            createdAt: Date.now(),
          };
          await notificationRef.set(notification);

          newBadges.push({ id: userBadgeRef.id, ...userBadge });
        }
      }

      return newBadges;
    } catch (error) {
      logger.error('Error checking and awarding badges:', error);
      return [];
    }
  }

  // Helper methods
  async getUserReferralProfile(
    userId: string
  ): Promise<UserReferralProfile | null> {
    try {
      const doc = await adminFirestore
        .collection('userReferralProfiles')
        .doc(userId)
        .get();

      return doc.exists
        ? ({ id: doc.id, ...doc.data() } as unknown as UserReferralProfile)
        : null;
    } catch (error) {
      logger.error('Error fetching user referral profile:', error);
      return null;
    }
  }

  // Get or create monthly referral counter (atomic counter for performance)
  private async getMonthlyReferralCounter(
    userId: string,
    year: number,
    month: number
  ): Promise<number> {
    try {
      const counterId = `${userId}_${year}_${month}`;
      const counterRef = adminFirestore
        .collection('monthlyReferralCounters')
        .doc(counterId);

      const counterDoc = await counterRef.get();

      if (!counterDoc.exists) {
        // Initialize counter if it doesn't exist
        await counterRef.set({
          userId,
          year,
          month,
          count: 0,
          updatedAt: Date.now(),
        });
        return 0;
      }

      return counterDoc.data()?.count || 0;
    } catch (error) {
      logger.error('Error fetching monthly referral counter:', error);
      // Fallback to query if counter fails
      return this.getMonthlyReferralCountFallback(userId, year, month);
    }
  }

  // Fallback method: query referrals if counter doesn't exist (for migration)
  private async getMonthlyReferralCountFallback(
    userId: string,
    year: number,
    month: number
  ): Promise<number> {
    try {
      const startOfMonth = new Date(year, month, 1).getTime();
      const endOfMonth = new Date(
        year,
        month + 1,
        0,
        23,
        59,
        59,
        999
      ).getTime();

      const snapshot = await adminFirestore
        .collection('referrals')
        .where('referrerId', '==', userId)
        .where('createdAt', '>=', startOfMonth)
        .where('createdAt', '<=', endOfMonth)
        .get();

      return snapshot.size;
    } catch (error) {
      logger.error('Error in monthly referral count fallback:', error);
      return 0;
    }
  }

  // Increment monthly referral counter (atomic operation)
  async incrementMonthlyReferralCounter(userId: string): Promise<void> {
    try {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const counterId = `${userId}_${year}_${month}`;
      const counterRef = adminFirestore
        .collection('monthlyReferralCounters')
        .doc(counterId);

      await counterRef.set(
        {
          userId,
          year,
          month,
          count: FieldValue.increment(1),
          updatedAt: Date.now(),
        },
        { merge: true }
      );
    } catch (error) {
      logger.error('Error incrementing monthly referral counter:', error);
    }
  }

  // Get monthly referral statistics for a user
  async getMonthlyReferralStats(userId: string): Promise<{
    monthlyCount: number;
    monthlyLimit: number;
    lifetimeCount: number;
    lifetimeLimit: number;
    isApproachingMonthlyLimit: boolean;
    isApproachingLifetimeLimit: boolean;
  }> {
    try {
      const referralProfile = await this.getUserReferralProfile(userId);
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();

      // Use atomic counter instead of COUNT query (much faster)
      const monthlyCount = await this.getMonthlyReferralCounter(
        userId,
        year,
        month
      );
      const lifetimeCount = referralProfile?.successfulReferrals || 0;
      const monthlyLimit = REFERRAL_LIMITS.MAX_REFERRALS_PER_MONTH;
      const lifetimeLimit = REFERRAL_LIMITS.MAX_SUCCESSFUL_REFERRALS_LIFETIME;

      // Check if approaching limits (80% threshold)
      const isApproachingMonthlyLimit = monthlyCount >= monthlyLimit * 0.8;
      const isApproachingLifetimeLimit = lifetimeCount >= lifetimeLimit * 0.8;

      return {
        monthlyCount,
        monthlyLimit,
        lifetimeCount,
        lifetimeLimit,
        isApproachingMonthlyLimit,
        isApproachingLifetimeLimit,
      };
    } catch (error) {
      logger.error('Error fetching monthly referral stats:', error);
      return {
        monthlyCount: 0,
        monthlyLimit: REFERRAL_LIMITS.MAX_REFERRALS_PER_MONTH,
        lifetimeCount: 0,
        lifetimeLimit: REFERRAL_LIMITS.MAX_SUCCESSFUL_REFERRALS_LIFETIME,
        isApproachingMonthlyLimit: false,
        isApproachingLifetimeLimit: false,
      };
    }
  }

  async getUserDailyStreak(userId: string): Promise<DailyStreak | null> {
    try {
      const doc = await adminFirestore
        .collection('dailyStreaks')
        .doc(userId)
        .get();

      return doc.exists
        ? ({ id: doc.id, ...doc.data() } as unknown as DailyStreak)
        : null;
    } catch (error) {
      logger.error('Error fetching user daily streak:', error);
      return null;
    }
  }

  async getUserNotifications(
    userId: string,
    limit = 20,
    cursor?: string // Document ID to start after (cursor-based pagination)
  ): Promise<{
    notifications: GamificationNotification[];
    nextCursor?: string;
    hasMore: boolean;
  }> {
    try {
      let query = adminFirestore
        .collection('gamificationNotifications')
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .limit(limit + 1); // Fetch one extra to check if there's more

      // If cursor provided, start after that document
      if (cursor) {
        const cursorDoc = await adminFirestore
          .collection('gamificationNotifications')
          .doc(cursor)
          .get();
        if (cursorDoc.exists) {
          query = query.startAfter(cursorDoc);
        }
      }

      const snapshot = await query.get();
      const docs = snapshot.docs;
      const hasMore = docs.length > limit;
      const notifications = (hasMore ? docs.slice(0, limit) : docs).map(
        doc => ({
          id: doc.id,
          ...doc.data(),
        })
      ) as GamificationNotification[];

      return {
        notifications,
        nextCursor: hasMore
          ? notifications[notifications.length - 1].id
          : undefined,
        hasMore,
      };
    } catch (error) {
      logger.error('Error fetching user notifications:', error);
      return {
        notifications: [],
        hasMore: false,
      };
    }
  }

  async markNotificationAsRead(notificationId: string): Promise<boolean> {
    try {
      await adminFirestore
        .collection('gamificationNotifications')
        .doc(notificationId)
        .update({
          isRead: true,
          readAt: Date.now(),
        });
      return true;
    } catch (error) {
      logger.error('Error marking notification as read:', error);
      return false;
    }
  }

  // Bulk mark notifications as read (performance optimization)
  async markNotificationsAsRead(
    notificationIds: string[]
  ): Promise<{ success: number; failed: number }> {
    try {
      if (notificationIds.length === 0) {
        return { success: 0, failed: 0 };
      }

      // Use batch writes for better performance (Firestore limit: 500 per batch)
      const batchSize = 500;
      const batches: string[][] = [];

      for (let i = 0; i < notificationIds.length; i += batchSize) {
        batches.push(notificationIds.slice(i, i + batchSize));
      }

      let successCount = 0;
      let failedCount = 0;

      for (const batch of batches) {
        const firestoreBatch = adminFirestore.batch();

        for (const notificationId of batch) {
          const notificationRef = adminFirestore
            .collection('gamificationNotifications')
            .doc(notificationId);
          firestoreBatch.update(notificationRef, {
            isRead: true,
            readAt: Date.now(),
          });
        }

        try {
          await firestoreBatch.commit();
          successCount += batch.length;
        } catch (error) {
          logger.error('Error in batch mark as read:', error);
          failedCount += batch.length;
        }
      }

      return { success: successCount, failed: failedCount };
    } catch (error) {
      logger.error('Error in bulk mark notifications as read:', error);
      return { success: 0, failed: notificationIds.length };
    }
  }

  async getUserPointTransactions(
    userId: string,
    limit = 50
  ): Promise<LoyaltyPointTransaction[]> {
    try {
      const snapshot = await adminFirestore
        .collection('loyaltyPointTransactions')
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as LoyaltyPointTransaction[];
    } catch (error) {
      logger.error('Error fetching user point transactions:', error);
      return [];
    }
  }

  async updateLoyaltyProfile(
    userId: string,
    updates: Partial<UserLoyaltyProfile>
  ): Promise<boolean> {
    try {
      await adminFirestore
        .collection('userLoyaltyProfiles')
        .doc(userId)
        .update({
          ...updates,
          updatedAt: Date.now(),
        });
      return true;
    } catch (error) {
      logger.error('Error updating loyalty profile:', error);
      return false;
    }
  }

  // Cleanup expired points (1 year expiration)
  async cleanupExpiredPoints(): Promise<{ expired: number; errors: number }> {
    try {
      const now = Date.now();
      // Get all transactions with expired points (expiresAt exists and is in the past)
      const expiredTransactions = await adminFirestore
        .collection('loyaltyPointTransactions')
        .where('points', '>', 0) // Only earned points can expire
        .where('expiresAt', '<', now)
        .limit(1000) // Process in batches
        .get();

      if (expiredTransactions.empty) {
        logger.info('No expired points found for cleanup');
        return { expired: 0, errors: 0 };
      }

      const batch = adminFirestore.batch();
      let expired = 0;
      let errors = 0;
      const userPointsMap = new Map<string, number>();

      for (const doc of expiredTransactions.docs) {
        try {
          const transaction = doc.data();
          const userId = transaction.userId;
          const points = transaction.points || 0;
          const alreadyExpired = transaction.expired === true;

          // Skip if already processed
          if (alreadyExpired || points <= 0 || !userId) {
            continue;
          }

          // Track points to deduct per user
          const currentTotal = userPointsMap.get(userId) || 0;
          userPointsMap.set(userId, currentTotal + points);

          // Mark transaction as expired
          batch.update(doc.ref, {
            expired: true,
            expiredAt: now,
            updatedAt: now,
          });
          expired++;
        } catch (error) {
          logger.error('Error processing expired transaction:', error);
          errors++;
        }
      }

      // Deduct expired points from user balances
      for (const [userId, pointsToDeduct] of userPointsMap.entries()) {
        try {
          const profileRef = adminFirestore
            .collection('userLoyaltyProfiles')
            .doc(userId);

          batch.update(profileRef, {
            currentBalance: FieldValue.increment(-pointsToDeduct),
            totalPointsSpent: FieldValue.increment(pointsToDeduct),
            updatedAt: Date.now(),
          });

          // Create expiration notification
          const notificationRef = adminFirestore
            .collection('gamificationNotifications')
            .doc();
          const notification: Omit<GamificationNotification, 'id'> = {
            userId,
            type: 'POINTS_EARNED',
            title: `⚠️ ${pointsToDeduct} Points Expired`,
            message: `${pointsToDeduct} points have expired and been removed from your balance.`,
            points: -pointsToDeduct,
            isRead: false,
            createdAt: Date.now(),
          };
          batch.set(notificationRef, notification);
        } catch (error) {
          logger.error(
            `Error updating user ${userId} for expired points:`,
            error
          );
          errors++;
        }
      }

      await batch.commit();

      logger.info('Expired points cleanup completed', {
        expired,
        errors,
        usersAffected: userPointsMap.size,
      });

      return { expired, errors };
    } catch (error) {
      logger.error('Error during expired points cleanup:', error);
      return { expired: 0, errors: 1 };
    }
  }

  // Cleanup expired referrals (7 days)
  async cleanupExpiredReferrals(): Promise<{
    deleted: number;
    errors: number;
  }> {
    try {
      const now = Date.now();
      const expiredReferrals = await adminFirestore
        .collection('referrals')
        .where('expiresAt', '<', now)
        .where('status', '==', 'PENDING')
        .limit(1000) // Process in batches
        .get();

      if (expiredReferrals.empty) {
        logger.info('No expired referrals found for cleanup');
        return { deleted: 0, errors: 0 };
      }

      const batch = adminFirestore.batch();
      let deleted = 0;
      let errors = 0;

      for (const doc of expiredReferrals.docs) {
        try {
          const referral = doc.data();

          // Update referrer's profile to decrease pending referrals
          const referrerProfileRef = adminFirestore
            .collection('userReferralProfiles')
            .doc(referral.referrerId);

          batch.update(referrerProfileRef, {
            pendingReferrals: FieldValue.increment(-1),
            updatedAt: Date.now(),
          });

          // Delete the expired referral
          batch.delete(doc.ref);
          deleted++;

          logger.info('Expired referral deleted', {
            referralId: doc.id,
            referrerId: referral.referrerId,
            refereeId: referral.refereeId,
            expiredAt: new Date(referral.expiresAt).toISOString(),
          });
          // TODO: notify users concerned
        } catch (error) {
          logger.error('Error processing expired referral:', error);
          errors++;
        }
      }

      await batch.commit();

      logger.info('Expired referrals cleanup completed', {
        deleted,
        errors,
        totalProcessed: expiredReferrals.size,
      });

      return { deleted, errors };
    } catch (error) {
      logger.error('Error during expired referrals cleanup:', error);
      return { deleted: 0, errors: 1 };
    }
  }

  // Check and process expired referrals (called during referral validation)
  async checkExpiredReferrals(): Promise<void> {
    try {
      const now = Date.now();
      const expiredReferrals = await adminFirestore
        .collection('referrals')
        .where('expiresAt', '<', now)
        .where('status', '==', 'PENDING')
        .limit(100)
        .get();

      if (expiredReferrals.empty) return;

      const batch = adminFirestore.batch();

      for (const doc of expiredReferrals.docs) {
        const referral = doc.data();

        // Mark as expired
        batch.update(doc.ref, {
          status: 'EXPIRED',
          expiredAt: now,
          updatedAt: now,
        });

        // Update referrer's profile
        const referrerProfileRef = adminFirestore
          .collection('userReferralProfiles')
          .doc(referral.referrerId);

        batch.update(referrerProfileRef, {
          pendingReferrals: FieldValue.increment(-1),
          updatedAt: Date.now(),
        });
      }

      await batch.commit();

      logger.info('Expired referrals processed', {
        count: expiredReferrals.size,
      });
    } catch (error) {
      logger.error('Error checking expired referrals:', error);
    }
  }
}

export const gamificationService = new GamificationService();
