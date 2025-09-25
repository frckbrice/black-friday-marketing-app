import { useQuery } from '@tanstack/react-query';
import { getAuth } from 'firebase/auth';
import {
    BadgesResponse,
    LoyaltyProfileResponse,
    NotificationsResponse,
    ReferralProfileResponse,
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
    console.error('Error getting auth token:', error);
    return null;
  }
};

const fetchWithAuth = async (url: string) => {
  const token = await getAuthToken();
  
  if (!token) {
    throw new Error('Authentication required - no valid token found');
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
};

export const useGamificationQueries = (userId?: string) => {
  const loyaltyQuery = useQuery({
    queryKey: ['gamification', 'loyalty', userId],
    queryFn: (): Promise<LoyaltyProfileResponse> =>
      fetchWithAuth(`${API_BASE}/loyalty`),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  });

  const referralQuery = useQuery({
    queryKey: ['gamification', 'referrals', userId],
    queryFn: (): Promise<ReferralProfileResponse> =>
      fetchWithAuth(`${API_BASE}/referrals`),
    enabled: !!userId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  });

  const streakQuery = useQuery({
    queryKey: ['gamification', 'streak', userId],
    queryFn: (): Promise<StreakResponse> => fetchWithAuth(`${API_BASE}/streak`),
    enabled: !!userId,
    staleTime: 15 * 60 * 1000, // 15 minutes - much longer cache
    gcTime: 30 * 60 * 1000, // 30 minutes garbage collection
    retry: 1, // Reduce retries
    refetchOnWindowFocus: false, // Don't refetch on window focus
    refetchOnMount: false, // Don't refetch on mount if data exists
  });

  const badgesQuery = useQuery({
    queryKey: ['gamification', 'badges', userId],
    queryFn: (): Promise<BadgesResponse> => fetchWithAuth(`${API_BASE}/badges`),
    enabled: !!userId,
    staleTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
  });

  const notificationsQuery = useQuery({
    queryKey: ['gamification', 'notifications', userId],
    queryFn: (): Promise<NotificationsResponse> =>
      fetchWithAuth(`${API_BASE}/notifications?limit=20`),
    enabled: !!userId,
    staleTime: 1 * 60 * 1000, // 1 minute
    retry: 2,
  });

  return {
    loyalty: loyaltyQuery,
    referral: referralQuery,
    streak: streakQuery,
    badges: badgesQuery,
    notifications: notificationsQuery,
  };
};
