'use client';

import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/lib/contexts/AuthContext';
import { getAuth } from 'firebase/auth';
import { Award, Bell, Check, Star, TrendingUp, Users } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useGamificationMutations, useGamificationQueries } from '../api';

const NOTIFICATION_ICONS = {
  POINTS_EARNED: Star,
  LEVEL_UP: TrendingUp,
  BADGE_EARNED: Award,
  STREAK_BONUS: Star,
  REFERRAL_REWARD: Users,
  REFERRAL_LIMIT: Bell,
};

const NOTIFICATION_COLORS = {
  POINTS_EARNED: 'text-orange-600 bg-orange-100 dark:bg-orange-900/20',
  LEVEL_UP: 'text-purple-600 bg-purple-100 dark:bg-purple-900/20',
  BADGE_EARNED: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20',
  STREAK_BONUS: 'text-blue-600 bg-blue-100 dark:bg-blue-900/20',
  REFERRAL_REWARD: 'text-green-600 bg-green-100 dark:bg-green-900/20',
  REFERRAL_LIMIT: 'text-red-600 bg-red-100 dark:bg-red-900/20',
};

const GamificationNotificationsComponent: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { notifications } = useGamificationQueries(user?.id);
  const { markNotificationRead } = useGamificationMutations(user?.id);

  const {
    data: notificationsResponse,
    isLoading,
    error: queryError,
  } = notifications;
  const notificationsList = React.useMemo(
    () => notificationsResponse?.notifications || [],
    [notificationsResponse]
  );
  const hasMore = notificationsResponse?.hasMore || false;
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [allNotifications, setAllNotifications] =
    React.useState(notificationsList);
  const [nextCursor, setNextCursor] = React.useState<string | undefined>(
    notificationsResponse?.nextCursor
  );
  const limit = 20;

  // Update all notifications when new data arrives (initial load)
  React.useEffect(() => {
    if (notificationsList.length > 0 && notificationsResponse) {
      // Initial load - set notifications and cursor
      setAllNotifications(notificationsList);
      if (notificationsResponse.nextCursor) {
        setNextCursor(notificationsResponse.nextCursor);
      }
    }
  }, [notificationsList, notificationsResponse]);

  const handleMarkAsRead = React.useCallback(
    (notificationId: string) => {
      markNotificationRead.mutate({ notificationId });
    },
    [markNotificationRead]
  );

  const handleMarkAllAsRead = React.useCallback(async () => {
    const unreadNotifications = allNotifications.filter(n => !n.isRead);
    if (unreadNotifications.length === 0) return;

    // Use bulk mark-as-read endpoint for better performance
    try {
      const token = await getAuth().currentUser?.getIdToken();
      if (!token) return;

      const response = await fetch('/api/gamification/notifications', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          notificationIds: unreadNotifications.map(n => n.id),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Optimistically update UI
          setAllNotifications(prev =>
            prev.map(n =>
              unreadNotifications.some(un => un.id === n.id)
                ? { ...n, isRead: true }
                : n
            )
          );
        }
      }
    } catch (error) {
      console.error('Error marking all as read:', error);
      // Fallback to individual mutations
      unreadNotifications.forEach(notification => {
        markNotificationRead.mutate({ notificationId: notification.id });
      });
    }
  }, [allNotifications, markNotificationRead]);

  const unreadCount = React.useMemo(
    () => allNotifications.filter(n => !n.isRead).length,
    [allNotifications]
  );

  const loadMoreNotifications = React.useCallback(async () => {
    if (loadingMore || !hasMore || isLoading || !nextCursor) return;

    setLoadingMore(true);
    try {
      // Fetch next page using cursor-based pagination
      const token = await getAuth().currentUser?.getIdToken();
      if (!token) {
        setLoadingMore(false);
        return;
      }

      const response = await fetch(
        `/api/gamification/notifications?limit=${limit}&cursor=${nextCursor}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        // Safely parse JSON response
        const contentType = response.headers.get('content-type');
        const text = await response.text();

        if (!contentType || !contentType.includes('application/json')) {
          console.error(
            'Invalid content-type received:',
            contentType,
            'Response:',
            text.substring(0, 200)
          );
          return;
        }

        if (!text || text.trim().length === 0) {
          return;
        }

        let data;
        try {
          data = JSON.parse(text);
        } catch (parseError: any) {
          console.error(
            'JSON parse error:',
            parseError.message,
            'Response:',
            text.substring(0, 200)
          );
          return;
        }

        if (data.success && data.notifications) {
          setAllNotifications(prev => [...prev, ...data.notifications]);
          setNextCursor(data.nextCursor);
        }
      }
    } catch (error) {
      console.error('Error loading more notifications:', error);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, isLoading, nextCursor, limit]);

  if (!user || isLoading) {
    return (
      <Card>
        <CardContent className='p-6'>
          <div className='animate-pulse space-y-4'>
            <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-3/4'></div>
            {[...Array(3)].map((_, i) => (
              <div key={i} className='flex space-x-3'>
                <div className='w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full'></div>
                <div className='flex-1 space-y-2'>
                  <div className='h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4'></div>
                  <div className='h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2'></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (queryError) {
    return (
      <Card>
        <CardContent className='p-6'>
          <div className='text-center space-y-4'>
            <p className='text-red-600 dark:text-red-400'>
              {t('gamification.notifications.errorLoading')}
            </p>
            <Button onClick={() => window.location.reload()}>
              {t('common.retry')}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className='flex items-center justify-between'>
          <div className='flex items-center space-x-2'>
            <Bell className='w-5 h-5' />
            <span>{t('gamification.notifications.title')}</span>
            {unreadCount > 0 && (
              <Badge variant='destructive' className='ml-2'>
                {unreadCount}
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant='outline'
              size='sm'
              onClick={handleMarkAllAsRead}
              disabled={markNotificationRead.isPending}
            >
              {t('gamification.notifications.markAllRead')}
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {notificationsList.length > 0 ? (
          <div className='space-y-4'>
            {allNotifications.map(notification => {
              const NotificationIcon =
                NOTIFICATION_ICONS[notification.type] || Bell;
              const colorClass =
                NOTIFICATION_COLORS[notification.type] ||
                'text-gray-600 bg-gray-100';

              return (
                <div
                  key={notification.id}
                  className={`relative p-4 rounded-lg border-2 transition-all ${
                    notification.isRead
                      ? 'bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 opacity-75'
                      : 'bg-white dark:bg-gray-800 border-orange-200 dark:border-orange-700 shadow-sm'
                  }`}
                >
                  <div className='flex items-start space-x-3'>
                    {/* Icon */}
                    <div className={`p-2 rounded-full ${colorClass}`}>
                      <NotificationIcon className='w-5 h-5' />
                    </div>

                    {/* Content */}
                    <div className='flex-1 min-w-0'>
                      <div className='flex items-start justify-between'>
                        <div className='flex-1'>
                          <h4 className='font-medium text-gray-900 dark:text-white'>
                            {notification.title}
                          </h4>
                          <p className='text-sm text-gray-600 dark:text-gray-400 mt-1'>
                            {notification.message}
                          </p>

                          {/* Additional info */}
                          <div className='flex items-center space-x-4 mt-2 text-xs text-gray-500'>
                            <span>
                              {new Date(
                                notification.createdAt
                              ).toLocaleDateString()}{' '}
                              {new Date(
                                notification.createdAt
                              ).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>

                            {notification.points && (
                              <Badge variant='secondary' className='text-xs'>
                                +{notification.points}{' '}
                                {t('gamification.points')}
                              </Badge>
                            )}

                            {notification.level && (
                              <Badge variant='secondary' className='text-xs'>
                                {t('gamification.level')} {notification.level}
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Mark as read button */}
                        {!notification.isRead && (
                          <Button
                            variant='ghost'
                            size='sm'
                            onClick={() => handleMarkAsRead(notification.id)}
                            disabled={markNotificationRead.isPending}
                            className='p-1 h-auto text-gray-400 hover:text-gray-600'
                          >
                            <Check className='w-4 h-4' />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Unread indicator */}
                  {!notification.isRead && (
                    <div className='absolute top-2 right-2 w-2 h-2 bg-orange-500 rounded-full'></div>
                  )}
                </div>
              );
            })}
            {hasMore && (
              <div className='text-center pt-4'>
                <Button
                  variant='outline'
                  onClick={loadMoreNotifications}
                  disabled={loadingMore || isLoading}
                >
                  {loadingMore
                    ? t('common.loading')
                    : t('gamification.notifications.loadMore')}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className='text-center space-y-4 py-8'>
            <Bell className='w-16 h-16 text-gray-400 mx-auto' />
            <div>
              <h3 className='text-lg font-semibold mb-2'>
                {t('gamification.notifications.noNotifications')}
              </h3>
              <p className='text-gray-600 dark:text-gray-400'>
                {t('gamification.notifications.noNotificationsDescription')}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const GamificationNotifications = React.memo(
  GamificationNotificationsComponent
);
