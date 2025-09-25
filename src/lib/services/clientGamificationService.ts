import {
    ApplyReferralRequest,
    AwardPointsRequest,
    GenerateReferralCodeRequest,
    LoyaltyProfileResponse,
    MarkNotificationReadRequest
} from '@/components/features/gamification/api/types';

const API_BASE = '/api/gamification';

// Helper for authenticated POST requests
const postWithAuth = async (url: string, data: any) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
};

// Helper for authenticated GET requests
const fetchWithAuth = async (url: string) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const response = await fetch(url, {
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
};

class ClientGamificationService {
  async getUserLoyaltyProfile(userId: string): Promise<LoyaltyProfileResponse['profile'] | null> {
    try {
      const data = await fetchWithAuth(`${API_BASE}/loyalty`);
      return data.profile;
    } catch (error) {
      console.error('Error fetching client loyalty profile:', error);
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
      const response = await postWithAuth(`${API_BASE}/loyalty`, data);
      return response.success;
    } catch (error) {
      console.error('Error awarding points:', error);
      return false;
    }
  }

  async updateDailyStreak(userId: string): Promise<boolean> {
    try {
      const data = { action: 'update_streak' };
      const response = await postWithAuth(`${API_BASE}/streak`, data);
      return response.success;
    } catch (error) {
      console.error('Error updating daily streak:', error);
      return false;
    }
  }

  async generateReferralCode(userId: string): Promise<string> {
    try {
      const data: GenerateReferralCodeRequest = { action: 'generate_code' };
      const response = await postWithAuth(`${API_BASE}/referrals`, data);
      if (!response.success) {
        throw new Error('Failed to generate referral code');
      }
      return response.referralCode;
    } catch (error) {
      console.error('Error generating referral code:', error);
      throw error;
    }
  }

  async processReferral(
    referralCode: string,
    newUserId: string
  ): Promise<boolean> {
    try {
      const data: ApplyReferralRequest = { action: 'apply_referral', referralCode };
      const response = await postWithAuth(`${API_BASE}/referrals`, data);
      if (!response.success) {
        throw new Error('Failed to process referral');
      }
      return response.success;
    } catch (error) {
      console.error('Error processing referral:', error);
      return false;
    }
  }

  async updateReferralProgress(userId: string, gamesPlayed: number): Promise<boolean> {
    try {
      const data = { action: 'update_progress', gamesPlayed };
      await postWithAuth(`${API_BASE}/referrals`, data);
      return true;
    } catch (error) {
      console.error('Error updating referral progress:', error);
      return false;
    }
  }

  async checkAndAwardBadges(userId: string): Promise<boolean> {
    try {
      const data = { action: 'check_badges' };
      const response = await postWithAuth(`${API_BASE}/badges`, data);
      return response.success;
    } catch (error) {
      console.error('Error checking and awarding badges:', error);
      return false;
    }
  }

  async markNotificationRead(notificationId: string): Promise<boolean> {
    try {
      const data: MarkNotificationReadRequest = { notificationId };
      const response = await postWithAuth(`${API_BASE}/notifications`, data);
      return response.success;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return false;
    }
  }
}

export const clientGamificationService = new ClientGamificationService();
