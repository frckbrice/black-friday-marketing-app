import { apiLogger } from '@/lib/utils/logger';
import { streakRateLimiter } from '@/lib/utils/rateLimiter';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getAuth } from 'firebase/auth';
import { toast } from 'react-hot-toast';
import {
  ApplyReferralRequest,
  AwardPointsRequest,
  BadgesResponse,
  GenerateReferralCodeRequest,
  LoyaltyProfileResponse,
  MarkNotificationReadRequest,
  StreakResponse,
} from './types';

const API_BASE = '/api/gamification';

const getAuthToken = async (): Promise<string | null> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    if (user) {
      return await user.getIdToken();
    }
    return null;
  } catch (error) {
    apiLogger.error('Error getting auth token:', error);
    return null;
  }
};

const postWithAuth = async (url: string, body: unknown) => {
  const token = await getAuthToken();

  if (!token) {
    throw new Error('Authentication required - no valid token found');
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    // Safely parse error response
    let errorData = {};
    try {
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const text = await response.text();
        errorData = JSON.parse(text);
      }
    } catch (e) {
      // Ignore parse errors for error responses
    }
    throw new Error(
      (errorData as any).error ||
        `HTTP ${response.status}: ${response.statusText}`
    );
  }

  // Safely parse JSON response
  const contentType = response.headers.get('content-type');
  const text = await response.text();

  if (!contentType || !contentType.includes('application/json')) {
    apiLogger.error(
      'Invalid content-type received:',
      contentType,
      'Response:',
      text.substring(0, 200)
    );
    throw new Error('Invalid response format: expected JSON');
  }

  if (!text || text.trim().length === 0) {
    throw new Error('Empty response body');
  }

  try {
    return JSON.parse(text);
  } catch (parseError: any) {
    apiLogger.error(
      'JSON parse error:',
      parseError.message,
      'Response length:',
      text.length,
      'First 200 chars:',
      text.substring(0, 200)
    );
    throw new Error(`Invalid JSON response: ${parseError.message}`);
  }
};

const patchWithAuth = async (url: string, body: unknown) => {
  const token = await getAuthToken();

  if (!token) {
    throw new Error('Authentication required - no valid token found');
  }

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    // Safely parse error response
    let errorData = {};
    try {
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const text = await response.text();
        errorData = JSON.parse(text);
      }
    } catch (e) {
      // Ignore parse errors for error responses
    }
    throw new Error(
      (errorData as any).error ||
        `HTTP ${response.status}: ${response.statusText}`
    );
  }

  // Safely parse JSON response
  const contentType = response.headers.get('content-type');
  const text = await response.text();

  if (!contentType || !contentType.includes('application/json')) {
    apiLogger.error(
      'Invalid content-type received:',
      contentType,
      'Response:',
      text.substring(0, 200)
    );
    throw new Error('Invalid response format: expected JSON');
  }

  if (!text || text.trim().length === 0) {
    throw new Error('Empty response body');
  }

  try {
    return JSON.parse(text);
  } catch (parseError: any) {
    apiLogger.error(
      'JSON parse error:',
      parseError.message,
      'Response length:',
      text.length,
      'First 200 chars:',
      text.substring(0, 200)
    );
    throw new Error(`Invalid JSON response: ${parseError.message}`);
  }
};

export const useGamificationMutations = (userId?: string) => {
  const queryClient = useQueryClient();

  const awardPointsMutation = useMutation({
    mutationFn: (data: AwardPointsRequest): Promise<LoyaltyProfileResponse> =>
      postWithAuth(`${API_BASE}/loyalty`, data),
    onSuccess: data => {
      queryClient.invalidateQueries({
        queryKey: ['gamification', 'loyalty', userId],
      });
      if (data.success && data.profile) {
        toast.success(`${data.profile.currentBalance} points awarded!`);
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to award points');
    },
  });

  const generateReferralCodeMutation = useMutation({
    mutationFn: (data: GenerateReferralCodeRequest) =>
      postWithAuth(`${API_BASE}/referrals`, data),
    onSuccess: data => {
      queryClient.invalidateQueries({
        queryKey: ['gamification', 'referrals', userId],
      });
      if (data.success && data.referralCode) {
        toast.success('Referral code generated!');
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to generate referral code');
    },
  });

  const applyReferralMutation = useMutation({
    mutationFn: (data: ApplyReferralRequest) =>
      postWithAuth(`${API_BASE}/referrals`, data),
    onSuccess: data => {
      queryClient.invalidateQueries({
        queryKey: ['gamification', 'referrals', userId],
      });
      queryClient.invalidateQueries({
        queryKey: ['gamification', 'loyalty', userId],
      });
      if (data.success) {
        toast.success(data.message || 'Referral applied successfully!');
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to apply referral code');
    },
  });

  const updateStreakMutation = useMutation({
    mutationFn: (): Promise<StreakResponse> =>
      postWithAuth(`${API_BASE}/streak`, {}),
    retry: (failureCount, error) => {
      // Don't retry on authentication errors
      if (
        error.message.includes('Authentication required') ||
        error.message.includes('401')
      ) {
        return false;
      }
      // Reduce retries to prevent excessive calls
      return failureCount < 1;
    },
    retryDelay: 2000, // Wait 2 seconds between retries
    // Add rate limiting to prevent excessive calls
    onMutate: () => {
      if (!userId || !streakRateLimiter.canUpdate(userId)) {
        throw new Error(
          'Rate limited: Please wait before updating streak again'
        );
      }
    },
    onSuccess: data => {
      queryClient.invalidateQueries({
        queryKey: ['gamification', 'streak', userId],
      });
      queryClient.invalidateQueries({
        queryKey: ['gamification', 'loyalty', userId],
      });

      if (
        data.success &&
        data.streakUpdated &&
        data.pointsAwarded &&
        data.pointsAwarded > 0
      ) {
        toast.success(
          `Daily streak updated! +${data.pointsAwarded} points earned`
        );
      }
    },
    onError: (error: Error) => {
      apiLogger.error('Streak update error:', error);
      // Don't show error toast for streak updates as they should be silent
      // If it's an authentication error, don't retry
      if (
        error.message.includes('Authentication required') ||
        error.message.includes('401')
      ) {
        apiLogger.warn(
          'Authentication failed for streak update, skipping retry'
        );
      }
    },
  });

  const checkBadgesMutation = useMutation({
    mutationFn: (): Promise<BadgesResponse> =>
      postWithAuth(`${API_BASE}/badges`, {}),
    onSuccess: data => {
      queryClient.invalidateQueries({
        queryKey: ['gamification', 'badges', userId],
      });
      queryClient.invalidateQueries({
        queryKey: ['gamification', 'notifications', userId],
      });

      if (data.success && data.newBadges && data.newBadges.length > 0) {
        toast.success(`🎉 You earned ${data.newBadges.length} new badge(s)!`);
      }
    },
    onError: (error: Error) => {
      apiLogger.error('Badge check error:', error);
      // Silent error for badge checks
    },
  });

  const markNotificationReadMutation = useMutation({
    mutationFn: (data: MarkNotificationReadRequest) =>
      patchWithAuth(`${API_BASE}/notifications`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['gamification', 'notifications', userId],
      });
    },
    onError: (error: Error) => {
      apiLogger.error('Mark notification read error:', error);
      // Silent error for notification updates
    },
  });

  return {
    awardPoints: awardPointsMutation,
    generateReferralCode: generateReferralCodeMutation,
    applyReferral: applyReferralMutation,
    updateStreak: updateStreakMutation,
    checkBadges: checkBadgesMutation,
    markNotificationRead: markNotificationReadMutation,
  };
};
