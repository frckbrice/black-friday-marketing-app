import { useAuth } from '@/lib/contexts/AuthContext';
import { firestoreService } from '@/lib/firebase/client-services';
import { notificationServiceClient } from '@/lib/services/notificationServiceClient';
import { useCallback, useEffect, useState } from 'react';
import { logger } from '@/lib/utils/logger';

export const useFCM = () => {
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  // Initialize FCM
  const initializeFCM = useCallback(async () => {
    try {
      setError(null);
      const token = await notificationServiceClient.initializeFCM();

      if (token) {
        setFcmToken(token);

        // Store token in user profile if user is logged in
        if (user?.id) {
          await firestoreService.updateUserFCMToken(user.id, token);
        }

        setIsInitialized(true);
        // logger.log('FCM initialized successfully');
      } else {
        setError('Failed to get FCM token');
        setIsInitialized(true);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to initialize FCM';

      // Check if it's a demo configuration issue
      if (
        errorMessage.includes('not supported or not initialized') ||
        errorMessage.includes('demo configuration')
      ) {
        logger.warn(
          '⚠️ FCM not available: Using demo Firebase configuration. Please set up a real Firebase project for push notifications.'
        );
        setError(
          'Push notifications require a real Firebase project configuration'
        );
      } else {
        setError(errorMessage);
      }

      setIsInitialized(true);
      logger.error('FCM initialization error:', err);
    }
  }, [user?.id]);

  // Update FCM token
  const updateFCMToken = useCallback(async () => {
    try {
      setError(null);
      const token = await notificationServiceClient.initializeFCM();

      if (token) {
        setFcmToken(token);

        // Store token in user profile if user is logged in
        if (user?.id) {
          await firestoreService.updateUserFCMToken(user.id, token);
        }

        // logger.log('FCM token updated successfully');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update FCM token'
      );
      logger.error('FCM token update error:', err);
    }
  }, [user?.id]);

  // Request notification permission
  const requestPermission = useCallback(async () => {
    try {
      const granted = await notificationServiceClient.requestPermission();
      if (granted) {
        await initializeFCM();
      } else {
        setError('Notification permission denied');
      }
      return granted;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to request permission'
      );
      return false;
    }
  }, [initializeFCM]);

  // Initialize FCM when component mounts
  useEffect(() => {
    if (user && !isInitialized) {
      // Add timeout to prevent hanging
      const initTimer = setTimeout(() => {
        if (!isInitialized) {
          logger.warn(
            'FCM initialization taking too long, setting as initialized'
          );
          setIsInitialized(true);
          setError('FCM initialization timeout - notifications may not work');
        }
      }, 10000); // 10 second timeout

      initializeFCM().finally(() => {
        clearTimeout(initTimer);
      });

      return () => clearTimeout(initTimer);
    }
  }, [user, isInitialized, initializeFCM]);

  // Initialize even without user for basic functionality
  useEffect(() => {
    if (!user && !isInitialized) {
      // For non-logged in users, still try to initialize basic functionality
      const initTimer = setTimeout(() => {
        if (!isInitialized) {
          logger.log('Setting initialized for non-logged in user');
          setIsInitialized(true);
        }
      }, 3000); // Shorter timeout for non-logged users

      return () => clearTimeout(initTimer);
    }
  }, [user, isInitialized]);

  // Update FCM token when user changes
  useEffect(() => {
    if (user && fcmToken) {
      firestoreService
        .updateUserFCMToken(user.id, fcmToken)
        .catch(logger.error);
    }
  }, [user, fcmToken]);

  // Listen for FCM notifications
  useEffect(() => {
    const handleFCMNotification = (event: CustomEvent) => {
      // logger.log('FCM notification received:', event.detail);
      // TODO: You can handle the notification here (e.g., show toast, update state)
    };

    window.addEventListener(
      'fcm-notification',
      handleFCMNotification as EventListener
    );

    return () => {
      window.removeEventListener(
        'fcm-notification',
        handleFCMNotification as EventListener
      );
    };
  }, []);

  // Test FCM functionality
  const testFCM = useCallback(async () => {
    try {
      setError(null);
      const result = await notificationServiceClient.testFCM();

      if (result.success && result.token) {
        setFcmToken(result.token);
        setIsInitialized(true);
        logger.log('🎉 FCM test successful:', result.message);
        return result;
      } else {
        setError(result.message);
        logger.error('❌ FCM test failed:', result.message);
        return result;
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'FCM test failed';
      setError(errorMessage);
      logger.error('❌ FCM test error:', err);
      return { success: false, message: errorMessage };
    }
  }, []);

  return {
    fcmToken,
    isInitialized,
    error,
    initializeFCM,
    updateFCMToken,
    requestPermission,
    testFCM,
  };
};
