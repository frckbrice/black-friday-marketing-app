'use client';

import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useFCM } from '@/hooks/useFCM';
import { AlertCircle, Bell, BellOff, CheckCircle, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const NOTIFICATION_DISMISSED_KEY = 'notification_prompt_dismissed';
const NOTIFICATION_PERMISSION_CHECKED_KEY = 'notification_permission_checked';

export const NotificationPermission: React.FC = () => {
  const { t } = useTranslation();
  const { fcmToken, isInitialized, error, requestPermission } = useFCM();
  const [isRequesting, setIsRequesting] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [browserPermission, setBrowserPermission] =
    useState<NotificationPermission | null>(null);

  // Check if user has already dismissed the notification prompt
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const dismissed = localStorage.getItem(NOTIFICATION_DISMISSED_KEY);
      if (dismissed === 'true') {
        setIsDismissed(true);
      }

      // Check browser notification permission status
      if ('Notification' in window) {
        setBrowserPermission(Notification.permission);
      }
    }
  }, []);

  const handleRequestPermission = async () => {
    setIsRequesting(true);
    try {
      const granted = await requestPermission();
      if (granted) {
        // Mark as checked so we don't show again
        localStorage.setItem(NOTIFICATION_PERMISSION_CHECKED_KEY, 'true');
      }
    } finally {
      setIsRequesting(false);
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem(NOTIFICATION_DISMISSED_KEY, 'true');
  };

  // Don't show if:
  // 1. User has already dismissed the prompt
  // 2. User has already granted permission in browser
  // 3. FCM token already exists (notification already enabled)
  // 4. Component is still initializing
  if (
    isDismissed ||
    browserPermission === 'granted' ||
    fcmToken ||
    !isInitialized
  ) {
    return null;
  }

  // Don't show error state in layout - just hide it
  if (error) {
    return null;
  }

  // Only show the prompt if user hasn't made a decision yet
  if (browserPermission === 'denied') {
    // User has explicitly denied - don't show the prompt
    return null;
  }

  // Show the prompt only if permission is 'default' (not asked yet)
  return (
    <div className='fixed bottom-4 right-4 z-50 max-w-md'>
      <Card className='shadow-2xl border-2 border-orange-500/20'>
        <CardHeader className='relative'>
          <button
            onClick={handleDismiss}
            className='absolute top-2 right-2 p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors'
            aria-label={t('notifications.dismissAriaLabel')}
          >
            <X className='h-4 w-4 text-gray-500' />
          </button>
          <CardTitle className='flex items-center gap-2 text-gray-900 dark:text-white'>
            <Bell className='h-5 w-5 text-orange-500' />
            {t('notifications.enableNotifications')}
          </CardTitle>
          <CardDescription className='text-gray-600 dark:text-gray-400'>
            {t('notifications.enableDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='text-sm text-gray-600 dark:text-gray-400 space-y-1'>
            <p className='flex items-start gap-2'>
              <span className='text-orange-500 mt-0.5'>•</span>
              <span>{t('notifications.pushNotifications')}</span>
            </p>
            <p className='flex items-start gap-2'>
              <span className='text-orange-500 mt-0.5'>•</span>
              <span>{t('notifications.emailNotifications')}</span>
            </p>
            <p className='flex items-start gap-2'>
              <span className='text-orange-500 mt-0.5'>•</span>
              <span>{t('notifications.personalized')}</span>
            </p>
          </div>

          <div className='flex gap-2'>
            <Button
              onClick={handleDismiss}
              variant='outline'
              className='flex-1'
              size='sm'
            >
              {t('notifications.notNow')}
            </Button>
            <Button
              onClick={handleRequestPermission}
              disabled={isRequesting}
              className='flex-1 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600'
              size='sm'
            >
              {isRequesting ? (
                <>
                  <div className='animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2'></div>
                  {t('notifications.requesting')}
                </>
              ) : (
                <>
                  <Bell className='h-3 w-3 mr-2' />
                  {t('notifications.enable')}
                </>
              )}
            </Button>
          </div>

          <p className='text-xs text-gray-500 dark:text-gray-400 text-center'>
            {t('notifications.changeLater')}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationPermission;
