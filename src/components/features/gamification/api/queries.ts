import { apiLogger } from '@/lib/utils/logger';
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

// Cache token to avoid repeated calls (performance optimization)
let cachedToken: string | null = null;
let tokenExpiry: number = 0;
const TOKEN_CACHE_MS = 55 * 60 * 1000; // Cache for 55 minutes (tokens expire in ~1 hour)

const getAuthToken = async (forceRefresh = false): Promise<string | null> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;

    if (!user) {
      // Clear cache if no user
      cachedToken = null;
      tokenExpiry = 0;
      return null;
    }

    // Return cached token if still valid and not forcing refresh
    const now = Date.now();
    if (!forceRefresh && cachedToken && now < tokenExpiry) {
      return cachedToken;
    }

    // Get token (use cached if available, or force refresh)
    const token = await user.getIdToken(forceRefresh);

    // Cache the token
    cachedToken = token;
    tokenExpiry = now + TOKEN_CACHE_MS;

    return token;
  } catch (error) {
    // Clear cache on error
    cachedToken = null;
    tokenExpiry = 0;
    apiLogger.error('Error getting auth token:', error);
    return null;
  }
};

const fetchWithAuth = async (
  url: string,
  retryWithFreshToken = true
): Promise<any> => {
  // Use cached token first for performance
  let token = await getAuthToken(false);

  if (!token) {
    const error = new Error('Authentication required - no valid token found');
    (error as any).status = 401;
    throw error;
  }

  let response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  // If 401 and we haven't retried with fresh token, try once more with force refresh
  if (response.status === 401 && retryWithFreshToken) {
    const freshToken = await getAuthToken(true);
    if (freshToken && freshToken !== token) {
      // Retry once with fresh token
      response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${freshToken}`,
          'Content-Type': 'application/json',
        },
      });
    }
  }

  if (!response.ok) {
    // Handle 401 specifically - don't retry if it's an auth error
    if (response.status === 401) {
      const error = new Error(`Authentication failed: ${response.statusText}`);
      (error as any).status = 401;
      throw error;
    }
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  // Safely parse JSON response with error handling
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

export const useGamificationQueries = (userId?: string) => {
  const loyaltyQuery = useQuery({
    queryKey: ['gamification', 'loyalty', userId],
    queryFn: (): Promise<LoyaltyProfileResponse> =>
      fetchWithAuth(`${API_BASE}/loyalty`),
    enabled: !!userId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    retry: 2,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });

  const referralQuery = useQuery({
    queryKey: ['gamification', 'referrals', userId],
    queryFn: (): Promise<ReferralProfileResponse> =>
      fetchWithAuth(`${API_BASE}/referrals`),
    enabled: !!userId,
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 2,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });

  const streakQuery = useQuery({
    queryKey: ['gamification', 'streak', userId],
    queryFn: (): Promise<StreakResponse> => fetchWithAuth(`${API_BASE}/streak`),
    enabled: !!userId,
    staleTime: 15 * 60 * 1000, // 15 minutes - much longer cache
    gcTime: 30 * 60 * 1000, // 30 minutes garbage collection
    retry: (failureCount, error) => {
      // Don't retry on 401 errors (auth already retries once with fresh token)
      if ((error as any)?.status === 401) {
        return false;
      }
      // Only retry once for other errors
      return failureCount < 1;
    },
    refetchOnWindowFocus: false, // Don't refetch on window focus for performance
    refetchOnMount: false, // Don't refetch on mount if data exists
    refetchOnReconnect: false, // Don't refetch on reconnect (already cached)
  });

  const badgesQuery = useQuery({
    queryKey: ['gamification', 'badges', userId],
    queryFn: (): Promise<BadgesResponse> => fetchWithAuth(`${API_BASE}/badges`),
    enabled: !!userId,
    staleTime: 20 * 60 * 1000, // 20 minutes
    gcTime: 40 * 60 * 1000, // 40 minutes
    retry: 2,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });

  const notificationsQuery = useQuery({
    queryKey: ['gamification', 'notifications', userId],
    queryFn: (): Promise<NotificationsResponse> =>
      fetchWithAuth(`${API_BASE}/notifications?limit=20`),
    enabled: !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });

  return {
    loyalty: loyaltyQuery,
    referral: referralQuery,
    streak: streakQuery,
    badges: badgesQuery,
    notifications: notificationsQuery,
  };
};
