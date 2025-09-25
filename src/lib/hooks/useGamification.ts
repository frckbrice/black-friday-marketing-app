import { useGamificationMutations } from '@/components/features/gamification/api';
import { useAuth } from '@/lib/contexts/AuthContext';
import { clientGamificationService } from '@/lib/services/clientGamificationService';
import { useCallback, useEffect } from 'react';

interface UseGamificationOptions {
  enableAutoStreak?: boolean;
  enableAutoBadgeCheck?: boolean;
}

export const useGamification = (options: UseGamificationOptions = {}) => {
  const { enableAutoStreak = true, enableAutoBadgeCheck = true } = options;
  const { user } = useAuth();
  const { updateStreak, checkBadges } = useGamificationMutations(user?.id);

  // Auto-update daily streak on user activity (with rate limiting)
  useEffect(() => {
    if (user?.id && enableAutoStreak && !updateStreak.isPending) {
      // Only update once per day to prevent excessive calls
      const lastUpdate = localStorage.getItem(`streak_update_${user.id}`);
      const today = new Date().toDateString();
      
      if (lastUpdate !== today) {
        updateStreak.mutate();
        localStorage.setItem(`streak_update_${user.id}`, today);
      }
    }
  }, [user?.id, enableAutoStreak, updateStreak]);

  // Award points for game play
  const awardGamePlayPoints = useCallback(
    async (gameId: string, isWin: boolean = false) => {
      if (!user?.id) return;

      try {
        const basePoints = isWin ? 25 : 10; // Winners get more points (adjusted for XAF)
        await clientGamificationService.awardPoints(
          user.id,
          basePoints,
          `Game played: ${isWin ? 'Won' : 'Played'}`,
          gameId,
          'GAME'
        );

        // Update referral progress
        const loyaltyProfile = await clientGamificationService.getUserLoyaltyProfile(
          user.id
        );
        if (loyaltyProfile) {
          await clientGamificationService.updateReferralProgress(
            user.id,
            loyaltyProfile.lifetimeGamesPlayed + 1
          );
        }

        // Check for new badges after game play
        if (enableAutoBadgeCheck && !checkBadges.isPending) {
          checkBadges.mutate();
        }
      } catch (error) {
        console.error('Error awarding game play points:', error);
      }
    },
    [user?.id, enableAutoBadgeCheck, checkBadges]
  );

  // Award points for purchases/orders
  const awardPurchasePoints = useCallback(
    async (orderId: string, amount: number) => {
      if (!user?.id) return;

      try {
        // 1 point per 100 XAF spent (since XAF has lower value than USD)
        const points = Math.floor(amount / 100);
        await clientGamificationService.awardPoints(
          user.id,
          points,
          `Purchase reward: ${amount} XAF`,
          orderId,
          'ORDER'
        );

        // Check for new badges after purchase
        if (enableAutoBadgeCheck && !checkBadges.isPending) {
          checkBadges.mutate();
        }
      } catch (error) {
        console.error('Error awarding purchase points:', error);
      }
    },
    [user?.id, enableAutoBadgeCheck, checkBadges]
  );

  // Manual badge check trigger
  const triggerBadgeCheck = useCallback(() => {
    if (user?.id && !checkBadges.isPending) {
      checkBadges.mutate();
    }
  }, [user?.id, checkBadges]);

  // Manual streak update
  const triggerStreakUpdate = useCallback(() => {
    if (user?.id && !updateStreak.isPending) {
      updateStreak.mutate();
    }
  }, [user?.id, updateStreak]);

  return {
    awardGamePlayPoints,
    awardPurchasePoints,
    triggerBadgeCheck,
    triggerStreakUpdate,
    isUpdatingStreak: updateStreak.isPending,
    isCheckingBadges: checkBadges.isPending,
  };
};
