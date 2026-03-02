import { firestoreService } from '@/lib/firebase/client-services';
import { realtimeService } from '@/lib/services/realtimeService';
import { useQuery } from '@tanstack/react-query';
import type { LiveNotification } from './types';
import { apiLogger } from '@/lib/utils/logger';

// Query keys
export const realtimeQueryKeys = {
  notifications: (userId: string) =>
    ['realtime', 'notifications', userId] as const,
  gameCounters: (gameId: string) =>
    ['realtime', 'game-counters', gameId] as const,
  systemStatus: ['realtime', 'system-status'] as const,
  activeUsers: ['realtime', 'active-users'] as const,
} as const;

// Get user notifications history (non-realtime)
export const useNotificationsHistory = (userId: string, limit: number = 50) => {
  return useQuery({
    queryKey: realtimeQueryKeys.notifications(userId),
    queryFn: async (): Promise<LiveNotification[]> => {
      if (!userId) return [];

      try {
        // Fetch user-specific notifications from Firestore
        const notifications = await firestoreService.getUserNotifications(
          userId,
          limit
        );
        return notifications.map(notification => ({
          id: notification.id,
          userId: notification.userId,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          data: notification.data || {},
          priority: notification.priority || 'medium',
          read: notification.read || false,
          timestamp: notification.timestamp,
          category: notification.category || 'general',
        })) as LiveNotification[];
      } catch (error) {
        apiLogger.error('Error fetching notifications history:', error);
        return [];
      }
    },
    enabled: !!userId,
    staleTime: 30 * 1000, // 30 seconds - notifications can be frequent
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  });
};

// Get game counter (non-realtime snapshot)
export const useGameCounter = (gameId: string) => {
  return useQuery({
    queryKey: realtimeQueryKeys.gameCounters(gameId),
    queryFn: async () => {
      if (!gameId) return null;

      try {
        const counter = await realtimeService.getGameCounter(gameId);
        return counter;
      } catch (error) {
        apiLogger.error('Error fetching game counter:', error);
        return null;
      }
    },
    enabled: !!gameId,
    staleTime: 10 * 1000, // 10 seconds - game counters change frequently
    gcTime: 30 * 1000, // 30 seconds
    retry: 1,
    refetchInterval: 30 * 1000, // Refetch every 30 seconds as fallback
  });
};

// Get system status
export const useSystemStatus = () => {
  return useQuery({
    queryKey: realtimeQueryKeys.systemStatus,
    queryFn: async () => {
      try {
        const status = await realtimeService.getSystemStatus();
        return status;
      } catch (error) {
        apiLogger.error('Error fetching system status:', error);
        return {
          online: false,
          maintenanceMode: false,
          version: 'unknown',
          lastUpdate: Date.now(),
        };
      }
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });
};

// Get active users count
export const useActiveUsers = () => {
  return useQuery({
    queryKey: realtimeQueryKeys.activeUsers,
    queryFn: async () => {
      try {
        const activeUsers = await realtimeService.getActiveUsersCount();
        return activeUsers;
      } catch (error) {
        apiLogger.error('Error fetching active users:', error);
        return 0;
      }
    },
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 2 * 60 * 1000, // 2 minutes
    retry: 1,
    refetchInterval: 60 * 1000, // Refetch every minute
  });
};

// Get unread notifications count
export const useUnreadNotificationsCount = (userId: string) => {
  return useQuery({
    queryKey: ['realtime', 'unread-count', userId],
    queryFn: async (): Promise<number> => {
      if (!userId) return 0;

      try {
        const count =
          await firestoreService.getUnreadNotificationsCount(userId);
        return count;
      } catch (error) {
        apiLogger.error('Error fetching unread notifications count:', error);
        return 0;
      }
    },
    enabled: !!userId,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 2 * 60 * 1000, // 2 minutes
    retry: 1,
  });
};
