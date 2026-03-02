import {
  ApplyReferralRequest,
  AwardPointsRequest,
  GenerateReferralCodeRequest,
  LoyaltyProfileResponse,
  MarkNotificationReadRequest,
} from '@/components/features/gamification/api/types';
import { logger } from '@/lib/utils/logger';

const API_BASE = '/api/gamification';

// Union type for all possible request types
type GamificationRequest =
  | AwardPointsRequest
  | ApplyReferralRequest
  | GenerateReferralCodeRequest
  | MarkNotificationReadRequest
  | { action: 'update_streak' }
  | { action: 'get_badges' }
  | { action: 'get_notifications' }
  | { action: 'mark_notification_read'; notificationId: string }
  | { action: 'get_leaderboard' }
  | { action: 'update_progress'; gamesPlayed: number }
  | { action: 'check_badges' };

// Helper for authenticated POST requests
const postWithAuth = async (
  url: string,
  data: GamificationRequest
): Promise<any> => {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = (await response.json()) as { error?: string };
    throw new Error(
      errorData.error || `HTTP ${response.status}: ${response.statusText}`
    );
  }
  return response.json();
};

// Helper for authenticated GET requests
const fetchWithAuth = async (url: string): Promise<LoyaltyProfileResponse> => {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const response = await fetch(url, {
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  });

  if (!response.ok) {
    const errorData = (await response.json()) as { error?: string };
    throw new Error(
      errorData.error || `HTTP ${response.status}: ${response.statusText}`
    );
  }
  return response.json();
};

class ClientGamificationService {
  async getUserLoyaltyProfile(
    userId: string
  ): Promise<LoyaltyProfileResponse['profile'] | null> {
    try {
      const data = await fetchWithAuth(`${API_BASE}/loyalty?userId=${userId}`);
      return data.profile;
    } catch (error) {
      logger.error('Error fetching client loyalty profile:', error);
      return null;
    }
  }

  async awardPoints(
    userId: string,
    points: number,
    description: string,
    referenceId?: string,
    referenceType?: 'GAME' | 'ORDER' | 'REFERRAL' | 'DAILY_LOGIN' | 'STREAK'
  ): Promise<boolean> {
    try {
      const data: AwardPointsRequest = {
        action: 'award_points',
        points,
        description,
        referenceId,
        referenceType,
      };
      const response = await postWithAuth(
        `${API_BASE}/loyalty?userId=${userId}`,
        data
      );
      return response.success;
    } catch (error) {
      logger.error('Error awarding points:', error);
      return false;
    }
  }

  async updateDailyStreak(userId: string): Promise<boolean> {
    try {
      const data = { action: 'update_streak' as const };
      const response = await postWithAuth(
        `${API_BASE}/streak?userId=${userId}`,
        data
      );
      return response.success;
    } catch (error) {
      logger.error('Error updating daily streak:', error);
      return false;
    }
  }

  async generateReferralCode(userId: string): Promise<string> {
    try {
      const data: GenerateReferralCodeRequest = { action: 'generate_code' };
      const response = await postWithAuth(
        `${API_BASE}/referrals?userId=${userId}`,
        data
      );
      if (!response.success) {
        throw new Error('Failed to generate referral code');
      }
      return response.referralCode;
    } catch (error) {
      logger.error('Error generating referral code:', error);
      throw error;
    }
  }

  async processReferral(
    referralCode: string,
    newUserId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const data: ApplyReferralRequest = {
        action: 'apply_referral',
        referralCode,
      };
      const response = await postWithAuth(
        `${API_BASE}/referrals?userId=${newUserId}`,
        data
      );
      if (!response.success) {
        // Extract error message from response if available
        const errorMessage =
          (response as any).error || 'Failed to process referral';
        return { success: false, error: errorMessage };
      }
      return { success: true };
    } catch (error: any) {
      logger.error('Error processing referral:', error);
      // Extract error message from API response
      const errorMessage =
        error?.message || error?.error || 'Failed to process referral';
      return { success: false, error: errorMessage };
    }
  }

  async updateReferralProgress(
    userId: string,
    gamesPlayed: number = 0
  ): Promise<boolean> {
    try {
      const data = { action: 'update_progress' as const, gamesPlayed };
      await postWithAuth(`${API_BASE}/referrals?userId=${userId}`, data);
      return true;
    } catch (error) {
      logger.error('Error updating referral progress:', error);
      return false;
    }
  }

  async checkAndAwardBadges(userId: string): Promise<boolean> {
    try {
      const data = { action: 'check_badges' as const };
      const response = await postWithAuth(
        `${API_BASE}/badges?userId=${userId}`,
        data
      );
      return response.success;
    } catch (error) {
      logger.error('Error checking and awarding badges:', error);
      return false;
    }
  }

  async markNotificationRead(
    userId: string,
    notificationId: string
  ): Promise<boolean> {
    try {
      const data: MarkNotificationReadRequest = { notificationId };
      const response = await postWithAuth(
        `${API_BASE}/notifications?userId=${userId}`,
        data
      );
      return response.success;
    } catch (error) {
      logger.error('Error marking notification as read:', error);
      return false;
    }
  }
}

export const clientGamificationService = new ClientGamificationService();
